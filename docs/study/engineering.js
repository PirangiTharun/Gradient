Object.assign(toolStudy,{
"context":["Pack evidence into a finite window",
"Reserve response space before adding documents. The remaining budget must cover instructions, the question and any evidence. This greedy packer keeps a whole record if it fits. A long log can displace both the failing test and the contract that defines the intended behavior.",
"Reverse the records and compare the kept evidence. Can a smaller prompt support a better answer?",
"With 600 usable tokens the log alone fits first. In reverse order the contract and test together take 400 and leave no space for the log. Choose records by relevance and the information they provide together. Real limits must include message formatting.",
`records = [("log",550),("test",220),("contract",180)]
remaining = 800-200
for name,size in records:
    if size<=remaining:
        remaining -= size
        print("included",name,"remaining",remaining)`],
"skills":["Distinguish project rules from a reusable procedure",
"A repository instruction defines a convention for work in scope. A skill describes a procedure to activate for a matching task. Keep unconditional rules separate from conditional steps so a minor edit does not automatically launch a full release procedure.",
"Try docs, review and release tasks. Remove release evidence and decide where the procedure should stop.",
"The local convention remains for every task. The release-specific check runs only for release and stops if required evidence is absent. A matching skill does not provide external authorization to publish anything.",
`rules = ["Respect the repository style"]
skills = {"review":["inspect diff","report findings"],
          "release":["verify test evidence","prepare notes"]}
for task in ["docs","review","release"]:
    print(task,rules+skills.get(task,[]))`],
"gemini-cli":["Treat model output as one input to a script",
"A terminal command has a process result and an output stream. A successful exit means the command ran. It does not mean the model returned a machine-readable answer or that its decision is valid. Here the text fixtures represent the extracted answer after parsing any CLI wrapper.",
"Try malformed JSON and a valid but unsupported label. Which cases should proceed automatically?",
"The failed process and malformed response stop at different boundaries. Unknown labels also go to review. Never execute free-form generated terminal text. Pass validated data to a fixed operation that the application controls.",
`import json
for status,text in [(1,""),(0,"unclear"),(0,'{"verdict":"pass"}')]:
    if status:
        print("command failed")
        continue
    try:
        result = json.loads(text)
        print("pass" if result=={"verdict":"pass"} else "review")
    except ValueError:
        print("invalid response")`],
"playwright":["Turn an intermittent test into an observable condition",
"A browser may show a button before it becomes enabled. A fixed delay checks one arbitrary instant. A condition-based assertion waits until the intended state appears or a deadline expires. Use this sequence of snapshots to reason about both success and timeout.",
"Move the ready state to 1200 ms. Compare deadlines of 1000 and 1500 ms. Should a permanently disabled button ever pass?",
"A condition that becomes true after the deadline must fail. A longer deadline can tolerate a slow render while still catching a disabled control. In a browser locate the button by role and accessible name, then assert the actual outcome of the click.",
`states = [(0,"missing"),(150,"disabled"),(700,"enabled")]
deadline = 1000
print("at 200", [s for t,s in states if t<=200][-1])
print("wait",next((t for t,s in states if t<=deadline and s=="enabled"),"timeout"))`],
"presidio":["Audit redaction with character offsets",
"A detector proposes sensitive spans as start and end positions. A redactor changes the string. Replacing an early span changes later indices when the replacement length differs, so apply nonoverlapping spans from the end. These synthetic spans are provided, not a claim that a detector found them.",
"Replace in ascending order and inspect the result. Add an unmarked third name. What does a correct span replacement still fail to protect?",
"Ascending edits corrupt the second position. Correct ordering preserves the unmarked text, including a missed name. Evaluate detection recall separately from replacement logic and resolve overlapping spans before editing.",
`text = "Ada met Bob"
spans = [(0,3),(8,11)]
for start,end in sorted(spans,reverse=True):
    text = text[:start]+"[PERSON]"+text[end:]
print(text)`],
"function-calling":["Correlate a validated proposal with a result",
"Structured output describes data the model returns. Function calling asks the application to perform a named operation. Both may use a schema, but a tool call also needs permission, execution and a result tied to its call ID. This fixture includes one authorized read and one out-of-scope read.",
"Change only the second request’s ID and then its record number. Why is it dangerous to authorize by call ID?",
"A call ID connects messages. A record number identifies the resource. Permission comes from the caller’s authenticated scope. Duplicate call IDs should be detected independently before processing concurrent results.",
`calls = [("c1","read",42),("c2","read",99)]
allowed = {42:"ready"}
for call_id,name,key in calls:
    ok = name=="read" and type(key) is int and key in allowed
    print({"call_id":call_id,"result":allowed[key] if ok else "unavailable"})`],
"hybrid":["Fuse two result lists without mixing units",
"A lexical retriever can rank an exact error code highly while a dense retriever favors a paraphrase. Reciprocal rank fusion replaces incomparable raw scores with contributions of 1/(constant + position). Rank one is the first item. A missing item contributes zero.",
"Change the second ranking so A disappears. Then truncate both lists to their top item. Why can the top result become a tie?",
"A repeated candidate collects contributions from both lists. At depth one distinct winners each receive 1/61. Pick a documented tie-break or retrieve deeper. Weighting one list more heavily is a policy to validate on real queries.",
`scores = {}
for ranking in [["A","B","C"],["B","A","D"]]:
    for rank,key in enumerate(ranking,1):
        scores[key] = scores.get(key,0)+1/(60+rank)
print(sorted(scores.items(),key=lambda x:-x[1]))`],
"litellm":["Distinguish a retry from a policy change",
"A gateway can route one logical model name to several deployments. A transient overload can justify another attempt. A malformed request cannot be fixed by sending exactly the same payload to another server. Every fallback still needs to satisfy the original data policy.",
"Change the first status to 400. Then restore 429 and remove the allowed backup. What should the client report?",
"A bad request stops immediately. If the only available backup violates policy, return unavailable. A gateway can centralize retry decisions, but transparent fallback can change quality, latency and traceability. Record which deployment actually served the response.",
`routes = [("a","EU",429),("b","US",200),("c","EU",200)]
for name,region,status in routes:
    if region!="EU":
        continue
    print("attempt",name,status)
    if status not in [429,503]:
        break
else:
    print("unavailable")`],
"bedrock":["Check deployment eligibility before inference",
"A managed-model call needs a model identifier, a location and an authorized caller. These are separate from the text sent for inference. Here fictional deployment names model the application’s allowlist. The provider still evaluates its own permissions and service availability.",
"Keep the model fixed while changing region. Then keep region fixed and change the application role. Which combination is eligible?",
"Only the approved triple passes this local check. That still does not guarantee a successful request. Diagnose configuration and access errors before retrying. For a successful response inspect stop reason, usage and returned content blocks.",
`approved = {("reporter","region-a","model-1")}
for role,region in [("reporter","region-a"),("reader","region-a"),
                    ("reporter","region-b")]:
    print(role,region,(role,region,"model-1") in approved)`],
"dvc":["Determine which pipeline stages are stale",
"A reproducible stage records dependency versions and its own command. Changing raw data makes a prepared table stale. A model trained from that table becomes stale in turn. A report-only change should not invalidate the training step. This example walks a dependency order already sorted from inputs to outputs.",
"Change the edited item from raw to report_template. Which stages have to execute again?",
"With raw changed, preparation, model and report all depend on a stale input. A report template change affects only the report. Include code and parameters in real stage dependencies. A missing dependency can make a reused result look current when it is not.",
`changed = {"raw"}
stages = [("prepared",{"raw"}),("model",{"prepared","params"}),
          ("report",{"model","report_template"})]
for name,dependencies in stages:
    if changed & dependencies:
        print("rebuild",name)
        changed.add(name)`],
"github-actions":["Turn a model evaluation into a release check",
"A continuous integration job needs an unambiguous pass or fail. Express a mandatory safety case separately from an average threshold. A job must also reject missing cases, since skipping a difficult row can raise the reported mean. Here a printed decision stands in for the job’s exit status.",
"Remove one passing case, then restore it and change the critical result to false. Which rule blocks each run?",
"The first run has incomplete evidence. The second fails the critical case even if ordinary quality is high. A real CI check should emit a nonzero exit status for either and preserve case-level diagnostics as a report.",
`critical = True
routine = [True,True,True,True,False]
complete = len(routine)==5
ok = complete and critical and sum(routine)>=4
print("complete",complete,"correct",sum(routine),"allow",ok)`],
"otel":["Read a trace with overlapping operations",
"A trace ID groups one request. A span ID identifies one operation and a parent ID connects nested work. Parallel spans overlap in wall-clock time. Use start and end times to avoid counting the same waiting period twice. No prompt text is needed for this calculation.",
"Shorten the search operation to 10 ms. If the model still starts only when both parallel operations finish, how much time is saved?",
"The initial critical path is 70 + 100 = 170 ms even though adding every duration gives 220. Shortening search makes the 50 ms policy check the bottleneck. New total is 150 ms, saving only 20.",
`parallel = {"search":70,"policy":50}
model = 100
print("Work",sum(parallel.values())+model)
print("Response time",max(parallel.values())+model)`],
"onnx":["Catch a decision change after export",
"Two runtimes can agree to within a numeric tolerance and disagree on the product action. Check both the raw scores and the thresholded decisions, especially close to the boundary. These paired predictions stand in for outputs from the source and exported graph.",
"Move the threshold to .6 and recheck. Would a looser tolerance repair a decision mismatch?",
"The two near-half scores differ by just .0002 but land on opposite sides of .5. At .6 both fall below. Changing tolerance only changes what a numeric test accepts. It never changes the decisions themselves. Test real preprocessing and shapes as well.",
`for a,b in [(.8,.8001),(.4999,.5001)]:
    print("within tolerance", abs(a-b)<.001,
          "same decision",(a>=.5)==(b>=.5))`],
"temporal":["Replay an interrupted activity safely",
"Imagine that an external operation succeeded but its acknowledgement was lost. A workflow can schedule the activity again. The operation needs a stable business key so the receiver can return the prior result. A fresh attempt ID identifies the retry and cannot serve as that key.",
"Replace the key with a pair of order and attempt. Count how many receipts appear. What storage must survive a process restart?",
"One order should produce one receipt even when an activity is retried. Attempt-specific keys produce two receipts. A real receiver needs durable uniqueness and an atomic relationship between its record and the side effect. An in-memory dictionary illustrates the logic only.",
`receipts = {}
for attempt in [1,2]:
    order = "order-7"
    key = order
    if key not in receipts:
        receipts[key] = len(receipts)+1
    print("attempt",attempt,"receipt",receipts[key])`]
})
