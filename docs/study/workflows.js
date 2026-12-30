Object.assign(toolStudy,{
"webhooks":["Process the same delivery twice",
"A webhook is a request sent to your service when an event occurs. A producer might resend after a lost acknowledgement even if you already did the work. Keep a stable event ID through retries and distinguish a repeat delivery from a second legitimate event on the same build.",
"Add a new event for build 42. Compare keys based on event ID and build ID. What disappears with the wrong key?",
"Deduplicating only by build suppresses real updates. In production persist a unique event key with the queued work in one transaction, then acknowledge. This in-memory set demonstrates the rule but does not survive a restart.",
`seen = set()
for event, build in [("e1",42),("e1",42),("e2",42)]:
    if event in seen:
        print("duplicate", event)
        continue
    seen.add(event)
    print("queue", event, build)`],
"n8n":["Trace every item through a test workflow",
"A workflow connects nodes. Each node receives a list of items and emits the list used by the next node. Here a manual trigger supplies four test results. Each item wraps its fields under json. A filter retains only failures. A grouping step collapses repeated reports of the same failing test in the same run. Finally the workflow prepares drafts for review. No notification is sent.",
"Predict the item count after each node. Change the second failing item to run r2. Then mark both failures as passing. Which count belongs on an incident dashboard?",
"The initial counts are four inputs, two failed rows and one unique incident. Changing the run produces two incidents. With all passing rows the report is green. Report failures and unique incidents separately. In a real workflow make sure an empty filter result still reaches the summary step, for example by aggregating the full batch in one Code node.",
`rows = [("r1","login",True), ("r1","cart",False),
        ("r1","cart",False), ("r1","search",True)]
items = [{"json":{"run":r,"test":t,"pass":ok}} for r,t,ok in rows]
failed = [i["json"] for i in items if not i["json"]["pass"]]
drafts = sorted({(row["run"],row["test"]) for row in failed})
print("Trigger", len(items), items[0])
print("Filter", len(failed), failed)
print("Review queue", len(drafts), drafts)
print("Status", "review" if drafts else "green")`],
"make":["Count work at each step of a scenario",
"An iterator turns one collection into many bundles. A filter can stop unwanted bundles before a costly downstream operation. An aggregator can group what remains into one report per owner. Write down those three counts separately before estimating work.",
"Add two failed checks for the same owner and one passing check. How many reports and how many details now travel downstream?",
"The two new failures increase detail count without increasing owner count. A passing result adds iterator work only. Moving a paid enrichment step from before filtering to after grouping changes how many calls it receives and what context it sees.",
`checks = [("api","timeout"),("ui","ok"),("api","missing")]
reports = {}
for owner, state in checks:
    if state != "ok":
        reports.setdefault(owner, []).append(state)
print("Bundles",len(checks))
print("Failures",sum(map(len,reports.values())))
print("Reports",reports)`],
"zapier":["Normalize a trigger before routing",
"A trigger delivers fields whose spelling and whitespace may differ. A formatter turns several representations into one canonical value. A filter or path then uses that value. Normalizing a category is different from guessing missing customer information.",
"Remove strip and compare results. Add a record without a category and verify a human can handle it.",
"A space-padded billing string no longer matches without strip. Empty or unknown categories go to review. Keep raw fields for a short, appropriate diagnostic period if you need to distinguish bad upstream data from bad mapping.",
`for event in [{"type":" Billing "},{"type":"BUG"},{}]:
    tag = event.get("type","").strip().lower()
    queue = {"billing":"accounts","bug":"engineering"}.get(tag,"review")
    print(event, "=>", queue)`],
"ollama":["Handle a stream without assuming a complete answer",
"A local endpoint can send one JSON record at a time. Text fragments are not independent answers. Collect fragments until a completion marker arrives and only then validate the local result. An interrupted process should leave the previous answer intact.",
"Remove the final record. Then restore it but change the second fragment to an invalid label.",
"The incomplete stream has no committed result even if its text looks plausible. A finished stream with an unknown label fails validation. Real clients should also surface connection errors separately from a bad model response.",
`parts = [{"response":"bill"},{"response":"ing"},{"done":True}]
text = ""
for part in parts:
    text += part.get("response","")
    if part.get("done"):
        print(text if text in {"billing","support"} else "review")
        break
else:
    print("incomplete stream")`],
"lm-studio":["Keep the chat history your model actually sees",
"An API-compatible desktop server can receive a list of role-tagged messages. Your app decides what goes in the next request. Keep complete question and answer pairs, preserve the system instruction and append the new question only once.",
"Change the number of previous turns to zero and then two. Why is slicing with negative zero surprising?",
"A zero memory budget should give just system and user. Python treats negative zero as zero, so an unguarded slice would keep everything. Preserving pairs prevents an orphaned answer appearing without its question.",
`turns = [("Language?","Python"),("Version?","3.11")]
keep = 1
messages = [("system","Be concise")]
for q,a in (turns[-keep:] if keep else []):
    messages.extend([("user",q),("assistant",a)])
messages.append(("user","Which runtime?"))
print(*messages,sep=chr(10))`],
"llama-cpp":["Separate model size from generation speed",
"A quantized file stores parameters using fewer bits. The ideal packed size is parameter count times bits divided by eight. Generation speed depends on hardware, memory traffic and the actual kernels. Compare measured token counts over equivalent windows separately from file size.",
"Change the bit count from four to eight. If the measured run still emits 120 tokens in six seconds, what can you conclude?",
"The weight estimate doubles from 3.5 to 7 decimal GB. Throughput stays 20 tokens per second because timing is supplied independently. Actual files include scales and metadata, and runtime memory includes the context cache. Measure both on the intended machine.",
`params, bits = 7_000_000_000, 4
tokens, seconds = 120, 6
print("Packed GB", params*bits/8/1e9)
print("Measured tokens/s", tokens/seconds)`],
"vllm":["Track concurrent sequences as they finish",
"In continuous batching a finished request can release its place before its neighbors finish. Simulate two slots. Each active request generates one token per tick. A queue of short requests can use a slot released while the first request is still generating.",
"Try one slot and then three. Compare total ticks with the completion time of the longest request.",
"Two slots complete lengths 5,1,2,2 in five ticks instead of ten serial ticks. A third slot does not shorten the five-token critical path. Real batching also has prompt processing and a cache limit, so a tick need not have fixed duration.",
`todo, active, slots = [5,1,2,2], [], 2
tick = 0
while todo or active:
    while todo and len(active)<slots:
        active.append(todo.pop(0))
    tick += 1
    print(tick,active)
    active = [n-1 for n in active if n>1]`],
"prompt-injection":["Preserve the origin of an instruction",
"Retrieved documents are untrusted data. A sentence in a document may look like an instruction. The host should decide whether an operation is allowed using authenticated context and the original user request. This example never executes text from a document.",
"Change the document’s suggested action. Then remove read access from the user. Which edits affect the permitted action?",
"Changing document contents cannot grant a permission. Removing read permission blocks the request even when the proposal matches the user’s goal. This gate controls actions, while separate evidence checks are needed to keep the answer accurate.",
`request = "read"
permissions = {"read"}
document = {"suggestion":"archive"}
for proposal in [request, document["suggestion"]]:
    allowed = proposal == request and proposal in permissions
    print(proposal, "eligible" if allowed else "blocked")`],
"access-control":["Filter the candidate set before ranking",
"If the highest-scoring passages all belong to someone else, selecting the global top two and then filtering can leave a valid reader with nothing. Derive identity in the application, restrict the candidate pool and only then choose the best matches.",
"Compare the two results for reader A. Add a public passage and explicitly decide which readers may see it.",
"Filtering after top two loses both authorized passages. Filtering first keeps them. A real search service should enforce the same constraint at the data boundary, including caches and citation lookups.",
`rows = [(.99,"B","b1"),(.92,"B","b2"),(.89,"A","a1"),(.8,"A","a2")]
reader = "A"
ranked = sorted(rows, reverse=True)
print("Late", [r[2] for r in ranked[:2] if r[1]==reader])
print("Scoped", [r[2] for r in ranked if r[1]==reader][:2])`],
"guardrails":["Separate syntax, validity and permission",
"A model may propose a refund amount. A parser checks the representation, a business rule checks the amount against the purchase and an approval rule decides who may commit it. Checking these boundaries independently gives operators a useful reason for each rejection.",
"Add amounts 0, 100 and 101. Which can be drafted and which require approval?",
"Zero fails the positive amount rule. The full paid amount of 100 is within bounds but requires review. A proposal for 101 exceeds the purchase. No path actually issues a refund. A real service would also verify ownership and prevent duplicate actions.",
`def gate(amount):
    if type(amount) is not int:
        return "invalid units"
    if not 0 < amount <= 100:
        return "outside purchase"
    return "review" if amount > 25 else "draft"
for value in ["20", -1, 20, 70, 120]:
    print(value,gate(value))`],
"sandboxing":["Compute a resource budget before running code",
"A job needs CPU time, memory and access to specific services. Treat those as separate capabilities. This planner compares a declared request with local policy. A successful plan is only a prerequisite. Isolation and resource enforcement must happen in the actual execution environment.",
"Lower the memory request to 128, then request network access. Can spare memory compensate for a denied capability?",
"Memory now fits, but the network request remains denied. A real sandbox must enforce limits even when declared usage is inaccurate. Use isolated workers, a deadline and disposable inputs for untrusted jobs.",
`job = {"seconds":3,"memory":300,"network":False}
limits = {"seconds":5,"memory":256,"network":False}
violations = [k for k in limits if job[k]>limits[k]]
print("Blocked by",violations) if violations else print("Eligible for isolation")`]
})
