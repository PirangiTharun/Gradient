Object.assign(toolStudy,{
"openai":["Read an API result without trusting it blindly",
"A response may contain multiple output items. Find the message, inspect its content blocks and distinguish a refusal from generated text. Here the text encodes a routing decision. Decode it into a Python object and enforce the application’s allowed labels before showing it. This fixture represents just the fields used in the exercise.",
"Change billing to sales, then replace the output_text block with {\"type\":\"refusal\",\"refusal\":\"Unable to classify\"}. What would a client that indexes the first output miss?",
"The application routes an unknown queue or refusal to review. The first output is a different item, so assuming it always contains the answer would fail. For real requests enforce structured output when supported and check response status, completeness and meaning.",
`import json
block = {"type":"output_text","text":'{"queue":"billing"}'}
output = [{"type":"reasoning"},{"type":"message","content":[block]}]
queue = "review"
for item in output:
    for part in item.get("content",[]):
        if part["type"] == "output_text":
            value = json.loads(part["text"])
            if value.get("queue") in ("billing","bugs"):
                queue = value["queue"]
print(queue)`],
"anthropic":["Rebuild a tool-assisted conversation",
"The next turn needs a record of what the assistant requested and what the application observed. Keep the assistant tool-use block and supply its matching result on the next user turn. The tool name explains the operation. The tool-use ID identifies this particular invocation.",
"Give the result a different ID. Add a second call with the same name. How should a client avoid swapping their answers?",
"Match tool results to outstanding IDs and verify every required result is present. A name may occur multiple times. In a real conversation preserve all required content blocks in their original order and send only authorized results.",
`call = {"type":"tool_use","id":"u1","name":"read_build","input":{"id":42}}
result = {"type":"tool_result","tool_use_id":"u1","content":"passed"}
history = [{"role":"assistant","content":[call]},
           {"role":"user","content":[result]}]
print("Can associate", result["tool_use_id"]==call["id"])
print(history)`],
"gemini":["Judge the test cases a model returns",
"A release note sets a new upload limit. A generated list of tests can have the correct shape and still omit the one case that distinguishes a strict limit from an inclusive limit. Create an independent oracle from the requirement and measure coverage of important boundaries.",
"Repair the expected outcome at 10 and supply the missing case. What additional input would distinguish file size from file type validation?",
"Add 11 with an expected rejection. Ten is allowed under an inclusive limit. Hold size fixed and vary a permitted and prohibited type to test a separate requirement. Validate a structured model result before turning it into executable tests.",
`cases = {9:True,10:False}
for size in [9,10,11]:
    expected = size <= 10
    print(size,"missing" if size not in cases else
          "ok" if cases[size]==expected else "wrong expectation")`],
"openrouter":["Route only among compatible candidates",
"First interpret the application’s hard requirements. A model that cannot fit the prompt plus output allowance cannot serve this request regardless of the price. Filter by context budget and required capability, then compare prices on a common basis. Provider names and rates here are fictional.",
"Change the requested output to 500 and then 5000. How should the application behave if no route fits?",
"At 500 the smaller capable model becomes eligible. At 5000 none fits. Returning a deliberate no-route state prevents silently dropping output constraints. Separately verify retention and location requirements before any real provider call.",
`models = [("small",4000,True,1),("large",8000,True,4),("plain",16000,False,0.5)]
prompt, output = 3500, 1200
valid = [(cost,name) for name,size,tools,cost in models if size>=prompt+output and tools]
print(min(valid) if valid else "no route")`],
"vercel-ai":["Keep a partial stream separate from a committed answer",
"A streaming UI can show a preview as deltas arrive. Only the finish event should move a complete result into durable state. Handling an error after visible text matters because the user may already have read half a sentence.",
"Replace finish with error. What text was displayed, and what text should the next model call treat as a completed turn?",
"The preview may show both fragments. The saved conversation remains empty on error. Mark the preview interrupted, offer a retry and avoid appending the same partial response as a second completed message.",
`events = [("text","Build "),("text","passed"),("finish","")]
preview, saved = "", []
for kind,value in events:
    if kind=="text":
        preview += value
        print("preview",preview)
    elif kind=="finish":
        saved.append(preview)
print("committed",saved)`],
"streamlit":["Separate rerunning a script from submitting a job",
"A widget interaction can cause application code to run again. If an expensive model call sits unconditionally at the top, a display change can repeat it. A submission is an event. The previously computed answer belongs in per-session state.",
"Add another display change, followed by a second submission. How many model calls should a user pay for?",
"Only submit events increment the counter. A display update reuses the existing result. A process-wide variable can leak user-specific state across sessions. The dictionary here represents one session only.",
`state = {"answer":None,"calls":0}
for event in ["open","submit","change theme","expand"]:
    if event=="submit":
        state["calls"] += 1
        state["answer"] = "Draft "+str(state["calls"])
    print(event, state)`],
"gradio":["Connect widget inputs to a predictable function",
"A callback receives values in a defined order and returns values for the output components. A useful UI separates the original text from the decision so a reviewer can see exactly what was assessed. Validate the shape before connecting an actual predictor.",
"Add a blank input. Swap the return positions and see why a valid pair of values can still make a confusing interface.",
"An empty message needs explicit handling. The original first field is the displayed text and the second is the route. A swapped pair may have valid string types yet violate the UI contract. Test callback output order independently of the model.",
`def review(text, threshold):
    if not text.strip():
        return "", "missing input"
    score = .8 if "refund" in text.lower() else .2
    return text,"billing" if score>=threshold else "review"
for text in ["Refund please","Question"]:
    shown, route = review(text,.7)
    print("Message",shown,"Route",route)`],
"langchain":["Connect a model proposal to a typed tool",
"Treat each tool as a small function with a precise input schema. A model proposes a name and arguments. The agent’s dispatcher resolves the name against its own registry, validates the arguments and records the observation. This makes a tool testable independently of prompt wording.",
"Try a nonexistent tool and a ticket ID encoded as text. Which layer should handle each error?",
"The registry rejects an unknown operation. The argument validator rejects a string for a numeric ID. A valid but absent ticket can instead return a normal unknown result. The model can explain that result without inventing a new operation.",
`def lookup(ticket):
    return {7:"billing"}.get(ticket,"unknown")
tools = {"lookup":lookup}
name, ticket = "lookup", 7
if name not in tools:
    print("unsupported")
elif type(ticket) is not int:
    print("invalid arguments")
else:
    print("observation", tools[name](ticket))`],
"langgraph":["Resume a workflow from explicit state",
"A graph stores what has happened in state and chooses a next node from that state. Separate a draft from the decision to deliver it. A checkpoint must preserve both the artifact under review and the next step, so resuming does not regenerate a different draft.",
"Resume the saved state twice, once with approval and once without. What would happen if you started from draft again?",
"The saved artifact stays fixed while the branch changes. Restarting the draft step could produce a different artifact from the one reviewed. A real durable system also needs a stable thread identity and an idempotent delivery operation.",
`state = {"step":"draft","attempt":0}
state.update(step="review", text="draft v1", attempt=1)
checkpoint = state.copy()
for approved in [False,True]:
    resumed = checkpoint.copy()
    resumed["step"] = "deliver" if approved else "revise"
    print(resumed)`],
"crewai":["Design a handoff with evidence",
"A research role passes a claim and a reference to a reviewer. Merely requiring a reference field lets a nonexistent source pass. Require a known evidence ID and check that the evidence actually supports the proposed claim. Here the claim is deliberately small enough to check exactly.",
"Replace the claim with passed, then change the evidence ID. Why do both changes need different feedback?",
"A contradiction means a known source has the opposite value. A missing reference means the reviewer has nothing to verify. Give those defects distinct repair routes and bound the number of attempts. Natural-language support usually needs more than equality.",
`facts = {"log-42":"failed"}
handoff = {"claim":"failed","evidence":"log-42"}
actual = facts.get(handoff["evidence"])
print("no source" if actual is None else
      "supported" if actual==handoff["claim"] else "contradiction")`],
"autogen":["Bound a conversation by evidence and turns",
"In a team conversation a coordinator chooses speakers and evaluates stopping conditions. Any participant can write the word done. Restrict success to a reviewer’s approved message with supporting evidence and keep a maximum turn count as an independent stop.",
"Reduce the budget to two. Replace the last reviewer verdict with revise. Distinguish completion from exhausting the budget.",
"A worker declaring success cannot close the review. A team can end because the budget ran out without completing the task. Preserve the stop reason when comparing an old conversation workflow with a replacement.",
`turns = [("worker","done"),("reviewer","revise"),
         ("worker","fixed"),("reviewer","approved")]
budget = 4
evidence = ["test-7"]
for who, message in turns[:budget]:
    print(who,message)
    if who=="reviewer" and message=="approved" and evidence:
        print("accepted")
        break
else:
    print("incomplete")`],
"openai-agents":["Budget a handoff and a tool call",
"A dispatcher transferring a task to a specialist changes which agent owns the next decision. Calling a tool instead returns an observation to the current agent. Count model decisions independently from tool side effects. This simplified runner spends one unit for each proposed next step.",
"Set budget to two, then three. Does completing the lookup guarantee that an answer was generated?",
"With two decisions the tool has returned data but no answer has been composed. A third allows the final response. Record the intermediate observation so an interrupted run can resume safely. A handoff should carry only context the recipient is authorized to receive.",
`owner, budget = "triage", 2
for step in ["handoff","read_status","answer"]:
    if budget<=0:
        print("paused before",step)
        break
    budget -= 1
    if step=="handoff":
        owner = "build specialist"
    print(owner,step,budget)`]
})
