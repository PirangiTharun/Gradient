window.course[3] = [
  {
    "title": "Designing a dataset",
    "intro": "Suppose a build system could warn teams about slow jobs before they start. You already have a warehouse full of events. Which events belong together, and what should one prediction mean?",
    "sections": [
      [
        "Choose the unit of prediction",
        "A **sample** is one opportunity to make a decision. If the scheduler acts once when a job enters the queue, create one row per submission. A job that emits a thousand log messages should carry the same weight as a quiet job unless your objective explicitly says otherwise.",
        "Write a contract for the dataset. Name the entity, prediction time, available inputs or **features**, outcome or **label**, and the deadline for observing it. Keep an identifier for joins and auditing. Decide separately if it belongs among the features."
      ],
      [
        "Turn events into examples",
        "Use a point-in-time join. For each submission, look up the latest feature values actually available by submission time. An event stamped 10:00 that reached the feature service at 10:05 cannot inform a 10:02 decision.",
        "=y = 1 if completion time − submission time > 10 min, else 0",
        "If a job is still running after eleven minutes, you know this binary outcome even though the final duration is unknown. A job observed for just three minutes is still unresolved. Design an explicit rule for cancellations."
      ],
      [
        "Leave an audit trail",
        "Record collection dates, exclusions, consent or usage constraints, schema, units and source versions in a dataset description. Check uniqueness at the intended grain, null rates by service and whether outcome counts match the event system. Save the transformation code alongside a versioned snapshot so a surprising score can be reproduced."
      ]
    ],
    "examples": [
      [
        "A join that triples a label",
        "Two jobs finish in 5 and 20 minutes. The slow one has three log rows and the fast one has one. A naive join produces three positives out of four, or 75%. Grouping by job before joining gives one positive out of two, or 50%."
      ],
      [
        "A dashboard with two clocks",
        "At 14:00, the most recent available queue count is 9. A correction arrives at 14:04 saying the true count at 14:00 was 12. Train the scheduler with 9 so its inputs match the information it will have when serving."
      ]
    ],
    "code": "# Minutes from midnight. None means still running.\njobs = [(1, 0, 5), (2, 4, 18), (3, 19, None), (4, 5, None)]\nnow = 22\nlabels = {}\nfor job, start, finish in jobs:\n    elapsed = (now if finish is None else finish) - start\n    if finish is not None or elapsed > 10:\n        labels[job] = int(elapsed > 10)\nprint(labels)  # {1: 0, 2: 1, 4: 1}",
    "task": "A team predicts the number of tickets arriving tomorrow for each product. How do you represent a day when a product receives no tickets?",
    "solution": "Create a product-by-day grid for active products and left-join counts. Assign zero when collection is confirmed complete. Flag missing telemetry as unknown. Omitting quiet days would train on a population conditioned on receiving at least one ticket.",
    "quiz": [
      "A table contains one row per request attempt. The decision occurs once per user request. Which operation best aligns training with serving?",
      [
        "Count every retry as a separate example",
        "Build one row per request with features available at the decision",
        "Use the final retry count as the first input"
      ],
      1,
      "Each request gets one vote. The final retry count is still in the future when the decision occurs."
    ],
    "refs": [
      [
        "Framing an ML problem",
        "https://developers.google.com/machine-learning/problem-framing/ml-framing",
        "Google · Machine Learning"
      ],
      [
        "Datasheets for Datasets",
        "https://arxiv.org/abs/1803.09010",
        "Gebru et al. · 2018"
      ]
    ]
  },
  {
    "title": "Sampling and labeling",
    "intro": "A support team marks every escalated ticket as urgent. A model trained on those labels may learn which customers know how to escalate. How can you measure the gap between the recorded label and the outcome you care about?",
    "sections": [
      [
        "Start with the population",
        "Name the population you expect at prediction time. Compare it with the examples that can enter your dataset and the subset that actually received labels. A random sample of reviewed cases can still exclude tickets nobody reviewed. Inspect counts by language, channel, time and other relevant slices.",
        "Separate **selection bias** from random variation. More data narrows sampling noise around the process that generated the sample. It cannot reveal how a group missing entirely from collection would behave."
      ],
      [
        "Specify the judgment",
        "Define urgency through observable evidence such as a blocked workflow with no workaround. Include borderline cases and a rule for insufficient information. Have two people label an overlapping sample independently. Compare disagreements by category, revise ambiguous instructions, then recheck a fresh sample.",
        "A proxy such as escalation is cheap and can scale. Use independent labels to measure how often it misses the desired concept. Agreement alone cannot catch a misconception shared by every reviewer."
      ],
      [
        "Recover population estimates",
        "For sampling with known, positive inclusion probabilities, weight each retained item by the inverse of its probability. A weighted proportion divides the weighted positive count by total weight.",
        "=wᵢ = 1 / P(item i is sampled)",
        "Large weights make estimates sensitive to a few cases. Document the sampling rule and reserve a representative evaluation set. Training on a balanced subset can also change the interpretation of predicted probabilities."
      ]
    ],
    "examples": [
      [
        "Rare incidents",
        "Keep all 100 incidents and 1% of the 9,900 ordinary events. If 99 ordinary events remain, the sample looks 50.3% positive. Weight each ordinary event by 100. The weighted rate is 100 / (100 + 9,900) = 1%."
      ],
      [
        "When reviewers agree by default",
        "Of 100 tickets, two reviewers agree on 92 routine and 2 urgent cases. They differ on the remaining 6. Agreement is 94%, yet only 2 of 8 tickets that anyone flagged were flagged by both. Start the guideline review with those six disagreements."
      ]
    ],
    "code": "# Each tuple is (observed count, positive label, inclusion rate).\nsample = [(100, 1, 1.0), (99, 0, 0.01)]\ntotal = sum(n / p for n, y, p in sample)\npositives = sum(n * y / p for n, y, p in sample)\nprint(f\"{positives / total:.1%}\")  # 1.0%",
    "task": "You retained every mobile session and one in five desktop sessions. Of 200 mobile sessions, 20 fail. Of 100 retained desktop sessions, 5 fail. Estimate the overall failure rate.",
    "solution": "The weighted counts are 20 + 5 × 5 = 45 failures in 200 + 100 × 5 = 700 sessions, or 6.43%. The raw sample gives 25 / 300 = 8.33%, overweighting the higher-risk mobile group.",
    "quiz": [
      "No night-shift events enter the dataset. What would let you measure night-shift accuracy?",
      [
        "Collect and label a representative night-shift sample",
        "Give daytime samples double weight",
        "Duplicate rare daytime failures"
      ],
      0,
      "Night-shift inclusion probability is zero. Reweighting observed daytime cases gives no direct evidence about the missing group."
    ],
    "refs": [
      [
        "Datasets: Labels",
        "https://developers.google.com/machine-learning/crash-course/overfitting/labels",
        "Google · Machine Learning Crash Course"
      ],
      [
        "Class-imbalanced datasets",
        "https://developers.google.com/machine-learning/crash-course/overfitting/imbalanced-datasets",
        "Google · Machine Learning Crash Course"
      ],
      [
        "Datasheets for Datasets",
        "https://arxiv.org/abs/1803.09010",
        "Gebru et al. · 2018"
      ]
    ]
  },
  {
    "title": "Feature engineering and preprocessing",
    "intro": "A nearest-neighbor model treats a one-second change differently depending on whether the database stores seconds or milliseconds. Feature representation quietly decides which patterns are easy for a model to use.",
    "sections": [
      [
        "Make distance meaningful",
        "A feature transformer converts raw values into a numerical representation. With **standardization**, store the training mean μ and population standard deviation σ for each column, then apply the same transformation to every later observation.",
        "=z = (x − μ) / σ",
        "A change of one training standard deviation now moves any nonconstant feature by one unit. This helps distance metrics, gradient optimization and penalties on coefficients. A constant column has σ = 0. Drop it or use a scale of 1. Outliers can inflate σ, so consider median and interquartile range for heavy tails."
      ],
      [
        "Encode categories and missingness",
        "A numeric code such as 1, 2, 3 invents distances between unordered categories. **One-hot encoding** uses a separate indicator for each known value. Plan an unknown category or a documented fallback for new values. Rare, high-cardinality categories can consume memory and encourage memorization.",
        "For a missing duration, the training median provides a simple fill value. A second indicator can distinguish missing measurements from genuine median values. Check whether that signal depends on a collection process likely to change."
      ],
      [
        "Build one fitted pipeline",
        "Split the raw observations first. Fit the encoder, imputer and scaler on training rows and serialize their state with the model. During cross-validation, learn this state separately inside each fold. Include a test that sends one raw example through both training and serving code."
      ]
    ],
    "examples": [
      [
        "A clock that wraps",
        "The hours 23 and 0 differ by 23 as integers. Encode hour h with cos(2πh/24) and sin(2πh/24). Their distance becomes about 0.261, exactly the same as the distance from 0 to 1. The model can learn a smooth daily pattern."
      ],
      [
        "An unfamiliar region",
        "The training vocabulary is north, south, unknown. Encode south as [0, 1, 0]. Map east to [0, 0, 1] at inference. Track the unknown rate. A sudden spike could mean a region launched or a field was renamed."
      ]
    ],
    "code": "from statistics import mean, pstdev\nfrom math import cos, sin, tau\n\ntrain = [10, 20, 30]\ncenter, scale = mean(train), pstdev(train) or 1\ndef features(ms, hour):\n    angle = tau * hour / 24\n    return ((ms - center) / scale, cos(angle), sin(angle))\n\nprint([round(v, 3) for v in features(30, 6)])\n# [1.225, 0.0, 1.0]",
    "task": "Train on [2, 4, 6] and transform a future reading of 8. What happens if you refit the scaler on a batch containing just this reading?",
    "solution": "The training mean is 4 and σ = √(8/3), so 8 maps to about 2.45. A single-item batch has mean 8 and zero spread. With a unit-scale fallback the refit would map every singleton to zero.",
    "quiz": [
      "Which model is usually least sensitive to changing one feature from seconds to milliseconds?",
      [
        "Euclidean nearest neighbors",
        "Ridge regression with a fixed penalty",
        "A decision tree considering all ordered split points"
      ],
      2,
      "The positive unit conversion preserves the ordering and available partitions. Distances and coefficient penalties respond to scale."
    ],
    "refs": [
      [
        "Preprocessing data",
        "https://scikit-learn.org/stable/modules/preprocessing.html",
        "scikit-learn · User guide"
      ],
      [
        "Common pitfalls and recommended practices",
        "https://scikit-learn.org/stable/common_pitfalls.html",
        "scikit-learn · User guide"
      ]
    ]
  },
  {
    "title": "Splitting data and preventing leakage",
    "intro": "A model scores 99% on historical tickets and struggles with the next release. Before changing the model, check whether the evaluation gave it an advantage it could never have in use.",
    "sections": [
      [
        "Ask what will be new",
        "A **training set** determines parameters. A **validation set** guides choices such as architecture, regularization, stopping time and threshold. A **test set** estimates performance after those choices are fixed. Repeatedly using test results to choose the best version turns the test into another validation set.",
        "Randomly split rows when examples are sufficiently independent and future cases resemble the same population. Stratifying by class helps preserve label proportions. When the goal involves unseen users, projects or documents, assign each group to one split. For future events, use chronological boundaries."
      ],
      [
        "Respect the label horizon",
        "Suppose each row predicts whether a user returns within seven days. A row from June 29 needs information through July 6. A model trained on July 1 cannot know its full outcome. Only use training labels whose observation windows have closed and whose results have arrived.",
        "=latest training decision ≤ cutoff − outcome window − reporting delay",
        "This bound assumes fixed windows and delays. With variable arrival times, check each row’s actual label availability. When use involves both new entities and future dates, test both constraints together."
      ],
      [
        "Trace suspiciously strong features",
        "**Leakage** happens when evaluation or training uses information unavailable in the intended workflow. Inspect features with startling predictive power. Trace them back to their creation time, audit duplicate content across splits, and fit every learned transform only on training data. A deliberate baseline using a few trusted fields provides a useful comparison."
      ]
    ],
    "examples": [
      [
        "Two patches for the same bug",
        "A patch and its near-identical backport land in different folds. A model can recognize the patch text. Group both by the original issue ID when evaluating on new issues. If duplicate reports are normal in production, measure that case separately."
      ],
      [
        "A field with a future",
        "At ticket creation the resolution code is empty. An export captured after closure stores “replaced” or “refunded.” A model using that field predicts refunds perfectly. Reconstruct a creation-time snapshot and drop all fields that are assigned later."
      ]
    ],
    "code": "# Day 20 is the moment the training snapshot is built.\ncutoff, horizon, delay = 20, 7, 1\ndays = list(range(1, 31))\ntrain = [d for d in days if d + horizon + delay <= cutoff]\ntest = [d for d in days if d > cutoff]\nassert max(train) == 12 and min(test) == 21\nprint(\"Unresolved days:\", days[len(train):cutoff])  # 13…20",
    "task": "You predict build failures for brand-new repositories next quarter. Describe a holdout that tests both novelty and time. What happens to older repositories active next quarter?",
    "solution": "Choose a quarter boundary. Train on eligible earlier runs with labels available by that date. Score next-quarter runs from repositories first seen after the boundary, checking that forks do not duplicate training content. Report returning repositories as a separate slice if they also matter.",
    "quiz": [
      "You fit PCA on all inputs before a train/test split. Labels were hidden. Is the evaluation clean for a model that must handle unseen inputs?",
      [
        "Yes, because PCA ignores labels",
        "No, the held-out feature distribution influenced the learned projection",
        "Yes, if both sets have equal size"
      ],
      1,
      "PCA learns the center and directions from data. Fit it on training inputs, then transform held-out examples with that fitted projection."
    ],
    "refs": [
      [
        "Dividing the original dataset",
        "https://developers.google.com/machine-learning/crash-course/overfitting/dividing-datasets",
        "Google · Machine Learning Crash Course"
      ],
      [
        "Common pitfalls and recommended practices",
        "https://scikit-learn.org/stable/common_pitfalls.html",
        "scikit-learn · User guide"
      ],
      [
        "Cross-validation: Evaluating estimator performance",
        "https://scikit-learn.org/stable/modules/cross_validation.html",
        "scikit-learn · User guide"
      ]
    ]
  },
  {
    "title": "Metrics, costs and decision thresholds",
    "intro": "Your incident detector catches every outage, but wakes the team hundreds of times a week. To decide whether it helps, separate the quality of its probability estimates from the cost of acting on them.",
    "sections": [
      [
        "Count the four outcomes",
        "Choose a positive class and a score threshold. A true positive (TP) is a correctly flagged incident. A false positive (FP) is a needless alert. A false negative (FN) is a missed incident. A true negative (TN) is a quiet period correctly ignored.",
        "=precision = TP / (TP + FP)     recall = TP / (TP + FN)",
        "Precision asks how often an alert is right. Recall asks how many incidents were caught. F1 = 2TP / (2TP + FP + FN) combines them while ignoring TN. Report raw counts too. With zero alerts, precision is undefined."
      ],
      [
        "Choose the action",
        "For a calibrated probability p, a false alert costing A and a miss costing M, assume correct decisions cost zero. Alerting costs (1 − p)A in expectation. Staying quiet costs pM. Solving the inequality yields a threshold.",
        "=alert when p > A / (A + M)",
        "If probabilities are unreliable, compare empirical costs across thresholds on validation data. For a hard review capacity, evaluate the top k cases in each real scheduling window."
      ],
      [
        "Evaluate the scores themselves",
        "Vary the threshold to trace precision versus recall. The positive fraction provides the precision baseline for random ranking. ROC curves plot recall against the false-positive rate FP / (FP + TN). A small rate can still mean many alerts in a large negative population.",
        "Check calibration separately. Among comparable cases assigned a probability near 0.8, roughly 80% should be positive. Use a reliability plot and a probability loss such as the mean squared probability error, also called the **Brier score** for binary labels."
      ]
    ],
    "examples": [
      [
        "The 99% trap",
        "Of 10,000 windows, 100 have incidents. Staying quiet scores 99% accuracy and zero recall. A detector with 80 true alerts and 120 false alerts reaches 80% recall and 40% precision, at 98.6% accuracy."
      ],
      [
        "A cost-sensitive alert",
        "A needless alert costs 2 units and a miss costs 18. The threshold is 2 / 20 = 0.1. At p = 0.2, alerting costs 1.6 in expectation and silence costs 3.6. Alert even though the event is less likely than its absence."
      ]
    ],
    "code": "scores = [0.9, 0.6, 0.4, 0.1]\ntruth =  [1,   0,   1,   0]\nfor t in [0.3, 0.5, 0.8]:\n    fp = sum(s >= t and y == 0 for s, y in zip(scores, truth))\n    fn = sum(s < t and y == 1 for s, y in zip(scores, truth))\n    print(t, 2 * fp + 18 * fn)  # costs 2, 20, 18",
    "task": "A team can review 50 predictions a day. The top 50 contain 15 real defects out of 60 real defects that day. Compute precision and recall at this capacity.",
    "solution": "Precision at 50 is 15 / 50 = 30%. Recall at 50 is 15 / 60 = 25%. Even perfect ranking would recover at most 50 / 60 = 83.3% of the defects with this limit.",
    "quiz": [
      "A monotonic transformation squares each distinct probability in [0, 1]. What is preserved?",
      [
        "Calibration",
        "The selected cases at threshold 0.5",
        "The ranking of cases"
      ],
      2,
      "Squaring preserves the order on this interval. A probability of 0.6 becomes 0.36, changing its interpretation and possibly the action."
    ],
    "refs": [
      [
        "Accuracy, recall, precision, and related metrics",
        "https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall",
        "Google · Machine Learning Crash Course"
      ],
      [
        "Tuning the decision threshold for class prediction",
        "https://scikit-learn.org/stable/modules/classification_threshold.html",
        "scikit-learn · User guide"
      ],
      [
        "Probability calibration",
        "https://scikit-learn.org/stable/modules/calibration.html",
        "scikit-learn · User guide"
      ]
    ]
  },
  {
    "title": "Cross-validation and uncertainty",
    "intro": "Model B wins by two percentage points. Would it still win on another sample? Separate uncertainty in the test cases from variation in the entire process of training and choosing a model.",
    "sections": [
      [
        "Rotate the held-out fold",
        "In **k-fold cross-validation**, partition the development data into k folds. For each fold, fit the entire pipeline on the other k − 1 folds and predict the held-out fold. Each row receives an out-of-fold prediction. Use group-aware folds or forward time windows when a random split would leak information.",
        "For additive losses, weighting each fold’s mean loss by its number of examples gives the overall out-of-fold mean. For nonlinear metrics such as F1, averaging fold scores and pooling counts answer different questions. Decide which unit should count equally."
      ],
      [
        "Include selection in the estimate",
        "Trying more configurations can find one that looks good through luck. In **nested cross-validation**, each outer training split contains its own inner search. Refit the inner winner on the complete outer training split and score the untouched outer fold. This estimates the whole selection procedure.",
        "If you already have a representative, untouched test set, tune on development folds, refit on development data, and evaluate once on that test. The ordinary fold scores share overlapping training sets, so treating them as independent trials gives misleading error bars."
      ],
      [
        "Compare on the same cases",
        "To estimate test-sample uncertainty for two fixed models, bootstrap independent test units with replacement. Keep both predictions for each sampled unit together. Recompute the metric difference on every draw. The 2.5th and 97.5th percentiles give a simple approximate 95% interval.",
        "This interval can be unreliable for small or rare-event samples. It excludes retraining variability and future distribution shifts. Resample customers or time blocks when observations within them are correlated."
      ]
    ],
    "examples": [
      [
        "Two folds of unequal size",
        "Fold A gets 8 of 10 right. Fold B gets 45 of 50 right. Their unweighted average accuracy is 85%. Pooled accuracy is 53 / 60 = 88.3%. The first weights folds equally, the second weights cases equally."
      ],
      [
        "A paired experiment",
        "On 100 cases, B alone gets 12 right and A alone gets 8 right. They agree in correctness on the rest. B gains 4 percentage points. A paired resample containing 9 B-only wins and 11 A-only wins reverses the difference to −2 points."
      ]
    ],
    "code": "from random import Random\nfrom statistics import mean\n\nrng = Random(7)\ndelta = [1] * 12 + [-1] * 8 + [0] * 80\ndraws = sorted(mean(rng.choices(delta, k=len(delta)))\n               for _ in range(5000))\nprint(\"Observed gain:\", mean(delta))  # 0.04\nprint(\"Approximate interval:\", draws[125], draws[4874])",
    "task": "You compare 8 configurations using 4 inner folds and 5 outer folds. How many fits do you need, including refitting the winner inside each outer split?",
    "solution": "Each outer split needs 8 × 4 = 32 inner fits and one refit. Five outer splits need 165 fits. Choosing and training a final deployment model on all development data is a separate step.",
    "quiz": [
      "A test set contains 50 customers with 100 near-duplicate requests each. Which bootstrap best estimates uncertainty across new customers?",
      [
        "Resample customers and keep each customer’s requests together",
        "Resample individual requests independently",
        "Resample the five training folds"
      ],
      0,
      "The independent unit is closer to a customer. Independent request sampling would make the apparent sample size much larger than the effective one."
    ],
    "refs": [
      [
        "Cross-validation: Evaluating estimator performance",
        "https://scikit-learn.org/stable/modules/cross_validation.html",
        "scikit-learn · User guide"
      ],
      [
        "On Over-fitting in Model Selection and Subsequent Selection Bias in Performance Evaluation",
        "https://www.jmlr.org/papers/v11/cawley10a.html",
        "Cawley & Talbot · 2010"
      ],
      [
        "Bootstrap confidence intervals",
        "https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.bootstrap.html",
        "SciPy · Statistical functions"
      ]
    ]
  }
];
