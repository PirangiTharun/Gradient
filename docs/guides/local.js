Object.assign(window.guides, {
  "ollama": {
    "title": "Ollama",
    "subtitle": "Run and validate a local assistant",
    "intro": "A release engineer wants a draft summary without sending test data to a hosted inference API. Ollama can serve a downloaded model through an HTTP interface on your own machine. Start with public synthetic data and confirm where inference happens before introducing private material.",
    "flow": [
      "Local request",
      "Ollama API",
      "Loaded model",
      "Validated output"
    ],
    "mechanics": [
      "A **model tag** identifies the model package you select. Pulling downloads its files. A first request may also load weights into memory, so measure cold and warm latency separately. The runtime formats messages for the chosen model, tokenizes the prompt and generates a continuation within the available context.",
      "The chat API accepts a list of messages, including prior turns if needed. The caller manages this history. A streamed response can yield many incremental JSON records. For a small batch job set `stream` to false and parse one complete object. Read generated text from `message.content`.",
      "A JSON schema can constrain output shape. An allowed category can still be factually wrong. Check the response against labeled cases, retain an unknown class and keep external actions behind a separate review step."
    ],
    "setup": [
      "Install Ollama for your platform. Open the app, or start `ollama serve` when no service is already running. Keep the endpoint on loopback. Review the model terms, then download a small local model with `ollama pull gemma3:1b`.",
      "Run `ollama list` and check the exact tag. Run each example in Python 3 on the same machine. These requests use the local chat endpoint and the downloaded tag. No cloud key is required."
    ],
    "examples": [
      {
        "title": "Generate a release draft",
        "body": "Send only the observed build facts. Bound generation length and inspect the completion before using the draft. A generous timeout accommodates the first load.",
        "lang": "Python",
        "code": "import json, urllib.request\nurl = \"http://127.0.0.1:11434/api/chat\"\ndef chat(text, **extra):\n    data = {\"model\": \"gemma3:1b\", \"stream\": False,\n            \"messages\": [{\"role\": \"user\", \"content\": text}],\n            \"options\": {\"temperature\": 0, \"num_predict\": 80}, **extra}\n    req = urllib.request.Request(url, json.dumps(data).encode(),\n                                  {\"Content-Type\": \"application/json\"})\n    with urllib.request.urlopen(req, timeout=120) as response:\n        return json.load(response)\n\nr = chat(\"Summarize in one line. Build 42 passed 18 of 20 tests.\")\nprint(r[\"message\"][\"content\"], r.get(\"eval_count\"))",
        "result": "Check for build 42 and either 18 passes out of 20 or two failures. Reject text that invents a reason for the failures. The token count varies."
      },
      {
        "title": "Constrain a decision",
        "body": "Append this block to the previous script. A schema limits labels, then a separate assertion tests whether the model assigned the correct one.",
        "lang": "Python",
        "code": "schema = {\"type\": \"object\", \"required\": [\"state\"],\n          \"properties\": {\"state\": {\"type\": \"string\",\n              \"enum\": [\"pass\", \"fail\", \"unknown\"]}}}\nr = chat(\"Return JSON with state pass, fail or unknown. \"\n         \"One test failed.\", format=schema)\nobj = json.loads(r[\"message\"][\"content\"])\nassert obj[\"state\"] == \"fail\", obj",
        "result": "A passing run returns the fail category. An assertion failure identifies a classification error even if the JSON parses."
      }
    ],
    "project": {
      "title": "Measure a local release assistant",
      "steps": [
        "Write ten short cases covering success, failure and missing status. Include at least two ambiguous records.",
        "Measure wall time, response length and whether the selected category matches the reference. Separate the first load from warm requests.",
        "Compare the model with a deterministic parser on explicit status fields. Route uncertain drafts to review."
      ],
      "check": "The final table identifies which tasks justify generation, how often the model mislabels an unknown state and the cost of the first load."
    },
    "compare": "LM Studio offers a desktop model browser and server. Ollama suits a command-line workflow with a compact local API.",
    "cost": "Local generation uses your machine’s memory, disk space and power. Estimate inference time per document and cap context length. Cloud model tags have separate service terms.",
    "pitfall": "An HTTP client parsing the first streamed chunk may return empty text. Request one complete response or iterate over every record and concatenate the content fields.",
    "quiz": [
      "The second request is much faster. What should you check first?",
      [
        "Whether the first request loaded the model",
        "Whether every JSON key changed",
        "Whether the model learned from the request"
      ],
      0,
      "A warm model can avoid the cost of loading weights. Repeated API calls alone do not train it."
    ],
    "refs": [
      [
        "Set up Ollama",
        "https://docs.ollama.com/quickstart",
        "Ollama"
      ],
      [
        "Chat API and stream options",
        "https://docs.ollama.com/api/chat",
        "Ollama"
      ],
      [
        "Structured outputs",
        "https://docs.ollama.com/capabilities/structured-outputs",
        "Ollama"
      ],
      [
        "Gemma 3 1B model tag",
        "https://ollama.com/library/gemma3:1b",
        "Ollama"
      ]
    ]
  },
  "lm-studio": {
    "title": "LM Studio",
    "subtitle": "Prototype a desktop model endpoint",
    "intro": "Your teammates need to compare local models using the same small app. LM Studio gives you a desktop catalog, configurable model loader and local server. Keep the app’s API identifier stable while you swap the underlying model in a controlled experiment.",
    "flow": [
      "Model file",
      "Runtime instance",
      "API alias",
      "Client response"
    ],
    "mechanics": [
      "A downloaded model is a file on disk. A **loaded instance** has memory allocated for inference, including a context window. Quantization changes the storage format and can alter accuracy. Large context allocations leave less room for concurrent requests. Record the exact model variant and loader settings with every comparison.",
      "The native REST API exposes instance metadata. The OpenAI-compatible endpoints accept familiar chat request shapes. API compatibility does not guarantee identical tokenization, system-message handling or support for every parameter. Verify structured results and tool behavior on the exact server and model you plan to use.",
      "An alias decouples application code from a specific weight file. It can also obscure changes. Capture the native model key and instance ID alongside the alias so a later run can reproduce your comparison."
    ],
    "setup": [
      "Install LM Studio and open the app. In the model browser choose a small instruction-tuned text model supported by your hardware, check its license and download it. From a terminal use `lms ls` to see the local model key.",
      "Use `lms load MODEL_KEY --identifier course-chat` with the actual key. Start the API server in the Developer tab or run `lms server start`. Confirm it listens on localhost and check the displayed port. The examples use port 1234. If server authentication is enabled, keep your token in `LM_API_TOKEN` for the current process."
    ],
    "examples": [
      {
        "title": "Distinguish downloaded and loaded models",
        "body": "Use the native inventory API to find the active instance. The request helper adds a bearer header only if a token was configured.",
        "lang": "Python",
        "code": "import os, json, urllib.request\ndef call(path, data=None):\n    headers = {\"Content-Type\": \"application/json\"}\n    if os.getenv(\"LM_API_TOKEN\"):\n        headers[\"Authorization\"] = \"Bearer \" + os.environ[\"LM_API_TOKEN\"]\n    body = json.dumps(data).encode() if data else None\n    req = urllib.request.Request(\"http://127.0.0.1:1234\" + path,\n                                 body, headers)\n    with urllib.request.urlopen(req, timeout=120) as res:\n        return json.load(res)\n\nfor m in call(\"/api/v1/models\")[\"models\"]:\n    print(m[\"key\"], [i[\"id\"] for i in m.get(\"loaded_instances\", [])])",
        "result": "Locate the course-chat identifier attached to the intended model. A downloaded model can have an empty loaded-instances list."
      },
      {
        "title": "Test an API-compatible client",
        "body": "Append this block to the previous example. Keep model selection explicit and compare the response with a reference value you can calculate by hand.",
        "lang": "Python",
        "code": "reply = call(\"/v1/chat/completions\", {\n    \"model\": \"course-chat\", \"temperature\": 0,\n    \"max_tokens\": 64, \"stream\": False,\n    \"messages\": [{\"role\": \"user\",\n        \"content\": \"Of 20 tests, 18 passed. How many failed? \"\n                   \"Give only the number.\"}]\n})\nprint(reply[\"choices\"][0][\"message\"][\"content\"])",
        "result": "A strict application accepts only 2 after trimming whitespace. Record additional text as a formatting failure even when the model gets the arithmetic right."
      }
    ],
    "project": {
      "title": "Compare two local model variants",
      "steps": [
        "Prepare five arithmetic and five formatting prompts with explicit answer keys.",
        "Run the suite on one loaded instance, unload it, then load a second variant under the same alias. Keep context and sampling settings fixed.",
        "Record identity, memory estimates, response latency and strict pass rate for each run."
      ],
      "check": "Your report makes it possible to identify the actual model behind each result and separates wrong answers from formatting errors."
    },
    "compare": "Choose LM Studio for interactive model discovery. A headless Ollama setup may fit a recurring terminal job with a fixed tag.",
    "cost": "Downloaded models have their own licenses. Local inference consumes RAM or VRAM and power. Budget storage for each variant and measure memory after loading.",
    "pitfall": "An unknown model error often means the client is using a catalog label instead of the active alias. Check native inventory and server port before downloading another file.",
    "quiz": [
      "Which native field helps distinguish an idle model file from an active instance?",
      [
        "The user prompt",
        "The number of test cases",
        "loaded_instances"
      ],
      2,
      "The native inventory lists active instances beneath the model entry."
    ],
    "refs": [
      [
        "Load and name model instances",
        "https://lmstudio.ai/docs/cli/local-models/load",
        "LM Studio"
      ],
      [
        "Run the local server",
        "https://lmstudio.ai/docs/developer/core/server",
        "LM Studio"
      ],
      [
        "List models and loaded instances",
        "https://lmstudio.ai/docs/developer/rest/list",
        "LM Studio"
      ],
      [
        "Chat Completions compatibility",
        "https://lmstudio.ai/docs/developer/openai-compat/chat-completions",
        "LM Studio"
      ]
    ]
  },
  "llama-cpp": {
    "title": "llama.cpp",
    "subtitle": "Profile quantized weights on your hardware",
    "intro": "You need an inference service for a machine with limited memory. llama.cpp gives explicit control over model files, context size and CPU or accelerator placement. Benchmark representative inputs before deciding whether the model fits your latency and accuracy targets.",
    "flow": [
      "GGUF file",
      "Backend",
      "Token decoding",
      "Local server"
    ],
    "mechanics": [
      "A **GGUF** file stores tensors and metadata such as tokenizer information. Quantized formats encode groups of weights at lower precision with additional scale information. A four-bit variant can use far less memory than a high-precision file, although actual size includes metadata and tensors stored at other precisions.",
      "An inference backend executes operations on CPU or supported accelerators. Offloading layers to the GPU trades device memory for speed, with synchronization and transfer costs. Even when weights fit, the key-value cache and temporary working buffers can exceed available memory at longer contexts.",
      "Prompt processing handles many known input tokens together. Autoregressive generation repeatedly predicts one more token. A system that processes prompts quickly can still feel slow while streaming a long answer. Measure both stages."
    ],
    "setup": [
      "Install the official binaries for your platform, using `winget install llama.cpp` on supported Windows systems or the release and build instructions linked below. Verify `llama-bench --help` and `llama-server --help`. Builds with a unified launcher can expose server functionality through `llama serve`.",
      "Choose a trusted instruction-tuned GGUF model compatible with your build. For example, obtain the Q4_K_M variant from the linked Gemma repository after reviewing its terms. Save a complete, single-file model as `model.gguf` in the working folder."
    ],
    "examples": [
      {
        "title": "Separate two throughput measurements",
        "body": "Run the benchmark with two CPU thread counts. Keep GPU offload at zero so changing threads isolates the CPU comparison. The synthetic workload requests 256 prompt tokens and 64 generated tokens.",
        "lang": "Shell",
        "code": "llama-bench -m model.gguf -ngl 0 -t 2 -p 256 -n 64 -r 3\nllama-bench -m model.gguf -ngl 0 -t 4 -p 256 -n 64 -r 3",
        "result": "Record pp256 and tg64 tokens per second separately. Compare repeated measurements before attributing a small difference to the thread count."
      },
      {
        "title": "Expose a local compatibility endpoint",
        "body": "Run the first command in one terminal. After model loading completes, use the two curl commands in another terminal. On Windows use curl.exe if needed.",
        "lang": "Shell",
        "code": "llama-server -m model.gguf -c 2048 --alias demo --host 127.0.0.1 --port 8080\ncurl http://127.0.0.1:8080/health\ncurl http://127.0.0.1:8080/v1/models",
        "result": "The health endpoint succeeds when the service is ready. The model listing should include demo. A healthy endpoint still needs a separate response-quality test."
      }
    ],
    "project": {
      "title": "Choose a quantization level for a laptop",
      "steps": [
        "Select two GGUF variants of the same underlying model with identical tokenization and prompting.",
        "Benchmark both with identical thread and context settings. Measure peak memory while running a short local chat.",
        "Run ten labeled classification requests and count exact matches. Define a minimum pass rate before looking at throughput."
      ],
      "check": "Select the fastest variant that meets both the memory and accuracy limits. If neither passes, document the failure and reduce the target workload."
    },
    "compare": "Ollama handles model packaging and retrieval through tags. Direct GGUF handling in llama.cpp provides finer control over backend and benchmark settings.",
    "cost": "Budget disk space, runtime memory, download size and engineering time for each backend. Measure actual peak consumption because nominal bit width omits working buffers.",
    "pitfall": "Unexpected conversational behavior can come from an incompatible chat template. Check the GGUF metadata and the original model’s documented prompt format before tuning temperature.",
    "quiz": [
      "Which measurement best describes steady output speed after processing the prompt?",
      [
        "GGUF size",
        "Generation tokens per second",
        "Number of input tokens"
      ],
      1,
      "The generation measurement captures repeated decoding steps. Prompt throughput describes a different phase."
    ],
    "refs": [
      [
        "Installation options",
        "https://github.com/ggml-org/llama.cpp/blob/master/docs/install.md",
        "ggml-org"
      ],
      [
        "Benchmark workload and flags",
        "https://github.com/ggml-org/llama.cpp/blob/master/tools/llama-bench/README.md",
        "ggml-org"
      ],
      [
        "HTTP server endpoints",
        "https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md",
        "ggml-org"
      ],
      [
        "Gemma GGUF variants",
        "https://huggingface.co/ggml-org/gemma-3-1b-it-GGUF",
        "ggml-org · Hugging Face"
      ]
    ]
  },
  "vllm": {
    "title": "vLLM",
    "subtitle": "Benchmark concurrent requests on a GPU",
    "intro": "A team shares one GPU for a test-report summarizer. Launching one model process per request wastes memory. vLLM can schedule multiple requests against a loaded model and expose a shared HTTP endpoint. Use a dedicated test host for this exercise.",
    "flow": [
      "Request queue",
      "Batch scheduler",
      "KV cache",
      "Generated tokens"
    ],
    "mechanics": [
      "At each scheduling opportunity, a serving engine can admit new requests and retire completed ones. **Continuous batching** keeps computation occupied as outputs finish at different times. A larger batch can raise total throughput while increasing time to the first token for an individual request.",
      "Each live sequence needs cached attention keys and values. Paged storage assigns blocks as sequences grow, reducing waste from reserving a full maximum-length buffer for every request. Under memory pressure, the scheduler may need to preempt requests and repeat work.",
      "Automatic prefix caching can reuse computed blocks when multiple prompts begin with the same token sequence. Put a stable reference document before its varying question when that order makes semantic sense. Caching chiefly saves repeated prefill work. Every new answer still needs decoding."
    ],
    "setup": [
      "Use a compatible Linux test machine with an NVIDIA GPU and working driver. On Windows, consult the WSL guidance. Check the official hardware and Python requirements. Create a clean environment with `uv venv --python 3.12`, activate it with `source .venv/bin/activate` and install with `uv pip install vllm --torch-backend=auto`.",
      "Run `vllm serve Qwen/Qwen2.5-1.5B-Instruct --host 127.0.0.1 --port 8000 --max-model-len 2048` after reviewing the model terms. Wait for startup and inspect `curl http://127.0.0.1:8000/v1/models`. Keep the test server private."
    ],
    "examples": [
      {
        "title": "Measure a warm request",
        "body": "Run this Python script from another terminal on the same host. It measures time until the complete response, including local HTTP overhead.",
        "lang": "Python",
        "code": "import json, time, urllib.request\ndef ask(build):\n    data = {\"model\": \"Qwen/Qwen2.5-1.5B-Instruct\",\n            \"messages\": [{\"role\": \"user\", \"content\":\n                f\"Summarize build {build} with two failed tests.\"}],\n            \"max_tokens\": 32, \"temperature\": 0}\n    req = urllib.request.Request(\n        \"http://127.0.0.1:8000/v1/chat/completions\",\n        json.dumps(data).encode(), {\"Content-Type\": \"application/json\"})\n    start = time.perf_counter()\n    with urllib.request.urlopen(req, timeout=90) as res:\n        response = json.load(res)\n    return time.perf_counter()-start, response[\"usage\"][\"completion_tokens\"]\n\nprint(ask(7))",
        "result": "A successful result has elapsed seconds and a completion token count at most 32. Run a warm-up before comparing different concurrency levels."
      },
      {
        "title": "Compare serial and parallel clients",
        "body": "Append this block to the same file. Use the same eight requests and report aggregate generated tokens divided by elapsed wall time.",
        "lang": "Python",
        "code": "from concurrent.futures import ThreadPoolExecutor\nfor workers in (1, 4):\n    start = time.perf_counter()\n    with ThreadPoolExecutor(workers) as pool:\n        rows = list(pool.map(ask, range(8)))\n    elapsed = time.perf_counter() - start\n    print(workers, sum(t for _, t in rows) / elapsed,\n          max(s for s, _ in rows))",
        "result": "Each row reports concurrency, aggregate tokens per second and slowest request in seconds. Throughput can rise even when a single request takes longer. Repeat in reverse order to detect warm-cache effects."
      }
    ],
    "project": {
      "title": "Set a concurrency limit",
      "steps": [
        "Define your acceptable response deadline and output length. Capture service metrics while testing one, two and four clients.",
        "Measure a larger sample after warm-up and report the 95th percentile latency alongside token throughput.",
        "Repeat with longer input sequences. Reduce concurrency or context limits when cache pressure causes preemption."
      ],
      "check": "Choose a limit that meets the deadline for representative prompts and document how excess requests are queued or rejected."
    },
    "compare": "Use llama.cpp to tune smaller GGUF models across commodity hardware. vLLM is useful when many clients share a compatible accelerator and need scheduled inference.",
    "cost": "Estimate cost per thousand successful requests from total GPU rental time, including idle time. Shut down paid test infrastructure after the experiment.",
    "pitfall": "A model can load successfully and still struggle with concurrent long prompts. Inspect preemption and queue metrics and tune maximum concurrent sequences or batched tokens before adding replicas.",
    "quiz": [
      "Many requests share a long prefix. Which stage directly benefits from prefix caching?",
      [
        "Processing the shared input",
        "Generating unrelated output tokens",
        "Downloading model weights"
      ],
      0,
      "Prefix caching reuses stored attention state for matching input blocks."
    ],
    "refs": [
      [
        "Supported GPU platforms",
        "https://docs.vllm.ai/en/latest/getting_started/installation/gpu/",
        "vLLM"
      ],
      [
        "Quickstart and model serving",
        "https://docs.vllm.ai/en/latest/getting_started/quickstart/",
        "vLLM"
      ],
      [
        "Optimization and tuning",
        "https://docs.vllm.ai/en/latest/configuration/optimization/",
        "vLLM"
      ],
      [
        "Automatic prefix caching",
        "https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/",
        "vLLM"
      ]
    ]
  }
})
