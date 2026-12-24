Object.assign(window.guides, {
  "langsmith": {
    "title": "LangSmith",
    "subtitle": "Locate a bug inside an agent",
    "intro": "A support assistant replies “unknown” to a valid order number. A log of its final answer gives few clues. Use LangSmith to inspect what reached the lookup function, check the returned record and turn the mistake into a repeatable test.",
    "flow": [
      "Call agent",
      "Inspect runs",
      "Save case",
      "Replay fix"
    ],
    "mechanics": [
      "One **trace** captures a request. Its **runs** record individual calls, inputs, outputs, errors and timing. A function decorated with `@traceable` creates a run. Calling a second decorated function inside it creates a child under the active context. Give tools stable names so repeated requests are easy to compare.",
      "The root duration includes the time spent in its children. Adding every duration double counts work. To investigate a slow answer, follow the timeline and check which calls overlap. To investigate a wrong answer, compare the input and output at each boundary.",
      "A dataset stores examples with inputs and optional expected outputs. Running a candidate on a fixed dataset creates an experiment. Use a deterministic evaluator for a field like order state. Label ambiguous cases with a reviewer before treating their scores as reliable."
    ],
    "setup": [
      "Create a test agent in your LangSmith workspace. In a fresh Python environment run `python -m pip install -U \"langsmith>=0.14.9\"` for agent routing. Supply the workspace key as `LANGSMITH_API_KEY` through a secret manager and set `LANGSMITH_ENDPOINT` for your region if needed.",
      "Set `LANGSMITH_TRACING=true`, `LANGSMITH_AGENT_ID` to your agent identifier and `LANGSMITH_AGENT_ENVIRONMENT=local`. This environment name labels traces sent to your workspace. Use only synthetic inputs and verify the first trace there."
    ],
    "examples": [
      {
        "title": "Trace a case mismatch",
        "body": "Save this as a Python script. The fake database uses uppercase IDs. Compare the argument received by the tool with its lookup keys.",
        "lang": "Python",
        "code": "from langsmith import traceable\n\n@traceable(run_type=\"tool\", name=\"Order lookup\")\ndef lookup(key):\n    return {\"A7\": \"packed\"}.get(key, \"unknown\")\n\n@traceable\ndef answer(text):\n    return lookup(text.strip())\n\nprint(answer(\" a7 \"))",
        "result": "The script prints unknown. The child received a7 without spaces. Adding `.upper()` after `.strip()` restores packed."
      },
      {
        "title": "Keep a local probe out of tracing",
        "body": "Run this as a separate script. The same decorated function executes twice. Scope the diagnostic call with a tracing context and then inspect newly arrived runs.",
        "lang": "Python",
        "code": "from langsmith import traceable, tracing_context\n\n@traceable\ndef state(key):\n    return {\"A7\": \"packed\"}.get(key.upper(), \"unknown\")\n\nwith tracing_context(enabled=False):\n    print(state(\"probe-01\"))\nprint(state(\"a7\"))",
        "result": "Both calls execute, printing unknown and packed. Only a7 should appear as a new state run. This setting covers the decorator. Check other loggers separately."
      }
    ],
    "project": {
      "title": "Build an order lookup regression suite",
      "steps": [
        "Save the failing trace input as a dataset example. Add the expected state packed after checking the fixture.",
        "Add uppercase, blank and missing IDs with expected states packed, unknown and unknown. Preserve the original spacing in the first case.",
        "Run both versions against those four inputs. Compare each returned state to its label and inspect the first disagreement in the run tree."
      ],
      "check": "The original passes three of four. The corrected function passes all four. A fallback that always returns packed fails the two unknown cases."
    },
    "compare": "Pick LangSmith for a team that wants traces and dataset experiments beside LangChain agents. Phoenix is useful for inspecting OpenTelemetry spans on a local workstation.",
    "cost": "LangSmith plans include trace allowances and charge for additional usage. Forecast traces per day and retention needs. Budget separately for any model calls during replays.",
    "pitfall": "Disabling tracing inside a function can be too late. An outer decorator may have captured its arguments. Sanitize before the first traced call and verify the exported fields.",
    "quiz": [
      "A root takes 800 ms and contains a single 500 ms tool run. What elapsed time did the caller spend inside the root?",
      [
        "500 ms",
        "1,300 ms",
        "800 ms"
      ],
      2,
      "The tool interval sits within the root. The remaining 300 ms could include other computation or waiting."
    ],
    "refs": [
      [
        "Route traces to an agent and environment",
        "https://docs.langchain.com/langsmith/log-traces-to-agent",
        "LangChain"
      ],
      [
        "Instrument functions with traceable",
        "https://docs.langchain.com/langsmith/annotate-code",
        "LangChain"
      ],
      [
        "Evaluate agents on datasets",
        "https://docs.langchain.com/langsmith/evaluate-llm-application",
        "LangChain"
      ],
      [
        "Trace allowances and plans",
        "https://www.langchain.com/pricing",
        "LangChain"
      ]
    ]
  },
  "langfuse": {
    "title": "Langfuse",
    "subtitle": "Follow a conversation across multiple requests",
    "intro": "A user asks for the status of a ticket and then asks “what about yesterday?” Each HTTP request looks reasonable in isolation. Langfuse lets you group turns, inspect their component operations and see whether the application actually carried the ticket ID forward.",
    "flow": [
      "Start trace",
      "Record step",
      "Group turns",
      "Review session"
    ],
    "mechanics": [
      "A **trace** describes one execution. Its observations can include spans for ordinary work and generations for calls to models. The active OpenTelemetry context connects children to their parent. The `@observe()` decorator captures arguments and return values by default. A context manager gives finer control over what you record.",
      "A **session** groups related traces by an application-supplied identifier. It lets a reviewer reconstruct the order of requests. The application still has to retrieve earlier state and insert relevant facts into a subsequent prompt. Use a random conversation identifier instead of an email address.",
      "In Python SDK v4, use `propagate_attributes` around the work that should share identifiers and tags. It applies attributes to the active observation and descendants in scope. Older examples that mutate the trace with `update_current_trace` need migration. Export filters can also exclude spans from unrelated OpenTelemetry libraries."
    ],
    "setup": [
      "Create a disposable Langfuse project. In an isolated Python environment run `python -m pip install \"langfuse>=4,<5\"`. Set `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY` and `LANGFUSE_BASE_URL` from your project's regional setup screen, outside source control.",
      "Run each script separately with synthetic data. Open your project's traces, confirm the expected names and inspect the saved payloads. `flush()` drains pending exports before short scripts exit."
    ],
    "examples": [
      {
        "title": "Find the missing context",
        "body": "Simulate two separate requests with a common session ID. A fresh identifier keeps reruns separate. Deliberately omit the ticket from the second request.",
        "lang": "Python",
        "code": "from uuid import uuid4\nfrom langfuse import get_client, observe, propagate_attributes\n\nsession = uuid4().hex\n\n@observe()\ndef turn(question, ticket):\n    with propagate_attributes(session_id=session):\n        return \"open\" if ticket == \"T7\" else \"ask for ID\"\n\nprint(session, turn(\"Status?\", \"T7\"))\nprint(turn(\"And yesterday?\", None))\nget_client().flush()",
        "result": "Find two traces grouped under the printed session. The second returns ask for ID because its ticket argument was empty."
      },
      {
        "title": "Record counts without the draft",
        "body": "Manually create two spans. Pass only the length of a mock draft and the policy result to the SDK. Inspect both observations for accidental text capture.",
        "lang": "Python",
        "code": "from langfuse import get_client\n\nclient = get_client()\ndraft = \"sample\"\nwith client.start_as_current_observation(\n    name=\"review\", as_type=\"span\"\n) as parent:\n    with client.start_as_current_observation(\n        name=\"length-check\", as_type=\"span\",\n        input={\"chars\": len(draft)}\n    ) as child:\n        ok = len(draft) <= 5\n        child.update(output={\"ok\": ok})\n    parent.update(output={\"route\": \"pass\" if ok else \"revise\"})\nclient.flush()",
        "result": "The child records six characters and false. The parent records revise. Neither span should contain the word sample in its input or output."
      }
    ],
    "project": {
      "title": "Audit a two-turn support flow",
      "steps": [
        "Implement a dictionary mapping synthetic session IDs to the most recent ticket. Look up history only within the current session.",
        "Run two conversations in interleaved order. Give one T7 and one T8 with distinct states. Record a child observation for each lookup.",
        "Repeat with the second session's state removed. Review grouped traces and document where a missing ID becomes a clarification request."
      ],
      "check": "Each session has two traces. The second turn uses its own ticket or requests an ID. Fail the test if one conversation inherits the other ticket."
    },
    "compare": "Use Langfuse when conversational review and session grouping drive debugging. MLflow suits teams comparing model parameters and experiment metrics alongside traces.",
    "cost": "Hosted plans meter usage units. Estimate observations per request and total requests, then compare the actual project usage. A detailed inner loop can create many observations.",
    "pitfall": "Missing session labels often mean child observations started before attribute propagation. Move the context higher and examine the exported child fields after a fresh request.",
    "quiz": [
      "Two traces share a session. Why might the agent still forget the ticket?",
      [
        "The app omitted prior state from the request",
        "The session automatically discarded its first trace",
        "A generation always needs a new session"
      ],
      0,
      "Grouping traces provides review context. The application must separately load and supply any needed history."
    ],
    "refs": [
      [
        "Set up a tracing project",
        "https://langfuse.com/docs/observability/get-started",
        "Langfuse"
      ],
      [
        "Create nested observations",
        "https://langfuse.com/docs/observability/sdk/instrumentation",
        "Langfuse"
      ],
      [
        "Migrate Python from v3 to v4",
        "https://langfuse.com/docs/observability/sdk/upgrade-path/python-v3-to-v4",
        "Langfuse"
      ],
      [
        "Hosted usage units and plans",
        "https://langfuse.com/pricing",
        "Langfuse"
      ]
    ]
  },
  "phoenix": {
    "title": "Arize Phoenix",
    "subtitle": "Inspect retrieval with local OpenTelemetry traces",
    "intro": "A documentation assistant returns no sources after a search change. Did the search engine fail, or did a filter discard the results? Run Phoenix locally and mark both operations so you can inspect the exact boundary where the documents disappeared.",
    "flow": [
      "Instrument",
      "Export OTLP",
      "View spans",
      "Check filter"
    ],
    "mechanics": [
      "OpenTelemetry records operations as **spans**. Each span has timestamps, a trace identifier and, when nested, a parent identifier. A tracer provider configures how completed spans are processed. An exporter sends them over the OpenTelemetry Protocol, or OTLP, to a collector such as Phoenix.",
      "OpenInference adds AI-specific conventions. A CHAIN can represent the overall request, a RETRIEVER the document search and an LLM the model invocation. The `openinference.span.kind` attribute tells Phoenix which operation to display. Generic OpenTelemetry client and server roles describe the network relationship separately.",
      "Use decorators for functions and a span context manager for a block of code. An operation can run successfully and still return an empty list. Record the count and evaluate whether the query should have matched so service reliability and retrieval quality stay distinguishable."
    ],
    "setup": [
      "Create a clean Python environment, run `python -m pip install -U arize-phoenix arize-phoenix-otel` and start `phoenix serve`. Keep `PHOENIX_HOST` set to `127.0.0.1` for a private local lab. Open `http://127.0.0.1:6006`.",
      "In a second terminal using that environment run each example as a separate script. Use a clean directory without inherited collector credentials. Confirm the search-lab project appears after the first call. These examples send synthetic spans over HTTP."
    ],
    "examples": [
      {
        "title": "Locate a filter mistake",
        "body": "A mock search returns two confidence scores for a known query. Inspect its child output alongside the parent result after applying a stringent cutoff.",
        "lang": "Python",
        "code": "from phoenix.otel import register\n\nprovider = register(project_name=\"search-lab\",\n    endpoint=\"http://127.0.0.1:6006/v1/traces\")\ntracer = provider.get_tracer(__name__)\n\n@tracer.chain\ndef search(query):\n    return [0.8, 0.6] if query == \"invoice\" else []\n\n@tracer.chain\ndef answer(query):\n    return [s for s in search(query) if s >= 0.9]\n\nprint(answer(\"invoice\"))\nprovider.force_flush()",
        "result": "The parent returns an empty list despite two child scores. Reduce the threshold to 0.7 and check that only 0.8 survives. Both functions are ordinary chains in this diagnostic mock."
      },
      {
        "title": "Track candidate loss without text",
        "body": "Record explicit operation type, aggregate counts and success status. This captures a retrieval stage while keeping document bodies outside the span.",
        "lang": "Python",
        "code": "from opentelemetry.trace import Status, StatusCode\nfrom phoenix.otel import register\n\nprovider = register(project_name=\"search-lab\",\n    endpoint=\"http://127.0.0.1:6006/v1/traces\")\ntracer = provider.get_tracer(__name__)\n\nscores = [0.2, 0.7, 0.85]\nwith tracer.start_as_current_span(\n    \"candidate-search\", openinference_span_kind=\"retriever\"\n) as span:\n    span.set_input({\"cutoff\": 0.7})\n    kept = sum(score >= 0.7 for score in scores)\n    span.set_output({\"seen\": len(scores), \"kept\": kept})\n    span.set_status(Status(StatusCode.OK))\nprovider.force_flush()",
        "result": "Phoenix shows a RETRIEVER span with three candidates and two kept. A strict greater-than comparison would discard the boundary value and produce one."
      }
    ],
    "project": {
      "title": "Diagnose a retrieval regression",
      "steps": [
        "Make five synthetic queries, four with known relevant document IDs and one with no answer. Assign each candidate a score.",
        "Trace the candidate and filter stages separately. Log only synthetic IDs and scores. Replay cutoffs of 0.5 and 0.8 on identical inputs.",
        "Count how often a relevant ID survives for the four answerable queries. Separately count false matches for the unanswerable query."
      ],
      "check": "Find one trace with candidates and zero survivors. Explain which stage lost the correct ID. An unknown query with zero candidates should leave a successful empty span."
    },
    "compare": "Choose Phoenix for local inspection and OpenInference conventions. LangSmith is convenient when a team already keeps its labeled agent datasets in that workspace.",
    "cost": "Self-hosting uses your machine's CPU, disk and administration time. Size the database from sampled span counts and payload sizes. Set a retention policy before sustained use.",
    "pitfall": "A UI can load while the exporter points at the wrong port. Verify the complete HTTP path `/v1/traces` on 6006. The default local gRPC listener uses 4317.",
    "quiz": [
      "Where should you investigate when a search child returns two candidates but its parent returns an empty list?",
      [
        "The browser theme",
        "Filtering and selection in the parent",
        "Collector credentials"
      ],
      1,
      "Both spans arrived and the child produced candidates. Inspect what the parent did with those results."
    ],
    "refs": [
      [
        "Phoenix installation and local server",
        "https://github.com/Arize-ai/phoenix",
        "Arize AI"
      ],
      [
        "Register a Python OTLP exporter",
        "https://arize.com/docs/phoenix/sdk-api-reference/python/arize-phoenix-otel",
        "Arize AI"
      ],
      [
        "OpenInference span kinds and examples",
        "https://arize.com/docs/phoenix/tracing/concepts-tracing/otel-openinference/span-kinds",
        "Arize AI"
      ],
      [
        "Server binding and trace retention",
        "https://arize.com/docs/phoenix/self-hosting/configuration",
        "Arize AI"
      ]
    ]
  },
  "mlflow": {
    "title": "MLflow",
    "subtitle": "Compare thresholds and trace incorrect decisions",
    "intro": "A team changes the confidence threshold for automatic ticket routing. Overall accuracy improves, but one urgent case gets sent to the wrong queue. Use MLflow Tracking to compare the settings and MLflow Tracing to replay the decision that needs attention.",
    "flow": [
      "Log settings",
      "Score runs",
      "Trace case",
      "Review errors"
    ],
    "mechanics": [
      "An **experiment** groups related work. Each tracking **run** stores a particular configuration and its outcomes. Parameters describe choices fixed for that run, such as a threshold. Metrics are numeric measurements, optionally recorded at successive steps. Artifacts can hold a confusion matrix, model or sanitized prediction file.",
      "A **trace** captures one invocation as a tree of spans. Decorated Python functions automatically record inputs, outputs and execution details. Inspect a trace to explain a particular error. Use aggregate metrics across the same validation examples to decide whether the error is widespread.",
      "The tracking server exposes an API and UI. Metadata and large artifacts can use different storage systems. Record the data revision and model identifier in every comparison. A score change is hard to interpret if the validation set changed at the same time."
    ],
    "setup": [
      "In a fresh environment install the full package with `python -m pip install -U mlflow`. Start `mlflow server --host 127.0.0.1 --port 5000` from a dedicated working directory and open `http://127.0.0.1:5000`.",
      "Run the examples from a second terminal in the same environment. Both point to the server explicitly. Open routing-lab and check the runs and traces views separately. Keep the local server private."
    ],
    "examples": [
      {
        "title": "Compare two thresholds",
        "body": "Each pair contains a simulated score and the correct binary routing label. Treat equality as positive. Create a separate run for each threshold.",
        "lang": "Python",
        "code": "import mlflow\n\nmlflow.set_tracking_uri(\"http://127.0.0.1:5000\")\nmlflow.set_experiment(\"routing-lab\")\ncases = [(0.9, 1), (0.7, 0), (0.6, 1), (0.2, 0)]\nfor threshold in (0.6, 0.8):\n    with mlflow.start_run():\n        guesses = [(s >= threshold, y) for s, y in cases]\n        correct = sum(p == y for p, y in guesses)\n        missed = sum(not p and y == 1 for p, y in guesses)\n        mlflow.log_param(\"threshold\", threshold)\n        mlflow.log_param(\"dataset\", \"fixture-v1\")\n        mlflow.log_metric(\"accuracy\", correct / len(cases))\n        mlflow.log_metric(\"missed\", missed)",
        "result": "Both runs reach 0.75 accuracy. At 0.6 one negative is routed as positive. At 0.8 one positive is missed. Sort by missed to expose the difference."
      },
      {
        "title": "Replay a missed positive",
        "body": "Run one synthetic case through nested traced functions. Inspect the threshold argument and Boolean return before examining the final routing label.",
        "lang": "Python",
        "code": "import mlflow\n\nmlflow.set_tracking_uri(\"http://127.0.0.1:5000\")\nmlflow.set_experiment(\"routing-lab\")\n\n@mlflow.trace\ndef qualifies(score, threshold):\n    return score >= threshold\n\n@mlflow.trace\ndef route(score, threshold):\n    return \"urgent\" if qualifies(score, threshold) else \"normal\"\n\nprint(route(0.6, 0.8))",
        "result": "The route span returns normal and its child returns false. Repeat with a threshold of 0.6 to get urgent. This is a separate replay in the same experiment."
      }
    ],
    "project": {
      "title": "Build a cost-sensitive routing report",
      "steps": [
        "Create a fixed validation file with at least twelve artificial scores and labels. Reserve four more for a final check.",
        "Log one run per threshold, counting false positives and false negatives. Define an illustrative cost of five units per missed positive and one per false alarm.",
        "Choose the lowest validation cost, replay each mistake under tracing and test the selected threshold once on the reserved rows."
      ],
      "check": "The first example should cost one unit at 0.6 and five at 0.8. Include a boundary case and fail the check if a change silently switches equality handling."
    },
    "compare": "Pick MLflow for teams already comparing model runs and saved artifacts. Langfuse offers a conversation-focused view for diagnosing behavior across user turns.",
    "cost": "Local tracking consumes storage and compute. Hosted infrastructure and model calls incur separate costs. Monitor artifact growth, trace volume and database backup size.",
    "pitfall": "An empty UI often means the client wrote to a different tracking destination. Print `mlflow.get_tracking_uri()` before opening a run and compare its address with the UI.",
    "quiz": [
      "What distinguishes two runs with equal accuracy when urgent tickets are costly to miss?",
      [
        "A longer experiment name",
        "A larger artifact file",
        "The false-negative count"
      ],
      2,
      "Accuracy weights both error types equally. Counting missed positives reveals which configuration creates more of the expensive error."
    ],
    "refs": [
      [
        "Run a tracking experiment",
        "https://mlflow.org/docs/latest/ml/getting-started/quickstart/",
        "MLflow"
      ],
      [
        "Trace functions and nested calls",
        "https://mlflow.org/docs/latest/genai/tracing/app-instrumentation/manual-tracing/",
        "MLflow"
      ],
      [
        "Configure the tracking server",
        "https://mlflow.org/docs/latest/self-hosting/architecture/tracking-server/",
        "MLflow"
      ],
      [
        "Tracking and logging API",
        "https://mlflow.org/docs/latest/api_reference/python_api/mlflow.html",
        "MLflow"
      ]
    ]
  }
})
