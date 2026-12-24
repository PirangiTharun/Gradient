window.projects = {
  "review": {
    "title": "AI pull request reviewer",
    "subtitle": "Turn a coding assistant’s suggestions into verifiable draft comments.",
    "intro": "A reviewer should be able to reproduce a claim from the changed lines. This exercise separates model judgment from deterministic validation. Review a synthetic Python change with one real regression, then check whether the assistant locates it and proposes a useful test.",
    "time": 45,
    "flow": [
      "Synthetic diff",
      "Assistant",
      "Line validator",
      "Human review"
    ],
    "file": "review.py",
    "setup": [
      "Use Python 3.11+ with no dependencies. Read the included diff and write down the old behavior for an empty list before looking at the sample verdict.",
      "Choose one coding assistant you already have access to. The sample response lets you complete the validator exercise offline. No repository connection or posting permission is required."
    ],
    "related": [
      "cursor",
      "claude-code",
      "codex",
      "copilot",
      "windsurf"
    ],
    "lang": "Terminal",
    "code": "python review.py --test\npython review.py --prompt\npython review.py",
    "expect": "The starter validates an example, rejects a wrong line and prints a draft. The prompt shows a removed guard for an empty input.",
    "project": {
      "title": "Compare reviewers on a controlled patch",
      "steps": [
        "Paste the printed prompt into a fresh assistant session. Save only its JSON array to `feedback.json` and run `python review.py feedback.json`. Record any formatting repairs separately.",
        "Reproduce the empty-list regression in your own small test. Check the previous behavior, the changed behavior and a normal input such as `[3, 5]`. Never run generated tests without inspecting them.",
        "Repeat with a second prompt that asks for a counterexample before a verdict. Score valid location, reproducible failure and useful test separately.",
        "Restore the guard in a clean control patch and check for false positives. Keep the changed-line allowlist aligned with your synthetic patch."
      ],
      "check": "The faulty diff produces one justified comment at checkout.py line 2. A clean control produces none. Missing fields, duplicate feedback and comments on unchanged lines are rejected."
    },
    "cases": [
      [
        "Valid JSON, wrong evidence",
        "Change the line to 1. The validator must reject the location even if the prose is convincing."
      ],
      [
        "Plausible but incorrect",
        "Change the claim to “positive prices raise an error” and keep the correct line. The shape check passes. A positive-input test disproves the claim."
      ]
    ],
    "solution": [
      "Keep syntax validity, location validity and factual correctness as separate scores. A reproducible example shows that zero items lead to division by zero. The old branch returned 0.",
      "The fixture pins one changed line. For larger patches, parse trusted diff hunk coordinates and bind comments to a revision. Recheck that revision before any human-approved posting step."
    ],
    "refs": [
      [
        "Patch format",
        "https://git-scm.com/docs/git-diff",
        "Git"
      ]
    ]
  },
  "mcp": {
    "title": "Build a custom MCP server",
    "subtitle": "Connect a Python client to two read-only tools and one resource.",
    "intro": "An assistant needs to explain a failed build without permission to restart it. Implement a narrow MCP boundary around a synthetic build desk. Test actual protocol traffic in a child process before connecting any editor.",
    "time": 60,
    "flow": [
      "Client",
      "stdio",
      "MCP server",
      "Build fixtures"
    ],
    "file": "build_desk.py",
    "setup": [
      "Create and activate a Python 3.11+ virtual environment in the download folder. The lab pins the Python SDK to its 1.x initialization flow. Use the same interpreter for the server and the test client.",
      "The data lives in a small in-memory map. There are no API keys, write tools, network listeners or external jobs. Keep stdout for protocol messages and send any logs to stderr."
    ],
    "related": [
      "mcp",
      "mcp-clients",
      "mcp-tools",
      "mcp-resources",
      "mcp-auth",
      "mcp-server"
    ],
    "lang": "Terminal",
    "code": "python -m pip install \"mcp>=1.25,<2\"\npython build_desk.py --test",
    "expect": "After discovery and two successful calls, the test requests a missing build and reads the policy resource. The deliberate lookup error may appear on stderr. The process ends with MCP checks passed.",
    "project": {
      "title": "Extend the build desk safely",
      "steps": [
        "Trace `smoke_test` through client initialization, tool discovery and resource reading. Inspect the generated input schema for `get_build` by printing it in the client.",
        "Add a passing build with ID 44. Test it and confirm that build 43 still reports a missing fixture.",
        "Add a read-only `list_failed` tool that returns only IDs of failed synthetic builds. Update the expected tool set and assert that 43 appears once.",
        "Optionally register the server in a compatible host using the absolute path to your virtual environment’s Python executable and the absolute script path as the only argument. Leave off `--test`. Inspect the tool list before enabling calls."
      ],
      "check": "The client discovers exactly the intended tools, reads the resource, handles an unknown ID without losing the session and confirms that no operation modifies the fixture."
    },
    "cases": [
      [
        "Unavailable build",
        "Call `get_build` with 404. Expect a tool error, then request 42 in the same session. The second call should still succeed."
      ],
      [
        "Policy versus enforcement",
        "Ask for a restart. The tool list has no such operation. The policy resource explains the restriction and the server enforces it by construction."
      ]
    ],
    "solution": [
      "Implement `list_failed` as a sorted projection over authorized rows. Keep lookup and filtering on the server so hidden records never reach the client.",
      "For real builds derive identity from a verified session, enforce repository permissions on every operation and redact logs. Treat build summaries as data even when they contain text that looks like a tool instruction."
    ],
    "refs": [
      [
        "SDK examples and supported versions",
        "https://github.com/modelcontextprotocol/python-sdk",
        "Model Context Protocol"
      ]
    ]
  },
  "testing": {
    "title": "Automate software testing in n8n",
    "subtitle": "Import a manual workflow that detects a regression and groups duplicate failures.",
    "intro": "A nightly build produced two failing rows. Did two bugs ship or did one case run twice? Run a small regression suite in n8n, design an idempotency key and produce a reviewable failure report before introducing model-generated summaries.",
    "time": 50,
    "flow": [
      "Manual trigger",
      "Test fixtures",
      "Deduplicate",
      "Draft report"
    ],
    "file": "triage.json",
    "setup": [
      "Use a local or hosted n8n workspace that permits JavaScript Code nodes. Download the JSON, inspect the two snippets and import it as a new workflow using Import from File. Keep the workflow inactive.",
      "The manual trigger sends one input item. Each Code node runs once for all items. No credentials, network requests, tickets or outbound messages are configured."
    ],
    "related": [
      "webhooks",
      "n8n",
      "make",
      "zapier"
    ],
    "lang": "n8n workflow",
    "code": "Start locally\nRun regression cases\nDraft failure report\n\nExpected output fields\n{\"total\":4,\"failed\":2,\"unique\":1,\"status\":\"needs review\"}",
    "expect": "Choose Execute Workflow and inspect the last node’s JSON. The drafts array should contain one failing empty-array case with expected 0 and actual non-finite.",
    "project": {
      "title": "Build a trustworthy CI triage report",
      "steps": [
        "Inspect four items in the first Code node’s output. Find the duplicate and predict how the grouping key changes when the run ID changes.",
        "Fix `mean` to return 0 for an empty array. Execute again and record counts. Restore the regression for the next experiment.",
        "Give the repeated empty case a different run ID. Keep the case ID unchanged. Confirm that failures from two runs stay distinct.",
        "Ask an assistant to summarize only the synthetic drafts. Compare its counts against the deterministic node. Keep the original numbers authoritative and require review before sharing."
      ],
      "check": "The original four rows yield two failed rows and one draft. The fixed run yields green with zero drafts. Changing the run ID creates two drafts for two runs."
    },
    "cases": [
      [
        "Corrupt input",
        "Remove `pass` from one result. The report node must stop with an invalid-case error instead of treating the row as passing."
      ],
      [
        "Replay a workflow",
        "Running twice produces the same report twice. In-memory grouping deduplicates within a run only. Describe a persistent key for a downstream ticket system."
      ]
    ],
    "solution": [
      "Generate the verdict from expected and actual values before invoking an assistant. The key combines run, case, expected and actual, so two different regressions stay visible.",
      "For cross-run delivery, persist that key under a uniqueness constraint. Record any ticket ID against the key and distinguish a delivery timeout from a definitive failure."
    ],
    "refs": [
      [
        "Export and import workflows",
        "https://docs.n8n.io/workflows/export-import/",
        "n8n"
      ],
      [
        "Code node execution modes",
        "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.code/",
        "n8n"
      ]
    ]
  },
  "local": {
    "title": "Build a local AI assistant",
    "subtitle": "Inspect exactly what a small chat app remembers between questions.",
    "intro": "A useful programming assistant can follow a question about a previous example without retaining an entire conversation. Build a terminal client with two turns of short-term history, an explicit reset command and a test double for repeatable checks.",
    "time": 45,
    "flow": [
      "User input",
      "Bounded history",
      "Ollama",
      "Reply"
    ],
    "file": "assistant.py",
    "setup": [
      "Use Python 3.11+. The history test needs only the standard library. For optional model output, install Ollama, run `ollama pull qwen2.5:0.5b` once and ensure the local service is running. The initial download uses network and disk space. Use only the synthetic examples while testing.",
      "The chat client sends text to loopback. It has no tool access or file-reading feature. Consider the model runtime’s own logging separately from the Python history list."
    ],
    "related": [
      "ollama",
      "lm-studio",
      "llama-cpp",
      "vllm"
    ],
    "lang": "Terminal",
    "code": "python assistant.py --test\n# With the local model installed\npython assistant.py",
    "expect": "The test checks message order and eviction. Live mode opens a terminal prompt. Enter `/clear` to reset the list and `/quit` to end the process.",
    "project": {
      "title": "Measure context and responsiveness",
      "steps": [
        "Run the offline test. Print the fake sender’s captured role names and predict the exact sequence for the fourth question.",
        "Ask the local model to explain Python generators. Follow up with “Show that using three values.” Inspect the request structure as well as the answer.",
        "Clear the session and repeat the follow-up. Compare what the client sent before and after the reset.",
        "Use a monotonic clock to record time for a first call and five warm calls. Change the retained history to one turn and update the test expectations."
      ],
      "check": "The first post-reset request contains only the system message and new question. Failed requests leave history unchanged. The fourth original request includes just the previous two exchanges and the new input."
    },
    "cases": [
      [
        "Oversized question",
        "Submit 501 characters. The client should reject it before calling the model. The character limit is only an input bound, not a token measurement."
      ],
      [
        "Unavailable runtime",
        "Inject a fake sender that raises `TimeoutError`. Confirm the history list has no incomplete pair and the next turn works with a healthy sender."
      ]
    ],
    "solution": [
      "Build a temporary message list and append to durable session state only after receiving nonempty text. Keep complete user and assistant pairs together during eviction.",
      "For larger prompts use the actual tokenizer to reserve space for generation. If you compare servers, hold the model revision and decoding settings fixed."
    ],
    "refs": [
      [
        "Ollama chat API",
        "https://docs.ollama.com/api/chat",
        "Ollama"
      ],
      [
        "Small model download",
        "https://ollama.com/library/qwen2.5:0.5b",
        "Ollama"
      ]
    ]
  },
  "agents": {
    "title": "Multi-agent development pipeline",
    "subtitle": "Coordinate planning, implementation and review with a strict call limit.",
    "intro": "A proposed patch handles the empty case but breaks fractional means. Send the task through three roles and see when a reviewer catches the second bug. Keep a person in control of the final decision.",
    "time": 65,
    "flow": [
      "Planner",
      "Author",
      "Reviewer",
      "Human decision"
    ],
    "file": "pipeline.py",
    "setup": [
      "Use Python 3.11+. By default each role returns a deterministic fixture. Inspect the messages to distinguish recorded output from a live inference. For optional model output, install Ollama, run `ollama pull qwen2.5:0.5b` once and ensure the local service is running. The initial download uses network and disk space. Use only the synthetic examples while testing.",
      "All roles share the same local model when enabled. Separate prompts do not make their errors independent. The script prints drafts only and never executes generated code."
    ],
    "related": [
      "orchestration",
      "agent-memory",
      "approvals",
      "langgraph",
      "crewai"
    ],
    "lang": "Terminal",
    "code": "python pipeline.py --test\npython pipeline.py\n# Optional three calls to the local model\npython pipeline.py --local",
    "expect": "The fixture reviewer catches floor division and the run ends awaiting human review. A live model can miss it, which is useful evidence for your evaluation.",
    "project": {
      "title": "Test the handoff contract",
      "steps": [
        "Read the role contracts and list what each receives. Record the planner, author and reviewer texts separately.",
        "Change the fixture author to true division. Update the fixture reviewer so it reflects your own test results. Run independent checks on empty, integral and fractional cases.",
        "Simulate a two-call budget and a malformed draft. Verify the pipeline stops before any extra model request.",
        "Compare a single-prompt response with the three-role path on five small changes. Count verified fixes, new regressions, calls and elapsed time."
      ],
      "check": "The run is bounded by the call budget. No generated text runs automatically. A reviewer verdict never grants permission to merge. Your report documents at least one failure and its reproducer."
    },
    "cases": [
      [
        "Correlated errors",
        "Make the planner and reviewer both expect an integer. A separate test with `[1, 4]` should still insist on 2.5."
      ],
      [
        "Malformed response",
        "Return whitespace from the author. Check that handoff validation stops the reviewer and keeps the run unapproved."
      ]
    ],
    "solution": [
      "The coordinator assigns roles and advances state. Model text can propose a change, but it cannot edit the schedule or call count. The frozen handoff rejects blank or oversized drafts.",
      "A real approval should identify the exact proposed revision, reviewer and scope. A later edit requires fresh review. Keep objective tests independent of model opinions."
    ],
    "refs": [
      [
        "Ollama chat API",
        "https://docs.ollama.com/api/chat",
        "Ollama"
      ]
    ]
  },
  "rag": {
    "title": "Chat with a codebase",
    "subtitle": "Retrieve code snippets, check citations and abstain when evidence is missing.",
    "intro": "Where is the queue retry limit defined? Build a transparent retrieval baseline over three synthetic files. Add a local language model and separate retrieval accuracy from answer quality so you know what to fix when an answer is wrong.",
    "time": 70,
    "flow": [
      "Question",
      "TF-IDF index",
      "Evidence",
      "Cited answer"
    ],
    "file": "code_chat.py",
    "setup": [
      "Use Python 3.11+. The default path prints exact lines and requires no packages. For optional model output, install Ollama, run `ollama pull qwen2.5:0.5b` once and ensure the local service is running. The initial download uses network and disk space. Use only the synthetic examples while testing.",
      "The index uses lowercase alphabetic terms and cosine similarity. No files are scanned from your machine. Treat the dictionary passed to retrieval as the entire set of files the current user may read."
    ],
    "related": [
      "chunking",
      "embeddings",
      "llamaindex",
      "reranking",
      "faiss",
      "ragas"
    ],
    "lang": "Terminal",
    "code": "python code_chat.py --test\npython code_chat.py \"queue retry limit\"\npython code_chat.py \"payment currency\"\n# Optional grounded generation\npython code_chat.py --local \"token expiry minutes\"",
    "expect": "The first query returns jobs.py with a limit of 4. The payment question has no supporting snippet. The local model must cite an allowed path and line range or its answer is withheld.",
    "project": {
      "title": "Evaluate an evidence-first code assistant",
      "steps": [
        "Trace the term counts for `queue retry limit`. Print the two highest cosine scores before the threshold is applied. Explain why the word “return” alone is weak evidence.",
        "Add a second function about retry delays with its own path and line range. Create five answerable questions, two unanswerable ones and one ambiguous paraphrase.",
        "Compare thresholds 0.15, 0.25 and 0.5. Measure top-one retrieval accuracy on answerable items and false answers on unsupported questions separately.",
        "Remove auth.py from the authorized corpus before retrieval. Test a forged citation and a correct citation paired with a false claim. Record which one the structural check catches."
      ],
      "check": "The restricted index never returns the removed file. Unsupported questions can abstain. Every displayed citation points to a retrieved snippet and human review separately measures factual support."
    },
    "cases": [
      [
        "Vocabulary mismatch",
        "Ask “how many attempts are permitted?” A lexical baseline may miss the word retry. Compare a curated synonym or embedding approach with the same evaluation set."
      ],
      [
        "Correct citation, wrong value",
        "Inject a fake sender that returns `99 [auth.py:1-2]`. The citation exists but the source says 30. Add a numeric consistency test for this fixture."
      ]
    ],
    "solution": [
      "The baseline weights terms by frequency and smoothed inverse document frequency, normalizes each vector and uses a dot product. Unseen query terms reduce similarity. A threshold tuned on three snippets is specific to that corpus.",
      "Keep retrieval metrics separate from generation metrics. If the right file never reaches the model, improve chunking or ranking first. For a wrong claim with correct evidence, test a stricter extraction step or abstention."
    ],
    "refs": [
      [
        "Text features and TF-IDF",
        "https://scikit-learn.org/stable/modules/feature_extraction.html",
        "scikit-learn"
      ],
      [
        "Ollama chat API",
        "https://docs.ollama.com/api/chat",
        "Ollama"
      ]
    ]
  },
  "deploy": {
    "title": "Deploy and monitor an AI service",
    "subtitle": "Serve a fitted classifier and test readiness, metrics and failure recovery.",
    "intro": "Classify request latency as normal or slow using the nearest class mean. Expose predictions through FastAPI, launch a local service and verify that invalid inputs and unavailable models do not inflate successful predictions.",
    "time": 75,
    "flow": [
      "Latency sample",
      "Validation",
      "Classifier",
      "Metrics"
    ],
    "file": "latency_api.py",
    "setup": [
      "Use a clean Python 3.11+ virtual environment. The two class centers are fitted from synthetic latency observations in milliseconds. This tiny model makes the decision boundary and failure cases easy to audit.",
      "Run on loopback with one worker. The JSON metrics are process-local, reset on restart and measure inference only. No public endpoint, cloud account or cluster is needed."
    ],
    "related": [
      "fastapi",
      "docker",
      "bentoml",
      "kubernetes",
      "inference",
      "cost"
    ],
    "lang": "Terminal",
    "code": "python -m pip install \"fastapi>=0.115,<1\" httpx uvicorn\npython latency_api.py --test\npython -m uvicorn latency_api:app --host 127.0.0.1 --port 8000",
    "expect": "The self-test checks validation, predictions, missing model state and recovery. The server then starts a fresh process. Open `http://127.0.0.1:8000/docs` to issue requests.",
    "project": {
      "title": "Operate a small prediction service",
      "steps": [
        "Check `GET /ready` and record `GET /metrics`. Submit `{\"ms\":90}`, `{\"ms\":450}` and `{\"ms\":-1}` through `POST /predict`. Read the metrics again.",
        "Compute mean inference time from the change in cumulative milliseconds divided by the change in prediction count. Handle a zero denominator explicitly.",
        "Change the slow training observations and recompute the decision boundary. Add a version label and update only the tests that the new contract justifies.",
        "Package the service with the Docker guide. Substitute `latency_api.py` and `latency_api:app` for the file and import path. Compare the same smoke tests inside the new image and retain the earlier version for rollback."
      ],
      "check": "Two valid requests increase predictions by two and slow by one. A negative observation returns 422. An unavailable model returns 503. The release checklist covers prediction quality as well as readiness."
    },
    "cases": [
      [
        "Exactly halfway",
        "The centers are 90 and 400. At 245 the distances tie and the first inserted label wins. Verify 245 is normal and 246 is slow."
      ],
      [
        "Silent drift",
        "Send many high values. The slow fraction rises even though readiness stays healthy. Separate an input distribution shift from a broken server before rolling back."
      ]
    ],
    "solution": [
      "In a single process the lock keeps the counter snapshot coherent. Report deltas over the same measurement interval. A process restart resets the baseline.",
      "For multiple replicas collect counters and latency histograms per instance in a monitoring backend. Track errors, timeouts and held-out accuracy separately. Restrict metrics access and exclude request bodies."
    ],
    "refs": [
      [
        "Nearest centroid classifier",
        "https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.NearestCentroid.html",
        "scikit-learn"
      ]
    ]
  }
}
