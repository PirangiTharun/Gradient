Object.assign(window.guides, {
  "ragas": {
    "title": "Ragas",
    "subtitle": "Separate retrieval misses from answer errors",
    "intro": "Your release assistant gives the wrong rollback command. Did search miss the runbook, or did the generator ignore it? Ragas lets you evaluate these stages independently. Start with a tiny gold set where you can explain every score by hand.",
    "flow": [
      "Gold records",
      "Retrieved IDs",
      "Model answer",
      "Stage scores"
    ],
    "mechanics": [
      "Give each evaluation row a question, the expected document IDs, the actual retrieved IDs, an answer and a reviewed reference. Preserve the corpus revision. A chunk named `ch-4` can represent different evidence after the next indexing job. Use stable IDs or maintain an explicit mapping across revisions.",
      "With distinct document IDs, **precision** divides the number of useful hits by the number returned. **Recall** divides useful hits by the number required. These ID metrics ignore ordering. A retriever that puts the correct passage last may still score perfectly on recall, even if the prompt builder drops that passage when trimming context.",
      "Evaluate generation separately. Exact match suits canonical labels. For prose, a faithfulness judge can estimate which claims the supplied passages support. A faithful summary of a stale runbook can still give outdated advice, so keep a reviewed correctness check."
    ],
    "setup": [
      "Start a Python 3.11 virtual environment and run `python -m pip install \"ragas>=0.4,<0.5\"`. Run each snippet as its own script. These two metrics examples need no model credentials.",
      "The first exercise follows the documented ID metrics on the older single-turn interface. The second uses the collections API. Record the installed version with `python -m pip show ragas` and recheck imports when upgrading."
    ],
    "examples": [
      {
        "title": "Measure the cost of one extra hit",
        "body": "A rollback needs both the migration guide and the runbook. Search returned the runbook alongside an unrelated FAQ. Calculate both fractions before running the two scorers.",
        "lang": "Python",
        "code": "import asyncio\nfrom ragas import SingleTurnSample\nfrom ragas.metrics import (\n    IDBasedContextPrecision, IDBasedContextRecall\n)\n\nasync def measure():\n    row = SingleTurnSample(\n        reference_context_ids=[\"migration\", \"runbook\"],\n        retrieved_context_ids=[\"faq\", \"runbook\"],\n    )\n    for metric in (IDBasedContextPrecision(), IDBasedContextRecall()):\n        print(await metric.single_turn_ascore(row))\n\nasyncio.run(measure())",
        "result": "Both scores are 0.5. Append `migration` to the retrieved IDs. Precision becomes two thirds and recall reaches 1.0."
      },
      {
        "title": "Check a routing label",
        "body": "The next component accepts only lowercase enum values. Test a correct label, a case change and a wrong decision against the same reference.",
        "lang": "Python",
        "code": "from ragas.metrics.collections import ExactMatch\n\nmetric = ExactMatch()\nfor answer in (\"rollback\", \"Rollback\", \"continue\"):\n    score = metric.score(reference=\"rollback\", response=answer)\n    print(answer, score.value)",
        "result": "Only `rollback` scores 1. Treating the second value as valid would hide an integration bug in a case-sensitive consumer."
      }
    ],
    "project": {
      "title": "Diagnose a runbook assistant",
      "steps": [
        "Write six synthetic release questions. Assign each a canonical decision and one or two required evidence IDs. Have a second reader check ambiguous labels.",
        "Record results at retrieval depths one and three. Keep the generator fixed. Compute per-question ID precision, recall and exact decision accuracy.",
        "Inspect each wrong label with full recall. Save the final prompt context to see which hits reached the generator and summarize one repair."
      ],
      "check": "Remove a required ID from a successful case and verify recall falls. Flip only the decision and verify both retrieval scores stay unchanged."
    },
    "compare": "Choose Ragas for retrieval-specific diagnostics. DeepEval integrates well with Python test suites when you also need schema checks and per-test failures.",
    "cost": "ID comparison and exact match use local CPU. Claim judges can require several model requests per row. Measure tokens and judge agreement on a small sample before scaling.",
    "pitfall": "An incomplete gold set penalizes a newly discovered valid document. Review unexpected hits, version any revised labels and rescore both systems against the same revision.",
    "quiz": [
      "You retrieve all three required documents and nine unrelated ones. What are the ID scores?",
      [
        "Precision 1, recall 0.25",
        "Precision 0.25, recall 1",
        "Precision 0.75, recall 1"
      ],
      1,
      "Three hits among twelve returns give 0.25 precision. All three required documents are present."
    ],
    "refs": [
      [
        "Context precision and ID comparisons",
        "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_precision/",
        "Ragas"
      ],
      [
        "Context recall",
        "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_recall/",
        "Ragas"
      ],
      [
        "Exact match and traditional metrics",
        "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/traditional/",
        "Ragas"
      ],
      [
        "Faithfulness and claim support",
        "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/",
        "Ragas"
      ]
    ]
  },
  "deepeval": {
    "title": "DeepEval",
    "subtitle": "Test structured output and answer relevance",
    "intro": "A ticket assistant now emits valid JSON for every request. Reviewers still find polite, irrelevant responses inside the fields. DeepEval lets you encode the parser contract and a reviewer’s quality criterion as separate tests, then investigate the exact example that failed.",
    "flow": [
      "Saved reply",
      "Test case",
      "Metric",
      "Decision"
    ],
    "mechanics": [
      "An `LLMTestCase` pairs an input with an observed output. Populate additional fields according to the metric. Some need a reviewed expected answer or the retrieved passages. Save those passages at inference time so the test evaluates what the assistant actually saw.",
      "**JSON correctness** validates the output against a Pydantic schema. Restrict literal values and extra fields to match the consumer. A syntactically correct answer may still route the wrong ticket. Include an independent comparison against a human-labeled destination.",
      "**Answer relevancy** uses a judge model to extract statements and assess whether they address the input. The proportion judged relevant informs the score. A wrong deadline can be perfectly on topic. Evaluate factual claims separately and inspect the reason when a score changes."
    ],
    "setup": [
      "In a fresh Python environment run `python -m pip install deepeval pydantic`. Check imports with `python -c \"from deepeval.metrics import JsonCorrectnessMetric\"`. Run the scripts separately.",
      "Configure an approved judge for your installation. For the OpenAI example set `OPENAI_API_KEY` through your environment’s secret manager and confirm model access. Some versions initialize the provider even during schema checks. The second example sends synthetic text to a paid service."
    ],
    "examples": [
      {
        "title": "Enforce a finite routing vocabulary",
        "body": "The downstream queue only recognizes two teams. Disable generated explanations so a validation failure does not trigger a paid reason request. Iterate over saved replies.",
        "lang": "Python",
        "code": "from typing import Literal\nfrom pydantic import BaseModel, ConfigDict\nfrom deepeval.metrics import JsonCorrectnessMetric\nfrom deepeval.test_case import LLMTestCase\n\nclass Route(BaseModel):\n    model_config = ConfigDict(extra=\"forbid\")\n    team: Literal[\"api\", \"billing\"]\n\nmetric = JsonCorrectnessMetric(\n    expected_schema=Route, include_reason=False\n)\nfor reply in ('{\"team\":\"api\"}', '{\"team\":\"other\"}'):\n    case = LLMTestCase(input=\"API times out\", actual_output=reply)\n    metric.measure(case)\n    print(metric.score)",
        "result": "Expect 1 and 0. Try `{\"team\":\"billing\"}` to see why schema validation alone cannot verify the decision."
      },
      {
        "title": "Spot a distracting detour",
        "body": "Compare a focused answer with an unrelated response. Use an illustrative threshold of 0.8. Read the explanations and check that the judge is using the requested criterion.",
        "lang": "Python",
        "code": "from deepeval.metrics import AnswerRelevancyMetric\nfrom deepeval.test_case import LLMTestCase\n\nmetric = AnswerRelevancyMetric(\n    model=\"gpt-4.1\", threshold=0.8, include_reason=True\n)\nfor reply in (\"Export a CSV from Billing.\", \"We hire interns.\"):\n    case = LLMTestCase(\n        input=\"How can I export invoices?\", actual_output=reply\n    )\n    metric.measure(case)\n    print(metric.score, metric.is_successful(), metric.reason)",
        "result": "The export instruction should outrank the hiring message. If the ordering reverses, inspect the reasons and repeat before relying on that judge."
      }
    ],
    "project": {
      "title": "Build a reviewable regression suite",
      "steps": [
        "Collect eight fictional tickets with approved teams and human-written answers. Introduce one invalid enum, one wrong valid label and two irrelevant replies.",
        "Run schema tests and exact team checks on every commit. Send just the answer text and original question through a separately budgeted relevance test.",
        "Ask two reviewers to label borderline responses. Compare their decisions with judge scores and record false rejections at two thresholds."
      ],
      "check": "All invalid teams must fail validation. A valid wrong team should fail only the label comparison among the two routing tests. Flag judge outages separately."
    },
    "compare": "DeepEval fits Python applications with custom test fixtures. Promptfoo makes shared YAML test matrices convenient for teams comparing configurations across languages.",
    "cost": "Count judge calls, input size and output tokens. Cache results by fixture, metric version and judge settings for development. Run fresh samples to measure variability.",
    "pitfall": "A single average can conceal an entire failing category. Break results down by ticket type and keep critical parser failures as individual release blockers.",
    "quiz": [
      "The assistant answers a pricing question with an invented price. Which metric could still score highly?",
      [
        "Exact comparison to a different verified price",
        "A numeric equality check against the correct price",
        "Answer relevancy"
      ],
      2,
      "The response addresses the question. Accuracy requires evidence or a trusted reference."
    ],
    "refs": [
      [
        "JSON correctness and schema validation",
        "https://deepeval.com/docs/metrics-json-correctness",
        "DeepEval"
      ],
      [
        "Answer relevancy calculation",
        "https://deepeval.com/docs/metrics-answer-relevancy",
        "DeepEval"
      ],
      [
        "Choosing and running metrics",
        "https://deepeval.com/docs/metrics-introduction",
        "DeepEval"
      ]
    ]
  },
  "promptfoo": {
    "title": "Promptfoo",
    "subtitle": "Compare prompts against repeatable test cases",
    "intro": "A small prompt edit drops the service name from release summaries. The defect appears only when two services have similar names. Promptfoo turns such examples into a versioned set of cases you can rerun after every edit, with a separate result for each input and prompt.",
    "flow": [
      "Template",
      "Variables",
      "Provider",
      "Assertions"
    ],
    "mechanics": [
      "Promptfoo renders variables into prompts and sends each eligible combination of prompt, provider and test to its configured provider. A provider can call a model or an application. The **echo** provider returns the rendered prompt itself, making it useful for debugging variable binding or replaying saved outputs.",
      "**Assertions** express what counts as success. Exact equality catches changes to a fixed label. A schema checks the structure and types of a machine-readable response. Neither can establish the truth of free-form advice. For subjective questions, add reviewed examples and calibrate any model-based judge against human decisions.",
      "A result matrix lets you inspect one changed case at a time. Keep input variables identical across candidates. Distinguish rendering mistakes, provider failures and actual assertion failures before calculating the proportion of usable responses."
    ],
    "setup": [
      "Use an up-to-date Node.js 24 LTS release. In a new folder run `npm init -y`, then `npm install --save-dev promptfoo`. Verify with `npx promptfoo --version`. Commit the lockfile for reproducible builds.",
      "Save the first configuration as `labels.yaml` and the second as `route.yaml`. Both use JSON syntax, which is valid YAML. Run `npx promptfoo eval -c labels.yaml` or substitute the other filename. Neither needs model credentials."
    ],
    "examples": [
      {
        "title": "Catch a missing template field",
        "body": "Run two label formats on the same service name. The saved target requires a region prefix. Because echo simply returns each rendered prompt, the comparison isolates formatting.",
        "lang": "YAML",
        "code": "{\n  \"providers\": [\"echo\"],\n  \"prompts\": [\"{{region}}/{{service}}\", \"{{service}}\"],\n  \"tests\": [{\n    \"vars\": {\"region\": \"eu\", \"service\": \"ledger\"},\n    \"assert\": [{\"type\": \"equals\", \"value\": \"eu/ledger\"}]\n  }]\n}",
        "result": "The first prompt passes and the second deliberately fails. Open `npx promptfoo view` locally and compare both rendered strings. An unsuccessful evaluation exit is expected here."
      },
      {
        "title": "Replay a saved routing decision",
        "body": "A worker requires a nonnegative integer delay. Pass an archived output through echo and validate the complete object, including the type and minimum.",
        "lang": "YAML",
        "code": "{\n  \"providers\": [\n    \"echo\"\n  ],\n  \"prompts\": [\n    \"{{reply}}\"\n  ],\n  \"tests\": [\n    {\n      \"vars\": {\n        \"reply\": \"{\\\"delay\\\":3}\"\n      },\n      \"assert\": [\n        {\n          \"type\": \"is-json\",\n          \"value\": {\n            \"type\": \"object\",\n            \"required\": [\n              \"delay\"\n            ],\n            \"properties\": {\n              \"delay\": {\n                \"type\": \"integer\",\n                \"minimum\": 0\n              }\n            },\n            \"additionalProperties\": false\n          }\n        }\n      ]\n    }\n  ]\n}",
        "result": "The original record passes. Replace 3 with -2 and rerun. The result still parses as JSON, but the schema rejects the delay."
      }
    ],
    "project": {
      "title": "Build a release summary test matrix",
      "steps": [
        "Prepare five invented service and region pairs, including two similarly named services. Write a precise expected heading for each pair.",
        "Compare two templates using echo. Add a second test suite replaying stored worker responses, including a missing field and an extra field.",
        "Correct the losing template. Record the exact command, package lock and baseline results. Add a CI run that stops on failed mandatory assertions."
      ],
      "check": "Ten heading combinations should now pass. Introduce a wrong region in one saved expectation and confirm both affected rows fail while unrelated cases stay green."
    },
    "compare": "Promptfoo suits shared configuration files and side-by-side prompt experiments. Choose DeepEval for Python-native fixtures that construct complex application state.",
    "cost": "Echo uses no model tokens. With a paid provider, multiply prompt count by cases, providers and repetitions, then budget separately for judges. Inspect cache settings before measuring variability.",
    "pitfall": "An echo pass only verifies the supplied fixture. Run an additional small set through the actual approved application before drawing conclusions about generation quality.",
    "quiz": [
      "Two templates, three providers and five cases run once with no filters. How many combinations are evaluated?",
      [
        "30",
        "10",
        "15"
      ],
      0,
      "Each template runs against all three providers for every case. The product is 30 before any additional judge requests."
    ],
    "refs": [
      [
        "Installing the CLI and Node.js support",
        "https://www.promptfoo.dev/docs/installation/",
        "Promptfoo"
      ],
      [
        "Run and view evaluations",
        "https://www.promptfoo.dev/docs/getting-started/",
        "Promptfoo"
      ],
      [
        "Echo provider and replay",
        "https://www.promptfoo.dev/docs/providers/echo/",
        "Promptfoo"
      ],
      [
        "Deterministic assertions and JSON schemas",
        "https://www.promptfoo.dev/docs/configuration/expected-outputs/deterministic/",
        "Promptfoo"
      ]
    ]
  },
  "wandb": {
    "title": "Weights & Biases",
    "subtitle": "Trace model scores to experiment inputs",
    "intro": "A notebook shows a better validation score, but the team changed both the learning rate and the validation split. Weights & Biases (W&B) records each experiment as a run with configuration, metric history and files so you can reconstruct a comparison.",
    "flow": [
      "Configuration",
      "Run",
      "Metric history",
      "Artifact"
    ],
    "mechanics": [
      "A **project** groups related runs. Each run records one attempt, including its own ID. Put fixed inputs such as batch size, seed, dataset revision and learning rate in the run configuration. Log observations such as validation loss as a sequence. Exiting the context manager finishes the run.",
      "Each ordinary `run.log()` call advances the default history step. Put measurements from the same observation into one dictionary so they share a row. Record an explicit epoch or examples-seen count. When batch sizes differ, the same step number can represent different amounts of training.",
      "An **artifact** captures a set of files with a name and type. Logging one declares a run output. A later online run can consume that version as an input, connecting results to a known dataset or checkpoint. Record a specific version in reproducible experiments because a moving alias can change."
    ],
    "setup": [
      "Use an empty practice directory and a Python virtual environment. Run `python -m pip install wandb`, then `python -m pip show wandb`. Save the examples as independent Python scripts.",
      "Both examples set offline mode explicitly. Check that the SDK prints a local run location and keep the generated files. Review captured logs, files and metadata before any authorized sync to a shared project."
    ],
    "examples": [
      {
        "title": "Keep related measurements together",
        "body": "Simulate three epochs in one offline run. Compare the validation trend with the training trend and identify the checkpoint you would investigate.",
        "lang": "Python",
        "code": "import wandb\n\nwith wandb.init(\n    project=\"gradient-demo\", mode=\"offline\",\n    config={\"lr\": 0.01, \"seed\": 42, \"split\": \"dev-v1\"},\n) as run:\n    measurements = [(0.8, 0.9), (0.5, 0.6), (0.3, 0.7)]\n    for epoch, (train, dev) in enumerate(measurements, 1):\n        run.log({\"epoch\": epoch, \"train_loss\": train,\n                 \"dev_loss\": dev})\n    print(run.id, run.dir)",
        "result": "Three history rows are logged. Epoch two has the lowest validation loss at 0.6 even though training loss continues falling."
      },
      {
        "title": "Track a validation manifest",
        "body": "Create a small synthetic file listing the validation IDs. Log it as a dataset artifact from a preparation run. The exclusive write mode protects existing files.",
        "lang": "Python",
        "code": "from pathlib import Path\nimport wandb\n\nwith wandb.init(project=\"gradient-demo\", mode=\"offline\") as run:\n    path = Path(run.dir) / \"dev-ids.txt\"\n    with path.open(\"x\", encoding=\"utf-8\") as out:\n        out.write(\"doc-8\\ndoc-17\\n\")\n    artifact = wandb.Artifact(\"dev-ids\", type=\"dataset\")\n    artifact.add_file(local_path=str(path))\n    run.log_artifact(artifact)\n    print(path.read_text().splitlines())",
        "result": "Expect `doc-8` and `doc-17`. The local run records the artifact for later sync. Keep the source file and the offline run together."
      }
    ],
    "project": {
      "title": "Audit a checkpoint comparison",
      "steps": [
        "Build a small manifest of validation IDs and record its revision in two offline run configurations. Fix seed, batch size and split while varying learning rate.",
        "Log epoch, training loss and validation loss together for each attempt. Save the chosen epoch and its validation loss beside the run ID.",
        "Repeat with a second seed. Compare paired results across seeds and record whether both favor the same learning rate."
      ],
      "check": "Reconstruct the chosen epoch from each trace. Deliberately change one split revision and make your comparison code reject that pair."
    },
    "compare": "W&B provides linked run histories, visual comparisons and artifact lineage. MLflow is another option when a team already operates its own tracking server and registry.",
    "cost": "Offline runs use disk space. Online plans can add storage and usage costs. Track checkpoint bytes per experiment and limit uploads to useful versions.",
    "pitfall": "Console output can include sensitive values. Log only approved fields, keep fixtures synthetic and inspect the complete run directory before sharing.",
    "quiz": [
      "Validation loss and accuracy appear one step apart. What should you try first?",
      [
        "Start one run per measurement",
        "Log both values in one call",
        "Change the dataset version"
      ],
      1,
      "By default each log call advances the step. A single dictionary associates both numbers with the same observation."
    ],
    "refs": [
      [
        "W&B experiment quickstart",
        "https://docs.coreweave.com/products/wandb/quickstart",
        "CoreWeave"
      ],
      [
        "Initialization and offline mode",
        "https://docs.coreweave.com/products/wandb/ref/python/functions/init",
        "CoreWeave"
      ],
      [
        "Logging and history steps",
        "https://docs.coreweave.com/products/wandb/track/log",
        "CoreWeave"
      ],
      [
        "Create and use dataset artifacts",
        "https://docs.coreweave.com/products/wandb/artifacts/artifacts-walkthrough",
        "CoreWeave"
      ]
    ]
  }
})
