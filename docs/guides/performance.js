Object.assign(window.guides, {
  "inference": {
    "title": "Inference optimization",
    "subtitle": "Separate waiting, prompt processing and generation before changing a model server.",
    "intro": "A chat endpoint takes four seconds to reply. A user waiting four seconds for the first word experiences something very different from someone reading a stream for four seconds. Instrument both paths before tuning.",
    "flow": [
      "Queue",
      "Prefill",
      "Decode",
      "Stream"
    ],
    "mechanics": [
      "At prefill, the model processes the input and stores attention keys and values for each layer. During autoregressive decoding it reuses that cache and appends one new position at a time. Weight reads and growing cache traffic can limit token generation even while arithmetic units have spare capacity.",
      "Continuous batching admits new work as sequences finish. Sharing a weight read across many requests can improve aggregate throughput. Each active sequence also reserves memory and competes for scheduling time. Increase concurrency until tail latency exceeds your target or cache pressure triggers preemption.",
      "Caching a repeated prompt prefix saves prefill work for matching token blocks. It cannot generate a new response for free. A timestamp in the first line, a different tokenizer or a changed chat template can invalidate a hit. Isolate requests by trust boundary and benchmark cold and warm states separately."
    ],
    "setup": [
      "Use Python 3.10 or newer. The two synthetic traces below run without a GPU. For a real run record monotonic times at the client, including the network hop.",
      "Fix the model, tokenizer, prompt set, sampling settings and output length cap. Warm the service and record the hardware and serving version. Keep warm-up requests out of the timed sample."
    ],
    "examples": [
      {
        "title": "Diagnose a slow stream",
        "body": "Use the first content event, skipping empty metadata frames. In this trace each event carries one token. A real chunk can contain many tokens, so use token counts from the server.",
        "lang": "Python",
        "code": "sent = 0.0\narrivals = [1.20, 1.25, 1.30, 1.35, 1.40]\nttft = arrivals[0] - sent\ndecode_s = arrivals[-1] - arrivals[0]\nprint(round(ttft, 2), round((len(arrivals)-1) / decode_s, 1))",
        "result": "1.2 seconds to first token and 20 tokens/s after that. The four gaps take only 0.2 seconds. Investigate queue time and prefill first. For one token the decode rate is undefined."
      },
      {
        "title": "Choose a batch limit",
        "body": "Each run lasts ten seconds. Use nearest-rank p95 over 100 requests. Reject a run above 900 ms even if it generates more tokens.",
        "lang": "Python",
        "code": "from math import ceil\nruns = [(4, 800, [400]*94 + [760]*6),\n        (8, 1150, [450]*94 + [1100]*6)]\nfor batch, tokens, first_ms in runs:\n    p95 = sorted(first_ms)[ceil(.95*len(first_ms))-1]\n    print(batch, tokens/10, p95, p95 <= 900)",
        "result": "Batch four passes at 80 tokens/s and 760 ms. Batch eight reaches 115 tokens/s but breaches the latency budget. Use many more requests for a stable tail estimate."
      }
    ],
    "project": {
      "title": "Write a latency regression report",
      "steps": [
        "Capture at least 100 timed requests per setting or expand the synthetic traces with long and short inputs. Record failures and timeouts separately.",
        "Compare concurrency levels 1, 4 and 8. Repeat with a shared policy prefix and a new prefix per request. Separate waiting time from decoding when server metrics allow it.",
        "Plot p50, p95 and total output tokens per wall-clock second. Pick a setting under the latency limit and rerun with twice the input length."
      ],
      "check": "Your report identifies a passing configuration or explains why none passes, includes failed requests and distinguishes cold from warm measurements."
    },
    "compare": "Try shorter outputs when decode dominates. If the first token is late, test queue limits, shorter inputs or prefix caching. Streaming improves perceived responsiveness even if total time stays constant.",
    "cost": "KV cache capacity scales with active tokens, layers, key/value heads, head width and bytes per element. Include space for weights, activations, block rounding and runtime overhead before choosing concurrency.",
    "pitfall": "An average of individual token rates is not server throughput. Count all output tokens over the same wall-clock interval, including idle time, and compare runs with the same mix of prompts.",
    "quiz": [
      "A long common prefix is cached. Which work can be skipped on a hit?",
      [
        "Sampling all new tokens",
        "Prefill of matching cached blocks",
        "Queueing every request"
      ],
      1,
      "The stored keys and values can be reused for matching prefix blocks. New suffixes and generated tokens still require work."
    ],
    "refs": [
      [
        "Automatic prefix caching",
        "https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/",
        "vLLM"
      ],
      [
        "Optimizing a vLLM server",
        "https://docs.vllm.ai/en/latest/configuration/optimization/",
        "vLLM"
      ],
      [
        "Latency optimization",
        "https://platform.openai.com/docs/guides/latency-optimization",
        "OpenAI"
      ]
    ]
  },
  "cost": {
    "title": "AI cost management",
    "subtitle": "Budget a feature by successful outcome and reconcile it against usage.",
    "intro": "A model charges per token, a search service charges per query and users pay for resolved tickets. Measure the cost of one accepted resolution across the whole path. A cheap call that triggers four retries can be the expensive choice.",
    "flow": [
      "Usage events",
      "Rate table",
      "Task ledger",
      "Budget gate"
    ],
    "mechanics": [
      "Record a stable task ID and one event per provider request. Store the model version, billable input and output, cached tokens, tool calls, latency and outcome. Keep private prompt bodies out of this ledger. Distinguish a transport retry from an entirely new task.",
      "Normalize each rate to its billing unit. Where cached input is included in input totals, subtract the cached subset before pricing ordinary text. Some services charge for cache writes, storage or separate modalities. Match these categories to the contract for the exact endpoint and tier.",
      "Add variable inference, retrieval and tool fees plus an allocated portion of infrastructure. Divide by accepted outcomes for a quality-adjusted metric. Pair it with a minimum pass rate and latency target so refusing every hard question cannot look like savings."
    ],
    "setup": [
      "Use Python 3.10+. These are invented rates in US dollars per million tokens for an offline exercise. Replace them with a dated snapshot when you cost a real feature.",
      "Decide what counts as a success before testing. Use a fixed set of tasks with an independent reviewer and keep failed attempts in the ledger."
    ],
    "examples": [
      {
        "title": "Price one cached request",
        "body": "The provider reports 10,000 input tokens including 8,000 cache hits. Output includes every billable generated token. Keep fractional cents until the reporting boundary.",
        "lang": "Python",
        "code": "from decimal import Decimal as D\ndef dollars(total, cached, generated):\n    if not (0 <= cached <= total and generated >= 0):\n        raise ValueError(\"invalid usage\")\n    return ((total-cached)*D(\"2\") + cached*D(\"0.5\")\n            + generated*D(\"8\")) / 1_000_000\nprint(dollars(10000, 8000, 500))",
        "result": "The uncached input, cached input and output each cost $0.004, for $0.012 total. With no cache hits this request would cost $0.024."
      },
      {
        "title": "Account for retries and abandoned tasks",
        "body": "Each tuple is a task, its attempt costs in cents and a final reviewer verdict. Include a fixed six-cent retrieval bill for this batch.",
        "lang": "Python",
        "code": "rows = [(\"A\", [2], True), (\"B\", [3, 4], True),\n        (\"C\", [2, 2, 2], False)]\npaid = 6 + sum(sum(costs) for _, costs, _ in rows)\naccepted = sum(ok for _, _, ok in rows)\nprint(paid, paid / accepted if accepted else None)",
        "result": "21 cents total, 10.5 cents per success and a two-thirds acceptance rate. Ignoring the failure would make the product look cheaper."
      }
    ],
    "project": {
      "title": "Build a spend gate for a support bot",
      "steps": [
        "Create a 100-task fixture with short and long requests, cache hits, tool fees and failures. Track one row per attempt.",
        "Reserve the maximum estimated cost before dispatch. Sum outstanding reservations and actual charges under a single lock, then reconcile using reported usage.",
        "Simulate two simultaneous requests against a nearly exhausted budget. Compare retry caps of zero and two at the same quality threshold."
      ],
      "check": "Your test rejects the second reservation when both would exceed the limit. Replaying a usage event leaves the ledger unchanged, and zero successes displays an unavailable unit cost."
    },
    "compare": "Use a smaller model for predictable work when a held-out test supports the quality trade. Batch delay-tolerant requests only when the provider, pricing tier and deadline allow it.",
    "cost": "For self-hosting include idle capacity, storage, networking and operations. A rate quoted for a fully utilized GPU can underestimate real costs at low demand.",
    "pitfall": "A dashboard can lag behind execution. Bound context, generations, tool calls and retries per task. If usage is missing after a timeout, keep the reservation until reconciliation.",
    "quiz": [
      "A request reports 1,000 input tokens including 600 cached tokens. How many receive the ordinary input rate?",
      [
        "1,600",
        "1,000",
        "400"
      ],
      2,
      "The cache hits are a subset. Price 400 ordinary tokens and 600 cached tokens once each."
    ],
    "refs": [
      [
        "API pricing and billing units",
        "https://developers.openai.com/api/docs/pricing",
        "OpenAI"
      ],
      [
        "Prompt caching and usage",
        "https://platform.openai.com/docs/guides/prompt-caching",
        "OpenAI"
      ],
      [
        "Automatic prefix caching",
        "https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/",
        "vLLM"
      ]
    ]
  }
})
