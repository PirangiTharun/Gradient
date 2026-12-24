Object.assign(window.guides, {
  "n8n": {
    "title": "n8n",
    "subtitle": "Route failing tests into a review queue",
    "intro": "Your test runner emits hundreds of results per build. Asking a model to read every successful test wastes time and money. In n8n you can reduce the data, redact it and pass a compact failure report to an optional summarizer. Start with a workflow that never leaves your machine.",
    "flow": [
      "Manual trigger",
      "Test items",
      "Failure report",
      "Review gate"
    ],
    "mechanics": [
      "A workflow is a graph of nodes. A trigger begins an execution. Most nodes receive a list of **items** and process each one in turn. Each item has a `json` object and can carry binary data. An expression like `{{ $json.status }}` reads the current item. Inspect the input of the node where you use that expression. Earlier steps may have removed the field.",
      "The Code node can run once for all items or separately for each. Aggregation changes how many downstream calls occur. Sending one prompt per failed test gives more detail, while summarizing a whole build makes one model call practical. When combining items, preserve the identifiers you need in the aggregate. Earlier item references can become ambiguous."
    ],
    "setup": [
      "Use an n8n Cloud test workspace or a local installation. With a compatible Node.js release such as Node 22, run `npx n8n` and open `http://localhost:5678`. Complete local setup and create a blank workflow.",
      "Add Manual Trigger and a Code node. Choose JavaScript and Run Once for All Items. Use the synthetic data below and inspect the execution output at each step. Leave external credentials disconnected."
    ],
    "examples": [
      {
        "title": "Generate reproducible test events",
        "body": "Paste this fixture into the first Code node. Execute it once, select the JSON output and inspect the shape of a single record.",
        "lang": "JavaScript",
        "code": "const cases = [\n  [\"login\", \"pass\"], [\"search\", \"fail\"], [\"checkout\", \"fail\"]\n]\nreturn cases.map(([name, status]) => ({\n  json: { build: 42, name, status }\n}))",
        "result": "Three items leave the node. Each has a build number, test name and status. A per-item API action here would receive three inputs."
      },
      {
        "title": "Summarize the complete run",
        "body": "Connect a second Code node in all-items mode. Reject mixed builds or invalid statuses. Add an If node to compare the numeric field `{{ $json.failed }}` with zero using greater than.",
        "lang": "JavaScript",
        "code": "const rows = $input.all().map(item => item.json)\nif (!rows.length) return []\nconst build = rows[0].build\nif (rows.some(r => r.build !== build ||\n    ![\"pass\", \"fail\"].includes(r.status))) {\n  throw new Error(\"Unexpected test data\")\n}\nconst names = rows.filter(r => r.status === \"fail\").map(r => r.name)\nreturn [{ json: { build, failed: names.length, names } }]",
        "result": "One item enters the true branch, with failed equal to 2 and names search and checkout. Changing both failures to pass routes one item to the false branch."
      }
    ],
    "project": {
      "title": "Prepare a private test digest",
      "steps": [
        "Send the true branch to an Edit Fields node that creates a draft containing build number and failed names only.",
        "Add a separate error workflow for malformed input. Record the execution ID and failure category without attaching full logs.",
        "Replay one build twice. Before any future notification, persist a unique key per build and destination, and ask a reviewer to approve the draft."
      ],
      "check": "A mixed-build fixture fails before drafting. A clean build produces no draft. Two deliveries for build 42 must produce at most one approved notification."
    },
    "compare": "Make offers a similar visual editor with explicit bundle aggregation. Choose n8n when you need self-hosting or want to keep transformations close to JavaScript.",
    "cost": "n8n Cloud measures workflow executions and limits concurrency by plan. Self-hosting adds maintenance and storage. Count external model requests separately even when they share one workflow run.",
    "pitfall": "Seeing three identical summaries often means the Code node ran once per item. Inspect item counts and the execution mode before adding deduplication logic.",
    "quiz": [
      "What reduces downstream model calls from three to one for a single build?",
      [
        "Rename the trigger",
        "Aggregate the three records before the model step",
        "Write a longer prompt"
      ],
      1,
      "One aggregate item carries the relevant information into a single ordinary per-item model action."
    ],
    "refs": [
      [
        "Local installation with npm",
        "https://docs.n8n.io/hosting/installation/npm/",
        "n8n"
      ],
      [
        "Item data structure",
        "https://docs.n8n.io/data/data-structure/",
        "n8n"
      ],
      [
        "Code node modes",
        "https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.code/",
        "n8n"
      ],
      [
        "Executions and plan limits",
        "https://n8n.io/pricing/",
        "n8n"
      ]
    ]
  },
  "make": {
    "title": "Make",
    "subtitle": "Split a build into filtered review bundles",
    "intro": "A release report contains several components and a severity for each. The on-call engineer wants one brief listing only critical components. Make lets you inspect the number of records passed along each connection and narrow the payload before an AI step.",
    "flow": [
      "Parse JSON",
      "Iterator",
      "Severity filter",
      "Array aggregator"
    ],
    "mechanics": [
      "In Make, a **scenario** connects modules. A module receives a bundle of fields, transforms it and can emit one or more bundles. An array is a field inside a bundle. An Iterator expands the array into individual bundles, allowing a filter to examine each component independently.",
      "An Array aggregator collects bundles from its source module and emits an array. Group by the build ID when multiple builds share the same execution. Carefully select the fields retained in the output, since downstream modules only see what the aggregation carries forward.",
      "A Router can send the same bundle down every matching route. Plan explicitly for overlaps. A fallback route catches unmatched input. Use mutually exclusive conditions when a record must be classified exactly once."
    ],
    "setup": [
      "Create a scenario in a Make test workspace. Keep scheduling off. Add JSON > Parse JSON, use the data structure generator to infer fields from the first sample and paste the same sample into the JSON string field.",
      "Run the module once to expose its output. Add Flow Control > Iterator and map the parsed `checks[]` field to Array. Inspect each output bundle before connecting any external account."
    ],
    "examples": [
      {
        "title": "Create a critical-only batch",
        "body": "After the Iterator, connect an Array aggregator. Add a filter on that connection requiring severity to equal critical. In the aggregator select the Iterator as the source, retain component and build, and enable stopping after an empty aggregation.",
        "lang": "JSON",
        "code": "{\"checks\":[\n  {\"build\":12,\"component\":\"auth\",\"severity\":\"critical\"},\n  {\"build\":12,\"component\":\"ui\",\"severity\":\"info\"},\n  {\"build\":12,\"component\":\"api\",\"severity\":\"critical\"}\n]}",
        "result": "The parser emits one bundle. The Iterator emits three, the filter passes two and the aggregator produces one array containing auth and api."
      },
      {
        "title": "Diagnose duplicate routing",
        "body": "In a separate scenario, keep the same parser and Iterator but replace the aggregator with a Router. Put Tools > Set variable at the end of each route to observe the branch without sending a message.",
        "lang": "Route configuration",
        "code": "Route A: severity Equal to critical\nRoute B: component Equal to api\nFallback: any unmatched bundle",
        "result": "The api bundle reaches A and B. The ui bundle goes to fallback. Add severity does not equal critical to route B to prevent overlap."
      }
    ],
    "project": {
      "title": "Assemble a review packet per release",
      "steps": [
        "Duplicate the first input with a second build ID inside the same checks array.",
        "Set the Array aggregator Group by field to the Iterator’s build ID. Retain only safe component names and severity.",
        "Run once and inspect the two outputs. Draft a prompt for each aggregate that asks a reviewer to prioritize one component."
      ],
      "check": "The two builds remain isolated. Replacing every severity with info stops both outputs. No public message or external model call is required."
    },
    "compare": "Use Make for visual mapping between several SaaS apps. A Python script is easier to unit-test when transformation rules require many nested conditions.",
    "cost": "Credit consumption depends on each module and the number of times it runs. Measure actual credits for a complete scenario. Expanding a large array increases work for every downstream per-bundle module.",
    "pitfall": "If a mapped field disappears after aggregation, inspect the aggregator’s selected output fields. Include the build ID explicitly and rerun with fresh sample data.",
    "quiz": [
      "Which configuration gives one summary for each of two builds in a shared array?",
      [
        "One Iterator alone",
        "Two identical routes",
        "An Array aggregator grouped by build ID"
      ],
      2,
      "Grouping partitions the accepted bundles by key before each aggregate is emitted."
    ],
    "refs": [
      [
        "Iterators and array mapping",
        "https://help.make.com/iterator",
        "Make"
      ],
      [
        "Grouping and empty aggregations",
        "https://help.make.com/aggregator",
        "Make"
      ],
      [
        "Router filters and fallback",
        "https://help.make.com/router",
        "Make"
      ],
      [
        "Credits and plan options",
        "https://www.make.com/pricing",
        "Make"
      ]
    ]
  },
  "zapier": {
    "title": "Zapier",
    "subtitle": "Normalize support requests before AI triage",
    "intro": "A support workflow receives form submissions with inconsistent priority labels. Every ambiguous request should reach a human queue, and no generated text should be sent automatically. Build a Classic Zap that turns uncertain inputs into explicit review decisions.",
    "flow": [
      "Test trigger",
      "Input mapping",
      "Code action",
      "Draft review"
    ],
    "mechanics": [
      "A Zap starts with a trigger record and passes selected fields to actions. In a Code by Zapier JavaScript action, the **Input Data** mapping defines the `inputData` object. Its property names are case-sensitive. A script returns a record whose fields are available to later steps. Keep the contract small enough to inspect in a test run.",
      "A model can propose a category and a short summary. The workflow still decides whether the suggestion is valid and where the record goes. Compare the proposed category against a finite list. Check confidence as a number and calibrate the cutoff against reviewed examples. A model’s self-reported confidence alone is weak evidence.",
      "When an action has side effects, use a stable record identifier to look up prior work. A workflow retry can happen after a destination created a draft. An atomic create-if-absent operation in the destination prevents duplicate effects."
    ],
    "setup": [
      "Create an unpublished Classic Zap with a test trigger such as Schedule by Zapier. Test the trigger to obtain a sample record. Add Code by Zapier and choose Run JavaScript.",
      "Use the literal synthetic values below in the Input Data fields for each exercise. Run only the code action in the editor. Avoid real customer details, production notifications and account secrets."
    ],
    "examples": [
      {
        "title": "Normalize a priority token",
        "body": "Set `priority` to a space-padded P1 and `record` to T-42. Apply the same normalization for every submission, preserving unknown values as a separate path.",
        "lang": "JavaScript",
        "code": "const raw = String(inputData.priority || \"\").trim().toLowerCase()\nconst known = [\"p1\", \"p2\", \"p3\"]\nreturn {\n  record: inputData.record,\n  priority: known.includes(raw) ? raw : \"unknown\",\n  review: raw === \"p1\" || !known.includes(raw)\n}",
        "result": "T-42 has priority p1 and review true. A value of high becomes unknown and also requires review."
      },
      {
        "title": "Constrain a proposed label",
        "body": "Test another JavaScript action independently. Set `label` to billing and `score` to 0.92. Change one value at a time and inspect the returned decision. This action prepares a draft only.",
        "lang": "JavaScript",
        "code": "const label = inputData.label\nconst score = Number(inputData.score)\nconst known = [\"billing\", \"access\"].includes(label)\nconst valid = Number.isFinite(score) && score >= 0 && score <= 1\nreturn { queue: known && valid && score >= 0.9\n    ? label : \"manual\", draftOnly: true }",
        "result": "The first sample selects billing. A label of other, a nonnumeric value or a score above one all select manual."
      }
    ],
    "project": {
      "title": "Create a ticket triage rehearsal",
      "steps": [
        "Map a synthetic ticket ID, priority and proposed model label into a single validation action.",
        "Give critical cases and unknown priorities precedence over all label suggestions. Produce a preview containing the chosen queue and reason.",
        "Test at least six fixtures, including an unrecognized label and an empty priority. Ask a reviewer to confirm every proposed destination before enabling any delivery."
      ],
      "check": "A critical billing request goes to manual review even when the suggested score is 1. No record should send an automated customer reply."
    },
    "compare": "Zapier is convenient for standard cloud integrations. n8n is useful when execution must stay on your own infrastructure.",
    "cost": "Successful billable actions consume tasks. Code actions have runtime limits and longer runtimes can consume more tasks. Measure the number of actions per record and any separate AI provider charges.",
    "pitfall": "If a field always resolves to unknown, compare capitalization in the Input Data mapping and code, then refresh the trigger sample. Avoid embedding credentials in the script.",
    "quiz": [
      "An action reads inputData.score but the mapped key is Score. What is the fix?",
      [
        "Match the key names exactly",
        "Raise the score threshold",
        "Add a delay"
      ],
      0,
      "Mapping names define the JavaScript properties. Case differences can silently trigger a fallback."
    ],
    "refs": [
      [
        "Code actions and runtimes",
        "https://help.zapier.com/hc/en-us/articles/45405528551181-Using-Code-by-Zapier",
        "Zapier"
      ],
      [
        "Input data for JavaScript",
        "https://help.zapier.com/hc/en-us/articles/8496310939021-Use-JavaScript-code-in-Classic-Zaps",
        "Zapier"
      ],
      [
        "Classic Zap examples",
        "https://help.zapier.com/hc/en-us/articles/8496197098253-JavaScript-code-examples-in-Classic-Zaps",
        "Zapier"
      ],
      [
        "How task usage is measured",
        "https://help.zapier.com/hc/en-us/articles/8496196837261-How-is-task-usage-measured-in-Zapier",
        "Zapier"
      ]
    ]
  },
  "webhooks": {
    "title": "Webhooks",
    "subtitle": "Accept events once and process them safely",
    "intro": "You want to summarize newly opened issues without polling the repository every minute. A webhook sends an HTTP request when something changes. Your receiver should accept valid events quickly and schedule slow AI work independently.",
    "flow": [
      "GitHub event",
      "Verify request",
      "Durable inbox",
      "Review worker"
    ],
    "mechanics": [
      "GitHub supplies an event type, a delivery identifier and a request body. For a configured webhook secret, verify the signature over the original body bytes using a maintained implementation and constant-time comparison. Parsing and reserializing JSON before verification changes the byte sequence. Keep the secret in a managed store.",
      "After verification, validate the event type, action and repository against your configured subscription. Write a small record into durable storage with a unique delivery key. Return a successful response after the write commits. GitHub expects a timely 2xx response. A separate worker can classify events and prepare drafts.",
      "Deduplication and retries solve different problems. The inbox prevents processing a redelivered event twice. The worker also needs an idempotent destination if it can crash after writing a draft. Keep a record of failures and plan for redelivery when the sender cannot reach you."
    ],
    "setup": [
      "Run both Python 3 examples locally using only the standard library. The fixtures use synthetic values and no network. The second example assumes the first verification check succeeded.",
      "For later deployment, register an HTTPS endpoint in a test repository with only the required events. Configure the same random high-entropy secret in the receiver and sender. Verify signatures using the provider’s documented method."
    ],
    "examples": [
      {
        "title": "Check the body before parsing",
        "body": "Create an ephemeral fixture secret and sign one test message. In a real receiver, take the signature from the X-Hub-Signature-256 header and the body directly from the request.",
        "lang": "Python",
        "code": "import hmac, secrets\nkey = secrets.token_bytes(32)\nbody = b'{\"action\":\"opened\"}'\ndef signature(data):\n    return \"sha256=\" + hmac.digest(key, data, \"sha256\").hex()\n\nheader = signature(body)\nassert hmac.compare_digest(signature(body), header)\nassert not hmac.compare_digest(signature(body + b\" \"), header)",
        "result": "Both assertions pass. Even one trailing space requires a different signature. Keep verification separate from domain validation."
      },
      {
        "title": "Rehearse a redelivery",
        "body": "Use SQLite to model a unique inbox entry. An in-memory database makes the exercise repeatable. Use persistent transactional storage for real deliveries.",
        "lang": "Python",
        "code": "import sqlite3\ndb = sqlite3.connect(\":memory:\")\ndb.execute(\"CREATE TABLE inbox (delivery TEXT PRIMARY KEY, issue INT)\")\nfor key in [\"evt-42\", \"evt-42\", \"evt-43\"]:\n    with db:\n        db.execute(\"INSERT INTO inbox VALUES (?, ?) \"\n                   \"ON CONFLICT(delivery) DO NOTHING\", (key, 17))\nprint(db.execute(\"SELECT COUNT(*) FROM inbox\").fetchone()[0])",
        "result": "Two records remain. Different delivery IDs can refer to different events on the same issue, so deduplicating on issue number alone would lose work."
      }
    ],
    "project": {
      "title": "Implement a local webhook inbox",
      "steps": [
        "Add event and action checks for an issues event with the opened action. Limit accepted repository IDs using a trusted configuration.",
        "Persist only the required issue metadata and delivery ID. Write a worker that creates a summary draft with that ID as its key.",
        "Test invalid verification, repeated delivery and a worker restart. Keep the service local and require review before any outward message."
      ],
      "check": "Unverified input creates no rows. A repeated event creates one draft across restarts. A temporary storage failure must never be acknowledged as a durable success."
    },
    "compare": "A webhook gives low latency without a polling loop. A periodic reconciliation job can recover events missed during downtime or configuration errors.",
    "cost": "Estimate requests per minute during a burst, queue retention, worker concurrency and inference cost per accepted event. Filtering before summarization controls spend.",
    "pitfall": "A signature mismatch often starts with middleware that rewrites the body. Preserve raw bytes until verification, reject missing signatures and avoid logging request bodies or secrets.",
    "quiz": [
      "When should the receiver acknowledge a new valid event?",
      [
        "Before persisting anything",
        "Once the inbox transaction commits",
        "After an entire model response streams"
      ],
      1,
      "A committed inbox entry allows prompt acknowledgement and independent worker retries."
    ],
    "refs": [
      [
        "Delivery identifiers and response deadlines",
        "https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks",
        "GitHub"
      ],
      [
        "Validate webhook deliveries",
        "https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries",
        "GitHub"
      ],
      [
        "Webhook events and payloads",
        "https://docs.github.com/en/webhooks/webhook-events-and-payloads",
        "GitHub"
      ]
    ]
  }
})
