Object.assign(window.guides, {
  "gpu": {
    "title": "GPUs for AI",
    "subtitle": "Estimate memory before renting a GPU",
    "intro": "Four developers can each run a chatbot alone, but a shared instance fails on long prompts. Model weights are only part of the memory budget. Work out which allocations grow with traffic, then check a real device before choosing a server.",
    "flow": [
      "Model weights",
      "KV cache",
      "Peak memory",
      "Capacity test"
    ],
    "mechanics": [
      "A graphics processing unit runs many threads over tiles of data. Matrix multiplication reuses a tile for many operations. A large enough batch can keep the arithmetic units busy. Generating one token at a time for one request can spend most of its time reading weights. Dividing bytes moved by memory bandwidth gives an optimistic time for that part of the work.",
      "Device memory holds weights, temporary activations, library workspaces and a transformer’s key and value (KV) cache. Attention reuses those cached vectors for earlier tokens. With full attention, each new token adds two vectors per KV head in every layer. Requests can share weights while retaining independent caches. Training also needs room for gradients and optimizer state."
    ],
    "setup": [
      "Run the first calculation in plain Python 3. Look up the layer count, number of KV heads and head dimension in your own model configuration before substituting values.",
      "For the second experiment use a spare NVIDIA GPU. Run `nvidia-smi` to identify the device and available memory. Use the CUDA wheel from the PyTorch installation selector. Check `python -c \"import torch; print(torch.cuda.is_available())\"` returns `True`."
    ],
    "examples": [
      {
        "title": "Price a long context in bytes",
        "body": "A hypothetical decoder has one billion parameters stored in 16 bits each. Each of four independent requests retains 2,048 tokens. Compute the cache for 24 layers with eight KV heads of width 64. Both keys and values use two bytes per element.",
        "lang": "Python",
        "code": "weights = 1_000_000_000 * 2\nlayers, heads, width = 24, 8, 64\nper_token = 2 * layers * heads * width * 2\nfor batch in [1, 4]:\n    cache = batch * 2048 * per_token\n    gib = (weights + cache) / 2**30\n    print(batch, cache // 2**20, round(gib, 2))",
        "result": "The rows read `1 96 1.96` and `4 384 2.24`. The middle column counts cache MiB. Treat the total GiB as a lower bound for this layout."
      },
      {
        "title": "Track a tensor through deletion",
        "body": "In a fresh Python process allocate a square tensor of 32-bit floats. Record how many MiB PyTorch assigns to live tensors and how many it reserves for reuse. Compare the two after releasing the only reference.",
        "lang": "Python",
        "code": "import torch\n\ndef report():\n    live = torch.cuda.memory_allocated()\n    pool = torch.cuda.memory_reserved()\n    print(live / 2**20, pool / 2**20)\n\nreport()\nx = torch.empty(4096, 4096,\n                device=\"cuda\", dtype=torch.float32)\nreport()\ndel x\nreport()",
        "result": "Live memory rises by 64 MiB and returns to baseline. The default allocator can retain the freed block in its pool. Other processes and driver allocations can also appear in `nvidia-smi`."
      }
    ],
    "project": {
      "title": "Build a capacity worksheet",
      "steps": [
        "Extend the calculator to cover 512, 2,048 and 8,192 tokens for batches of one and four.",
        "Charge a configurable allowance for workspace. Reject rows that exceed a user-supplied device budget before allocating anything.",
        "Measure peak memory for one safe synthetic batch using `torch.cuda.reset_peak_memory_stats()` before the allocation and `torch.cuda.max_memory_allocated()` afterward."
      ],
      "check": "With 3 GiB available and a 0.5 GiB allowance, four requests fit at 2,048 tokens and fail at 8,192. Record units and explain any gap between prediction and measurement."
    },
    "compare": "A CPU can handle small, intermittent jobs without keeping an accelerator idle. Compare sustained requests per second and time to first token on representative prompts.",
    "cost": "Rental time includes startup and idle periods. Divide total instance cost by successful requests, and release test machines after measuring.",
    "pitfall": "If live memory grows after each batch, inspect saved outputs for tensors retaining computation graphs. Use `torch.inference_mode()` for inference and keep only needed values on the CPU.",
    "quiz": [
      "With the same full-attention layout, what happens if both batch and cached length double?",
      [
        "Total device memory doubles",
        "Cache bytes quadruple",
        "Weights quadruple"
      ],
      1,
      "Each request holds twice as many vectors and there are twice as many requests. The shared weights stay the same size."
    ],
    "refs": [
      [
        "GPU performance and bottlenecks",
        "https://docs.nvidia.com/deeplearning/performance/dl-performance-gpu-background/index.html",
        "NVIDIA"
      ],
      [
        "How caching works",
        "https://huggingface.co/docs/transformers/cache_explanation",
        "Hugging Face"
      ],
      [
        "CUDA memory management",
        "https://docs.pytorch.org/docs/stable/notes/cuda.html#memory-management",
        "PyTorch"
      ],
      [
        "Device monitoring with nvidia-smi",
        "https://docs.nvidia.com/deploy/nvidia-smi/index.html",
        "NVIDIA"
      ]
    ]
  },
  "cuda": {
    "title": "CUDA",
    "subtitle": "Write and time a GPU kernel",
    "intro": "Your image pipeline needs to scale thousands of pixel values before inference. A CUDA kernel lets you assign an element to each GPU thread. Start with five numbers so you can check every write, then measure a larger operation without confusing launch speed with execution time.",
    "flow": [
      "Host input",
      "Launch grid",
      "Device threads",
      "Synchronize"
    ],
    "mechanics": [
      "The CPU is the host. It launches a device function marked `__global__` across a grid of thread blocks. Each thread runs the same function with different indices. For a one-dimensional grid, multiply the block number by the block width and add the thread’s offset. Adjacent threads that access adjacent floats can combine memory requests efficiently.",
      "CUDA queues operations on streams. Commands within a stream execute in order while the host can continue. A launch can succeed even if a thread encounters a problem later. Check the launch, then check synchronization before consuming the result. Unified memory allows host and device code to use the same pointer. Data movement still has a cost."
    ],
    "setup": [
      "On a supported Linux machine with an NVIDIA GPU, follow the distribution instructions to install a compatible driver, host compiler and CUDA Toolkit. Check `nvidia-smi`, `g++ --version` and `nvcc --version`. The driver’s advertised CUDA version alone does not establish that the compiler is installed.",
      "Save the first program as `scale.cu` and run `nvcc -arch=native scale.cu -o scale && ./scale` with a current toolkit. For the timing experiment use a CUDA-enabled PyTorch installation and confirm `torch.cuda.is_available()` in Python."
    ],
    "examples": [
      {
        "title": "Handle a partial block",
        "body": "Two blocks of four launch eight threads. Threads 0 through 4 double the five valid values. The guard skips the remaining three. Integer values make it easy to inspect the output.",
        "lang": "CUDA C++",
        "code": "#include <cuda_runtime.h>\n#include <cstdio>\n#include <cstdlib>\n\nvoid check(cudaError_t rc) {\n    if (rc == cudaSuccess) return;\n    std::fprintf(stderr, \"%s\\n\", cudaGetErrorString(rc));\n    std::exit(1);\n}\n\n__global__ void twice(int* a, int n) {\n    int i = blockIdx.x * blockDim.x + threadIdx.x;\n    if (i < n) a[i] *= 2;\n}\n\nint main() {\n    constexpr int n = 5, width = 4;\n    int* a = nullptr;\n    check(cudaMallocManaged(&a, n * sizeof(int)));\n    for (int i = 0; i < n; ++i) a[i] = i + 1;\n    twice<<<(n + width - 1) / width, width>>>(a, n);\n    check(cudaGetLastError());\n    check(cudaDeviceSynchronize());\n    for (int i = 0; i < n; ++i)\n        std::printf(\"%d\\n\", a[i]);\n    check(cudaFree(a));\n}",
        "result": "Read `2`, `4`, `6`, `8`, `10` on separate lines. Changing `n` to nine launches three blocks and ends at 18."
      },
      {
        "title": "Measure a stream with events",
        "body": "Use the same doubling operation on a million floats with PyTorch. Warm up the device and reuse the output buffer. Place events on the same stream around 100 calls. Wait for the final event before reading the elapsed time.",
        "lang": "Python",
        "code": "import torch\n\nx = torch.ones(1_000_000, device=\"cuda\")\ny = torch.empty_like(x)\nfor _ in range(10):\n    torch.mul(x, 2, out=y)\n\nstart = torch.cuda.Event(enable_timing=True)\nend = torch.cuda.Event(enable_timing=True)\nstart.record()\nfor _ in range(100):\n    torch.mul(x, 2, out=y)\nend.record()\nend.synchronize()\nprint(start.elapsed_time(end) / 100, \"ms per call\")\nprint(y[0].item(), y[-1].item())",
        "result": "Both endpoint values are `2.0`. Timing varies by machine and includes gaps between launches on the stream. Allocation and warmup happen before the measured interval."
      }
    ],
    "project": {
      "title": "Build a pixel normalization kernel",
      "steps": [
        "Adapt `twice` to accept floats and compute `(pixel - 128.0f) / 128.0f` on synthetic grayscale samples.",
        "Generate a repeating sequence from 0 to 255. Compare every GPU output against a CPU calculation with absolute tolerance `1e-6`.",
        "Test 255, 256 and 257 pixels with 256 threads per block. Count mismatches and report the first failing index."
      ],
      "check": "All lengths pass. For a negative control, change the last expected value by one and check that your test detects it."
    },
    "compare": "Try PyTorch tensor operations first for standard arithmetic. A custom kernel can help if profiling shows repeated intermediate reads and writes that one fused pass could eliminate.",
    "cost": "Budget for GPU rental, compilation and device-specific tests. Measure end-to-end latency separately to include transfers and host preprocessing.",
    "pitfall": "An error may surface at a later API call. During debugging, synchronize after the suspect launch and check the return code. Remove extra waits from the hot loop after isolating the fault.",
    "quiz": [
      "Which configuration covers 257 elements using 128 threads per block?",
      [
        "Two blocks",
        "One block",
        "Three blocks with a bounds check"
      ],
      2,
      "The first two blocks cover indices 0 through 255. One more thread must handle index 256."
    ],
    "refs": [
      [
        "Introduction to CUDA C++",
        "https://docs.nvidia.com/cuda/cuda-programming-guide/02-basics/intro-to-cuda-cpp.html",
        "NVIDIA"
      ],
      [
        "CUDA installation on Linux",
        "https://docs.nvidia.com/cuda/cuda-installation-guide-linux/index.html",
        "NVIDIA"
      ],
      [
        "CUDA C++ best practices",
        "https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/index.html",
        "NVIDIA"
      ],
      [
        "CUDA event timing",
        "https://docs.pytorch.org/docs/stable/generated/torch.cuda.Event.html",
        "PyTorch"
      ]
    ]
  }
})
