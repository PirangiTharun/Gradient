// Module IDs are persistent storage keys. The codes group new material by track.
const extensions = [
  ['learn','L1','Prediction and model audits','chart-line','forecast anomaly calibration interpretability','forecast-audit'],
  ['learn','L2','Modern model architectures','brain','moe distillation multimodal reasoning'],
  ['use','U1','Python data workflows','layout-grid','notebooks numpy pandas sklearn','data-audit'],
  ['use','U2','AI-assisted engineering','terminal','context skills gemini-cli playwright presidio'],
  ['build','B1','Reliable model interfaces','braces','function-calling hybrid litellm bedrock'],
  ['build','B2','Production AI workflows','workflow','dvc github-actions otel onnx temporal','release-gate']
]
const furtherStudy = {
 'lesson/3/5':'calibration', 'lesson/3/6':'forecast', 'lesson/4/5':'anomaly',
 'lesson/6/6':'multimodal','lesson/7/5':'moe','lesson/8/6':'reasoning','lesson/9/1':'context',
 'lesson/9/2':'distillation','lesson/9/5':'function-calling','lesson/11/6':'interpretability',
 'lesson/12/5':'forecast','lesson/12/6':'hybrid','lesson/1/6':'notebooks',
 'lesson/2/2':'numpy','lesson/3/1':'pandas','lesson/3/3':'sklearn',
 'guide/claude-code':'skills','guide/codex':'skills','guide/gemini':'gemini-cli',
 'guide/n8n':'playwright','guide/guardrails':'presidio','guide/embeddings':'hybrid',
 'guide/openrouter':'litellm','guide/anthropic':'bedrock','guide/mcp-tools':'function-calling',
 'guide/mlflow':'dvc','guide/promptfoo':'github-actions','guide/phoenix':'otel',
 'guide/pytorch':'onnx','guide/orchestration':'temporal'
}
function exploreNext(a){
 const module=modules[a.m-1]
 const related=find('guide/'+furtherStudy[a.id])
 const lab=module.lab?.lesson===a.n && a.guide ? module.lab : null
 const next=lab || related
 if(!next)return ''
 return `<a class="lab-callout panel" href="#${next.id}">${icon(topicIcon(next),22)}<span><small>${lab?'Interactive lab':'Go deeper · '+tracks[currentTrack(next)].name}</small><strong>${esc(next.title)}</strong></span></a>`
}
const extraLabs = {
 L2:{
  title:'Balance a mixture of experts',lesson:1,
  desc:'Dispatch 64 tokens to four experts. Change the routing bias and capacity to see where assignments overflow.',
  controls:[['Bias toward expert 1',0,4,0.25,1],['Experts per token',1,2,1,1],['Capacity factor',1,3,0.25,1.25]],
  task:'Set the bias to 4. Compare top-one and top-two routing. Find the smallest capacity that removes overflow for each, if it fits the slider range.',
  insight:'Each token has four fixed synthetic scores in [0, 4). The bias adds to the first score before selecting distinct experts. Each expert has ceil(64 × k × capacity factor / 4) slots. The orange line marks capacity. The bars count all requested assignments, including overflow. This experiment drops excess assignments and does not simulate rerouting or task accuracy.',
  run([bias,k,factor]){
   const random=rng(19),counts=[0,0,0,0]
   for(let t=0;t<64;t++){
     const values=counts.map((_,i)=>4*random()+(i?0:bias))
     const ids=[0,1,2,3].sort((a,b)=>values[b]-values[a])
     for(const id of ids.slice(0,k))counts[id]++
   }
   const cap=Math.ceil(64*k*factor/4),overflow=total(counts.map(n=>Math.max(0,n-cap)))
   const scale=Math.max(64,cap),x=153+283*cap/scale
   const svg=bars(counts.map((n,i)=>['Expert '+(i+1),n,n>cap?O:C]),scale,String)
   return [txt(270,26,'Requested assignments per expert')+svg+path([[x,38],[x,270]],O,2,'5 4')+txt(270,302,'Dashed line = capacity per expert',O),[['Requested',64*k],['Slots each',cap],['Overflow',overflow]]]
  }
 },
 U2:{
  title:'Pack a context window',lesson:1,
  desc:'Fit a bug report, API contract and test evidence into a shared token budget.',
  controls:[['Window size',2048,8192,512,4096],['Output reserve',256,2048,256,512],['Packing order',['Priority','Largest first','Shortest first'],0]],
  task:'At 4,096 tokens, find an order that retains the API contract and the failing test. Then increase the output reserve until one of those records drops out.',
  insight:'The system and task require 900 tokens and the safety margin is 256. The packer tries the API (1,400), logs (1,800), test (610) and notes (320) in the selected order. Whole records that do not fit are skipped. This example counts the API and test as required evidence. It makes no claim that more tokens improve answer quality.',
  run([size,reserve,order]){
   const docs=[['API contract',1400],['Logs',1800],['Failing test',610],['Notes',320]]
   let free=size-reserve-1156
   const picked=new Set()
   const queue=[...docs]
   if(order)queue.sort((a,b)=>(order===1?-1:1)*(a[1]-b[1]))
   for(const [key,n] of queue)if(n<=free){picked.add(key);free-=n}
   const evidence=['API contract','Failing test'].filter(k=>picked.has(k)).length
   return [txt(270,24,'Candidate records · token count')+bars(docs.map(([k,n])=>[k,n,picked.has(k)?C:M]),1800,String)+txt(270,301,'Blue = included · gray = skipped'),[['Required',evidence+' / 2'],['Included',picked.size+' / 4'],[free<0?'Over budget':'Unused tokens',Math.abs(free)]],free<0?'<p>Reduce the output reserve or increase the window. Required overhead already exceeds capacity.</p>':'']
  }
 },
 B1:{
  title:'Fuse two search rankings',lesson:2,
  desc:'Blend keyword and semantic search for an error-code query using weighted reciprocal rank fusion.',
  controls:[['Keyword weight (%)',0,100,5,50],['Rank constant',1,100,1,60],['Depth per list',1,4,1,2]],
  task:'At equal weight and depth two, inspect the winner. Reduce the depth to one. Now restore both lists and move weight toward the keyword search.',
  insight:'The keyword list ranks Error code, Runbook, Release, FAQ. The semantic list ranks FAQ, Runbook, Release, Error code. A result at rank r earns weight / (constant + r) for each list that includes it. The weights sum to one. A zero-weight list contributes nothing. Scores are scaled by 1,000 for display. Ties use the original keyword order for display only.',
  run([w,c,depth]){
    const docs=['Error code','Runbook','Release','FAQ'],ranks=[1,2,3,4],sem=[4,2,3,1]
    const part=(r,weight)=>r<=depth?10*weight/(c+r):0
    const sorted=docs.map((name,i)=>[name,part(ranks[i],w)+part(sem[i],100-w)]).sort((a,b)=>b[1]-a[1])
    const gap=sorted[0][1]-sorted[1][1]
    return [txt(270,24,'Fusion score × 1,000')+bars(sorted,1000/(c+1),v=>fmt(v,2)),[['Winner',gap<1e-9?'Tie':sorted[0][0]],['Top gap',fmt(gap,3)],['Scored',sorted.filter(x=>x[1]>0).length]]]
  }
 }
}
