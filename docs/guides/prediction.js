Object.assign(window.guides, {
  "forecast": {
    "title": "Time series forecasting",
    "subtitle": "Backtest future demand without borrowing tomorrow’s data.",
    "intro": "How many workers should run next Monday? You need a forecast at the time you schedule the workers. A shuffled train/test split lets the model see later weeks and can make a weak forecast look excellent.",
    "flow": [
      "Past observations",
      "Forecast origin",
      "Future horizon",
      "Error by lead"
    ],
    "mechanics": [
      "Define an origin, the latest time you can use, and a horizon, the number of steps into the future. In an expanding window the training prefix grows. A sliding window discards older observations to adapt to change. Match the retraining schedule to production.",
      "Start with persistence (the last observation) and a seasonal naïve predictor (the last value at the same seasonal position). Evaluate both at the same origins. Compare mean absolute error in business units. A positive average of actual minus predicted reveals systematic underestimation.",
      "Features have availability times. If the daily total arrives two days late, shift it accordingly. For overlapping windows purge training rows whose labels extend beyond the origin. Choose the gap from the label horizon and reporting delay."
    ],
    "setup": [
      "Use Python 3.11+. Each list holds daily job counts in ascending time order. The examples need no packages.",
      "Reserve a final week before choosing lag lengths. Simulate decisions using only what a scheduler knew at each origin."
    ],
    "examples": [
      {
        "title": "Compare seasonal and last-value forecasts",
        "body": "A queue repeats a low weekend. At each index, forecast the next observation from one or seven days earlier. Both forecasts use the same test days.",
        "lang": "Python",
        "code": "jobs = [10,12,11,12,10,2,1] * 3\nfor lag in [1, 7]:\n    errors = [abs(jobs[t]-jobs[t-lag]) for t in range(7, len(jobs))]\n    print(lag, round(sum(errors)/len(errors), 2))",
        "result": "A one-day lag misses the transition into Monday. A seven-day lag is exact only because this synthetic pattern repeats perfectly."
      },
      {
        "title": "Separate lead times",
        "body": "Issue a two-day forecast from each origin using a constant last observation. Do not refresh it after day one.",
        "lang": "Python",
        "code": "y = [10, 12, 14, 16, 18, 20]\nfor lead in (1, 2):\n    errors = [y[t+lead]-y[t] for t in range(2,len(y)-2)]\n    print(lead, sum(errors)/len(errors))",
        "result": "The signed error doubles from 2 to 4. A single pooled error hides the cost of planning further ahead."
      }
    ],
    "project": {
      "title": "Backtest a capacity planner",
      "steps": [
        "Generate eight weeks with a weekday pattern, gradual growth and one holiday. Keep the last week sealed.",
        "Compare persistence, weekly lag and the mean of the last three matching weekdays. Report MAE by horizon over weeks four through seven.",
        "Choose one candidate, simulate a two-day reporting delay and evaluate once on week eight. Write an assertion on every feature timestamp."
      ],
      "check": "Every feature existed at decision time, each candidate used identical origins and the report compares against a seasonal baseline."
    },
    "compare": "Use a temporal split whenever later observations depend on earlier ones. When predicting for entirely new customers, hold out customer identities as well.",
    "cost": "Refitting at every origin can dominate cost. Sample realistic decision times and retain at least several seasonal cycles.",
    "pitfall": "A centered moving average can include future values. Shift before rolling and test whether changing a future value affects an earlier prediction.",
    "quiz": [
      "When forecasting tomorrow at noon, which feature is unavailable?",
      [
        "Last Monday’s count",
        "Today’s final count",
        "Tomorrow’s scheduled release"
      ],
      1,
      "A final count for today has not arrived at noon. A published release calendar can already be known."
    ],
    "refs": [
      [
        "Rolling forecasting origin",
        "https://otexts.com/fpp3/toolbox.html#sec-tscv",
        "Hyndman & Athanasopoulos"
      ],
      [
        "TimeSeriesSplit and gap",
        "https://scikit-learn.org/stable/modules/generated/sklearn.model_selection.TimeSeriesSplit.html",
        "scikit-learn"
      ]
    ]
  },
  "anomaly": {
    "title": "Anomaly detection",
    "subtitle": "Separate unusual observations from actionable incidents.",
    "intro": "One stalled queue can be hidden by an ordinary overall average. Detect atypical behavior at the queue level, then tune the alert policy to the investigation budget.",
    "flow": [
      "Baseline",
      "Anomaly score",
      "Alert policy",
      "Review"
    ],
    "mechanics": [
      "Outlier detection studies a contaminated sample. Novelty detection fits a mostly clean reference population and scores later arrivals. A score measures departure from the learned reference. It cannot identify the cause of an incident.",
      "For a single measurement, median absolute deviation (MAD) gives a robust scale. Divide the centered value by 1.4826 times MAD for an approximately standard-deviation scale under a normal reference. The factor does not make heavy-tailed data normal.",
      "Isolation Forest recursively splits random features at random thresholds. Rare, separated points can be isolated with fewer splits. In scikit-learn low `score_samples` values indicate more unusual observations. The contamination setting determines a decision threshold, not a calibrated incident probability."
    ],
    "setup": [
      "Run the robust baseline in Python 3.11+. For the second example install `python -m pip install scikit-learn`.",
      "Use separate training, threshold-selection and evaluation periods. Split by incident so repeated messages about the same outage stay together."
    ],
    "examples": [
      {
        "title": "Score a latency spike",
        "body": "Fit the reference without the new observation. A scale floor of one millisecond represents measurement precision.",
        "lang": "Python",
        "code": "from statistics import median\nbase = [98, 99, 100, 101, 102]\nm = median(base)\nmad = median(abs(x-m) for x in base)\nfor x in (101, 150):\n    print(round((x-m)/max(1, 1.4826*mad), 2))",
        "result": "101 is about 0.67 robust units above the center. The 150 ms observation exceeds 33 units. A zero MAD calls for a meaningful floor."
      },
      {
        "title": "Rank two signals together",
        "body": "Fit latency and queue depth together. Preserve raw scores to tune the alert budget after fitting.",
        "lang": "Python",
        "code": "from sklearn.ensemble import IsolationForest\nX = [[95+i%11, 1+i%5] for i in range(110)]\nmodel = IsolationForest(random_state=7).fit(X)\nscores = model.score_samples([[100,3], [300,40]])\nprint(scores, scores.argmin())",
        "result": "The second row is more unusual. Tree partitions need not distinguish two points that both sit far beyond all training ranges."
      }
    ],
    "project": {
      "title": "Design an on-call alert budget",
      "steps": [
        "Simulate a daily peak and inject five sustained outages into three weeks of minute-level traffic. Reserve a later week for evaluation.",
        "Compare a global baseline with hour-of-day baselines. Group adjacent threshold crossings into incidents.",
        "Tune for at most three investigations per day. Report incident recall, false alarms per day and time to the first alert."
      ],
      "check": "An outage producing 20 consecutive scores counts as one incident. The test report includes a normal peak and a missed or delayed alert."
    },
    "compare": "Use robust thresholds for an interpretable one-dimensional signal. Try isolation trees when multiple signals interact. With enough reliable incident labels, compare a supervised baseline.",
    "cost": "Scoring every log line can overwhelm reviewers. Aggregate into windows with a clear time unit and track the number of distinct incidents.",
    "pitfall": "When every Monday trips the detector, examine seasonality and deployment changes before loosening the global threshold.",
    "quiz": [
      "What does an extreme isolation score establish?",
      [
        "The event is unusual for the fitted baseline",
        "The service has failed",
        "The score is an outage probability"
      ],
      0,
      "A high-priority anomaly can be a legitimate release spike. Verify the business impact independently."
    ],
    "refs": [
      [
        "Novelty and outlier detection",
        "https://scikit-learn.org/stable/modules/outlier_detection.html",
        "scikit-learn"
      ],
      [
        "IsolationForest",
        "https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html",
        "scikit-learn"
      ]
    ]
  },
  "calibration": {
    "title": "Calibration and conformal prediction",
    "subtitle": "Measure confidence quality and build prediction intervals.",
    "intro": "A classifier assigns 90% confidence to urgent tickets. How often is it right? A separate problem arises when predicting wait time in minutes. How wide must an interval be to cover most future outcomes?",
    "flow": [
      "Train model",
      "Calibrate",
      "Freeze rule",
      "Check coverage"
    ],
    "mechanics": [
      "Calibration asks whether outcomes occur at the rate a model predicts. Group similar probabilities and compare each bin’s mean prediction with its observed frequency. Show counts because a tiny bin can be misleading. A Brier score averages squared probability error and reflects both calibration and discrimination.",
      "For split conformal regression, freeze the model, collect absolute errors on a fresh calibration set of size n and take the ceil((n+1)(1−α)) ranked error, counting from one. Expand a new point estimate by this radius on each side. If the rank exceeds n, the conservative interval is unbounded.",
      "Under exchangeability of calibration and test examples, this gives marginal coverage of at least 1−α. It does not guarantee coverage for each individual or subgroup. Time drift, repeated users and tuning on calibration outcomes can invalidate the ordinary argument."
    ],
    "setup": [
      "Use Python 3.11+ with the standard library. Separate training, calibration and final evaluation examples before inspecting outcomes.",
      "Decide whether you need probabilities for binary events or intervals around a numeric prediction. The two exercises use different targets."
    ],
    "examples": [
      {
        "title": "Check confidence against observed outcomes",
        "body": "Each row pairs a probability with an observed binary outcome. Inspect the high-confidence bin on its own.",
        "lang": "Python",
        "code": "rows = [(0.9,1),(0.9,0),(0.2,0),(0.2,0)]\nfor p in (0.2, 0.9):\n    ys = [y for score,y in rows if score == p]\n    print(p, len(ys), sum(ys)/len(ys))\nprint(round(sum((p-y)**2 for p,y in rows)/len(rows), 3))",
        "result": "The 0.9 bin has one positive out of two. The Brier score is 0.225. These bins are too small to estimate a reliable recalibration function."
      },
      {
        "title": "Size an interval for a new job",
        "body": "Use nine absolute errors in minutes and target 80% marginal coverage. Compute the finite-sample rank explicitly.",
        "lang": "Python",
        "code": "from math import ceil, inf\nerrors = sorted([1,3,2,2,5,3,4,1,8])\nrank = ceil((len(errors)+1)*0.8)\nradius = (errors+[inf])[rank-1]\nprint(rank, 20-radius, 20+radius)",
        "result": "The eighth error is 5. A prediction of 20 minutes becomes [15, 25]. At 95% with nine errors the conservative radius would be infinite."
      }
    ],
    "project": {
      "title": "Audit a queue-time predictor",
      "steps": [
        "Generate two job classes with equal mean wait but different noise levels. Keep three disjoint splits.",
        "Compute an 80% interval from pooled calibration residuals. Freeze the radius. Report coverage and mean width overall and per class.",
        "Repeat with class-specific calibration sets. Count samples and handle groups too small to yield finite intervals."
      ],
      "check": "The report exposes any gap between overall and class coverage, documents the exchangeability assumption and never chooses a radius using test labels."
    },
    "compare": "Use reliability diagrams before routing by probability. Use prediction intervals when a range helps a user plan. They answer different questions.",
    "cost": "Independent calibration uses data you could otherwise train on. Smaller groups can produce wider or unstable intervals.",
    "pitfall": "If a reported interval covers everything, check its width. Coverage alone rewards an uninformative interval.",
    "quiz": [
      "Which split sets the conformal radius?",
      [
        "The final test split",
        "Rows already used for fitting",
        "A separate calibration split"
      ],
      2,
      "The frozen model’s errors on fresh calibration examples determine the rank threshold."
    ],
    "refs": [
      [
        "Reliability diagrams",
        "https://scikit-learn.org/stable/modules/calibration.html",
        "scikit-learn"
      ],
      [
        "A Gentle Introduction to Conformal Prediction",
        "https://arxiv.org/abs/2107.07511",
        "Angelopoulos & Bates"
      ]
    ]
  },
  "interpretability": {
    "title": "Model explanations and fairness audits",
    "subtitle": "Measure what a predictor uses and who experiences its errors.",
    "intro": "A support classifier performs well overall, yet a small queue rarely gets urgent tickets escalated. Combine model explanations with an audit of outcomes. Neither one substitutes for the other.",
    "flow": [
      "Held-out rows",
      "Perturb feature",
      "Slice errors",
      "Review impact"
    ],
    "mechanics": [
      "Permutation importance compares a baseline score with the score after shuffling one feature on held-out rows. A large drop indicates reliance under that perturbation. Correlated substitutes can hide importance. Independent shuffling can also create implausible feature combinations.",
      "SHAP assigns feature contributions relative to a background expectation. For a compatible additive explainer they sum with the base value to the explained output, sometimes in log-odds units. Report the background population and output scale. Changing either changes the interpretation.",
      "Compare false-negative rates among actual positives when missed escalations are costly. Compare false-positive rates among actual negatives when unnecessary escalation causes harm. Track denominators, missing labels and uncertainty. A gap is a starting point for investigation."
    ],
    "setup": [
      "Use Python 3.11+. The examples use synthetic service queues and simple rules so you can inspect each operation.",
      "Write down which error harms the user before choosing a group metric. Keep audit labels separate from model inputs."
    ],
    "examples": [
      {
        "title": "Perturb a useful feature",
        "body": "The first column flags a deadline. Rotate that column while leaving the original targets fixed. This single permutation illustrates the calculation.",
        "lang": "Python",
        "code": "rows = [(1,4), (0,3), (1,2), (0,1)]\ny = [1,0,1,0]\ndef score(X):\n    return sum(a == t for (a,_),t in zip(X,y))/len(y)\nshift = [(rows[i-1][0],b) for i,(_,b) in enumerate(rows)]\nprint(score(rows), score(rows)-score(shift))",
        "result": "Accuracy drops by 1.0 on this adversarial rotation. For a real estimate use many random permutations and show their spread."
      },
      {
        "title": "Expose the small queue",
        "body": "The numerator is missed urgent requests and the denominator is actual urgent requests. Skip empty denominators explicitly.",
        "lang": "Python",
        "code": "queues = {\"main\": (2,100), \"beta\": (2,5), \"new\": (0,0)}\nfor key,(miss,n) in queues.items():\n    print(key, miss/n if n else None)\nprint(4/105)",
        "result": "Pooled misses are about 3.8%, yet beta misses 40%. With only five positive cases, collect more evidence and show uncertainty."
      }
    ],
    "project": {
      "title": "Build a model review sheet",
      "steps": [
        "Fit a simple classifier with a useful feature, a noisy copy and an irrelevant ID. Measure held-out performance.",
        "Permute each feature and then both correlated features together. Compare the drops and record any unrealistic combinations.",
        "Audit missed positives by queue, sample failures for labeling errors and test a proposed fix on a second time period."
      ],
      "check": "The sheet gives denominators, a defined error cost, an explanation of correlated features and a clear distinction between reliance and causality."
    },
    "compare": "Use permutation importance for a global audit. Use a local explanation for a specific prediction. Measure actual errors to assess impact.",
    "cost": "Permutation tests require repeated inference per feature. Use a representative sample and a fixed seed to compare runs.",
    "pitfall": "A missing rate is different from zero. Retain empty groups in the report and collect labels before drawing a conclusion.",
    "quiz": [
      "Two features are near duplicates. Why might each score low individually?",
      [
        "The target is random",
        "One can substitute for the other",
        "The score proves both are irrelevant"
      ],
      1,
      "Shuffling one leaves its substitute intact. Grouped perturbations reveal the combined dependence."
    ],
    "refs": [
      [
        "Permutation importance",
        "https://scikit-learn.org/stable/modules/permutation_importance.html",
        "scikit-learn"
      ],
      [
        "Assessing common fairness metrics",
        "https://fairlearn.org/main/user_guide/assessment/common_fairness_metrics.html",
        "Fairlearn"
      ],
      [
        "Understanding model predictions with SHAP",
        "https://shap.readthedocs.io/en/latest/",
        "SHAP"
      ]
    ]
  }
})
