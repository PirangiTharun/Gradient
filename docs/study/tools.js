const toolStudy={}
Object.assign(toolStudy,{
"cursor":["Choose context before accepting an edit",
"A code assistant proposes a fix from the files it can see. A function alone does not tell it whether free orders are legal. Here the test is evidence of the business rule, and the implementation is the thing under review. Compare a plausible one-line edit with the actual contract.",
"Change >= to > in eligible. Which case breaks? Add a separate maximum of 100 without weakening the lower bound.",
"The zero case fails even if positive and negative examples pass. Return 0 <= total <= 100 and add tests for 100 and 101. In the editor, supply the test, request the smallest diff and inspect whether the agent quietly changes the expectations.",
`def eligible(total):
    return total >= 0

for value, expected in [(-1,False), (0,True), (1,True)]:
    observed = eligible(value)
    print(value, observed, "pass" if observed == expected else "FAIL")`],
"claude-code":["Give an agent a reproducible failure",
"Read the assertion as a contract for a filename parser. A terminal agent can inspect the traceback, locate the function, propose a patch and rerun the checks. The point of the failing case is to rule out plausible fixes that happen to work on ordinary filenames.",
"Run the failing test. Repair extension without touching the expected values. Add one more test for archive.tar.gz.",
"Splitting at every dot and taking item one selects the middle component. Return name.rsplit(\".\",1)[-1] if \".\" in name else \"\". Decide separately whether a leading dot counts as a suffix. A test that an agent rewrites to fit its patch loses its value.",
`def extension(name):
    return name.split(".")[1] if "." in name else ""

for name, want in [("a.py","py"), ("a.b.txt","txt"), ("README","")]:
    got = extension(name)
    print(name, got)
    assert got == want, (name, want, got)`],
"codex":["Review a proposed patch against its scope",
"A task can allow editing source and require tests to stay fixed. A successful test command then provides only half the evidence. Compare changed paths with an allowlist before accepting the result. This exercise reads a proposed summary without executing generated shell commands.",
"Make tests pass while leaving the extra edit. Then leave only the source file. Which version is eligible for human review?",
"A passing suite with modified expectations can conceal a regression. Both conditions must hold. For a real review inspect file contents too, since an allowed path can still contain an unrelated change.",
`allowed = {"src/pricing.py"}
changed = {"src/pricing.py", "tests/test_pricing.py"}
tests_pass = False
outside = changed - allowed
print("Unexpected paths", sorted(outside))
print("Reviewable", tests_pass and not outside)`],
"copilot":["Turn an issue into acceptance cases",
"An issue says that a basket worth at least 50 gets free delivery. The phrase at least includes equality. A generated patch often looks correct on ordinary values, so pin down the boundary in cents and inspect which input distinguishes two implementations.",
"Repair the condition. Add a case for an empty basket and decide whether free delivery applies.",
"Using >= admits exactly 5000. A test above 5000 cannot distinguish the two operators. A separate empty-cart policy needs its own example in the issue. Keep the tests with the pull request so future code changes inherit the requirement.",
`def free(cents):
    return cents > 5000

for price, expected in [(4999,False),(5000,True),(5001,True)]:
    print(price, "OK" if free(price)==expected else "wrong boundary")`],
"windsurf":["Decide when a reusable skill should run",
"A reusable review procedure has a trigger, required inputs and output evidence. Evaluate its trigger on several realistic changes before trusting it across a team. A path match says the procedure is relevant. The actual review still needs the diff and tests.",
"Add a docs-only change mentioning SQL and a nested migration. Adjust the trigger to accept migrations in subfolders without accepting documentation.",
"Split the path on / and check that migrations is a complete directory component and the suffix is .sql. A trigger based only on the word SQL produces unnecessary reviews. A narrowly scoped skill also needs an explicit stop when the diff is absent.",
`paths = ["docs/sql.md", "migrations/01.sql", "db/migrations/02.sql"]
for path in paths:
    trigger = path.startswith("migrations/") and path.endswith(".sql")
    print(path, "inspect diff and rollback plan" if trigger else "skip")`],
"mcp":["Trace one tool call from question to result",
"A developer asks whether build 43 passed. The host is the application taking the question. Its client discovers a tool and its input contract. A model might propose get_build with build_id 43. The host checks the proposal before the server reads a record. The client then matches the response ID to its request and passes the result back. The request ID labels this conversation turn. The build ID selects the business record. This small trace starts after initialization and omits transport framing.",
"Change build_id to 42 and then 99. Change only the request ID from 7 to 8. Which edit changes the returned build state? Try passing \"43\" instead of 43.",
"The records return passed, failed or unknown according to the business ID. Changing the envelope ID changes only correlation. A string fails the local type check before lookup. Discovery tells the host how to form a request. It does not grant access. The full SDK example below handles protocol details.",
`records = {42:"passed", 43:"failed"}
tools = {"get_build":{"build_id":"integer"}}
print("tools/list", tools)
request = {"jsonrpc":"2.0", "id":7, "method":"tools/call",
           "params":{"name":"get_build", "arguments":{"build_id":43}}}
print("client sends", request)
call = request["params"]
key = call["arguments"]["build_id"]
assert call["name"] in tools and type(key) is int, "Invalid proposal"
text = records.get(key, "unknown")
reply = {"jsonrpc":"2.0", "id":request["id"],
         "result":{"content":[{"type":"text","text":text}]}}
print("server returns", reply)
print("host displays", reply["result"]["content"][0]["text"])`],
"mcp-clients":["Match two replies returned out of order",
"A client can have more than one request waiting. Store the unfinished work under each request ID. The first reply to arrive might answer the second question. Removing the ID once consumed prevents the same answer being applied twice.",
"Reverse the replies, duplicate one and omit one. What should the interface display for an unfinished request?",
"Both orders preserve the mapping. The duplicate is ignored because the pending entry was consumed. A missing response stays pending and needs a timeout. A timeout does not prove that a remote operation never happened.",
`pending = {7:"build 42", 8:"build 43"}
replies = [(8,"failed"), (7,"passed")]
for rid, value in replies:
    task = pending.pop(rid, None)
    print(task or "unexpected reply", value)
print("Waiting for", pending)`],
"mcp-tools":["Validate arguments at the server boundary",
"The declaration says that build_id is one positive integer. Type hints advertise intent but ordinary Python functions can still be called with arbitrary values. Validate the shape and range before touching the build store. A valid request for an absent record is a separate outcome.",
"Try zero, a Boolean, an extra field and an unknown positive integer. Trace which calls reach the lookup.",
"A strict integer check rejects True, which Python otherwise treats as an integer in some comparisons. Unexpected keys are rejected. The unknown positive ID passes validation and receives a domain result. This distinction tells the caller whether to change the request.",
`def call(args):
    if type(args) is not dict or set(args) != {"build_id"}:
        return "wrong fields"
    n = args["build_id"]
    if type(n) is not int or n < 1:
        return "invalid ID"
    return {42:"passed"}.get(n,"unknown build")
for arg in [42, True, 0, "42", 99]:
    print(arg, call({"build_id":arg}))`],
"mcp-resources":["Separate reading context from preparing a prompt",
"A resource identifies readable content. A prompt is a reusable message template with arguments. A tool executes a named operation. Reading a release policy should not start a release. Here the host explicitly chooses which resource text accompanies a suggested review question.",
"Change the URI to a missing resource. Prevent an empty policy from silently reaching the reviewer.",
"Use an explicit lookup and stop on missing context. A prompt can still be instantiated without evidence, but a policy judgment would be unsupported. Recording the resource version lets another reader reproduce the result.",
`resources = {"policy://release/v2":"Require two green runs."}
uri = "policy://release/v2"
def prompt(build):
    return f"Does build {build} meet the supplied policy?"
policy = resources.get(uri)
print("Context", policy)
print(prompt(43) if policy else "Cannot review without policy")`],
"mcp-auth":["Apply two independent permission checks",
"For a remote service, the audience identifies the intended recipient of a credential and its scopes describe permitted operations. After authentication the server also checks which individual records the caller may read. Treat the following fields as already verified claims, never as proof supplied by a model.",
"Keep build 42 visible but remove read scope. Restore scope and ask for 43. Finally change the audience.",
"The first request lacks permission for the operation. The second lacks permission for the record. The third is intended for a different service. All must fail. Real verification also checks the credential issuer, validity and signature through established libraries.",
`claims = {"aud":"builds", "scopes":{"read"}, "records":{42}}
record = 42
allowed = (claims["aud"]=="builds" and "read" in claims["scopes"]
           and record in claims["records"])
print("permit" if allowed else "deny")`],
"mcp-server":["Test a read-only server contract",
"A server adapter turns a validated tool call into an operation on a store. Keep the operation small enough to test without the transport. A subtle bug is returning a mutable object owned by the store. Changing that returned object can accidentally change the next read.",
"Remove .copy() and rerun. Which invariant does the last line protect? Restore it and try a missing key.",
"A shallow copy separates the flat response dictionary from the stored record. Without it the display edit overwrites the source. Nested mutable objects would need an explicit response projection or deeper copy. An unknown ID should leave the service usable.",
`store = {42:{"state":"passed"}}
def read(n):
    return store.get(n, {"state":"unknown"}).copy()
result = read(42)
result["state"] = "display only"
print(read(42), read(99))
assert read(42)["state"] == "passed"`]
})
