window.course[1] = [
{
title:"What is artificial intelligence?",
intro:"A navigation app spots a slow road and suggests a faster route. Two different problems hide behind that single tap. How long will each road take? Which sequence of roads gets you there fastest?",
sections:[
["Perception, prediction and action","Artificial intelligence (AI) studies how to build systems that perceive their surroundings, reason about possibilities and act toward goals. Call the part that chooses an action an **agent**. Its inputs are observations. Its policy is the rule it uses to select an action.","For the navigation app, recent speeds are observations. Recommending a route is an action. The objective could be to minimize expected travel time subject to road closures and vehicle restrictions. Changing that objective to minimize tolls can change the best route with exactly the same observations."],
["Where learning fits","A developer can implement a route search directly. Estimating tomorrow’s traffic is harder to specify by hand. **Machine learning** (ML) uses examples to choose the settings of a prediction function. We call that function a model and its adjustable settings parameters.","**Deep learning** uses models built from many successive layers of learned transformations. A vision network might combine local edges into shapes, then use those shapes to recognize road signs. **Generative AI** describes a capability, generating data such as text or images. A deep network can generate a route description or simply predict a number."],
["Separate the parts you can test","In code, specify the input, output, objective and constraints before you choose an algorithm. Check a predictor against observed travel times. Test the route search against maps with known solutions. Finally measure the experience of people following the recommendation. A correct route search can still recommend a slow journey when its inputs are wrong."]],
examples:[
["Choosing a route","Route A has two roads estimated at 4 and 7 minutes. Route B has three at 3, 4 and 5. The planner picks A because 11 < 12. A stadium event increases the first estimate from 4 to 9. The planner now picks B without any change to the search code."],
["Routing support requests","A classifier assigns a ticket a 0.82 probability of being a billing issue. A policy forwards tickets over 0.80 to billing. Raising the threshold to 0.90 sends the same ticket to a general queue. This is a policy change. The model and its score stayed fixed."]],
code:`# Each tuple contains predicted minutes along one route.
routes = {"A": (4, 7), "B": (3, 4, 5)}

def fastest(options):
    return min(options, key=lambda k: sum(options[k]))

print(fastest(routes))  # A
routes["A"] = (9, 7)
print(fastest(routes))  # B`,
task:"A document assistant retrieves three passages, writes an answer and checks access rights before displaying it. Where would you put a hard rule, and what would you measure separately?",
solution:"Enforce access in deterministic code before retrieval and before display. Measure whether the allowed passages contain the answer, then whether the generated claims follow from them. A fluent answer alone gives no evidence that either step worked.",
quiz:["The travel estimates are accurate, but a truck is routed under a low bridge. What should you inspect first?",["The amount of traffic training data","The planner’s vehicle constraints","The wording of the directions"],1,"The planner has to exclude roads the vehicle cannot use. Improving travel times alone leaves that constraint missing."],
refs:[["Agents","https://inst.eecs.berkeley.edu/~cs188/textbook/search/agents.html","UC Berkeley · CS188"],["Artificial Intelligence: A Modern Approach","https://aima.cs.berkeley.edu/","Russell & Norvig · 4th edition"],["Introduction to deep learning","https://d2l.ai/chapter_introduction/index.html","Zhang et al. · Dive into Deep Learning"]]
},
{
title:"How machines learn from data",
intro:"Suppose you own a build service. You want to predict how long a job will take before it runs. You already have a useful teacher in your build logs.",
sections:[
["From logs to examples","One **example** is a single past build. Record a feature x, the number of test suites known when the job starts. The label y is the actual duration in minutes observed later. A dataset pairs many such inputs and outputs.","Choose a model family. For a first attempt, suppose every suite takes w minutes and ignore startup time. The family contains one possible line for each value of w. Training searches these lines for one that makes small mistakes."],
["Make a mistake measurable","=prediction = w × x","=loss = (prediction − y)²","Squaring makes both early and late estimates cost something. A two-minute miss costs four times as much as a one-minute miss. Averaging over builds gives a single score for any proposed w. A training algorithm uses this score to choose a value.","The choice of features, family and loss comes from you. The chosen weight comes from the data. A more flexible model could include an extra parameter b for setup time, giving wx + b."],
["Training and inference","During **training** you can see past labels and adjust w. During **inference** the fitted model receives a new x and returns a prediction. The true duration is unavailable until the job finishes. Save a few later builds for an honest check on new inputs."]],
examples:[
["Fit two candidates","For one and two suites, observed durations are 3 and 5 minutes. At w = 2 the predictions are 2 and 4, giving mean loss (1 + 1)/2 = 1. At w = 3 they are 3 and 6, giving (0 + 1)/2 = 0.5. Of these two, choose 3."],
["Find the missing feature","Two jobs each run four suites. One takes 6 minutes and the other takes 14. Any deterministic model that sees only suite count must return the same number. At 10 minutes it misses each by 4. Adding a cache-hit indicator might let the model distinguish them, provided the flag is known before prediction."]],
code:`rows = [(1, 3), (2, 5)]
def loss(w):
    errors = [(w*x - y)**2 for x, y in rows]
    return sum(errors) / len(errors)

weights = [i / 10 for i in range(41)]
best = min(weights, key=loss)
print(best, round(loss(best), 2))  # 2.6 0.1
print(best * 5)  # 13 minutes for five suites`,
task:"Use the original two rows and try the family 2x + b. What value of b fits both? Predict the duration of five suites and compare with the code.",
solution:"At x = 1, b = 3 − 2 = 1. At x = 2, 4 + 1 = 5 also fits. For five suites the prediction is 11 minutes. The through-origin model predicts 13. Measure fresh builds before deciding which extrapolation to trust.",
quiz:["Which value must be available at inference in the through-origin example?",["The number of suites","The actual duration","The error on the new job"],0,"The count is the feature. Duration and error become available after the job completes."],
refs:[["What is machine learning?","https://developers.google.com/machine-learning/intro-to-ml/what-is-ml","Google · Introduction to ML"],["Linear regression and loss","https://developers.google.com/machine-learning/crash-course/linear-regression/loss","Google · Machine Learning Crash Course"]]
},
{
title:"Types of machine learning",
intro:"Take a million search sessions. You can use the same logs to predict clicks, discover patterns, train a language model or choose a ranking policy. The difference starts with the feedback signal.",
sections:[
["Known targets","**Supervised learning** pairs inputs with targets. Predicting the next request’s latency is regression because the output is a quantity. Predicting whether it will time out is classification because the target is a category. A classifier may still return a continuous probability.","Labels often come from behavior. A click can reflect position, curiosity or a misleading title. Learning clicks well only helps if they measure something you care about."],
["Structure and self-supervision","**Unsupervised learning** searches for structure without designated target labels. A clustering method can group sessions by length and query similarity. The distance function determines what counts as similar.","In **self-supervised learning**, the data supplies its own target. Hide the last word of a query and predict it from earlier words. The training operation looks supervised even though nobody annotated a class. The learned representations can later support a task with few human labels."],
["Feedback from actions","In **reinforcement learning** an agent selects actions, receives rewards and may change the states it will encounter. The objective is expected accumulated reward. Trying a different recommendation can teach the system something, but also costs the opportunity to show its current favorite. Logged outcomes for displayed items leave the results of unchosen actions unknown."]],
examples:[
["One session, three targets","A session contains “red trail shoes”, ends with a purchase and takes 83 seconds. Predict purchase from the query for binary classification, predict seconds for regression, or train on “red trail” paired with “shoes” for self-supervision."],
["A delayed consequence","A feed can show a catchy clip worth 1 immediate reward and 0 later, or a useful tutorial worth 0 now and 3 later. At a discount factor of 0.9, the tutorial returns 0 + 0.9 × 3 = 2.7. Optimizing only the first click would prefer the clip."]],
code:`words = "red trail shoes".split()
# Create two training pairs from one query.
for end in range(1, len(words)):
    print(words[:end], words[end])

def value(now, later, discount=0.9):
    return now + discount * later

print(value(1, 0), value(0, 3))  # 1.0 2.7`,
task:"A log service has no incident labels. Suggest a clustering task, a self-supervised task and a way to evaluate whether either helps engineers.",
solution:"Cluster traces by service counts to group similar failures. Predict the next event from earlier events and flag surprising transitions. Have engineers review an independent sample of each method’s top alerts and compare confirmed incidents at the same review budget.",
quiz:["A system masks words and uses the original words as targets. Who supplies its supervision?",["A reward model","A human annotator for every mask","The input data itself"],2,"Masking turns an observed part of a record into a target. This is self-supervision."],
refs:[["Introduction","https://d2l.ai/chapter_introduction/index.html","Zhang et al. · Dive into Deep Learning"],["Machine Learning Specialization","https://www.deeplearning.ai/specializations/machine-learning","DeepLearning.AI & Stanford Online"],["BERT: Pre-training of Deep Bidirectional Transformers","https://arxiv.org/abs/1810.04805","Devlin et al. · 2018"]]
},
{
title:"Search, planning and constraints",
intro:"A release manager has to order deployments, avoid downtime and satisfy dependencies. If you know which moves are legal, you can often solve this problem by searching possible futures.",
sections:[
["Describe the world as a graph","A **state** contains everything needed to determine legal next steps and their costs. A node might record the set of migrated services. An action migrates one more service. Transitions connect nodes, and a goal test checks that every service is migrated.","A good state omits irrelevant history. If the current service versions determine every future cost, two paths reaching those versions can share work. If downtime depends on how long an earlier migration has been running, include elapsed time."],
["Choose what to explore next","Breadth-first search expands states by number of steps. With identical step costs this finds a cheapest path. Uniform-cost search prioritizes accumulated cost g and handles nonnegative costs of different sizes. A* adds an estimate h of cost remaining.","=priority(s) = g(s) + h(s)","An admissible h never overestimates the cheapest remaining cost. With nonnegative costs, h(goal) = 0 and reopening when a cheaper route is found, A* can return an optimal solution when the goal is removed from the queue. Setting h to zero recovers uniform-cost search."],
["When only the assignment matters","A **constraint satisfaction problem** describes variables, their possible values and rules on combinations. Backtracking tries a value, propagates its consequences and undoes the choice on a conflict. Selecting the variable with fewest remaining choices often reveals a dead end early."]],
examples:[
["A cheaper detour","From S to G a direct edge costs 9. S to A costs 3 and A to G costs 4. Breadth-first search takes one step for 9. Uniform-cost search expands A at 3 before accepting G and finds the two-step path for 7."],
["Schedule a migration","A and B share a database, so their windows must differ. B is available only at noon. A can run at noon or 2 pm. Assign B first and remove noon from A. This leaves exactly one schedule."]],
code:`from heapq import heappop, heappush
edges = {"S": [("A", 3), ("G", 9)], "A": [("G", 4)]}
queue, best = [(0, "S")], {"S": 0}
while queue:
    cost, state = heappop(queue)
    if cost != best[state]:
        continue
    if state == "G":
        print(cost)  # 7
        break
    for nxt, step in edges.get(state, []):
        candidate = cost + step
        if candidate < best.get(nxt, float("inf")):
            best[nxt] = candidate
            heappush(queue, (candidate, nxt))`,
task:"In the detour example, use h(A) = 8 and h(G) = 0. What happens if A* stops at the first goal it pops?",
solution:"A is queued at 3 + 8 = 11, while G is queued at 9. The direct path wins incorrectly. The true cost remaining from A was only 4, so the heuristic overestimated.",
quiz:["When is a shortest path by edge count guaranteed to minimize total cost?",["Every edge has the same positive cost","Every node has two neighbors","All costs are positive but arbitrary"],0,"Equal positive costs make total cost proportional to the number of steps."],
refs:[["Informed search","https://inst.eecs.berkeley.edu/~cs188/textbook/search/informed.html","UC Berkeley · CS188"],["Solving constraint satisfaction problems","https://inst.eecs.berkeley.edu/~cs188/textbook/csp/solving.html","UC Berkeley · CS188"]]
},
{
title:"From a product goal to an AI problem",
intro:"“Reduce the support backlog” is a good goal and a poor model specification. An engineer needs to know what decision changes, when it happens and how mistakes affect people.",
sections:[
["Write a prediction contract","Pick one unit, such as one incoming ticket. Freeze the clock at the moment of arrival. List data already available, such as subject and product. Define the output and the time horizon, perhaps the probability of escalation in 24 hours under the current workflow.","Now specify the downstream action. If a team can inspect 20 cases per shift, ranking cases can be more useful than declaring every case above 50% urgent. Keep the policy separate so that capacity changes do not require retraining."],
["Choose a useful baseline","A **baseline** is the simplest credible alternative measured on the same cases. Compare a model with first-in-first-out, a keyword rule and the current human workflow. Count both errors and operating cost. A costly service that ties a rule has little evidence in its favor.","Check that the label is observable. Historical escalation decisions may encode uneven access to support. Audit a sample independently to learn what kinds of real incidents the proxy leaves out."],
["Make the cost explicit","If acting costs C and prevents a loss L only when a problem is real, an idealized policy acts when p × L > C. That assumes a trustworthy probability and perfect prevention. If the intervention avoids only half the loss, replace L with half its value."]],
examples:[
["Spend a review budget","Review takes 4 minutes. Catching an incident saves 40 minutes. At p = 0.15 the expected saving is 6 minutes. Review has net value 2. At p = 0.05 the expected saving is 2, so skip review under these assumptions."],
["Spot a misleading win","A keyword rule catches 12 serious tickets in 20 reviews. A model catches 15 in 40 reviews. More catches came with twice the work. Compare the model’s top 20 on the same shift before attributing the gain to ranking."]],
code:`risks = {"A": .15, "B": .05, "C": .4}
def net(ticket):
    return risks[ticket] * 40 - 4

ranked = sorted(risks, key=net, reverse=True)
review = [t for t in ranked if net(t) > 0][:2]
print(review)  # ['C', 'A']`,
task:"A reviewer prevents 50% of a 40-minute loss. Review takes 4 minutes. Which tickets in the code should receive review?",
solution:"Expected benefit is 20p minutes. For strictly positive net benefit, p must exceed 4/20 = 0.20. Only C qualifies. Unused capacity is reasonable when every remaining action has negative expected value.",
quiz:["A model uses the final resolution note to predict escalation at arrival. What breaks?",["The choice of programming language","The feature is unavailable at decision time","The queue is too short"],1,"Resolution happens later. Including it gives a historical test information the deployed service cannot use."],
refs:[["Framing an ML problem","https://developers.google.com/machine-learning/problem-framing/ml-framing","Google · Problem Framing"],["Rules of Machine Learning","https://developers.google.com/machine-learning/guides/rules-of-ml","Martin Zinkevich · Google"]]
},
{
title:"Build your first predictive model",
intro:"Build a tiny predictor for a background queue using only Python. You will fit a model, compare it with a simple baseline and trace a failure back to a modeling assumption.",
sections:[
["Start with a reproducible dataset","At enqueue time, record the number of jobs ahead and the eventual wait in seconds. The first four observations are (1, 3), (2, 5), (3, 7) and (4, 9). Keep two later observations, (5, 11) and (6, 14), separate.","The baseline always predicts the average training wait, 6 seconds. A candidate line predicts a fixed setup delay b plus w seconds for each job ahead. These settings are interpretable enough to check against the mechanics of the queue."],
["Fit by enumeration","Try every integer slope and intercept between 0 and 4. For each pair, average the absolute errors on training rows. This is **mean absolute error** (MAE), measured in seconds. Keep the pair with the smallest MAE. Enumerating 25 candidates is cheap and exposes what a training library automates.","=MAE = sum of |actual − predicted| / number of jobs","Three properties make this tractable here. There are few parameters, each has few allowed values and scoring is cheap. With ten parameters at five values each the search already has 9,765,625 candidates."],
["Evaluate once, then investigate","Freeze the chosen pair and compare with the baseline on the later rows. Treat the result as a smoke test. Two later jobs cannot tell you how well the system will work across days, failures or large changes in load. Collect representative data before deployment."]],
examples:[
["A held-out prediction","The best pair is w = 2, b = 1. Predicted waits are 11 and 13. The errors are 0 and 1, giving MAE 0.5 seconds. The baseline errors are 5 and 8, for MAE 6.5 seconds."],
["An assumption breaks","A second worker comes online. With six jobs ahead and equal service times, three rounds of work might suffice. The expected wait falls to about 7 seconds, while the fitted line still says 13. Track worker count and test the revised model by capacity regime."]],
code:`from itertools import product
train = [(1, 3), (2, 5), (3, 7), (4, 9)]
test = [(5, 11), (6, 14)]

def mae(rows, params):
    w, b = params
    return sum(abs(y - (w*x+b)) for x, y in rows) / len(rows)

grid = product(range(5), repeat=2)
fit = min(grid, key=lambda p: mae(train, p))
avg = sum(y for x, y in train) / len(train)
print(fit, mae(test, fit), mae(test, (0, avg)))
# (2, 1) 0.5 6.5`,
task:"Add (7, 21) to the evaluation set. Without refitting, compute both errors again. What would you inspect?",
solution:"The line predicts 15, adding 6 seconds of error. Its MAE becomes 7/3 ≈ 2.33. The baseline adds 15 for 28/3 ≈ 9.33. Check job sizes and worker health for the long wait. Keep a fresh holdout if you use this case to redesign the model.",
quiz:["Why keep later rows outside the search over slopes and intercepts?",["To allow a larger search grid","To force training error to zero","To estimate behavior on unseen jobs"],2,"Once a row influences model selection, its error is an optimistic guide to future performance. Independent rows give a cleaner check."],
refs:[["Getting started with scikit-learn","https://scikit-learn.org/stable/getting_started.html","scikit-learn · User guide"],["Overfitting","https://developers.google.com/machine-learning/crash-course/overfitting/overfitting","Google · Machine Learning Crash Course"]]
}
];
