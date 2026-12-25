Object.assign(window.guides, {
  "function-calling": {
    "title": "Structured outputs and function calling",
    "subtitle": "Validate arguments, enforce permissions and correlate tool results.",
    "intro": "A model asks to look up a build. A well-formed request can still refer to a build the current user cannot read. Design the service so an untrusted proposal never becomes authority.",
    "flow": [
      "Model proposal",
      "Schema check",
      "Policy check",
      "Bound result"
    ],
    "mechanics": [
      "Structured output constrains a final answer to a shape. Function calling proposes a named operation plus arguments that the host may execute. A provider may return text, a refusal, multiple calls or a partial stream. Buffer fragments until the API indicates a complete call. Normalize each provider’s protocol into an internal envelope.",
      "Validate types and reject extra fields. Resolve the identity, organization and allowed actions from trusted application state. Re-check access at the resource boundary. For state-changing tools, require approval bound to the actual payload and implement durable idempotency for retries.",
      "Return results under the matching provider call ID. Parallel calls can finish in a different order. Bound the number of steps and total tool time, treat returned text as data and handle missing results explicitly. The following Python records are internal to the demo."
    ],
    "setup": [
      "Install `python -m pip install \"pydantic>=2,<3\"`. Use the two mock contracts without an API key.",
      "Start with one read-only operation, get_build. Make the user’s allowed build IDs an input from the application, never a field the model can populate."
    ],
    "examples": [
      {
        "title": "Reject an invented privilege",
        "body": "The argument schema allows one strictly typed ID and rejects an additional privilege field. Authorization runs only after validation.",
        "lang": "Python",
        "code": "from pydantic import BaseModel, ConfigDict, Field, ValidationError\nclass Lookup(BaseModel):\n    model_config = ConfigDict(extra=\"forbid\", strict=True)\n    build: int = Field(gt=0)\n\nfor raw in ['{\"build\":42}', '{\"build\":43}', '{\"build\":42,\"admin\":true}']:\n    try:\n        arg = Lookup.model_validate_json(raw)\n        print(\"allowed\" if arg.build in {42} else \"denied\")\n    except ValidationError:\n        print(\"invalid\")",
        "result": "The three cases produce allowed, denied and invalid. A schema-valid ID is not proof of access."
      },
      {
        "title": "Reassemble parallel calls",
        "body": "Keep original opaque IDs through dispatch. Reject duplicate or unexpected response IDs before formatting a provider-specific tool result.",
        "lang": "Python",
        "code": "pending = [\"call-A\",\"call-B\"]\nseen = {}\nfor cid, result in [(\"call-B\",\"failed\"),(\"call-A\",\"passed\")]:\n    if cid not in pending or cid in seen:\n        raise ValueError(\"unexpected response\")\n    seen[cid] = result\nassert set(seen) == set(pending)\nprint([(cid,seen[cid]) for cid in pending])",
        "result": "The model receives A as passed and B as failed despite reversed arrival order. A timeout must become an explicit error or a terminated turn."
      }
    ],
    "project": {
      "title": "Build a read-only tool dispatcher",
      "steps": [
        "Define two typed operations and an explicit name-to-handler registry. Provide mock model calls and trusted per-user permissions.",
        "Test malformed arguments, unknown operations, denied resources, reversed results, repeated IDs and one timeout. Track how often a handler actually runs.",
        "Add a maximum of three steps and record tool name, status and latency without argument bodies. Stop the loop if the model repeats a failed proposal."
      ],
      "check": "Invalid and unauthorized inputs invoke no handler. Every completed result is associated with exactly one pending call and the loop always terminates."
    },
    "compare": "Choose a structured answer for extraction. Use function calling when the model needs a service result before answering.",
    "cost": "Tool schemas add input tokens and every model round trip adds latency. Parallelize only independent actions whose combined effects are permitted.",
    "pitfall": "If the model repeats calls, inspect result IDs and stop reasons before increasing the iteration limit.",
    "quiz": [
      "Who determines the tenant used for a tool lookup?",
      [
        "The model arguments",
        "The authenticated host and service",
        "The previous tool description"
      ],
      1,
      "The authenticated application context supplies identity and permissions. The model proposes task arguments."
    ],
    "refs": [
      [
        "Tool use overview",
        "https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview",
        "Anthropic"
      ],
      [
        "Validating JSON",
        "https://docs.pydantic.dev/latest/concepts/json/",
        "Pydantic"
      ],
      [
        "Function calling",
        "https://ai.google.dev/gemini-api/docs/function-calling",
        "Google"
      ]
    ]
  },
  "hybrid": {
    "title": "Hybrid search with BM25 and rank fusion",
    "subtitle": "Combine exact error codes and semantic matches without mixing score scales.",
    "intro": "An engineer searches for “E042 retry after deploy”. Dense retrieval finds a helpful troubleshooting guide but misses the exact code. A lexical index finds the code and misses a paraphrase. Combine their rankings and inspect which evidence reaches the generator.",
    "flow": [
      "Authorized corpus",
      "Two retrievers",
      "Rank fusion",
      "Evidence set"
    ],
    "mechanics": [
      "BM25 combines inverse document frequency with a saturating term-frequency factor. The length term normalizes a document against average corpus length. High k1 delays saturation and higher b increases length normalization. Exact identifiers still depend on how the analyzer tokenizes punctuation and case.",
      "Dense search compares embeddings of the query and candidates. Its score scale may bear little relation to a BM25 score. Reciprocal rank fusion (RRF) sums 1/(c + rank) over lists containing a document, with ranks starting at one. A missing document contributes zero.",
      "A higher rank constant makes nearby positions more similar and can favor documents appearing on both lists. The retrieval window matters because a missing candidate cannot be recovered by fusion. Apply the same access constraints in each retriever and deduplicate by stable source ID."
    ],
    "setup": [
      "Use Python 3.11+. The first example computes one term’s frequency factor without IDF. The second fuses ranked IDs directly.",
      "Construct a small relevance set with exact codes, natural-language paraphrases and a query with no answer."
    ],
    "examples": [
      {
        "title": "Measure term saturation",
        "body": "Fix k1 at 1.2 and b at 0.75. Compare repeated mentions in an average-length document against one much longer document.",
        "lang": "Python",
        "code": "def factor(tf, length, avg=100, k=1.2, b=.75):\n    return tf*(k+1)/(tf+k*(1-b+b*length/avg))\nfor tf,n in [(1,100),(5,100),(5,500)]:\n    print(round(factor(tf,n),3))",
        "result": "The factors are about 1, 1.774 and 1.122. Five mentions do not yield five times the first contribution."
      },
      {
        "title": "Fuse competing retrieval lists",
        "body": "The runbook is second in both lists. The higher-scoring first results are each unique to their retriever.",
        "lang": "Python",
        "code": "from collections import Counter\nscores = Counter()\nfor ranking in [[\"error\",\"runbook\"], [\"faq\",\"runbook\"]]:\n    for rank,doc in enumerate(ranking,1):\n        scores[doc] += 1/(60+rank)\nprint(scores.most_common())",
        "result": "The runbook receives 2/62, more than either 1/61. If both retrievers share the same blind spot, agreement can still be wrong."
      }
    ],
    "project": {
      "title": "Benchmark a hybrid code search",
      "steps": [
        "Write ten synthetic issues and label a relevant source for each answerable one. Mark which queries rely on exact identifiers.",
        "Create separate lexical and semantic rankings. Compare each alone with RRF at three window sizes. Measure hit rate at three and reciprocal rank of the first relevant result.",
        "Remove one source from the allowed corpus before both searches. Trace every ID through fusion and add an explicit no-answer policy."
      ],
      "check": "Report both query slices, lookup latency and the final evidence set. The removed ID never appears in either candidate list."
    },
    "compare": "Start with lexical retrieval for rare identifiers. Hybrid retrieval is worth the extra index when it improves held-out recall across query types.",
    "cost": "Two indexes mean two update paths. Record a source version and monitor freshness lag. Parallel lookup trades more work for lower user latency.",
    "pitfall": "When a known code goes missing, inspect tokens and truncation first. Changing RRF cannot rescue a document neither retriever returned.",
    "quiz": [
      "Why fuse ranks instead of adding raw BM25 and cosine scores?",
      [
        "Ranks avoid assuming comparable score scales",
        "Ranks guarantee factual answers",
        "Ranks remove access checks"
      ],
      0,
      "Position-based fusion works without calibrating the two numeric scales."
    ],
    "refs": [
      [
        "Reciprocal rank fusion",
        "https://www.elastic.co/guide/en/elasticsearch/reference/current/rrf.html",
        "Elastic"
      ],
      [
        "Hybrid search ranking",
        "https://learn.microsoft.com/en-us/azure/search/hybrid-search-ranking",
        "Microsoft"
      ]
    ]
  },
  "litellm": {
    "title": "LiteLLM gateways and fallbacks",
    "subtitle": "Route a logical model name across deployments without hiding failures.",
    "intro": "A provider becomes unavailable during a deployment. A fallback can maintain service, yet it may also change output format, data location or cost. Treat routing as a policy with tests and a budget.",
    "flow": [
      "Logical alias",
      "Eligible targets",
      "Bounded attempt",
      "Contract check"
    ],
    "mechanics": [
      "LiteLLM can expose model aliases over provider-specific configurations. Multiple deployments in one model group can be load balanced. A fallback to a different group can change model behavior. Keep provider keys in the backend and expose only approved aliases to clients.",
      "Classify errors before retrying. A transient timeout may justify a bounded retry for a read-only task. Invalid input, policy denials and missing permissions need a different decision. Avoid multiplying SDK retries by gateway retries and application retries.",
      "Preserve one trace across attempts and count each charge. Check region, data handling, supported tools, context length and output schema for every eligible target. A stream interrupted after visible output requires explicit recovery. Silently appending a second generation can corrupt the response."
    ],
    "setup": [
      "Use a separate Python environment with `python -m pip install litellm` for the optional SDK adapter. The first example is a configuration sketch with placeholder deployment names.",
      "Do not send requests until both deployments are authorized for the same data class. Use the offline second example for failure simulation."
    ],
    "examples": [
      {
        "title": "Separate a primary group from a backup",
        "body": "The configuration refers to environment variables, with no credentials embedded. Substitute supported model identifiers and matching provider settings before using it.",
        "lang": "YAML",
        "code": "model_list:\n  - model_name: reviewer\n    litellm_params:\n      model: openai/PRIMARY_MODEL\n      api_key: os.environ/PRIMARY_KEY\n  - model_name: reviewer-backup\n    litellm_params:\n      model: openai/BACKUP_MODEL\n      api_key: os.environ/BACKUP_KEY\nrouter_settings:\n  num_retries: 0\n  fallbacks:\n    - reviewer: [reviewer-backup]",
        "result": "The aliases denote distinct groups. This illustrates routing only. Enforce eligibility and error classification before allowing fallback in a real gateway."
      },
      {
        "title": "Test the eligibility gate offline",
        "body": "A policy decision takes place before dispatch. The backup must support the required format and region, and the first attempt must have produced no user-visible content.",
        "lang": "Python",
        "code": "def route(status, region, schema, emitted, attempts):\n    if attempts >= 2 or status not in (429, 503) or emitted:\n        return \"stop\"\n    if region != \"approved\" or not schema:\n        return \"stop\"\n    return \"backup\"\nfor code in (503,403,400):\n    print(route(code,\"approved\",True,False,1))",
        "result": "Only a transient 503 is eligible in this set. This is an application-level policy sketch. An unconditional fallback configured below it could bypass the decision."
      }
    ],
    "project": {
      "title": "Exercise a gateway under partial failure",
      "steps": [
        "Implement two fake provider adapters with counters. Give one a smaller context limit and different capability flags.",
        "Inject a 503, invalid input, unauthorized request, exhausted deadline and a broken stream. Set a shared maximum of two actual attempts.",
        "Validate the final structured result from each adapter. Record attempts, costs, final status and the chosen model on synthetic requests."
      ],
      "check": "A denied request and a partially displayed stream never move to a new provider. A transient failure can recover only on a compatible backup."
    },
    "compare": "Use a gateway for shared provider policy and usage reporting. A direct SDK can be simpler for one endpoint with specialized features.",
    "cost": "Fallbacks can double billable work. Budget retries across layers and include tokens generated before a timeout.",
    "pitfall": "If more calls appear than the configured limit, inspect retries in the client, router and provider library separately.",
    "quiz": [
      "When should the application stop instead of silently switching models?",
      [
        "A compatible backup is healthy",
        "The first provider is temporarily busy before output",
        "The user has already seen part of the answer"
      ],
      2,
      "Combining two unrelated generations can create an incoherent or misleading result."
    ],
    "refs": [
      [
        "Model routing",
        "https://docs.litellm.ai/docs/routing",
        "LiteLLM"
      ],
      [
        "Fallbacks",
        "https://docs.litellm.ai/docs/proxy/reliability",
        "LiteLLM"
      ]
    ]
  },
  "bedrock": {
    "title": "Amazon Bedrock and managed model APIs",
    "subtitle": "Map one inference request to identity, region, response blocks and usage.",
    "intro": "A team already runs services on AWS and needs a managed model endpoint. Connect an existing application identity to Bedrock Converse, inspect response blocks and measure usage before adding a web interface.",
    "flow": [
      "Workload identity",
      "Regional runtime",
      "Converse",
      "Usage and result"
    ],
    "mechanics": [
      "The control plane and inference runtime serve different purposes. With Boto3, create a `bedrock-runtime` client for model invocation. Use the standard credential provider chain and a scoped workload identity. Never send provider credentials to a browser or commit them to the project.",
      "Converse represents turns as role and content blocks. Content can include more than text. Inspect the stop reason and block types before treating the response as a complete text answer. Feature support varies by model and region. Verify the exact model ID or inference profile permitted for your deployment.",
      "Region selection and inference profiles affect routing. Check permitted destinations, data handling and model access with the responsible team before sending data. Track request IDs, token counts and errors separately from message contents."
    ],
    "setup": [
      "Use the offline parser first. For the optional live example install `python -m pip install boto3` in a clean environment and use an authorized AWS sandbox with a spending limit.",
      "Set `AWS_REGION` and `BEDROCK_MODEL_ID` to an available Converse-compatible configuration. The second example can incur real charges."
    ],
    "examples": [
      {
        "title": "Reject a truncated response",
        "body": "Test a synthetic service response without credentials. Accept only the final text-only contract expected by this application.",
        "lang": "Python",
        "code": "def parse(r):\n    blocks = r[\"output\"][\"message\"][\"content\"]\n    if r.get(\"stopReason\")!=\"end_turn\" or not blocks or any(\"text\" not in b for b in blocks):\n        return None\n    return \"\".join(b[\"text\"] for b in blocks)\nsample = {\"output\":{\"message\":{\"content\":[{\"text\":\"OK\"}]}}}\nfor reason in (\"end_turn\",\"max_tokens\",\"tool_use\"):\n    print(parse(dict(sample,stopReason=reason)))",
        "result": "Only end_turn returns OK. A tool request needs a different handler. Partial output must not become a completed record."
      },
      {
        "title": "Issue a bounded inference",
        "body": "Use a synthetic prompt and a small output allowance. This example prints metadata only. Pass the response to the parser above if you need text.",
        "lang": "Python",
        "code": "import os, boto3\nruntime = boto3.client(\"bedrock-runtime\", region_name=os.environ[\"AWS_REGION\"])\nresponse = runtime.converse(\n    modelId=os.environ[\"BEDROCK_MODEL_ID\"],\n    messages=[{\"role\":\"user\",\"content\":[{\"text\":\"Name one sorting algorithm.\"}]}],\n    inferenceConfig={\"maxTokens\":48})\nprint(response[\"stopReason\"], response.get(\"usage\",{}))",
        "result": "For an authorized text model expect a stop reason and token usage. Do not hard-code a specific wording or usage count."
      }
    ],
    "project": {
      "title": "Build a provider contract test",
      "steps": [
        "Create fixtures for a completed message, tool request, incomplete generation and non-text block. Define the permitted statuses for each.",
        "Wrap the runtime behind an injected function and test it with fixtures. Add a region allowlist and maximum output budget before dispatch.",
        "Simulate missing permissions and throttling. Ensure only the transient case is eligible for a bounded retry. Report usage without recording the prompt."
      ],
      "check": "No network access is needed for the test suite. The adapter cannot turn a truncated generation or authorization error into a successful answer."
    },
    "compare": "Consider a managed runtime when identity and operations already use its cloud ecosystem. Compare feature coverage and residency requirements with a direct provider SDK.",
    "cost": "Invocation costs and quotas vary by model, region and mode. Cap output and measure actual usage. Access to an AWS account does not imply permission for a given model.",
    "pitfall": "For a denied request inspect the selected identity, region, model access and policy. Retry loops cannot repair missing permissions.",
    "quiz": [
      "A response stops because the generation limit is reached. How should the parser classify it?",
      [
        "Successful because the transport returned data",
        "Incomplete",
        "A credential failure"
      ],
      1,
      "A transport success can still contain incomplete generation. Inspect stop reasons and content blocks."
    ],
    "refs": [
      [
        "Converse request and response",
        "https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_Converse.html",
        "AWS"
      ],
      [
        "Converse API with Boto3",
        "https://boto3.amazonaws.com/v1/documentation/api/latest/reference/services/bedrock-runtime/client/converse.html",
        "AWS"
      ]
    ]
  }
})
