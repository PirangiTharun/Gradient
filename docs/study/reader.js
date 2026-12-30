// Route keys do not depend on the order in which guides are displayed.
function exerciseFor(topic){
  if(topic.guide)return toolStudy[topic.slug]
  if(topic.build)return projectStudy[topic.slug]
  return coreStudy[topic.m+'/'+topic.n]
}
function programFor(topic){
  return exerciseFor(topic)[4] || topic.code
}
const termRules=Object.entries(studyTerms).map(([names,definition])=>{
  const [term]=names.split('|')
  const plural=term==='Mean'?'':'s?'
  return {term,definition,match:new RegExp('\\b(?:'+names+')'+plural+'\\b','i')}
})
function readingHelp(topic){
  const primer=moduleStudy[topic.m]
  const definitions=keyDefinitions[topic.id]
  const words=JSON.stringify([topic.title,topic.intro,topic.sections,topic.mechanics,topic.examples,topic.insight,exerciseFor(topic),primer,definitions])
  const terms=termRules.filter(rule=>rule.match.test(words)&&!definitions.some(([name])=>name.toLowerCase()===rule.term.toLowerCase()))
  const first=topic.n===1&&!topic.lab&&!topic.build
  const related=['lesson/1/1','lesson/7/6','lesson/8/1','lesson/9/4','lesson/9/6','lesson/12/6','guide/copilot','guide/codex','guide/guardrails','guide/ragas','guide/llamaindex','project/rag']
  return `<section class="lesson-definitions" aria-labelledby="definition-title">
    <h2 id="definition-title">Key definitions</h2>
    <dl>${definitions.map(([name,meaning])=>`<div><dt>${esc(name)}</dt><dd>${inline(meaning)}</dd></div>`).join('')}</dl>
  </section>
  <div class="study-help">
    <details ${first?'open':''}><summary>${first?'Start here':'Module refresher'} · ${esc(primer[0])}</summary>${paragraphs(primer.slice(1))}</details>
    ${terms.length?`<details><summary>More definitions (${terms.length})</summary><dl>${terms.map(({term,definition})=>`<dt>${esc(term)}</dt><dd>${inline(definition)}</dd>`).join('')}</dl></details>`:''}
    ${topic.audit?`<button class="study-jump" type="button" data-study="claims">${icon('list-checks',17)} Check the four claims</button>`:''}
    ${related.includes(topic.id)?`<a class="study-jump" href="#lesson/9/7">${icon('book-open',17)} Hallucinations in AI and how to check an answer</a>`:''}
    ${topic.lab?'':`<button class="study-jump" type="button" data-study="jump">${icon('terminal',17)} Jump to ${topic.build?'the coding task':'the interactive example'}</button>`}
    ${deskStage(topic)>=0?`<button class="study-jump" type="button" data-study="desk">${icon('workflow',17)} Try the support desk</button>`:''}
  </div>`
}
const claimLabels=['Supported','Contradicted','Unknown']
function claimExercise(audit){
  if(!audit)return ''
  return `<section class="claim-practice">
    <h2>Check the four claims</h2>
    <p>Use only the manual below. Decide which parts of the assistant’s answer you would keep, correct or leave out.</p>
    <div class="claim-source"><strong>Source</strong><p>${esc(audit.source)}</p></div>
    <div class="claim-source"><strong>Assistant’s answer</strong><p>${esc(audit.response)}</p></div>
    ${audit.claims.map(([claim],i)=>`<fieldset><legend>${i+1}. ${esc(claim)}</legend>
      <div>${claimLabels.map((label,j)=>`<button type="button" data-claim="${i}" data-verdict="${j}" aria-pressed="false">${label}</button>`).join('')}</div>
      <p role="status"></p></fieldset>`).join('')}
    <div role="status" class="claim-total">0 of ${audit.claims.length} correct</div>
    <div class="claim-source" hidden><strong>Revised answer</strong><p>${esc(audit.revision)}</p>
      <button type="button" data-claim-reset>Try again</button></div>
  </section>`
}
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-claim],[data-claim-reset]')
  if(!button)return
  const panel=button.closest('.claim-practice')
  const {claims}=find(view).audit
  if(button.hasAttribute('data-claim-reset')){
    panel.querySelectorAll('[data-claim]').forEach(b=>b.setAttribute('aria-pressed','false'))
    panel.querySelectorAll('fieldset').forEach(group=>{
      delete group.dataset.correct
      group.querySelector('p').textContent=''
    })
    panel.querySelector('button').focus()
  }else{
    const group=button.closest('fieldset')
    const [,answer,why]=claims[Number(button.dataset.claim)]
    const ok=Number(button.dataset.verdict)===answer
    group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
    group.dataset.correct=String(ok)
    group.querySelector('p').textContent=(ok?'Correct. ':'Try again. ')+why
  }
  const count=panel.querySelectorAll('[data-correct="true"]').length
  panel.querySelector('.claim-total').textContent=count+' of '+claims.length+' correct'+(count===claims.length?' · Compare your revision below.':'')
  panel.lastElementChild.hidden=count!==claims.length
})
// Offer each concept once in the reading text, without altering code, links or quizzes.
function defineInPlace(article){
  if(!article)return
  const seen=new Set()
  for(const p of article.querySelectorAll(':scope > p, .worked p, .study-editor > p:not([class])')){
    const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT)
    const nodes=[]
    while(walker.nextNode())if(!walker.currentNode.parentElement.closest('a,code,button'))nodes.push(walker.currentNode)
    let count=0
    for(const node of nodes){
      const candidates=[]
      for(const rule of termRules){
        if(seen.has(rule))continue
        const found=rule.match.exec(node.data)
        if(found)candidates.push({rule,start:found.index,word:found[0]})
      }
      const frag=document.createDocumentFragment()
      let pos=0
      for(const {rule,start,word} of candidates.sort((a,b)=>a.start-b.start||b.word.length-a.word.length)){
        if(start<pos||count>=2)continue
        const button=document.createElement('button')
        button.type='button'
        button.className='study-term'
        button.textContent=word
        button.setAttribute('aria-label','Define '+word)
        button.setAttribute('aria-expanded','false')
        const explanation=document.createElement('span')
        explanation.className='study-definition'
        explanation.hidden=true
        explanation.textContent=rule.definition
        button.onclick=()=>{
          explanation.hidden=!explanation.hidden
          button.setAttribute('aria-expanded',String(!explanation.hidden))
        }
        frag.append(node.data.slice(pos,start),button,explanation)
        pos=start+word.length
        seen.add(rule)
        count++
      }
      if(pos){frag.append(node.data.slice(pos));node.replaceWith(frag)}
    }
  }
}
function studySources(refs){
  return `<details class="study-sources"><summary>Optional sources and further reading (${refs.length})</summary>${refs.map(ref).join('')}</details>`
}
function practiceEditor(topic){
  const [title,method,task,solution,,tests,reference]=exerciseFor(topic)
  const code=programFor(topic)
  const starter=tests?'Starter code':'Python 3'
  const savedCode=studyDrafts.get(topic.id)
  return `${deskPanel(topic)}<section class="study-editor" aria-label="Practice in this page">
    <h2>${inline(title)}</h2>${paragraphs(method.split('\n'))}
    ${topic.guide?'<p class="study-note">This Python exercise models the decision with sample data. It makes no calls to the tool or its API.</p>':''}
    <p class="study-prompt"><strong>${tests?'Your build':'Predict, run, then change one thing'}</strong> ${inline(task)}</p>
    <details class="study-instructions"><summary>New to Python or this editor?</summary><p>Press Run to execute the whole box from top to bottom. Change a value, run again and compare. Each run starts fresh. Reset restores the example. Only run code you understand and leave credentials out of the editor.</p>
    <p><code>x = 2</code> assigns a name. <code>==</code> compares values. A list such as <code>[3, 5]</code> starts at index 0. A dictionary such as <code>{"id": 7}</code> looks up a value by key. A line beginning with <code>#</code> is a comment.</p>
    <p><code>def</code> defines a function. Its indented lines execute on a call. <code>return</code> hands a value back to the caller. <code>for</code> visits each entry, and <code>if</code> selects a branch. <code>print(x)</code> shows a value. <code>assert x == 2</code> stops if the condition is false. Read the last error line first, then find its line number above.</p></details>
    <div class="study-workspace">
      <div class="study-toolbar"><label for="study-code">${starter}</label>
      <button type="button" data-study="reset">Reset</button><button type="button" data-study="copy">Copy</button>
      <button class="primary" type="button" data-study="run">${tests?'Run tests':'Run code'}</button></div>
      <textarea id="study-code" rows="${Math.min(21,Math.max(4,code.split('\n').length+1))}" wrap="off" autocapitalize="off" autocomplete="off" spellcheck="false" aria-describedby="study-tip">${esc(savedCode??code)}</textarea>
      <div class="study-results"><b>Output</b><pre id="study-output" role="status" tabindex="0">${tests?'Run the starter to see the first missing behavior.':'Ready to run. Try the original values first.'}</pre></div>
      <div id="study-replay"></div>
    </div>
    <small id="study-tip">Ctrl or ⌘ + Enter to run. Then replay the steps below the output. The first run loads about 13 MB of Python from this site. Edits last until reload.</small>
    ${tests?`<details class="study-instructions"><summary>See the test cases</summary><pre>${esc(tests)}</pre></details>`:''}
    <details class="study-answer"><summary>${tests?'Compare your implementation':'Check your reasoning'}</summary>${paragraphs(solution.split('\n'))}
      ${reference?`<pre>${esc(reference)}</pre><button class="secondary" type="button" data-study="solution">Try reference code</button>`:''}
    </details>
    ${!topic.guide&&!topic.build?`<div class="study-download">${notebook(topic.m)}</div>`:''}
  </section>`
}
const studyDrafts=new Map()
function showReplay(data,program){
  if(!data.steps?.length)return
  const host=$('#study-replay'),lines=program.split('\n')
  let steps=data.steps
  const visits=new Map()
  for(const step of steps){
    const line=step[0]
    if(!visits.has(line))visits.set(line,[])
    visits.get(line).push(step)
  }
  const repeated=[...visits.keys()].filter(n=>visits.get(n).length>1).sort((a,b)=>a-b)
  host.innerHTML=`<details><summary>Replay the code step by step</summary>
    ${repeated.length?`<label>Compare repeated steps<select><option value="">All steps</option>
    ${repeated.map(n=>`<option value="${n}">Line ${n} · ${esc(lines[n-1].trim().slice(0,50))}</option>`).join('')}</select></label>`:''}
    <div class="replay-controls"><button type="button">Previous step</button>
    <span></span><button type="button">Next step</button></div>
    <input type="range" aria-label="Execution step" min="1" max="${steps.length}" value="1">
    <div class="replay-frame" aria-live="polite"></div>
    <small>Each stop shows local values just before the highlighted line or as a function exits. Up to 12 variables are shown. Long values are shortened.${data.capped?' Only the first '+steps.length+' steps were recorded. The output above covers the full run.':''}</small></details>`
  const [back,next]=host.querySelectorAll('button'),slider=host.querySelector('input')
  function draw(index){
    const [line,scope,event,entries,info]=steps[index],last=steps.length-1
    const location=scope==='<module>'?'Main program':scope
    const action=event==='exception'?'Raised '+info:event==='return'?(info?'Leaving with '+info:'End of program'):'Before line '+line
    const start=Math.max(0,line-2)
    const snippet=lines.slice(start,line+1).map((s,i)=>{
      const n=start+i+1
      return `<span class="${n===line?'current':''}"><i>${n}</i>${esc(s)}</span>`
    }).join('')
    slider.value=index+1
    back.disabled=index===0
    next.disabled=index===last
    host.querySelector('.replay-controls span').textContent=(index+1)+' / '+(last+1)
    host.querySelector('.replay-frame').innerHTML=`<strong>${esc(location)} · ${esc(action)}</strong>
      <pre>${snippet}</pre>
      ${entries.length?'<dl>'+entries.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')+'</dl>':'<small>No local values to show yet.</small>'}`
  }
  back.onclick=()=>draw(Number(slider.value)-2)
  next.onclick=()=>draw(Number(slider.value))
  slider.oninput=()=>draw(Number(slider.value)-1)
  const filter=host.querySelector('select')
  if(filter)filter.onchange=()=>{
    steps=visits.get(Number(filter.value))||data.steps
    slider.max=steps.length
    draw(0)
  }
  draw(0)
}
let activeRun
function stopStudyRun(message){
  if(!activeRun)return
  const {worker,button,timer,display,original}=activeRun
  worker.terminate()
  clearTimeout(timer)
  button.textContent=original
  display.textContent=message
  activeRun=null
}
function runStudyCode(button,field,out){
  if(activeRun){stopStudyRun('Stopped. You can edit the code and run again.');return}
  const topic=find(view)
  const tests=exerciseFor(topic)[5]||''
  const source=field.value
  const program=source+(tests?'\n\n# Tests supplied by Gradient\n'+tests:'')
  $('#study-replay').replaceChildren()
  const original=button.textContent
  const unavailable='Python could not load. Open Gradient through the course website or a local web server and retry. You can still follow the worked reasoning below.'
  let worker
  try{worker=new Worker(new URL('study/worker.mjs',document.baseURI),{type:'module'})}
  catch{out.textContent=unavailable;return}
  button.textContent='Stop'
  out.textContent='Loading Python in this tab…'
  const run=activeRun={worker,button,display:out,original,timer:setTimeout(()=>stopStudyRun(unavailable),60000)}
  worker.onmessage=({data})=>{
    if(activeRun!==run || !data)return
    if(data.ready){
      clearTimeout(run.timer)
      run.timer=setTimeout(()=>stopStudyRun('Stopped after 12 seconds. Check your loop bounds and reduce large inputs.'),12000)
      out.textContent='Running…'
      return
    }
    const error=data.error||''
    const hint=error.includes('IndentationError')?'Indent the body under each loop, function or condition consistently.':
     error.includes('ZeroDivisionError')?'Inspect the denominator. What input made it zero?':
     error.includes('NameError')?'Check spelling and make sure a name is assigned before use.':
     error.includes('SyntaxError')?'Check quotes, brackets and the end of the line above.':
     error.includes('AssertionError')?'Compare the failed condition with the actual value. Print the arguments and return value before the check.':''
    const result=[data.text?.trimEnd(),data.truncated?'Output limited to 16,000 characters.':'',error,hint,field.value!==source?'Code changed during this run. Run again to update the result.':''].filter(Boolean)
    stopStudyRun(result.join('\n')||'Finished without printed output. Add print(...) to inspect a value.')
    if(field.value===source)showReplay(data,program)
    const rect=out.getBoundingClientRect()
    if(rect.bottom+52>innerHeight && button.getBoundingClientRect().top>=0)out.parentElement.parentElement.scrollIntoView({block:'end'})
  }
  worker.onerror=()=>{if(activeRun===run)stopStudyRun(unavailable)}
  worker.postMessage(program)
}
document.addEventListener('input',e=>{
  if(e.target.id==='study-code'){
    studyDrafts.set(view,e.target.value)
    $('#study-replay').replaceChildren()
  }
})
document.addEventListener('keydown',e=>{
  if(e.target.id==='study-code' && (e.ctrlKey||e.metaKey) && e.key==='Enter'){
    e.preventDefault()
    if(!activeRun)$('[data-study="run"]').click()
  }
})
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-study]')
  if(!b)return
  const field=$('#study-code'),out=$('#study-output'),mode=b.dataset.study
  if(mode==='jump'||mode==='desk'||mode==='claims'){
    const title=$({jump:'.study-editor h2',desk:'.desk-case h2',claims:'.claim-practice h2'}[mode])
    title.tabIndex=-1
    title.focus({preventScroll:true})
    title.scrollIntoView({block:'start'})
    return
  }
  if(mode==='run')return runStudyCode(b,field,out)
  if(mode==='copy'){
    try{await navigator.clipboard.writeText(field.value);notice('Code copied')}
    catch{field.select();notice('Use Ctrl+C or ⌘+C to copy')}
    return
  }
  stopStudyRun('')
  if(mode==='reset'){
    if(field.value!==programFor(find(view))&&!confirm('Discard your edits and restore the starter?'))return
    field.value=programFor(find(view))
    studyDrafts.delete(view)
    out.textContent='Original code restored.'
  }else if(mode==='solution'){
    if(field.value!==programFor(find(view))&&!confirm('Replace the current edits with the reference implementation?'))return
    field.value=exerciseFor(find(view))[6]
    studyDrafts.set(view,field.value)
    out.textContent='Run the tests to check the reference implementation.'
  }
  $('#study-replay').replaceChildren()
  field.focus()
})
