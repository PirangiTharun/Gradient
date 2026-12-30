// Three independent stages of the same engineering case. No external model or data.
const deskStages=[
  ['lesson/4/2','Train a ticket classifier','Learn AI'],
  ['guide/n8n','Route a failed build','Use AI'],
  ['guide/llamaindex','Answer with a citation','Build AI']
]
function deskStage(a){
  if(a.id==='guide/mcp')return 1
  if(a.id==='lesson/9/4')return 2
  return deskStages.findIndex(([id])=>a.id===id)
}
function deskIndex(){
  return `<section class="panel featured desk-index">
    <h3>Build a support desk</h3>
    <p>Train a model, automate a handoff and check an answer against a manual. Try all three with the sample tickets in your browser.</p>
    ${deskStages.map(([id,name,key],i)=>`<a href="#${id}"><small>${i+1} · ${key}</small>${name}</a>`).join('')}
  </section>`
}
const ticketData=[
  ['build failed',1],['test failed',1],['retry build',1],['build error',1],
  ['invoice error',0],['billing failed',0],['refund invoice',0],['billing refund',0]
]
const ticketFeatures=['build','failed','test','retry','error','invoice','billing','refund']
const deskWords=s=>new Set(s.toLowerCase().match(/[a-z0-9]+/g)||[])
const deskSigmoid=z=>1/(1+Math.exp(-z))
function trainDesk(epochs){
  const rows=ticketData.map(([s,y])=>[deskWords(s),y])
  const weights=new Map(ticketFeatures.map(key=>[key,0]))
  let bias=0
  function inspect(text){
    const words=deskWords(text),matched=ticketFeatures.filter(w=>words.has(w))
    const z=matched.reduce((v,key)=>v+weights.get(key),bias)
    return {matched,z,prob:deskSigmoid(z)}
  }
  for(let step=0;step<epochs;step++){
    const diffs=ticketData.map(([s,y])=>inspect(s).prob-y)
    for(const key of ticketFeatures){
      const g=rows.reduce((sum,[words],i)=>sum+(words.has(key)?diffs[i]:0),0)/rows.length
      weights.set(key,weights.get(key)-g)
    }
    bias-=diffs.reduce((s,d)=>s+d,0)/rows.length
  }
  return {inspect,bias,weights}
}
function deskRoute(prob,matched){
  return !matched.length?'manual review':prob>=.70?'build support':prob<=.30?'billing':'manual review'
}
function deskClassifier(text,epochs){
  const {inspect,weights,bias}=trainDesk(epochs)
  const {prob,matched,z}=inspect(text)
  const score=[['bias',bias],...matched.map(w=>[w,weights.get(w)])]
  const validation=[['test error',1],['build retry failed',1],['refund error',0],['invoice failed',0]]
  const correct=validation.filter(([s,y])=>Number(inspect(s).prob>=.5)===y).length
  return [
    ['1. Keep known words',matched.join(', ')||'No known words. The bias alone cannot identify a topic.'],
    ['2. Add the learned weights',score.map(([k,v])=>k+' ('+v.toFixed(3)+')').join(' + ')+' ≈ '+z.toFixed(3)+'. Values shown to three decimals.'],
    ['3. Convert the score','1 / (1 + exp(−score)) gives '+(prob*100).toFixed(1)+'% for build support. Route to '+deskRoute(prob,matched)+'.'],
    ['4. Check four other tickets',correct+' of 4 correct at a 0.5 classification threshold. This check uses known labels. Your typed ticket has no known label.']
  ]
}
const buildsForDesk={
  42:[['login',true],['cart',true]],
  43:[['login',true],['cart',false],['cart',false]],
  44:[['search',false]]
}
function deskWorkflow(build,permission,repeat){
  const call={name:'get_build',arguments:{build_id:build}}
  const prefix=[['1. Proposed operation',JSON.stringify(call)]]
  if(!permission)return [...prefix,['2. Host decision','Read permission missing. No server request, no result and no workflow execution.']]
  const rows=buildsForDesk[build]
  if(!rows)return [...prefix,['2. Lookup','No matching fixture. A missing result cannot be treated as a passing build. Route to a person.']]
  const items=rows.map(([test,pass])=>({json:{run:build,test,pass}}))
  const deliveries=repeat?[...items,...items]:items
  const failures=deliveries.filter(item=>!item.json.pass)
  const drafts=[...new Set(failures.map(({json})=>json.run+'/'+json.test))]
  return [...prefix,
    ['2. Read the sample server',rows.map(([k,ok])=>k+' '+(ok?'passed':'failed')).join(', ')],
    ['3. Inspect the workflow input',deliveries.length+' items across '+(repeat?'two deliveries':'one delivery')+'. First item '+JSON.stringify(items[0])],
    ['4. Group by run and case',failures.length+' failed row'+(failures.length===1?'':'s')+'. '+drafts.length+' review draft'+(drafts.length===1?'':'s')+'. '+(drafts.length?'Draft IDs '+drafts.join(', '):'All reported cases passed.')+' No notifications sent.']]
}
const deskDocs=[
  ['A','v1','A failed build allows one retry.'],
  ['B','v2','A failed build allows three retries.'],
  ['C','v2','Retry delay is ten seconds.'],
  ['D','v2','A duplicate failure creates one review draft per test.']
]
function deskTokens(text){
  const stop=new Set('a an the how is are on for can i to of does many what'.split(' '))
  return new Set([...deskWords(text)].filter(w=>!stop.has(w)).map(w=>w==='retries'?'retry':w))
}
function deskSearch(question,version,minimum){
  const q=deskTokens(question)
  const scored=deskDocs.filter(([,v])=>version==='all'||v===version).map(([id,v,s])=>{
    const words=deskTokens(s),matches=[...q].filter(w=>words.has(w))
    return {id,v,s,matches,score:matches.length}
  }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id))
  const winner=scored[0],accept=winner&&winner.score>=minimum
  return [
    ['1. Normalize the question',[...q].join(', ')||'No search terms.'],
    ['2. Score eligible passages',scored.map(r=>r.id+' ('+r.v+') = '+r.score+' ['+r.matches.join(', ')+']').join(' · ')],
    ['3. Extract the answer',accept?winner.s+' ['+winner.id+', '+winner.v+']':'No passage clears the threshold. I cannot answer from this manual.'],
    ['4. Inspect the decision',accept&&scored[1]?.score===winner.score?'Two passages tie. Alphabetical order chooses the citation. Check the version and the exact claim before using it.':accept?'The citation identifies the selected text. Shared words alone cannot tell whether it answers every part of the question.':'A refusal means insufficient evidence under this rule. Check for a synonym or a missing document.']
  ]
}
function deskPanel(a){
  const stage=deskStage(a)
  if(stage<0)return ''
  const data=[
    ['A support desk needs to separate build problems from billing questions. Type a ticket and change the training steps. This is a real logistic regression fitted to eight examples in this page.',
    `<label>Ticket<input id="desk-ticket" maxlength="160" value="build failed"></label><label>Training steps<select id="desk-epochs"><option>0</option><option>1</option><option selected>40</option><option>200</option></select></label>`,
    'A word has value one if present, zero otherwise. A build ticket has label one, billing zero. Initially every prediction is 0.5. For each weight average (prediction − label) over all eight rows, counting zero when the word is absent. Subtract this average from the weight. Build occurs in three positive rows, so its first weight becomes 3 × 0.5 / 8 = 0.1875. The bias uses all rows. Repeat for the selected number of steps.',
    'Training rows and four checks',
    ticketData.map(([s,y])=>s+' → '+(y?'build':'billing')).join('\n')+'\n\nHeld out for checking\ntest error → build\nbuild retry failed → build\nrefund error → billing\ninvoice failed → billing',
    'Try “refund invoice”, “build invoice” and “printer offline”. The desk sends a ticket to build support at 70% or above and billing at 30% or below. Anything in between or outside the vocabulary needs review. Eight examples cannot establish that these probabilities are calibrated.'],
    ['A ticket about a failed build has reached engineering. The application proposes a read, checks permission and passes test records to a workflow. You control the input and can inspect every handoff. This is a local simulation of the application logic.',
    `<label>Build ID<select id="desk-build"><option>42</option><option selected>43</option><option>44</option><option>99</option></select></label><label><input id="desk-allow" type="checkbox" checked> Allow build reads</label><label><input id="desk-repeat" type="checkbox"> Deliver the event twice</label>`,
    'The host decides whether the tool may run. A read returns a list of tests. Each item is then wrapped in an object with a json field, like an n8n item. Only failures need review. Grouping by run and test keeps repeat deliveries from creating new drafts within this batch.',
    'Sample build records',JSON.stringify(buildsForDesk,null,2),
    'Compare 42, 43 and 99. Turn on repeat delivery, then remove permission. A duplicate, an absent record and a denied operation should never lead to the same conclusion. A real workflow must store processed IDs durably across separate runs.'],
    ['A support engineer now needs a reliable answer from a changing release manual. Edit the question, eligible version and minimum score. This extractive assistant quotes a passage rather than generating new text.',
    `<label>Question<input id="desk-query" maxlength="160" value="How many retries for a failed build?"></label><label>Release<select id="desk-version"><option selected>v2</option><option>v1</option><option value="all">All releases</option></select></label><label>Minimum shared words<select id="desk-min"><option>1</option><option selected>2</option><option>3</option></select></label>`,
    'Remove common question words and normalize retries to retry. Filter by version, then count distinct shared words. Rank by count and break ties by ID. Quote the first passage only if it clears the minimum. Every displayed score can be recreated from the four passages below.',
    'Read the four source passages',deskDocs.map(([id,v,s])=>id+' · '+v+' · '+s).join('\n'),
    'Select all releases and watch the answer change. The older version ties and wins by ID. Restore v2. Try “retry delay”, “invoice price”, then “failed build price”. That last question can clear the threshold even though no passage states a price. A citation proves where the words came from, regardless of whether the answer is useful.']
  ][stage]
  return `<section class="desk-case"><h2 tabindex="-1">Support desk · ${deskStages[stage][1]}</h2><p>${esc(data[0])}</p>
  <details class="study-instructions"><summary>${esc(data[3])}</summary><pre>${esc(data[4])}</pre></details>
  <p>${esc(data[2])}</p><div class="desk-inputs">${data[1]}</div>
  <dl aria-live="polite" aria-atomic="true"></dl><p>${esc(data[5])}</p>
  <div class="desk-next">${deskStages.map(([id,name],i)=>i===stage?'':`<a href="#${id}">${i+1}. ${name}</a>`).join('')}</div></section>`
}
function initDesk(a){
  const panel=$('.desk-case')
  const stage=deskStage(a)
  if(stage<0||!panel?.querySelector('dl'))return
  const update=()=>{
    const steps=stage===0?deskClassifier($('#desk-ticket').value,Number($('#desk-epochs').value)):
      stage===1?deskWorkflow(Number($('#desk-build').value),$('#desk-allow').checked,$('#desk-repeat').checked):
      deskSearch($('#desk-query').value,$('#desk-version').value,Number($('#desk-min').value))
    panel.querySelector('dl').innerHTML=steps.map(([key,value])=>`<dt>${esc(key)}</dt><dd>${esc(value)}</dd>`).join('')
  }
  panel.addEventListener('input',update)
  update()
}
