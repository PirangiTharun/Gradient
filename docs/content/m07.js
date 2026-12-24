window.course[7] = [
  {
    title: "Tokenization and subword vocabularies",
    intro: "A user pastes a stack trace containing a function name your model has never seen. How can a fixed vocabulary represent that new name? The tokenizer decides which distinctions survive and how much context the text consumes.",
    sections: [
      ["Choose units the model can reuse",
       "A **tokenizer** converts text into a sequence of integer IDs. Whole words keep common phrases short but require a huge vocabulary and a fallback for new spellings. Characters reuse a compact inventory but produce longer sequences. Subwords give frequent patterns short encodings while leaving rare spellings decomposable.",
       "A typical pipeline normalizes text, splits it into initial units, segments those units, maps pieces to IDs and inserts any special tokens. Each step is model-specific. Lowercasing or collapsing whitespace may be acceptable for a search index and destructive for case-sensitive code."],
      ["Learn byte-pair encoding",
       "In a simple byte-pair encoding (BPE) trainer, start with sequences of individual symbols. Count adjacent pairs across the training corpus, respecting any boundaries. Replace nonoverlapping occurrences of the most frequent pair with one new symbol. Repeat until reaching the vocabulary budget.",
       "At inference, replay the learned merge priorities. A byte-level base alphabet can represent any UTF-8 input if preprocessing preserves the original bytes. Some tokens can cover just part of one character, so a streaming decoder may need to buffer bytes."],
      ["Connect length to cost",
       "The tokenizer and the embedding table form a contract. The same ID can mean entirely different pieces in another vocabulary. Changing one side generally requires further training. Track tokens per document across languages and code types. A larger vocabulary can shorten a sequence but expands the embedding table and the usual full-vocabulary prediction layer."]
    ],
    examples: [
      ["Learn two merges", "Take three copies of “low” and two of “lot” with word boundaries fixed. The pair l,o occurs five times, o,w occurs three times and o,t twice. Merge l,o first. Next merge lo,w. With only those two merges, “low” takes one token and “lot” takes two, lo and t."],
      ["Budget a code review", "A context limit of 4,096 tokens includes 600 tokens of instructions and conversation, 96 of message formatting and 800 reserved for output. That leaves 2,600 input tokens. A 3,100-token diff exceeds the budget by 500. Split at function boundaries and count again after formatting."]
    ],
    code: `from collections import Counter

def merge(parts, pair):
    out, i = [], 0
    while i < len(parts):
        if tuple(parts[i:i+2]) == pair:
            out.append("".join(pair))
            i += 2
        else:
            out.append(parts[i])
            i += 1
    return out

words = [list(w) for w in ["low"]*3 + ["lot"]*2]
for _ in range(2):
    counts = Counter(p for w in words for p in zip(w, w[1:]))
    pair = counts.most_common(1)[0][0]
    words = [merge(w, pair) for w in words]
print(words[0], words[-1])  # ['low'] ['lo', 't']`,
    task: "With merge priorities a+b first and b+c second, encode “abc”. Explain why the tokenizer needs the merge order as well as the list of pieces.",
    solution: "The first merge produces [ab, c]. There is no standalone b left for the second merge. Reversing priorities would produce [a, bc]. Both sequences use valid vocabulary entries but feed different IDs to the model.",
    quiz: ["Two tokenizers have the same vocabulary size. Can their token IDs be exchanged safely?", ["Yes, if they both use BPE", "Yes, if the input is ASCII", "Only after checking that their tokenization and ID mappings agree"], 2, "The embedding table indexes the specific IDs learned during training. Equal size gives no guarantee about the contents of each row."],
    refs: [["Neural Machine Translation of Rare Words with Subword Units", "https://aclanthology.org/P16-1162/", "Sennrich, Haddow & Birch · 2016"], ["SentencePiece", "https://aclanthology.org/D18-2012/", "Kudo & Richardson · 2018"]]
  },
  {
    title: "Embeddings and semantic similarity",
    intro: "The IDs for “timeout” and “deadline” might differ by thousands. That gap tells us nothing about their meanings. An embedding learns a geometry in which a model can use evidence from one context to make predictions in another.",
    sections: [
      ["Look up a trainable vector",
       "For a vocabulary with V tokens, store an **embedding** matrix with V rows and d columns. Looking up token i returns row i. This is equivalent to multiplying a one-hot indicator by the matrix, but indexing avoids constructing a mostly empty vector. A gradient through the lookup updates the rows selected by the input.",
       "A static embedding gives “port” the same vector in “TCP port” and “port of entry”. Later layers in a contextual model combine the vector with surrounding words, so the resulting hidden states can separate those senses."],
      ["Learn from context",
       "In the skip-gram model, use a center token’s input vector u to predict nearby tokens represented by output vectors v. Negative sampling trains a binary distinction between observed pairs and sampled alternatives. For one observed pair and k noise samples, minimize",
       "=−log σ(u · v₊) − Σᵢ log σ(−u · vᵢ)",
       "The sigmoid σ maps a score to a number between zero and one. Training tends to increase the score of a real pair and decrease scores of sampled pairs. The noise distribution and context window shape the associations the embeddings capture."],
      ["Select a comparison rule",
       "Cosine similarity divides the dot product by both vector lengths, comparing directions. Raw dot products also depend on magnitudes. Match the comparison to the training objective. Nearby vectors may reflect similar usage even for opposites like “enable” and “disable”. Test with hard counterexamples before using similarity to trigger actions."]
    ],
    examples: [
      ["Rank two incident notes", "For query q = [3, 4], note A = [6, 8] and note B = [0, 20], dot products are 50 and 80. Cosines are 50 / (5 × 10) = 1 and 80 / (5 × 20) = 0.8. Normalizing reverses the ranking."],
      ["Follow one learning signal", "An observed pair with dot product zero gives σ(0) = 0.5. Its positive loss term is about 0.693. The derivative with respect to its score is σ(0) − 1 = −0.5, so a descent step increases that score. A noise pair at the same score has derivative +0.5."]
    ],
    code: `from math import sqrt

def dot(a, b):
    return sum(x*y for x, y in zip(a, b))

def cosine(a, b):
    denominator = sqrt(dot(a, a) * dot(b, b))
    if not denominator:
        raise ValueError("Zero vector has no direction")
    return dot(a, b) / denominator

for note in ([6, 8], [0, 20]):
    print(dot([3, 4], note), cosine([3, 4], note))
# 50 1.0
# 80 0.8`,
    task: "A model has 32,000 tokens and 768 features per embedding. Find the embedding parameter count and its storage at two bytes per number. What would tying the output weight table save?",
    solution: "The table contains 24,576,000 parameters and takes 49,152,000 bytes, or 46.875 MiB. Sharing it with a compatible output projection saves one table of the same size. This estimate excludes gradients, optimizer state and any output biases.",
    quiz: ["Why can antonyms have similar static embeddings?", ["They often occur with similar neighboring words", "Their numeric IDs must be adjacent", "Negative sampling forces their vectors to be identical"], 0, "Distributional learning captures usage. In “please enable logging” and “please disable logging”, the surrounding words are identical."],
    refs: [["Efficient Estimation of Word Representations in Vector Space", "https://arxiv.org/abs/1301.3781", "Mikolov et al. · 2013"], ["Distributed Representations of Words and Phrases and their Compositionality", "https://arxiv.org/abs/1310.4546", "Mikolov et al. · 2013"]]
  },
  {
    title: "Recurrent networks and sequence memory",
    intro: "A service receives a stream of events and must update a prediction after each event. A recurrent neural network carries a small state forward, so processing one more event requires no replay of the entire stream.",
    sections: [
      ["Use the same update at every step",
       "Given an input vector xₜ and previous hidden state hₜ₋₁, a simple **recurrent neural network** (RNN) computes",
       "=hₜ = tanh(Wₓ xₜ + Wₕ hₜ₋₁ + b)",
       "The matrices and bias are shared across time. A classifier can read every state for event labeling or only the final state for sequence classification. An encoder–decoder model can hand its final state to a second recurrent network that generates an output sequence."],
      ["Trace a gradient through time",
       "Unroll the recurrence into a chain and differentiate the loss backward through that chain. Each occurrence of a shared weight contributes to its gradient. The derivative reaching an early state contains products of the intervening state derivatives. Repeated contraction can erase the signal, while repeated expansion can make training unstable.",
       "Gradient norm clipping scales down large gradients. Truncated backpropagation limits memory by stopping differentiation at chunk boundaries, even if the numerical state still carries over. This also limits how far a later error can assign credit."],
      ["Add gates to memory",
       "A long short-term memory network (LSTM) has a separate cell state. A forget gate f decides how much to retain and an input gate i controls how much candidate information g to write. The operations below are elementwise.",
       "=cₜ = fₜ ⊙ cₜ₋₁ + iₜ ⊙ gₜ",
       "An output gate controls what part of the transformed cell becomes visible. A gated recurrent unit (GRU) combines related ideas in a single state. Both still depend on earlier time steps, which limits parallel processing within one sequence."]
    ],
    examples: [
      ["Quantify fading memory", "Suppose each local scalar derivative is 0.8. After 20 steps the product is about 0.0115. At 1.2 per step it becomes about 38.3. Small differences in the repeated update can radically change the signal reaching the start."],
      ["Update an LSTM cell", "Take previous memory 0.6, forget gate 0.9, input gate 0.2 and candidate −0.5. The retained part is 0.54 and the write is −0.1. The new memory is 0.44. Closing the input gate would leave 0.54."]
    ],
    code: `from math import tanh

def read(events):
    h = 0.
    for event in events:
        h = tanh(.8 * h + event)
    return h

print(round(read([1, 0, 0]), 3))  # earlier signal fades
print(round(read([0, 0, 1]), 3))  # 0.762
print(round(.8**20, 4))           # 0.0115`,
    task: "A gradient vector is [6, 8]. Clip its Euclidean norm to 2. Would this repair a gradient that had already shrunk to near zero?",
    solution: "The norm is 10, so multiply both entries by 2 / 10. The result [1.2, 1.6] preserves direction and has norm 2. A small gradient passes unchanged through clipping. Improving long-range credit assignment requires a change such as a gated memory path.",
    quiz: ["A streaming classifier interleaves events from different users. What should happen to its hidden state?", ["Share one state across the entire batch forever", "Store a separate state for each independent stream", "Reset after every event regardless of context"], 1, "A state summarizes a specific history. Sharing it mixes unrelated histories, while unconditional resets lose sequence information."],
    refs: [["Sequence to Sequence Learning with Neural Networks", "https://arxiv.org/abs/1409.3215", "Sutskever, Vinyals & Le · 2014"], ["Learning Phrase Representations using RNN Encoder–Decoder", "https://arxiv.org/abs/1406.1078", "Cho et al. · 2014"], ["On the difficulty of training recurrent neural networks", "https://proceedings.mlr.press/v28/pascanu13.html", "Pascanu, Mikolov & Bengio · 2013"]]
  },
  {
    title: "Attention from first principles",
    intro: "Suppose the phrase “the patch fixed the bug because it changed the parser” reaches the word “it”. How can a model draw on earlier words selectively? Attention computes a weighted read from a set of candidate representations.",
    sections: [
      ["Separate matching from content",
       "A **query** describes the information sought. A **key** describes each candidate for matching. A **value** holds the information to retrieve. Learned projections produce these vectors. In self-attention all three come from the same sequence. In cross-attention the query comes from one sequence and keys and values come from another.",
       "With N query positions, M candidate positions and key width d, the query matrix Q is N × d and K is M × d. V has M rows and can have a different width. The N × M table QKᵀ contains one match score per pair."],
      ["Scale, mask and normalize",
       "=Attention(Q, K, V) = softmax(QKᵀ / √d + mask) V",
       "When each query and key coordinate is independent with mean zero and variance one, a dot product has variance d. Scaling by √d helps keep scores from pushing softmax into an excessively peaked regime as width grows. Softmax exponentiates and normalizes each row independently.",
       "A causal mask adds negative infinity at future positions before normalization. Those positions receive zero probability. Ensure every processed query has at least one valid key, or handle fully masked rows explicitly."],
      ["Follow the weighted read",
       "The matrix product with V forms a weighted sum of value vectors per query. Each head learns its own projections. The model concatenates head outputs and mixes them through a learned projection. Inspecting weights can help catch mask errors, but a large weight alone cannot establish how a token caused a prediction. Values, other heads and downstream layers also contribute."]
    ],
    examples: [
      ["Compute a single head", "Use query [2, 0], keys [1, 0] and [0, 1], and scalar values 10 and 2. Scaled scores are √2 and 0. Softmax weights are about 0.804 and 0.196. The read is 0.804 × 10 + 0.196 × 2 ≈ 8.44."],
      ["Remove a future leak", "At the second position of a three-token sequence, suppose all logits equal zero. With no mask the weights are one third each. A causal mask gives [0.5, 0.5, 0]. Values [2, 4, 30] now yield 3 instead of 12. The model cannot use the third value to predict that same token."]
    ],
    code: `from math import exp, sqrt

def attend(query, keys, values):
    scores = [sum(a*b for a, b in zip(query, k))
              / sqrt(len(query)) for k in keys]
    peak = max(scores)
    weights = [exp(s - peak) for s in scores]
    return sum(w*v for w, v in zip(weights, values)) / sum(weights)

print(round(attend([2, 0], [[1, 0], [0, 1]], [10, 2]), 2))
# 8.44`,
    task: "One head receives four queries of width 16, six keys of width 16 and six values of width 24. Derive the shapes of the score and output matrices. What scale applies?",
    solution: "Multiplying a 4 × 16 matrix by a 16 × 6 matrix gives 4 × 6 scores. Divide by √16 = 4. Row normalization preserves shape. Multiplying by the 6 × 24 value matrix gives four output vectors of width 24.",
    quiz: ["Why does a causal mask usually use negative infinity instead of zero?", ["Zero removes the matching value vector", "Negative infinity increases the key width", "A zero logit still contributes exp(0) = 1 to the denominator"], 2, "A masked entry must contribute no mass after exponentiation. Replacing a negative score by zero can even increase its attention weight."],
    refs: [["Neural Machine Translation by Jointly Learning to Align and Translate", "https://arxiv.org/abs/1409.0473", "Bahdanau, Cho & Bengio · 2014"], ["Attention Is All You Need", "https://arxiv.org/abs/1706.03762", "Vaswani et al. · 2017"], ["Is Attention Interpretable?", "https://aclanthology.org/P19-1282/", "Serrano & Smith · 2019"]]
  },
  {
    title: "Inside a transformer block",
    intro: "Attention lets tokens exchange information, but an entire language model also needs order, nonlinear computation and a route through many layers. Trace a single decoder block to see where each capability enters.",
    sections: [
      ["Keep the hidden width stable",
       "Arrange the n token representations as rows of X with width d. A common **pre-normalization** block first normalizes each row, applies causal self-attention, then adds the result back to the input. A second residual branch applies a feed-forward network (FFN) independently to each position.",
       "=Y = X + Attention(Norm(X))",
       "=Z = Y + FFN(Norm(Y))",
       "Here Attention includes all projections, the causal mask and head mixing. A basic FFN projects from d to a wider dimension, applies a nonlinearity and projects back to d. Both additions require matching shapes. Other designs change normalization order or use gates in the FFN."],
      ["Give tokens a sense of order",
       "The original transformer adds sinusoidal position vectors to token embeddings. A different technique, **rotary position embedding** (RoPE), rotates pairs of query and key coordinates by position-dependent angles. If positions m and n use angles mθ and nθ, their dot product involves the difference (n − m)θ. Multiple coordinate pairs use different frequencies.",
       "This gives the score a relative-position signal. It offers no guarantee that a model trained on short examples will perform well at much longer distances. Evaluate retrieval and reasoning across the intended context length."],
      ["Select a connectivity pattern",
       "An encoder can attend across all visible input tokens for tasks like document classification. A causal decoder uses only the prefix for next-token generation. An encoder–decoder model adds cross-attention from decoder states into encoder outputs, useful when the source is available in full before generation begins. The training objective must respect what the architecture can see."]
    ],
    examples: [
      ["Track a decoder shape", "For 128 tokens of width 512 split over eight ordinary heads, each head uses width 64. Its score map is 128 × 128. Concatenating eight 128 × 64 outputs restores a 128 × 512 matrix. A 2,048-wide FFN expands each row and then returns it to width 512."],
      ["Compare rotary positions", "For one frequency θ = 0.1 radians per token, positions 3 and 8 differ by 0.5 radians. Shifting both to 13 and 18 preserves that angle difference. With unchanged unrotated query and key vectors, this pair contributes the same dot product."]
    ],
    code: `from math import cos, sin, isclose

def rotate(x, angle):
    a, b = x
    c, s = cos(angle), sin(angle)
    return a*c - b*s, a*s + b*c

def score(i, j):
    q = rotate((1, 2), .1*i)
    k = rotate((3, -1), .1*j)
    return sum(a*b for a, b in zip(q, k))

print(isclose(score(3, 8), score(13, 18)))  # True`,
    task: "Count the matrix weights for a standard block with d = 512, four square attention projections and a two-layer FFN of inner width 2,048. Ignore normalization and biases.",
    solution: "Attention uses 4 × 512² = 1,048,576 weights. The FFN uses 2 × 512 × 2,048 = 2,097,152. Together they use 3,145,728. With total width fixed, splitting projections into more heads does not by itself increase this count for ordinary multi-head attention.",
    quiz: ["Which operation directly transfers information between different token positions within a standard decoder block?", ["Self-attention", "The position-wise FFN", "Layer normalization over the feature dimension"], 0, "The FFN and row normalization act on individual positions. Attention forms new representations from values across allowed positions."],
    refs: [["Attention Is All You Need", "https://arxiv.org/abs/1706.03762", "Vaswani et al. · 2017"], ["RoFormer: Enhanced Transformer with Rotary Position Embedding", "https://arxiv.org/abs/2104.09864", "Su et al. · 2021"], ["BERT", "https://arxiv.org/abs/1810.04805", "Devlin et al. · 2018"]]
  },
  {
    title: "Pretraining a language model",
    intro: "A repository contains millions of lines of code and few human annotations. Each line already offers a sequence of prediction targets. Pretraining turns those targets into a general learning signal before any task-specific adaptation.",
    sections: [
      ["Construct a self-supervised target",
       "For causal language modeling, feed a prefix and predict the following token. A training sequence [start, a, b, c] gives inputs [start, a, b] and labels [a, b, c]. A causal mask lets all three positions train in parallel without looking ahead. Feeding true earlier tokens during training is called **teacher forcing**.",
       "A masked language model instead hides selected tokens and learns to recover them with context from both sides. This supports bidirectional representations. A causal decoder can generate from left to right by repeatedly extending its prefix."],
      ["Interpret the training curve",
       "At each scored position the model produces a distribution over the vocabulary. Let pₜ be the probability assigned to the actual target. The mean negative log likelihood L and perplexity are",
       "=L = −(1 / N) Σₜ ln pₜ      perplexity = exp(L)",
       "Ignore padding in both the sum and count N. Perplexity is the reciprocal geometric mean of target probabilities. Compare models under the same tokenization, evaluation data and context policy. A model that predicts familiar prose well can still make factual mistakes."],
      ["Allocate data and compute",
       "Document the corpus mixture, permissions and filtering. Remove train–test overlap and reserve a clean evaluation set. Train several smaller configurations before committing to a large run. With a fixed compute budget, increasing parameter count often reduces how many tokens can be processed. Empirical scaling studies estimate useful tradeoffs under particular training conditions. Validate those assumptions on your data and hardware."]
    ],
    examples: [
      ["Compute perplexity by hand", "For two targets with probabilities 0.5 and 0.125, the probability product is 0.0625. Its square root is 0.25, so perplexity is 4. The mean loss is ln(4) ≈ 1.386 nats per token."],
      ["Count a training run", "Each update processes 16 sequences of 2,048 scored tokens on each of eight devices. That is 262,144 targets per update. After 1,000 updates the run has processed 262,144,000 targets. If 10% of positions are padding, the useful count drops to about 236 million."]
    ],
    code: `from math import exp, log

def perplexity(target_probs):
    losses = [-log(p) for p in target_probs if p is not None]
    if not losses:
        raise ValueError("No scored tokens")
    return exp(sum(losses) / len(losses))

print(round(perplexity([.5, .125, None]), 3))  # 4.0`,
    task: "A validation batch has 100 targets with mean loss 1.0. Another has 900 with mean loss 2.0. Compute the combined mean and perplexity.",
    solution: "Accumulate loss sums and counts. The combined mean is (100 × 1 + 900 × 2) / 1,000 = 1.9. Perplexity is exp(1.9) ≈ 6.69. Averaging the batch means equally would give 1.5 and overstate performance.",
    quiz: ["A training run accidentally lets position t attend to token t + 1 while predicting that token. Why might validation loss look unusually good?", ["The vocabulary became smaller", "The network can copy the target through attention", "The model has learned to sample more creatively"], 1, "If validation uses the same broken mask, the target is directly visible there too. A real generation prefix lacks that information."],
    refs: [["BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding", "https://arxiv.org/abs/1810.04805", "Devlin et al. · 2018"], ["Language Models are Few-Shot Learners", "https://arxiv.org/abs/2005.14165", "Brown et al. · 2020"], ["Training Compute-Optimal Large Language Models", "https://arxiv.org/abs/2203.15556", "Hoffmann et al. · 2022"]]
  }
];
