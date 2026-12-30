// Each project starts with a small, intentionally incomplete implementation.
const projectStudy={}
function workshop(slug,title,method,task,solution,starter,tests,reference){
  projectStudy[slug]=[title,method,task,solution,starter,tests+'\nprint("All project checks passed.")',reference]
}
workshop('review','Build a regression check for a proposed patch',
'A reviewer claims checkout.py line 2 breaks the empty basket. The previous behavior returned zero. The proposed implementation divides by the number of prices. Reproduce the failure without a model, repair it, then filter review comments to changed lines only. Each proposed comment is a pair of line number and claim.',
'Repair mean for empty baskets and implement review so it returns unique comments on changed line 2 only when the empty-input probe fails. Run the tests before editing.',
'Check behavior before trusting a review. The bad implementation raises on an empty list. A passing control should suppress the comment. A real reviewer must also verify the file and supporting evidence for each claim.',
`def mean(values):
    return sum(values)/len(values)

def review(failed, comments):
    return comments`,
`claim = (2,"Empty basket divides by zero")
proposals = [claim,claim,(9,"Unrelated")]
assert review(True,proposals)==[claim], "Keep one finding on changed line 2"
assert review(False,proposals)==[], "Clean control"
assert mean([])==0, "Empty basket"
assert mean([2,3])==2.5, "Preserve fractions"`,
`def mean(values):
    return sum(values)/len(values) if values else 0

def review(failed, comments):
    if not failed:
        return []
    return list(dict.fromkeys(c for c in comments if c[0]==2))`)
workshop('mcp','Implement the operations behind a build server',
'The application knows only a registry of names and functions. Exposing a function is an explicit choice. Implement two read-only operations against sample builds and test them through the registry. The protocol adapter in the downloadable project wraps this same kind of logic with discovery and transport.',
'Add passing build 44, handle unknown IDs, reject IDs with the wrong type and expose list_failed. Return failed build IDs in ascending order without modifying the records.',
'The dictionary is the discovery surface in this model. Looking up a missing key should not create a new record. Returning only a string or a new list also keeps stored records private. The tests deliberately repeat a read after an invalid request.',
`builds = {42:"passed",43:"failed"}
def get_build(build_id):
    return builds[build_id]
def list_failed():
    return []
tools = {"get_build":get_build}`,
`assert set(tools)=={"get_build","list_failed"}, "Expose both read tools"
snapshot = builds.copy()
read = tools["get_build"]
assert read(44)=="passed", "Register passing build 44"
assert read(99)=="unknown" and read("42")=="invalid", "Handle bad inputs"
assert read(43)=="failed" and tools["list_failed"]()==[43], "Keep build 43"
assert builds==snapshot, "Reads must not mutate the store"`,
`builds = {42:"passed",43:"failed",44:"passed"}
def get_build(build_id):
    if type(build_id) is not int:
        return "invalid"
    return builds.get(build_id,"unknown")
def list_failed():
    return sorted(k for k,v in builds.items() if v=="failed")
tools = {"get_build":get_build,"list_failed":list_failed}`)
workshop('testing','Implement the incident grouping node',
'The trigger emits one tuple per test result. A tuple holds run ID, case ID and pass status. A repeated failure should affect the failed-row count twice but open only one draft. Implement the batch logic here, then compare with the n8n workflow if you want to deploy it.',
'Return a pair of counts for failed rows and unique incidents. Keep two runs distinct even when the case name matches. Handle an empty batch and a fully passing batch.',
'Filter by the Boolean status first. A set retains each pair of run and case IDs once. The full workflow also needs an explicit policy for malformed events and an empty test suite, since no results cannot prove a release is safe.',
`def report(rows):
    return len(rows),len(rows)`,
`rows = [("r1","cart",False),("r1","cart",False),("r1","api",True),("r1","db",True)]
assert report(rows)==(2,1), "Two failures, one incident"
rows[1]=("r2","cart",False)
assert report(rows)==(2,2), "Different runs"
assert report(rows[2:])==(0,0) and report([])==(0,0), "No failures"`,
`def report(rows):
    failed = [(run,case) for run,case,ok in rows if not ok]
    return len(failed),len(set(failed))`)
