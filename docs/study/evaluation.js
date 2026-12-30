Object.assign(toolStudy,{
"ragas":["Score context coverage separately from support",
"A correct answer needs facts A and B. Only A and a distractor are retrieved. Check which required facts made it into context and which emitted claims have evidence. This uses exact fact IDs to make the distinction inspectable, while automated semantic judges must estimate support from text.",
"Change claims to just A. Then retrieve B without changing the answer. Did either metric guarantee completeness?",
"Just A is fully supported but incomplete. Retrieving B fixes coverage without forcing the answer to mention it. A comprehensive evaluation also checks whether the actual answer addresses the question. Treat a response with no claims separately.",
`required, context, claims = {"A","B"}, {"A","C"}, {"A","B"}
print("Evidence coverage",len(required & context)/len(required))
print("Supported share",len(claims & context)/len(claims) if claims else "abstained")`],
"deepeval":["Identify the first broken property",
"A test can check output format deterministically before spending money on a semantic judge. Here a label must exist, belong to an allowed vocabulary and match a known fixture. The first two checks catch contract defects. The final one catches a wrong decision with a valid structure.",
"Add a correct label with an unexpected field. Should that pass your contract? Make the decision explicit.",
"The original check tolerates additional fields. If the downstream consumer needs an exact schema, compare the full set of keys. Track schema failures separately from relevance failures when deciding what to repair.",
`for obj in [{},{"label":"new"},{"label":"bug"},{"label":"billing"}]:
    if obj.get("label") not in {"bug","billing"}:
        print("contract failed")
    else:
        print("correct" if obj["label"]=="billing" else "wrong category")`],
"promptfoo":["Compare prompts on paired cases",
"An evaluation grid combines the same cases with each prompt variant. Scores here are prerecorded predictions so the exercise is repeatable. Compare each column against a fixed answer key, then inspect which exact cases flip. An average can hide a critical regression.",
"Change variant B to get the first case wrong and the second right. Does aggregate accuracy tell you which prompt is safer?",
"Equal averages can come from different mistakes. Keep critical cases as hard gates and rerun stochastic prompts several times. A fair comparison changes one prompt while holding the model, cases, decoding and scoring rule fixed.",
`gold = ["deny","billing","bug"]
variants = {"A":["deny","bug","bug"],"B":["deny","billing","billing"]}
for name,pred in variants.items():
    missed = [i for i,(a,b) in enumerate(zip(gold,pred)) if a!=b]
    print(name,"accuracy",1-len(missed)/len(gold),"missed",missed)`],
"langsmith":["Locate the first wrong intermediate result",
"A trace groups the nested runs that produced one response. A wrong final answer may have followed the available evidence exactly. Replace just the retriever result with known-good evidence and replay the downstream decision to test that explanation.",
"Give the original run correct evidence but make the answer function choose the last passage. When does an evidence-only repair stop being sufficient?",
"A successful replay isolates an upstream contributor on this case. If two passages include conflicting versions, a selection bug may persist even with gold evidence present. Record both intermediate inputs and model revision for the comparison.",
`def answer(passages):
    return passages[0] if passages else "unknown"
expected = "10 minutes"
for context in [["5 minutes"], [expected], [expected,"5 minutes"]]:
    print("retrieved",context,"answer correct",answer(context)==expected)`],
"langfuse":["Reconstruct a session without mixing turns",
"A session groups interactions. Each turn has its own trace and each model observation can contribute cost. A retry belongs to the same turn but still incurs work. Count unique traces and sum observations separately.",
"Insert a retry on turn one and a separate user session. Which counts should grow for session S?",
"The retry adds cost without increasing the number of user turns. Another session adds neither. Duplicate telemetry for the same observation would instead require deduplication by observation ID before aggregating.",
`rows = [("S","t1",20),("S","t1",8),("S","t2",12),("B","u1",70)]
mine = [r for r in rows if r[0]=="S"]
print("Turns",len({r[1] for r in mine}))
print("Tokens",sum(r[2] for r in mine))`],
"phoenix":["Find an empty retrieval span",
"A span measures one operation inside a trace. Two operations can be slow for different reasons. Inspect the retrieval result count as well as elapsed time. A generator that spends time composing an unsupported response can be a symptom of an earlier empty search.",
"Compare both traces. Add a case with relevant evidence and a wrong answer. What extra observation would you need?",
"The empty retrieval is visible before generation. A count greater than zero still provides no evidence of relevance. Capture safe passage identifiers, compare them with expected evidence and inspect generation only after confirming coverage.",
`for trace, hits, search_ms, model_ms in [("t1",0,12,800),("t2",3,160,80)]:
    print(trace,"total",search_ms+model_ms,"ms")
    print("inspect retrieval" if hits==0 else "check evidence IDs")`],
"mlflow":["Recover the settings behind a metric",
"Treat every run as a record containing its configuration, data revision and measured result. Only compare thresholds on the same split. A higher number on a new dataset might simply mean easier examples. Save enough information to reproduce the candidate.",
"Select the best threshold on v1. Add an even higher result for v2. Why should the first decision be unchanged?",
"The v1 comparison still selects 0.7. The v2 run belongs to a different experiment. Report the selected threshold on held-out test data and keep the model artifact with its preprocessing and revision.",
`runs = [("v1",.4,.71),("v1",.7,.78),("v2",.4,.92)]
eligible = [r for r in runs if r[0]=="v1"]
print("Selected",max(eligible,key=lambda r:r[2]))`],
"wandb":["Trace an experiment back to its data",
"A model artifact is produced by a training run that consumes a dataset artifact. Treat that relationship as a directed chain. A convenient latest alias can move after a run. A versioned input allows a reader to reconstruct what the original training process actually saw.",
"Move latest to v4. Which dataset should a reproduction of model:v2 load?",
"The recorded dependency remains data:v3 even when the alias moves. A dashboard with only scalar accuracy cannot recover this fact. Pin code and configuration alongside the input lineage.",
`producer = {"model:v2":"run:17"}
inputs = {"run:17":"data:v3"}
latest = "data:v4"
print("Recorded input", inputs[producer["model:v2"]])
print("Current alias",latest)`],
"hugging-face":["Keep token IDs aligned with the weights",
"A tokenizer maps words or subwords into row numbers of an embedding table. The table alone carries no record of which word occupied each row. Swapping two IDs while holding weights fixed produces a valid lookup with the wrong meaning. Pin model and tokenizer revisions as one compatible bundle.",
"Encode green using each vocabulary. Swap the weight rows for the second vocabulary. Which result recovers the intended meaning?",
"The original green selects go. The mismatched tokenizer points at stop. Reordering the rows restores alignment in this toy case. Real revisions can also change segmentation, special tokens and architecture, so simply checking vocabulary size is insufficient.",
`table = ["stop","go"]
for vocab in [{"red":0,"green":1},{"red":1,"green":0}]:
    token = vocab["green"]
    print(token,table[token])`],
"pytorch":["Audit a gradient and a saved parameter",
"Start with one weight and a squared-error objective. A backward pass applies the chain rule, giving twice the residual times the input. A gradient buffer accumulates contributions until cleared. This manual loop recreates that behavior so you can see what zero_grad protects.",
"Remove the buffer reset at the end of the loop. Compare the second update and final prediction. Why should a saved snapshot stay independent?",
"At weight one the gradient is −8. The first step moves to 1.8. The next fresh gradient is −1.6. Reusing the old buffer gives −9.6 instead and overshoots. Save a copy of mutable parameter state when retaining a best checkpoint.",
`w, grad = 1., 0.
for step in range(3):
    grad += 2*(2*w-4)*2
    w -= .1*grad
    print(step, round(grad,3),round(w,3))
    grad = 0.
print("prediction",2*w)`],
"tensorflow":["Check the prediction after export",
"A model trained on scaled inputs is a function of both preprocessing and weights. Reconstruct the same function with a saved configuration. Compare multiple raw inputs before and after export. A test made only at zero can miss a missing scale.",
"Change the serving scale to one. Which example still passes, and which detects the mismatch?",
"Zero is fixed by scaling and gives the same bias either way. Positive values diverge. Bundle the fitted transform with the model or keep an explicit input contract. A successful file load alone cannot verify a prediction.",
`def infer(raw,scale):
    return 2*(raw/scale)+1
for x in [0,5,10]:
    training = infer(x,10)
    served = infer(x,10)
    print(x,training,served,training==served)`],
"unsloth":["Estimate what an adapter actually trains",
"A dense layer with width d has d squared weights. A rank-r update factors a change into an r by d matrix and a d by r matrix. Only those two smaller matrices receive adapter updates in this example. Frozen weights still have to fit in memory.",
"Double rank from 8 to 16. At what rank would the adapter contain as many entries as the original square layer?",
"The count doubles linearly. Setting 2dr equal to d² gives r=d/2. Savings depend on which projections you target. Counting trainable entries omits activation memory, optimizer state and any quantization metadata.",
`width, rank, layers = 4096, 8, 32
full = layers*width*width
adapter = layers*2*width*rank
print("Trainable",adapter,"of",full)
print("Percent",100*adapter/full)`]
})
