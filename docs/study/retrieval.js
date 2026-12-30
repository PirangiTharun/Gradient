Object.assign(toolStudy,{
"a2a":["Track a remote task through a pause",
"A request can return a task that remains active after the caller disconnects. Store its ID and current status. A request for more input is a pause. A completed result should carry the artifact the caller expects. A delayed update must not roll completed work backward.",
"Add a late working update and a message for a different task. Which updates should the client ignore?",
"The ID keeps two jobs apart. A terminal state remains terminal for this run. To recover after lost events, reload the task by its saved identifier and reconcile the latest state before creating another job.",
`task, state = "t1", "submitted"
updates = [("t1","working"),("t1","input-required"),
           ("t1","working"),("t1","completed")]
for key, status in updates:
    if key==task and state not in ("completed","failed","canceled"):
        state = status
        print(task,state)`],
"orchestration":["Join parallel work without double counting",
"Fan-out gives one branch to each specialist. A join needs a result for each required branch. Counting messages confuses a retry with new evidence. Key the results by branch and define a policy for a missing result.",
"Remove the last event. Why would checking only the number of received messages be unsafe?",
"Two test events still arrive but the required review is missing. A join should report missing branches and stop at a deadline. Use attempt IDs if a later replacement needs to supersede an earlier result.",
`required = {"test","review"}
events = [("test","ok"),("test","ok"),("review","ok")]
results = {}
for branch, result in events:
    results[branch] = result
print("Missing",required-results.keys())
print("Ready",all(results.get(k)=="ok" for k in required))`],
"agent-memory":["Give a fact the right lifetime",
"Keep current-turn facts separate from durable preferences. A one-off destination should not follow a user into a later task. Store a preference only when allowed, with a user identity and expiry. Resolve the active value before composing the next prompt.",
"Move the clock to day 31. Change user. Add a one-turn preference and clear it afterward.",
"The override wins for one request. The stored preference is visible only to its owner before expiry. A cache keyed only on the word language could show another person’s preference. Also provide a way to correct a saved value.",
`stored = {("ada","language"):("Python",30)}
def recall(user, day, once=None):
    value, expires = stored.get((user,"language"),(None,0))
    return once or (value if day<expires else None)
print(recall("ada",5,"Java"))
print(recall("ada",5),recall("lee",5),recall("ada",31))`],
"approvals":["Bind a decision to the exact proposal",
"An approval covers one action on a specific artifact. It becomes stale if the destination, content revision or expiry changes. The application checks those fields immediately before execution. A Boolean named approved would lose all three distinctions.",
"Change the revision while retaining approval, then try replaying the original request. Which one is eligible?",
"Only the original unexpired request is eligible once. In a real service consume the grant and record the operation durably. Use an authenticated approver and an immutable artifact identity. Matching text inside a model answer grants nothing.",
`approved = ("draft-7",2,"review")
used = set()
for action in [("draft-7",3,"review"),approved,approved]:
    ok = action==approved and action not in used
    if ok:
        used.add(action)
    print(action,"eligible" if ok else "blocked")`],
"faiss":["Build an exact nearest-neighbor baseline",
"A vector index returns candidate IDs and distances. To check an approximate index you need an exact answer for the same query and metric. Square each coordinate difference and sum. The square root would preserve the ordering, so squared distances suffice.",
"Compare the proposed approximate list with the exact top two. Replace C with B and recompute recall.",
"A and B are nearest. Retrieving A and C recovers only one of two exact neighbors. Recovering both gives recall one for this query. That measures index fidelity. A separate labeled test must establish that these vectors represent useful documents.",
`q = (0,0)
points = {"A":(1,0),"B":(1,1),"C":(3,0)}
dist = {k:sum((x-y)**2 for x,y in zip(q,v)) for k,v in points.items()}
exact = sorted(dist,key=dist.get)[:2]
approx = ["A","C"]
print(dist,exact)
print("Recall",len(set(exact)&set(approx))/len(exact))`],
"chroma":["Choose an identity for a stored passage",
"A persistent collection needs a stable document ID. An upsert inserts an unseen ID and replaces the existing record for a known one. Stable IDs make re-indexing repeatable. A changed splitting strategy can leave orphaned passages even after every new record is upserted.",
"Update the handbook to one paragraph. Why is a deleted paragraph still retrievable? Remove records absent from the new manifest.",
"The old p2 key survives a plain update. Restrict cleanup to the same source document. Build a verified replacement before switching the active collection if readers need a consistent version.",
`collection = {"handbook:p1":"old","handbook:p2":"obsolete","other:p1":"keep"}
new = {"handbook:p1":"current"}
collection.update(new)
print("After upsert",collection)
for k in list(collection):
    if k.startswith("handbook:") and k not in new:
        del collection[k]
print("After reconciliation",collection)`],
"pgvector":["Combine relational constraints with similarity",
"Imagine a table with one embedding per passage and another table listing who can read each project. Join the two logically through project identity. Only eligible rows compete in the distance ordering. The example uses one-dimensional absolute distance so you can verify the ordering on paper.",
"Add a document in a project with no access row. What happens if you limit the global result before doing the join?",
"An unmatched project must disappear even when closest. Taking a global limit first can leave an authorized reader with fewer matches. Measure filtered recall when introducing an approximate index and verify the query plan on representative data.",
`access = {"sam":{"api"}}
rows = [("billing",.01),("api",.12),("api",.08)]
visible = [r for r in rows if r[0] in access.get("sam",set())]
print(sorted(visible,key=lambda r:abs(r[1]))[:1])`],
"qdrant":["Make a filter part of the question",
"Each point has a vector score and a payload containing facts such as service and time. A query about recent API failures has two hard predicates before similarity matters. Trace each rejection to one predicate to distinguish an empty filter from a poor embedding.",
"Tighten the oldest allowed day to 10. Which item survives? Change it to 11 and decide how to report the empty set.",
"Only the day-ten API event survives the first change. No eligible items remain at eleven. State the applied time window to the user. Silently weakening the service filter changes the meaning of the question.",
`events = [("api",7,.99),("web",10,.97),("api",10,.73)]
since = 9
for service,day,score in events:
    reason = "service" if service!="api" else "old" if day<since else "keep"
    print(service,day,score,reason)`],
"weaviate":["Separate properties from searchable text",
"A product search mixes exact identifiers, human language and structured attributes. Treat stock availability as a filter. Preserve the product code as an exact signal even when two descriptions mean almost the same thing. These scores are illustrative and already on a common scale.",
"Change the requested code and then mark that item unavailable. Why should a high relevance score never bypass the stock filter?",
"Eligibility expresses what can be sold. The score only orders eligible products. If an exact code is required, make equality a filter too. Mixing scores without calibration can let one retrieval method dominate.",
`products = [("P7",True,.55),("P8",True,.88),("P9",False,1.)]
code = "P7"
scores = [(.5*semantic+.5*(sku==code),sku)
          for sku,stock,semantic in products if stock]
print(sorted(scores,reverse=True))`],
"pinecone":["Keep workspaces separate in a shared service",
"A namespace partitions records within an index. Two teams can both have a document called policy. Resolve the namespace from authenticated membership on the server. A query parameter suggesting another team should not override that mapping.",
"Look up the same document for each user. Remove a membership and try again. Decide how a cache key must change.",
"The same document ID can return different text. A missing membership returns no data. A shared cache needs a verified namespace, the query and a relevant version. Check permissions again after membership changes.",
`membership = {"ana":"alpha","bo":"beta"}
index = {"alpha":{"policy":"2 days"},"beta":{"policy":"7 days"}}
for user in ["ana","bo","guest"]:
    namespace = membership.get(user)
    print(user,index.get(namespace,{}).get("policy","unavailable"))`],
"embeddings":["Test whether vectors share a coordinate system",
"An embedding maps an input into coordinates learned by one model. Two encoders can produce vectors of equal length with different meanings for each axis. Model v2 here swaps both axes. A query on v2 against a v1 index can favor exactly the wrong passage despite valid dimensions.",
"Swap only the query and then swap every indexed vector too. Inspect the winning passage after each step.",
"The original query matches retry. The mixed versions prefer billing. Migrating both restores the ranking. Store the encoder revision, preprocessing and normalization with each collection. Validate a new collection on fixed queries before switching.",
`docs = {"retry":(1,0),"billing":(0,1)}
def best(q, index):
    return max(index,key=lambda k:sum(a*b for a,b in zip(q,index[k])))
print(best((1,0),docs))
print(best((0,1),docs))
print(best((0,1),{k:v[::-1] for k,v in docs.items()}))`],
"chunking":["Keep an exception attached to its rule",
"Imagine a policy whose first sentence states the default and whose second limits it. A chunk is the unit you retrieve and cite. If only the first sentence reaches the model, no prompt can recover the missing exception reliably. Overlap deliberately repeats a boundary segment.",
"Compare overlap zero and one. Change the width to three with no overlap. Count both complete chunks and total sentence copies.",
"Overlap creates one chunk holding both required sentences at a cost of repeated text. Width three also keeps them together for this boundary. Try shifting the heading one position. Chunk quality depends on boundaries as well as length.",
`sentences = ["Deploy","Retry twice","Except writes","Log errors"]
width = 2
for overlap in [0,1]:
    chunks = [sentences[i:i+width] for i in range(0,len(sentences),width-overlap)]
    good = [c for c in chunks if {"Retry twice","Except writes"} <= set(c)]
    print(chunks, "complete",good,"copies",sum(map(len,chunks)))`],
"llamaindex":["Carry evidence from a node to an answer",
"A document becomes smaller nodes, each retaining its source and location. A retriever selects nodes. A response synthesizer should preserve the link from an answer to the specific evidence. Here an extractive answer quotes a node directly so attribution is easy to inspect.",
"Ask about refunds. Then make the node ID point to a different revision. What should the renderer check?",
"With no matching passage the response should decline. A citation needs both the retrieved node and the correct version. An ID alone cannot prove support for a paraphrased claim. Check factual support separately.",
`nodes = {"v2:3":"Cache expires after 10 minutes","v1:3":"Cache lasts 5 minutes"}
query = "cache"
hits = [k for k,v in nodes.items() if k.startswith("v2:") and query in v.lower()]
for key in hits:
    print(nodes[key],"source",key)
if not hits:
    print("No supporting passage")`],
"reranking":["Measure the ceiling imposed by a shortlist",
"First-stage retrieval is cheap enough to scan many candidates. A second model can spend more work scoring each query and passage together. The second model can move an eligible answer up the list, but it cannot invent a missing candidate.",
"Change depth from two to three. At what depth does C have any chance of reaching first place?",
"At depth two the best available result is B. At depth three C is visible and wins. Measure whether the correct passage enters the shortlist before attributing failures to a reranker. Larger depth costs more pair evaluations.",
`first = ["A","B","C"]
second = {"A":.1,"B":.6,"C":.95}
depth = 2
shortlist = first[:depth]
print(shortlist, sorted(shortlist,key=second.get,reverse=True))`],
"graphrag":["Follow a claim across two reports",
"One incident report says checkout depends on auth. A second says auth depends on keys. Store each relation alongside its source. A two-hop path can suggest an indirect dependency that no single passage states. The path is a hypothesis to verify, not proof that the last service caused an outage.",
"Remove report B, then reverse its edge. Which claims still have a supported path?",
"The direct checkout to auth edge survives. Without auth to keys there is no supported forward path to keys. Keep direction and quote both reports. For corpus-wide questions inspect which reports contributed to a generated community summary.",
`edges = [("checkout","auth","A"),("auth","keys","B")]
for start,middle,r1 in edges:
    for source,end,r2 in edges:
        if start=="checkout" and middle==source:
            print(start,"via",middle,"to",end,"evidence",r1,r2)`]
})
