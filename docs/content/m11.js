window.course[11] = [
  {
    title: "Reproducible training pipelines",
    intro: "A model trained last Thursday scored 0.89 on validation. Running the same script today gives 0.82. How can you tell whether the cause was code, a changing data source, a different split or ordinary training noise?",
    sections: [
      ["Record the inputs to every step",
        "Represent the pipeline as a directed acyclic graph. Snapshot inputs, validate records, assign splits, fit transformations, train, evaluate and package. Each stage consumes versioned outputs from earlier stages. Keep a **manifest** that identifies the artifacts and settings behind a result.",
        "Record the source revision, data snapshot and extraction cutoff, split assignments, transformation version, dependencies, hardware, random seeds and training configuration. A query against a mutable table can give new rows every time. Retain a versioned snapshot or equivalent reproducible reference with appropriate access and retention controls."],
      ["Test the boundaries",
        "Validate required fields, units, null rates, uniqueness and label availability before training. A transform that estimates means or vocabulary fits only on the training split. Save its learned state with the predictor. Run fixed examples through training-time and serving-time preprocessing, comparing values and feature order.",
        "Cache results only when relevant inputs and implementation match. An upstream schema change should invalidate downstream features even if the training configuration stayed the same."],
      ["Set a reproducibility target",
        "Floating-point addition depends on order. Hardware kernels and distributed reductions can vary across runs. Use deterministic execution where practical for debugging. For research comparisons, measure the spread across several seeds and define a tolerance for meaningful metric changes. For resuming training, retain optimizer and scheduler state, random generator states and data position."]
    ],
    examples: [
      ["A silent data change",
        "Two runs share the same source revision. The manifests show 50,000 and 53,000 rows under different snapshot IDs. Rerun the latest code on the earlier snapshot with the earlier split. If the score recovers across seeds, investigate the added rows and label delays."],
      ["A feature mismatch",
        "Training standardized latency in milliseconds with mean 200 and standard deviation 50. A 300 ms request should become 2. Serving passes 0.3 seconds to the same transform and gets −3.994. A single fixed input test catches the unit mismatch."]
    ],
    code: `from math import isclose

def transform_ms(ms):
    return (ms - 200) / 50

def serve(seconds):
    return transform_ms(seconds * 1000)

for ms in [100, 200, 300]:
    assert isclose(transform_ms(ms), serve(ms / 1000), abs_tol=1e-10)
print("Feature parity passed")`,
    task: "A teammate changes the training split seed. Which cached stages are still reusable if validation checks only raw records and the scaler learns from training rows?",
    solution: "Reuse the unchanged raw snapshot and raw validation. Recompute split assignments, scaler statistics, transformed records, model, metrics and package. A scaler fitted to the old training rows may now contain information about the new validation rows.",
    quiz: ["Why keep split membership as well as the random seed?", ["The same seed can give different memberships after record ordering changes", "Membership makes the optimizer deterministic", "Membership automatically fixes duplicate records"], 0, "A seed controls a sequence of random choices. Applying those choices to a differently ordered dataset can select different records."],
    refs: [
      ["TFX: A TensorFlow-Based Production-Scale Machine Learning Platform", "https://research.google/pubs/tfx-a-tensorflow-based-production-scale-machine-learning-platform/", "Baylor et al. · 2017"],
      ["The ML Test Score: A Rubric for ML Production Readiness and Technical Debt Reduction", "https://research.google/pubs/the-ml-test-score-a-rubric-for-ml-production-readiness-and-technical-debt-reduction/", "Breck et al. · 2017"],
      ["Hidden Technical Debt in Machine Learning Systems", "https://research.google/pubs/hidden-technical-debt-in-machine-learning-systems/", "Sculley et al. · 2015"]
    ]
  },
  {
    title: "Distributed training and memory",
    intro: "A training job fits on one accelerator but takes six days. Another cannot fit its optimizer state on one device. These problems call for different ways of splitting work.",
    sections: [
      ["Replicate the model",
        "In synchronous **data parallelism**, each worker holds a copy of the model and processes a different slice of the batch. Each computes gradients. An all-reduce operation combines them across workers and returns the result to every worker. With equal-sized batches and mean losses, averaging the local gradients gives the global mean.",
        "=Effective batch = workers × local batch × accumulation steps",
        "Gradient accumulation processes several smaller batches before one optimizer update. Scale the losses or gradients so the total represents the intended mean. If examples have different numbers of valid tokens, choose whether to weight examples or tokens equally."],
      ["Shard the state or computation",
        "Replicas duplicate parameters, gradients and optimizer moments. ZeRO progressively partitions those groups of tensors across workers. Reducing duplication means workers may need to gather parameters or exchange gradient partitions during computation.",
        "Tensor parallelism splits operations inside a layer, such as matrix multiplication. Pipeline parallelism assigns different layers to different devices and streams small batches between them. Startup and drain time leave some stages idle. Activation checkpointing reduces stored intermediate results by recomputing them during backpropagation."],
      ["Measure scaling honestly",
        "Profile input loading, compute, synchronization, peak memory and time spent waiting for the slowest worker. Overlap communication with backpropagation where possible. Compare time and cost to reach the same validation quality. A larger global batch changes the optimizer's update schedule and may need retuning."]
    ],
    examples: [
      ["An uneven final batch",
        "Worker A averages a scalar gradient of 2 over eight examples. Worker B averages 5 over two. The plain worker mean is 3.5, while the example mean is (8 × 2 + 2 × 5)/10 = 2.6. Weight workers by their example counts."],
      ["A memory estimate",
        "A billion parameters at two bytes each use 2 GB in decimal units. Add two-byte gradients and two four-byte optimizer moments per parameter to reach 12 GB. Four-way ideal sharding of those tensors leaves 3 GB per worker before activations, temporary buffers or extra copies."]
    ],
    code: `counts = [8, 2]
grads = [2.0, 5.0]
mean = sum(n*g for n, g in zip(counts, grads)) / sum(counts)
print(mean)  # 2.6

one, four = 120, 360  # examples per second
speedup = four / one
print(speedup, speedup / 4)  # 3.0, 0.75 efficiency`,
    task: "Eight workers process 16 examples each and accumulate four steps. How many optimizer updates are in one pass over 51,200 examples? What changes if you double the workers?",
    solution: "The batch is 8 × 16 × 4 = 512, so there are 100 updates. Sixteen workers give 1,024 and 50 updates. To keep the original batch and update count, halve accumulation from four to two.",
    quiz: ["What directly reduces the memory cost of duplicated optimizer moments?", ["A longer learning-rate warmup", "An extra identical model replica", "Sharding optimizer state across workers"], 2, "Sharding assigns different portions to each worker, reducing per-device storage at the cost of coordination."],
    refs: [
      ["PyTorch Distributed: Experiences on Accelerating Data Parallel Training", "https://arxiv.org/abs/2006.15704", "Li et al. · 2020"],
      ["ZeRO: Memory Optimizations Toward Training Trillion Parameter Models", "https://arxiv.org/abs/1910.02054", "Rajbhandari et al. · 2019"],
      ["Megatron-LM: Training Multi-Billion Parameter Language Models Using Model Parallelism", "https://arxiv.org/abs/1909.08053", "Shoeybi et al. · 2019"]
    ]
  },
  {
    title: "Quantization and efficient inference",
    intro: "A language model fits in device memory during a single test. With several long requests, the server runs out of memory. To find the bottleneck, separate model storage, request state and temporary computation.",
    sections: [
      ["Represent values with fewer bits",
        "Quantization maps floating-point numbers to a discrete grid. In a simple symmetric scheme, choose a positive scale s and integer limit Q, round each weight w to a grid point, and clamp it to range.",
        "=q = clip(round(w/s), −Q, Q)     ŵ = s · q",
        "Without clipping, nearest rounding introduces error at most s/2. A large outlier can force a coarse scale for many small values. Separate scales per channel or group can preserve detail at the cost of metadata and extra work. For activation quantization, calibrate with representative inputs and test uncommon ones."],
      ["Separate prefill from decoding",
        "During prefill, the transformer processes prompt tokens in parallel. During autoregressive decoding it generates one new token per sequence per step. Caching prior keys and values avoids recomputing their projections. Standard dense attention still reads prior context for each new query.",
        "=KV bytes = 2 × layers × tokens × KV heads × head width × bytes/value",
        "This estimates one sequence without allocator overhead. The factor two counts keys and values. With grouped-query attention, several query heads share a key/value head. Use the actual number of key/value heads in the estimate."],
      ["Measure gains end to end",
        "Paged allocation can reduce unused cache space. FlashAttention tiles exact attention computations to avoid materializing a full score matrix in high-bandwidth memory. Reduced weight precision saves storage, but speed depends on kernels, hardware and batch size. Compare quality, memory and latency at realistic prompt lengths."]
    ],
    examples: [
      ["Quantizing one weight",
        "For a symmetric 8-bit grid with Q = 127 and s = 0.02, 0.373 becomes 19 and reconstructs to 0.38. Absolute error is 0.007. A value of 3 clips to 127 and reconstructs to 2.54, far outside the rounding bound."],
      ["The cache grows",
        "For 32 layers, 4,096 tokens, eight KV heads, width 128 and two bytes per value, the cache takes 536,870,912 bytes or 512 MiB. Sixteen such sequences consume 8 GiB before weights or scratch space."]
    ],
    code: `def quantize(w, scale=0.02, limit=127):
    q = max(-limit, min(limit, round(w / scale)))
    return q, q * scale

print(quantize(0.373))  # (19, 0.38)
print(quantize(3.0))    # (127, 2.54)
cache = 2 * 32 * 4096 * 8 * 128 * 2
print(cache // 2**20, "MiB")  # 512 MiB`,
    task: "A service has 12 GiB available for cache after other allocations. At 512 MiB per sequence, how many equal sequences fit ideally? What if context doubles?",
    solution: "12 × 1,024 / 512 = 24 sequences. Doubling the tokens doubles each cache to 1 GiB and the ideal capacity falls to 12 sequences. Reserve room for allocator overhead and continuing generation in a real service.",
    quiz: ["Weight-only quantization halves the weight storage. What happens to an unchanged FP16 KV cache?", ["It also halves", "It keeps the same size for the same sequence shape", "It can hold no more than one token"], 1, "Request cache size depends on its tensor dimensions and own precision. Changing stored weight precision alone leaves those unchanged."],
    refs: [
      ["Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference", "https://arxiv.org/abs/1712.05877", "Jacob et al. · 2017"],
      ["SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models", "https://arxiv.org/abs/2211.10438", "Xiao et al. · 2022"],
      ["Efficient Memory Management for Large Language Model Serving with PagedAttention", "https://arxiv.org/abs/2309.06180", "Kwon et al. · 2023"],
      ["FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness", "https://arxiv.org/abs/2205.14135", "Dao et al. · 2022"]
    ]
  },
  {
    title: "Serving, batching and controlled rollouts",
    intro: "A model takes 20 milliseconds in a notebook. Behind an API, the slowest requests take two seconds. What else happens along the request path, and how do you replace a model without surprising every user at once?",
    sections: [
      ["Trace a request",
        "Measure ingress, parsing, feature lookup, queue time, device execution, postprocessing and transfer separately. Use request traces to join those timings. The p95 latency is a time at or below which roughly 95% of requests finish. Adding the p95s of separate stages generally gives the wrong end-to-end p95.",
        "For streaming generation, also track time to first token and gaps between tokens. Report by input and output length. A faster first token can coexist with a longer total wait."],
      ["Balance throughput and delay",
        "Batching amortizes fixed costs and uses parallel hardware efficiently. Waiting for a full batch adds queue delay. A dynamic batcher collects requests until a size limit or deadline, whichever comes first. Group similar lengths to reduce padding.",
        "For a stable service, Little's law relates mean requests in flight L, arrival rate λ and mean time in the service W.",
        "=L = λW",
        "Include queued requests in both L and W if they are inside the measured system. This is an average identity. Tail latency and burst capacity need load tests. Use bounded queues and defined overload behavior."],
      ["Release a whole bundle",
        "Version model, transforms, label map and thresholds together. In shadow mode a new bundle scores approved traffic with side effects disabled. A canary serves a small assigned group while the old version serves a comparable control. Define rollback criteria, minimum sample sizes and a working route back to the prior bundle."]
    ],
    examples: [
      ["Batch economics",
        "A batch of one takes 8 ms. A batch of eight takes 20 ms. Continuous full batches raise ideal throughput from 125 to 400 requests per second. If it takes 30 ms to fill a batch, the earliest request spends at least 50 ms waiting and executing."],
      ["A canary signal",
        "A candidate fails on 12 of 1,000 requests, or 1.2%. The control fails on 18 of 9,000, or 0.2%. The absolute increase is one percentage point. A predefined 0.5-point rollback limit is exceeded if the sample-size condition is also met."]
    ],
    code: `from math import ceil

def nearest_rank(samples, p):
    return sorted(samples)[ceil(len(samples) * p) - 1]

latencies = [20]*94 + [80]*5 + [900]
for p in (0.5, 0.95, 0.99, 1.0):
    print(nearest_rank(latencies, p))
# 20, 80, 80, 900 milliseconds`,
    task: "The service handles a stable 240 requests per second. Mean end-to-end time is 125 ms, including 45 ms in queue. Estimate total and queued requests on average.",
    solution: "Convert times to seconds. Mean total is 240 × 0.125 = 30 requests, including 240 × 0.045 = 10.8 waiting. The remaining 19.2 are in other stages. Fractional counts are time averages.",
    quiz: ["A model binary is rolled back but the new label order stays active. What risk remains?", ["Correct scores may be decoded as the wrong classes", "All output probabilities become zero", "The queue must get longer"], 0, "Class indices only have meaning with their corresponding label map. Roll back the compatible bundle."],
    refs: [
      ["Clipper: A Low-Latency Online Prediction Serving System", "https://www.usenix.org/conference/nsdi17/technical-sessions/presentation/crankshaw", "Crankshaw et al. · 2017"],
      ["The Tail at Scale", "https://research.google/pubs/the-tail-at-scale/", "Dean & Barroso · 2013"],
      ["Queueing systems and Little's law", "https://ocw.mit.edu/courses/1-225j-transportation-flow-systems-fall-2002/55cc67c8b32d96052f72a4a7ead51393_lec8queues.pdf#page=6", "MIT OpenCourseWare · 2002"],
      ["Canarying Releases", "https://sre.google/workbook/canarying-releases/", "Google · The Site Reliability Workbook"]
    ]
  },
  {
    title: "Monitoring drift and feedback loops",
    intro: "A classifier predicts twice as many urgent tickets as it did last month. Did urgency rise, did a client change its input format, or did the model become less accurate? An output histogram alone cannot distinguish these explanations.",
    sections: [
      ["Name the shift",
        "Let X be the features and Y the desired label. Under **covariate shift**, P(X) changes while P(Y|X) remains stable. Under **label shift**, P(Y) changes while P(X|Y) remains stable. **Concept drift** concerns changes in the conditional relationship P(Y|X). Real incidents can involve several changes.",
        "For example, a new urgency policy can change which tickets count as urgent even if ticket wording stays identical. A detector looking only at X will miss this. The reverse can also happen. More traffic in a well-modeled language can change input statistics without hurting performance."],
      ["Monitor in layers",
        "Check schema, null rates, units and ranges before statistical tests. Compare feature and score distributions with a baseline matched for seasonality and product version. For categorical distributions p and q on the same bins, total variation distance is",
        "=TV(p,q) = ½ Σᵢ |pᵢ − qᵢ|",
        "It ranges from zero for identical distributions to one for disjoint support. Set thresholds from historical variability and business impact. Repeated tests across many features create false alarms, so check persistence and effect size."],
      ["Close the label gap",
        "Join decisions with outcomes once labels mature. Compare cohorts of equal age. Break down error, calibration and coverage by region, language and other relevant slices. If only escalated tickets receive review, the model determines which labels become visible. Arrange an appropriate independent audit sample to measure missed cases. Diagnose the cause before triggering retraining."]
    ],
    examples: [
      ["A changing mixture",
        "The shares of web, mobile and email tickets move from [0.5, 0.3, 0.2] to [0.2, 0.5, 0.3]. TV is (0.3 + 0.2 + 0.1)/2 = 0.3. Check whether the change came from real adoption or a source-tagging bug."],
      ["A misleading aggregate",
        "Web accuracy stays at 95% and mobile at 75%. With 80% web, overall accuracy is 91%. With 20% web, it becomes 79%. The 12-point decline is real for users even though neither segment's accuracy changed."]
    ],
    code: `def tv(p, q):
    categories = p.keys() | q.keys()
    return sum(abs(p.get(k, 0) - q.get(k, 0))
               for k in categories) / 2

old = {"web": 0.5, "mobile": 0.3, "email": 0.2}
new = {"web": 0.2, "mobile": 0.5, "email": 0.3}
print(round(tv(old, new), 2))  # 0.3`,
    task: "Labels arrive seven days after a prediction. A dashboard treats every missing label as a negative and reports a sudden precision drop for yesterday. How would you repair it?",
    solution: "Keep pending labels separate from negatives. Compare cohorts at least seven days old, show label coverage, and backfill metrics by prediction date. Monitor yesterday's data quality and output shifts as provisional signals.",
    quiz: ["Input distributions match last month exactly. What can still go wrong?", ["Nothing, because matching inputs guarantee matching accuracy", "The definition of a correct label can change", "The model must be perfectly calibrated"], 1, "An unchanged P(X) places no general guarantee on P(Y|X). Mature outcomes or an audit are needed to measure that relationship."],
    refs: [
      ["Failing Loudly: An Empirical Study of Methods for Detecting Dataset Shift", "https://arxiv.org/abs/1810.11953", "Rabanser et al. · 2018"],
      ["Detecting and Correcting for Label Shift with Black Box Predictors", "https://arxiv.org/abs/1802.03916", "Lipton, Wang & Smola · 2018"],
      ["Data Validation for Machine Learning", "https://research.google/pubs/data-validation-for-machine-learning/", "Breck et al. · 2019"]
    ]
  },
  {
    title: "Responsible AI and model governance",
    intro: "An automated support router improves the average response time but sends more urgent tickets in one language to the slow queue. A responsible release process needs to catch that harm, identify who can act and give users a way to correct errors.",
    sections: [
      ["Describe the decision and its effects",
        "Write down who uses the system, who is affected, what decision follows a prediction and what happens when the model is wrong. Compare against the existing process. Define unacceptable failures and assign owners for investigation, correction and rollback.",
        "A **dataset datasheet** records purpose, collection, labeling, composition, intended uses and known gaps. A **model card** connects a particular model version to its intended context, evaluation conditions, subgroup results, limitations and excluded uses. Link both to the release manifest."],
      ["Choose a fairness question",
        "If missed urgent cases cause the primary harm, compare true positive rates across groups. Equal opportunity asks for equal true positive rates. Equalized odds also compares false positive rates. Demographic parity compares overall positive prediction rates. These criteria answer different questions and can disagree.",
        "=TPR = TP / (TP + FN)     FPR = FP / (FP + TN)",
        "Report denominators, uncertainty and relevant intersections. Verify that labels reflect the outcome you care about. Historical escalation decisions may encode earlier service gaps. Matching one statistic cannot establish that the overall process treats people fairly."],
      ["Make oversight actionable",
        "Minimize collected data, limit access, set retention periods and use appropriately authorized data for audits. Avoid retaining raw sensitive text when aggregate counts suffice. Give reviewers the context, time and authority to change a decision. Provide a correction channel, track appeals and check whether remedies reach affected users."]
    ],
    examples: [
      ["Equal accuracy hides unequal recall",
        "Each language group has 100 tickets including 20 urgent ones. A finds 18 urgent tickets with 8 false alarms. B finds 12 with 2 false alarms. Both make ten mistakes, yet urgent recall is 90% versus 60%. Investigate the missed cases and labeling quality."],
      ["Sizing manual review",
        "A fallback flags 6% of 5,000 daily requests, or 300 reviews. At four minutes each, that needs 20 reviewer-hours daily. A team with 12 hours can process only 180. The release plan needs more capacity or a different tested workflow."]
    ],
    code: `def rates(tp, fn, fp, tn):
    return {"recall": tp / (tp + fn),
            "false_alarm": fp / (fp + tn),
            "accuracy": (tp + tn) / (tp + fn + fp + tn)}

print(rates(18, 2, 8, 72))  # 0.9, 0.1, 0.9
print(rates(12, 8, 2, 78))  # 0.6, 0.025, 0.9`,
    task: "A change raises group B's true positives from 12 to 18 and false positives from 2 to 16, with the same 20 urgent and 80 routine tickets. What improved, and what needs review?",
    solution: "B's recall now matches A's 90%. Its false positive rate is 16/80 = 20%, twice A's 10%. B's accuracy becomes (18 + 64)/100 = 82%. Review the workload and effects of false alarms, investigate the affected examples and estimate uncertainty on more data.",
    quiz: ["What evidence most directly tests whether a review process can remedy errors?", ["The presence of a review button", "The length of the model card", "Resolution time and corrected outcomes for audited mistakes"], 2, "A remedy depends on action and outcomes. Track corrected cases, delays and whether users can access the process."],
    refs: [
      ["Model Cards for Model Reporting", "https://arxiv.org/abs/1810.03993", "Mitchell et al. · 2018"],
      ["Datasheets for Datasets", "https://arxiv.org/abs/1803.09010", "Gebru et al. · 2018"],
      ["Equality of Opportunity in Supervised Learning", "https://arxiv.org/abs/1610.02413", "Hardt, Price & Srebro · 2016"],
      ["Artificial Intelligence Risk Management Framework (AI RMF 1.0)", "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10", "NIST · 2023"]
    ]
  }
];
