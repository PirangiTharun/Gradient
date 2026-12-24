Object.assign(window.guides, {
  "mcp": {
    "title": "Model Context Protocol (MCP)",
    "subtitle": "Trace a tool call from start to finish",
    "intro": "Imagine an editor and a support assistant both need read access to build results. A common interface lets each discover the same operations without learning the details of your CI provider. MCP defines that interface. The model can suggest a call while the application retains control over execution.",
    "flow": [
      "User request",
      "Host & client",
      "MCP server",
      "Build store"
    ],
    "mechanics": [
      "The **host** owns user interaction and the model connection. Its MCP client communicates with a server that translates protocol operations into domain-specific work. A local host can start a child process over standard input and output (stdio). An HTTP client can reach a separately deployed service. The transport affects how you establish trust.",
      "The data layer uses JSON-RPC. A request ID ties a result to its request even if work finishes out of order. List operations describe what a server exposes. A call supplies arguments. A result can include structured data and a human-readable rendering.",
      "Watch the revision. The 2025-11-25 protocol uses an initialization exchange. In the 2026-07-28 specification, version and capability metadata travel on each request and a client can use `server/discover`. This sequence uses Python SDK 1.x on both ends for the earlier handshake. Let the SDK manage the wire format."
    ],
    "setup": [
      "Install Python 3.11 or newer. Create a disposable environment with `python -m venv .venv`. Activate it and run `python -m pip install \"mcp>=1.25,<2\"`. Use the same environment for these six guides.",
      "Save the first example as `server.py` in an empty folder. Use Node.js with npx for Inspector. Review the package before launching it. No model key or real build history is needed."
    ],
    "examples": [
      {
        "title": "Publish one capability",
        "body": "The signature sets the argument type. The docstring explains when an assistant should use the tool. Only synthetic build data is present.",
        "lang": "Python",
        "code": "from mcp.server.fastmcp import FastMCP\napp = FastMCP(\"Build desk\")\n\n@app.tool()\ndef get_build(build_id: int) -> str:\n    \"\"\"Read the state of a sample build.\"\"\"\n    return {42: \"passed\", 43: \"failed\"}.get(build_id, \"unknown\")\n\nif __name__ == \"__main__\":\n    app.run(transport=\"stdio\")",
        "result": "Running the script alone waits for input. Stop it before letting Inspector start its own child."
      },
      {
        "title": "Trace discovery and execution",
        "body": "From this folder start Inspector and open the displayed local URL. Select stdio, connect, list tools and invoke get_build twice.",
        "lang": "Shell",
        "code": "npx @modelcontextprotocol/inspector python server.py",
        "result": "The list includes one integer argument. Build 42 returns passed and 99 returns unknown. Neither result requires inference."
      }
    ],
    "project": {
      "title": "Draw a release lookup trace",
      "steps": [
        "Record the schema and steps from discovery to the result for 43.",
        "Show where the host would ask permission before a real lookup. Label which component owns CI credentials.",
        "Replace 43 with an unknown ID and check that the UI distinguishes missing data from a failed build."
      ],
      "check": "Show one definition, two distinct results and a permission decision outside model output."
    },
    "compare": "Use a regular library for one process. MCP adds value when several independent hosts need discovery, typed actions or shared context.",
    "cost": "The protocol has no per-call tariff. Local tools consume CPU. A connected model, remote server and upstream provider can each have separate costs.",
    "pitfall": "Text written to stdout by a stdio server can corrupt the message stream. Send diagnostics to stderr and inspect client logs.",
    "quiz": [
      "Which component should decide whether a user may read a private build?",
      [
        "The generated answer",
        "The application and service enforcing access",
        "A tool description"
      ],
      1,
      "The service can check an authenticated identity against trusted policy."
    ],
    "refs": [
      [
        "Protocol architecture",
        "https://modelcontextprotocol.io/docs/learn/architecture",
        "Model Context Protocol"
      ],
      [
        "Version changes · 2026 revision",
        "https://modelcontextprotocol.io/specification/2026-07-28/changelog",
        "Model Context Protocol"
      ],
      [
        "Initialization · 2025 revision",
        "https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle",
        "Model Context Protocol"
      ],
      [
        "MCP Inspector",
        "https://modelcontextprotocol.io/docs/tools/inspector",
        "Model Context Protocol"
      ]
    ]
  },
  "mcp-clients": {
    "title": "MCP clients",
    "subtitle": "Connect a host and inspect results",
    "intro": "A client can inspect and test a server before you involve a model. This is useful when a tool works in one editor but another host fails to find it.",
    "flow": [
      "Host",
      "Connection",
      "Session",
      "Validated result"
    ],
    "mechanics": [
      "Manage a connection as a resource. For stdio, a parent launches an executable and exchanges framed messages with its child. An async context manager controls startup and cleanup. An independently running HTTP server instead needs a reachable URL and a suitable authorization policy.",
      "The Python 1.x client below initializes a session, lists capabilities and dispatches a selected call. Different servers may expose the same tool name. Retain a mapping from a UI name to a specific connection and tool. A model-proposed name must resolve inside this allowlist.",
      "Resolve structured and text responses deliberately. A result may carry a tool-level error even when the protocol exchange completed. A connection exception means you may have no result at all. These cases need different user messages."
    ],
    "setup": [
      "Complete the first guide and keep `server.py` in the current folder. Confirm `python -c \"import mcp\"` works in the active environment.",
      "Create `client.py` alongside it. Use `sys.executable` so the server inherits the exact interpreter. Review executables before configuring a host to launch them."
    ],
    "examples": [
      {
        "title": "Exercise the client directly",
        "body": "Run `python client.py` from the folder containing server.py. Both contexts close when main finishes, including when a request raises.",
        "lang": "Python",
        "code": "import asyncio, sys\nfrom mcp import ClientSession, StdioServerParameters\nfrom mcp.client.stdio import stdio_client\n\nasync def main():\n    cfg = StdioServerParameters(command=sys.executable,\n                                args=[\"server.py\"])\n    async with stdio_client(cfg) as (rx, tx):\n        async with ClientSession(rx, tx) as client:\n            await client.initialize()\n            listing = await client.list_tools()\n            print([t.name for t in listing.tools])\n            result = await client.call_tool(\"get_build\", {\"build_id\": 43})\n            if result.isError:\n                raise RuntimeError(\"Tool execution failed\")\n            print(result.content[0].text)\n\nasyncio.run(main())",
        "result": "The first line includes get_build and the second says failed. The build failed but the lookup succeeded. This client knows its tool returns text."
      },
      {
        "title": "Constrain routing before calling",
        "body": "Two connections advertise get_build. Check the requested pair before resolving the client handle. Use stable internal names.",
        "lang": "Python",
        "code": "allowed = {(\"training\", \"get_build\")}\ndef route(server, tool):\n    if (server, tool) not in allowed:\n        raise PermissionError(\"Not approved\")\n    return server, tool\n\nprint(route(\"training\", \"get_build\"))",
        "result": "Training succeeds. A different server raises PermissionError even if its tool name matches."
      }
    ],
    "project": {
      "title": "Build a connection health check",
      "steps": [
        "Record names and required argument keys for a known test server.",
        "Compare against a saved contract. Handle additional pages when a list returns a continuation cursor.",
        "Rename get_build on a temporary server copy and rerun the check."
      ],
      "check": "Report a missing capability separately from startup failure. Exit without running unexpected tools."
    },
    "compare": "Use Inspector for manual exploration and an SDK client to perform contract checks in CI without UI interaction.",
    "cost": "Bound the connection count. Local clients pay process startup and memory costs. Hosted clients add network latency and remote quotas.",
    "pitfall": "An editor may start from a different directory. Use absolute paths to both the reviewed executable and script in its configuration.",
    "quiz": [
      "What does a successful tool response of “failed” mean here?",
      [
        "The lookup returned a failing build state",
        "The client timed out",
        "Authentication failed"
      ],
      0,
      "Domain status is independent of whether the lookup succeeded."
    ],
    "refs": [
      [
        "Build a client",
        "https://modelcontextprotocol.io/docs/develop/build-client",
        "Model Context Protocol"
      ],
      [
        "Python SDK · v1 examples",
        "https://github.com/modelcontextprotocol/python-sdk/tree/v1.x",
        "MCP maintainers"
      ],
      [
        "MCP Inspector",
        "https://modelcontextprotocol.io/docs/tools/inspector",
        "Model Context Protocol"
      ]
    ]
  },
  "mcp-tools": {
    "title": "MCP tools and schemas",
    "subtitle": "Define narrow actions and handle errors",
    "intro": "A request to “inspect this run” can mean many things. A well-designed tool exposes a small action with a predictable input, output and failure mode. Clients inspect its contract before committing to an operation.",
    "flow": [
      "Tool listing",
      "Arguments",
      "Policy check",
      "Result"
    ],
    "mechanics": [
      "A server advertises a name, description and JSON Schema for the arguments. A host decides which definitions to offer the model. Static types help catch shape mistakes but cannot tell whether an ID belongs to the active workspace. Enforce that decision inside the service.",
      "Define a small response with explicit units and unknown states. If you advertise an output schema, validate structured results against it. Keep text concise for clients that render text. Treat retrieved data as untrusted evidence.",
      "Separate invalid protocol requests from domain execution failures. A tool may legitimately report that an upstream service is unavailable. Retry transient reads within a deadline. For writes, preserve operation identity and check the observed state before retrying."
    ],
    "setup": [
      "Use the first MCP guide’s environment. Save the example as `duration.py` and run `npx @modelcontextprotocol/inspector python duration.py`.",
      "Inspect the generated input and output schemas. Compare required fields with the return model, then send a numeric build_id."
    ],
    "examples": [
      {
        "title": "Return typed build timing",
        "body": "The missing case uses a null duration. Zero seconds can be a real timing, so it would make a poor missing sentinel.",
        "lang": "Python",
        "code": "from mcp.server.fastmcp import FastMCP\nfrom pydantic import BaseModel\n\napp = FastMCP(\"Timing\")\nclass Timing(BaseModel):\n    build_id: int\n    seconds: int | None\n\n@app.tool()\ndef duration(build_id: int) -> Timing:\n    \"\"\"Look up elapsed seconds for a training build.\"\"\"\n    return Timing(build_id=build_id, seconds={42: 0, 43: 85}.get(build_id))\n\nif __name__ == \"__main__\":\n    app.run()",
        "result": "The structured result for 42 has seconds equal to zero. For 44 the field is null."
      },
      {
        "title": "Check the domain before dispatch",
        "body": "A syntactically valid ID could be outside your project. Here a synthetic policy fixture supplies the permitted set.",
        "lang": "Python",
        "code": "def validate_request(args, permitted):\n    if set(args) != {\"build_id\"}:\n        return \"bad shape\"\n    value = args[\"build_id\"]\n    if type(value) is not int or value < 1:\n        return \"bad ID\"\n    return \"allowed\" if value in permitted else \"unavailable\"\n\nprint(validate_request({\"build_id\": 43}, {42}))",
        "result": "The output is unavailable. Additional keys return bad shape. No build data is fetched when either check fails."
      }
    ],
    "project": {
      "title": "Publish a read-only comparison tool",
      "steps": [
        "Accept two positive build IDs and resolve both inside one permitted project.",
        "Report the signed duration difference only when both timings exist.",
        "Write fixtures for equal times, one absent timing and a request outside the project."
      ],
      "check": "Zero stays distinct from an unavailable comparison and no denied result exposes private metadata."
    },
    "compare": "Use a tool for a parameterized operation. A resource URI lets clients request a stable document without inventing a task-specific action.",
    "cost": "Bound response and listing sizes. Long schemas and results can dominate model context even when the underlying query is cheap.",
    "pitfall": "A client may coerce strings to integers. Inspect the validated type at the application boundary and use strict validation when required.",
    "quiz": [
      "Which response preserves the difference between missing and very fast builds?",
      [
        "Always return zero",
        "Omit every timing",
        "Return null for unknown and zero for measured zero"
      ],
      2,
      "The distinction remains visible in a typed result."
    ],
    "refs": [
      [
        "Tool contracts · 2025 revision",
        "https://modelcontextprotocol.io/specification/2025-11-25/server/tools",
        "Model Context Protocol"
      ],
      [
        "Modern tool specification",
        "https://modelcontextprotocol.io/specification/2026-07-28/server/tools",
        "Model Context Protocol"
      ],
      [
        "Python SDK · v1 examples",
        "https://github.com/modelcontextprotocol/python-sdk/tree/v1.x",
        "MCP maintainers"
      ]
    ]
  },
  "mcp-resources": {
    "title": "MCP resources and prompts",
    "subtitle": "Give an assistant reusable context",
    "intro": "A team wants each release summary to use the same checklist and structure. Keep the checklist addressable as data and the summary instructions available as a reusable prompt. Either can evolve independently.",
    "flow": [
      "URI or prompt",
      "Server lookup",
      "Content",
      "Host selection"
    ],
    "mechanics": [
      "A **resource** identifies data by URI and can carry a MIME type. A server can offer concrete resources and templates for related records. A client decides which resources to read and include in model context. Discoverability alone never grants access to records.",
      "A **prompt** gives a user or application a named way to request prepared messages. Prompt arguments are inputs to the template. The host controls which content reaches a model and whether any subsequent action is permitted.",
      "Track where each piece of text came from. A stable URI helps identify a document, but its contents may change. Store a revision beside answers when auditability matters. Cache by user, project and revision when users see different material."
    ],
    "setup": [
      "Work in the Python SDK 1.x environment. Save the first example as `context_server.py`. The second snippet belongs immediately above the run block.",
      "Connect with `npx @modelcontextprotocol/inspector python context_server.py`. Inspect Resources and Prompts independently. No external documents are accessed."
    ],
    "examples": [
      {
        "title": "Provide a release checklist",
        "body": "A fixed URI can be placed in a bookmark or test fixture. The server supplies the content on demand.",
        "lang": "Python",
        "code": "from mcp.server.fastmcp import FastMCP\napp = FastMCP(\"Checklist\")\n\n@app.resource(\"release://checklist/current\", mime_type=\"text/plain\")\ndef checklist() -> str:\n    return \"Revision 3. Confirm tests, owner and rollback plan.\"\n\nif __name__ == \"__main__\":\n    app.run()",
        "result": "Reading release://checklist/current returns the three checks and revision 3. Listing resources requires no model."
      },
      {
        "title": "Prepare a consistent summary",
        "body": "Add this definition before startup, restart and refresh discovery. Request the prompt once with staging and once with production.",
        "lang": "Python",
        "code": "@app.prompt()\ndef summary(environment: str) -> str:\n    if environment not in {\"staging\", \"production\"}:\n        raise ValueError(\"Unknown environment\")\n    return (f\"Summarize {environment} using the attached checklist. \"\n            \"List unsupported checks as unknown. Do not take action.\")",
        "result": "The message names the environment. The host must still attach the checklist. An unsupported environment fails validation."
      }
    ],
    "project": {
      "title": "Create a versioned release brief",
      "steps": [
        "Expose checklist revisions 2 and 3 under separate URIs.",
        "Let a user choose an environment and revision and show both above the resulting draft.",
        "Remove one piece of evidence and check what the brief says."
      ],
      "check": "An unsupported check appears as unknown, a new revision preserves saved briefs and no action runs."
    },
    "compare": "A static prompt file is simpler for one script. An MCP prompt centralizes selection and argument handling across compatible hosts.",
    "cost": "Large resources can exceed the model window. Read relevant sections only, preserve URIs and reserve output space before adding examples.",
    "pitfall": "Some hosts expose tools but have limited resource or prompt interfaces. Test the server in Inspector first, then confirm host support.",
    "quiz": [
      "What happens after a prompt template returns a message?",
      [
        "The release starts automatically",
        "The host decides how to use it",
        "Every resource becomes public"
      ],
      1,
      "A prompt supplies content. It has no independent authority to run operations."
    ],
    "refs": [
      [
        "Resources and templates",
        "https://modelcontextprotocol.io/specification/2025-11-25/server/resources",
        "Model Context Protocol"
      ],
      [
        "Prompt messages",
        "https://modelcontextprotocol.io/specification/2025-11-25/server/prompts",
        "Model Context Protocol"
      ],
      [
        "Python SDK · v1 examples",
        "https://github.com/modelcontextprotocol/python-sdk/tree/v1.x",
        "MCP maintainers"
      ]
    ]
  },
  "mcp-auth": {
    "title": "MCP authorization",
    "subtitle": "Limit remote access to the intended service",
    "intro": "A build assistant should read test outcomes for one team. It should never inherit every permission of its installer. Separate the user, client, authorization server and protected MCP service before choosing a deployment.",
    "flow": [
      "Host",
      "Identity provider",
      "MCP service",
      "Scoped data"
    ],
    "mechanics": [
      "For protected HTTP services, the client discovers authorization metadata, directs the user through authorization and obtains an access token intended for that resource. Use a supported OAuth implementation with PKCE and an exact registered redirect URI. The resource server validates the token and enforces its intended audience and scope.",
      "The MCP service authorizes each operation. A valid token with a general read scope is only one input. Check membership and ownership against trusted service data. A downstream API needs its own appropriate authorization. Passing through a token meant for another service defeats the audience boundary.",
      "Local stdio is a different deployment model. Review the program, restrict its privileges and provide only required credentials through a controlled environment. A subprocess with broad local privileges can have substantial access even without an OAuth dialog."
    ],
    "setup": [
      "Save the first test as `policy.py`. Run `python policy.py` with synthetic data representing claims already verified by a trusted OAuth library.",
      "For a real deployment register a dedicated development resource and client with your identity provider. Configure the exact callback, resource URI and minimal scopes. Use a supported SDK and never paste live tokens into exercises."
    ],
    "examples": [
      {
        "title": "Enforce both scope and project membership",
        "body": "Apply this final authorization check after verification. Permitted projects come from a server-side directory, separate from the request.",
        "lang": "Python",
        "code": "def can_read(scopes, memberships, project):\n    return \"builds:read\" in scopes and project in memberships\n\nread = {\"builds:read\"}\nassert can_read(read, {\"demo\"}, \"demo\")\nassert not can_read(read, {\"demo\"}, \"other\")\nassert not can_read(set(), {\"demo\"}, \"demo\")",
        "result": "Only the first request may reach the data layer. This fixture neither decodes nor verifies tokens."
      },
      {
        "title": "Check an integration contract",
        "body": "Define a negative test matrix before connecting real records. Use provider-issued test identities and compare development service decisions with these expectations.",
        "lang": "Test cases",
        "code": "No authenticated identity     => challenge, no build data\nToken for another resource    => reject before lookup\nCorrect audience, no scope    => deny read\nRead scope, wrong team        => no record disclosed\nRead scope, authorized team   => return permitted fields",
        "result": "Only one case returns a build. Record decision categories without recording credentials or sensitive responses."
      }
    ],
    "project": {
      "title": "Create a least-privilege policy suite",
      "steps": [
        "List each tool and the smallest permission it requires.",
        "Run the matrix against a local adapter and record whether the data layer was called.",
        "Simulate permission removal and rerun the previously allowed case."
      ],
      "check": "Revocation blocks the next protected lookup under your stated cache policy. A denied call never reaches storage."
    },
    "compare": "A first-party service identity can fit unattended workloads. Use delegated authorization when an action must respect individual rights.",
    "cost": "Budget for identity requests and audit storage. Set a maximum acceptable authorization delay and revocation window.",
    "pitfall": "Use a maintained verifier and fail closed on invalid issuer, audience, expiry or unavailable policy data. Keep these checks outside the model.",
    "quiz": [
      "Why check membership after validating the read scope?",
      [
        "A scope may cover an operation without identifying allowed records",
        "The model needs a larger prompt",
        "Membership replaces token verification"
      ],
      0,
      "Operation and resource require separate decisions."
    ],
    "refs": [
      [
        "Authorization for HTTP transports",
        "https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization",
        "Model Context Protocol"
      ],
      [
        "MCP security best practices",
        "https://modelcontextprotocol.io/specification/2025-11-25/basic/security_best_practices",
        "Model Context Protocol"
      ],
      [
        "Authorization cheat sheet",
        "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html",
        "OWASP"
      ]
    ]
  },
  "mcp-server": {
    "title": "Custom MCP servers",
    "subtitle": "Ship a small, testable MCP service",
    "intro": "Turn a plain function into a read-only test report service. Keep calculations independent of MCP so that a failing check can be traced to business logic, validation or transport.",
    "flow": [
      "Typed input",
      "Domain check",
      "Aggregation",
      "Typed output"
    ],
    "mechanics": [
      "Python SDK decorators register named resources and tools. The SDK reads annotations to describe inputs, dispatches calls and serializes return values. Typed responses make downstream handling less fragile. Keep the SDK layer small and return only fields callers need.",
      "An implementation has several lifetimes. Process-wide objects can hold immutable configuration or a shared connection pool. Per-call state carries identity, deadlines and arguments. Mixing them risks letting one caller see another caller’s state. This exercise keeps only public sample counts in memory.",
      "Start on stdio for a local integration. Long-running services need a lifecycle for shutdown, timeouts and cancellation. Remote services need a compatible HTTP implementation, authorization on each request and logs limited to safe operational metadata."
    ],
    "setup": [
      "Run `python -m pip install \"mcp>=1.25,<2\"` in an isolated environment. Save the examples as `report.py` and `test_report.py` in the same directory.",
      "Run `python test_report.py`. Then connect with `npx @modelcontextprotocol/inspector python report.py`. The server only reads demonstration data."
    ],
    "examples": [
      {
        "title": "Expose a test summary",
        "body": "Store total and failed counts together and check their relationship before computing a percentage. The example includes one completed suite and one empty suite.",
        "lang": "Python",
        "code": "from mcp.server.fastmcp import FastMCP\napp = FastMCP(\"Test reports\")\nrows = {\"unit\": (20, 2), \"empty\": (0, 0)}\n\n@app.tool()\ndef pass_rate(suite: str) -> str:\n    \"\"\"Look up the percentage of passing tests for a sample suite.\"\"\"\n    if suite not in rows:\n        return \"unknown suite\"\n    count, failed = rows[suite]\n    if not 0 <= failed <= count:\n        raise ValueError(\"Inconsistent report\")\n    if not count:\n        return \"no tests\"\n    return f\"{100 * (count-failed)/count:.1f}%\"\n\nif __name__ == \"__main__\":\n    app.run(transport=\"stdio\")",
        "result": "Unit has 18 passes in 20 tests. The exact key unit returns 90.0%. The empty suite returns no tests."
      },
      {
        "title": "Test behavior without transport",
        "body": "Importing the module leaves the server stopped because its run call is guarded. Verify three cases before trying the same requests through Inspector.",
        "lang": "Python",
        "code": "from report import pass_rate\nassert pass_rate(\"unit\") == \"90.0%\"\nassert pass_rate(\"empty\") == \"no tests\"\nassert pass_rate(\"missing\") == \"unknown suite\"\nprint(\"3 domain checks passed\")",
        "result": "The script prints three checks passed. A transport mismatch now has a smaller set of likely causes."
      }
    ],
    "project": {
      "title": "Package a report service",
      "steps": [
        "Add another tool returning the failed count and a resource documenting available suites.",
        "Test both contracts with an SDK client. Include an empty suite and a missing suite.",
        "Pin the version that passed and document the Python executable and path a host should launch."
      ],
      "check": "A clean environment can discover both tools and read the resource. Missing suites never show as passing."
    },
    "compare": "FastAPI fits a known HTTP client. An MCP adapter adds discovery for compatible assistants. Both can share validated domain functions.",
    "cost": "Local experiments have no model fee. Budget separately for model calls, CI queries and result sizes in a real deployment.",
    "pitfall": "An error before the transport opens can look like a connection failure. Run domain tests first, inspect stderr, and keep application messages off the protocol stream.",
    "quiz": [
      "What should an empty test suite report?",
      [
        "100% success",
        "0% success",
        "No measured rate"
      ],
      2,
      "There is no denominator and thus no observed pass rate."
    ],
    "refs": [
      [
        "Build an MCP server",
        "https://modelcontextprotocol.io/docs/develop/build-server",
        "Model Context Protocol"
      ],
      [
        "Python SDK · v1 examples",
        "https://github.com/modelcontextprotocol/python-sdk/tree/v1.x",
        "MCP maintainers"
      ],
      [
        "MCP Inspector",
        "https://modelcontextprotocol.io/docs/tools/inspector",
        "Model Context Protocol"
      ]
    ]
  }
})
