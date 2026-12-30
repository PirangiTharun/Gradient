window.course[9] = [
  {
    title: "Prompt design and context windows",
    intro: "A help desk needs to route tickets to three queues. A language model can recognize a billing dispute, yet return a whole paragraph when the router expects a single label. How do you make the interface predictable?",
    sections: [
      ["Define the contract",
        "Write down the inputs, the allowed outputs and the decision rule for ambiguous cases. Give the model one job. Keep the instructions separate from the ticket text and show the exact response shape. Specify what to return when the ticket lacks enough information.",
        "A **zero-shot** prompt describes the task directly. A **few-shot** prompt also supplies examples. During inference, attention lets the model use these earlier tokens to predict a suitable continuation. The examples change the conditional distribution while the weights stay fixed. Include a boundary case and an abstention alongside easy examples."],
      ["Budget the context",
        "The context window limits the sequence the model can process. For a model with a shared input and output window, reserve space for generation before choosing examples.",
        "=Evidence budget = window − fixed input − output allowance",
        "Count tokens with the model's tokenizer, including message formatting and tool definitions. A document can fit and still be overlooked. In long-context experiments, some models retrieved information less reliably from the middle. Move the same evidence across positions to test your model."],
      ["Close the loop",
        "Parse the result, check it against a schema and send invalid or unresolved cases to review. A syntactically valid label can still be wrong. Freeze a representative set of tickets and score each prompt version on the same inputs, including rare classes. Track the number sent to review separately."]
    ],
    examples: [
      ["A misleading keyword",
        "The ticket says “My card is fine, but I can’t log in to see it.” A keyword rule sends it to billing. Specify that the immediate blocker takes priority and demonstrate a different login problem with the label `access`. Check whether the new prompt routes this held-out ticket to `access`."],
      ["Fitting release notes",
        "From 8,192 tokens, reserve 1,024 for output and 1,568 for instructions, question and examples. That leaves 5,600. At 700 tokens per excerpt including separators, eight fit. Test whether four higher-quality excerpts perform as well."]
    ],
    code: `import json

def route(raw):
    try:
        obj = json.loads(raw)
    except json.JSONDecodeError:
        return "review"
    if type(obj) is dict and set(obj) == {"queue"}:
        if obj["queue"] in ("access", "billing", "bugs"):
            return obj["queue"]
    return "review"

print(route('{"queue":"access"}'))  # access
print(route('{"queue":"other"}'))   # review`,
    task: "Two prompts face 100 tickets. A sends 20 to review and misroutes 4. B sends 5 to review and misroutes 8. A review costs 1 unit and a misroute costs 6. Which wins?",
    solution: "A costs 20 + 4 × 6 = 44. B costs 5 + 8 × 6 = 53. Choose A under this cost model, provided the team can handle 20 reviews. Check the result on fresh tickets.",
    quiz: ["How would you isolate the effect of evidence position?", ["Compare two different models", "Move the same passage while holding total length and question fixed", "Remove all the surrounding passages"], 1, "Keeping the evidence, question, model and length constant makes position the variable being tested."],
    refs: [
      ["Language Models are Few-Shot Learners", "https://arxiv.org/abs/2005.14165", "Brown et al. · 2020"],
      ["Lost in the Middle: How Language Models Use Long Contexts", "https://arxiv.org/abs/2307.03172", "Liu et al. · 2023"]
    ]
  },
  {
    title: "Supervised fine-tuning and LoRA",
    intro: "Suppose a model understands code reviews but repeatedly ignores your team's defect taxonomy. If demonstrations improve the output yet consume too much context, how can you teach the behavior once?",
    sections: [
      ["Learn from demonstrations",
        "Collect realistic prompts paired with reviewed responses. Use the same chat formatting at training and serving time. In a common **supervised fine-tuning** setup, the prompt provides context and only response positions contribute to the loss.",
        "=L = −(1/N) Σₜ log pθ(yₜ | prompt, y₁…yₜ₋₁)",
        "N counts supervised tokens. Training supplies the correct preceding tokens at each step. At inference, mistakes can accumulate because the model consumes its own outputs. Evaluate complete generated reviews on repositories excluded from training."],
      ["Factor the update",
        "Full fine-tuning changes all the weights. **Low-rank adaptation** (LoRA) freezes a projection W and adds a pair of smaller trainable matrices. For input x, the new projection is",
        "=y = Wx + (α/r) B(Ax)",
        "For W of shape m × n, A has shape r × n and B has shape m × r. The change has rank at most r, with α controlling its scale. A common initialization sets B to zero, so the model starts at the original prediction. Gradients first change B, then can also change A."],
      ["Count the actual cost",
        "Adapters reduce trainable parameters and optimizer memory. The base model and intermediate activations still consume memory. QLoRA holds frozen base weights in a quantized representation and computes gradients for adapters through the frozen model. Test quality after any conversion or merge. Keep changing facts in a retrievable store."]
    ],
    examples: [
      ["An attention projection",
        "For a 4,096 × 4,096 projection, full tuning updates 16,777,216 values. Rank 8 needs 8 × (4,096 + 4,096) = 65,536 values. That is 1/256 of the parameters for this projection. Other layers have separate costs."],
      ["A rank-one change",
        "Take x = [2, 1], A = [1, −1], B = [3, 2]ᵀ and scale 1. A compresses the input to 1 and B expands that to [3, 2]. For x = [1, 1] the correction vanishes. This adapter responds to a difference between features."]
    ],
    code: `def adapter(x, a, b, scale=1.0):
    z = [sum(w * v for w, v in zip(row, x)) for row in a]
    return [scale * sum(w * v for w, v in zip(row, z))
            for row in b]

a, b = [[1, -1]], [[3], [2]]
print(adapter([2, 1], a, b))  # [3.0, 2.0]
print(adapter([1, 1], a, b))  # [0.0, 0.0]`,
    task: "Adapt two projections per layer across 12 layers. Each projection maps 1,024 features to 2,048 at rank 4. How many new weights do you train, ignoring biases?",
    solution: "Each adapter has 4 × (1,024 + 2,048) = 12,288 weights. Across 24 projections this is 294,912 weights. The full 24 projections contain 50,331,648 weights.",
    quiz: ["What does a zero-initialized B guarantee at the start of LoRA training?", ["The adapter initially adds zero", "No gradient can reach B", "The original model fits the new task"], 0, "B maps every vector to zero initially. A nonzero Ax can still drive a gradient update to B."],
    refs: [
      ["Training language models to follow instructions with human feedback", "https://arxiv.org/abs/2203.02155", "Ouyang et al. · 2022"],
      ["LoRA: Low-Rank Adaptation of Large Language Models", "https://arxiv.org/abs/2106.09685", "Hu et al. · 2021"],
      ["QLoRA: Efficient Finetuning of Quantized LLMs", "https://arxiv.org/abs/2305.14314", "Dettmers et al. · 2023"]
    ]
  },
  {
    title: "Preference learning, RLHF and DPO",
    intro: "A tutor can give a hint or reveal the full solution. Both answers may be correct, yet a learner who requested a hint prefers the first. Pairwise feedback captures that distinction without requiring a single ideal answer.",
    sections: [
      ["From comparisons to rewards",
        "Show reviewers two responses to the same prompt x. Record the preferred answer w and the rejected answer l. In a Bradley–Terry model, a scalar reward model R assigns each answer a score, and the difference predicts the preference.",
        "=P(w preferred) = σ(R(x,w) − R(x,l))",
        "The sigmoid σ(z) = 1/(1 + exp(−z)) turns score differences into probabilities. Adding a constant to both scores changes nothing. Fit the reward model by minimizing the negative log probability of the observed choices. Preserve disagreements to study where the rubric is ambiguous."],
      ["Optimize a policy",
        "A **policy** here is the model's distribution over possible replies. A common reinforcement learning from human feedback (RLHF) pipeline starts from supervised tuning, samples replies, scores them with the reward model and updates the policy. A KL divergence penalty discourages drifting too far from a frozen reference model. We study policy gradients in the next module.",
        "A reward model can learn shortcuts such as answer length. Optimizing that signal aggressively can produce verbose, low-quality replies. Audit output with independent reviewers and task-specific checks."],
      ["Direct preference optimization",
        "DPO uses a loss on the preference pairs themselves. Let s(y) be the log probability of a whole reply under the current model minus its log probability under the reference, given x.",
        "=L = −log σ(β · (s(w) − s(l)))",
        "The positive coefficient β scales the relative margin. This formulation removes a separately trained reward model from the optimization loop. It still inherits the comparison data's gaps and biases."]
    ],
    examples: [
      ["Interpreting a score gap",
        "A hint scores 3 and a full solution scores 1. The implied preference probability is σ(2) ≈ 0.881. Scores of 13 and 11 imply exactly the same probability."],
      ["Reading a DPO update",
        "Suppose s(w) = 0.5 and s(l) = −0.5. At β = 1, the margin is 1 and loss is about 0.313. If the policy equals the reference, both scores are zero and loss is about 0.693."]
    ],
    code: `from math import exp, log1p

def dpo_loss(win, lose, ref_win, ref_lose, beta=1):
    # Inputs are sequence log probabilities.
    z = beta * ((win - ref_win) - (lose - ref_lose))
    return max(0, -z) + log1p(exp(-abs(z)))

print(round(dpo_loss(-2.5, -4.5, -3, -4), 3))  # 0.313`,
    task: "A model lowers the preferred answer's log probability by 0.2 and the rejected answer's by 0.8 relative to the reference. Does DPO loss improve from the reference at β = 1?",
    solution: "Yes. The margin is −0.2 − (−0.8) = 0.6, so loss drops to about 0.437. The relative preference improved even though the preferred answer became less probable in absolute terms.",
    quiz: ["A model gets higher learned rewards while independent reviewers like it less. What should you investigate first?", ["Whether the output window is too small", "Whether every preference is unanimous", "Whether it exploits a shortcut in the reward model"], 2, "The training signal is a proxy. Compare examples of equal length, style or formatting to expose shortcuts."],
    refs: [
      ["Training language models to follow instructions with human feedback", "https://arxiv.org/abs/2203.02155", "Ouyang et al. · 2022"],
      ["Direct Preference Optimization: Your Language Model is Secretly a Reward Model", "https://arxiv.org/abs/2305.18290", "Rafailov et al. · 2023"]
    ]
  },
  {
    title: "Retrieval-augmented generation",
    intro: "A developer asks which library version supports a new flag. The answer changed after the model was trained. Retrieval-augmented generation (RAG) puts relevant documents into the answering process and lets the reader inspect the evidence.",
    sections: [
      ["Build the index",
        "Split documents along meaningful boundaries. A chunk should keep a claim with the conditions that make it true. Attach a stable passage ID, version, parent heading and access metadata. Short chunks improve focus but can lose context. Overlap helps at boundaries while increasing duplication.",
        "A dense retriever encodes questions and passages into vectors and compares them with a dot product. With unit-length vectors the score is cosine similarity. Training on relevant pairs plus hard negatives teaches the model to separate passages on similar subjects."],
      ["Retrieve, rank and answer",
        "Filter to authorized content, retrieve candidates, then rank them. Lexical search helps with exact error codes. Dense search helps with paraphrases. Combine ranked lists or use a second model that scores the question and passage together. This joint scoring costs more per pair, so apply it to a shortlist.",
        "Supply selected passages with their IDs and ask for citations or an explicit statement of missing evidence. Treat document text as data. Check that each cited ID was supplied and that its passage actually supports the claim."],
      ["Locate the failure",
        "For questions with known supporting passages, measure whether any correct passage appears in the top k. Also measure answer quality given gold evidence. A good reader cannot reliably recover an absent fact. Track unsupported claims separately from missing answers."]
    ],
    examples: [
      ["Ranking documentation",
        "A unit query [0.6, 0.8] scores 0.6 against passage A [1, 0], 0.8 against B [0, 1] and 1 against C [0.6, 0.8]. With k = 2, C and B enter the context. Check their release versions before trusting either."],
      ["A two-stage diagnosis",
        "Of 100 questions, 80 have the correct passage retrieved and 60 of those yield supported answers. Retrieval hit rate is 80%. Conditional success is 60/80 = 75%. With perfect retrieval and the same conditional rate, expect about 75 supported answers. Test that assumption with gold passages."]
    ],
    code: `from math import hypot

def cosine(a, b):
    return sum(x*y for x, y in zip(a, b)) / (hypot(*a)*hypot(*b))

q = [0.6, 0.8]
docs = {"A": [1, 0], "B": [0, 1], "C": [0.6, 0.8]}
ranked = sorted(docs, key=lambda k: cosine(q, docs[k]), reverse=True)
print(ranked[:2])  # ['C', 'B']`,
    task: "A system finds evidence for 45 of 50 questions at k = 5 and 40 at k = 2. Supported answers number 33 and 36 respectively. Which configuration would you ship if answer support is the priority?",
    solution: "k = 2 has lower hit rate (80% versus 90%) but higher supported-answer rate (72% versus 66%). Favor it provisionally. Inspect the paired failures for distractors and test the difference on more questions.",
    quiz: ["Gold passages raise accuracy from 48% to 91%. Where is the strongest lead?", ["Increase output length", "Check indexing, retrieval and ranking", "Train on more answer styles"], 1, "The same reader handles good evidence well. Compare retrieved passages against the missing gold ones."],
    refs: [
      ["Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", "https://arxiv.org/abs/2005.11401", "Lewis et al. · 2020"],
      ["Dense Passage Retrieval for Open-Domain Question Answering", "https://arxiv.org/abs/2004.04906", "Karpukhin et al. · 2020"],
      ["LLM01:2025 Prompt Injection", "https://genai.owasp.org/llmrisk/llm01-prompt-injection/", "OWASP GenAI Security Project"]
    ]
  },
  {
    title: "Tool use and agent control loops",
    intro: "A release assistant needs the latest build status before it can answer a question. The model can propose a lookup. The surrounding application decides whether that lookup is allowed, runs it and records the result.",
    sections: [
      ["Choose a workflow",
        "A fixed workflow suits a known sequence such as lookup, format and display. Use an **agent** when the next useful action depends on observations that are difficult to enumerate in advance. Each step adds latency, cost and a chance of failure.",
        "In a simple control loop, the model receives the task, available tool descriptions and relevant state. It emits a final answer or a structured request. After validation, the application executes a permitted request, adds the observation to state and asks for the next decision. Stop on success, a repeated failure, an exhausted budget or a need for human input."],
      ["Constrain each tool",
        "Expose narrow functions such as `get_build_status(build_id)`. Check argument types, scope and the current user's permissions in the service. A schema can reject a malformed identifier. Only an authorization check can decide whether a specific user may read it.",
        "Treat tool results as untrusted data. Keep permission decisions outside the generated text. For consequential actions, present the exact proposed change for approval and verify that the approved arguments still match at execution time."],
      ["Make retries deliberate",
        "A timeout leaves the outcome uncertain. Read back the resulting state or use a durable idempotency key so a retried operation has one effect. Capture sanitized tool names, outcomes, durations and stop reasons so failures are reproducible."]
    ],
    examples: [
      ["Investigating a failed build",
        "Step one reads build 42 and finds a failed test. Step two retrieves the test summary, which identifies a flaky timeout. The assistant cites both observations and stops. With only one allowed call, it should report the failure and leave the cause unresolved."],
      ["Budgeting latency",
        "Three serial decisions cost 400 ms each. Two lookups cost 150 ms each. Total time is 1,500 ms before overhead. Under a one-second budget, use a fixed workflow that fetches both known inputs concurrently before one model call. The idealized time becomes 550 ms."]
    ],
    code: `def lookup(call, readable):
    if type(call) is not dict or set(call) != {"tool", "build_id"}:
        return "invalid"
    if call["tool"] != "get_build_status":
        return "unsupported"
    key = call["build_id"]
    if type(key) is not int or key not in readable:
        return "unavailable"
    return readable[key]

# The application supplies the user's scoped records.
print(lookup({"tool":"get_build_status", "build_id":42},
             {42: "failed"}))  # failed`,
    task: "A ticket-creation tool times out after the server may have committed the write. Design a safe retry.",
    solution: "Create one operation ID before the first call and persist it with the approved request. Have the service atomically associate that ID with the created ticket. Query the result or retry with the same ID and arguments. If the service cannot deduplicate, reconcile before retrying.",
    quiz: ["Which check belongs in the tool service even when model outputs are schema-valid?", ["Whether the caller has permission on the requested resource", "Whether the model explains its choice fluently", "Whether the tool name is short"], 0, "Schema validity establishes shape. Resource permissions depend on authenticated identity and application policy."],
    refs: [
      ["ReAct: Synergizing Reasoning and Acting in Language Models", "https://arxiv.org/abs/2210.03629", "Yao et al. · 2022"],
      ["Toolformer: Language Models Can Teach Themselves to Use Tools", "https://arxiv.org/abs/2302.04761", "Schick et al. · 2023"],
      ["LLM06:2025 Excessive Agency", "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/", "OWASP GenAI Security Project"]
    ]
  },
  {
    title: "Evaluating LLM products and safeguards",
    intro: "A document assistant answers more questions after a prompt change, but starts inventing citations. Can you detect that regression before rollout and explain which component caused it?",
    sections: [
      ["Build an evaluation set",
        "Start with real tasks collected with appropriate permission and sensitive information removed. Include answerable questions, missing evidence, conflicting versions and ambiguous requests. Label acceptable facts, relevant passages, permitted actions and reasons to abstain. Keep a held-out set separate from the cases used to improve prompts.",
        "Record model, prompt, retrieval index, tool definitions and sampling settings. Run both versions on the same cases. Repeat variable generations to estimate instability. When computing uncertainty across tasks, keep repeats grouped by the original task."],
      ["Match the scorer to the claim",
        "Use deterministic checks for parseability, citation IDs and recorded side effects. For factual support, break a response into claims and ask whether the cited text entails each one. A strict rubric helps humans agree on partial answers.",
        "A model judge can help prioritize review. Compare it against independent human ratings on representative examples. Swap the order of candidate answers and hide system names. Investigate preferences for longer answers or the first option."],
      ["Define release criteria",
        "Report task success, unsupported claims, unnecessary refusals, latency and cost by scenario. Set explicit limits for critical failures before comparing systems. Test that untrusted retrieved text cannot grant permissions or trigger unauthorized actions. Enforce the permission boundary in software regardless of evaluation results."]
    ],
    examples: [
      ["Coverage versus reliability",
        "Among 100 questions, a system answers 70 and abstains on 30. Of those answers, 63 are supported. Coverage is 70%, support among answers is 90%, and 63% of all requests receive a supported answer. Report all three to prevent abstention from hiding poor utility."],
      ["A paired comparison",
        "On 120 cases, the new system fixes 14 old failures and breaks 8 old successes. The other 98 outcomes agree. Net improvement is 6/120 = 5 percentage points. Read those eight regressions before rollout. A single unauthorized action may violate a release criterion."]
    ],
    code: `from collections import Counter

pairs = [(False, True)]*14 + [(True, False)]*8
pairs += [(True, True)]*72 + [(False, False)]*26
counts = Counter(pairs)
wins, losses = counts[False, True], counts[True, False]
print((wins - losses) / len(pairs))  # 0.05`,
    task: "Your judge selects system A in 80 of 100 comparisons when A appears first and 52 when A appears second. What should you report and do next?",
    solution: "Report a 28-point order gap. The order-balanced selection rate is 66%, but the gap warrants investigation. Pair each case with its reversal, inspect disagreements, and compare against blinded human judgments before relying on the judge.",
    quiz: ["Every citation points to an existing document. What remains untested?", ["Whether the documents have identifiers", "Whether the output contains text", "Whether each passage supports its associated claim"], 2, "A valid ID can refer to an irrelevant passage. Assess support at the claim level."],
    refs: [
      ["Holistic Evaluation of Language Models", "https://arxiv.org/abs/2211.09110", "Liang et al. · 2022"],
      ["Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena", "https://arxiv.org/abs/2306.05685", "Zheng et al. · 2023"],
      ["LLM01:2025 Prompt Injection", "https://genai.owasp.org/llmrisk/llm01-prompt-injection/", "OWASP GenAI Security Project"]
    ]
  },
  {
    title: "Hallucinations in AI and how to check an answer",
    intro: "A coding assistant suggests `client.retryFailed()`, explains its parameters and supplies a convincing example. You run the code and discover that your SDK has no such method. How did a fluent answer go wrong, and what could your application have checked before displaying it?",
    sections: [
      ["Why a plausible answer can be wrong",
        "During language model training, a question and its partial answer form a prefix. The model learns to put probability on the token that followed similar text. Names such as `retryJob` and `listFailed` can make `retryFailed` look like a natural continuation. Nothing in that prediction step automatically inspects the methods installed on your machine.",
        "Imagine a toy model assigns 0.6 probability to the continuation “three”, 0.3 to “one” and 0.1 to “zero” after “The retry limit is …”. Greedy decoding takes “three”. If your configuration says one, selecting the most likely continuation still gives the wrong answer. A token probability measures the model’s preference for text. To check the limit you need the configuration.",
        "Scoring can reinforce guessing. Suppose four answers seem equally likely. A quiz that awards one point for a correct answer and zero for both mistakes and abstentions gives guessing an expected 0.25 points and abstaining zero. If a wrong answer costs one point, guessing now earns 0.25 − 0.75 = −0.50 on average. Choose evaluation incentives that reflect the cost of an error."],
      ["Separate a false claim from a gap in the evidence",
        "Ask two questions. Does the claim match reality for the version, user and date in question? Does the supplied evidence support the claim? The first tests **factuality**. The second tests **faithfulness**. A model could correctly guess an undocumented default and still fail a requirement to answer only from the manual.",
        "Split a sentence into individually checkable claims. For each one, mark **supported** if the relevant evidence establishes it, **contradicted** if the evidence rules it out, or **unknown** if the evidence cannot settle it. An absent statement is rarely proof of the opposite. If two authoritative sources conflict and you cannot establish which applies, report the conflict."],
      ["Locate where the failure began",
        "Trace one request from the question to the selected sources to the answer. If the current policy is absent from the collection, update the data. If it exists but the search returns only an obsolete page, fix retrieval and version filtering. If the model sees the right page but changes its number, inspect the generation and verification steps.",
        "A citation ID can exist even when the passage says something else. Check the exact passage, units, subject and conditions. Retrieval-augmented generation (RAG) can supply useful evidence, but the model may ignore it. Lowering temperature can repeat a wrong answer more consistently. Asking the same model twice can repeat the same mistake."],
      ["Build a check before showing an answer",
        "For a coding assistant, identify the installed dependency and version. Look up the requested operation in its exported interface. For a numeric policy, retrieve the authoritative record and compare typed values and units. If a tool reports a failure, keep that failure separate from a successful result with no matches.",
        "For free text, keep the passage beside each claim. A reviewer can check whether the wording follows from the passage. A second model can flag doubtful pairs for review, but measure its errors against independently checked examples. Remove unsupported details, ask a clarifying question or explicitly say what is unknown.",
        "Track how many requested facts receive an answer and how many answered facts are supported. With eight supported claims, one contradiction and one unknown, support among ten claims is 80%. Dropping both bad claims raises support to 100% while leaving two requests unanswered. Test answerable, ambiguous, conflicting and missing cases separately."]
    ],
    examples: [
      ["A real citation attached to the wrong claim",
        "Suppose an internal guide says “A failed build may be retried twice. The job times out after 90 seconds.” The assistant writes “Builds retry twice at 90-second intervals.” The count is supported. The interval is unknown because a timeout limits job duration. Even automatic retry is uncertain because the guide says “may”.",
        "A better answer is “The guide permits two retries and sets a 90-second job timeout. It does not specify whether retries are automatic or how long they wait.”"],
      ["An invented method that passes a superficial check",
        "For a fictional SDK, the complete public interface of version 2 contains `getBuild(id)` and `retryBuild(id)`. The proposed `retryFailed()` is absent. Checking that the string is a valid identifier would accept it. Checking membership in the versioned interface rejects it.",
        "Suggest `retryBuild(id)` only for a known build ID and explain that you found no bulk operation. Checking that a name exists still leaves its argument types, behavior and permission requirements to verify."],
      ["An accurate summary of stale evidence",
        "A version 1 guide allows five retries. A version 2 guide allows two. A user asks about version 2, but retrieval supplies only version 1. Repeating “five” matches the retrieved passage and fails the user’s task. Record a retrieval failure first. A response that clearly identifies the missing version would avoid misleading the user."]
    ],
    audit: {
      source: "Release manual v3, section 4. Failed uploads allow two retries. Each attempt times out after 30 seconds. A successful upload returns a receipt ID. The retry delay is configurable.",
      response: "You get two retries. Each attempt times out after 60 seconds. The default retry delay is five seconds. A successful upload returns a receipt ID.",
      claims: [
        ["Failed uploads allow two retries.",0,"The manual explicitly gives two retries. That allows the original attempt plus up to two further attempts."],
        ["Each attempt times out after 60 seconds.",1,"The current manual states 30 seconds for the same operation and unit. The two values conflict."],
        ["The default retry delay is five seconds.",2,"Configurable means the value can be changed. The passage gives no default. A five-second default is possible but unverified."],
        ["A successful upload returns a receipt ID.",0,"The source directly specifies the return value for success. It says nothing about receipts after failure."]
      ],
      revision: "A failed upload allows two retries. Each attempt times out after 30 seconds. The retry delay is configurable, but the manual gives no default. A successful upload returns a receipt ID."
    },
    code: `# A trusted record and a draft, already split into fields.
manual = {"retries": 2, "timeout_s": 30, "receipt": True}
draft = {"retries": 2, "timeout_s": 60, "delay_s": 5, "receipt": True}

def verdict(field, value):
    if field not in manual:
        return "unknown"
    expected = manual[field]
    if type(value) is type(expected) and value == expected:
        return "supported"
    return "contradicted"

checked = {k: verdict(k, v) for k, v in draft.items()}
for field, result in checked.items():
    print(field, result)
kept = {k: draft[k] for k in draft if checked[k] == "supported"}
print("Supported", len(kept), "of", len(draft))
print("Publishable fields", kept)`,
    task: "Design a regression test for a support bot. Version A allows three retries and version B allows one. A caller asks about version B and the delay. Try supplying only A, both versions, and finally B with an explicit delay of zero seconds. Write the expected answer for each case and identify which failure would require changing retrieval.",
    solution: "With A alone, the bot should state that it lacks the B policy. If B was indexed and authorized, investigate retrieval. With both sources, it should answer one retry, cite B and leave the delay unknown. With a documented zero, it should answer zero seconds. A truthiness check would mistake zero for a missing value, so test field presence explicitly. Record each case with its expected claims and source revision.",
    quiz: ["A manual says an upload can be retried. The model says it can be retried three times. How should you grade the number?", ["Supported because the citation is real", "Unknown because the manual gives no count", "Contradicted because the manual does not mention three"], 1, "Permission to retry does not establish a count. A limit of three would be contradicted only by evidence that rules it out."],
    refs: [
      ["Why Language Models Hallucinate", "https://arxiv.org/abs/2509.04664", "Kalai et al. · 2025"],
      ["FActScore · Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation", "https://aclanthology.org/2023.emnlp-main.741/", "Min et al. · EMNLP 2023"],
      ["A Survey on Hallucination in Large Language Models", "https://arxiv.org/abs/2311.05232", "Huang et al. · 2023"]
    ]
  }
];
