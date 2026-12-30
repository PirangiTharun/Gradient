Object.assign(toolStudy,{
"forecast":["Recreate one rolling forecast",
"At each cutoff, hide every value at or beyond the forecast date. A last-value predictor uses yesterday. A seasonal predictor uses the corresponding day of a previous cycle. Here a cycle lasts three observations so you can trace every window in a short series.",
"Calculate both total absolute errors. Change the final observation to 80. Which forecasts are allowed to change?",
"The initial seasonal errors are 1,1,1 against 7,2,6 for yesterday. Changing only the final observation changes the last error but cannot change any already issued prediction. Refitting or normalizing on the full series would violate this check.",
`y = [3,5,11,4,6,12]
for t in range(3,len(y)):
    past = y[:t]
    print(t,"last",past[-1],"season",past[-3],"actual",y[t])`],
"anomaly":["Keep an outlier from moving its own threshold",
"A median splits sorted observations in half. The median absolute deviation measures typical distance from that center. Compute both on a baseline period and compare new values with that frozen reference. The threshold here is an illustrative engineering rule.",
"Change the largest baseline value to 1000. Then replace all baseline values with 10. Why is a zero spread problematic?",
"One extreme observation barely moves the middle. A perfectly flat baseline gives zero deviation and division would fail. Use a meaningful minimum scale based on measurement precision and evaluate the alert rate on normal periods.",
`from statistics import median
base = [9,10,10,11,12]
center = median(base)
spread = median(abs(x-center) for x in base)
for x in [11,16,100]:
    print(x,abs(x-center)/spread if spread else "choose a scale floor")`],
"calibration":["Build a prediction interval from held-out errors",
"Absolute residuals measure how far previous predictions missed. Sort a separate calibration set. For desired coverage 80% with nine exchangeable calibration cases, the finite-sample rank is ceil((9+1)×0.8)=8. Use that residual as a symmetric radius around the next point prediction.",
"Increase coverage to 90% and then 95%. Can nine errors justify a finite interval at every requested level?",
"At 80% the radius is four. At 90% it becomes nine. The 95% rank is ten and there is no tenth residual, so this rule cannot promise a finite bound. The coverage statement concerns future cases in aggregate under exchangeability, not every subgroup.",
`from math import ceil
errors = sorted([2,1,3,1,4,9,2,1,3])
rank = ceil((len(errors)+1)*.8)
if rank<=len(errors):
    radius = errors[rank-1]
    print(20-radius,20+radius)
else:
    print("No finite radius at this level")`],
"interpretability":["Measure dependence by disturbing a feature",
"Keep the fitted rule fixed and rearrange one input column across evaluation rows. If the score drops, the model depended on information in that feature for this dataset. A second correlated feature might substitute for it, and unusual feature combinations can exaggerate the effect.",
"Reverse the second column instead of the first. Why can an unused but predictive feature receive zero importance?",
"The rule reads only the first column. Reversing the identical copy has no effect despite perfect correlation with the label. This experiment measures reliance of this model. It cannot show what a real intervention would cause.",
`a, b, y = [0,0,1,1],[0,0,1,1],[0,0,1,1]
def score(x,z):
    return sum(i==t for i,t in zip(x,y))/len(y)
print(score(a,b),score(a[::-1],b),score(a,b[::-1]))`],
"moe":["Count assignments at a hot expert",
"A router selects a small subset of experts for each token. The experts have a finite batch capacity. Even with enough aggregate slots, sending most tokens to one expert can overflow it while another sits idle. This exercise counts unserved assignments before any rerouting.",
"Keep the capacity fixed and balance the route list. Compare overflow with the original. Would another idle expert automatically fix the problem?",
"The initial counts are four and two. One assignment exceeds the first expert’s three slots. A three-three split uses all slots. An additional expert helps only if routing or overflow policy sends work there.",
`from collections import Counter
routes = [0,0,0,0,1,1]
load = Counter(routes)
capacity = 3
print(load,"overflow",sum(max(0,n-capacity) for n in load.values()))`],
"distillation":["Learn from the teacher’s second choice",
"A hard label tells a student which class won. A teacher distribution can also express that two classes are similar. Cross-entropy charges each student log probability in proportion to the probability assigned by the teacher. Two students agreeing on the winner can still have different losses.",
"Move the teacher’s second-class mass to the third class. Which student is preferred? Then make the label completely hard.",
"The preferred student switches because the likely alternative changed. With all mass on the first class they tie. In a real distillation setup you can combine teacher supervision with verified labels so teacher mistakes do not become the sole target.",
`from math import log
teacher = [.7,.25,.05]
for student in [[.7,.25,.05],[.7,.05,.25]]:
    print(-sum(p*log(q) for p,q in zip(teacher,student)))`],
"multimodal":["Align a speech transcript with a reference",
"Word error rate counts the minimum substitutions, deletions and insertions needed to turn a reference into a transcript. The table cell for two prefixes reuses the best answer after removing one word from either side or matching the last two. Initialization represents editing an empty string.",
"Compare turn lights on with turn the lights on. Then repeat extra words several times. Can word error rate exceed 100 percent?",
"One inserted word costs 1/3. Inserting four words costs 4/3 because the denominator is the three reference words. Normalize punctuation and casing consistently. Also check intent since losing the word no can matter much more than losing the.",
`ref = "turn lights on".split()
hyp = "turn the lights on".split()
row = list(range(len(hyp)+1))
for i,a in enumerate(ref,1):
    new = [i]
    for j,b in enumerate(hyp,1):
        new.append(min(row[j]+1,new[-1]+1,row[j-1]+(a!=b)))
    row = new
print("Edits",row[-1],"WER",row[-1]/len(ref))`],
"reasoning":["Compare majority agreement with verification",
"Several generated answers can share one systematic error. Majority voting assumes repeated agreement is informative. A verifier instead tests an independent condition, here that a proposed positive integer solves a specific equation. Both methods consume a bounded list of candidates.",
"Replace the correct answer with another 7. Then add −6. What should the verifier do when there is no valid answer?",
"Most votes favor 7 even when 6 is available. With no valid candidate the verifier should abstain. The positivity requirement removes −6. A verifier is only as good as the complete condition you can actually check.",
`from collections import Counter
answers = [7,7,6,5,7]
valid = [a for a in answers if a>0 and a*a==36]
print("vote",Counter(answers).most_common(1))
print("checked",valid[0] if valid else "unknown")`],
"notebooks":["Catch a notebook that depends on execution order",
"An interactive kernel remembers old variables. Editing a cell does not automatically update a previously computed derivative of that value. Model the cells as operations on a dictionary, then compare a clean execution with a session that reruns only part of the notebook.",
"Change the price without recomputing total. Why can the visible inputs and displayed output disagree?",
"The previous output still describes the old price. Recalculate dependent cells or restart and run in order. A locked environment helps reproduce package versions, but cannot repair this hidden state dependency.",
`state = {"price":4,"count":3}
def compute():
    state["total"] = state["price"]*state["count"]
compute()
state["price"] = 5
print("stale",state)
compute()
print("fresh",state)`],
"numpy":["Predict the shape before broadcasting",
"A matrix with two rows and three features can subtract one length-three vector from every row. Align dimensions from the right. Equal lengths or a length of one can expand. A length-two vector alone represents neither three feature offsets nor an explicit two-by-one column.",
"Change offsets to two entries. Then compute a per-row adjustment using a single scalar per row. Why does ordinary Python zip need an extra check?",
"Python zip would quietly drop the third feature. The assertion guards that mistake. To subtract a value per row, enumerate rows and subtract offsets[i] from each element of row i. In NumPy a (2,1) column expresses that intent.",
`x = [[2,5,8],[4,7,10]]
offsets = [1,2,3]
assert all(len(row)==len(offsets) for row in x)
print([[a-b for a,b in zip(row,offsets)] for row in x])`],
"pandas":["See how a join multiplies training rows",
"A row in the left table matches every right row with the same key. If the customer table contains two records for A, that invoice appears twice. If C has no match, an inner join loses its invoice entirely. Count matches per original row before aggregating.",
"Compare the totals before and after the join. Repair the customer table so every invoice appears exactly once.",
"The original sum is 35. The inner result is 40 because ten was duplicated and five vanished. A matching row count can conceal both errors. Check uniqueness on the right and coverage on the left as separate invariants.",
`orders = [("A",10),("B",20),("C",5)]
customers = ["A","A","B"]
joined = [(key,value) for key,value in orders for c in customers if c==key]
print(sum(v for k,v in orders),sum(v for k,v in joined))
for key,value in orders:
    print(key,"matches",customers.count(key))`],
"sklearn":["Find the hidden leak inside preprocessing",
"A transformer learns from data even when no target label is supplied. Computing a mean before splitting allows the held-out rows to influence how training inputs are represented. A pipeline fits the transform inside each training fold and only applies that fitted transform to the held-out fold.",
"Change the held-out value to 1000. Compare the transformed training values. Which preprocessing path can honestly be used during cross-validation?",
"The training mean remains two regardless of the held-out value. Global centering shifts both training points. A fitted pipeline isolates each fold. Refitting on all development data is appropriate only after choosing the procedure and reserving a final independent test.",
`from statistics import mean
train, test = [1,3],[100]
for center in [mean(train),mean(train+test)]:
    print("training inputs",[x-center for x in train])`]
})
