window.course[5] = [
  {
    "title": "Neurons and activation functions",
    "intro": "A single linear score worked well for logistic regression. What changes when we use a score as a feature for the next calculation? A nonlinear activation lets a neuron pass different signals, and different gradients, on either side of its boundary.",
    "sections": [
      [
        "Read one neuron",
        "A neuron receives d numbers x, computes a weighted sum plus an offset, then applies a scalar function φ. Its parameters are d weights and one bias. The weights specify a direction in feature space. The bias shifts where the response changes.",
        "=z = w · x + b     a = φ(z)",
        "For a **rectified linear unit** (ReLU), φ(z) = max(0, z). All inputs on one side of the hyperplane z = 0 map to zero. Inputs on the other side retain their score. Several units with different orientations can respond to different regions of the same input space."
      ],
      [
        "Think about the backward signal",
        "An incoming gradient is multiplied by φ′(z). For positive ReLU inputs the multiplier is 1. For negative inputs it is 0. At exactly zero the ordinary derivative does not exist, and a common implementation chooses zero. A unit inactive across the whole dataset may stop learning. Leaky ReLU preserves a small slope on the negative side.",
        "Sigmoid squashes scores into (0, 1), with derivative a(1 − a) no larger than 0.25. Tanh centers the output around zero and has derivative 1 − a². Both saturate at large magnitudes. A long chain of small multipliers can attenuate a useful gradient."
      ],
      [
        "Set a sensible starting scale",
        "The second moment is the average squared value. For d comparable inputs and independent zero-mean random weights, the weighted sum’s second moment is about d times the weight variance times the input second moment. ReLU halves the second moment of a symmetric distribution. **He initialization** uses weight variance 2/d to offset these effects."
      ]
    ],
    "examples": [
      [
        "A two-input gate",
        "Let w = (2, −1) and b = −1. For x = (3, 2), z = 6 − 2 − 1 = 3 and ReLU returns 3. For x = (1, 2), z = −1 and the output is zero. A leaky slope of 0.1 would give −0.1."
      ],
      [
        "A saturated sigmoid",
        "At z = 0, the sigmoid output is 0.5 and the derivative is 0.25. At z = 8, the output is about 0.999665 and the derivative about 0.000335. With the same incoming gradient, the gradient reaching the input at 8 is roughly 1/746 of the one at zero."
      ]
    ],
    "code": "from math import exp, sqrt\n\nfor z in [-1, 0, 3, 8]:\n    a = 1 / (1 + exp(-z))\n    print(z, \"ReLU\", max(0, z), \"sigmoid slope\", round(a*(1-a), 6))\n\nfan_in = 128\nprint(\"He standard deviation:\", sqrt(2/fan_in))  # 0.125",
    "task": "A neuron uses ReLU, input x = (2, 4), weights (−1, 0.25) and bias 0. What gradient reaches each weight if the derivative of loss with respect to the output is 3? Repeat for leaky ReLU with slope 0.1.",
    "solution": "The preactivation is −2 + 1 = −1. ReLU blocks the gradient, giving (0, 0). Leaky ReLU passes 3 × 0.1 = 0.3 to the preactivation. Multiply by x to obtain (0.6, 1.2).",
    "quiz": [
      "If a ReLU layer’s fan-in quadruples, what happens to the He initialization standard deviation?",
      [
        "It doubles",
        "It halves",
        "It falls to one quarter"
      ],
      1,
      "The variance scales as 2/d. Standard deviation is its square root, so quadrupling d halves the starting scale."
    ],
    "refs": [
      [
        "Deep Learning · Deep feedforward networks",
        "https://www.deeplearningbook.org/contents/mlp.html",
        "Goodfellow, Bengio & Courville · 2016"
      ],
      [
        "Delving Deep into Rectifiers: Surpassing Human-Level Performance on ImageNet Classification",
        "https://arxiv.org/abs/1502.01852",
        "He et al. · 2015"
      ]
    ]
  },
  {
    "title": "Multilayer perceptrons",
    "intro": "A single line cannot separate the two positive corners of the XOR truth table from the two negative corners. A tiny hidden layer can transform the same four inputs into a representation that makes the answer easy.",
    "sections": [
      [
        "Stack transformations",
        "A **multilayer perceptron** (MLP) is a feedforward network of dense layers with nonlinearities. Put B examples of d features in the rows of X. A hidden layer with h units uses a d × h mathematical weight matrix W₁ and one bias per unit. The bias is added to every row.",
        "=H = φ(X W₁ + b₁)     Z = H W₂ + b₂",
        "The hidden matrix H has shape B × h. For c outputs, W₂ has shape h × c and the logits Z have shape B × c. Frameworks can store the weights transposed. PyTorch’s linear layer stores one row per output unit."
      ],
      [
        "See why depth can help",
        "Remove φ and expand the equations. The result is X(W₁W₂) + (b₁W₂ + b₂), another affine map. A narrow intermediate layer can further constrain its rank. Adding nonlinearities allows later layers to combine features that switch on in different regions.",
        "In a ReLU MLP, each fixed pattern of active units selects one affine transformation. Crossing a boundary changes the active pattern. A deep network can reuse simple intermediate computations in many such regions. Depth also increases optimization difficulty. Residual connections allow a block to learn a correction F(x) while passing x through an addition x + F(x)."
      ],
      [
        "Design the output layer",
        "Match the output and loss to the outcome. For mutually exclusive classes, return one raw logit per class and use cross-entropy. For independent binary tags use a separate binary loss per logit. A continuous unbounded target often starts with one linear output and a regression loss."
      ]
    ],
    "examples": [
      [
        "Solve XOR",
        "For bits a and b, compute h₁ = ReLU(a − b) and h₂ = ReLU(b − a). Add the two hidden outputs. Inputs 00 and 11 give zero. Inputs 01 and 10 activate exactly one unit and give one. A threshold of 0.5 separates the classes."
      ],
      [
        "Budget a classifier",
        "For 100 features, 64 hidden units and 5 classes, the first layer has 100 × 64 + 64 = 6,464 parameters. The second has 64 × 5 + 5 = 325. Total parameters equal 6,789 regardless of the batch size."
      ]
    ],
    "code": "from itertools import product\n\ndef xor_mlp(a, b):\n    hidden = [max(0, a-b), max(0, b-a)]\n    return sum(hidden)\n\nfor a, b in product([0, 1], repeat=2):\n    prediction = xor_mlp(a, b)\n    assert prediction == (a ^ b)\n    print(a, b, prediction)  # 0, 1, 1, 0 in row order",
    "task": "An MLP receives 32 rows of 10 features, uses hidden widths 8 and 4, then emits 3 class logits. Give the intermediate shapes and total number of trainable parameters with one bias per unit.",
    "solution": "The batch passes through 32 × 8, 32 × 4 and 32 × 3 matrices. The dense layers contain (10 + 1) × 8 = 88, (8 + 1) × 4 = 36 and (4 + 1) × 3 = 15 parameters. Total = 139.",
    "quiz": [
      "An image can contain a car and a bicycle at the same time. Which output fits these labels?",
      [
        "A two-way softmax with one class target",
        "One real-valued output for object count",
        "Two binary logits with independent sigmoid losses"
      ],
      2,
      "Both labels may be present. Separate binary outputs permit high probabilities for both, whereas softmax would force their sum to one."
    ],
    "refs": [
      [
        "Multilayer perceptrons",
        "https://d2l.ai/chapter_multilayer-perceptrons/mlp.html",
        "Zhang et al. · Dive into Deep Learning"
      ],
      [
        "Build the Neural Network",
        "https://docs.pytorch.org/tutorials/beginner/basics/buildmodel_tutorial.html",
        "PyTorch · Learn the Basics"
      ],
      [
        "Deep Residual Learning for Image Recognition",
        "https://arxiv.org/abs/1512.03385",
        "He et al. · 2015"
      ]
    ]
  },
  {
    "title": "Backpropagation and autodiff",
    "intro": "A network can contain millions of weights and still produce one scalar training loss. How can it compute a derivative for every weight without rerunning the entire network for every parameter?",
    "sections": [
      [
        "Follow the computation graph",
        "Represent the forward pass as a directed graph of elementary operations. Save the intermediate values each derivative will need. **Reverse-mode automatic differentiation** starts at the scalar loss L with ∂L/∂L = 1 and visits operations in reverse dependency order.",
        "=∂L/∂x = Σᵢ (∂L/∂uᵢ)(∂uᵢ/∂x)",
        "The uᵢ are all direct consumers of x. A shared input gets the sum of contributions from each path. Backpropagation applies this procedure to neural networks. It computes gradients, while an optimizer decides how the weights should change."
      ],
      [
        "Differentiate a dense layer",
        "For a batch X of shape B × d, let Z = XW + b, where W has shape d × h. Suppose the incoming gradient G = ∂L/∂Z has shape B × h. Each weight contributes to one output column across all examples.",
        "=∂L/∂W = Xᵀ G     ∂L/∂X = G Wᵀ     ∂L/∂b = Σrows G",
        "The bias is reused on every row, so its gradient sums across rows. For a mean loss, the averaging factor should be applied once, usually already inside G. These products compute the required derivatives without materializing the full Jacobian of the layer."
      ],
      [
        "Verify a new operation",
        "On a small deterministic input, compare an analytical derivative with [L(w + ε) − L(w − ε)] / (2ε). Use double precision, disable stochastic layers and avoid ReLU kinks. Large ε introduces approximation error. Tiny ε can cause cancellation. Backward passes save compute but consume memory for activations. Checkpointing can recompute selected activations to save memory."
      ]
    ],
    "examples": [
      [
        "A chain of three operations",
        "Let z = wx, a = ReLU(z), L = (a − 4)²/2. At x = 3 and w = 2, z = a = 6 and L = 2. Backward, ∂L/∂a = 2, the ReLU slope is 1, and ∂z/∂w = 3. Multiply to obtain 6."
      ],
      [
        "A shared parameter",
        "For L = w² + 3w, the square contributes 2w and the linear branch contributes 3. At w = 2 the total is 4 + 3 = 7. Overwriting one contribution with the other would silently corrupt learning."
      ]
    ],
    "code": "def loss(w):\n    a = max(0, 3*w)\n    return (a-4)**2 / 2\n\nw, eps = 2.0, 1e-5\nnumeric = (loss(w+eps) - loss(w-eps)) / (2*eps)\nanalytic = (3*w-4) * 3\nprint(numeric, analytic)  # both approximately 6\nassert abs(numeric - analytic) < 1e-7",
    "task": "A dense layer maps one input feature to one output. Two inputs are 2 and 5. The incoming gradients for their outputs are 0.1 and −0.3, already scaled for the mean loss. Compute the weight and bias gradients.",
    "solution": "The weight gradient is 2 × 0.1 + 5 × (−0.3) = −1.3. The bias gradient is 0.1 − 0.3 = −0.2. Dividing by two again would incorrectly shrink both.",
    "quiz": [
      "A variable is used in two branches that both affect the loss. How does the backward pass combine their contributions?",
      [
        "Add the two contributions",
        "Keep whichever is larger",
        "Multiply the two contributions"
      ],
      0,
      "Derivatives multiply along a single path and add across distinct paths. Both uses of the variable affect the same final scalar."
    ],
    "refs": [
      [
        "Backpropagation",
        "https://d2l.ai/chapter_multilayer-perceptrons/backprop.html",
        "Zhang et al. · Dive into Deep Learning"
      ],
      [
        "Automatic Differentiation with torch.autograd",
        "https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html",
        "PyTorch · Learn the Basics"
      ],
      [
        "Deep Learning · Deep feedforward networks",
        "https://www.deeplearningbook.org/contents/mlp.html",
        "Goodfellow, Bengio & Courville · 2016"
      ]
    ]
  },
  {
    "title": "SGD, momentum and AdamW",
    "intro": "Backpropagation tells you how the current loss changes locally. The optimizer must pick a step using a noisy estimate from a minibatch. A step that helps on a shallow slope can overshoot a steep one.",
    "sections": [
      [
        "Estimate a descent direction",
        "For a uniformly sampled minibatch, average the example gradients to estimate the full training gradient g. **Stochastic gradient descent** (SGD) subtracts the estimate scaled by a learning rate η. A larger batch generally reduces gradient noise but requires more work per update.",
        "=θₜ = θₜ₋₁ − η gₜ",
        "Momentum keeps a running velocity. In one common convention, vₜ = βvₜ₋₁ + gₜ and the update subtracts ηvₜ. Alternating signs tend to cancel. Consistent directions build up velocity. Changing β can alter the effective step size, so consider it alongside η."
      ],
      [
        "Adapt the step per coordinate",
        "**Adam** (adaptive moment estimation) tracks an exponential average m of gradients and an exponential average v of squared gradients. The products and squares below apply to each parameter separately.",
        "=mₜ = β₁mₜ₋₁ + (1 − β₁)gₜ",
        "=vₜ = β₂vₜ₋₁ + (1 − β₂)gₜ²",
        "Starting from zero biases early estimates downward in magnitude. Divide mₜ by 1 − β₁ᵗ and vₜ by 1 − β₂ᵗ to get corrected estimates m̂ and v̂. Adam subtracts η m̂ / (√v̂ + ε). A positive ε protects the denominator. Two running arrays add memory cost."
      ],
      [
        "Separate shrinkage from adaptation",
        "An L2 penalty adds a term proportional to the weight to the gradient. Adam would scale that contribution using each coordinate’s gradient history. **AdamW** applies decay directly to the old weights, then subtracts the adaptive step.",
        "=θₜ = (1 − ηλ)θₜ₋₁ − η m̂ / (√v̂ + ε)",
        "Inspect training curves and gradient norms when tuning η. A warmup can ease early updates, followed by decay to reduce step size later. Compare schedules under the same training budget."
      ]
    ],
    "examples": [
      [
        "A quadratic stability test",
        "Take L(w) = 5w² and w = 1. Its gradient is 10w. With η = 0.1, SGD lands at zero. With η = 0.25, each update multiplies w by −1.5. The sign alternates while the loss grows."
      ],
      [
        "Adam’s first step",
        "For g = 4, β₁ = 0.9 and β₂ = 0.999, the first averages are 0.4 and 0.016. Bias correction gives 4 and 16. Ignoring ε, the update magnitude is η × 4/√16 = η."
      ]
    ],
    "code": "from math import sqrt\n\nw, m, v = 1.0, 0.0, 0.0\nlr, decay = 0.1, 0.01\nfor t in range(1, 6):\n    g = 10*w\n    m = 0.9*m + 0.1*g\n    v = 0.999*v + 0.001*g*g\n    mh, vh = m/(1-0.9**t), v/(1-0.999**t)\n    w = (1-lr*decay)*w - lr*mh/(sqrt(vh)+1e-8)\n    print(t, round(w, 4))  # first weight: 0.899",
    "task": "For SGD on L(w) = 5w², find the range of positive learning rates for which the magnitude of every nonzero weight strictly decreases at each step.",
    "solution": "The update multiplies w by 1 − 10η. Require |1 − 10η| < 1, or −1 < 1 − 10η < 1. Solving gives 0 < η < 0.2. At η = 0.2 the weight flips sign with unchanged magnitude.",
    "quiz": [
      "An AdamW weight is 2. Its adaptive step is zero. With η = 0.1 and λ = 0.2, what is the new weight?",
      [
        "2.00",
        "1.96",
        "1.60"
      ],
      1,
      "The decay factor is 1 − 0.1 × 0.2 = 0.98. Multiplying 2 by that factor yields 1.96."
    ],
    "refs": [
      [
        "Deep Learning · Optimization for training deep models",
        "https://www.deeplearningbook.org/contents/optimization.html",
        "Goodfellow, Bengio & Courville · 2016"
      ],
      [
        "Adam: A Method for Stochastic Optimization",
        "https://arxiv.org/abs/1412.6980",
        "Kingma & Ba · 2014"
      ],
      [
        "Decoupled Weight Decay Regularization",
        "https://arxiv.org/abs/1711.05101",
        "Loshchilov & Hutter · 2017"
      ]
    ]
  },
  {
    "title": "Regularization and normalization",
    "intro": "Training loss falls while validation loss rises. A deployment then gives different answers for the same example depending on its batch companions. These symptoms call for different checks. One concerns generalization, the other how the network computes activations.",
    "sections": [
      [
        "Limit memorization",
        "**Regularization** biases learning toward solutions expected to perform well on unseen data. Weight decay shrinks parameters. Early stopping selects a checkpoint using a validation metric. Data augmentation creates variations that preserve the target, such as a small shift of an object within a frame. Confirm the label stays valid under the chosen transformation.",
        "Inverted **dropout** independently removes selected activations during training. Keep a unit with probability q and multiply retained values by 1/q. The expected activation matches its original value. At evaluation, the layer simply passes activations through. The full nonlinear network’s expected prediction need not match its deterministic prediction exactly."
      ],
      [
        "Choose the normalization axes",
        "For a selected group of activations, compute mean μ and variance v, normalize, then apply a learned scale γ and offset β. A small positive ε protects against a near-zero variance.",
        "=y = γ (x − μ) / √(v + ε) + β",
        "In a dense layer with shape batch × features, **batch normalization** usually estimates a mean and variance for each feature across examples during training. At evaluation the standard implementation uses stored running statistics. Small or unrepresentative batches can make these estimates noisy."
      ],
      [
        "Treat examples independently",
        "**Layer normalization** typically normalizes the features within each example, or within each token of a sequence. It uses the current example’s statistics during both training and evaluation. This avoids coupling unrelated batch members. The normalized axes determine which information about magnitude is removed.",
        "Normalization changes the optimization problem and may also affect generalization. To understand a validation gap, compare both datasets using the same evaluation mode and preprocessing, then vary one intervention at a time."
      ]
    ],
    "examples": [
      [
        "Dropout arithmetic",
        "For an activation of 6 and drop probability 0.25, q = 0.75. Training produces either 0 or 6 / 0.75 = 8. The expected value is 0.25 × 0 + 0.75 × 8 = 6. Evaluation returns 6 directly."
      ],
      [
        "Which mean applies?",
        "For rows [1, 3] and [5, 7], batch normalization uses feature means [3, 5]. Layer normalization uses row means [2, 6]. Ignoring ε and affine parameters, the first row becomes [−1, −1] under batch statistics and [−1, 1] under row statistics."
      ]
    ],
    "code": "from statistics import mean, pvariance\n\ndef normalize(row):\n    mu, var = mean(row), pvariance(row)\n    return [round((x-mu)/(var+1e-5)**0.5, 3) for x in row]\n\nrows = [[1, 3], [5, 7]]\nlayer = [normalize(row) for row in rows]\nbatch = list(zip(*(normalize(col) for col in zip(*rows))))\nprint(layer, batch)  # compare the first row of each",
    "task": "A classifier uses dropout and batch normalization. Validation runs under a context that disables gradients, yet predictions vary on repeated calls. What setting would you inspect, and how would you test the fix?",
    "solution": "Check the model’s training flag. In PyTorch, call `model.eval()` as well as disabling gradients. Run the same fixed input twice, then alongside different examples. With ordinary dropout disabled, stored batch statistics and deterministic preprocessing, predictions should agree up to numerical tolerance.",
    "quiz": [
      "Which transformation may change the label in a digit-recognition dataset?",
      [
        "A 180° rotation of a 6",
        "An exact copy of the image",
        "Losslessly storing the same pixel values"
      ],
      0,
      "An upside-down 6 may resemble a 9. Augmentation requires checking which invariances are valid for the task."
    ],
    "refs": [
      [
        "Dropout: A Simple Way to Prevent Neural Networks from Overfitting",
        "https://jmlr.org/papers/v15/srivastava14a.html",
        "Srivastava et al. · 2014"
      ],
      [
        "Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift",
        "https://arxiv.org/abs/1502.03167",
        "Ioffe & Szegedy · 2015"
      ],
      [
        "Layer Normalization",
        "https://arxiv.org/abs/1607.06450",
        "Ba, Kiros & Hinton · 2016"
      ],
      [
        "Deep Learning · Regularization for deep learning",
        "https://www.deeplearningbook.org/contents/regularization.html",
        "Goodfellow, Bengio & Courville · 2016"
      ]
    ]
  },
  {
    "title": "Training and debugging with PyTorch",
    "intro": "Before you rent a GPU or launch a long experiment, make a tiny network learn a problem with a known answer. A few labeled rows can expose mismatched shapes, detached gradients and missing updates.",
    "sections": [
      [
        "Set up a controlled experiment",
        "The script below trains a two-layer classifier on four binary inputs. Its target is the logical OR function. Use a fixed seed for repeatability within a setup and inspect the examples directly. This deliberate memorization test checks whether the pipeline can fit data. Generalization requires a separate evaluation.",
        "Construct the model, move it to the intended device and then create the optimizer over its parameters. Match input dtype and device to the model. For ordinary multiclass `CrossEntropyLoss`, emit floating-point raw logits with shape [batch, classes] and integer class indices of shape [batch] in the range 0 through classes − 1."
      ],
      [
        "Understand the update order",
        "Use training mode for updates. Clear accumulated gradients, compute the forward pass, evaluate the loss, call `backward()` and let the optimizer step. PyTorch adds gradients into leaf tensors across backward calls. Deliberate accumulation across minibatches needs appropriate loss scaling.",
        "If the loss stays flat, compare a parameter before and after a step. A missing gradient can indicate a disconnected computation or frozen parameter. An all-zero gradient can arise from inactive units. For non-finite loss, inspect the first offending input, activation or gradient and check learning rate and numeric precision."
      ],
      [
        "Measure what matters",
        "For validation, switch to evaluation mode and disable gradient recording. Track loss and the task metric. Weight per-batch mean losses by batch size, then divide by total examples. Save the best validation checkpoint, preprocessing state, configuration and data split. To resume training also retain optimizer and scheduler states. Reserve final test results for the selected procedure."
      ]
    ],
    "examples": [
      [
        "A suspicious starting loss",
        "A balanced four-class classifier emits identical logits for every class. Softmax assigns each one probability 0.25. Cross-entropy should equal −ln 0.25 ≈ 1.386. A result near 138.6 on 100 examples suggests checking whether the reduction sums the losses."
      ],
      [
        "The short final batch",
        "One batch has 32 examples with mean loss 0.2. The final batch has 8 examples with mean loss 1.0. Averaging the two means gives 0.6. The per-example mean is (32 × 0.2 + 8 × 1.0) / 40 = 0.36."
      ]
    ],
    "code": "# Requires PyTorch (torch). This is a training sanity check.\nimport torch\nfrom torch import nn\n\ntorch.manual_seed(7)\nx = torch.tensor([[0., 0.], [0., 1.], [1., 0.], [1., 1.]])\ny = torch.tensor([0, 1, 1, 1], dtype=torch.long)\nmodel = nn.Sequential(nn.Linear(2, 8), nn.Tanh(), nn.Linear(8, 2))\nopt = torch.optim.AdamW(model.parameters(), lr=0.03)\ncriterion = nn.CrossEntropyLoss()\n\nmodel.train()\nfor step in range(150):\n    opt.zero_grad(set_to_none=True)\n    logits = model(x)\n    loss = criterion(logits, y)\n    loss.backward()\n    opt.step()\n\nmodel.eval()\nwith torch.no_grad():\n    print(model(x).argmax(dim=1).tolist())  # expect [0, 1, 1, 1]",
    "task": "You want to emulate an eight-example update using two four-example microbatches. The criterion averages each microbatch. Where do you clear gradients, call backward and step?",
    "solution": "Clear gradients once before the pair. For each microbatch backpropagate half its mean loss. Step once after both. For unequal sizes, weight each mean by its share of the total. Batch-dependent layers such as batch normalization can still produce different results from a single large batch.",
    "quiz": [
      "Training loss is computed from `model(x).detach()` and no other tensor requires gradients. What happens when you call backward on that loss?",
      [
        "The model updates twice",
        "The optimizer automatically reconnects the graph",
        "Backward fails because this loss does not require gradients"
      ],
      2,
      "Detaching breaks the connection to the model parameters. Keep the original logits for training and detach copies only for logging or other independent computations."
    ],
    "refs": [
      [
        "Optimizing Model Parameters",
        "https://docs.pytorch.org/tutorials/beginner/basics/optimization_tutorial.html",
        "PyTorch · Learn the Basics"
      ],
      [
        "Automatic Differentiation with torch.autograd",
        "https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html",
        "PyTorch · Learn the Basics"
      ],
      [
        "CrossEntropyLoss",
        "https://docs.pytorch.org/docs/stable/generated/torch.nn.CrossEntropyLoss.html",
        "PyTorch · API reference"
      ],
      [
        "Deep Learning · Practical methodology",
        "https://www.deeplearningbook.org/contents/guidelines.html",
        "Goodfellow, Bengio & Courville · 2016"
      ]
    ]
  }
];
