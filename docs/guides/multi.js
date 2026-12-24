Object.assign(window.guides, {
  "a2a": {
    "title": "Agent2Agent (A2A)",
    "subtitle": "Coordinate tasks across independently deployed agents",
    "intro": "A documentation assistant needs a test report owned by another team. The other team wants to retain control of its internal tools, prompts and scheduling. A2A gives the two services a shared contract for discovering capabilities, exchanging messages and tracking work.",
    "flow": [
      "Agent Card",
      "Send message",
      "Task status",
      "Artifact"
    ],
    "mechanics": [
      "An **Agent Card** describes skills, supported interfaces, content modes and security requirements. A client can retrieve it from `/.well-known/agent-card.json` on a configured trusted host. A card can advertise several protocol bindings. Select one compatible with your implementation and the server’s declared version. Discovery is separate from establishing trust and authorization.",
      "A request can produce a direct message or a **task**. A task has an ID, status and potentially output artifacts. A context ID groups related interactions and can span multiple tasks. Keep the server-returned identifiers together with the caller’s own operation ID so you can reconcile delayed responses and retries.",
      "A working task may later ask for information. Preserve that task and collect the missing input through an authorized channel. A completed task can still produce an irrelevant artifact. Validate references, content type and task identity before submitting it to another component."
    ],
    "setup": [
      "These offline exercises use Python 3.11 and fields from the A2A 1.0 specification. Save each example as a script and run it with Python. The dictionaries are deliberately small fragments of official objects, suitable for unit tests.",
      "For a real integration, obtain an approved endpoint from the owning team. Compare the complete card with the specification and verify the agreed protocol version, binding, endpoint and identity provider before sending any work."
    ],
    "examples": [
      {
        "title": "Choose a supported interface",
        "body": "The remote team prefers gRPC while this client implements JSON-RPC. Filter the advertised interfaces against the supported version and an exact endpoint allowlist. The sample never connects to the network.",
        "lang": "Python",
        "code": "card = {\"supportedInterfaces\": [\n    {\"protocolBinding\": \"GRPC\", \"protocolVersion\": \"1.0\",\n     \"url\": \"https://reports.example.com/rpc\"},\n    {\"protocolBinding\": \"JSONRPC\", \"protocolVersion\": \"1.0\",\n     \"url\": \"https://reports.example.com/a2a\"}\n]}\napproved = {\"https://reports.example.com/a2a\"}\nmatch = next((i for i in card[\"supportedInterfaces\"]\n              if i[\"protocolBinding\"] == \"JSONRPC\"\n              and i[\"protocolVersion\"] == \"1.0\"\n              and i[\"url\"] in approved), None)\nprint(match[\"url\"] if match else \"no compatible endpoint\")",
        "result": "The second entry is selected. Remove its URL from the approved set and the client should stop before attempting a connection."
      },
      {
        "title": "Handle requests for input",
        "body": "Translate protocol statuses into local UI decisions. Explicitly hold unknown and unsuccessful statuses so that they cannot trigger a download or be mistaken for a valid report.",
        "lang": "Python",
        "code": "def decide(task):\n    state = task[\"status\"][\"state\"]\n    if state == \"TASK_STATE_INPUT_REQUIRED\":\n        return (\"ask user\", task[\"id\"], task[\"contextId\"])\n    if state == \"TASK_STATE_COMPLETED\":\n        return (\"validate artifacts\", task[\"id\"])\n    if state in {\"TASK_STATE_WORKING\", \"TASK_STATE_SUBMITTED\"}:\n        return (\"wait\", task[\"id\"])\n    return (\"review status\", task[\"id\"])\n\nprint(decide({\"id\": \"t9\", \"contextId\": \"c4\",\n              \"status\": {\"state\": \"TASK_STATE_INPUT_REQUIRED\"}}))",
        "result": "The client asks for input associated with t9 and c4. Replacing the status with a failure routes the case to review."
      }
    ],
    "project": {
      "title": "Build an offline delegation console",
      "steps": [
        "Save a synthetic card with two interfaces and a single report skill. Select the first allowed compatible interface.",
        "Replay working, input-required and completed task fixtures. Keep a transcript per task and record the artifact ID shown to the user.",
        "Replay an identical completion twice and a status for an unrelated task. Ignore duplicates and isolate unrelated state."
      ],
      "check": "Exactly one validated artifact appears for the authorized task. No compatible interface or a rejected task leaves the output empty."
    },
    "compare": "Use MCP for a host that consumes tools or resources. A2A fits a remote agent that owns its delegated work and may need further input. Both interfaces can exist in the same product.",
    "cost": "Budget separately for the delegated service, transport and artifact storage. Set an overall deadline and a bounded polling schedule, or use streaming where the selected interface supports it.",
    "pitfall": "Confusing context and task IDs can attach a result to the wrong job. Store the exact returned IDs and scope retrieval to the authenticated user and trusted endpoint.",
    "quiz": [
      "A remote agent reports INPUT_REQUIRED. What should the client retain?",
      [
        "Only the original question",
        "Only the skill label",
        "The returned task and context identifiers"
      ],
      2,
      "Follow-up input must be correlated to the pending work. A skill can serve many unrelated tasks."
    ],
    "refs": [
      [
        "Agent discovery",
        "https://a2a-protocol.org/latest/topics/agent-discovery/",
        "A2A Project"
      ],
      [
        "Core concepts",
        "https://a2a-protocol.org/latest/topics/key-concepts/",
        "A2A Project"
      ],
      [
        "Protocol objects and bindings",
        "https://a2a-protocol.org/latest/specification/",
        "A2A Project"
      ]
    ]
  },
  "orchestration": {
    "title": "Agent orchestration",
    "subtitle": "Plan fan-out, joins and bounded retries",
    "intro": "An engineering assistant must collect test results, review a change and prepare a release draft. Running every step serially adds delay. Launching everything at once can let a draft outrun its evidence. Draw the dependencies first and select an execution strategy per step.",
    "flow": [
      "Planner",
      "Parallel workers",
      "Evidence join",
      "Decision"
    ],
    "mechanics": [
      "An orchestrator decides what runs next, records outcomes and applies stop conditions. Use a fixed sequence where one output becomes the next input. Independent checks can run concurrently, then meet at a **join**. The join should know which evidence is mandatory and how to handle stale, missing or duplicate results.",
      "A manager can delegate specialist tasks and retain the final decision. A handoff changes who owns the active conversation. Keep permissions specific to each role and label all returned material with its task and revision. A reviewer should see the original evidence alongside any generated summary.",
      "Estimate critical-path latency. Checks taking 200 ms and 600 ms followed by a 100 ms summary cost about 900 ms sequentially. Parallel checks can reduce it to about 700 ms before overhead. They still consume the sum of the workers’ resources and can hit shared provider quotas."
    ],
    "setup": [
      "Use Python 3.11 and save each example in a separate file. No external agents or model keys are required. Deterministic worker outputs let you test scheduling and failure behavior first.",
      "Define a shared record before connecting live workers. Include revision, check name, result, attempt number and time limit. Decide which errors may be retried and which require review."
    ],
    "examples": [
      {
        "title": "Join independent reviewers",
        "body": "Two local functions simulate asynchronous workers. The join checks that every required worker voted on the same revision. Any timeout or failed check must prevent a draft.",
        "lang": "Python",
        "code": "import asyncio\n\nasync def check(name, revision, passed):\n    await asyncio.sleep(0)\n    return name, revision, passed\n\nasync def main():\n    expected = {\"unit\", \"lint\"}\n    try:\n        async with asyncio.timeout(2):\n            rows = await asyncio.gather(\n                check(\"unit\", \"r7\", True), check(\"lint\", \"r7\", False))\n    except TimeoutError:\n        return \"hold\"\n    valid = ({name for name, _, _ in rows} == expected\n             and all(rev == \"r7\" and ok for _, rev, ok in rows))\n    return \"draft\" if valid else \"hold\"\n\nprint(asyncio.run(main()))",
        "result": "The failed lint result gives `hold`. Changing it to a passing result for r6 must still produce `hold` because the revisions differ."
      },
      {
        "title": "Give a worker a retry budget",
        "body": "Replay a series of outcomes. Only a temporary read failure permits another attempt. Stop immediately on invalid evidence even if a later scripted result would succeed.",
        "lang": "Python",
        "code": "def retry_read(outcomes, limit=3):\n    for n, result in enumerate(outcomes[:limit], 1):\n        if result == \"valid\":\n            return \"accepted\", n\n        if result != \"temporary\":\n            return \"review\", n\n    return \"exhausted\", min(len(outcomes), limit)\n\nprint(retry_read([\"temporary\", \"valid\"]))\nprint(retry_read([\"invalid\", \"valid\"]))\nprint(retry_read([\"temporary\"] * 5))",
        "result": "The first succeeds on attempt two. The second stops on attempt one. The third exhausts its budget after three attempts."
      }
    ],
    "project": {
      "title": "Assemble a release review pipeline",
      "steps": [
        "Write a planner that assigns one immutable revision to documentation and test reviewers. Require typed verdicts and supporting references.",
        "Collect both results under one shared deadline. Reject missing, contradictory or stale evidence before calling a draft writer.",
        "Run serial and concurrent versions on equal fixtures. Measure latency, total calls and how many requests reached human review."
      ],
      "check": "A single failure blocks the draft. A retry never creates a second external effect. Report the observed latency savings separately from total work."
    },
    "compare": "Use plain Python for fixed, short-lived paths. LangGraph can store long-running execution state. The OpenAI Agents SDK offers model-selected handoffs and specialist calls where routing decisions depend on language.",
    "cost": "Count attempts across all branches. Four workers each allowed three calls can consume twelve provider requests before synthesis. Enforce a shared limit and a per-worker ceiling.",
    "pitfall": "A circular planner and reviewer can consume their budgets repeating the same dispute. Detect repeated states, retain evidence and escalate unresolved disagreement to a person.",
    "quiz": [
      "Three parallel workers take 2, 4 and 6 seconds, then a join takes one second. What is the ideal latency?",
      [
        "7 seconds",
        "13 seconds",
        "4 seconds"
      ],
      0,
      "The slowest required worker sets the critical path. The join starts after six seconds."
    ],
    "refs": [
      [
        "Workflow and agent patterns",
        "https://docs.langchain.com/oss/python/langgraph/workflows-agents",
        "LangChain"
      ],
      [
        "Orchestration in code or with models",
        "https://openai.github.io/openai-agents-python/multi_agent/",
        "OpenAI Agents SDK"
      ],
      [
        "Graph execution model",
        "https://docs.langchain.com/oss/python/langgraph/graph-api",
        "LangChain"
      ]
    ]
  },
  "agent-memory": {
    "title": "Agent memory",
    "subtitle": "Separate conversation history from durable preferences",
    "intro": "A user asks for Python examples in one code review and expects the preference to carry into the next review. Their temporary debugging hypothesis should stay with the first task. Give each kind of information its own lifetime, owner and retrieval rule.",
    "flow": [
      "Conversation",
      "Candidate fact",
      "Scoped store",
      "Selected context"
    ],
    "mechanics": [
      "**Short-term memory** is state associated with a conversation thread. A checkpointer can restore messages and pending work. Long histories increase prompt costs and may obscure important constraints. Preserve tool request and response pairs when trimming. Summaries should retain unresolved decisions, citations and identifiers so they can be checked.",
      "**Long-term memory** consists of records retrievable across threads. A namespace partitions these records by trusted identifiers such as tenant and user, while a key identifies one preference. Keep provenance, an expiry or review date and a correction path. A namespace is an indexing mechanism. The service must independently authorize every access.",
      "Consider writes separately from reads. Only persist a user-approved fact. A document retrieved during a search is untrusted context and should never grant itself durable authority. At read time, reject stale or revoked records before spending tokens on them."
    ],
    "setup": [
      "Use an isolated Python 3.11 environment and run `python -m pip install -U langgraph`. Confirm `python -c \"from langgraph.store.memory import InMemoryStore\"`. The demonstration store disappears when the process exits.",
      "Use synthetic user IDs. In a service, derive identifiers from authenticated application state. Set storage retention and deletion behavior before connecting a database or model."
    ],
    "examples": [
      {
        "title": "Scope a preference by tenant",
        "body": "Two teams share a user ID in this fixture. Store a language preference only for the first team. Compare both lookups, then delete the record to simulate a user withdrawing it.",
        "lang": "Python",
        "code": "from langgraph.store.memory import InMemoryStore\n\nstore = InMemoryStore()\na = (\"team-a\", \"user-4\", \"preferences\")\nb = (\"team-b\", \"user-4\", \"preferences\")\nstore.put(a, \"language\", {\"value\": \"Python\", \"source\": \"user\"})\nprint(store.get(a, \"language\").value[\"value\"])\nassert store.get(b, \"language\") is None\nstore.delete(a, \"language\")\nassert store.get(a, \"language\") is None",
        "result": "Team A receives Python. Team B has no matching preference. After deletion, the first lookup also has no result."
      },
      {
        "title": "Choose the latest approved fact",
        "body": "An old preference, an updated one and an untrusted suggestion compete for the same prompt slot. Filter before ranking so that an untrusted record cannot win by arriving later.",
        "lang": "Python",
        "code": "records = [\n    {\"value\": \"Python\", \"day\": 1, \"approved\": True},\n    {\"value\": \"Go\", \"day\": 8, \"approved\": True},\n    {\"value\": \"Ruby\", \"day\": 9, \"approved\": False},\n]\n\ndef preference(today):\n    live = [r for r in records\n            if r[\"approved\"] and 0 <= today - r[\"day\"] < 14]\n    latest = max(live, key=lambda r: r[\"day\"], default=None)\n    return latest[\"value\"] if latest else \"ask\"\n\nprint(preference(10), preference(25))",
        "result": "On day ten the result is Go. On day 25 both approved facts have expired, so the assistant asks again."
      }
    ],
    "project": {
      "title": "Implement a preference notebook",
      "steps": [
        "Store short-lived review state under two thread IDs and a shared user-approved style choice under one user namespace.",
        "Build a preview that shows which preference will be included in a new thread and lets the user edit or remove it.",
        "Run correction, expiry and cross-tenant tests. Verify that cached prompt fragments are also invalidated when the user deletes a fact."
      ],
      "check": "A new authorized thread receives the current style only. Debugging hypotheses stay in their original thread, and deleted preferences no longer influence new requests."
    },
    "compare": "Use an exact-key store for explicit settings. Use semantic search for notes with varied wording after access filtering. A checkpoint is preferable for reconstructing a precise execution state.",
    "cost": "Budget both stored bytes and retrieved tokens. Read only relevant fields, cap the number of memories per prompt and measure how often retrieval improves a held-out task.",
    "pitfall": "Memory errors can outlive their source conversation. Record where a candidate came from and when the user authorized it. Expose a correction control and test all downstream caches.",
    "quiz": [
      "What is the appropriate storage scope for a temporary error hypothesis?",
      [
        "A global organization setting",
        "The current debugging thread",
        "Every user preference record"
      ],
      1,
      "A task-specific hypothesis should expire with the task. Broader reuse needs a separate, justified write."
    ],
    "refs": [
      [
        "Thread-level memory",
        "https://docs.langchain.com/oss/python/langchain/short-term-memory",
        "LangChain"
      ],
      [
        "Namespaces and cross-thread storage",
        "https://docs.langchain.com/oss/python/langchain/long-term-memory",
        "LangChain"
      ],
      [
        "Graph memory patterns",
        "https://docs.langchain.com/oss/python/langgraph/add-memory",
        "LangChain"
      ]
    ]
  },
  "approvals": {
    "title": "Human-in-the-loop approvals",
    "subtitle": "Pause a run for a specific decision",
    "intro": "An assistant has prepared a change to a deployment limit. A reviewer needs to see the exact target, before and after values, evidence and revision before an application takes any action. A checkpoint makes this a resumable decision.",
    "flow": [
      "Proposal",
      "Pause",
      "Reviewer decision",
      "Revalidation"
    ],
    "mechanics": [
      "A LangGraph `interrupt` pauses a node and surfaces a serializable payload to the caller. The checkpointer saves progress under a thread ID. On resume, a `Command` supplies the reviewer’s decision. The node begins again, so work before the interruption can execute more than once. Keep that portion deterministic and side-effect free.",
      "Approval should bind to one immutable proposal and one authorized reviewer. Use trusted application state for identity and check the proposal version, current target and expiry immediately before execution. An edit creates a new proposal requiring another review. Reject missing, ambiguous or stale decisions.",
      "Separate human consent from retry handling. An idempotency key and a durable operation record keep duplicate submissions from repeating a consequential action. A timeout should trigger reconciliation with the downstream system before any retry."
    ],
    "setup": [
      "Use Python 3.11 and install `python -m pip install -U langgraph`. The first example runs in one process with an in-memory checkpointer. Replace that store before supporting long pauses across restarts.",
      "Work with the synthetic proposal below. The simulated reviewer rejects it. Both examples stop at an internal status and perform no deployment."
    ],
    "examples": [
      {
        "title": "Pause and reject a proposal",
        "body": "The default graph return format exposes pending interruptions under `__interrupt__`. Use the same thread configuration to resume the paused proposal.",
        "lang": "Python",
        "code": "from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import InMemorySaver\nfrom langgraph.types import interrupt, Command\n\nclass State(TypedDict, total=False):\n    proposal: str\n    status: str\n\ndef review(state):\n    accepted = interrupt({\"review\": state[\"proposal\"]})\n    return {\"status\": \"recheck\" if accepted is True else \"rejected\"}\n\ng = StateGraph(State)\ng.add_node(\"review\", review)\ng.add_edge(START, \"review\")\ng.add_edge(\"review\", END)\napp = g.compile(checkpointer=InMemorySaver())\ncfg = {\"configurable\": {\"thread_id\": \"proposal-71\"}}\nout = app.invoke({\"proposal\": \"staging v3, replicas 2 to 3\"}, cfg)\nprint(out[\"__interrupt__\"][0].value)\nprint(app.invoke(Command(resume=False), cfg)[\"status\"])",
        "result": "The first call exposes the proposal. The second produces `rejected`. A True decision would enter revalidation only."
      },
      {
        "title": "Reject stale consent",
        "body": "Compare an immutable approval record with trusted current state. The tuple represents the target, revision and proposed count. The reviewer identity would normally come from the authenticated session.",
        "lang": "Python",
        "code": "approval = {\"target\": (\"staging\", 3, 3),\n            \"reviewer\": \"qa-7\", \"expires\": 100, \"accepted\": True}\ndef valid(current, now, reviewers):\n    return (approval[\"accepted\"] is True\n            and approval[\"target\"] == current\n            and approval[\"reviewer\"] in reviewers\n            and now < approval[\"expires\"])\n\nprint(valid((\"staging\", 3, 3), 99, {\"qa-7\"}))\nprint(valid((\"staging\", 4, 3), 99, {\"qa-7\"}))",
        "result": "The unchanged proposal is eligible for the next check. The newer revision fails. At time 100 the original decision also expires."
      }
    ],
    "project": {
      "title": "Build a review inbox",
      "steps": [
        "Persist synthetic proposals, versions and evidence links. Show an exact preview with approve, reject and revise choices.",
        "Add a resume handler that checks reviewer membership, expiry and target version using server-side data. Route accepted decisions to a mock execution log.",
        "Simulate a restart, a duplicate click, a changed target and an expired decision. Record the outcome for each without storing credentials."
      ],
      "check": "Only the unchanged, authorized, unexpired proposal reaches the mock log once. Requests to revise always produce a new review."
    },
    "compare": "LangGraph interrupts can pause arbitrary workflow logic. The OpenAI Agents SDK also supports approval points around tool calls. Choose based on which runtime already owns the proposed operation.",
    "cost": "Waiting consumes checkpoint storage and reviewer time. Monitor queue age and expiration rate. Release compute resources during long waits and avoid repeatedly invoking a model to ask if approval has arrived.",
    "pitfall": "Writing to an external service before interrupting can repeat the write on resume. Move effects into a later, idempotent node with an independently enforced authorization check.",
    "quiz": [
      "A reviewer approved version 3 but the target is now version 4. What should the application do?",
      [
        "Reuse the earlier decision",
        "Ask the model to approve the change",
        "Prepare a new review for the changed target"
      ],
      2,
      "The reviewer authorized a specific proposal. A changed target invalidates that decision."
    ],
    "refs": [
      [
        "Interrupt and resume semantics",
        "https://docs.langchain.com/oss/python/langgraph/interrupts",
        "LangChain"
      ],
      [
        "Durable checkpoint storage",
        "https://docs.langchain.com/oss/python/langgraph/persistence",
        "LangChain"
      ],
      [
        "Tool approval workflows",
        "https://openai.github.io/openai-agents-python/human_in_the_loop/",
        "OpenAI Agents SDK"
      ]
    ]
  }
})
