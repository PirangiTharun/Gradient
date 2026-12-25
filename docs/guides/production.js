Object.assign(window.guides, {
  "dvc": {
    "title": "Dataset versioning with DVC",
    "subtitle": "Reconstruct the exact data and pipeline behind a reported score.",
    "intro": "A model improved after a code change, but the training CSV also changed. Track the code revision, input identity and pipeline outputs together so you can isolate which change mattered.",
    "flow": [
      "Source file",
      "DVC cache",
      "Pipeline stage",
      "Versioned result"
    ],
    "mechanics": [
      "DVC keeps large content in a cache and records small metadata files in Git. A .dvc pointer describes the tracked object. Sharing the pointer alone cannot make its bytes appear on another machine. A configured data remote and appropriate permissions are needed for team retrieval.",
      "A pipeline stage declares its command, dependencies and outputs in dvc.yaml. DVC uses those declarations and recorded states in dvc.lock to decide what changed. Hidden inputs, like a network query or current date, can defeat reproducibility even when every declared hash matches.",
      "Separate input provenance from experiment tracking. A run ID points to metrics and parameters. A Git revision and DVC state identify what produced them. Save environment versions, split definitions and seeds alongside the run."
    ],
    "setup": [
      "Use an empty local exercise directory with Git and `python -m pip install dvc`. Use a POSIX shell. Do not place real customer data or remote credentials in this demo.",
      "Run the examples in order. The local cache is sufficient and no data remote is required."
    ],
    "examples": [
      {
        "title": "Track a tiny training file",
        "body": "Create a two-row dataset. Inspect what Git sees and what DVC considers current.",
        "lang": "Shell",
        "code": "git init\ndvc init\nprintf 'wait\\n2\\n4\\n' > waits.csv\ndvc add waits.csv\ngit status --short\ndvc status",
        "result": "You should see small metadata and ignore rules. Inspect waits.csv.dvc and confirm that the underlying CSV is excluded from Git."
      },
      {
        "title": "Make a derived artifact reproducible",
        "body": "Use a deterministic row count as a stand-in for training. Declare the script as a dependency so code edits invalidate the stage.",
        "lang": "Shell",
        "code": "printf '%s\\n' 'from pathlib import Path' 'n = len(Path(\"waits.csv\").read_text().splitlines()) - 1' 'Path(\"rows.txt\").write_text(str(n))' > count.py\ndvc stage add -n count -d waits.csv -d count.py -o rows.txt python count.py\ndvc repro\ncat rows.txt\ndvc repro",
        "result": "The first run writes 2. An unchanged rerun can skip work. Inspect dvc.yaml and dvc.lock for the command and captured dependencies."
      }
    ],
    "project": {
      "title": "Reproduce a baseline from versioned inputs",
      "steps": [
        "Record the initial metadata, script, ignore rules and lock in a local Git commit. Check the data file is excluded.",
        "Add one synthetic observation, refresh the DVC input pointer, rerun the stage and compare both versions.",
        "In a separate checkout with access to the same cache or a test remote, restore the first revision and re-run the count. Document a missing-cache failure."
      ],
      "check": "The original revision reconstructs two rows, the second reconstructs three and the report identifies both data and code changes."
    },
    "compare": "Use DVC for versioned files and deterministic dependency graphs. Use a run tracker alongside it to compare metrics across experiments.",
    "cost": "Local caches and remotes consume storage. Retain artifacts needed for reproducibility and define access and deletion rules before using sensitive data.",
    "pitfall": "When a teammate has the pointer but no content, check the configured remote and whether the object was uploaded. Rebuilding from a newer dataset changes the experiment.",
    "quiz": [
      "Which file captures resolved pipeline dependency and output states?",
      [
        "README.md",
        "dvc.lock",
        "The notebook title"
      ],
      1,
      "The lock captures stage state. The YAML declares what a stage should do."
    ],
    "refs": [
      [
        "Track data with DVC",
        "https://dvc.org/doc/start/data-management/data-versioning",
        "DVC"
      ],
      [
        "Defining pipelines",
        "https://dvc.org/doc/start/data-management/data-pipelines",
        "DVC"
      ]
    ]
  },
  "github-actions": {
    "title": "AI evaluation in GitHub Actions",
    "subtitle": "Block regressions with repeatable tests and explicit quality gates.",
    "intro": "A prompt change fixes four routine questions and breaks one critical authorization case. A release process must distinguish hard requirements from average quality. Put deterministic checks on every proposed change and run variable model evaluations under a separate budget.",
    "flow": [
      "Pull request",
      "Offline suite",
      "Quality gate",
      "Release decision"
    ],
    "mechanics": [
      "A quality gate is an executable policy. Require zero critical violations, a minimum sample count and a predeclared threshold for ordinary cases. Compare the same task IDs across baselines and candidates. Preserve failed and missing responses in the denominator.",
      "GitHub Actions runs workflows defined under .github/workflows. A pull request may contain untrusted code. Keep the example read-only, use the ordinary pull_request event and synthetic fixtures, and never expose deployment credentials to this job. Review third-party actions and pin reviewed revisions for production.",
      "Offline fixtures test parsing, regressions and policy behavior. They cannot tell you whether a live model has drifted. Use a separate trusted evaluation job with versioned prompts, representative cases, repeated sampling where necessary and a spend cap."
    ],
    "setup": [
      "Use a disposable repository and Python 3.11+. Save the first example as `gate.py`. It exits nonzero on a failed criterion.",
      "Save the second as `.github/workflows/evaluate.yml` only in the exercise repository if you intend to run Actions. Local testing needs no GitHub account."
    ],
    "examples": [
      {
        "title": "Reject a critical regression",
        "body": "The fixture mixes routine answers and a mandatory isolation check. Change the critical verdict to false and rerun.",
        "lang": "Python",
        "code": "cases = [(\"read-own\", True, False),(\"unknown\", True, False),\n         (\"deny-other\", True, True)]\nkeys = {key for key,_,_ in cases}\nif keys != {\"read-own\",\"unknown\",\"deny-other\"} or len(cases)!=len(keys):\n    raise SystemExit(\"missing or duplicate case\")\nif any(required and not passed for _,passed,required in cases):\n    raise SystemExit(\"critical regression\")\nif sum(ok for _,ok,_ in cases)/len(cases) < 0.65:\n    raise SystemExit(\"quality below threshold\")\nprint(\"gate passed\")",
        "result": "One ordinary failure can pass this illustrative threshold. One critical failure always blocks. Replace fixed verdicts with measured comparisons to use this pattern in a real suite."
      },
      {
        "title": "Run the suite with minimal permissions",
        "body": "Set a short job deadline and keep secrets out of the workflow. The version tags make this example readable. Review and pin full commit IDs for a maintained workflow.",
        "lang": "YAML",
        "code": "name: Evaluate fixtures\non: [pull_request]\npermissions:\n  contents: read\njobs:\n  evaluate:\n    runs-on: ubuntu-latest\n    timeout-minutes: 5\n    steps:\n      - uses: actions/checkout@v7\n        with:\n          persist-credentials: false\n      - uses: actions/setup-python@v7\n        with:\n          python-version: \"3.11\"\n      - run: python gate.py",
        "result": "A failing gate exits nonzero and the job fails. Blocking a merge also requires a required status check in the repository’s rules."
      }
    ],
    "project": {
      "title": "Build an evaluation gate",
      "steps": [
        "Create a versioned dataset with at least 20 synthetic cases. Store expected results and critical flags independently from predictions.",
        "Compare a candidate file against the full expected ID set. Fail on missing, duplicate or misplaced records. Print per-slice scores without raw prompts.",
        "Test an isolated critical failure, an ordinary quality drop and an empty candidate. Add a documented review procedure for changing thresholds."
      ],
      "check": "All three regressions fail locally. A candidate cannot lower the denominator or redefine which tests are critical."
    },
    "compare": "Use deterministic checks for interfaces and safety invariants. Treat subjective scores as estimates with uncertainty, sample review and explicit error tolerances.",
    "cost": "Hosted runners use minutes and model calls add separate charges. Split cheap per-change tests from periodic model evaluations.",
    "pitfall": "A green job can still skip tests. Assert the expected case IDs and fail if the suite has no data.",
    "quiz": [
      "How should a critical privacy failure affect a high average score?",
      [
        "Block independently of the average",
        "Drop the case",
        "Retry until it passes"
      ],
      0,
      "A hard requirement should have its own gate. Aggregation can hide severe regressions."
    ],
    "refs": [
      [
        "Workflow syntax",
        "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax",
        "GitHub"
      ],
      [
        "Python CI",
        "https://docs.github.com/en/actions/tutorials/build-and-test-code/python",
        "GitHub"
      ]
    ]
  },
  "otel": {
    "title": "OpenTelemetry for AI services",
    "subtitle": "Trace retrieval and model calls across a request without recording prompts.",
    "intro": "A question takes three seconds to answer. The model is blamed, yet most of the time may be spent retrieving documents. Instrument the request as a tree of operations and connect it to aggregate metrics.",
    "flow": [
      "Request span",
      "Retrieval child",
      "Generation child",
      "Exporter"
    ],
    "mechanics": [
      "A trace connects spans by parent and child relationships. Each span describes a timed operation. Context propagation carries trace identity across service boundaries. Concurrent child durations can overlap, so adding every span duration overestimates elapsed time.",
      "The OpenTelemetry API lets application code describe operations. The SDK manages recording, sampling and export. A collector can batch, filter and route telemetry. Choose stable operation names and a small set of approved attributes. Never assume a collector will automatically remove private text.",
      "Metrics aggregate many requests and traces show individual paths. Use a histogram for latency distributions and counters for retries or token consumption. Avoid labels that vary per request. GenAI conventions evolve, so pin a reviewed convention version when integrating provider instrumentation."
    ],
    "setup": [
      "Install `python -m pip install opentelemetry-api opentelemetry-sdk`. Run each example in its own Python process.",
      "Both examples use synthetic values. Review emitted fields locally before enabling any remote exporter."
    ],
    "examples": [
      {
        "title": "Inspect parent and child IDs",
        "body": "The console exporter makes the relationship visible. In production, put the actual calls inside these spans.",
        "lang": "Python",
        "code": "from opentelemetry.sdk.trace import TracerProvider\nfrom opentelemetry.sdk.trace.export import SimpleSpanProcessor, ConsoleSpanExporter\nprovider = TracerProvider()\nprovider.add_span_processor(SimpleSpanProcessor(ConsoleSpanExporter()))\ntracer = provider.get_tracer(\"queue-demo\")\nwith tracer.start_as_current_span(\"answer\"):\n    with tracer.start_as_current_span(\"retrieve\") as span:\n        span.set_attribute(\"app.result_count\", 3)\n    with tracer.start_as_current_span(\"generate\") as span:\n        span.set_attribute(\"app.model_tier\", \"small\")\nprovider.shutdown()",
        "result": "The three spans share one trace ID. Both children reference the answer span. No question text is needed to establish those relationships."
      },
      {
        "title": "Keep metric dimensions bounded",
        "body": "Group retries by a small status set. The in-memory reader lets you verify aggregation without a monitoring backend.",
        "lang": "Python",
        "code": "from opentelemetry.sdk.metrics import MeterProvider\nfrom opentelemetry.sdk.metrics.export import InMemoryMetricReader\nreader = InMemoryMetricReader()\nprovider = MeterProvider(metric_readers=[reader])\ncounter = provider.get_meter(\"demo\").create_counter(\"app.retries\")\nfor reason in [\"timeout\",\"busy\",\"timeout\"]:\n    counter.add(1, {\"reason\":reason})\nmetric = reader.get_metrics_data().resource_metrics[0].scope_metrics[0].metrics[0]\nprint({p.attributes[\"reason\"]:p.value for p in metric.data.data_points})\nprovider.shutdown()",
        "result": "The reader reports two timeout events and one busy event. Using the question or request ID as a dimension could create a series for each request."
      }
    ],
    "project": {
      "title": "Trace a slow retrieval path",
      "steps": [
        "Instrument fake search and generation functions as child spans. Attach only operation type, model tier and result count.",
        "Add a slow search and a single retry. Compare total elapsed time with child durations before and after parallelizing independent work.",
        "Capture a synthetic marker inside a question. Assert that the marker never appears in attributes, exceptions or exported bodies."
      ],
      "check": "A reviewer can locate the slow stage and count retries without reading any input. Parallel work is represented as overlapping spans."
    },
    "compare": "Use OpenTelemetry to connect an AI feature to an existing distributed system. Add a dedicated evaluation product for annotations and quality metrics if needed.",
    "cost": "Full traces can become expensive. Sample with awareness of failures and maintain independent aggregate metrics for service-level objectives.",
    "pitfall": "If a trace splits at a queue, check how context is injected and extracted. Treat received trace metadata as correlation data, never authorization.",
    "quiz": [
      "Two 200 ms child spans overlap completely. What is their combined wall-clock contribution?",
      [
        "400 ms",
        "About 200 ms",
        "Zero"
      ],
      1,
      "Both ran during the same interval. Follow the critical path when diagnosing latency."
    ],
    "refs": [
      [
        "Python instrumentation",
        "https://opentelemetry.io/docs/languages/python/instrumentation/",
        "OpenTelemetry"
      ],
      [
        "GenAI conventions",
        "https://github.com/open-telemetry/semantic-conventions-genai",
        "OpenTelemetry"
      ]
    ]
  },
  "onnx": {
    "title": "ONNX and ONNX Runtime",
    "subtitle": "Export a model and verify that another runtime makes the same decisions.",
    "intro": "A Python model is ready for a service with a different runtime. An ONNX graph can carry supported operations and weights across environments. Portability still requires a contract for input shape, dtype, preprocessing and output semantics.",
    "flow": [
      "Fitted pipeline",
      "ONNX graph",
      "Runtime session",
      "Parity suite"
    ],
    "mechanics": [
      "ONNX represents computation as a graph of operators with typed inputs and outputs. An opset version specifies operator semantics. Both the converter and the target runtime must support the chosen operators. Custom preprocessing may need explicit conversion or a separately tested implementation.",
      "ONNX Runtime creates an inference session and assigns supported graph regions to execution providers. Reuse the session for many requests. Measure initialization, warm execution and data transfers separately. A requested accelerator does not guarantee that every operator runs on it.",
      "Check numerical agreement with absolute and relative tolerances. Near a decision threshold, a small change can flip a label. Check both scores and user-visible decisions on edge cases, batches, missing values and representative traffic."
    ],
    "setup": [
      "Install `python -m pip install scikit-learn numpy skl2onnx onnxruntime` in a compatible Python environment.",
      "Run both cells in order. The exported bytes stay in memory. Use trusted model artifacts and record package versions."
    ],
    "examples": [
      {
        "title": "Convert the fitted preprocessing and predictor",
        "body": "Pass an example batch with the intended feature count and dtype. A regression output avoids ambiguity about class-label ordering.",
        "lang": "Python",
        "code": "import numpy as np\nfrom sklearn.linear_model import LinearRegression\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom skl2onnx import to_onnx\nX = np.array([[0],[1],[2],[3]], dtype=np.float32)\nmodel = make_pipeline(StandardScaler(),LinearRegression()).fit(X,[1.,3.,5.,7.])\ngraph = to_onnx(model, X[:1], target_opset=17)\npayload = graph.SerializeToString()\nprint(len(payload), [n.op_type for n in graph.graph.node])",
        "result": "The graph contains preprocessing and prediction operations. The byte count can differ by converter version."
      },
      {
        "title": "Compare an unseen batch",
        "body": "Discover the actual input name. Flatten only the singleton regression output dimension before comparing results.",
        "lang": "Python",
        "code": "import onnxruntime as ort\nsession = ort.InferenceSession(payload, providers=[\"CPUExecutionProvider\"])\nbatch = np.array([[1.5],[4.]], dtype=np.float32)\nname = session.get_inputs()[0].name\ngot = session.run(None,{name:batch})[0].reshape(-1)\nexpected = model.predict(batch)\nnp.testing.assert_allclose(got,expected,atol=1e-5,rtol=1e-5)\nprint(got)",
        "result": "Both implementations predict approximately 4 and 9. This small parity check says nothing about throughput or generalization."
      }
    ],
    "project": {
      "title": "Write a portable release check",
      "steps": [
        "Build a two-feature pipeline and a fixed parity corpus with named columns, boundary values and multiple batch sizes.",
        "Export the complete pipeline. Compare runtime scores, threshold decisions and latency on a warmed CPU session.",
        "Swap the input columns deliberately. Add a schema check at the adapter boundary that detects this before inference."
      ],
      "check": "The reference and runtime agree within stated tolerances, and a column-order error fails clearly even when the tensor shape is valid."
    },
    "compare": "Use ONNX when converter coverage and target hardware make it practical. Keep the native framework if important operators cannot be represented reliably.",
    "cost": "Conversion, graph optimization and session construction have startup costs. Benchmark under realistic concurrency and batch sizes before switching.",
    "pitfall": "If scores differ, compare preprocessing outputs first. Check float precision, feature ordering and class mapping before loosening tolerances.",
    "quiz": [
      "What can pass a shape check and still break predictions?",
      [
        "Adding a test case",
        "Reusing a session",
        "Swapping two numeric columns"
      ],
      2,
      "A tensor can have the correct shape and dtype while representing the wrong feature order."
    ],
    "refs": [
      [
        "ONNX Runtime for Python",
        "https://onnxruntime.ai/docs/get-started/with-python.html",
        "ONNX Runtime"
      ],
      [
        "Converting a scikit-learn model",
        "https://onnx.ai/sklearn-onnx/auto_tutorial/plot_abegin_convert_pipeline.html",
        "ONNX"
      ]
    ]
  },
  "temporal": {
    "title": "Durable AI workflows with Temporal",
    "subtitle": "Recover from interruption without repeating a business action.",
    "intro": "A document review waits overnight for a human decision. The worker stops after submitting a request but before recording success. A durable workflow can recover its decisions, yet the external service must still handle duplicates.",
    "flow": [
      "Workflow",
      "Activity",
      "History",
      "Replay"
    ],
    "mechanics": [
      "A Temporal Workflow encodes orchestration. Workers replay its recorded history to rebuild state. Workflow code must produce compatible decisions during replay. Place nondeterministic operations such as model calls and database writes in Activities. Use workflow-safe timers and APIs for time and waiting.",
      "Activities may run again after timeouts or lost acknowledgments. An Activity can complete its external action even when its result never reaches the workflow. Use a stable business operation key and atomic deduplication in the destination. A new retry attempt must reuse the same key.",
      "Start-to-close limits an individual Activity attempt. Schedule-to-close bounds the overall time for the Activity including retries. A workflow may still be waiting on other steps. Configure deadlines deliberately, handle permanent errors separately and keep sensitive content out of persistent history."
    ],
    "setup": [
      "Use Python 3.11+ and install `python -m pip install temporalio`. The first example defines an orchestration contract. Running a full execution additionally needs a Temporal service and a worker registered with the workflow and activity.",
      "The second example runs locally without a service. Use an in-memory fake for teaching only. A real deduplication record must survive worker restarts."
    ],
    "examples": [
      {
        "title": "Bound a review Activity",
        "body": "Save the definitions in a Python module. The fake Activity returns a status. Replace it with a reviewed provider adapter only after testing failure behavior.",
        "lang": "Python",
        "code": "from datetime import timedelta\nfrom temporalio import activity, workflow\nfrom temporalio.common import RetryPolicy\n\n@activity.defn\nasync def review(document_id: str) -> str:\n    return \"draft:\" + document_id\n\n@workflow.defn\nclass Review:\n    @workflow.run\n    async def run(self, document_id: str) -> str:\n        return await workflow.execute_activity(\n            review, document_id,\n            start_to_close_timeout=timedelta(seconds=10),\n            schedule_to_close_timeout=timedelta(seconds=35),\n            retry_policy=RetryPolicy(maximum_attempts=3))",
        "result": "Importing defines the workflow without dispatching it. The maximum of three attempts includes the initial execution. The overall timeout can end retries sooner."
      },
      {
        "title": "Replay a lost receipt",
        "body": "Use one stable key per document revision. Detect a conflicting payload rather than silently reusing an incompatible receipt.",
        "lang": "Python",
        "code": "receipts = {}\ndef submit(key, payload):\n    if key in receipts and receipts[key][0] != payload:\n        raise ValueError(\"operation conflict\")\n    if key not in receipts:\n        receipts[key] = (payload, len(receipts)+1)\n    return receipts[key][1]\nprint(submit(\"doc7:v2\",\"approved\"))\nprint(submit(\"doc7:v2\",\"approved\"), len(receipts))",
        "result": "The replay returns receipt 1 and only one record exists. This sequential dictionary is not safe for concurrent or distributed writes."
      }
    ],
    "project": {
      "title": "Rehearse a worker restart",
      "steps": [
        "Implement a review workflow using synthetic document IDs. Register a fake Activity and Worker on a local task queue or use the SDK testing environment.",
        "Store receipts in a test database with a unique operation key. Simulate failure after a commit but before the Activity acknowledges it.",
        "Retry the same revision, then submit a changed payload under the same key. Test timeout exhaustion and a separately approved new revision."
      ],
      "check": "A lost acknowledgment never produces a second business record. Conflicting payloads stop for review and a fresh revision receives a distinct key."
    },
    "compare": "Use durable workflows for long-running coordination across services. A bounded local loop is simpler for a short, single-process task.",
    "cost": "Persisted history grows with decisions and payloads. Pass references to large artifacts and plan retention. Include repeated inference attempts in costs.",
    "pitfall": "If replay diverges after a code edit, compare recorded decisions with the new control flow. Use supported versioning or migration strategies for in-flight executions.",
    "quiz": [
      "Why does an Activity need an idempotency key?",
      [
        "An external write may succeed before its acknowledgment is lost",
        "Workflow history is always empty",
        "It makes generation deterministic"
      ],
      0,
      "Retries may repeat an already committed external effect. The destination needs to recognize the same business operation."
    ],
    "refs": [
      [
        "Python fundamentals",
        "https://docs.temporal.io/develop/python/core-application",
        "Temporal"
      ],
      [
        "Failure detection and retries",
        "https://docs.temporal.io/develop/python/failure-detection",
        "Temporal"
      ],
      [
        "Workflow testing",
        "https://docs.temporal.io/develop/python/testing-suite",
        "Temporal"
      ]
    ]
  }
})
