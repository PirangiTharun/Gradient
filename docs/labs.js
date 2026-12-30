// Each experiment is a pure function of its controls. Synthetic examples use fixed seeds.
const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const total=v=>v.reduce((a,b)=>a+b,0)
const avg=v=>total(v)/v.length
const fmt=(v,n=2)=>Number(v.toFixed(n)).toString()
const pct=x=>fmt(x*100,1)+'%'
const rng=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const softmax=s=>{const v=s.map(x=>Math.exp(x-Math.max(...s)));return v.map(x=>x/total(v))}
const C='var(--blue)',O='#df781f',G='var(--green)',M='var(--muted)'
const path=(points,color=C,width=3,dash='')=>`<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-linejoin="round" stroke-linecap="round"/>`
const dot=(x,y,c=C,r=6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="var(--surface)" stroke-width="1.8"/>`
const txt=(x,y,value,c=M,anchor='middle',size=15)=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${c}" font-weight="520">${value}</text>`
const rect=(x,y,w,h,c,opacity=1,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${opacity}" rx="${r}"/>`
function grid(xMax,yMax,xLabel,yLabel){
 const x=t=>56+445*t/xMax,y=v=>252-206*v/yMax
 return [x,y,sequence(5,i=>path([[56,y(yMax*i/4)],[501,y(yMax*i/4)]],'var(--line)',1)+
 txt(43,y(yMax*i/4)+5,fmt(yMax*i/4,1),M,'end')+txt(x(xMax*i/4),275,fmt(xMax*i/4,1))).join('')+txt(278,305,xLabel)+txt(56,25,yLabel,M,'start')]
}
function bars(data,max=1,pretty=pct){
 const offset=Math.min(59,261/data.length)
 return data.map(([k,v,color],i)=>{
   let y=155+offset*(i-(data.length-1)/2)
   return txt(135,y+5,k,M,'end')+rect(153,y-12,283,24,'var(--line)')+rect(153,y-12,283*v/max,24,color||C)+txt(451,y+5,pretty(v),'var(--text)','start')
 }).join('')
}
function boundary(predict,points){
 const x=a=>270+180*a,y=b=>158-134*b
 let plot=''
 for(let i=0;i<60;i++)for(let j=0;j<40;j++){
   let pred=predict((i-29.5)/24,(19.5-j)/20)
   plot+=rect(45+i*7.5,24+j*8.375*.8,7.65,6.88,pred>=.5?C:O,.075+.31*Math.abs(pred-.5),0)
 }
 plot+=path([[45,158],[495,158]],M,1,'3 4')+path([[270,24],[270,292]],M,1,'3 4')
 return plot+points.map(([a,b,k])=>dot(x(a),y(b),k?C:O,6.5)).join('')
}
function toyData(){
 const rand=rng(443)
 return sequence(40,i=>{const x=(.21+.75*rand())*(i%2?1:-1),y=(.18+.77*rand())*(i%4>=2?1:-1);return [x,y,+(x*y>0)]})
}
function trainMLP(depth,width,steps){
 const rand=rng(843),rows=toyData()
 const dims=[2,...Array(depth).fill(width),1]
 const weights=dims.slice(1).map((n,i)=>sequence(n,()=>sequence(dims[i]+1,()=>rand()*2-1)))
 function forward(x,y){
   const h=[[x,y]]
   weights.forEach((w,i)=>{
     const input=[...h[i],1]
     h.push(w.map(row=>{
       const z=total(row.map((v,k)=>v*input[k]))
       return i===depth?1/(1+Math.exp(-z)):Math.tanh(z)
     }))
   })
   return h
 }
 for(let epoch=0;epoch<steps;epoch++){
   const sums=weights.map(w=>w.map(row=>row.map(()=>0)))
   for(const [x,y,t] of rows){
     const h=forward(x,y)
     let error=[h.at(-1)[0]-t]
     for(let i=depth;i>=0;i--){
       const input=[...h[i],1]
       weights[i].forEach((row,j)=>row.forEach((v,k)=>sums[i][j][k]+=error[j]*input[k]))
       if(i)error=h[i].map((v,j)=>(1-v*v)*total(weights[i].map((row,k)=>row[j]*error[k])))
     }
   }
   weights.forEach((w,i)=>w.forEach((row,j)=>row.forEach((v,k)=>row[k]-=.32*sums[i][j][k]/rows.length)))
 }
 const score=(x,y)=>forward(x,y).at(-1)[0]
 const acc=avg(rows.map(([x,y,t])=>+((score(x,y)>=.5)===Boolean(t))))
 const loss=-avg(rows.map(([x,y,t])=>Math.log(t?score(x,y):1-score(x,y))))
 return [boundary(score,rows),[['Accuracy',pct(acc)],['Log loss',fmt(loss,3)],['Parameters',weights.flat(2).length]]]
}
window.labs=[
{
 title:'Fit a prediction line',lesson:6,
 desc:'Fit a queue-time predictor by hand. See how far the line misses each observed wait.',
 controls:[['Seconds per job',0,3,.1,1.2],['Setup seconds',0,5,.5,2]],
 task:'Find a line with zero training error. Compare the mean absolute error on two held-out jobs. Can a perfect training fit guarantee a perfect test result?',
 insight:'The first four blue points follow y = 2x + 1. The two orange points are the later observations. At the training solution the last observed wait is one second longer than predicted, giving test MAE 0.5 s. Once you use test results to tune parameters, keep another untouched sample for final evaluation.',
 run([a,b]){
    const [x,y,g]=grid(8,24,'Jobs ahead','Wait in seconds'),values=[3,5,7,9,11,14]
   const errors=values.map((v,i)=>Math.abs(v-(a*(i+1)+b)))
   const plot=g+path([[x(0),y(b)],[x(7),y(a*7+b)]])+values.map((v,i)=>path([[x(i+1),y(v)],[x(i+1),y(a*(i+1)+b)]],M,2,'3 4')+dot(x(i+1),y(v),i<4?C:O,7)).join('')
   return [plot,[['Train MAE',fmt(avg(errors.slice(0,4)))+' s'],['Test MAE',fmt(avg(errors.slice(4)))+' s'],['Prediction at 6',fmt(6*a+b)+' s']]]
 }
},
{
 title:'Gradient descent in motion',lesson:5,
 desc:'Step down a quadratic loss and discover why a large learning rate makes optimization unstable.',
 controls:[['Learning rate',.05,1.15,.05,.15],['Updates',0,14,1,4],['Initial weight',-2,8,1,7]],
 task:'Start at 7. Compare learning rates 0.15, 0.5, 1 and 1.1 while increasing the number of updates. Identify the value that reaches the minimum in one step.',
 insight:'Loss is (w − 3)². Each update multiplies the displacement from 3 by 1 − 2η. A learning rate of 0.5 lands exactly at 3. At 1 the weight oscillates and above 1 the error grows. The plot rescales to include the entire path.',
 run([rate,n,w]){
   const trace=[w];for(let i=0;i<n;i++)trace.push(trace.at(-1)-rate*2*(trace.at(-1)-3))
   let d=Math.ceil(Math.max(5,...trace.map(x=>Math.abs(x-3))))
   const x=v=>272+211*(v-3)/d,y=v=>253-208*((v-3)/d)**2
   let curve=sequence(81,i=>3-d+2*d*i/80).map(v=>[x(v),y(v)]),p=trace.map(v=>[x(v),y(v)])
   let plot=path([[55,253],[489,253]],M,1)+path(curve)+path(p,O,2,'5 5')+p.map(([a,b],i)=>dot(a,b,i===n?G:O,i===n?8:5)).join('')
   const v=trace.at(-1)
   return [plot+txt(61,277,3-d)+txt(272,277,3)+txt(483,277,3+d)+txt(272,304,'Weight')+txt(62,24,'Loss',M,'start'),[['Weight',fmt(v,3)],['Gradient',fmt(2*(v-3),3)],['Loss',fmt((v-3)**2,4)]]]
 }
},
{
 title:'Precision and recall',lesson:5,
 desc:'Set a classification threshold for ten tickets and compare the cost of missed incidents and unnecessary reviews.',
 controls:[['Threshold',0,1,.05,.5],['Cost of a miss',1,12,1,4]],
 task:'Find the lowest total cost when a false alarm costs one unit and a missed incident costs four. Does the same choice work when both errors cost one?',
 insight:'Actual incidents score 0.93, 0.79, 0.61 and 0.22. Other tickets score 0.87, 0.49, 0.41, 0.33, 0.17 and 0.08. The 0.20 threshold catches all four with four false alarms. At 0.60 there is one miss and one false alarm. Choose a threshold on validation data, then report a fresh evaluation.',
 run([t,cost]){
   const tp=[.93,.79,.61,.22].filter(v=>v>=t).length,fp=[.87,.49,.41,.33,.17,.08].filter(v=>v>=t).length,fn=4-tp
   let plot=txt(245,39,'Review')+txt(395,39,'Skip')+txt(147,109,'Incident',M,'end')+txt(147,226,'Routine',M,'end')
   ;[tp,fn,fp,6-fp].forEach((v,i)=>{
    let x=245+i%2*150,y=102+Math.floor(i/2)*116,col=i===0||i===3?G:O
    plot+=rect(x-70,y-53,140,106,col,.07+.025*v,10)+txt(x,y,v,col,'middle',28)+txt(x,y+25,['True positive','False negative','False positive','True negative'][i],M,'middle',14)
   })
   return [plot,[['Precision',tp+fp?pct(tp/(tp+fp)):'Undefined'],['Recall',pct(tp/4)],['Total cost',fn*cost+fp]]]
 }
},
{
 title:'Nearest-neighbor boundaries',lesson:3,
 desc:'Watch a classifier vote on a new point as you vary the neighborhood and rescale a feature.',
 controls:[['Neighbors (k)',1,15,2,3],['Horizontal scale',.2,4,.2,1],['Query x',-.9,.9,.1,.2]],
 task:'The ring is a new sample with vertical coordinate 0.15. Change k and the horizontal scale. Find a setting where the nearest neighbors cross a class boundary.',
 insight:'Each shaded location receives the majority class among its k closest points. Multiplying the horizontal coordinate by four multiplies its squared-distance contribution by sixteen. Scaling can matter as much as k. The three deliberately flipped labels show why a tiny neighborhood can be brittle.',
 run([k,scale,q]){
   const rows=toyData();for(let i of [5,24,37])rows[i][2]=1-rows[i][2]
   const votes=(x,y)=>avg(rows.map(([a,b,t])=>[((x-a)*scale)**2+(y-b)**2,t]).sort((a,b)=>a[0]-b[0]).slice(0,k).map(p=>p[1]))
   let p=votes(q,.15)
   return [boundary(votes,rows)+`<circle cx="${270+q*180}" cy="137.9" r="10" fill="none" stroke="var(--text)" stroke-width="3"/>`,[['Prediction',p>.5?'Blue':'Orange'],['Blue votes',Math.round(k*p)],['Orange votes',Math.round(k*(1-p))]]]
 }
},
{
 title:'Neural network playground',lesson:3,
 desc:'Train a neural network on a four-quadrant classification task. Adjust the architecture and watch its decision boundary change.',
 controls:[['Hidden layers',0,2,1,1],['Units per layer',1,8,1,5],['Training epochs',0,400,10,90]],
 task:'Try zero hidden layers, then one layer with five units. Increase the training epochs in each case. Can a straight decision boundary separate the diagonally matching classes?',
 insight:'Points are labeled blue when x and y have the same sign. The background shows the predicted class, with stronger color for greater confidence. A linear decision surface cannot separate the four groups. Hidden tanh units can combine several soft boundaries. Training uses full-batch gradient descent on binary cross-entropy with a fixed seed. Accuracy here measures the 40 training examples only.',
 run:v=>trainMLP(...v)
},
{
 title:'Convolution filter explorer',lesson:1,
 desc:'Slide a 3 × 3 filter over a small image and trace the arithmetic behind an edge detector.',
 controls:[['Filter',['Vertical edge','Horizontal edge','Average'],0],['Patch column',1,5,1,3],['Patch row',1,5,1,3]],
 task:'The first grid contains a bright block. Move the outlined window to a flat patch, then to a border. Compare the sign of the response on opposite edges.',
 insight:'This computes a valid cross-correlation with stride one and no padding. The vertical kernel repeats [−1, 0, 1] across three rows. The horizontal kernel is its transpose. A constant patch cancels out under either edge detector, while the averaging kernel preserves a constant. Orange indicates negative output and blue indicates positive output.',
 run([f,x,y]){
   const img=sequence(7,j=>sequence(7,i=>+(i>=2&&i<=4&&j>=2&&j<=5)))
   const kernel=sequence(3,j=>sequence(3,i=>[i-1,j-1,1/9][f]))
   const out=sequence(5,j=>sequence(5,i=>total(kernel.flatMap((row,v)=>row.map((w,u)=>w*img[j+v][i+u])))))
   const matrix=(mat,left,s)=>mat.map((row,j)=>row.map((v,i)=>rect(left+i*s,66+j*s,s-2,s-2,v<0?O:C,.07+.78*Math.abs(v)/(mat===img||f===2?1:3),3)).join('')).join('')
   const box=(a,b,d)=>`<rect x="${a}" y="${b}" width="${d}" height="${d}" fill="none" stroke="var(--text)" stroke-width="3" rx="3"/>`
   return [txt(139,39,'Input · 7 × 7')+txt(402,39,'Response · 5 × 5')+matrix(img,33,30)+matrix(out,297,42)+box(32+(x-1)*30,65+(y-1)*30,90)+box(296+(x-1)*42,65+(y-1)*42,42),[['Patch sum',total(img.slice(y-1,y+2).flatMap(r=>r.slice(x-1,x+2)))],['Kernel sum',fmt(total(kernel.flat()))],['Response',fmt(out[y-1][x-1])]]]
 }
},
{
 title:'Inside an attention head',lesson:4,
 desc:'Inspect how a query weights prior tokens. Change the query and see which values contribute to the output.',
 controls:[['Query coordinate 1',-4,4,.25,2],['Query coordinate 2',-4,4,.25,.5],['Position',1,4,1,4]],
 task:'Set the query to [0, 0] and change the position. Then amplify coordinate 2 at position 4. Which token receives the largest weight?',
 insight:'Keys for “the”, “robot”, “moves”, “fast” are [0, 0], [1, 0], [0, 1] and [−1, 0]. Their scalar values are 0, 2, 5 and 1. Divide each query-key dot product by √2 and apply softmax over visible positions. The causal mask prevents any future word from contributing. These vectors are illustrative and carry no learned linguistic meaning.',
 run([a,b,n]){
   let w=softmax([0,a,b,-a].slice(0,n).map(x=>x/Math.SQRT2)),tokens=['the','robot','moves','fast']
   return [bars(tokens.map((t,i)=>[t,w[i]||0])),[['Strongest key',w.every(x=>x===w[0])&&n>1?'Tie':tokens[w.indexOf(Math.max(...w))]],['Weight sum',fmt(total(w))],['Output',fmt(total(w.map((v,i)=>v*[0,2,5,1][i])),3)]]]
 }
},
{
 title:'Sampling and temperature',lesson:1,
 desc:'Turn token scores into a next-word distribution. Balance diversity and predictability with temperature and top-p sampling.',
 controls:[['Temperature',.1,2,.1,.9],['Top-p',.1,1,.05,1],['Sample seed',1,100,1,42]],
 task:'Compare temperatures 0.3 and 1.8 with top-p set to 1. Then set top-p to 0.6. How many tokens can still be sampled? Change the seed to draw again.',
 insight:'The synthetic prompt is “The sky turned …” with logits [3, 2.5, 2, 1, 0.2]. Divide by temperature and apply softmax. Retain the smallest descending prefix reaching the top-p mass and renormalize. A sample is drawn by finding where a uniform random value lands in the cumulative probabilities. Entropy is measured after truncation.',
 run([t,p,seed]){
   const probs=softmax([3,2.5,2,1,.2].map(v=>v/t)),terms=['blue','gray','pink','dark','green']
   let k=1;while(k<5&&total(probs.slice(0,k))<p)k++
   const weights=probs.map((v,i)=>i<k?v/total(probs.slice(0,k)):0)
   const r=rng(seed*9871)()
   const pick=weights.findIndex((v,i)=>r<total(weights.slice(0,i+1)))
   return [bars(terms.map((t,i)=>[t,weights[i],i===pick?G:C])),[['Sample',terms[pick]],['Candidates',k],['Entropy',fmt(-total(weights.filter(Boolean).map(w=>w*Math.log2(w))))+' bits']]]
 }
},
{
 title:'Retrieval and evidence',lesson:4,
 desc:'Rank documentation passages using cosine similarity. Adjust the cutoff to see when a retrieval system should abstain.',
 controls:[['Question',['cache expiry','retry limit','clear cache','billing policy'],0],['Minimum score',.05,.95,.05,.25],['Top k',1,4,1,2]],
 task:'Try “clear cache” at a low threshold and then increase it. Can the system keep the right passage while dropping the related but irrelevant one? Try “billing policy” next.',
 insight:'Each distinct word becomes one binary feature. The score is the shared word count divided by the square root of the product of the two vocabulary sizes. A lexical match can be irrelevant, and a paraphrase can share no tokens. For the question about billing there is no evidence. A production system would need a larger labeled set to calibrate abstention.',
 run([q,t,k]){
   let query=['cache expiry','retry limit','clear cache','billing policy'][q].split(' '),docs=['Cache expiry is ten minutes','Retry limit is three attempts','Clear cache using reset','Retry after ten seconds']
   let ranked=docs.map((d,i)=>{let terms=d.toLowerCase().split(' ');return [i,query.filter(w=>terms.includes(w)).length/Math.sqrt(query.length*terms.length)]}).sort((a,b)=>b[1]-a[1])
   const keep=ranked.filter(([,s])=>s>=t).slice(0,k)
   return [bars(ranked.map((row,j)=>['Passage '+(row[0]+1),row[1],j<keep.length?G:M]),1,v=>fmt(v,3)),[['Best score',fmt(ranked[0][1],3)],['Returned',keep.length],['Action',keep.length?'Retrieve':'Abstain']],docs.map((d,i)=>`<div class="passage ${keep.some(r=>r[0]===i)?'kept':''}">${i+1}. ${d}</div>`).join('')]
 }
},
{
 title:'Explore or exploit?',lesson:1,
 desc:'Compare a greedy bandit with an exploratory policy on three options with different success rates.',
 controls:[['Exploration ε',0,1,.05,.1],['Rounds',10,500,10,120],['Random seed',1,40,1,8]],
 task:'At a fixed seed compare ε = 0, 0.1 and 1. Repeat with a different seed. Can greedy play get stuck on a worse option after an unlucky first reward?',
 insight:'True reward probabilities are 0.35, 0.55 and 0.70. Pull each option once. On subsequent rounds a uniform draw with probability ε explores a random arm. Otherwise select the largest empirical mean, breaking ties in alphabetical order. Pseudo-regret sums the difference between the best true mean and the mean of each chosen arm.',
 run([e,n,s]){
   const rand=rng(s*418),trueP=[.35,.55,.7],wins=[0,0,0],counts=[0,0,0]
   let loss=0
   for(let i=0;i<n;i++){
     let est=wins.map((w,j)=>w/(counts[j]||1))
     const arm=i<3?i:rand()<e?Math.floor(rand()*3):est.indexOf(Math.max(...est))
     counts[arm]++;wins[arm]+=+(rand()<trueP[arm]);loss+=.7-trueP[arm]
   }
   return [bars(counts.map((v,i)=>['Arm '+'ABC'[i],v,i===2?G:C]),n,v=>String(v)),[['Rewards',total(wins)],['Best arm share',pct(counts[2]/n)],['Pseudo-regret',fmt(loss,1)]]]
 }
},
{
 title:'Inference memory budget',lesson:3,
 desc:'Estimate how weight precision, context length, and batching change the memory needed to serve a decoder.',
 controls:[['Weight precision',['4 bits','8 bits','16 bits'],1],['Tokens per request',1024,32768,1024,8192],['Batch size',1,32,1,8],['KV heads',[4,8,32],1]],
 task:'Can a 32-layer decoder with 7 billion weights fit in 24 GiB? Double the context, then halve the batch size. Compare the cache cost with 8 and 32 key-value heads.',
 insight:'Weights cost 7 billion × bits / 8 bytes. Cache bytes are 2 × layers × batch × tokens × KV heads × 128 × 2, where the first factor counts keys and values and the last is bytes per element. Both costs use 2³⁰ bytes per GiB. Changing head count compares hypothetical architectures at fixed total weight count. Leave room for quantization metadata, activations, temporary buffers and allocator overhead.',
 run([f,t,b,h]){
   const w=7e9*[4,8,16][f]/8/2**30,kv=2*32*b*t*[4,8,32][h]*128*2/2**30
   return [bars([['Weights',w],['KV cache',kv],['Total',kv+w,kv+w>24?O:G],['Device',24,M]],Math.max(24,kv+w),v=>fmt(v,1)),[['Total GiB',fmt(w+kv)],['Device GiB',24],['Free GiB',fmt(24-w-kv)]]]
 }
},
{
 title:'Paired bootstrap experiment',lesson:3,
 desc:'Investigate the uncertainty around a model comparison by resampling paired outcomes and inspecting the distribution of gains.',
 controls:[['Paired examples',20,300,10,60],['Expected gain (pp)',0,15,1,5],['Experiment seed',1,30,1,9]],
 task:'Compare the width of the interval for 30 and 300 cases. Fix the gain at zero and change seeds. Does the measured difference always land on zero?',
 insight:'Each independent case is a win for B, a win for A or a tie. The probability of disagreement is 30%. We sample the observed paired differences with replacement 1,000 times, keeping the two models together. The bars show bootstrap mean gains in percentage points. The orange line marks zero. A percentile interval describes sampling uncertainty under this setup. It cannot fix a biased test set or dependence between cases.',
 run([n,lift,seed]){
   const rand=rng(seed*9781)
   const outcomes=sequence(n,()=>{let u=rand();return u<.15+lift/200?1:u<.3?-1:0})
   let sims=sequence(1000,()=>{let t=0;for(let i=0;i<n;i++)t+=outcomes[Math.floor(rand()*n)];return t/n*100}).sort((a,b)=>a-b)
   const limit=Math.ceil(Math.max(10,Math.abs(sims[0]),sims.at(-1))/5)*5
   let hist=Array(31).fill(0);sims.forEach(v=>hist[Math.round(15+v*15/limit)]++)
   const chart=hist.map((v,i)=>{let h=205*v/Math.max(...hist);return rect(53+i*14,250-h,12,h,C,.8,2)}).join('')
   return [chart+path([[269,20],[269,259]],O,2,'4 4')+txt(58,276,-limit)+txt(269,276,0)+txt(480,276,limit)+txt(270,304,'Accuracy gain (percentage points)'),[['Observed',fmt(avg(outcomes)*100,1)+' pp'],['2.5th percentile',fmt(sims[24],1)+' pp'],['97.5th percentile',fmt(sims[974],1)+' pp']]]
 }
}
]
function labPage(a){
 const source=modules[a.m-1].lessons[a.lesson-1]
 return `${crumb(a)}<section class="lab-page">${heading('flask-conical','Interactive lab · '+moduleLabel(modules[a.m-1]))}
  <h1>${a.title}</h1><p class="intro">${a.desc}</p>
  <div class="panel experiment"><div class="plot"><svg id="chart" viewBox="0 0 540 316" role="img" aria-label="${a.title}"></svg><div class="readout" aria-live="polite"></div></div>
   <div class="controls"><h3>${label('sliders-horizontal','Parameters')}<button id="reset" type="button">${label('rotate-ccw','Reset',15)}</button></h3>
   ${a.controls.map(([name,min,max,step,v],i)=>Array.isArray(min)?`<label>${name}<span class="selectbox"><select data-param="${i}">${min.map((t,j)=>`<option value="${j}" ${max===j?'selected':''}>${t}</option>`).join('')}</select>${icon('chevron-down',16)}</span></label>`:`<label>${name}<output>${v}</output><input aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-param="${i}"></label>`).join('')}
   </div></div><div id="extra"></div>
   <div class="study"><article>${readingHelp(a)}${guidedLab(a)}<section class="practice"><h3>${label('target','Your challenge')}</h3><p>${a.task}</p></section>
   <h2>How it works</h2><p>${a.insight}</p>
   <h2>Related lesson</h2><div class="panel rows">${item(source)}</div>${studySources(source.refs)}
   <div id="completion">${complete(a)}</div></article>${side(a)}</div></section>`
}
function initLab(a){
 const fields=$$('[data-param]')
 const update=()=>{
  const v=fields.map(el=>{if(el.type==='range')el.previousElementSibling.value=el.value;return Number(el.value)})
  const [svg,data,extra]=a.run(v)
  $('#chart').innerHTML=svg
  $('.readout').innerHTML=data.map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')
  $('#extra').innerHTML=extra||''
 }
 fields.forEach(el=>el.oninput=update)
 $$('[data-preset]').forEach(button=>button.onclick=()=>{
  const values=labPairs[a.m][Number(button.dataset.preset)]
  fields.forEach((el,i)=>el.value=values[i])
  update()
  $('.experiment').scrollIntoView({block:'start'})
 })
 $('#reset').onclick=()=>{fields.forEach((el,i)=>el.value=a.controls[i].at(-1));update()}
 update()
}
