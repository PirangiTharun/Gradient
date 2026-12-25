Object.assign(window.guides, {
  "moe": {
    "title": "Mixture of experts (MoE)",
    "subtitle": "Trace a token through a sparse router and measure expert overload.",
    "intro": "A model can store many more weights than it uses for one token. A sparse mixture-of-experts layer replaces a single feed-forward block with several expert networks and a router that chooses a small subset for each token.",
    "flow": [
      "Token state",
      "Router logits",
      "Top-k experts",
      "Weighted output"
    ],
    "mechanics": [
      "The router projects a hidden vector to one score per expert. A common variant selects the top k and renormalizes their softmax weights. Each selected feed-forward network sees the same token state. Combine their output vectors by a weighted sum. Attention and the surrounding residual connections still do work.",
      "Let E be the number of experts, N the tokens in the routing group and k the choices per token. A simple capacity rule allocates ceil(capacity factor × N × k / E) slots per expert. Counts can be uneven. Overloaded implementations may drop assignments, route elsewhere or dynamically process the extra work.",
      "A router can collapse onto a few experts. Some training methods add a balancing loss using assignment frequencies and router probabilities. Equal traffic alone does not prove useful specialization. Monitor task quality and communication between devices as well."
    ],
    "setup": [
      "Run both calculations in Python 3.11+ with no dependencies. Expert outputs are scalars here so the weighted addition is visible.",
      "Use identical token batches for comparisons. Distinguish total stored parameters from those activated per token."
    ],
    "examples": [
      {
        "title": "Route one token",
        "body": "Apply a numerically stable softmax over only the two winning logits. Expert 0 returns 10 and expert 2 returns 4.",
        "lang": "Python",
        "code": "from math import exp\nlogits, outputs = [3, 0, 2], [10, 99, 4]\nids = sorted(range(3), key=logits.__getitem__, reverse=True)[:2]\nweights = [exp(logits[i]-max(logits)) for i in ids]\nprint(ids, round(sum(w*outputs[i] for i,w in zip(ids,weights))/sum(weights), 2))",
        "result": "Experts 0 and 2 contribute about 73% and 27%. The result is 8.39. The unused expert’s value of 99 never enters the sum."
      },
      {
        "title": "Count excess assignments",
        "body": "Eight tokens choose one of four experts. The batch fits globally but one expert gets most of the traffic.",
        "lang": "Python",
        "code": "from math import ceil\nloads = [5, 1, 1, 1]\nfor factor in (1, 1.5, 2.5):\n    cap = ceil(factor*sum(loads)/len(loads))\n    print(cap, sum(max(n-cap,0) for n in loads))",
        "result": "At capacities 2, 3 and 5 there are 3, 2 and 0 excess assignments. Spare capacity on another device may be unusable."
      }
    ],
    "project": {
      "title": "Profile a sparse router",
      "steps": [
        "Generate 100 sets of four logits. Route once with no bias and once after adding 2 to expert zero.",
        "Measure max-to-mean load, excess assignments and active experts for k equal to one and two.",
        "Sweep three capacity factors. Draw a memory versus overflow curve and document the fallback behavior you assumed."
      ],
      "check": "Counts sum to N × k. Each token’s combined weights sum to one before overflow. The report distinguishes dropped assignments from entirely dropped tokens."
    },
    "compare": "Compare a sparse and dense model at matched quality and realistic batch sizes. Sparse routing can save arithmetic while increasing communication.",
    "cost": "All experts must be available somewhere. Weight residency, token dispatch and the busiest device can dominate latency.",
    "pitfall": "A high average utilization can hide a straggler. Log a load histogram per layer and inspect tail latency under actual mixtures of prompts.",
    "quiz": [
      "Four experts process eight tokens with top-two routing. How many assignments are requested?",
      [
        "8",
        "16",
        "32"
      ],
      1,
      "Each token creates two assignments before capacity checks."
    ],
    "refs": [
      [
        "Switch Transformers",
        "https://jmlr.org/papers/v23/21-0998.html",
        "Fedus et al."
      ],
      [
        "Mixtral of Experts",
        "https://arxiv.org/abs/2401.04088",
        "Jiang et al."
      ]
    ]
  },
  "distillation": {
    "title": "Knowledge distillation",
    "subtitle": "Train a smaller student using a larger teacher’s output distribution.",
    "intro": "Two classifiers both say “bug”, yet one assigns almost as much probability to “incident”. Soft targets preserve this information about alternatives. A student can use it to learn distinctions absent from a single class label.",
    "flow": [
      "Teacher logits",
      "Temperature",
      "Student loss",
      "Held-out checks"
    ],
    "mechanics": [
      "For logit vector z and positive temperature T, compute softmax(z/T). Raising T spreads mass across alternatives without changing their order. Freeze the teacher. Use the same class ordering and preprocessing on both sides.",
      "A common objective mixes ordinary cross-entropy on true labels with KL(teacher || student) at temperature T. Scale the soft term by T squared to offset shrinking gradients at higher temperatures. This makes the weight easier to tune across temperatures. It does not guarantee the best mixture.",
      "For language models with different tokenizers, logits may refer to incompatible events. An alternative is sequence distillation, training on reviewed teacher completions. It loses the full distribution and can reproduce teacher mistakes. Check usage rights before collecting targets."
    ],
    "setup": [
      "Use Python 3.11+. The examples implement softmax and KL directly without model downloads.",
      "Keep a teacher, a student trained only on labels and a distilled student as separate baselines. Reserve independent labels for evaluation."
    ],
    "examples": [
      {
        "title": "Soften a confident teacher",
        "body": "Compare probability mass left for plausible alternatives on a three-class task.",
        "lang": "Python",
        "code": "from math import exp\nz = [6, 3, 0]\nfor t in (1, 3):\n    weights = [exp((v-max(z))/t) for v in z]\n    print([round(w/sum(weights),3) for w in weights])",
        "result": "The top probability falls from about 0.950 to 0.665. The second class receives about 0.245 at temperature three."
      },
      {
        "title": "Check the direction of KL",
        "body": "Assume the following distributions have already been softened. Keep teacher probabilities as the averaging measure.",
        "lang": "Python",
        "code": "from math import log\np, q = [.7,.2,.1], [.5,.4,.1]\ndef kl(a,b):\n    return sum(x*log(x/y) for x,y in zip(a,b))\nprint(round(kl(p,q),4), round(kl(q,p),4), kl(p,p))",
        "result": "The forward and reverse divergences differ. A perfectly matched student has zero soft loss even when both models predict the wrong class."
      }
    ],
    "project": {
      "title": "Compare two student training targets",
      "steps": [
        "Create a three-class dataset with a deliberately ambiguous region. Fit a teacher and store its probabilities on training rows only.",
        "Train a linear student once on hard labels and once on a weighted mix of hard labels and teacher probabilities at T=1. Keep optimization steps identical.",
        "Evaluate accuracy, log loss, per-class recall, model bytes and latency. Repeat after introducing a systematic teacher mistake."
      ],
      "check": "Your report compares three models on untouched labels and identifies whether the student inherited a teacher error."
    },
    "compare": "Use distillation when you can train a smaller architecture. Quantization changes the numerical representation of a model and can be combined with distillation.",
    "cost": "A full vocabulary of teacher logits per token is expensive to store. Cache only what training needs and account for the cost of producing teacher outputs.",
    "pitfall": "When training diverges, check class alignment and the reduction used in the KL loss. Compare distributions for a single identical example before batching.",
    "quiz": [
      "Why retain ground-truth labels?",
      [
        "They reveal teacher errors",
        "They force the same tokenizer",
        "They eliminate all uncertainty"
      ],
      0,
      "The student can match the teacher perfectly and inherit its mistakes. Independent labels anchor evaluation."
    ],
    "refs": [
      [
        "Distilling the Knowledge in a Neural Network",
        "https://arxiv.org/abs/1503.02531",
        "Hinton et al."
      ],
      [
        "Knowledge distillation tutorial",
        "https://docs.pytorch.org/tutorials/beginner/knowledge_distillation_tutorial.html",
        "PyTorch"
      ]
    ]
  },
  "multimodal": {
    "title": "Multimodal AI and speech recognition",
    "subtitle": "Connect image patches, speech features and text tokens to a shared model.",
    "intro": "A bug report arrives as a screenshot and a spoken description. A useful assistant must preserve which evidence came from pixels, which came from a transcript and which facts a user actually confirmed.",
    "flow": [
      "Input modality",
      "Encoder",
      "Alignment",
      "Text decoder"
    ],
    "mechanics": [
      "A vision encoder can turn patches into feature vectors. A learned projector maps these into the decoder’s embedding space, or cross-attention can read them separately. Contrastive training brings matching image and text representations together. Instruction tuning teaches how to answer requests conditioned on that evidence.",
      "Automatic speech recognition systems such as Whisper transform a waveform into time-frequency features such as a log-Mel spectrogram. An encoder models the sequence and a decoder predicts tokens conditioned on it. Sample rate, language and segmentation all affect the input. A plausible transcript can still contain an incorrect identifier.",
      "Measure word error rate (WER) as substitutions plus deletions plus insertions divided by reference words. Use a consistent normalization policy. For software tasks also measure exact error-code recall because a single altered digit can matter more than several filler words."
    ],
    "setup": [
      "Use Python 3.11+. These examples work from shapes and synthetic transcripts, with no recording or model download.",
      "Keep separate references for visual fields, transcript words and the final task. Evaluate them before fusing inputs."
    ],
    "examples": [
      {
        "title": "Estimate visual sequence length",
        "body": "Assume a square image, non-overlapping 16-pixel patches, no pooling and one decoder position per patch.",
        "lang": "Python",
        "code": "for side in (224,448):\n    positions = (side//16)**2\n    print(side, positions, positions+128)",
        "result": "Doubling the side quadruples patch count from 196 to 784. With 128 text tokens the second input uses 912 positions before other special tokens."
      },
      {
        "title": "Measure a one-word failure",
        "body": "Compute edit distance over normalized words using a rolling dynamic-programming row.",
        "lang": "Python",
        "code": "def wer(ref, hyp):\n    a,b = ref.lower().split(),hyp.lower().split()\n    if not a: return None\n    d = list(range(len(b)+1))\n    for i,x in enumerate(a,1):\n        row = [i]\n        for j,y in enumerate(b,1):\n            row.append(min(row[-1]+1,d[j]+1,d[j-1]+(x!=y)))\n        d = row\n    return d[-1]/len(a)\nprint(wer(\"retry build e42 now\",\"retry build e24 now\"))",
        "result": "WER is 0.25 while exact error-code accuracy is zero. Keep the disputed identifier visible for review."
      }
    ],
    "project": {
      "title": "Evaluate a multimodal bug-report parser",
      "steps": [
        "Create six synthetic records with screenshot text, transcript hypotheses and human-verified identifiers. Include missing and conflicting evidence.",
        "Build text-only, visual-only and combined extraction rules. Record a source field with every value and abstain when the two identifiers disagree.",
        "Calculate WER, exact code match, abstention rate and incorrect auto-routes. Test a doubled image resolution budget separately."
      ],
      "check": "Conflicting IDs always require review. Report accuracy and coverage together, and retain the original evidence for each test failure."
    },
    "compare": "Use a dedicated speech recognizer when timestamps and WER are central. Compare a joint model when a question depends on layout and language together.",
    "cost": "Image resizing, frame sampling and audio segmentation affect cost and quality. Inspect small text and speech near boundaries after preprocessing.",
    "pitfall": "A lower average WER can hide worse code recognition. Break out identifiers and rare terms and never infer missing digits from a familiar pattern.",
    "quiz": [
      "What happens to the number of square patches when both image dimensions double at fixed patch size?",
      [
        "It stays fixed",
        "It doubles",
        "It quadruples"
      ],
      2,
      "There are twice as many rows and twice as many columns of patches."
    ],
    "refs": [
      [
        "Automatic speech recognition",
        "https://huggingface.co/learn/audio-course/en/chapter5/introduction",
        "Hugging Face"
      ],
      [
        "Whisper and its training approach",
        "https://github.com/openai/whisper",
        "OpenAI"
      ],
      [
        "Visual Instruction Tuning",
        "https://arxiv.org/abs/2304.08485",
        "Liu et al."
      ]
    ]
  },
  "reasoning": {
    "title": "Reasoning models and test-time compute",
    "subtitle": "Compare voting with independent verification under a bounded budget.",
    "intro": "A code assistant can spend extra inference time exploring alternatives. More attempts help only if a selection rule can recognize a better answer. Measure the quality of the chosen result separately from the best result anywhere in the sample.",
    "flow": [
      "Task",
      "Candidates",
      "Verifier",
      "Decision"
    ],
    "mechanics": [
      "A reasoning model may spend additional computation before producing a visible response. At the application layer, parallel sampling generates multiple candidates. Sequential refinement feeds back a critique or test result. Both consume time and tokens. Judge observable answers and evidence.",
      "For independent draws with constant success probability p, the chance that at least one of k attempts works is 1−(1−p)^k. Shared blind spots make independence optimistic. An oracle that always finds a correct candidate provides an upper bound on what selection can achieve for that pool.",
      "Majority voting assumes frequent answers tend to be right. A deterministic verifier can check a constraint instead. Protect a final evaluation set from the selection loop. Repeatedly optimizing against the same tests can select an answer that exploits their omissions."
    ],
    "setup": [
      "Use Python 3.11+. Start with candidate values instead of executing generated programs.",
      "Fix a task, scoring rule, number of calls and stop condition. Use a held-out check that the selection procedure cannot inspect."
    ],
    "examples": [
      {
        "title": "Calculate the oracle ceiling",
        "body": "Assume each independent attempt solves 30% of tasks. Compare the marginal gain of extra samples.",
        "lang": "Python",
        "code": "for k in (1,2,4,8):\n    print(k, round(1-(1-0.30)**k,3))",
        "result": "At four attempts the chance of at least one success is about 0.760. This is not a promise of 76% selected-answer accuracy."
      },
      {
        "title": "Verify a proposed batch size",
        "body": "Find the smallest integer batch count that can process 101 requests in groups of ten. Test feasibility and minimality.",
        "lang": "Python",
        "code": "from collections import Counter\nanswers = [10, 10, 11, 12, 10]\nvote = Counter(answers).most_common(1)[0][0]\nvalid = [n for n in answers if 10*(n-1) < 101 <= 10*n]\nprint(vote, valid)",
        "result": "The majority chooses 10. The independent constraint accepts 11 alone. A feasibility-only verifier would also admit 12."
      }
    ],
    "project": {
      "title": "Benchmark a bounded candidate selector",
      "steps": [
        "Construct 20 small scheduling tasks with boundary cases. Generate four candidate answers each, including a shared off-by-one mistake.",
        "Compare the first answer, majority vote, constraint-based selection and the best available answer. Count calls and verifier work.",
        "Withhold a set of capacity limits. Test a malformed result and a pool with no valid answer."
      ],
      "check": "The selector abstains on an invalid pool. Your report separates candidate coverage, selected accuracy, cost per success and latency."
    },
    "compare": "Use a verifier when requirements have executable invariants. Use independent review for subjective work. A longer answer alone carries little evidence.",
    "cost": "Parallel sampling trades additional demand for lower wall-clock time. Cap both calls and total generated tokens, including any billable reasoning tokens.",
    "pitfall": "If all candidates agree on the same wrong answer, vary the evidence or decomposition and check the input. Repeated sampling cannot repair a false premise.",
    "quiz": [
      "Every pool contains a correct answer, yet the product often fails. Where should you look first?",
      [
        "Storage capacity",
        "Selection and verification",
        "Prompt length alone"
      ],
      1,
      "High candidate coverage with low selected accuracy identifies a selection gap."
    ],
    "refs": [
      [
        "Scaling LLM test-time compute",
        "https://arxiv.org/abs/2408.03314",
        "Snell et al."
      ],
      [
        "Training verifiers to solve math word problems",
        "https://arxiv.org/abs/2110.14168",
        "Cobbe et al."
      ]
    ]
  }
})
