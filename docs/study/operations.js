Object.assign(toolStudy,{
"gpu":["Estimate the longest context that fits",
"Think of device memory as fixed weights, working space and a per-token cache. Subtract the fixed costs first. Each simultaneous sequence needs its own tokens. Convert the remaining GiB to KiB before dividing. These are hypothetical measured costs for a specific model.",
"Double concurrent sequences. Then reserve another two GiB for working space. How many tokens per sequence remain?",
"Starting from eight spare GiB gives 16,384 tokens at four sequences and 128 KiB per token. Eight sequences halve that to 8,192. Six spare GiB at eight sequences allow 6,144. Leave headroom for peaks and fragmentation.",
`device, weights, reserve = 24, 13, 3
batch, kib_per_token = 4, 128
free = (device-weights-reserve)*1024**2
print("Tokens each", max(0,free)//(batch*kib_per_token))`],
"cuda":["Map blocks and threads onto a short array",
"A grid divides independent work into blocks. The global index for a one-dimensional launch is block number times block width plus local thread number. Round the block count up so the final few elements are covered. The last block may contain more threads than remaining elements.",
"Use a length of nine with block width four. Then delete the bounds condition. Which index first fails?",
"Three blocks launch twelve logical threads. Index nine is the first invalid access. The condition protects those three extra threads. This CPU loop illustrates indexing only. Actual GPU execution order is not guaranteed, so independent writes matter.",
`n, width = 9, 4
out = [0]*n
for block in range((n+width-1)//width):
    for local in range(width):
        i = block*width+local
        if i<n:
            out[i] = i*i
print(out)`],
"inference":["Break response latency into stages",
"A user waits in a queue, then for the prompt to be processed and the first token produced. Each subsequent token adds a decoding interval. The first token is already included in the first-token measurement, which is why the count of intervals is one less than the number of output tokens.",
"Compare halving queue time with halving the token interval. Try output lengths of 5 and 100.",
"Saving 100 ms of waiting benefits both outputs. Saving 10 ms per interval removes 40 ms for five tokens and 990 ms for a hundred. Optimize against your actual request distribution and measure first-token and complete-response latency separately.",
`queue, first, interval = 200, 80, 20
for n in [5,100]:
    start = queue+first
    print(n,"first",start,"complete",start+(n-1)*interval,"ms")`],
"cost":["Charge failed attempts to the successful outcome",
"Suppose the feature is a correctly routed ticket. Every billed call contributes input and output tokens, including failed attempts. The denominator is the number of resolved tickets. Separate the call count from the outcome count. Rates in this worksheet are invented for arithmetic.",
"Add an unsuccessful extra attempt. Compare mean cost per call with cost per resolved ticket. What if nothing succeeds?",
"The numerator grows while successful outcomes stay fixed. A cheap failed attempt can lower cost per call while raising outcome cost. With no successes report the total spend and an undefined cost per resolution.",
`calls = [(1000,100,True),(500,50,False),(700,50,True)]
cost = sum((i*2+o*8)/1_000_000 for i,o,ok in calls)
resolved = sum(ok for i,o,ok in calls)
print("Total",cost,"per call",cost/len(calls))
print("Per success",cost/resolved if resolved else None)`],
"fastapi":["Exercise an endpoint before starting a server",
"Separate request validation from inference and availability. A request with a negative observation cannot produce a valid estimate. When the model is unavailable, callers should receive a temporary service failure instead of a fabricated prediction. The function returns illustrative HTTP status codes.",
"Test zero, a text value and an unavailable model. Which responses should increase the successful prediction counter?",
"Only a valid request with a ready model returns 200. A client can repair the invalid request before retrying. Service readiness requires a separate recovery path. Keep the request type policy explicit because some frameworks coerce values by default.",
`def predict(x,ready=True):
    if type(x) is not int or x<0:
        return 422,None
    if not ready:
        return 503,None
    return 200,2*x+1
for args in [(0,True),("7",True),(-1,True),(7,False)]:
    print(args,predict(*args))`],
"docker":["Predict which build steps need repeating",
"Image build steps depend on previous layers. If you install dependencies before copying frequently changing application code, an edit can reuse the previous installation. Model the first invalidated step and all later steps in one linear build.",
"Change only app.py. Then place app.py before dependencies and compare the repeated work.",
"Copying the source last preserves the package-install layer on a code edit. If requirements change, both install and later copies rerun. Actual cache keys also include instructions and other build inputs. Keep secrets outside build context.",
`steps = ["base","requirements","install","app.py","smoke test"]
changed = "app.py"
i = steps.index(changed)
print("Reused",steps[:i])
print("Repeated",steps[i:])`],
"bentoml":["Verify a packaged service with a golden request",
"A model service combines preprocessing, a specific model revision and a response contract. Create a known input and expected output before packaging. Comparing revisions on that input catches accidental changes without needing a running container.",
"Change v2’s multiplier from two to three. Compare version fields and prediction fields separately. Should every revision change the output?",
"A version can change for packaging reasons while outputs stay identical. A changed prediction on the golden case needs deliberate review. Include several boundary cases and a tolerance for floating-point results.",
`def call(version,raw):
    weight = {"v1":2,"v2":2}[version]
    return {"version":version,"prediction":weight*raw+1}
for version in ["v1","v2"]:
    response = call(version,3)
    print(response, "matches",response["prediction"]==7)`],
"kubernetes":["Keep a cold replica out of rotation",
"A process can be alive before it has loaded weights. Readiness gates traffic. Liveness answers whether restarting could help a stuck process. During an update there must be enough ready capacity to serve the incoming rate while a replacement warms up.",
"Mark old-2 unavailable before new-1 is ready. At 70 requests per second, when is it safe to remove an old pod?",
"Two ready replicas handle 80 per second at this assumed capacity. Removing one early leaves only 40. Wait until the new replica can serve a representative inference and confirm sufficient headroom. Capacity alone does not establish model quality.",
`ready = {"old-1":True,"old-2":True,"new-1":False}
for warmed in [False,True]:
    ready["new-1"] = warmed
    available = sum(ready.values())*40
    print("capacity",available,"safe to remove one",available-40>=70)`]
})
