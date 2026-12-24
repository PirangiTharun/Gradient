Object.assign(window.guides, {
  "hugging-face": {
    "title": "Hugging Face Hub & Transformers",
    "subtitle": "Pin model artifacts and run inference",
    "intro": "A classifier works on one laptop and changes its labels after a rebuild. Treat the model, tokenizer and label mapping as versioned dependencies. Hugging Face Hub distributes those artifacts and Transformers loads them into a task-specific inference pipeline.",
    "flow": [
      "Hub revision",
      "Tokenizer",
      "Model head",
      "Label mapping"
    ],
    "mechanics": [
      "A Hub repository can contain weights, architecture configuration, tokenizer files and a model card describing training data, license and limitations. A branch can move. Resolve an approved commit and pass that same revision to every loader. Keep the installed library versions in your release manifest as well.",
      "An **AutoTokenizer** turns text into token IDs and a mask for padded positions. **AutoModelForSequenceClassification** chooses a compatible architecture and exposes a classification head. For this two-class, single-label checkpoint, the head produces two logits per input. Softmax converts them to scores that sum to one. Interpret the winning index with the checkpoint’s own label map.",
      "The example model was tuned for English sentiment. A high score on a short movie review gives limited evidence about technical incident severity, sarcasm or another language. Evaluate with examples from the intended setting before relying on its predictions."
    ],
    "setup": [
      "Use the official PyTorch selector to install a compatible CPU build in a new Python environment. Then run `python -m pip install transformers huggingface_hub safetensors`. The first example reads public model metadata and configuration.",
      "Review the linked card and repository files before downloading weights. Copy the approved full commit ID printed in the first example into the `MODEL_REVISION` environment variable for the second. Keep remote code execution disabled."
    ],
    "examples": [
      {
        "title": "Record the exact class map",
        "body": "Resolve the current commit once and download only its configuration. This lets a reviewer compare label definitions before accepting a model update.",
        "lang": "Python",
        "code": "import json\nfrom pathlib import Path\nfrom huggingface_hub import HfApi, hf_hub_download\n\nrepo = \"distilbert/distilbert-base-uncased-finetuned-sst-2-english\"\nrevision = HfApi().model_info(repo).sha\nassert revision\nconfig = hf_hub_download(repo, \"config.json\", revision=revision)\nmetadata = json.loads(Path(config).read_text(encoding=\"utf-8\"))\nprint(revision)\nprint(metadata[\"model_type\"], metadata[\"id2label\"])",
        "result": "Check for a DistilBERT architecture and a map containing NEGATIVE and POSITIVE. Record the full revision with your evaluation output."
      },
      {
        "title": "Classify a small batch",
        "body": "Pass two inputs together so that padding and its attention mask are exercised. Use evaluation mode and disable gradient bookkeeping for inference.",
        "lang": "Python",
        "code": "import os, torch\nfrom transformers import AutoTokenizer, AutoModelForSequenceClassification\n\nrepo = \"distilbert/distilbert-base-uncased-finetuned-sst-2-english\"\ncfg = dict(revision=os.environ[\"MODEL_REVISION\"], trust_remote_code=False)\ntokenizer = AutoTokenizer.from_pretrained(repo, **cfg)\nmodel = AutoModelForSequenceClassification.from_pretrained(\n    repo, use_safetensors=True, **cfg\n).eval()\nbatch = tokenizer([\"A lovely film.\", \"I hated every scene.\"],\n                  padding=True, truncation=True, return_tensors=\"pt\")\nwith torch.inference_mode():\n    scores = model(**batch).logits.softmax(dim=-1)\nassert scores.shape == (2, 2)\nfor row in scores:\n    print(model.config.id2label[row.argmax().item()], row.max().item())",
        "result": "Expect positive sentiment for the first review and negative for the second. Verify label order and shape before interpreting disagreement."
      }
    ],
    "project": {
      "title": "Build a model upgrade gate",
      "steps": [
        "Write a local fixture of twenty reviews, including negations and ambiguous cases. Separate ambiguous cases from scored labels.",
        "Run two approved revisions on identical inputs. Save the model and tokenizer revision, class map, predicted label, latency and memory usage.",
        "Compare errors by category. Simulate a changed label map and require an explicit reviewer decision before switching versions."
      ],
      "check": "A repeat run on the same environment reproduces fixture labels. A mismatched revision or class map blocks the release."
    },
    "compare": "A Transformers pipeline reduces boilerplate for familiar tasks. Direct Auto classes expose batching, logits and masks when an engineering audit needs to inspect preprocessing.",
    "cost": "Local inference uses disk for downloaded weights and RAM for the loaded model. Hosted endpoints have separate service pricing. Budget for concurrent workers and initial downloads.",
    "pitfall": "An old tokenizer can still return valid numeric IDs with incompatible meanings. Keep its revision paired with the weights and compare token IDs on a fixed input after upgrading.",
    "quiz": [
      "Which value makes a later download reproducible when the default branch moves?",
      [
        "The current star count",
        "The full approved commit ID",
        "The repository name alone"
      ],
      1,
      "A full commit ID pins the repository contents while a branch can change."
    ],
    "refs": [
      [
        "Pin a Hub download",
        "https://huggingface.co/docs/huggingface_hub/guides/download",
        "Hugging Face"
      ],
      [
        "Auto classes",
        "https://huggingface.co/docs/transformers/model_doc/auto",
        "Transformers"
      ],
      [
        "DistilBERT SST-2 model card",
        "https://huggingface.co/distilbert/distilbert-base-uncased-finetuned-sst-2-english",
        "Hugging Face"
      ],
      [
        "Install PyTorch locally",
        "https://pytorch.org/get-started/locally/",
        "PyTorch"
      ]
    ]
  },
  "pytorch": {
    "title": "PyTorch",
    "subtitle": "Audit gradients and reload trained weights",
    "intro": "A service should estimate work in proportion to queue length. Start with one weight and known targets. A hand-computed first update exposes silent problems with tensor shape, gradient accumulation and the learning rate before you scale to a larger network.",
    "flow": [
      "Forward pass",
      "Scalar loss",
      "Backward pass",
      "Optimizer step"
    ],
    "mechanics": [
      "A PyTorch tensor carries a shape, data type and device. Operations on tensors that require gradients record a graph during the forward pass. Calling `backward()` on a scalar loss traverses the graph in reverse and accumulates derivatives in the gradient buffers of trainable leaves. The optimizer reads those buffers and updates the parameters.",
      "For the model ŷ = wx and targets y = 3x, mean squared error on x = [1, 2] is 2.5(w − 3)². Its derivative is 5(w − 3). At w = 0 the gradient is −15. Stochastic gradient descent with learning rate 0.1 adds 1.5 to the weight. This numerical prediction doubles as a unit test.",
      "Model mode and gradient tracking are independent. `eval()` switches modules such as dropout and batch normalization to their evaluation behavior. `torch.inference_mode()` avoids autograd work when you only need predictions. Use both when serving a trained model."
    ],
    "setup": [
      "Select a CPU installation command from the PyTorch installer for your operating system. Install in a fresh Python environment and verify `python -c \"import torch; print(torch.__version__)\"`.",
      "Run the snippets in a writable practice directory in order. The first saves `queue-demo.pt`. Load only an artifact you produced and trust."
    ],
    "examples": [
      {
        "title": "Check one optimizer step by hand",
        "body": "Use column vectors for both inputs and targets. The shape assertion protects against broadcasting a batch into an unintended square error matrix.",
        "lang": "Python",
        "code": "import torch\nfrom torch import nn\n\nmodel = nn.Linear(1, 1, bias=False)\nnn.init.zeros_(model.weight)\nx = torch.tensor([[1.], [2.]])\ny = 3 * x\nopt = torch.optim.SGD(model.parameters(), lr=0.1)\nfor step in range(16):\n    opt.zero_grad(set_to_none=True)\n    pred = model(x)\n    assert pred.shape == y.shape\n    loss = (pred - y).square().mean()\n    loss.backward()\n    if step == 0:\n        print(loss.item(), model.weight.grad.item())\n    opt.step()\ntorch.save(model.state_dict(), \"queue-demo.pt\")",
        "result": "The first line is 22.5 and −15.0. With this learning rate each update halves the remaining gap to 3."
      },
      {
        "title": "Verify a clean inference process",
        "body": "Reconstruct the architecture and restore the state dictionary in a new process. Check a held-out value instead of relying on training loss alone.",
        "lang": "Python",
        "code": "import torch\nfrom torch import nn\n\nnet = nn.Linear(1, 1, bias=False)\nstate = torch.load(\"queue-demo.pt\", map_location=\"cpu\", weights_only=True)\nnet.load_state_dict(state, strict=True)\nnet.eval()\nwith torch.inference_mode():\n    result = net(torch.tensor([[4.]])).item()\nassert abs(result - 12.0) < 0.001\nprint(round(result, 3))",
        "result": "The printed value is 12.0. An incompatible architecture should fail the strict load."
      }
    ],
    "project": {
      "title": "Create a training regression suite",
      "steps": [
        "Add an intercept and synthetic fixed setup time. Derive the initial gradients for both parameters using a tiny batch.",
        "Compare PyTorch gradients with centered finite differences on the same batch using double precision.",
        "Save and restore weights. Compare predictions on a held-out batch and deliberately change the feature width to test mismatch handling."
      ],
      "check": "Gradient errors stay within a documented numerical tolerance, predictions match after reload and the incompatible checkpoint fails loudly."
    },
    "compare": "PyTorch offers a direct Python training loop for custom objectives. TensorFlow with Keras can be convenient when a team already uses its dataset and export tooling.",
    "cost": "The demo runs on CPU. Larger models require memory for weights, activations, gradients and optimizer state. Time complete steps and compare examples per second before renting a GPU.",
    "pitfall": "Skipping `zero_grad` unintentionally adds derivatives from earlier batches. If accumulating deliberately, normalize loss by the intended effective batch and clear gradients at each update boundary.",
    "quiz": [
      "What is the first weight after the update in this example?",
      [
        "−1.5",
        "15",
        "1.5"
      ],
      2,
      "The optimizer subtracts 0.1 times the gradient of −15 from the initial zero weight."
    ],
    "refs": [
      [
        "Choose an installation",
        "https://pytorch.org/get-started/locally/",
        "PyTorch"
      ],
      [
        "Optimization loop",
        "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html",
        "PyTorch Tutorials"
      ],
      [
        "Saving and loading models",
        "https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html",
        "PyTorch Tutorials"
      ]
    ]
  },
  "tensorflow": {
    "title": "TensorFlow & Keras",
    "subtitle": "Build a repeatable training and export pipeline",
    "intro": "A scoring model produces the right answer inside a notebook but a batch job feeds it inputs with the wrong shape. Specify the dataset, training step and saved model together. Test the same interface in a clean process.",
    "flow": [
      "Dataset",
      "Keras model",
      "Gradient tape",
      "Saved model"
    ],
    "mechanics": [
      "`tf.data.Dataset` describes a sequence of elements. A mapping step can convert raw values to features and labels. Batching adds an outer dimension. Prefetching can prepare upcoming batches while the device works on the current one. Check `element_spec` before training so shape and type changes are visible.",
      "A Keras layer creates trainable variables that participate in TensorFlow operations. Inside a `GradientTape` context, TensorFlow records operations involving watched tensors. A call to `gradient` computes derivatives with respect to the chosen variables. A custom loop exposes those values, while `model.fit` handles common optimization patterns.",
      "The `.keras` archive can store architecture and weights plus compilation and optimizer information where available. A custom training loop may keep its optimizer outside the model, so the saved inference artifact alone may be insufficient to resume training. Track preprocessing and dataset versions separately."
    ],
    "setup": [
      "Use a Python version supported by the official install guide in an isolated environment. For the CPU exercise run `python -m pip install tensorflow` and `python -c \"import tensorflow as tf; print(tf.__version__)\"`.",
      "Use a current TensorFlow 2 release with Keras supporting the `.keras` format. Save both blocks as separate scripts in one writable directory and run them in order."
    ],
    "examples": [
      {
        "title": "Train with an explicit derivative",
        "body": "The input batch has shape [3, 1]. With targets twice the input and a zero initial kernel, the mean squared error is 20/3. Compute a scalar loss on each pass.",
        "lang": "Python",
        "code": "import tensorflow as tf\n\nx = tf.constant([[0.], [1.], [2.]])\ndata = tf.data.Dataset.from_tensor_slices((x, 2*x))\ndata = data.batch(3).repeat(20).prefetch(1)\nnet = tf.keras.Sequential([\n    tf.keras.Input(shape=(1,)),\n    tf.keras.layers.Dense(1, use_bias=False, kernel_initializer=\"zeros\")\n])\nopt = tf.keras.optimizers.SGD(learning_rate=0.15)\nfor i, (features, labels) in enumerate(data):\n    with tf.GradientTape() as tape:\n        pred = net(features, training=True)\n        tf.debugging.assert_equal(tf.shape(pred), tf.shape(labels))\n        loss = tf.reduce_mean(tf.square(pred - labels))\n    gradients = tape.gradient(loss, net.trainable_variables)\n    if i == 0:\n        print(float(loss), gradients[0].numpy())\n    opt.apply_gradients(zip(gradients, net.trainable_variables))\nnet.save(\"scale-demo.keras\")",
        "result": "The first printed loss is about 6.667 and the kernel derivative about −6.667. The first update moves the weight to approximately 1."
      },
      {
        "title": "Enforce a batch contract after loading",
        "body": "Load the artifact and wrap scoring in a function with an explicit float32 signature. The leading dimension may vary, but each row must have one feature.",
        "lang": "Python",
        "code": "import tensorflow as tf\n\nnet = tf.keras.models.load_model(\"scale-demo.keras\", compile=False)\n@tf.function(input_signature=[tf.TensorSpec([None, 1], tf.float32)])\ndef score(batch):\n    return net(batch, training=False)\n\nout = score(tf.constant([[3.], [4.]]))\ntf.debugging.assert_near(out, [[6.], [8.]], atol=0.001)\nprint(out.shape)",
        "result": "Output shape is (2, 1). Passing an input shaped [1, 2] should fail the declared signature."
      }
    ],
    "project": {
      "title": "Test a versioned batch scorer",
      "steps": [
        "Generate a small two-feature table and reserve several complete batches as a holdout. Fit any preprocessing statistics on training rows only.",
        "Add a normalization layer with the learned statistics inside the model and verify feature order before scoring.",
        "Reload the archive in a clean process. Compare the held-out predictions and test one wrong-width batch and one swapped feature order."
      ],
      "check": "Reloaded predictions agree within tolerance. Shape validation rejects the wrong width and your feature-name check catches a silent column swap."
    },
    "compare": "Use Keras fit for standard supervised jobs. A custom GradientTape loop is useful for inspecting several loss terms or coordinating multiple optimizers.",
    "cost": "Keep small validation runs on CPU. Large caches and deep prefetch queues consume memory. Measure time waiting for inputs before increasing parallelism or paying for additional accelerators.",
    "pitfall": "A conversion to a Python or NumPy value inside a loss expression can disconnect the tape. Keep differentiable operations in TensorFlow and print diagnostics after constructing the loss.",
    "quiz": [
      "What does the signature [None, 1] permit?",
      [
        "Any batch size with one feature per row",
        "One row with any number of features",
        "Only missing data"
      ],
      0,
      "None leaves the batch dimension flexible while the final dimension is fixed at one."
    ],
    "refs": [
      [
        "Install TensorFlow",
        "https://www.tensorflow.org/install/pip",
        "TensorFlow"
      ],
      [
        "Input pipelines",
        "https://www.tensorflow.org/guide/data",
        "TensorFlow"
      ],
      [
        "GradientTape reference",
        "https://www.tensorflow.org/api_docs/python/tf/GradientTape",
        "TensorFlow"
      ],
      [
        "Keras serialization",
        "https://www.tensorflow.org/guide/keras/serialization_and_saving",
        "TensorFlow"
      ]
    ]
  },
  "unsloth": {
    "title": "Unsloth",
    "subtitle": "Fine-tune a small model with adapters",
    "intro": "A support team wants a consistent triage format across repeated tasks. Before funding a full training run, test whether a small adapter can learn the format on a development GPU. Unsloth provides optimized training paths for supported models and hardware.",
    "flow": [
      "Base model",
      "LoRA adapters",
      "Training loss",
      "Adapter files"
    ],
    "mechanics": [
      "For a linear projection with d inputs and h outputs, a dense update has h × d entries. Low-rank adaptation, or **LoRA**, freezes the base projection and learns two smaller matrices with shapes r × d and h × r. The product supplies a rank-limited update. A 4096 × 4096 projection with rank 8 uses 65,536 adapter parameters instead of 16,777,216 dense entries.",
      "In **QLoRA**, the frozen base weights are stored at reduced precision while trainable adapter weights and their gradients use higher precision. Memory for activations, temporary buffers and optimizer state still matters. Sequence length and microbatch size can determine whether a run fits.",
      "Use tuning to change repeatable behavior such as response formatting. Keep volatile policy facts in retrieval. Split training and evaluation by underlying issue so that paraphrases of one ticket cannot inflate your estimate of generalization."
    ],
    "setup": [
      "Use a fresh supported NVIDIA GPU runtime and follow the linked Unsloth installation guide for its CUDA and PyTorch combination. In a compatible environment run `python -m pip install unsloth`. Restart the Python process and import Unsloth before other model libraries.",
      "Verify `python -c \"import unsloth, torch; print(torch.cuda.is_available())\"` reports True for this exercise. Run the blocks consecutively in one notebook. Review the model license and download size. Set a time limit on rented hardware."
    ],
    "examples": [
      {
        "title": "Attach adapters and audit the trainable weights",
        "body": "Load a compact instruction model. For this smoke test restrict adaptation to the query and value projections. Inspect the resulting trainable fraction before allocating optimizer state.",
        "lang": "Python",
        "code": "from unsloth import FastLanguageModel\nimport torch\n\nmodel, tok = FastLanguageModel.from_pretrained(\n    model_name=\"unsloth/Qwen2.5-0.5B-Instruct\",\n    max_seq_length=512, load_in_4bit=True\n)\nmodel = FastLanguageModel.get_peft_model(\n    model, r=8, lora_alpha=16, lora_dropout=0,\n    target_modules=[\"q_proj\", \"v_proj\"],\n    bias=\"none\", random_state=42\n)\nmodel.print_trainable_parameters()\nparams = [p for p in model.parameters() if p.requires_grad]\nassert params",
        "result": "The trainable parameter count should be positive and a small fraction of the base model. Review names if full projection weights are trainable."
      },
      {
        "title": "Run one masked training step",
        "body": "Continue in the same session. Mask the input prompt so only the response contributes target tokens. Use a single synthetic row to check the pipeline before trying a real instruction dataset.",
        "lang": "Python",
        "code": "model.train()\nprefix = tok.encode(\"Ticket: invoice missing\\nQueue:\", add_special_tokens=False)\nreply = tok.encode(\" billing\", add_special_tokens=False) + [tok.eos_token_id]\nids = torch.tensor([prefix + reply], device=\"cuda\")\nlabels = ids.clone()\nlabels[:, :len(prefix)] = -100\nopt = torch.optim.AdamW(params, lr=1e-4)\nopt.zero_grad(set_to_none=True)\nloss = model(input_ids=ids, labels=labels).loss\nassert torch.isfinite(loss)\nloss.backward()\nassert any(p.grad is not None for p in params)\nopt.step()\nmodel.save_pretrained(\"triage-demo\")\ntok.save_pretrained(\"triage-demo\")\nprint(loss.item())",
        "result": "Check for a finite loss and an adapter configuration and weights in triage-demo. One step only verifies that gradients and serialization work."
      }
    ],
    "project": {
      "title": "Evaluate an adapter for ticket routing",
      "steps": [
        "Prepare synthetic billing, access and reliability cases with a held-out test split and a separate ambiguous class. Use the model’s chat template consistently.",
        "Benchmark a fixed prompt before tuning. Train a bounded adapter run and record peak memory, tokens processed and model revision.",
        "Reload the adapter with the same base. Compare exact label accuracy, invalid output rate and abstention on ambiguous cases."
      ],
      "check": "Reject an adapter that improves formatting while lowering held-out accuracy or increasing incorrect confident guesses. Verify that removing it restores baseline behavior."
    },
    "compare": "Start with prompting when examples fit the context. Compare Unsloth against a standard Transformers and PEFT training loop when portability across hardware is a priority.",
    "cost": "Track GPU time, storage and failed runs. Reducing sequence length or microbatch size often frees more memory than shrinking a small adapter. Review model and deployment licensing independently.",
    "pitfall": "A template change between training and inference can undo learned formatting. Store the tokenizer and template with the adapter and compare tokenized prompts before investigating optimizer settings.",
    "quiz": [
      "What must accompany a LoRA adapter for reliable deployment?",
      [
        "Only the final loss",
        "A compatible base revision and tokenizer",
        "Every training ticket"
      ],
      1,
      "The adapter encodes changes relative to a particular base and expects a consistent input format."
    ],
    "refs": [
      [
        "Python package installation",
        "https://unsloth.ai/docs/get-started/install/pip-install",
        "Unsloth"
      ],
      [
        "LoRA hyperparameter guide",
        "https://unsloth.ai/docs/get-started/fine-tuning-llms-guide/lora-hyperparameters-guide",
        "Unsloth"
      ],
      [
        "Fine-tuning guide",
        "https://unsloth.ai/docs/get-started/fine-tuning-llms-guide",
        "Unsloth"
      ],
      [
        "Qwen2.5 0.5B Instruct model card",
        "https://huggingface.co/unsloth/Qwen2.5-0.5B-Instruct",
        "Unsloth"
      ]
    ]
  }
})
