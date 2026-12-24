Object.assign(window.guides, {
  "langchain": {
    "title": "LangChain",
    "subtitle": "Build a typed ticket triage agent",
    "intro": "Two tickets can mention a printer while needing very different actions. A software engineer can give a language model a small catalog of lookups and ask for a typed routing proposal. LangChain provides a consistent model and tool interface for that loop.",
    "flow": [
      "Messages",
      "Model",
      "Tool call",
      "Validated reply"
    ],
    "mechanics": [
      "A `@tool` function advertises a name, argument schema and description. The model proposes a name and arguments. The agent runtime dispatches the call and appends its output as a tool message. The next model step can use this evidence or request another tool. Inspect the messages to understand which path the agent took.",
      "`create_agent` builds a LangGraph runtime for this loop. Its state includes the conversation and, if requested, a structured response. A Pydantic schema bounds the shape of the answer. Provider-native schemas and a tool-based strategy are two ways to enforce it. Meaning is a separate concern. A category can be valid and still route the ticket to the wrong team."
    ],
    "setup": [
      "Create an isolated Python 3.11 environment. Run `python -m pip install -U langchain langchain-openai pydantic`. The first example works offline. Save it as `catalog.py` and run `python catalog.py`.",
      "For the agent example, provide `OPENAI_API_KEY` through a server-side secret store and set `OPENAI_MODEL` to a model with tool calling and structured output support. Use synthetic tickets and set a small spending limit. Run the second snippet in the same folder."
    ],
    "examples": [
      {
        "title": "Verify the tool contract",
        "body": "A read-only catalog should behave predictably before a model sees it. The docstring explains its purpose and the parameter annotation supplies its argument type.",
        "lang": "Python",
        "code": "from langchain.tools import tool\n\n@tool\ndef owner(component: str) -> str:\n    \"\"\"Look up the owning team for a product component.\"\"\"\n    return {\"spooler\": \"printing\", \"login\": \"identity\"}.get(\n        component.lower(), \"unknown\"\n    )\n\nif __name__ == \"__main__\":\n    print(owner.invoke({\"component\": \"Spooler\"}))\n    print(owner.invoke({\"component\": \"preview\"}))",
        "result": "The first result is `printing`. The unregistered component returns `unknown`, which gives the caller an explicit fallback."
      },
      {
        "title": "Constrain the proposed route",
        "body": "Ask the agent to resolve the component in a synthetic ticket. Print the trace types alongside the answer so that a plausible guess without a lookup is detectable.",
        "lang": "Python",
        "code": "import os\nfrom typing import Literal\nfrom pydantic import BaseModel\nfrom langchain.agents import create_agent\nfrom langchain_openai import ChatOpenAI\nfrom catalog import owner\n\nclass Route(BaseModel):\n    team: Literal[\"printing\", \"identity\", \"unknown\"]\n\nagent = create_agent(\n    model=ChatOpenAI(model=os.environ[\"OPENAI_MODEL\"]),\n    tools=[owner], response_format=Route,\n    system_prompt=\"Call owner first. Use only its team.\"\n)\nstate = agent.invoke(\n    {\"messages\": [{\"role\": \"user\", \"content\": \"Spooler stalled\"}]},\n    config={\"recursion_limit\": 8}\n)\nassert any(m.type == \"tool\" and m.name == \"owner\"\n           for m in state[\"messages\"])\nprint(state[\"structured_response\"].team)",
        "result": "Expect `printing` and at least one owner call. A missing tool call should fail the assertion. In production compare the returned team with the actual lookup before creating a draft."
      }
    ],
    "project": {
      "title": "Build a shadow router",
      "steps": [
        "Make a ten-ticket fixture including two unknown components and one misspelling. Label the expected destination manually.",
        "Run the router in preview mode and log the normalized component, lookup count, proposed team and latency for each ticket.",
        "Compare with a keyword baseline and inspect disagreements. Add a manual queue for unknown results and missing evidence."
      ],
      "check": "Every proposal should match its lookup. Unexpected model errors and unsupported components enter review without updating a ticket."
    },
    "compare": "Choose direct provider SDK calls for a single structured extraction. LangChain is useful when providers, tools and middleware need to share one application interface. Use LangGraph for custom recovery and branching.",
    "cost": "The library can run locally. A tool round trip may consume two or more billable model calls. Record total tokens per resolved ticket and cap the loop, retries and tool output size.",
    "pitfall": "Unclear tool descriptions produce lookups for entire sentences. Inspect the tool arguments, ask for canonical component names, and validate the server-side mapping even if the proposed category passed schema validation.",
    "quiz": [
      "A route passes its schema but disagrees with the catalog. What should happen?",
      [
        "Automatically dispatch it",
        "Hold it for review",
        "Add more allowed teams"
      ],
      1,
      "The type system verifies the category vocabulary. A business rule still has to check the supporting record."
    ],
    "refs": [
      [
        "Agents and the model loop",
        "https://docs.langchain.com/oss/python/langchain/agents",
        "LangChain"
      ],
      [
        "Tool definitions",
        "https://docs.langchain.com/oss/python/langchain/tools",
        "LangChain"
      ],
      [
        "Structured response strategies",
        "https://docs.langchain.com/oss/python/langchain/structured-output",
        "LangChain"
      ]
    ]
  },
  "langgraph": {
    "title": "LangGraph",
    "subtitle": "Route and resume a stateful workflow",
    "intro": "A broken build needs a diagnostic path while a green build can go straight to a draft summary. A graph lets you define those transitions explicitly, pause work and inspect how a run reached its outcome.",
    "flow": [
      "Input state",
      "Node update",
      "Conditional edge",
      "Checkpoint"
    ],
    "mechanics": [
      "A `StateGraph` holds a schema, nodes and edges. A node accepts the current state and returns a partial update. Edges select the next tasks. At each execution step, runnable nodes read the state and their writes are combined before the next step begins. Compile the graph before invoking it.",
      "Each key has a merge policy. A normal field accepts a replacement update. When two parallel nodes contribute to one list, declare a reducer that combines their contributions. For business decisions, use stable record IDs and sort before presentation. Parallel execution order is a poor source of priority.",
      "A checkpointer stores snapshots under a thread identifier. Use different identifiers for unrelated cases. A snapshot enables inspection and resumption. Replaying work can repeat effects, so store a durable operation key for external writes."
    ],
    "setup": [
      "Use Python 3.11 and `python -m pip install -U langgraph`. Verify `python -c \"from langgraph.graph import StateGraph\"`. The examples use deterministic functions and make no provider requests.",
      "Save each example separately. The second uses an in-memory checkpoint store, so inspect the state before the process exits. A durable database-backed checkpointer is appropriate when a restart must preserve work."
    ],
    "examples": [
      {
        "title": "Branch on a test result",
        "body": "Route a pass and a failure through different named nodes. The router only picks a destination. The destination writes the final label.",
        "lang": "Python",
        "code": "from typing import TypedDict\nfrom langgraph.graph import StateGraph, START, END\n\nclass State(TypedDict, total=False):\n    failed: int\n    action: str\n\ng = StateGraph(State)\ng.add_node(\"inspect\", lambda s: {\"action\": \"inspect logs\"})\ng.add_node(\"draft\", lambda s: {\"action\": \"draft notes\"})\ng.add_conditional_edges(\n    START, lambda s: \"inspect\" if s[\"failed\"] else \"draft\"\n)\nfor node in (\"inspect\", \"draft\"):\n    g.add_edge(node, END)\napp = g.compile()\nfor n in (0, 3):\n    print(app.invoke({\"failed\": n})[\"action\"])",
        "result": "Zero failures produces `draft notes`. Three failures produces `inspect logs`. Neither path releases software."
      },
      {
        "title": "Combine parallel checks",
        "body": "Collect lint and unit results without discarding either contribution. Read back the checkpoint to confirm what actually persisted.",
        "lang": "Python",
        "code": "from typing import TypedDict, Annotated\nfrom operator import add\nfrom langgraph.graph import StateGraph, START, END\nfrom langgraph.checkpoint.memory import InMemorySaver\n\nclass State(TypedDict):\n    checks: Annotated[list[str], add]\n\ng = StateGraph(State)\ng.add_node(\"lint\", lambda s: {\"checks\": [\"lint\"]})\ng.add_node(\"unit\", lambda s: {\"checks\": [\"unit\"]})\nfor node in (\"lint\", \"unit\"):\n    g.add_edge(START, node)\n    g.add_edge(node, END)\napp = g.compile(checkpointer=InMemorySaver())\ncfg = {\"configurable\": {\"thread_id\": \"build-42\"}}\napp.invoke({\"checks\": []}, cfg)\nprint(sorted(app.get_state(cfg).values[\"checks\"]))",
        "result": "The snapshot contains both `lint` and `unit`. Giving parallel nodes one replacement-only key would create competing writes."
      }
    ],
    "project": {
      "title": "Create a build evidence graph",
      "steps": [
        "Collect two checks in parallel. Attach a build ID and a deterministic check ID to each observation.",
        "Add a join node that creates a draft only when both observations belong to the current build and neither failed.",
        "Run builds 42 and 43 in separate threads. Simulate one delayed check and a retry of the same observation."
      ],
      "check": "Missing evidence blocks the draft. A duplicate observation never satisfies the requirement for two distinct checks and the threads remain separate."
    },
    "compare": "Use LangChain’s standard agent for a conventional model and tool loop. LangGraph gives fine-grained control over joins, scheduled tasks and checkpoint boundaries.",
    "cost": "Local deterministic nodes only cost compute. Checkpoint size increases with state history. Store references to large logs, budget model calls per branch and monitor concurrent work.",
    "pitfall": "Appending a complete historical list to a list reducer duplicates entries. Return only new contributions, or use an ID-aware reducer where replay must be idempotent.",
    "quiz": [
      "Two parallel nodes write one result list. What defines how their writes combine?",
      [
        "A reducer on that state field",
        "The thread identifier",
        "Alphabetical node names"
      ],
      0,
      "The field’s reducer determines the merge operation. Thread IDs select stored state."
    ],
    "refs": [
      [
        "Graph API and reducers",
        "https://docs.langchain.com/oss/python/langgraph/graph-api",
        "LangChain"
      ],
      [
        "Checkpoints and threads",
        "https://docs.langchain.com/oss/python/langgraph/persistence",
        "LangChain"
      ],
      [
        "Workflow patterns",
        "https://docs.langchain.com/oss/python/langgraph/workflows-agents",
        "LangChain"
      ]
    ]
  },
  "crewai": {
    "title": "CrewAI",
    "subtitle": "Coordinate roles with testable task outputs",
    "intro": "Preparing release notes can involve extracting facts, checking them and writing a short draft. CrewAI lets you define the work assigned to each specialist, give each role a limited set of tools and coordinate the results with application code.",
    "flow": [
      "Release facts",
      "Task",
      "Crew output",
      "Flow decision"
    ],
    "mechanics": [
      "An **agent** combines an objective, a role, background instructions, a model and optional tools. A **task** defines the input question, expected output and assigned agent. A **crew** schedules tasks, for example in sequence where a later reviewer can consume the writer’s output. Role labels influence the model’s behavior. The application must separately enforce access to tools and data.",
      "A **flow** wires functions together using start points and listeners. Each step can perform deterministic validation, invoke a crew or decide which work follows. For a predictable operation such as checking test counts, use ordinary Python in the flow. Reserve model calls for extraction or rewriting where the input varies.",
      "Task metadata helps a reviewer diagnose mistakes. A Pydantic output model can constrain the fields, while a deterministic cross-check detects numbers that disagree with the release record."
    ],
    "setup": [
      "In a Python 3.11 virtual environment run `python -m pip install -U crewai pydantic`. Run the flow in a script and verify the listener prints its decision. This example needs no model credentials.",
      "For the second script set `OPENAI_API_KEY` in a protected environment and `CREW_MODEL` to a supported provider-qualified model name such as `openai/` followed by the available model ID. Use a development project and synthetic inputs."
    ],
    "examples": [
      {
        "title": "Gate a draft using a flow",
        "body": "Start with a failed-check count from a test fixture. The listener receives the return value and chooses a status. Repeat with zero failures.",
        "lang": "Python",
        "code": "from crewai.flow.flow import Flow, start, listen\n\nclass ReleaseGate(Flow):\n    @start()\n    def facts(self):\n        return {\"change\": \"cache\", \"failed\": 2}\n\n    @listen(facts)\n    def verdict(self, report):\n        return \"hold\" if report[\"failed\"] else \"draft\"\n\nprint(ReleaseGate().kickoff())",
        "result": "Two failures should produce `hold`. With zero failures the flow returns `draft`. Publishing would require a separate decision."
      },
      {
        "title": "Ask a specialist to extract facts",
        "body": "Provide the count in prose, request a typed artifact and compare it with the known test record. The iteration bound limits how long the agent can work on this task.",
        "lang": "Python",
        "code": "import os\nfrom crewai import Agent, Crew, Task, Process\nfrom pydantic import BaseModel\n\nclass Finding(BaseModel):\n    component: str\n    failures: int\n\nreader = Agent(role=\"Release reader\", goal=\"Extract exact counts\",\n               backstory=\"You audit synthetic build notes.\",\n               llm=os.environ[\"CREW_MODEL\"], max_iter=3,\n               allow_delegation=False)\ntask = Task(description=\"The cache component failed two tests.\",\n            expected_output=\"Component name and integer failure count\",\n            agent=reader, output_pydantic=Finding)\nresult = Crew(agents=[reader], tasks=[task],\n              process=Process.sequential).kickoff()\nfacts = result.pydantic\nif not facts or facts.failures != 2 or facts.component.lower() != \"cache\":\n    raise ValueError(\"Review evidence\")\nprint(facts.model_dump())",
        "result": "Accept a cache finding with exactly two failures. An omitted field, incorrect component or changed count must stop automated processing."
      }
    ],
    "project": {
      "title": "Build a two-person release desk",
      "steps": [
        "Define a writer and reviewer with separate tasks. Supply a change ID and verified test count to the writer.",
        "Provide the reviewer with the writer’s draft and the authoritative record. Require a typed discrepancy list.",
        "Use a flow to block inconsistent drafts. Test with a planted count mismatch and require a person to approve any external publication."
      ],
      "check": "Unchanged facts may reach the human review queue. A draft claiming zero failures when the source says two must remain on hold."
    },
    "compare": "Choose CrewAI for named responsibilities and explicit task artifacts. Choose LangGraph when custom state reducers, checkpoints and branching rules dominate the implementation.",
    "cost": "Estimate model calls per task including validation retries and delegated work. Limit iterations and use deterministic gates before paying for additional reviews. Hosted execution can have separate charges.",
    "pitfall": "Reviewers sometimes repeat a plausible draft verbatim. Pass the independent evidence into review, require a field-by-field comparison and verify numerical invariants in code.",
    "quiz": [
      "Which mechanism should enforce a rule that only zero failures can proceed?",
      [
        "The writer’s backstory",
        "A more expensive reviewer",
        "A deterministic condition in the flow"
      ],
      2,
      "A numerical release condition can be evaluated directly against trusted data."
    ],
    "refs": [
      [
        "Agents and their configuration",
        "https://docs.crewai.com/en/concepts/agents",
        "CrewAI"
      ],
      [
        "Tasks and Pydantic outputs",
        "https://docs.crewai.com/en/concepts/tasks",
        "CrewAI"
      ],
      [
        "Flows and listeners",
        "https://docs.crewai.com/en/concepts/flows",
        "CrewAI"
      ],
      [
        "Crews and execution",
        "https://docs.crewai.com/en/concepts/crews",
        "CrewAI"
      ]
    ]
  },
  "autogen": {
    "title": "Microsoft AutoGen",
    "subtitle": "Maintain and migrate an AgentChat workflow",
    "intro": "An existing system has a writer and a reviewer exchanging messages. Before changing frameworks, reproduce a complete conversation and record what stops the team. Microsoft places AutoGen in maintenance mode and directs new development toward Microsoft Agent Framework.",
    "flow": [
      "Task message",
      "AssistantAgent",
      "Team turns",
      "Stop condition"
    ],
    "mechanics": [
      "AutoGen Core provides event-driven components. AgentChat adds agents and team patterns such as round-robin conversations. Extensions supply model clients and integrations. In AgentChat, an assistant keeps conversation state across calls. Submit the new task incrementally when continuing work. Create a fresh agent or reset its state before unrelated requests.",
      "A team calls its termination condition with new messages. A maximum message count can include the initial user message. A textual stop condition can fire unexpectedly if a participant merely quotes the stop phrase. Use deterministic checks on the final artifact and require separate authorization for any effect.",
      "A replay model client returns prepared messages. It helps you test the orchestration independently of model sampling, network access and token costs. Keep a separate evaluation for actual model quality."
    ],
    "setup": [
      "For a compatibility exercise, use Python 3.11 in an isolated environment. Run `python -m pip install \"autogen-agentchat>=0.7,<0.8\" \"autogen-ext>=0.7,<0.8\"`. These examples target Microsoft AgentChat 0.7. Record the resolved versions for reproducibility.",
      "Check `python -c \"from autogen_ext.models.replay import ReplayChatCompletionClient\"`. Run both examples as Python files. They use predetermined replies and require no provider credentials."
    ],
    "examples": [
      {
        "title": "Capture a single response",
        "body": "The replay client returns an answer from a controlled fixture. Verify both the source and the content so a later migration cannot silently swap role labels.",
        "lang": "Python",
        "code": "import asyncio\nfrom autogen_agentchat.agents import AssistantAgent\nfrom autogen_ext.models.replay import ReplayChatCompletionClient\n\nasync def main():\n    model = ReplayChatCompletionClient([\"Hold release 12\"])\n    try:\n        agent = AssistantAgent(\"auditor\", model_client=model)\n        result = await agent.run(task=\"Review release 12\")\n        msg = result.messages[-1]\n        assert msg.source == \"auditor\"\n        print(msg.content)\n    finally:\n        await model.close()\n\nasyncio.run(main())",
        "result": "The last message reads `Hold release 12`. This checks the transcript plumbing. It does not measure the assistant’s judgment."
      },
      {
        "title": "Test a bounded team",
        "body": "Give each participant one scripted message. A cap of three covers the incoming user request, the writer’s draft and the reviewer’s verdict.",
        "lang": "Python",
        "code": "import asyncio\nfrom autogen_agentchat.agents import AssistantAgent\nfrom autogen_agentchat.conditions import MaxMessageTermination\nfrom autogen_agentchat.teams import RoundRobinGroupChat\nfrom autogen_ext.models.replay import ReplayChatCompletionClient\n\nasync def main():\n    model = ReplayChatCompletionClient([\"Draft 12\", \"Needs tests\"])\n    try:\n        agents = [AssistantAgent(n, model_client=model)\n                  for n in [\"writer\", \"reviewer\"]]\n        team = RoundRobinGroupChat(agents,\n            termination_condition=MaxMessageTermination(3))\n        result = await team.run(task=\"Prepare release notes\")\n        print([m.source for m in result.messages], result.stop_reason)\n    finally:\n        await model.close()\n\nasyncio.run(main())",
        "result": "Expect user, writer and reviewer in order, followed by a stop reason indicating the message cap. A cap alone never proves that the reviewer approved the draft."
      }
    ],
    "project": {
      "title": "Prepare a migration comparison",
      "steps": [
        "Freeze three synthetic transcripts covering success, rejection and exhausted message budget.",
        "Map the current AgentChat model client, roles and termination rules to equivalent Microsoft Agent Framework components using the migration guide.",
        "Compare the ordered role events, final structured decisions and stop reasons. Record expected differences in event shape and timing."
      ],
      "check": "A rejected case stays rejected and budget exhaustion never turns into approval. Hold the migration if those invariants change."
    },
    "compare": "Keep AutoGen where a tested existing integration requires it. For new Microsoft-stack projects evaluate Microsoft Agent Framework first and check feature parity for your own workload.",
    "cost": "Replay avoids provider spend. A real round-robin team can repeatedly send growing history to each model. Measure accumulated context, message caps and billed turns per case.",
    "pitfall": "Duplicated histories often come from resubmitting an entire transcript to a stateful agent. Check what it already retains and isolate sessions before investigating prompt phrasing.",
    "quiz": [
      "Does reaching a maximum of three messages certify a correct review?",
      [
        "Yes, if the reviewer spoke",
        "No, validate the actual decision and evidence",
        "Yes, if the source is a model"
      ],
      1,
      "A termination condition limits work. Correctness and permission are separate checks."
    ],
    "refs": [
      [
        "Maintenance notice and packages",
        "https://github.com/microsoft/autogen",
        "Microsoft"
      ],
      [
        "Replay model client",
        "https://microsoft.github.io/autogen/stable/reference/python/autogen_ext.models.replay.html",
        "Microsoft AutoGen"
      ],
      [
        "Team termination conditions",
        "https://microsoft.github.io/autogen/stable/user-guide/agentchat-user-guide/tutorial/termination.html",
        "Microsoft AutoGen"
      ],
      [
        "Migrate from AutoGen",
        "https://learn.microsoft.com/en-us/agent-framework/migration-guide/from-autogen/",
        "Microsoft Learn"
      ]
    ]
  },
  "openai-agents": {
    "title": "OpenAI Agents SDK",
    "subtitle": "Bound a tool loop and handoff",
    "intro": "A service desk can answer a build-status question from a small catalog. A separate specialist can draft documentation updates. The OpenAI Agents SDK lets you define which tools each specialist can access and whether control should transfer to another agent.",
    "flow": [
      "Agent",
      "Runner",
      "Tool or handoff",
      "Final output"
    ],
    "mechanics": [
      "An `Agent` holds instructions, a model and the tools or handoffs it may request. A runner manages model turns, dispatches functions and assembles a run result. `@function_tool` builds a tool definition from a Python function. Type hints help validate arguments, while authorization still belongs in trusted application code.",
      "A handoff moves control to the target agent. With an agent exposed as a tool, the original agent instead receives a result and can synthesize the final answer. Select the pattern based on who should be accountable for the output and how much history a specialist may receive.",
      "Use a finite turn budget. Inspect `last_agent`, tool events and `final_output`. A model can produce plausible text without requesting a tool. Check required evidence separately. Treat trace data as sensitive because it can contain model and tool inputs."
    ],
    "setup": [
      "Use Python 3.11 with `python -m pip install -U openai-agents`. Verify `python -c \"from agents import Agent, Runner\"`. Set `OPENAI_API_KEY` securely in the backend and `OPENAI_MODEL` to a supported tool-calling model. Both examples can incur model charges.",
      "Run each script independently. The examples disable SDK tracing before creating runs and use synthetic records. Provider requests still leave your machine. Use `Runner.run` with await in a service that already uses an event loop."
    ],
    "examples": [
      {
        "title": "Require a verified lookup",
        "body": "Record calls within this single-process demonstration. A valid answer must cite the actual status returned by the local tool. A live multi-user service should keep evidence in per-request context.",
        "lang": "Python",
        "code": "import os\nfrom agents import Agent, Runner, function_tool, set_tracing_disabled\nset_tracing_disabled(True)\ncalls = []\n\n@function_tool\ndef status(build_id: int) -> str:\n    \"\"\"Read a test build by numeric ID.\"\"\"\n    calls.append(build_id)\n    return \"green\" if build_id == 12 else \"unknown\"\n\nagent = Agent(name=\"Build desk\", model=os.environ[\"OPENAI_MODEL\"],\n              instructions=\"Call status. Reply with its exact value.\",\n              tools=[status])\nresult = Runner.run_sync(agent, \"Check build 12\", max_turns=3)\nassert calls == [12] and result.final_output.strip() == \"green\"\nprint(result.final_output)",
        "result": "Accept exactly one request for build 12 followed by `green`. An unverified answer, timeout or exhausted turn budget requires manual handling."
      },
      {
        "title": "Dispatch a documentation request",
        "body": "The router has a single specialist. Check the actual handoff destination before treating the final text as the specialist’s work.",
        "lang": "Python",
        "code": "import os\nfrom agents import Agent, Runner, set_tracing_disabled\nset_tracing_disabled(True)\nmodel = os.environ[\"OPENAI_MODEL\"]\ndocs = Agent(name=\"Docs\", model=model,\n             instructions=\"Draft a single release-note sentence.\")\ndesk = Agent(name=\"Desk\", model=model, handoffs=[docs],\n             instructions=\"Transfer documentation questions to Docs.\")\nresult = Runner.run_sync(desk, \"Document the new 5 MB upload limit.\",\n                         max_turns=4)\nassert result.last_agent.name == \"Docs\"\nprint(result.final_output)",
        "result": "The last agent should be Docs. Verify the draft preserves the 5 MB limit and adds no unsupported behavior before considering publication."
      }
    ],
    "project": {
      "title": "Build an internal help desk",
      "steps": [
        "Define read-only build and documentation specialists, giving only the build agent a status tool.",
        "Route six labeled examples and retain the destination, requested tool names and final evidence for each run.",
        "Include a missing build and an ambiguous request. Add an explicit fallback to human review for both."
      ],
      "check": "All unambiguous runs reach the intended agent. Missing evidence cannot produce a confident status and no agent can publish a change."
    },
    "compare": "Use the Responses API directly for a single request with a fixed schema. The Agents SDK adds turn management, handoffs and instrumentation when the path depends on intermediate results.",
    "cost": "Multiple model turns and hosted tools can add fees. Set turn, time and token budgets and account for optional tracing and storage separately.",
    "pitfall": "A specialist may inherit irrelevant conversation data. Inspect its received context and use handoff input filtering or a narrow typed tool interface to limit disclosure.",
    "quiz": [
      "Which pattern lets the original agent combine several specialists’ answers?",
      [
        "Expose the specialists as tools",
        "Handoff to the first specialist and stop",
        "Remove all tool descriptions"
      ],
      0,
      "The caller retains control when it invokes a specialist as a tool and can combine the returned information."
    ],
    "refs": [
      [
        "Agents SDK quickstart",
        "https://openai.github.io/openai-agents-python/quickstart/",
        "OpenAI"
      ],
      [
        "Function tools and agent tools",
        "https://openai.github.io/openai-agents-python/tools/",
        "OpenAI"
      ],
      [
        "Handoffs",
        "https://openai.github.io/openai-agents-python/handoffs/",
        "OpenAI"
      ],
      [
        "Trace controls",
        "https://openai.github.io/openai-agents-python/tracing/",
        "OpenAI"
      ]
    ]
  }
})
