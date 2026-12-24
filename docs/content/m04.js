window.course[4] = [
  {
    "title": "Linear regression and regularization",
    "intro": "A service spends time setting up each batch, then processes one item after another. A straight line gives you a prediction and two interpretable quantities. How do you estimate them when measurements are noisy?",
    "sections": [
      [
        "Fit a baseline",
        "For a feature vector x, predict a continuous outcome using an intercept b and weights w. The residual is observed minus predicted. Ordinary least squares minimizes the sum of squared residuals. Large misses have unusually strong influence because doubling a residual quadruples its contribution.",
        "=ŷ = b + w · x",
        "With one feature, setting the derivative with respect to b to zero gives b = ȳ − w x̄. Substitute this into the objective and solve for w. The slope compares how x and y vary together with how much x itself varies.",
        "=w = Σᵢ (xᵢ − x̄)(yᵢ − ȳ) / Σᵢ (xᵢ − x̄)²"
      ],
      [
        "Stabilize the coefficients",
        "Two nearly identical measurements can make individual weights swing wildly while predictions barely move. **Ridge regression** adds a penalty on squared weights. The intercept is usually exempt.",
        "=J = Σᵢ (yᵢ − b − w · xᵢ)² + λ Σⱼ wⱼ²",
        "In the single-feature formula, ridge adds λ to the denominator. This introduces bias toward smaller slopes and can reduce variation across training samples. Lasso uses absolute weights and can set some coefficients exactly to zero. Standardize features before comparing penalties, then tune λ on validation data."
      ],
      [
        "Inspect residuals",
        "Plot residuals against fitted values and time. A curve suggests missing structure. A widening fan suggests changing noise. You can add a squared feature or an interaction x₁x₂ and still fit a linear model in the coefficients. Use QR or singular value decomposition for a general least-squares solve to avoid explicitly inverting a poorly conditioned matrix."
      ]
    ],
    "examples": [
      [
        "Batch processing time",
        "At 1, 2 and 3 items, times are 4, 7 and 10 ms. Centered counts are −1, 0, 1 and centered times are −3, 0, 3. The slope is 6 / 2 = 3 ms per item. The intercept is 7 − 3 × 2 = 1 ms. Four items predict 13 ms."
      ],
      [
        "Shrink an unstable slope",
        "Using the same points and λ = 2, the slope becomes 6 / (2 + 2) = 1.5. The unpenalized intercept adjusts to 7 − 1.5 × 2 = 4. Four items now predict 10 ms. Check held-out data before accepting that shrinkage."
      ]
    ],
    "code": "from statistics import mean\n\nx, y = [1, 2, 3], [4, 7, 10]\nmx, my = mean(x), mean(y)\ncross = sum((a - mx) * (b - my) for a, b in zip(x, y))\nspread = sum((a - mx)**2 for a in x)\nfor penalty in [0, 2]:\n    w = cross / (spread + penalty)\n    b = my - w * mx\n    print(w, b, b + 4*w)  # (3, 1, 13), (1.5, 4, 10)",
    "task": "A model has residuals −1, 1 and 6 seconds. Compute mean squared error and mean absolute error. How much of each total comes from the last point?",
    "solution": "MSE = (1 + 1 + 36) / 3 ≈ 12.67 seconds². MAE = (1 + 1 + 6) / 3 ≈ 2.67 seconds. The last point contributes 36/38 ≈ 95% of squared error and 6/8 = 75% of absolute error.",
    "quiz": [
      "Every training batch has exactly 10 items. Why can least squares fail to identify a per-item time?",
      [
        "The setup time must be zero",
        "The fitted predictions must all be zero",
        "Many intercept and slope pairs give the same value at 10"
      ],
      2,
      "With no variation in batch size, the slope denominator is zero. Only the combined time at 10 items is supported by these measurements."
    ],
    "refs": [
      [
        "CS229 lecture notes · Linear regression",
        "https://cs229.stanford.edu/notes2022fall/main_notes.pdf",
        "Ng & Ma · Stanford University"
      ],
      [
        "Linear models · Least squares, ridge and lasso",
        "https://scikit-learn.org/stable/modules/linear_model.html",
        "scikit-learn · User guide"
      ],
      [
        "Ridge regression objective",
        "https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.Ridge.html",
        "scikit-learn · API reference"
      ]
    ]
  },
  {
    "title": "Logistic regression",
    "intro": "A continuous regression model can predict a failure rate of −0.2. Logistic regression keeps its predictions between zero and one while retaining a linear score that you can inspect.",
    "sections": [
      [
        "Model the log-odds",
        "For a binary outcome y, form a raw score z = w · x + b. Apply the sigmoid function to obtain an estimated probability p of y = 1. Rearranging the sigmoid shows that z equals the natural logarithm of the odds.",
        "=p = 1 / (1 + e⁻ᶻ)     log(p / (1 − p)) = z",
        "A one-unit increase in feature j adds wⱼ to the log-odds when all other inputs are fixed. The odds multiply by exp(wⱼ). The probability change depends on the starting point. This is a conditional association and may reflect confounding."
      ],
      [
        "Learn from likelihood",
        "For an observed positive case, the model assigns probability p to the outcome. For a negative case it assigns 1 − p. Multiply the assigned probabilities for conditionally independent observations. Taking the negative logarithm turns this product into a sum of binary cross-entropies.",
        "=ℓ = −y log p − (1 − y) log(1 − p)",
        "The derivative with respect to z simplifies to p − y because the sigmoid derivative p(1 − p) cancels the denominators from the logarithms. Each weight receives gradient (p − y)xⱼ. Production libraries can compute the loss directly from logits for stability."
      ],
      [
        "From a score to a decision",
        "At threshold 0.5, the boundary is w · x + b = 0. Other thresholds shift this hyperplane. Curved boundaries require transformed features or a different model. Perfectly separable data can push unpenalized weights toward infinity, so fit with regularization and validate the probabilities on held-out cases. For multiple exclusive categories, softmax normalizes one score per class."
      ]
    ],
    "examples": [
      [
        "A doubling of odds",
        "Start with failure probability 0.2. Odds are 0.2 / 0.8 = 0.25. Increase one feature with weight ln 2 by one unit. The new odds are 0.5, which gives probability 0.5 / 1.5 = 1/3."
      ],
      [
        "One gradient step",
        "Take x = 2, y = 1, w = 0 and a fixed zero intercept. The probability is 0.5. The gradient is (0.5 − 1) × 2 = −1. With learning rate 0.1 the weight becomes 0.1, the logit becomes 0.2 and p rises to about 0.550."
      ]
    ],
    "code": "from math import exp, log1p\n\ndef binary_loss(z, y):\n    # log(1 + exp(z)) - y*z, rearranged to avoid overflow\n    return max(z, 0) - y*z + log1p(exp(-abs(z)))\n\nfor z in [-1000, 0, 0.2, 1000]:\n    print(z, round(binary_loss(z, 1), 4))\n# Losses: 1000, 0.6931, 0.5981, 0",
    "task": "A positive case has p = 0.9 and a negative case also has p = 0.9. Find their respective losses and logit gradients.",
    "solution": "The positive case has loss −ln 0.9 ≈ 0.105 and gradient −0.1. The negative case has loss −ln 0.1 ≈ 2.303 and gradient 0.9. The confident mistake pushes the logit down with a larger gradient.",
    "quiz": [
      "Two examples receive logits of −2 and +2. Which relationship holds for their sigmoid probabilities?",
      [
        "They are equal",
        "They sum to one",
        "The second is twice the first"
      ],
      1,
      "For any z, σ(−z) = 1 − σ(z). Here the probabilities are about 0.119 and 0.881."
    ],
    "refs": [
      [
        "Calculating a probability with the sigmoid function",
        "https://developers.google.com/machine-learning/crash-course/logistic-regression/sigmoid-function",
        "Google · Machine Learning Crash Course"
      ],
      [
        "CS229 lecture notes · Classification and logistic regression",
        "https://cs229.stanford.edu/notes2022fall/main_notes.pdf",
        "Ng & Ma · Stanford University"
      ],
      [
        "Linear models · Logistic regression",
        "https://scikit-learn.org/stable/modules/linear_model.html",
        "scikit-learn · User guide"
      ]
    ]
  },
  {
    "title": "Nearest neighbors and support vectors",
    "intro": "Two classifiers can draw very different boundaries through the same labeled points. One consults nearby observations for every query. The other learns a boundary shaped mainly by examples along its margins.",
    "sections": [
      [
        "Vote in a local neighborhood",
        "For **k-nearest neighbors** (k-NN), store training vectors and labels. Compute the distance to a query, collect its k closest examples and take the majority class. For regression, average their targets. Inverse-distance weights favor close matches. Handle exact matches explicitly to avoid division by zero.",
        "Small k follows local detail and mislabeled points. Larger k smooths predictions but can erase small groups. Select k and the distance metric on validation data. Euclidean distances can concentrate in high dimensions, and a brute-force query costs roughly n × d coordinate comparisons for n rows of dimension d."
      ],
      [
        "Find a wide margin",
        "A linear **support vector machine** (SVM) uses the sign of f(x) = w · x + b with labels y in {−1, +1}. With boundaries f = ±1, the strip between them is 2 / ‖w‖ wide. Minimizing squared weight norm favors a wider strip.",
        "=J = ½ ‖w‖² + C Σᵢ max(0, 1 − yᵢ f(xᵢ))",
        "The second term charges **hinge loss** for wrong predictions and correct predictions that fall inside the margin. Larger C penalizes violations more strongly. Points well beyond their correct margin contribute zero hinge loss. Support vectors are the training cases with nonzero coefficients in the dual solution."
      ],
      [
        "Use a kernel when needed",
        "A kernel replaces a dot product in the SVM’s dual formulation with a similarity function. The Gaussian kernel exp(−γ‖x − x′‖²) gives distant examples little influence. Large γ makes the influence highly local. Tune γ together with C and scale features first. Kernel methods can become expensive as the number of training points grows."
      ]
    ],
    "examples": [
      [
        "A vote that flips",
        "A query has neighbors at distances 1, 3 and 4 with labels A, B and B. The majority vote is B. Inverse-distance scores are 1 for A and 1/3 + 1/4 ≈ 0.583 for B, so weighted voting selects A."
      ],
      [
        "Correct but inside the margin",
        "Let y = −1 and f(x) = −0.3. The sign is correct, but the signed margin is 0.3. Hinge loss is 1 − 0.3 = 0.7. At f(x) = −1.5, it drops to zero."
      ]
    ],
    "code": "from collections import Counter\n\ntraining = [(6, \"B\"), (1, \"A\"), (3, \"B\"), (4, \"B\")]\nquery = 0\nnear = sorted((abs(x-query), y) for x, y in training)[:3]\nvotes = Counter(y for d, y in near)\nweights = Counter()\nfor d, y in near:\n    weights[y] += 1/d  # no exact matches in this data\nprint(votes.most_common(1), weights.most_common(1))\n# [('B', 2)] [('A', 1.0)]",
    "task": "For a linear SVM with w = (3, 4) and b = −5, compute the width of the margin strip and the hinge loss for x = (1, 1), y = +1.",
    "solution": "The weight norm is √(9 + 16) = 5. The strip has width 2 / 5 = 0.4. The score is 3 + 4 − 5 = 2, giving hinge loss max(0, 1 − 2) = 0.",
    "quiz": [
      "For a Gaussian kernel, what happens to the similarity of two distinct, fixed points as γ increases?",
      [
        "It decreases",
        "It increases",
        "It stays constant"
      ],
      0,
      "The squared distance is positive. Multiplication by a larger γ makes the exponent more negative."
    ],
    "refs": [
      [
        "Nearest neighbors",
        "https://scikit-learn.org/stable/modules/neighbors.html",
        "scikit-learn · User guide"
      ],
      [
        "Support vector machines",
        "https://scikit-learn.org/stable/modules/svm.html",
        "scikit-learn · User guide"
      ],
      [
        "CS229 lecture notes · Kernels and support vector machines",
        "https://cs229.stanford.edu/notes2022fall/main_notes.pdf",
        "Ng & Ma · Stanford University"
      ]
    ]
  },
  {
    "title": "Decision trees, forests and boosting",
    "intro": "A service becomes slow only when the cache is cold and the batch is large. Such conditional interactions are natural for decision trees. Combining trees can make their predictions more stable or correct errors in stages.",
    "sections": [
      [
        "Split by impurity reduction",
        "A tree routes each example through tests such as `items ≤ 32`. A classification leaf estimates class probabilities from the fraction of each class in that leaf. A squared-error regression leaf predicts the average target.",
        "=Gini = 1 − Σₖ pₖ²",
        "Here pₖ is the proportion of class k at a node. A pure node has impurity zero. For each candidate split, subtract the children’s sample-weighted impurity from the parent impurity. Grow greedily using the largest reduction. Because early choices are local, this procedure can miss combinations where the first split alone helps very little."
      ],
      [
        "Reduce variance with a forest",
        "A deep tree can change dramatically when a few observations change. **Bagging** fits trees on bootstrap samples of the rows, then combines their predictions. A random forest also considers a random subset of features at each split to make individual trees less alike.",
        "For B predictions with identical variance v and pairwise correlation ρ, their average has variance v[ρ + (1 − ρ)/B]. More trees reduce the second term. Highly correlated errors persist, which explains the value of feature randomization."
      ],
      [
        "Correct errors with boosting",
        "**Gradient boosting** adds trees sequentially. Fit the next tree to the negative derivative of loss with respect to the current prediction. For half squared error, this target is the residual y − F(x). Multiply the tree’s contribution by a learning rate η.",
        "=Fₘ(x) = Fₘ₋₁(x) + η hₘ(x)",
        "For classification the update can operate on raw logits. Limit depth, shrink each contribution and monitor a validation score for early stopping. A forest parallelizes naturally across trees. Boosting depends on each previous stage."
      ]
    ],
    "examples": [
      [
        "Which split helps?",
        "A parent contains 4 failures and 4 successes. Its Gini is 0.5. A split creates two children with counts (3,1) and (1,3). Each has Gini 1 − 0.75² − 0.25² = 0.375. The reduction is 0.125."
      ],
      [
        "A partial correction",
        "A regressor predicts 10 ms for four jobs taking 6, 8, 12 and 14 ms. Residuals are −4, −2, 2 and 4. A tree separates the first pair from the second and predicts −3 or 3. With η = 0.5 the updated predictions are 8.5 and 11.5 ms."
      ]
    ],
    "code": "from statistics import mean\n\ntimes = [6, 8, 12, 14]\npred = [mean(times)] * len(times)\nfor _ in range(3):\n    errors = [y - p for y, p in zip(times, pred)]\n    leaves = [mean(errors[:2]), mean(errors[2:])]\n    pred = [p + 0.5*leaves[i//2] for i, p in enumerate(pred)]\n    print(pred)\n# First round: [8.5, 8.5, 11.5, 11.5]",
    "task": "A forest averages 100 trees with individual variance 4 and pairwise correlation 0.25. Estimate the ensemble variance. What remains as the forest grows?",
    "solution": "The variance is 4 × [0.25 + 0.75/100] = 1.03. Under the same assumptions it approaches 4 × 0.25 = 1. Reducing correlation could help more than adding trees.",
    "quiz": [
      "Why can a boosted regressor’s next tree have negative target values when every measured duration is positive?",
      [
        "It predicts class probabilities",
        "Training randomly reverses signs",
        "An overprediction gives a negative residual"
      ],
      2,
      "Under half squared loss, the correction target is the observed value minus the current prediction."
    ],
    "refs": [
      [
        "Decision trees",
        "https://scikit-learn.org/stable/modules/tree.html",
        "scikit-learn · User guide"
      ],
      [
        "Random Forests",
        "https://www.stat.berkeley.edu/~breiman/randomforest2001.pdf",
        "Breiman · 2001"
      ],
      [
        "XGBoost: A Scalable Tree Boosting System",
        "https://arxiv.org/abs/1603.02754",
        "Chen & Guestrin · 2016"
      ],
      [
        "Ensembles: Gradient boosting and random forests",
        "https://scikit-learn.org/stable/modules/ensemble.html",
        "scikit-learn · User guide"
      ]
    ]
  },
  {
    "title": "Clustering without labels",
    "intro": "You have thousands of workload traces and no reliable workload categories. Can you group similar behaviors for capacity planning? The answer depends on what you mean by similar.",
    "sections": [
      [
        "Define the geometry",
        "Choose a vector per workload. CPU usage, peak memory and read/write ratio give one view. A normalized sequence of hourly demand gives another. Scale features deliberately. A large numerical range can dominate Euclidean distance and make the partition reflect a choice of units.",
        "**K-means** chooses k centers μ and assigns each example xᵢ to a center indexed by cᵢ. The objective sums squared distances within groups.",
        "=J = Σᵢ ‖xᵢ − μ[cᵢ]‖²"
      ],
      [
        "Alternate two simple updates",
        "Initialize centers, assign every example to its nearest center, then replace each center by the mean of its assigned examples. The assignment step minimizes cost for fixed centers. The mean minimizes squared distance for a fixed nonempty cluster. Each update can only maintain or decrease the objective.",
        "Different starting points can lead to different local solutions. K-means++ spreads out initial seeds using squared distance to the nearest chosen center. Run several starts and inspect stability. Empty clusters need a policy such as reseeding at a poorly represented point."
      ],
      [
        "Check whether clusters mean anything",
        "More centers can always maintain or lower the best possible cost. Use held-out utility, stability under resampling and inspection of representative cases to choose k. A silhouette score compares each point’s average distance within its own cluster with the smallest average distance to another cluster.",
        "K-means favors compact groups. **DBSCAN** connects nearby dense regions using a radius ε and minimum neighborhood size. Core points meet that count, border points lie near a core, and isolated points may be marked noise. A single radius struggles with highly variable densities."
      ]
    ],
    "examples": [
      [
        "A one-dimensional update",
        "Take points 1, 2, 8 and 9 with centers 1 and 8. Assignments are {1,2} and {8,9}. The cost is 0 + 1 + 0 + 1 = 2. Updating centers to 1.5 and 8.5 lowers it to 4 × 0.25 = 1."
      ],
      [
        "A sparse outlier",
        "Consider 0, 0.1, 0.2 and 5. With ε = 0.15 and a minimum count of 3 including the point itself, 0.1 is a core point. Its two neighbors are borders. The point at 5 is noise. Inspect its trace before assigning operational meaning."
      ]
    ],
    "code": "from statistics import mean\n\npoints, centers = [1, 2, 8, 9], [1, 8]\nfor _ in range(3):\n    groups = [[] for _ in centers]\n    for x in points:\n        j = min(range(len(centers)), key=lambda i: abs(x-centers[i]))\n        groups[j].append(x)\n    centers = [mean(g) if g else c for g, c in zip(groups, centers)]\nprint(groups, centers)  # [[1, 2], [8, 9]] [1.5, 8.5]",
    "task": "A point’s average distance to its own cluster is a = 2. Its smallest average distance to any other cluster is b = 5. Evaluate its silhouette (b − a) / max(a, b). What if a and b switch?",
    "solution": "The first silhouette is 3/5 = 0.6. Switching gives −0.6, suggesting the point is closer on average to another cluster. Verify whether the distance function captures the similarity relevant to the application.",
    "quiz": [
      "A run with 10 centers has lower within-cluster cost than one with 3. What does this establish?",
      [
        "Ten natural classes exist",
        "The ten-center fit has lower squared reconstruction cost",
        "Ten groups will be more useful to operators"
      ],
      1,
      "Extra centers give more flexibility. Their utility requires separate evidence, such as improved capacity forecasts."
    ],
    "refs": [
      [
        "What is k-means clustering?",
        "https://developers.google.com/machine-learning/clustering/kmeans/overview",
        "Google · Machine Learning"
      ],
      [
        "Clustering",
        "https://scikit-learn.org/stable/modules/clustering.html",
        "scikit-learn · User guide"
      ],
      [
        "DBSCAN neighborhood parameters",
        "https://scikit-learn.org/stable/modules/generated/sklearn.cluster.DBSCAN.html",
        "scikit-learn · API reference"
      ]
    ]
  },
  {
    "title": "Principal component analysis",
    "intro": "A telemetry system records hundreds of correlated measurements. Could a small set of coordinates summarize most of their variation? Principal component analysis, or PCA, finds a linear representation that makes this tradeoff measurable.",
    "sections": [
      [
        "Find a direction of high variance",
        "Arrange n samples as rows of a matrix X. Subtract the training mean of each column to form Xc. The projection of one centered row onto a unit vector v is its dot product with v. The sample variance of the projected column is a quadratic form in the covariance matrix C.",
        "=C = Xcᵀ Xc / (n − 1)     variance = vᵀ C v",
        "Maximize this expression subject to vᵀv = 1. Differentiating the constrained objective gives Cv = λv. The leading eigenvector is the first principal direction. Its eigenvalue equals the variance captured along that direction. Subsequent directions are orthogonal and ordered by decreasing eigenvalue."
      ],
      [
        "Compress and reconstruct",
        "Collect the first k directions as columns of Vₖ. The reduced coordinates are Z = Xc Vₖ. To reconstruct, rotate back and restore the mean.",
        "=X̂ = Z Vₖᵀ + column means",
        "This projection minimizes squared reconstruction error among k-dimensional linear subspaces of the centered data. In practice compute a singular value decomposition Xc = UΣVᵀ. Squared singular values divided by n − 1 give the covariance eigenvalues, avoiding explicit construction of a potentially huge covariance matrix."
      ],
      [
        "Choose the scale and dimension",
        "PCA centers inputs. Standardization is a separate choice that changes which variations count. Inspect the cumulative fraction of total variance retained and test downstream performance. A low-variance direction can contain the entire class signal, and uncorrelated components can still be statistically dependent. Learn the mean and directions inside each training fold."
      ]
    ],
    "examples": [
      [
        "Two redundant sensors",
        "Suppose centered readings are (−2, −2), (0, 0), (2, 2). The first direction is (1, 1)/√2 up to sign. The last point projects to 2√2. Multiplying that scalar by the direction exactly recovers (2, 2). The perpendicular component has zero variance."
      ],
      [
        "A compression budget",
        "For covariance eigenvalues 9, 3 and 1, retaining two components preserves 12/13 ≈ 92.3% of sample variance. With 101 observations the total squared reconstruction error is (101 − 1) × 1 = 100, or about 0.99 per row."
      ]
    ],
    "code": "from math import sqrt\n\ndirection = (1/sqrt(2), 1/sqrt(2))\nfor row in [(-2, -2), (0, 0), (2, 2), (3, 1)]:\n    z = sum(x*v for x, v in zip(row, direction))\n    recovered = [round(z*v, 5) for v in direction]\n    print(row, recovered)\n# The off-axis point (3, 1) projects to [2.0, 2.0].",
    "task": "A sensor pair has training mean (10, 20). Keep the single direction (1, 1)/√2. Project and reconstruct the new reading (13, 21). Find its squared reconstruction error.",
    "solution": "Centering gives (3, 1). The score is 4/√2 = 2√2, which maps back to (2, 2). Add the mean to obtain (12, 22). The residual (1, −1) has squared length 2.",
    "quiz": [
      "An implementation returns the opposite sign for a principal direction. What happens to reconstruction when its projection uses that same direction?",
      [
        "It stays the same",
        "It reflects across the origin",
        "Its error doubles"
      ],
      0,
      "Both the score and the direction change sign. Their product is unchanged."
    ],
    "refs": [
      [
        "A Tutorial on Principal Component Analysis",
        "https://arxiv.org/abs/1404.1100",
        "Jonathon Shlens · 2014"
      ],
      [
        "Decomposing signals in components",
        "https://scikit-learn.org/stable/modules/decomposition.html",
        "scikit-learn · User guide"
      ],
      [
        "PCA and explained variance",
        "https://scikit-learn.org/stable/modules/generated/sklearn.decomposition.PCA.html",
        "scikit-learn · API reference"
      ]
    ]
  }
];
