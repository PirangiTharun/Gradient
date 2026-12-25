Object.assign(window.projects, {
  "forecast-audit": {
    "title": "Backtest a capacity forecast",
    "subtitle": "Choose a forecast before measuring the final week.",
    "intro": "A scheduler must order workers a day ahead. Evaluate two tiny predictors against a growing workload with weekday peaks and a one-off incident. Then change when observations become available and see which strategy remains feasible.",
    "time": 55,
    "flow": [
      "Daily jobs",
      "Rolling origins",
      "Select lag",
      "Held-out week"
    ],
    "file": "forecast_audit.py",
    "setup": [
      "Use Python 3.11+ in the download directory. The script generates eight weeks of synthetic job counts from a known pattern and imports only the standard library.",
      "Days have zero-based indexes. Days 0–20 provide initial history, 21–48 compare predictors and 49–55 form the final week. This is one-step forecasting. At each origin, past observations become available for the next decision."
    ],
    "related": [
      "forecast",
      "anomaly",
      "calibration",
      "interpretability"
    ],
    "lang": "Terminal",
    "code": "python forecast_audit.py --test\npython forecast_audit.py",
    "expect": "The validation table compares lags of one and seven days. The weekly predictor wins on this fixture. Signed bias above zero means the service needs more capacity than predicted.",
    "project": {
      "title": "Decide how many workers to reserve",
      "steps": [
        "Print the forecast, actual and error for day 39. Explain why that incident can also distort the prediction for day 46.",
        "Add a predictor that takes the median of the last three observations for the same weekday. Use only the history passed into the function.",
        "Replace MAE with a business cost of three units per missed job and one per excess job. Decide on a rule using validation days only.",
        "Simulate a two-day reporting delay. Reject ineligible lags and retest the remaining candidates. Use a newly generated final week if you already inspected the original."
      ],
      "check": "The report shows aligned forecast dates, the chosen rule and an untouched final cost. Changing a future measurement cannot change a prediction already issued."
    },
    "cases": [
      [
        "Delayed data",
        "Set `delay=2` in the single-day baseline. It must reject the unavailable observation. Verify that a seven-day lag remains eligible."
      ],
      [
        "Incident echo",
        "Remove the spike from day 39 and compare the weekly model’s errors on days 39 and 46. Only one changes because the actual value differs. The other changes because a lagged feature differs."
      ]
    ],
    "solution": [
      "A weekly observation can capture seasonality but repeats the previous week’s unusual spike. A median over three same-weekday lags resists an isolated spike while adapting more slowly to growth.",
      "If costs differ, compute the loss per origin as `3*max(error,0) + max(-error,0)`. For a richer model this loss targets the conditional 75th percentile. On this short nonstationary series, report empirical coverage instead of assuming exchangeability."
    ],
    "refs": []
  },
  "data-audit": {
    "title": "Audit a training pipeline",
    "subtitle": "Turn raw tickets into one row per example and test on unseen users.",
    "intro": "A classifier predicts whether a queue entry will escalate. User records can repeat, joins can silently reweight the dataset and an unfamiliar region may appear on test day. Build a baseline that exposes those failures before training a larger model.",
    "time": 60,
    "flow": [
      "Ticket rows",
      "Validated join",
      "Grouped folds",
      "Score audit"
    ],
    "file": "data_audit.py",
    "setup": [
      "Use a fresh Python 3.11+ virtual environment. The starter contains 12 synthetic tickets for six users. One user has a reversed pattern to prevent the task from being perfectly predictable.",
      "Assume minutes is observed at decision time and escalated is obtained later. Check that the label and the user identifier are absent from the predictor input."
    ],
    "related": [
      "notebooks",
      "numpy",
      "pandas",
      "sklearn"
    ],
    "lang": "Terminal",
    "code": "python -m pip install pandas scikit-learn\npython data_audit.py --test\npython data_audit.py",
    "expect": "The script reports three scores each for a majority baseline and a fitted pipeline. Each baseline fold scores 0.5. Inspect the weaker model fold before summarizing accuracy.",
    "project": {
      "title": "Investigate a suspicious score",
      "steps": [
        "Inspect the two input tables. Draw the key relationships and list which columns may reach the estimator. Print unique users on each side of every split.",
        "Add a duplicate customer to the lookup. Observe the rejected join, then explain how many training rows would have been duplicated without validation.",
        "Extend the dataset with an unseen user and region. Keep the user out of all model selection, predict once and track unknown categories.",
        "Add a second metric such as recall. Record per-fold scores, class balance and one concrete failure. Repeat after shuffling the source tables."
      ],
      "check": "No customer leaks across a fold. A duplicate or missing customer fails before fitting. The unknown region produces a defined prediction and a visible audit count."
    },
    "cases": [
      [
        "Duplicate dimension row",
        "Concatenate a second copy of user zero. The merge validation must fail even if both copies have identical regions."
      ],
      [
        "Hidden label leakage",
        "In an isolated experiment, add a feature derived from the escalation outcome. A higher score does not make that feature available at prediction time. Remove it and add a feature allowlist test."
      ]
    ],
    "solution": [
      "Check join cardinality and missing keys before model fitting. Split by user and fit every transformation inside the fold. The pipeline can encode an unseen region into an all-zero block without learning from held-out users.",
      "A toy dataset can reveal bugs in how a score is computed. To estimate real performance, expand the number of independent users and time periods and quantify uncertainty."
    ],
    "refs": []
  },
  "release-gate": {
    "title": "Gate an AI release in CI",
    "subtitle": "Reject missing predictions and block critical regressions independently of averages.",
    "intro": "A routing assistant has a new prompt. The team needs a release decision it can reproduce from saved outputs before spending money on live evaluation. Build and break a gate that compares predictions to an independent manifest.",
    "time": 65,
    "flow": [
      "Expected cases",
      "Saved outputs",
      "Policy checks",
      "Exit status"
    ],
    "file": "release_gate.py",
    "setup": [
      "Use Python 3.11+ with no packages. The starter compares eight synthetic records. It evaluates recorded outputs only. No platform login or provider request is needed.",
      "Use a new working directory with no existing candidate.json. The sample predictions match the expected outputs so you can make controlled changes. In production generate the predictions independently."
    ],
    "related": [
      "github-actions",
      "dvc",
      "otel",
      "temporal"
    ],
    "lang": "Terminal",
    "code": "python release_gate.py --test\npython release_gate.py --sample > candidate.json\npython release_gate.py candidate.json",
    "expect": "The unchanged sample passes both slices and exits with status 0. A failed gate exits nonzero so a CI runner can stop the release.",
    "project": {
      "title": "Stop a silent regression",
      "steps": [
        "Change the prediction for other from deny to allow. Record the failed critical ID, policy slice and exit status. Restore the sample.",
        "Change one routing result, then two. Explain why the first passes at the inclusive 80% threshold and the second fails.",
        "Delete a row and add a duplicate. Verify the input validator rejects both, even when all remaining classifications are correct.",
        "Adapt the GitHub Actions guide to run the offline tests and a candidate comparison. Keep the manifest under review separately from prediction artifacts. Record model and data revisions with the report."
      ],
      "check": "A critical miss always blocks. Exactly four of five correct routine results pass when all critical cases pass. A missing case, unknown ID or duplicate returns a nonzero exit status."
    },
    "cases": [
      [
        "Order independence",
        "Reverse the fixture rows. Results must be identical because comparison uses case IDs instead of positions."
      ],
      [
        "Untrusted metadata",
        "Add a field claiming that a critical test is optional. The candidate must be rejected. Only the trusted manifest defines policy."
      ]
    ],
    "solution": [
      "Reject invalid types, duplicates and unexpected IDs before scoring. Compare the complete expected and observed ID sets. Compute scores per slice and apply a separate critical-failure check.",
      "Use protected review for the manifest and the evaluator. In a real system separate release gating from model measurement, run repeated trials for unstable outputs and keep raw customer text out of logs."
    ],
    "refs": []
  }
})
