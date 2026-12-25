Object.assign(window.guides, {
  "notebooks": {
    "title": "JupyterLab and uv",
    "subtitle": "Turn interactive exploration into a reproducible experiment.",
    "intro": "A notebook works for its author and fails on the first clean run. Two independent states can be responsible. The Python environment determines which imports resolve, while the live kernel remembers variables from earlier cell executions.",
    "flow": [
      "Project files",
      "Locked packages",
      "Fresh kernel",
      "Executed report"
    ],
    "mechanics": [
      "uv resolves a Python project into a lockfile and synchronizes an environment. The project manifest expresses allowed versions. The lock records a concrete resolution. A dependency installed by hand in a different interpreter will not necessarily appear in the notebook.",
      "JupyterLab is a front end. The kernel runs the Python code. Restarting it clears in-memory definitions without changing displayed cell outputs. A notebook can show yesterday’s plot even if today’s cells cannot recreate it.",
      "Treat a notebook as a program. Put imports and configuration before data loading, then transformations, evaluation and a small set of executable assertions. Store an input version and random seed. Inspect code and outputs before running or publishing an unfamiliar notebook."
    ],
    "setup": [
      "Install uv using Astral’s official instructions. Use a disposable folder and a trusted notebook with synthetic data.",
      "Run the commands in a terminal. The first dependency resolution and installation require network access."
    ],
    "examples": [
      {
        "title": "Create a local course environment",
        "body": "Keep Jupyter and the kernel in one project for this exercise. Select its Python kernel and compare `sys.executable` with the path printed here.",
        "lang": "Shell",
        "code": "uv init --bare queue-study\ncd queue-study\nuv add jupyterlab ipykernel nbconvert numpy\nuv run python -c \"import sys; print(sys.executable)\"\nuv run jupyter lab",
        "result": "The folder contains a project manifest and uv.lock. In a new notebook named queue.ipynb add a cell containing `waits = [2, 4]` and a second cell containing `assert sum(waits) == 6`. Save it."
      },
      {
        "title": "Catch hidden state",
        "body": "In a terminal in the project root, reproduce the notebook in a new kernel and write a separate result. Keep the source intact.",
        "lang": "Shell",
        "code": "uv sync --locked\nuv run jupyter nbconvert --to notebook --execute queue.ipynb --output checked.ipynb",
        "result": "A correctly ordered notebook produces checked.ipynb. If you remove the first cell after running it interactively, the original kernel might still pass while this command fails."
      }
    ],
    "project": {
      "title": "Build a clean-run notebook check",
      "steps": [
        "Create a small latency report with imports, fixed input rows, a metric and two assertions. Record the Python version and kernel path.",
        "Run cells out of order and construct a hidden-state failure. Reproduce it using nbconvert and fix the dependency order.",
        "Restore the project from its manifest and lock in a separate directory. Execute twice and compare the numeric results instead of notebook metadata."
      ],
      "check": "A new environment can execute top to bottom. A changed input triggers an assertion and the original source remains unchanged."
    },
    "compare": "Use notebooks to inspect data and explain decisions. Extract reused transformations into importable functions with unit tests.",
    "cost": "Environments consume disk and kernel memory. A lock cannot reproduce a GPU driver, private dataset or external API response.",
    "pitfall": "When an import fails only in Jupyter, print `sys.executable` in the kernel before reinstalling dependencies. Check the selected kernel and working directory.",
    "quiz": [
      "Which test exposes state left over from a deleted cell?",
      [
        "Saving displayed outputs",
        "Restarting and executing in order",
        "Rerunning only the final cell"
      ],
      1,
      "A fresh kernel cannot access old definitions. Every required value must be constructed by the current notebook."
    ],
    "refs": [
      [
        "Using uv with Jupyter",
        "https://docs.astral.sh/uv/guides/integration/jupyter/",
        "Astral"
      ],
      [
        "Execute notebooks from the command line",
        "https://nbconvert.readthedocs.io/en/latest/execute_api.html",
        "Jupyter"
      ]
    ]
  },
  "numpy": {
    "title": "NumPy arrays and vectorization",
    "subtitle": "Reason about shapes, broadcasting, dtypes and shared memory.",
    "intro": "A feature matrix with three users and three columns can hide a bug. A length-three array broadcasts across the last dimension even if you intended one adjustment per user. Shape and axis choices are part of your model contract.",
    "flow": [
      "Array shape",
      "Aligned axes",
      "Vectorized operation",
      "Checked output"
    ],
    "mechanics": [
      "An array combines a data buffer, shape, dtype and strides. A stride describes how many bytes separate neighbors along an axis. A transpose can reinterpret the same buffer with different strides. Basic slicing commonly produces a view. Advanced integer indexing produces a copy.",
      "Broadcasting compares dimensions from the right. Equal dimensions or a dimension of one are compatible. A vector of shape (d,) aligns to features in (n,d). A vector of shape (n,1) aligns one value to each row. Broadcasting avoids physically replicating inputs, though the resulting operation can still allocate a large output.",
      "Vectorized arithmetic moves loops into compiled operations. Multiplication with `*` is elementwise, while `@` performs matrix products for two-dimensional inputs. Use a floating dtype for normalization and decide explicitly how to treat zero variance."
    ],
    "setup": [
      "In a clean Python environment run `python -m pip install numpy`. Inspect `shape`, `dtype` and `strides` before optimizing.",
      "Use unequal batch and feature sizes in tests so a transposed input cannot accidentally pass."
    ],
    "examples": [
      {
        "title": "Normalize rows without dividing by zero",
        "body": "Keep the reduced dimension so each row divides by its own norm. Pre-fill output for zero rows.",
        "lang": "Python",
        "code": "import numpy as np\nx = np.array([[3,4,0],[0,0,0]], dtype=float)\nnorm = np.linalg.norm(x, axis=1, keepdims=True)\nz = np.divide(x,norm,out=np.zeros_like(x),where=norm>0)\nprint(norm.shape, z, z @ z.T)",
        "result": "The norms have shape (2,1). The unit row is [0.6, 0.8, 0] and the zero row stays zero. A zero vector needs a separate policy for cosine retrieval."
      },
      {
        "title": "Trace an accidental training-data mutation",
        "body": "Compare basic slicing and advanced indexing before changing the first element.",
        "lang": "Python",
        "code": "import numpy as np\nx = np.arange(6).reshape(2,3)\nview, copy = x[:, :2], x[:, [0,1]]\nview[0,0] = 99\nprint(x[0,0], copy[0,0], np.shares_memory(x,view))",
        "result": "The base array changes to 99, the earlier copy retains zero and memory sharing is true for the slice."
      }
    ],
    "project": {
      "title": "Vectorize a similarity service",
      "steps": [
        "Write a loop that scores each of five documents against two query vectors. Include a zero row and duplicate scores.",
        "Normalize rows and replace the inner loop with a matrix product. Compare scores with `np.testing.assert_allclose` and keep a deterministic tie rule.",
        "Increase the number of documents. Time both versions after warm-up and calculate output bytes before allocating a large batch."
      ],
      "check": "Both paths agree within tolerance, handle zero rows consistently and leave source arrays unchanged."
    },
    "compare": "Start with NumPy for dense CPU computations. Use a tensor framework when you need automatic differentiation or accelerator execution.",
    "cost": "An n-by-m score matrix of float32 values uses 4nm bytes before temporaries. Process queries in blocks when that exceeds memory.",
    "pitfall": "If outputs look plausible but rankings changed, validate axes and norms on a non-square matrix. Compare one score by hand.",
    "quiz": [
      "Which shape scales each row of a (5,3) array independently?",
      [
        "(5,1)",
        "(3,)",
        "(5,)"
      ],
      0,
      "The singleton last axis expands across all three features for each row."
    ],
    "refs": [
      [
        "Broadcasting rules",
        "https://numpy.org/doc/stable/user/basics.broadcasting.html",
        "NumPy"
      ],
      [
        "Copies and views",
        "https://numpy.org/doc/stable/user/basics.copies.html",
        "NumPy"
      ]
    ]
  },
  "pandas": {
    "title": "pandas for training data",
    "subtitle": "Validate joins, preserve missing groups and prevent row inflation.",
    "intro": "A training row represents one support ticket. Joining that ticket to three comments silently gives it three votes. Define the unit of observation before computing aggregates or trusting a metric.",
    "flow": [
      "Raw tables",
      "Validate keys",
      "Aggregate",
      "Audit dataset"
    ],
    "mechanics": [
      "A DataFrame aligns values by labeled axes. A relational merge can multiply rows when either side contains repeated keys. Define the expected cardinality and enforce it with `validate`. Use an indicator column to count unmatched records after a left join.",
      "Unlike typical SQL joins, pandas can match null join keys to each other. Quarantine missing identities before joining. A missing tier, an unseen customer and a free-tier customer are distinct states even if the downstream model needs an explicit placeholder.",
      "GroupBy splits a table by key, applies an operation and combines the results. `size` counts rows while `count` ignores missing values. A missing group key can disappear by default. For temporal features, aggregate only events already available at the prediction time."
    ],
    "setup": [
      "Install `python -m pip install pandas`. Both examples use small in-memory tables.",
      "Write down the primary key, timestamp semantics and expected number of output rows. Record counts before each join."
    ],
    "examples": [
      {
        "title": "Enforce a many-to-one lookup",
        "body": "Tickets can share a customer, but the dimension table must have at most one current row per customer.",
        "lang": "Python",
        "code": "import pandas as pd\ntickets = pd.DataFrame({\"id\":[1,2,3],\"user\":[\"a\",\"a\",\"b\"]})\ntiers = pd.DataFrame({\"user\":[\"a\"],\"tier\":[\"paid\"]})\nout = tickets.merge(tiers, on=\"user\", how=\"left\",\n                    validate=\"many_to_one\", indicator=True)\nassert out.id.is_unique\nprint(len(out), (out[\"_merge\"]==\"left_only\").sum())",
        "result": "Three rows survive and one customer is unmatched. Duplicating the tier row should raise a merge error before any metric is reported."
      },
      {
        "title": "Expose missing observations",
        "body": "Keep the unknown queue as a distinct group and compare received rows with measured waits.",
        "lang": "Python",
        "code": "import pandas as pd\ndf = pd.DataFrame({\"queue\":[\"api\",\"api\",None],\"wait\":[2,None,9]})\nreport = df.groupby(\"queue\",dropna=False).agg(\n    tickets=(\"wait\",\"size\"), observed=(\"wait\",\"count\"),\n    mean=(\"wait\",\"mean\"))\nprint(report)",
        "result": "API has two tickets but only one observed wait. Its mean is 2. The unknown queue still contributes one ticket."
      }
    ],
    "project": {
      "title": "Assemble a ticket feature table",
      "steps": [
        "Generate a ticket table, a customer lookup and timestamped comments. Include a duplicate lookup row, a missing key and a late comment.",
        "Quarantine invalid identities, reject duplicate dimension keys and aggregate eligible comments to one row per ticket.",
        "Join features, measure unmatched and missing rates, then shuffle source rows and confirm the sorted result is stable."
      ],
      "check": "The final table has exactly one row per accepted ticket. A later comment cannot alter an earlier snapshot."
    },
    "compare": "Use pandas for inspectable, in-memory tabular work. Push large reductions to a database when full input tables exceed available memory.",
    "cost": "Many-to-many joins can allocate a Cartesian product per key. Check high-frequency keys and projection size in advance.",
    "pitfall": "An apparent accuracy gain after a join can come from duplicated easy cases. Compare unique IDs and class balance before and after enrichment.",
    "quiz": [
      "Which operation counts rows with missing waits?",
      [
        "Mean",
        "Count of wait",
        "Group size"
      ],
      2,
      "Size counts records. Count of a column excludes missing entries in that column."
    ],
    "refs": [
      [
        "Merge validation",
        "https://pandas.pydata.org/docs/reference/api/pandas.merge.html",
        "pandas"
      ],
      [
        "GroupBy operations",
        "https://pandas.pydata.org/docs/user_guide/groupby.html",
        "pandas"
      ]
    ]
  },
  "sklearn": {
    "title": "scikit-learn pipelines",
    "subtitle": "Fit preprocessing inside each fold and test unseen categories.",
    "intro": "A strong validation score often disappears when an encoder or scaler has already learned from the validation set. Bind transformations and the estimator into one object and let the split determine what it can learn.",
    "flow": [
      "Training fold",
      "Fit transforms",
      "Fit predictor",
      "Held-out score"
    ],
    "mechanics": [
      "A transformer learns parameters in `fit` and applies them in `transform`. A Pipeline fits sequential stages using only the training rows provided by the caller. Pass the whole pipeline to cross-validation so each clone learns its own statistics.",
      "ColumnTransformer routes named columns through different transformations and concatenates the outputs. Numeric scaling changes the geometry of distances and penalized coefficients. One-hot encoding represents categories without imposing a spurious numeric order.",
      "Select a splitter that reflects deployment. Groups prevent related rows from crossing folds. Use a chronological split for future prediction. Tuning on the same folds used for the final estimate introduces selection bias, so leave a final test set untouched."
    ],
    "setup": [
      "Install `python -m pip install scikit-learn pandas` in your project environment.",
      "Both examples are deliberately tiny. Treat the scores as checks on execution and split semantics."
    ],
    "examples": [
      {
        "title": "Handle an unseen queue",
        "body": "Build numeric and categorical paths. Unknown categories become all-zero indicators under this encoder policy.",
        "lang": "Python",
        "code": "import pandas as pd\nfrom sklearn.compose import ColumnTransformer\nfrom sklearn.preprocessing import OneHotEncoder, StandardScaler\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.linear_model import LogisticRegression\nX = pd.DataFrame({\"age\":[1,2,8,9],\"queue\":[\"a\",\"b\",\"a\",\"b\"]})\nprep = ColumnTransformer([\n    (\"age\",StandardScaler(),[\"age\"]),\n    (\"q\",OneHotEncoder(handle_unknown=\"ignore\"),[\"queue\"])])\nmodel = make_pipeline(prep,LogisticRegression()).fit(X,[0,0,1,1])\nprint(model.predict(pd.DataFrame({\"age\":[8],\"queue\":[\"c\"]})))",
        "result": "The model predicts a class without refitting. Track unknown rates separately because the encoder cannot explain category c."
      },
      {
        "title": "Keep a customer together",
        "body": "Each customer contributes two records. Fit the scaler anew for each group split.",
        "lang": "Python",
        "code": "from sklearn.model_selection import GroupKFold, cross_val_score\nfrom sklearn.pipeline import make_pipeline\nfrom sklearn.preprocessing import StandardScaler\nfrom sklearn.linear_model import LogisticRegression\nX = [[1],[8],[2],[9],[3],[10]]\nclf = make_pipeline(StandardScaler(),LogisticRegression())\nprint(cross_val_score(clf,X,[0,1]*3,groups=[1,1,2,2,3,3],\n                      cv=GroupKFold(n_splits=3)))",
        "result": "Each fold holds out one customer. The clean separation is artificial. Inspect group IDs directly before trusting real scores."
      }
    ],
    "project": {
      "title": "Build a leakage-resistant baseline",
      "steps": [
        "Create a dataset with repeated users, a category and a numeric measurement. Hold out a final set of users.",
        "Compare a dummy classifier and a complete pipeline on identical grouped folds. Choose a metric for the rarer class.",
        "Evaluate once on the final users. Include one new category and an extreme numeric value. Confirm the fitted scaler does not change during prediction."
      ],
      "check": "No user overlaps the train and validation sets. The report includes baseline scores, split definitions and unknown-category counts."
    },
    "compare": "Build a tabular baseline before committing to expensive deep learning. Preserve the preprocessing contract when exporting a model.",
    "cost": "Cross-validation multiplies fits by folds and hyperparameter combinations. Bound parallel jobs to avoid duplicating large tables in memory.",
    "pitfall": "If performance collapses outside validation, search for target-derived features, shared IDs and transformations fitted upstream of the pipeline.",
    "quiz": [
      "What should cross-validation receive?",
      [
        "Features scaled on all rows",
        "The complete unfitted pipeline",
        "A scaler trained on the test set"
      ],
      1,
      "Every fold must learn its preprocessing only from that fold’s training rows."
    ],
    "refs": [
      [
        "Composite estimators and pipelines",
        "https://scikit-learn.org/stable/modules/compose.html",
        "scikit-learn"
      ],
      [
        "Common pitfalls",
        "https://scikit-learn.org/stable/common_pitfalls.html",
        "scikit-learn"
      ]
    ]
  }
})
