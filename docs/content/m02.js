{
const d2=(title,path)=>[title,"https://d2l.ai/chapter_"+path+".html","Zhang et al. · Dive into Deep Learning"]
const dl=(title,path)=>[title,"https://www.deeplearningbook.org/contents/"+path+".html","Goodfellow, Bengio & Courville · 2016"]
const mml=["Mathematics for Machine Learning","https://mml-book.github.io/","Deisenroth, Faisal & Ong · 2020"]
window.course[2]=[
{
title:"Vectors, similarity and distance",
intro:"Represent a song by two numbers measuring acoustic and electronic content. A playlist now becomes a collection of points. We need a precise way to ask which songs are alike.",
sections:[
["A vector has an order","A **scalar** is a single number. A **vector** is an ordered list of coordinates. In x = [3, 4], 3 is the acoustic score and 4 the electronic score. Swapping the coordinate definitions for just one row silently breaks every comparison.","Add two vectors coordinate by coordinate. Multiplying every coordinate by a scalar stretches or shrinks the vector. The Euclidean length ‖x‖ is the square root of the sum of the squared coordinates, so ‖[3, 4]‖ = 5."],
["Measure agreement","=x · y = x₁y₁ + x₂y₂ + … + xₙyₙ","The **dot product** sums coordinate-wise agreements. Its geometric form is ‖x‖ ‖y‖ cos θ, where θ is the angle between them. To compare direction alone, divide the dot product by the two lengths. The result, cosine similarity, ranges from −1 to 1. Handle zero vectors separately because they have no direction."],
["Choose what counts as close","Euclidean distance ‖x − y‖ measures absolute displacement. For unit-length vectors, expanding the square gives ‖x − y‖² = 2 − 2(x · y). Ranking normalized neighbors by smallest distance therefore gives the same order as largest dot product. This identity is useful when moving a search index between libraries."]],
examples:[
["The loudness trap","A query [1, 0] yields inner products 5 for [5, 5] and 2 for [2, 0]. Cosines are 0.707 and 1. The ranking flips because vector magnitude no longer rewards the larger candidate."],
["Weight a request","A service costs 2 units per image and 0.5 per text block. An input [3, 4] costs [3, 4] · [2, 0.5] = 8 units. Here the size matters. Normalizing the request would erase volume."]],
code:`from math import hypot, dist
def cosine(a, b):
    if len(a) != len(b) or not hypot(*a) * hypot(*b):
        raise ValueError("Need nonzero vectors of equal size")
    return sum(x*y for x, y in zip(a,b)) / (hypot(*a)*hypot(*b))

for v in [(5,5), (2,0)]:
    print(round(cosine((1,0),v),3), dist((1,0),v))`,
task:"Compare [1, 2] with [2, 4] and [2, −1]. Calculate the cosine of each pair and explain the geometry.",
solution:"The first dot product is 10. The lengths are √5 and 2√5, giving cosine 1. The second dot product is 2 − 2 = 0, so the second vector is perpendicular to the query.",
quiz:["What happens to cosine similarity if one nonzero vector is multiplied by 10?",["It increases tenfold","It stays the same","It falls to zero"],1,"Both the numerator and the length in the denominator grow by ten."],
refs:[d2("Linear algebra","preliminaries/linear-algebra"),mml]
},
{
title:"Matrices, tensors and transformations",
intro:"A model must score 32 requests, each with 128 features, for 10 categories. Predict the shape of the result before allocating a single array.",
sections:[
["Name each axis","A matrix is a rectangular table indexed by two coordinates. Store examples as rows of X, giving shape [32, 128]. Each category has a weight vector of length 128. Stack those vectors as columns of W, giving [128, 10].","In machine learning code a **tensor** is a multidimensional array. A batch of 32 RGB images might use [32, 3, 224, 224] for batch, channel, height and width. Another library may put channels last. A reshape reinterprets the data order. A transpose actually exchanges axis roles."],
["Follow a single output","=Y[i, j] = Σₖ X[i, k] W[k, j] + b[j]","Each entry is a row-column dot product plus a bias. The matching feature axis disappears through summation. Y has shape [32, 10]. A length-10 bias is broadcast across all rows. An unintended broadcast can produce a legal shape with entirely wrong semantics."],
["Ask what information survives","A linear map sends the origin to the origin. Adding bias gives an affine map. The **rank** counts independent output directions. Factoring W into [128, 4] and [4, 10] uses 552 weights instead of 1,280 but limits rank to at most four. Anything lost through the bottleneck is unavailable to later layers unless another path carries it."]],
examples:[
["One batch by hand","Use X = [[1, 2], [3, 4]] and W = [[2, 1], [0, −1]]. Row one gives [2, −1]. Row two gives [6, −1]. Adding bias [0, 1] gives [[2, 0], [6, 0]]."],
["Diagnose a silent bug","Subtract predictions of shape [32, 1] from targets [32] using standard trailing-axis broadcasting. The result has shape [32, 32], comparing every prediction to every label. Make both shapes [32] before subtraction to recover the 32 paired errors."]],
code:`# Pure Python, one dot product per output
X = [[1, 2], [3, 4]]
W = [[2, 1], [0, -1]]
b = [0, 1]
def score(row):
    return [sum(x*w for x,w in zip(row, col)) + bias
            for col,bias in zip(zip(*W), b)]
print([score(row) for row in X])  # [[2, 0], [6, 0]]`,
task:"A token batch has shape [8, 64, 256]. A shared projection maps each token to 48 values. Count the output values and trainable parameters with bias.",
solution:"The last axis becomes 48. The output has 8 × 64 × 48 = 24,576 values. All tokens share the same 256 × 48 weights and 48 biases, a total of 12,336 parameters.",
quiz:["What is the maximum rank of a product with shapes [80, 3] and [3, 60]?",["60","80","3"],2,"Every output is built through a three-dimensional intermediate representation."],
refs:[dl("Linear algebra","linear_algebra"),d2("Linear algebra","preliminaries/linear-algebra"),mml]
},
{
title:"Probability and Bayes’ rule",
intro:"An alert catches 90% of failing jobs. Only 1% of jobs fail. When the alert fires, should you expect a failure? One more number is essential.",
sections:[
["Condition on the right event","For events A and B, P(A | B) asks what fraction of cases with B also have A. If P(B) is positive, divide the joint probability P(A and B) by P(B). Reversing the condition changes the denominator.","Write the joint probability in two ways, P(A | B)P(B) and P(B | A)P(A). Equating them gives **Bayes’ rule**.","=P(A | B) = P(B | A) P(A) / P(B)"],
["Count the alternatives","Let A be failure and B an alert. The prior P(A) describes failure before seeing the alert. P(B | A) is the likelihood of the observation under failure. The posterior P(A | B) is the updated belief. The denominator includes alerts on successes as well.","=P(B) = P(B | A)P(A) + P(B | no A)P(no A)","This expansion works because failure and success are mutually exclusive and exhaustive. For more causes, sum over all possible causes that form such a partition."],
["Avoid counting evidence twice","Independence means P(A and B) = P(A)P(B). To multiply the likelihoods of two alerts given a failure, the alerts must be conditionally independent given failure. Two dashboards reading one log event rarely satisfy that assumption."]],
examples:[
["The base rate matters","In 10,000 jobs, 100 fail. You get 90 true alerts. A 2% false alarm rate on 9,900 successes supplies another 198. Of 288 alerts only 90/288 = 31.25% mean failure."],
["A different queue","In a queue with 20% failures and the same detection rates, 1,000 jobs produce 180 true alerts and 16 false alerts. The posterior is 180/196 ≈ 91.84%. A detector can behave identically within classes and feel different in use."]],
code:`def posterior(prior, sensitivity, false_alarm):
    true = prior * sensitivity
    false = (1 - prior) * false_alarm
    return true / (true + false)

for prior in [.01, .20]:
    print(f"{posterior(prior, .9, .02):.2%}")`,
task:"For 10,000 jobs with 1% failure, reduce the false alarm rate from 2% to 1%. Keep the same sensitivity. What fraction of alerts now indicate failure?",
solution:"There are 90 true alerts and 99 false ones. The posterior is 90/189 ≈ 47.62%. Halving the false alarms improves the alert quality but still leaves a slight majority of alerts false.",
quiz:["Which probability measures the fraction of actual failures that trigger alerts?",["P(alert | failure)","P(failure | alert)","P(alert)"],0,"The denominator contains all failures. This probability is also called sensitivity or recall."],
refs:[d2("Probability and statistics","preliminaries/probability"),dl("Probability and information theory","prob")]
},
{
title:"Expectation, variance and uncertainty",
intro:"Two inference servers average 100 milliseconds per request. One always takes 100 ms. The other alternates between 10 and 190 ms. Users will notice a difference that the mean hides.",
sections:[
["Summarize a distribution","A random variable gives a number to each possible outcome. Its **expectation** is the weighted average of those numbers. With finitely many possibilities, multiply each value by its probability and add. Expectations add even when variables are dependent.","=μ = E[X] = Σₓ x P(X = x)","The expectation may never occur as an actual observation. Estimate it from a representative sample by taking the arithmetic mean. Selection bias survives even in an enormous sample."],
["Measure the spread","=Var(X) = E[(X − μ)²] = E[X²] − μ²","Expanding the square gives the second identity. Standard deviation is the square root of variance and has the original units. For a sample of n independent observations from one distribution, divide the sum of squared deviations from the sample mean by n − 1 for an unbiased estimate of population variance.","Covariance measures whether two variables tend to move together. Var(X + Y) includes twice their covariance. Two queues sharing a saturated database can stall together, making their combined delay more variable than an independence assumption predicts."],
["Separate spread from estimation error","For independent observations of equal variance σ², the variance of their average is σ²/n. Its square root σ/√n is the **standard error**. If many rows are retries of one request, the independent unit may be the request. Counting retries separately understates uncertainty."]],
examples:[
["Tail behavior","The constant server has variance 0. The other has squared deviations of 8,100 at both outcomes, so its standard deviation is 90 ms. Half its requests breach a 150 ms target."],
["Plan a measurement","If individual requests have standard deviation 40 ms, the mean of 100 independent requests has standard error 4 ms. With 400 requests it drops to 2 ms. Halving error requires four times as many independent samples."]],
code:`from statistics import mean, pstdev, stdev
from math import sqrt
data = [10, 190, 10, 190]
print(mean(data), pstdev(data))  # 100 90.0
# Treating the observations as an independent sample
print(round(stdev(data) / sqrt(len(data)), 2))  # 51.96`,
task:"A cache hit takes 10 ms with probability 0.8. A miss takes 110 ms. Compute the mean and population standard deviation.",
solution:"The mean is 8 + 22 = 30 ms. The variance is 0.8 × 400 + 0.2 × 6,400 = 1,600 ms². The standard deviation is 40 ms.",
quiz:["You copy each measurement four times. How much new information do you get?",["Four times as much","Twice as much","None"],2,"The duplicates are perfectly dependent. They do not supply new independent observations."],
refs:[d2("Probability and statistics","preliminaries/probability"),mml]
},
{
title:"Derivatives and gradient descent",
intro:"A loss tells you how wrong the model is. A derivative answers a more actionable question. If you nudge one parameter, how fast does that loss change?",
sections:[
["From a finite change to a slope","Measure the change in f caused by a small step h, then divide by h. The limit as h approaches zero is the derivative, when it exists. For f(w) = w², the difference quotient is ((w + h)² − w²)/h = 2w + h, approaching 2w.","For many parameters, hold all others fixed and compute one partial derivative at a time. Collect these slopes into the **gradient** ∇L. The dot product ∇L · Δ estimates the change in loss for a small parameter step Δ."],
["Differentiate a program","Suppose y = wx, e = y − t and L = e². The chain rule multiplies each local slope along a path. The derivative with respect to w is 2e × 1 × x. When several paths depend on the same parameter their contributions add. This local accounting scales to a large computation graph."],
["Choose a step size","=w(next) = w − η ∇L(w)","The learning rate η scales the step. Substituting the update into the local estimate gives −η‖∇L‖². This predicts descent for a positive small step away from a stationary point. Large steps invalidate the approximation. At a zero gradient, inspect nearby values because flat points can be maxima or saddles."]],
examples:[
["One update","With x = 2, target t = 7 and w = 2, the error is −3. The gradient is 2 × (−3) × 2 = −12. At η = 0.1 the new weight is 3.2. The loss drops from 9 to 0.36."],
["Prove when a step fails","For L = (w − 3)² the new displacement from 3 is (1 − 2η)(w − 3). Convergence from any starting point requires |1 − 2η| < 1, or 0 < η < 1. At η = 1 you bounce forever unless already at the minimum."]],
code:`def loss(w):
    return (2*w - 7)**2

w, h = 2.0, 1e-5
numeric = (loss(w+h) - loss(w-h)) / (2*h)
analytic = 4 * (2*w - 7)
assert abs(numeric - analytic) < 1e-6
w -= .1 * analytic
print(w, round(loss(w), 2))  # 3.2 0.36`,
task:"Repeat the first example at η = 0.3. Derive the upper limit on η for this particular model.",
solution:"w becomes 5.6 and the error is 4.2, giving loss 17.64. Since L = 4(w − 3.5)², each displacement scales by 1 − 8η. Its magnitude shrinks only for 0 < η < 0.25.",
quiz:["At a negative derivative, which small change reduces the function locally?",["Decrease the parameter","Increase the parameter","Keep the parameter fixed"],1,"A positive step times a negative derivative gives a negative first-order change."],
refs:[d2("Calculus","preliminaries/calculus"),d2("Landscapes and gradient descent","optimization/gd"),dl("Numerical computation","numerical")]
},
{
title:"Entropy, cross-entropy and KL divergence",
intro:"Two classifiers choose the correct label. One assigns it probability 0.51 and the other 0.99. A score that only checks the winning label treats these predictions as equal.",
sections:[
["Price a surprising outcome","Define surprise as −log p for an event assigned probability p. If independent events have probabilities p and q, the surprise of both is −log(pq), the sum of the two surprises. Base 2 measures bits, while the natural logarithm measures nats.","**Entropy** H(P) is expected surprise under the true distribution P using probabilities from P itself. A fair coin gives one bit. A known result gives zero. For a fixed number of outcomes, entropy is highest for a uniform distribution."],
["Score a prediction","=H(P, Q) = −Σᵢ P(i) log Q(i)","Cross-entropy uses the model Q to price outcomes drawn from P. For one observed class y, the empirical target puts all its mass there. Only −log Q(y) remains. Summing this loss over independent labeled examples is equivalent to minimizing the negative log of the likelihood of their labels."],
["Measure the excess","=Dₖₗ(P ‖ Q) = H(P, Q) − H(P)","KL divergence is the extra average surprise from using Q. It is nonnegative and generally asymmetric. If Q assigns zero probability to an event that P can produce, the divergence is infinite. For numerical stability, compute log probabilities from raw scores with log-softmax before values round to zero."]],
examples:[
["A confident mistake","With a true label of cat, probabilities 0.9 and 0.1 cost about 0.105 and 2.303 nats respectively. Reducing 0.1 to 0.01 adds another 2.303 nats, even if the classification decision remains wrong."],
["A biased coin","A coin produces heads 75% of the time. Its entropy is about 0.811 bits. A model predicting 50% spends 1 bit per outcome. The excess is 0.189 bits per toss on average."]],
code:`from math import log2
def cross_entropy(p, q):
    return -sum(x*log2(y) for x,y in zip(p,q) if x)

p, q = [.75,.25], [.5,.5]
h = cross_entropy(p,p)
print(round(h,3), cross_entropy(p,q))
print(round(cross_entropy(p,q)-h,3))  # 0.189`,
task:"A model assigns the true token probability 1/4 at the first step and 1/8 at the second. What are the total surprise, mean loss and perplexity using bits?",
solution:"The two surprises are 2 and 3 bits. That is 5 total and 2.5 bits per token. Perplexity is 2 raised to the mean loss, about 5.66. Compare perplexities only with compatible tokenization and evaluation text.",
quiz:["Why does minimizing cross-entropy also minimize KL divergence for a fixed target distribution?",["The target entropy is constant","KL is symmetric","Every prediction has zero entropy"],0,"The objectives differ by H(P), which has no trainable model parameters."],
refs:[d2("Entropy, cross-entropy and KL divergence","appendix-mathematics-for-deep-learning/information-theory"),dl("Probability and information theory","prob")]
}
]
}
