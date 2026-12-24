Object.assign(window.guides, {
  "openai": {
    title:"OpenAI Responses API", subtitle:"Extract and validate structured application data",
    intro:"A support system needs a ticket category it can pass to a queue, while an engineer wants to watch the explanation arrive. The Responses API can support both interfaces. Give each consumer a separate contract.",
    flow:["Backend","Model request","Output items","Validation"],
    mechanics:[
      "Send instructions and input to a model selected by your application. A response can contain several output items, including messages and requests for tools. The Python SDK combines textual output into `output_text`. Inspect the underlying items when your application needs to distinguish a refusal, a tool request or another non-text result.",
      "With Structured Outputs, a supported model generates content constrained by a schema. The SDK can derive that schema from a Pydantic class and parse a successful answer. This enforces shape. You still own semantic checks such as whether an extracted ticket identifier occurs in the source. A streamed answer arrives as typed events. Only commit the assembled answer after successful completion."
    ],
    setup:[
      "In a fresh Python environment run `python -m pip install -U openai pydantic`. Use an API project with a small budget. Set `OPENAI_API_KEY` in the server process and `OPENAI_MODEL` to an available model ID supporting Structured Outputs and streaming. Keep credentials outside the web bundle.",
      "Run `python -c \"from openai import OpenAI; print(OpenAI().models.list().data[0].id)\"` to check access. A visible ID verifies authentication. Use the first example to confirm the selected model supports the requested format."
    ],
    examples:[
      {title:"Route a queue entry",body:"Run this script with one synthetic ticket. The literal type limits the queue options. Reject any response that invents a ticket number, even when its type is correct.",lang:"Python",code:`import os
from typing import Literal
from pydantic import BaseModel
from openai import OpenAI

class Ticket(BaseModel):
    number: int
    queue: Literal["build", "docs", "unknown"]

r = OpenAI().responses.parse(
    model=os.environ["OPENAI_MODEL"],
    input="Route ticket 42. Build failed at compile time.",
    text_format=Ticket,
    store=False,
)
ticket = r.output_parsed
if r.status != "completed" or not ticket or ticket.number != 42:
    raise ValueError("Manual review required")
print(ticket.queue)`,result:"Expect `build`. Treat `unknown` as a request for human review. A schema error, refusal or identifier mismatch must leave the queue unchanged."},
      {title:"Stream a draft to a console",body:"For a release preview, collect only output text deltas. Keep partial text in memory and set a completion flag separately. The terminal may show unfinished content before the call ends.",lang:"Python",code:`import os
from openai import OpenAI

stream = OpenAI().responses.create(
    model=os.environ["OPENAI_MODEL"],
    input="Describe a change from 6 to 3 retries in one sentence.",
    stream=True, store=False,
)
parts = []
complete = False
for event in stream:
    if event.type == "response.output_text.delta":
        parts.append(event.delta)
        print(event.delta, end="", flush=True)
    elif event.type == "response.completed":
        complete = True
if not complete or not "".join(parts).strip():
    raise RuntimeError("Discard incomplete draft")`,result:"The completed draft should mention both 6 and 3 in the right order. Replaying a trace without its completion event should fail the final guard."}
    ],
    project:{title:"Build a ticket triage adapter",steps:["Prepare ten labeled tickets, including two ambiguous ones. Record the expected queue and identifier for each.","Run extraction and send validated results to a local JSON file. Keep a separate review file for refusals and unknowns.","Replay saved responses with a changed identifier and an incomplete status. Test the validation layer without another API call."],check:"Report queue accuracy and review rate separately. The two altered responses must reach review and create zero automated assignments."},
    compare:"Use the Anthropic Messages API when the surrounding product already uses Claude content blocks. Compare identical fixtures, including refusals and truncation, before changing adapters.",
    cost:"Input, cached input and output can have different rates. Tool use can add charges. Record usage per accepted ticket, include retries and cap output within the selected model’s limits.",
    pitfall:"A successful HTTP call may carry an incomplete response. Check status, parsed content and business invariants before making a change. Store sanitized diagnostic fields instead of raw ticket bodies.",
    quiz:["The model returns valid JSON with a nonexistent ticket ID. What should prevent a bad update?",["A longer prompt","An application check against the source ID","A larger output allowance"],1,"The schema can accept any integer. Only the application can compare it with the actual record."],
    refs:[["Developer quickstart","https://developers.openai.com/api/docs/quickstart","OpenAI"],["Structured Outputs","https://developers.openai.com/api/docs/guides/structured-outputs","OpenAI"],["Streaming responses","https://developers.openai.com/api/docs/guides/streaming-responses","OpenAI"],["API pricing","https://developers.openai.com/api/docs/pricing","OpenAI"]]
  },
  "anthropic": {
    title:"Anthropic Messages API",subtitle:"Manage a multi-turn code review",
    intro:"An engineer asks Claude to diagnose a failed test and then to explain the smallest fix. A backend needs to preserve the first result, limit conversation growth and know when a turn has finished.",
    flow:["Turn history","Token check","Claude","Content blocks"],
    mechanics:[
      "A request supplies a model, an output budget in `max_tokens` and an ordered array of user and assistant messages. Pass system instructions in the separate `system` parameter. In the default stateless pattern the caller sends the relevant history with each request. The model sees only the context supplied for that call.",
      "A reply contains typed content blocks and a stop reason. Render text blocks to the user but preserve the original blocks when replaying a valid assistant turn. In a tool-enabled conversation a tool request needs application validation and a matching result. For a text-only review, explicitly require `end_turn` before treating an answer as complete."
    ],
    setup:[
      "Install the official SDK with `python -m pip install -U anthropic`. Set `ANTHROPIC_API_KEY` in the backend environment and put an available Claude model ID in `CLAUDE_MODEL`. Use an account authorized for API access and synthetic diffs for the exercise.",
      "Run the token-count example first. Check that the returned count is positive. If access fails, distinguish an invalid credential from a model unavailable to the selected workspace before using the generation endpoint."
    ],
    examples:[
      {title:"Check a diff against a local budget",body:"Count the exact message structure and instructions you intend to send. Apply a small engineering budget so oversized diffs can be summarized by file before generation.",lang:"Python",code:`import os
from anthropic import Anthropic

client = Anthropic()
diff = "- retry = 5\\n+ retry = 2"
count = client.messages.count_tokens(
    model=os.environ["CLAUDE_MODEL"],
    system="Review changes to a retry policy.",
    messages=[{"role": "user", "content": diff}],
).input_tokens
print(count, "send" if count <= 500 else "split")`,result:"A short diff should fit. Repeat the diff 200 times and confirm the decision changes to `split`. Counts are estimates and depend on the model."},
      {title:"Keep a follow-up grounded",body:"Send a failing assertion and then refer to the first turn without restating it. Append the original content blocks before the follow-up so the model can resolve the reference.",lang:"Python",code:`import os
from anthropic import Anthropic

client = Anthropic()
history = []
for question in [
    "A test expects 4 but len('cat') gives 3. Explain.",
    "Keep that input fixed. What should the assertion expect?",
]:
    history.append({"role": "user", "content": question})
    reply = client.messages.create(
        model=os.environ["CLAUDE_MODEL"],
        max_tokens=512,
        messages=history,
    )
    if reply.stop_reason != "end_turn":
        raise RuntimeError(reply.stop_reason)
    history.append({"role": "assistant", "content": reply.content})
    print("".join(b.text for b in reply.content if b.type == "text"))`,result:"The second response should expect 3 and preserve the string. The in-memory history now has four messages."}
    ],
    project:{title:"Build a bounded review conversation",steps:["Create three synthetic diffs and a different conversation ID for each reviewer.","Preflight each request, reserve space for the answer and trim only complete old exchanges when needed. Keep the active diff visible.","Simulate an interrupted reply and an oversized change. Show a recovery action and track the reason without saving raw source."],check:"Two reviewers asking the same follow-up must receive context from their own diff. Truncated content cannot be labeled complete."},
    compare:"OpenAI Responses exposes response items and optional server-side continuation. The explicit Claude history pattern is useful when your application needs to inspect every turn it resends.",
    cost:"Account for every repeated input block and generated token. Review prompt caching for long shared prefixes. Compare estimated counts with returned usage before deciding a budget.",
    pitfall:"Reconstructing assistant turns from displayed text can discard important blocks. Keep the canonical response for replay within the authorized session and use a separate, redacted display projection.",
    quiz:["A follow-up loses the original diff. Which check comes first?",["Inspect the exact history sent on turn two","Double the output limit","Change the system role to user"],0,"In the stateless pattern a missing earlier message is missing context, regardless of output length."],
    refs:[["Using the Messages API","https://platform.claude.com/docs/en/build-with-claude/working-with-messages","Anthropic"],["Count tokens before inference","https://platform.claude.com/docs/en/build-with-claude/token-counting","Anthropic"],["Create a message","https://platform.claude.com/docs/en/api/messages/create","Anthropic"],["Claude API pricing","https://platform.claude.com/docs/en/about-claude/pricing","Anthropic"]]
  },
  "gemini": {
    title:"Gemini API",subtitle:"Turn release notes into test cases",
    intro:"A release manager receives short descriptions of changed limits. QA needs both a readable explanation and machine-checkable boundary values. Use the Google Gen AI SDK to separate those tasks.",
    flow:["Change note","Interaction","JSON schema","Test oracle"],
    mechanics:[
      "A Gemini interaction takes a selected model and input. The model interprets the supplied context and emits outputs that the SDK can expose as text. A text request works well for proposing candidate cases. For extraction, define the fields and types that downstream code expects.",
      "A JSON response format narrows the model’s legal output. Use a small schema supported by the chosen model, parse the returned JSON and verify its meaning against the source. Derive mechanical expectations such as adjacent integers in normal code. This makes it possible to test the boundary logic without paying for a model call."
    ],
    setup:[
      "Install `python -m pip install -U google-genai pydantic` in an isolated environment. Configure a Gemini API key as `GEMINI_API_KEY` in the server environment and set `GEMINI_MODEL` to a model listed for your project with Interactions and structured output support.",
      "Run `python -c \"from google import genai; print(hasattr(genai.Client(), 'interactions'))\"`. Expect `True`. These examples use the Interactions API. Follow the current SDK quickstart if an older example uses a different response object."
    ],
    examples:[
      {title:"Propose a boundary test",body:"Give the model one explicit acceptance rule and ask for a pair of test cases. Constrain the unit so a numerical answer cannot quietly change a character limit into a byte limit.",lang:"Python",code:`import os
from google import genai

client = genai.Client()
answer = client.interactions.create(
    model=os.environ["GEMINI_MODEL"],
    input=("A username allows at most 20 ASCII characters. "
           "Give the last valid and first invalid lengths "
           "and state the expected result for each."),
)
if not answer.output_text:
    raise ValueError("Review the returned outputs")
print(answer.output_text)`,result:"The candidate cases must accept 20 and reject 21. Treat extra assumptions about whitespace or a minimum length as unsupported requirements."},
      {title:"Generate executable test rows",body:"Extract a maximum upload count as an integer. Validate the extracted value against a known fixture and construct the exact tests locally. The same deterministic step can run in CI with recorded data.",lang:"Python",code:`import os
from google import genai
from pydantic import BaseModel

class Policy(BaseModel):
    maximum: int

reply = genai.Client().interactions.create(
    model=os.environ["GEMINI_MODEL"],
    input="Upload policy allows up to 8 files per request.",
    response_format={
        "type": "text", "mime_type": "application/json",
        "schema": Policy.model_json_schema(),
    },
)
limit = Policy.model_validate_json(reply.output_text).maximum
if limit != 8:
    raise ValueError("Verify policy")
print([(n, n <= limit) for n in (limit-1, limit, limit+1)])`,result:"For this fixture the rows are `[(7, True), (8, True), (9, False)]`. An incorrect extraction stops generation."}
    ],
    project:{title:"Build a release-note test planner",steps:["Write six small changes with independently verified boundaries, including one ambiguous requirement.","Extract each rule into a typed record. Add a field for missing information and send ambiguous or failed outputs to review.","Generate three boundary rows for each approved rule. Compare them with hand-written fixtures and save only reviewed cases."],check:"The five clear changes should yield 15 checked cases. A note saying only “larger uploads” should create a question for the author."},
    compare:"A regular expression is cheaper for fixed-format version manifests. Gemini is useful when teams express the same rule in varied language. Compare the two on ambiguous and contradictory notes.",
    cost:"Available tiers, input charges, output charges and quotas vary by model and account. Track the number of generated cases that survive review and budget per accepted case.",
    pitfall:"A schema can force a guess when information is absent. Allow an explicit unknown outcome, reject empty replies and test for contradictory units before writing a test file.",
    quiz:["Which part should remain deterministic once a maximum is confirmed?",["Interpreting an ambiguous sentence","Inferring a missing unit","Computing the maximum plus one"],2,"The neighboring integer follows directly from the confirmed rule and can be unit-tested locally."],
    refs:[["Gemini API quickstart","https://ai.google.dev/gemini-api/docs/quickstart","Google"],["Text generation","https://ai.google.dev/gemini-api/docs/text-generation","Google"],["Structured outputs","https://ai.google.dev/gemini-api/docs/structured-output","Google"],["Gemini pricing","https://ai.google.dev/gemini-api/docs/pricing","Google"]]
  },
  "openrouter": {
    title:"OpenRouter",subtitle:"Route model requests under explicit constraints",
    intro:"Two teams want to compare model quality with a single HTTP client. A shared gateway can normalize request envelopes while preserving a choice of model, acceptable endpoints and required capabilities.",
    flow:["Client","Routing rules","Eligible endpoint","Model reply"],
    mechanics:[
      "A **model** identifies the system you ask to run. A **provider** hosts an endpoint capable of serving that model. A model can have several providers with distinct prices, latency and supported parameters. OpenRouter evaluates routing preferences and availability before forwarding a request.",
      "Requiring parameter support filters endpoints that would otherwise ignore an option. Restricting the provider list further reduces candidates. If none qualify, your product needs a defined fallback such as a queued request for review. Consider every provider eligible for a request when checking data policy."
    ],
    setup:[
      "Install `python -m pip install requests`. Create a limited-budget OpenRouter key for testing and supply it as `OPENROUTER_API_KEY` in the backend. Set `OPENROUTER_MODEL` to an exact catalog ID appropriate for chat.",
      "Run the catalog example before inference. Compare context length and token pricing with your intended workload. A catalog match shows the ID exists. It cannot guarantee that a particular provider will be available at request time."
    ],
    examples:[
      {title:"Inspect a model before spending credits",body:"Fetch the model list and look up the exact ID. Print the advertised context and prompt rate, retaining the original units. This is useful for catching a configuration typo before a batch run.",lang:"Python",code:`import os, requests
model = os.environ["OPENROUTER_MODEL"]
r = requests.get("https://openrouter.ai/api/v1/models", timeout=20)
r.raise_for_status()
found = [m for m in r.json()["data"] if m["id"] == model]
if len(found) != 1:
    raise ValueError("Choose a catalog ID")
m = found[0]
print(m["id"], m["context_length"], m["pricing"]["prompt"])`,result:"A valid choice prints a single model and its advertised metadata. An invented ID fails locally before generation."},
      {title:"Require support for JSON output",body:"Send a tiny classification task. Ask the router to exclude endpoints that cannot honor the response format. Independently check the returned value before displaying it.",lang:"Python",code:`import os, json, requests
key = os.environ["OPENROUTER_API_KEY"]
body = {
    "model": os.environ["OPENROUTER_MODEL"],
    "messages": [{"role": "user", "content":
        'Classify HTTP 503. Return JSON {"retry": true or false}.'}],
    "response_format": {"type": "json_object"},
    "provider": {"require_parameters": True},
}
r = requests.post("https://openrouter.ai/api/v1/chat/completions",
    json=body, timeout=30, headers={"Authorization": "Bearer "+key})
r.raise_for_status()
data = r.json()
answer = json.loads(data["choices"][0]["message"]["content"])
if answer.get("retry") is not True:
    raise ValueError("Unexpected classification")
print(data["model"], answer)`,result:"Expect a boolean true for this fixture or an explicit routing failure when no endpoint qualifies. A retry decision still requires a separate idempotency check."}
    ],
    project:{title:"Build a routing comparison report",steps:["Pick two eligible model IDs and four public synthetic cases. Write a deterministic acceptance check for each case.","Run each pair once with the same parameters. Record effective model, latency, returned usage and any provider error.","Compare cost per accepted response. Replay a saved no-route error and confirm it falls back to a local review queue."],check:"The report covers all eight attempts, including failures. An unavailable endpoint must never silently remove the required output format."},
    compare:"Direct provider SDKs expose provider-specific features sooner in some cases. Choose a gateway for consistent comparisons when you can accept the extra routing layer and its data handling.",
    cost:"Credits pay for inference. Endpoint rates, credit purchase fees and free-model limits vary. Include gateway costs and duplicate requests when comparing the final cost per outcome.",
    pitfall:"A provider preference alone may still allow fallback. If policy permits only specific providers, configure an explicit allowlist and test the empty candidate case with synthetic data.",
    quiz:["A required parameter disappears on an alternate endpoint. Which setting addresses that mismatch?",["More output tokens","Require parameter support during routing","A shorter prompt"],1,"Filtering by supported parameters removes incompatible endpoints before the request is sent."],
    refs:[["API quickstart","https://openrouter.ai/docs/quickstart","OpenRouter"],["Provider routing and parameter support","https://openrouter.ai/docs/guides/routing/provider-selection","OpenRouter"],["Credits, fees and limits","https://openrouter.ai/docs/faq","OpenRouter"]]
  }
})
