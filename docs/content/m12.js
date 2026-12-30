window.course[12]=[
{
title:"Read and reproduce a research paper",
intro:"A paper reports a stronger model. Your team wants to adopt one of its components. The first research skill is narrowing a broad headline to a claim you can actually falsify.",
sections:[
["Extract one comparison","Write down the population, intervention, baseline, outcome and budget. For example, compare scaled with unscaled attention on the same architecture, seeds and data. Mark each number as copied, derived or measured. A paper may motivate a design with a mathematical argument while reporting a benchmark for the entire system.","Read the methods long enough to trace a single input through the algorithm. Record shapes, masks and units. Then reconstruct the reasoning in your own words and name one input on which the method could fail. Look for ablations in the appendix before deciding what the authors actually isolated."],
["Reconstruct a derivation","For a query q and key k, suppose all coordinates are independent, centered and have variance one. Each product qᵢkᵢ has mean zero and variance one because E[qᵢ²kᵢ²] = E[qᵢ²]E[kᵢ²]. Cross terms have mean zero, so a sum of d products has variance d.","=Var(q · k / √d) = d / d = 1","This motivates the scaling in dot-product attention. Large unscaled gaps can make a softmax almost one-hot. The derivative p(1 − p) then becomes small for a winning probability near one. Learned queries and keys can violate the independence assumptions, so measure them too."],
["Design a reproduction","Start with a cheap mechanism test. Record source revision, dataset snapshot, software, sampling order, random seeds and effective batch size. Then compare both conditions with equal tuning budgets over paired seeds. Separate a successful reproduction of the mechanism from evidence about the full benchmark. Report negative results and uncertainty."]],
examples:[
["A mechanism test","At width 64, independent unit-variance inputs imply a raw standard deviation of 8. At width 256 it becomes 16. Dividing by √d predicts about 1 at either width. The code estimates exactly this quantity."],
["An ablation with a hidden change","A model gets 81 points with attention scaling and 79 without. The first also trains twice as long. Run both for the short and long budgets. These four measurements expose whether scaling interacts with training duration."]],
code:`from random import Random
from statistics import pstdev
from math import sqrt
rng = Random(3)
for d in [64, 256]:
    scores = [sum(rng.gauss(0,1)*rng.gauss(0,1)
                  for _ in range(d)) for _ in range(1200)]
    print(d, round(pstdev(scores),2),
          round(pstdev(scores)/sqrt(d),2))`,
task:"Make every coordinate product equal to the same random variable Z with variance 1. Does division by √d still work? Explain how this changes the conclusion.",
solution:"The sum is dZ, with variance d². After division by √d the variance is d. The same argument no longer holds because all product terms are perfectly correlated. Check covariance in trained features before extrapolating the mechanism.",
quiz:["Your simulation matches the predicted variance. What have you established?",["An improvement in translation quality","The mechanism under the simulated assumptions","The best learning rate for all transformers"],1,"You tested a distributional prediction. Translation quality requires a separate controlled evaluation."],
refs:[["Attention Is All You Need","https://arxiv.org/abs/1706.03762","Vaswani et al. · 2017"],["Improving Reproducibility in Machine Learning Research","https://jmlr.org/papers/v22/20-303.html","Pineau et al. · JMLR 2021"],["Paper checklist","https://neurips.cc/public/guides/PaperChecklist","NeurIPS"]]
},
{
title:"Scaling laws and compute budgets",
intro:"You can spend a fixed training budget on a larger model or on more tokens. How can small pilot experiments inform that decision without turning a trend into a guarantee?",
sections:[
["Estimate the constrained resource","Let N be the number of active non-embedding parameters and D the number of training tokens. A dense transformer’s large matrix products use roughly two floating-point operations per weight per token in the forward pass. Gradients for inputs and weights each cost roughly another forward pass.","=C ≈ 6ND","This approximation omits attention’s sequence-dependent cost, embeddings, recomputation and communication. Measured throughput determines elapsed time. A budget in mathematical operations alone cannot tell you how fast training finishes on a particular cluster."],
["Model diminishing returns","A useful empirical form for held-out loss is L(N,D) = E + A/Nᵅ + B/Dᵝ. The positive constants and exponents are fit to experiments. E is an estimated floor. Doubling N shrinks only the parameter term by a factor 2⁻ᵅ. Once the data term dominates, increasing N alone buys little."],
["Solve the allocation problem","Set K = C/6 and substitute D = K/N. Differentiating with respect to log N gives −αA/Nᵅ + βB(N/K)ᵝ. The interior optimum balances the magnitudes of these slopes.","=N* = (αA / βB)^(1/(α+β)) × K^(β/(α+β))","With equal exponents, both optimal model size and token count scale with the square root of compute. A different data mix, repeated passages or a constraint on serving latency can move the best practical choice. Hold out some runs to test the fit before extrapolating."]],
examples:[
["A fixed pilot budget","At 6 × 10¹⁷ operations, ND ≈ 10¹⁷. A 100 million parameter model can see about one billion tokens, while a 200 million parameter model can see about 500 million. Train both on comparable samples and score them on identical validation text."],
["Account for serving","Suppose model A costs 20 extra compute units to train but saves 0.002 units per request over B. After 10,000 requests the cumulative costs tie. With many more requests, serving efficiency can dominate the ranking."]],
code:`# Illustrative constants, not a fit to production models
K = 1e17
alpha, beta, A, B = .3, .3, 1, 2
N = (alpha*A / (beta*B))**(1/(alpha+beta))
N *= K**(beta/(alpha+beta))
D = K/N
print(f"{N:.2e} parameters, {D:.2e} tokens")
print(f"{6*N*D:.1e} FLOPs")`,
task:"Assume equal exponents and unchanged fitted coefficients. Compute increases by a factor of nine. What happens to the optimal allocation? Name a reason you might depart from it.",
solution:"Both N and D triple, preserving ND proportional to compute. If the ideal model exceeds the device memory limit, cap N and re-evaluate smaller models trained on more tokens. Validate the fit in that longer-training regime.",
quiz:["Why evaluate a fitted scaling law on unseen training runs?",["To measure extrapolation error","To force a lower loss floor","To remove all tokenizer differences"],0,"Good agreement on the same observations used for fitting does not guarantee prediction at a new scale."],
refs:[["Scaling Laws for Neural Language Models","https://arxiv.org/abs/2001.08361","Kaplan et al. · 2020"],["Training Compute-Optimal Large Language Models","https://arxiv.org/abs/2203.15556","Hoffmann et al. · 2022"]]
},
{
title:"Causal reasoning and online experiments",
intro:"People who use a coding assistant submit more patches. Did the assistant help, or were the most active developers the first to try it? A predictor can fit the association without resolving that question.",
sections:[
["State the effect you need","Let Y(1) be an outcome under access and Y(0) the same outcome without access. The average treatment effect is E[Y(1) − Y(0)] in a specified population and time window. For any person you observe only one of these outcomes. The unobserved one is the counterfactual.","A **confounder** influences both treatment and outcome. Experience can affect adoption and speed. A causal graph with experience pointing to both variables makes the backdoor path visible. Conditioning on a downstream variable, such as suggestions accepted, can instead introduce bias or block part of the effect."],
["Identify an effect","Random assignment makes the groups comparable in expectation. Analyze people by assigned access, including those who never open the tool. This estimates the effect of offering access. If coworkers share completions, consider randomizing teams and treating teams as the independent units.","With observational data, adjustment needs stronger assumptions. For pre-treatment features X, require no remaining confounding given X, overlap in access for each relevant X, and a well-defined treatment. Compare outcomes within each stratum and average those differences using the target population’s proportions."],
["Decide before looking","Specify the primary metric, minimum meaningful gain, evaluation window and guardrails such as rollback rate before starting. Check actual group counts against the randomization design. Repeatedly stopping the first time a conventional test looks favorable can inflate false positives. Use a planned endpoint or a valid sequential method."]],
examples:[
["A reversal after adjustment","Experienced developers average 10 patches with access and 11 without. Beginners average 3 and 4. If 90% of treated developers are experienced but only 10% of controls are, the raw means are 9.3 and 4.7. Standardizing to a 50/50 mix gives 6.5 and 7.5, reversing the sign."],
["An invitation trial","Among 100 developers offered access, 60 use it. The full assigned group averages 5.4 resolved issues versus 5.0 in control. The estimated effect of the offer is 0.4. Comparing only the 60 users to control would reintroduce selection."]],
code:`means = {"experienced": (10, 11), "new": (3, 4)}
def average(arm, experienced_share):
    return (experienced_share*means["experienced"][arm]
            + (1-experienced_share)*means["new"][arm])
print(round(average(0,.9) - average(1,.1), 2))  # 4.6
print(average(0,.5) - average(1,.5))  # -1.0`,
task:"There are no untreated senior developers. Can you estimate their treatment effect from the observed within-group comparison? What would you change?",
solution:"There is no overlap for seniors. Their control mean cannot be calculated from this dataset. Randomize access during a staged rollout, collect credible comparison data, or restrict the estimand to supported groups and describe the narrower population.",
quiz:["Which comparison preserves random assignment when uptake is optional?",["Most active users versus everyone else","People who accepted suggestions versus control","Everyone offered access versus everyone assigned control"],2,"Assignment precedes uptake. Restricting to adopters selects on behavior after assignment."],
refs:[["Introduction to Causal Inference","https://www.bradyneal.com/causal-inference-course","Brady Neal · Course and textbook"],["Online Experimentation at Microsoft","https://www.microsoft.com/en-us/research/publication/online-experimentation-at-microsoft/","Microsoft Research"]]
},
{
title:"Graph learning and recommendation",
intro:"Two users may have no profile fields in common and still enjoy the same technical articles. The structure of their interactions can supply information that a row-by-row model misses.",
sections:[
["From rows to relationships","A graph has nodes and edges. Build a bipartite graph with readers on one side and articles on the other. Add an edge for each qualifying read before a cutoff. A two-hop path connects readers through a shared article. Keeping timestamps makes it possible to reconstruct what was known before each prediction.","A simple collaborative filter assigns a vector to each reader and article, then scores pairs by dot product. A high score can represent shared interests. Unobserved pairs include unseen items, so treating every missing edge as a dislike can reinforce past exposure patterns."],
["Propagate messages","Each layer aggregates a node’s neighbors, combines the result with the node’s own representation and applies a shared update. For one graph convolution, add self-loops to the adjacency matrix A, and let D be the resulting diagonal matrix of degrees.","=H′ = σ(D⁻¹ᐟ² (A + I) D⁻¹ᐟ² H W)","The weight for a message from j to i is 1/√(dᵢdⱼ). H contains node features, W is learned, and σ is a nonlinear activation. The simpler mean aggregator below divides only by the receiving degree. Its behavior differs on irregular graphs."],
["Evaluate future recommendations","Sample negatives from eligible candidates, reserve later interactions and exclude items already read when the task is discovery. Record the candidate set and compare with recency and popularity baselines. Many layers can wash out differences between connected nodes. Test depth and inspect cold-start readers separately."]],
examples:[
["One neighborhood update","A reader has interest vector [1, 0]. Two articles have [0, 1] and [1, 1]. Including the reader in an unweighted mean produces [2/3, 2/3]. The new vector carries evidence for the second topic."],
["Score a held-out list","The next relevant articles are B and D. A model ranks A, D, C, B. At k = 3 it returns one relevant article. Precision is 1/3 and recall is 1/2. Swapping C with B raises recall to 1."]],
code:`features = {"reader": (1,0), "a": (0,1), "b": (1,1)}
vectors = list(features.values())
h = [sum(col)/len(vectors) for col in zip(*vectors)]
for item in [(1,0), (0,1), (1,1)]:
    print(item, round(sum(u*v for u,v in zip(h,item)), 3))`,
task:"With self-loops included, node i has degree 4 and neighbor j degree 9. Compare the symmetric and mean-aggregation coefficients for j. Which dampens this popular neighbor more?",
solution:"Symmetric normalization gives 1/√36 = 1/6. The mean gives 1/4. Here symmetric normalization dampens j more. It is sensitive to both endpoints of the edge.",
quiz:["When evaluating recommendations at time T, which graph should compute the features?",["One containing all future clicks","One built from interactions available at T","One built with just the held-out positives"],1,"Future edges let the embedding incorporate evidence of the very interaction being predicted."],
refs:[["Semi-Supervised Classification with Graph Convolutional Networks","https://arxiv.org/abs/1609.02907","Kipf & Welling · 2016"],["Inductive Representation Learning on Large Graphs","https://arxiv.org/abs/1706.02216","Hamilton et al. · 2017"],["LightGCN","https://arxiv.org/abs/2002.02126","He et al. · 2020"]]
},
{
title:"Capstone project · Forecast bike demand",
intro:"Build a next-day rental forecast for an operations team. Your deliverable is a reproducible forecasting pipeline, a comparison against a seasonal baseline and a short decision memo explaining when the system needs a fallback.",
sections:[
["Define the forecast boundary","Use the supplied 84 days of rental counts. Day zero is a Monday. The formula combines 100 initial rentals, a trend of three more rentals per day and a seven-day pattern. At the end of day t−1, forecast the total for day t. The formula creates observations for the exercise. Your predictor must see only earlier counts, just as it would in production.","Keep a row for each forecast with its day, predicted rentals and actual rentals. A known weekday is a valid input. The number of registered and casual rentals on the target day would reveal the answer. Actual weather observed tomorrow is also unavailable today."],
["Construct a rolling evaluation","Use days 0 through 13 as initial history. For days 14 through 27 compare two rules, the count seven days ago and that count plus the change between the two latest weekly means. Freeze the rules, then evaluate on days 28 through 83. Predict one day, reveal its observation, and repeat. The code computes the final comparison. Change start to 14 and the end of the loop to 28 for the earlier comparison.","Compute mean absolute error by summing the size of every miss and dividing by the number of forecasts. For an operational view also count three units per bike short and one per bike in excess. Two forecasts with the same absolute error can lead to different staffing decisions."],
["Make a decision","Run the program once as written and once with a trend that stops after day 42. In your notes record the date, observed demand, both predictions and both errors for the first day the simpler rule wins. Describe when you would switch back to it. Change every observation from day 28 onward and verify the forecast issued for day 28 stays fixed.","For an optional replication use sorted daily counts from the UCI Bike Sharing dataset. Check for missing dates, compare against a fitted model and inspect weekend errors. Realized rentals may be lower than true demand on days the fleet runs out. A strong score on this synthetic pattern alone cannot justify a fleet change."]],
examples:[
["A seasonal forecast","For the same weekday last week, 700 bikes were rented. Today’s observed count is 810. The seasonal baseline misses by 110. A forecast of 785 misses by 25, improving this one day by 85 rentals."],
["A cost-sensitive decision","Demand is 100. Forecasts 90 and 110 both miss by 10. If a shortage costs three units per bike and a surplus costs one, the first costs 30 and the second 10. The operational ranking changes even though MAE ties."]],
code:`from statistics import mean
y = [100 + 3*t + (t % 7)*10 for t in range(84)]
# For the real run, replace y above with sorted daily cnt.
def predict(series, t):
    seasonal = series[t-7]
    trend = mean(series[t-7:t]) - mean(series[t-14:t-7])
    return seasonal, seasonal + trend

start = len(y) - 56
pred = [predict(y,t) for t in range(start,len(y))]
for column in zip(*pred):
    print(mean(abs(p-v) for p,v in zip(column,y[start:])))
# Synthetic MAE is 21 and 0. Real demand is less regular.
assert predict(y,28) == predict(y[:28]+[9000]*56,28)`,
task:"Run the synthetic example and derive why the correction is exact. Then design a different evaluation if the team must plan all seven days on Monday morning.",
solution:"Every weekday increases by 3 × 7 = 21 per week, so the weekly mean difference is exactly 21. For a seven-day forecast, fix all features at Monday’s origin. Do not use Tuesday’s actual demand to predict Wednesday. Score each horizon separately and compare with the same weekday in the prior week.",
quiz:["Which feature is safe for a next-day forecast made after today’s records close?",["Tomorrow’s realized humidity","Tomorrow’s total registered rentals","Today’s observed rentals"],2,"Only today’s completed count is on the available side of the forecast boundary."],
refs:[["Bike Sharing dataset","https://archive.ics.uci.edu/dataset/275/bike+sharing+dataset","Fanaee-T · UCI Machine Learning Repository"],["Lagged features for time series forecasting","https://scikit-learn.org/stable/auto_examples/applications/plot_time_series_lagged_features.html","scikit-learn · Worked example"],["Model Cards for Model Reporting","https://arxiv.org/abs/1810.03993","Mitchell et al. · 2019"]]
},
{
title:"Capstone project · Build a grounded assistant",
intro:"Build an assistant that answers engineering questions using versioned documentation and shows the supporting passage. A good submission demonstrates how the system fails, when it abstains and what each added component buys.",
sections:[
["Create a testable corpus","Use the three supplied release-2 passages A, B and C. Each ID doubles as a citation. Record two development questions, cache expires when (B) and number of retry attempts (A). A third asks maximum upload speed and should get no answer. Do not add an answer for a missing fact just to pass a test.","Hold three further questions back until you have chosen a rule. Batch size should cite C. Retry pricing should decline. Cache expires after how many minutes should cite B. For each record the question, returned passage, citation and whether that text actually answers the question."],
["Build in measurable stages","Run the literal word matcher. It scores one point for every distinct shared word and declines below two points. Why does retry fail to match retries? Normalize these two forms on both the question and document sides. Use the same score threshold for both versions. Inspect the changed passage IDs, including the negative cases.","Next add a release-1 passage Z saying that the cache expires after five minutes. On a tie the example chooses the alphabetically larger ID. Observe the stale answer. Store a version on each row and filter to release 2 before scoring. Test both versions so that you can explain whether a failure comes from matching, eligibility or presentation."],
["Make a release decision","Score a correct citation as a success on an answerable question. Count correct refusals separately. In your notes report both numerators and denominators, the two rules you compared and one case the better rule still fails. Try the query cache fee after deployment. Two shared words can return a passage about expiry even though the corpus says nothing about price.","For a larger optional replication, collect 30 versioned pages and 60 labeled questions including at least ten without an answer. Split by topic. Compare literal search with embedding search and rank fusion. If you add a generator, keep passage IDs, check every claim against its cited text and measure latency and cost per supported answer."]],
examples:[
["Localize a failure","The answer requires passages B and C. Retrieval returns A, B and D. Evidence recall is 1/2. Give the generator B and C directly in a diagnostic run. If this fixes the answer, investigate retrieval before fine-tuning the generator."],
["Audit abstention","Of ten unanswerable questions, eight receive an abstention and two receive unsupported answers. The abstention rate on unanswerable cases is 80%. If it also refuses 15 of 50 answerable questions, answerable coverage is only 70%. Report both to expose the tradeoff."]],
code:`# Tiny extractive baseline with deterministic tie-breaking
docs = {"A": "Retries default to three attempts",
        "B": "Cache expires after ten minutes",
        "C": "Batch size defaults to eight"}
def lookup(query):
    q = set(query.lower().split())
    scores = [(len(q & set(doc.lower().split())), key)
              for key,doc in docs.items()]
    score, key = max(scores)
    return (docs[key], key) if score >= 2 else ("Unknown", None)

assert lookup("cache expires when")[1] == "B"
assert lookup("maximum upload speed")[1] is None
print(lookup("number of retry attempts"))  # misses a paraphrase
cases = [("cache expires when", "B"),
         ("number of retry attempts", "A"),
         ("maximum upload speed", None)]
for question, expected in cases:
    text, source = lookup(question)
    print(question, "=>", source, text, "OK" if source == expected else "MISS")`,
task:"The baseline misses “number of retry attempts”. Propose an ablation that separates token matching from generator quality, and specify what result would justify the change.",
solution:"Compare raw overlap, normalized word forms and a dense index using the same questions, passage boundaries and fixed answerer. Measure recall at the same k on paraphrases and exact names. Adopt normalization only if it recovers missing evidence without a material rise in false matches or unsupported answers. Confirm with the held-out set and report uncertainty.",
quiz:["Which experiment best isolates the generator’s ability to use evidence?",["Supply verified supporting passages directly","Increase the number of indexed pages","Change the retriever and prompt together"],0,"Providing gold evidence removes retrieval misses from the diagnostic. Compare with the full pipeline to locate remaining failures."],
refs:[["Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks","https://arxiv.org/abs/2005.11401","Lewis et al. · 2020"],["BEIR: A Heterogeneous Benchmark for Zero-shot Evaluation of Information Retrieval Models","https://arxiv.org/abs/2104.08663","Thakur et al. · 2021"],["Model Cards for Model Reporting","https://arxiv.org/abs/1810.03993","Mitchell et al. · 2019"]]
}
]