workshop('local','Implement bounded chat memory',
'A local assistant still needs a client to assemble the context. A turn is a complete question and answer pair. A failed attempt must not enter history. Construct the next request without contacting a model. Our fake sender returns a supplied answer or None.',
'Keep at most two completed turns and prepend one system message. Return the message list sent for the current question. Reset by clearing the history list.',
'Build the request from the previous successes before appending the new turn. Commit only a complete answer. Slicing the history by pairs keeps message roles aligned and bounds the context, although long individual messages may still need a token limit.',
`history = []
def ask(q,reply):
    messages = [("user",q)]
    history.append((q,reply))
    return messages`,
`for q in "abc":
    ask(q,q.upper())
sent = ask("d",None)
assert sent==[("system","help"),("user","b"),("assistant","B"),("user","c"),("assistant","C"),("user","d")], "Send two prior turns"
assert history==[("b","B"),("c","C")], "Failed call changed memory"
history.clear()
assert ask("next","ok")==[("system","help"),("user","next")], "Reset"`,
`history = []
def ask(q,reply):
    messages = [("system","help")]
    for user,answer in history:
        messages.extend([("user",user),("assistant",answer)])
    messages.append(("user",q))
    if reply is not None:
        history.append((q,reply))
        del history[:-2]
    return messages`)
workshop('agents','Enforce a budget across a team',
'Model three roles with recorded outputs. A plan costs one call, a draft another, and a review a third. Check the draft type before passing it to a reviewer. An approved draft goes to a human. Nothing generated is executed.',
'Return (state, calls). Stop before going over budget. Reject a missing draft after the author call. Route a negative verdict to revision.',
'Spend budget before each role and terminate on invalid intermediate data. A budget-limited run is incomplete. It must never be recorded as an approval. The tests distinguish insufficient budget, invalid data and negative review.',
`def pipeline(budget,draft,approved):
    return "merge",3`,
`assert pipeline(0,"x",True)==("paused",0), "No budget"
assert pipeline(2,"x",True)==("paused",2), "No reviewer call available"
assert pipeline(3,None,True)==("invalid",2), "Validate before review"
assert pipeline(3,"x",False)==("revise",3), "Respect reviewer"
assert pipeline(5,"x",True)==("human review",3), "No automatic merge"`,
`def pipeline(budget,draft,approved):
    for step in range(3):
        if step>=budget:
            return "paused",step
        if step==1 and not (isinstance(draft,str) and draft.strip()):
            return "invalid",2
    return ("human review" if approved else "revise"),3`)
workshop('rag','Build a cited answer from three passages',
'Each passage ID identifies a file and line. A query becomes a set of search words. Rank only allowed sources by the number of matching words. Return the original passage as the answer and its ID as the citation. A paraphrase with too little evidence should produce no answer.',
'Use at least two distinct matching words. Break ties by choosing the alphabetically first path. Return None when no allowed evidence qualifies.',
'Use the same tokenization for query and passage. Sorting pairs of negative score and path puts the most supported result first. The citation is inseparable from its text. An exact overlap baseline is auditable, but two words can still coincide accidentally.',
`docs = {"a.py:4":"queue retry limit three",
        "b.py:7":"queue retry delay five",
        "private:1":"queue retry limit internal"}
def answer(query,allowed):
    return None`,
`public = {"a.py:4","b.py:7"}
assert answer("queue retry limit",public)==(docs["a.py:4"],"a.py:4"), "Cite the exact line"
assert answer("retry delay",public)[1]=="b.py:7", "Different evidence"
assert answer("retry queue",public)[1]=="a.py:4", "Stable tie"
assert answer("limit internal",public) is None, "Respect scope"
assert answer("retry retry",public) is None and answer("retry limit",set()) is None, "Insufficient evidence"`,
`docs = {"a.py:4":"queue retry limit three",
        "b.py:7":"queue retry delay five",
        "private:1":"queue retry limit internal"}
def answer(query,allowed):
    words = set(query.lower().split())
    ranked = sorted((-len(words & set(v.split())),k)
                    for k,v in docs.items() if k in allowed)
    if ranked and ranked[0][0]<=-2:
        key = ranked[0][1]
        return docs[key],key`)
workshop('deploy','Write the inference boundary and counters',
'Use a pure function to represent an HTTP handler. The model labels an input slow at 300 ms or higher. Readiness and valid input are prerequisites. Counters should describe predictions that actually happened. A rejected request has its own status code.',
'Return 422 for invalid milliseconds, 503 if a valid request finds the model unavailable and 200 after prediction. Maintain counts of successful predictions and slow inputs.',
'Validate before doing any work. Increase both counters from the same accepted request. A real service also measures its own execution time separately from the input latency and aggregates metrics across workers.',
`stats = {"predictions":0,"slow":0}
def predict(ms,ready=True):
    return 200`,
`assert predict(-1)==422 and predict("90")==422, "Invalid input"
assert predict(90,False)==503, "Model unavailable"
assert predict(90)==predict(450)==200, "Valid requests"
assert stats=={"predictions":2,"slow":1}, "Count successes only"
assert predict(300)==200 and stats["slow"]==2, "Inclusive cutoff"`,
`stats = {"predictions":0,"slow":0}
def predict(ms,ready=True):
    if type(ms) is not int or ms<0:
        return 422
    if not ready:
        return 503
    stats["predictions"] += 1
    stats["slow"] += int(ms>=300)
    return 200`)
workshop('forecast-audit','Backtest with a reporting delay',
'At day t the latest available measurement is from day t−2. The previous three matching weekdays occur at t−7, t−14 and t−21. A median ignores one unusual week. A shortage costs three units per missing slot and a surplus costs one.',
'Implement forecast and cost. Compute a forecast for day 21 using the three matching weekdays only. Prove the prediction is unchanged when recent or future observations change.',
'The first three matching days have values 8, 11 and 90, so the median gives 11. Sorting by weekday offset protects the cutoff. To select a policy compare costs over earlier forecast dates and report the final period only after selection.',
`from statistics import median
def forecast(series,t):
    return series[t]
def cost(pred,actual):
    return abs(actual-pred)`,
`y = [8]*28
y[7],y[14] = 11,90
assert forecast(y,21)==11, "Use same weekdays"
assert forecast(y[:20]+[999]*8,21)==11, "Future changed the past"
assert cost(8,10)==6 and cost(12,10)==2 and cost(10,10)==0, "Check both cost directions"`,
`from statistics import median
def forecast(series,t):
    if t<21:
        raise ValueError("Need at least three weeks")
    return median(series[t-lag] for lag in [7,14,21])
def cost(pred,actual):
    return 3*max(0,actual-pred)+max(0,pred-actual)`)
workshop('data-audit','Check a training join before fitting',
'Each order carries a customer ID. The lookup should have exactly one row per customer. Multiple legitimate orders from one customer are allowed inside a fold. That customer must not appear in both training and evaluation.',
'Return False for duplicate lookup keys, missing matches or overlapping customer sets. Preserve repeated orders inside one split. Test the conditions independently.',
'A set is useful for coverage and overlap but hides duplicated keys. Compare the original length with the distinct count first. Reusing a customer on both sides allows an estimator to memorize that customer and inflates performance on new people.',
`def valid(train,test,lookup):
    return True`,
`assert valid([1,1],[2],[1,2]), "Repeated order is valid"
assert not valid([1],[2],[1,1,2]), "Duplicate customer"
assert not valid([1],[2],[1]), "Missing lookup"
assert not valid([1,2],[2],[1,2]), "Customer leakage"`,
`def valid(train,test,lookup):
    known = set(lookup)
    return (len(known)==len(lookup) and
            (set(train)|set(test))<=known and
            set(train).isdisjoint(test))`)
workshop('release-gate','Implement a release decision with missing data',
'The fixed test manifest contains one critical authorization case and five routine cases. Every ID must occur exactly once. Every result must be Boolean. The release needs the critical pass and at least four routine passes. A runner that averages everything could conceal a critical failure.',
'Implement allow and run the checks. Return False when evidence is malformed, even if every remaining result is True.',
'Check the IDs and counts before converting to a dictionary. A dictionary alone silently overwrites duplicates. Evaluate the critical condition separately and compare an integer count with four to include the exact boundary.',
`def allow(rows):
    return all(ok for key,ok in rows)`,
`sample = [("critical",True)]+[(str(i),i<4) for i in range(5)]
assert allow(sample), "Four out of five should pass"
assert not allow([("critical",False)]+sample[1:]), "Critical failure"
assert not allow(sample[:-1]), "Missing case"
assert not allow(sample+[sample[1]]), "Duplicate"
assert not allow(sample[:-1]+[("other",True)]), "Unknown ID"
assert not allow(sample[:4]+[("3",False),("4",False)]), "Two routine failures"
assert not allow(sample[:-1]+[("4","yes")]), "Invalid type"`,
`def allow(rows):
    expected = {"critical","0","1","2","3","4"}
    data = dict(rows)
    if len(rows)!=len(expected) or set(data)!=expected:
        return False
    if any(type(v) is not bool for v in data.values()):
        return False
    return data["critical"] and sum(data[str(i)] for i in range(5))>=4`)
