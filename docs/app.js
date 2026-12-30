const modules = [
  ['Foundations of AI','layers-3'],
  ['Mathematics for AI','sigma'],
  ['Data & evaluation','database'],
  ['Classical machine learning','workflow'],
  ['Neural networks','brain-circuit'],
  ['Computer vision','scan-eye'],
  ['Language & transformers','messages-square'],
  ['Generative AI','wand-sparkles'],
  ['LLM applications & alignment','bot'],
  ['Reinforcement learning','gamepad-2'],
  ['AI systems & MLOps','boxes'],
  ['Research & capstone projects','telescope']
].map(([name,icon],i)=>({n:i+1,name,icon,lessons:course[i+1]||[],lab:window.labs?.[i]}))
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const icon=(id,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${icons[id]||''}</svg>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=n=>('0'+n).slice(-2)
const inline=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`]+)`/g,'<code>$1</code>')
const paragraphs=arr=>arr.map(s=>s.startsWith('=')?`<div class="equation">${inline(s.slice(1))}</div>`:`<p>${inline(s)}</p>`).join('')
const label=(name,txt,size)=>`${icon(name,size)}<span>${txt}</span>`
const heading=(name,txt)=>`<span class="eyebrow">${label(name,txt,16)}</span>`
const brand=`<a class="brand" href="#home"><img src="mark.svg" width="36" height="36" alt="">Gradient</a>`
const btn=(id,name,txt,size=20)=>`<button class="square" data-act="${id}" title="${txt}" aria-label="${txt}">${icon(name,size)}</button>`
const dark=()=>document.documentElement.classList.contains('dark')
const read=(key,def)=>{try{return JSON.parse(localStorage.getItem('gradient-'+key))??def}catch{return def}}
const write=(key,x)=>{try{localStorage.setItem('gradient-'+key,JSON.stringify(x))}catch{notice('Browser storage unavailable. Progress lasts until you leave.')}}
const done=new Set(read('done',[])), saved=new Set(read('saved',[])), notes=read('notes',{}),answers=read('answers',{})
const checks=read('steps',{})
registerTracks(modules)
const topics=[]
modules.forEach(m=>{
  m.lessons.forEach((a,i)=>{
    a.id??=`lesson/${m.n}/${i+1}`;a.m=m.n;a.n=i+1
    const lines=a.code?.split('\n').length||0
    a.time=Math.ceil(JSON.stringify(a).split(/\s+/).length/155 + lines/3 + 2) + (a.m===12&&i>=4?45:0)
    if(a.guide)a.time=Math.ceil(JSON.stringify(a).split(/\s+/).length/120)+a.examples.length*4+10
    a.time+=Math.ceil(exerciseFor(a).join(' ').split(/\s+/).length/150)+4
    topics.push(a)
  })
  if(m.build)topics.push(m.build)
  if(m.lab){
    Object.assign(m.lab,{id:'lab/'+m.n,lab:true,m:m.n,time:10})
    topics.push(m.lab)
  }
})
const lessons=topics.filter(t=>!t.lab&&!t.build)
const find=id=>topics.find(t=>t.id===id)
let last=read('last','')
let track=Object.hasOwn(tracks,read('track',''))?read('track',''):find(last)?currentTrack(find(last)):'learn'
let opened=new Set(Object.values(tracks).map(t=>t.start))
if(find(last))opened.add(find(last).m)
const historyByTrack=read('last-per-track',{})
if(find(last))historyByTrack[currentTrack(find(last))]=last
let view='',timer,resourceFilter=0
const main=$('#main'), search=$('#search')
function notice(s){
  clearTimeout(timer);$('#toast').textContent=s;$('#toast').classList.add('show')
  timer=setTimeout(()=>$('#toast').classList.remove('show'),2450)
}
function nav(){
  const links=[['home','Curriculum'],['labs','Labs'],['projects','Projects'],['resources','Resources']]
  const active=view.startsWith('lab')?'labs':view.startsWith('project')?'projects':find(view)?'home':view
  $('#header').innerHTML=`<div class="wrap bar">${brand}
    <nav id="navigation" aria-label="Main">${links.map(([id,title])=>`<a href="#${id}" ${active===id?'aria-current="page"':''}>${title}</a>`).join('')}</nav>
    <div class="tools">
      <button class="search-btn" data-act="search" aria-label="Search courses">${icon('search',17)}<span>Search courses...</span><kbd>${navigator.platform.includes('Mac')?'⌘':'Ctrl'} K</kbd></button>
      <a class="square ${view==='saved'?'selected':''}" href="#saved" title="Bookmarks" aria-label="Bookmarks">${icon('bookmark',20)}</a>
      ${btn('theme',dark()?'sun':'moon','Switch to '+(dark()?'light':'dark')+' mode')}
      ${btn('menu','menu','Toggle navigation',22)}
    </div></div>`
  $('#footer').innerHTML=`${brand}<span>AI for Engineers</span><a href="#resources">Course sources</a><a href="#saved">Bookmarks</a>`
}
function bookmark(a){
  return `<button class="square save" data-save="${a.id}" aria-label="${saved.has(a.id)?'Remove bookmark for':'Bookmark'} ${esc(a.title)}" title="${saved.has(a.id)?'Remove bookmark':'Bookmark'}" aria-pressed="${saved.has(a.id)}">${icon('bookmark',17)}</button>`
}
function item(a,short=false){
 const completed=done.has(a.id)
 return `<div class="item ${a.lab?'lab-row':''} ${completed?'finished':''}"><a href="#${a.id}">
   <span class="status">${completed?icon('circle-check',20):a.lab||a.build?icon(topicIcon(a),19):'<i></i>'}</span>
   ${a.lab||a.build?`<span class="lab-label">${kind(a)}</span>`:`<span class="number">${moduleCode(a.m)}.${a.n}</span>`}
   <span class="row-title">${esc(a.title)}${a.guide&&!short?`<small>${esc(a.subtitle)}</small>`:''}</span>
   ${short?'':`<span class="time">${a.time} min</span>`}
   </a>${short?'':bookmark(a)}</div>`
}
const moduleIcon=m=>`<span class="module-icon tone${(m.n-1)%6}">${icon(m.icon,24)}</span>`
const moduleName=m=>`<span><span class="overline">${moduleLabel(m)}</span><strong>${m.name}</strong></span>`
function mod(m){
  const isOpen=opened.has(m.n)
  const num=m.lessons.filter(a=>done.has(a.id)).length
  return `<section class="panel mod" id="module-${m.n}">
    <h3><button data-mod="${m.n}" aria-expanded="${isOpen}" aria-controls="list-${m.n}">${moduleIcon(m)}${moduleName(m)}
      <span class="submeta">${num?num+' / ':''}${m.lessons.length} ${m.lessons[0].guide?'guides':'lessons'}${m.lab?'<span>•</span>1 lab':m.build?'<span>•</span>1 project':''}</span>${icon('chevron-down',19)}</button></h3>
    <div class="rows" id="list-${m.n}" ${isOpen?'':'hidden'}>${m.lessons.map(a=>item(a)).join('')}${m.lab?item(m.lab):m.build?item(m.build):''}</div></section>`
}
function progress(){
  const all=trackTopics(),units=all.filter(a=>!a.lab&&!a.build),labs=all.filter(a=>a.lab),projects=all.filter(a=>a.build)
  const count=list=>list.filter(a=>done.has(a.id)).length
  const pct=Math.round(count(all)/all.length*100)
  const row=(arr,symbol,title)=>`<span>${icon(symbol,17)}<b>${count(arr)} / ${arr.length}</b> ${title}${arr.length===1?'':'s'}</span>`
  return `<section class="panel progress"><h3>${tracks[track].name} progress</h3><div class="meter">
    <div class="ring" style="--pct:${pct}%"><b>${pct}%</b></div>
    <div class="stats">${row(units,'book-open',track==='learn'?'topic':'guide')}
    ${row(labs,'flask-conical','lab')}${row(projects,'square-code','project')}</div>
  </div></section>`
}
function nextTopic(){
  const list=trackTopics(),a=find(historyByTrack[track])
  if(a&&list.includes(a)&&!done.has(a.id))return a
  return list.slice(list.indexOf(a)+1).find(t=>!done.has(t.id))||list.find(t=>!done.has(t.id))||list[0]
}
function home(){
  const a=nextTopic(),t=tracks[track],list=trackTopics(),core=track==='learn'
  const status=list.every(x=>done.has(x.id))?'Review track':historyByTrack[track]||list.some(x=>done.has(x.id))?'Continue learning':'Start learning'
  return `<section class="hero">
    <canvas id="terrain" aria-hidden="true"></canvas>
    <div class="hero-inner">
      ${heading('chart-no-axes-column-increasing',t.level)}
      <h1>${t.title}</h1>
      <p>${t.lead}</p>
      <div class="facts">${[[list.filter(x=>!x.lab&&!x.build),'book-open',core?'topic':'guide'],[list.filter(x=>x.lab),'flask-conical','lab'],[list.filter(x=>x.build),'square-code','project']].map(([items,symbol,title])=>`<span>${label(symbol,items.length+' '+title+(items.length===1?'':'s'),17)}</span>`).join('')}</div>
      <a class="primary start" href="#${a.id}">${label('play',status,17)}</a>
    </div>
  </section>
  ${trackSwitch()}
  <div class="dashboard"><section class="syllabus">
    <div class="section-head"><h2>Curriculum</h2><div class="curriculum-tools"><a href="#module-${trackModules().find(m=>m.code).n}">Advanced<span> topics</span></a><button data-act="expand">${expandText()}</button></div></div>
    ${trackModules().filter(m=>!m.code).map(mod).join('')}
    <div class="section-head extensions"><h2>Advanced topics</h2></div>
    ${trackModules().filter(m=>m.code).map(mod).join('')}
  </section><aside class="sidebar">${progress()}${featured()}${deskIndex()}</aside></div>`
}
function expandText(){
 const all=trackModules().every(m=>opened.has(m.n))
 return label(all?'chevrons-down-up':'chevrons-up-down',all?'Collapse all':'Expand all',16)
}
function toggleModule(n,b){
 const button=$('[data-mod="'+n+'"]')
 if(b)opened.add(n);else opened.delete(n)
 button.setAttribute('aria-expanded',b)
 $('#list-'+n).hidden=!b
 $('[data-act="expand"]').innerHTML=expandText()
}
function crumb(a){
 return `<div class="crumb"><a href="#${a.lab?'labs':a.build?'projects':track}">${a.lab?'Labs':a.build?'Projects':tracks[track].name}</a>${icon('chevron-right',15)}<a href="#module-${a.m}">${modules[a.m-1].name}</a>${bookmark(a)}</div>`
}
function side(a){
 const m=modules[a.m-1]
 return `<aside class="study-side"><div class="panel outline"><div class="outline-head">${moduleIcon(m)}${moduleName(m)}</div>
 ${topics.filter(t=>t.m===a.m).map(t=>`<a href="#${t.id}" class="${t===a?'selected':''}">${done.has(t.id)?icon('circle-check',16):t.lab||t.build?icon(topicIcon(t),16):`<span>${moduleCode(t.m)}.${t.n}</span>`}${esc(t.title)}</a>`).join('')}</div>
 <div class="panel notes"><h3>${label('notebook-text','My notes')}</h3><textarea aria-label="Personal notes for this topic" placeholder="Write a note…" rows="4">${esc(notes[a.id]||'')}</textarea><small>Saved in this browser</small></div></aside>`
}
function complete(a){
 const list=trackTopics(),i=list.indexOf(a),b=list[i+1]
 return `<div class="complete-bar">
  <button class="secondary" data-act="finish" aria-pressed="${done.has(a.id)}">${label(done.has(a.id)?'circle-check':'circle',done.has(a.id)?'Completed':'Mark complete')}</button>
  <a class="primary" data-next="${a.id}" href="#${b?.id||track}">${b?done.has(a.id)?'Next '+kind(b).toLowerCase():'Complete & continue':'Finish track'}</a>
 </div>${b?`<p class="up-next">Up next · ${esc(b.title)}</p>`:''}`
}
const ref=([title,url,author])=>`<a class="reference" href="${esc(url)}" rel="noreferrer">${icon('book-open',19)}<span><strong>${esc(title)}</strong><small>${esc(author)}</small></span>${icon('external-link',16)}</a>`
const notebook=m=>`<a class="notebook" href="notebooks/gradient-${pad(m)}.ipynb" download title="Download all lessons in module ${m} as a Jupyter notebook">${label('download','Module notebook',16)}</a>`
function quiz(a){
 const [question,options,correct,why]=a.quiz,pick=answers[a.id]
 return `<h3>${label('circle-help','Knowledge check',20)}</h3><p>${inline(question)}</p>
  ${options.map((o,j)=>`<button class="option ${pick===j?pick===correct?'good':'wrong':''}" aria-pressed="${pick===j}" data-option="${j}"><b>${'ABCD'[j]}</b><span>${inline(o)}</span></button>`).join('')}
  ${pick==null?'':`<p class="feedback"><b>${pick===correct?'Correct.':'Look at the deciding detail.'}</b> ${inline(why)}</p>${pick!==correct?`<details class="study-answer"><summary>Show the answer</summary><p>${inline(options[correct])}</p></details>`:''}`}`
}
function lesson(a){
 const lab=modules[a.m-1].lab
 return `${crumb(a)}<div class="study"><article>
  ${heading('book-open',`Lesson ${moduleCode(a.m)}.${a.n} · ${a.time} min`)}
  <h1>${esc(a.title)}</h1><p class="intro">${inline(a.intro)}</p>
  ${readingHelp(a)}
  ${a.sections.map(([title,...rest])=>`<h2>${inline(title)}</h2>${paragraphs(rest)}`).join('')}
  ${a.deep?`<details class="deep"><summary>Deep dive · ${inline(a.deep[0])}</summary>${paragraphs(a.deep.slice(1))}</details>`:''}
  <h2>Worked examples</h2>
  ${a.examples.map(([title,...rest])=>`<section class="worked"><h3>${inline(title)}</h3>${paragraphs(rest)}</section>`).join('')}
  ${claimExercise(a.audit)}
  ${practiceEditor(a)}
  ${exerciseFor(a)[4]?`<details class="study-extra"><summary>Optional implementation with PyTorch</summary>${codePanel('Python with PyTorch',a.code)}</details>`:''}
  ${lab?.lesson===a.n?`<a class="lab-callout panel" href="#${lab.id}">${icon('flask-conical',22)}<span><small>Interactive lab</small><strong>${lab.title}</strong></span></a>`:''}
  <section class="practice"><h3>${label('pencil','Try it yourself')}</h3><p>${inline(a.task)}</p><details><summary>Worked solution</summary><p>${inline(a.solution)}</p></details></section>
  <section class="panel quiz" aria-live="polite">${quiz(a)}</section>
  ${exploreNext(a)}
  ${studySources(a.refs)}
  <div id="completion">${complete(a)}</div>
  </article>${side(a)}</div>`
}
function pageTitle(title,desc){
 return `<div class="page-title"><h1>${title}</h1><p>${desc}</p></div>`
}
function labListing(){
 return pageTitle('Interactive labs','Change the inputs, test a prediction, and inspect the result. Each lab runs in your browser.')+`<div class="lab-grid">${modules.filter(m=>m.lab).map(m=>`<a class="panel lab-card" href="#lab/${m.n}"><div>${moduleIcon(m)}<small>${moduleLabel(m)}</small>${done.has(m.lab.id)?icon('circle-check'):''}</div><h2>${m.lab.title}</h2><p>${m.lab.desc}</p></a>`).join('')}</div>`
}
function bookmarks(){
 const items=[...saved].reverse().map(find).filter(Boolean)
 const withNotes=topics.filter(t=>notes[t.id]?.trim())
 return pageTitle('Bookmarks','Saved topics and personal notes from all three tracks stay in this browser.')+
 (items.length?`<div class="panel rows">${items.map(a=>item(a)).join('')}</div>`:`<div class="panel empty">${icon('bookmark',31)}<h2>No bookmarks yet</h2><p>Use the bookmark icon beside any lesson, guide, lab or project to save it here.</p><a class="primary" href="#home">Browse curriculum</a></div>`)+
 (withNotes.length?`<h2 class="notes-title">My notes</h2>${withNotes.map(a=>`<a href="#${a.id}" class="panel note-card"><h3>${esc(a.title)}</h3><p>${esc(notes[a.id])}</p></a>`).join('')}`:'')
}
const courses=[
 ['Introduction to Artificial Intelligence','https://inst.eecs.berkeley.edu/~cs188/textbook/','UC Berkeley · Agents, search and reasoning'],
 ['Machine Learning Specialization','https://www.deeplearning.ai/specializations/machine-learning','DeepLearning.AI & Stanford Online · Learning algorithms'],
 ['Machine Learning Crash Course','https://developers.google.com/machine-learning/crash-course/exercises','Google · Interactive exercises and evaluation'],
 ['CS229 Machine Learning','https://cs229.stanford.edu/','Stanford · Statistical foundations'],
 ['Practical Deep Learning for Coders','https://course.fast.ai/','fast.ai · Model building and deployment'],
 ['Dive into Deep Learning','https://d2l.ai/','Zhang et al. · Mathematics and code'],
 ['LLM Course','https://huggingface.co/learn/llm-course/chapter1/1','Hugging Face · Transformers and language models'],
 ['Language Modeling from Scratch','https://cs336.stanford.edu/','Stanford CS336 · Modern language model training'],
 ['Audio Course','https://huggingface.co/learn/audio-course/en/chapter1/introduction','Hugging Face · Audio and speech recognition'],
 ['AI Agents Course','https://huggingface.co/learn/agents-course/en/unit0/introduction','Hugging Face · Tool use and agent evaluation'],
 ['Applied machine learning','https://scikit-learn.org/stable/user_guide.html','scikit-learn · Preprocessing, model selection and calibration'],
 ['Full Stack Deep Learning','https://fullstackdeeplearning.com/course/2022/','The Full Stack · Production systems']
]
function resourceBody(){
 if(resourceFilter>12){
   const m=modules[resourceFilter-1]
   return `<h2>${esc(m.name)}</h2><p>${tracks[m.track].name} · Sources by guide</p>`+m.lessons.map(a=>`<h3><a href="#${a.id}">${moduleCode(a.m)}.${a.n} · ${esc(a.title)}</a></h3>${a.refs.map(ref).join('')}`).join('')
 }
 if(!resourceFilter)return `<h2>Course guides</h2><p>These courses and open books informed the curriculum. Explore the original papers in Learn AI or select a module from Use AI and Build AI for tool documentation.</p>${courses.map(ref).join('')}<h3>Run the examples</h3><p>Each lesson, tool guide and guided project has an editable Python exercise. Press Run in the topic to practice here. For optional local work, the 12 core modules also include Jupyter notebooks. Lesson 5.6 has a browser training loop and a separate PyTorch version.</p>${ref(['Working with notebooks','https://jupyter-notebook.readthedocs.io/en/stable/notebook.html','Project Jupyter · Getting started'])}`
 return `<h2>${modules[resourceFilter-1].name}</h2><p>Run the exercises directly in each lesson. The module notebook is also available for local practice.${resourceFilter===5?' The notebook version of 5.6 requires PyTorch.':''}</p>${notebook(resourceFilter)}`+modules[resourceFilter-1].lessons.map(a=>`<h3><a href="#${a.id}">${moduleCode(a.m)}.${a.n} · ${esc(a.title)}</a></h3>${a.refs.map(ref).join('')}`).join('')
}
function resources(){
 const ordered=[{n:0,name:'Course guides'},...Object.keys(tracks).flatMap(key=>modules.filter(m=>m.track===key))]
 return pageTitle('Resources','Explore the reading behind each lesson, from introductory textbooks to original research.')+
 `<div class="resources"><div class="panel filters">${ordered.map(({name:title,n:i})=>`${[1,13,18].includes(i)?`<b>${tracks[modules[i-1].track].name}</b>`:''}<button data-filter="${i}" aria-pressed="${resourceFilter===i}">${title}</button>`).join('')}</div>
 <span class="selectbox mobile-filter"><select aria-label="Choose a module" id="mobile-select">${ordered.map(({name:title,n:i})=>`<option value="${i}" ${resourceFilter===i?'selected':''}>${title}</option>`).join('')}</select>${icon('chevron-down',18)}</span>
 <section id="references">${resourceBody()}</section></div>`
}
function openSearch(){
 search.innerHTML=`<div class="search-head">${icon('search',21)}<input placeholder="Search tools, lessons, and projects" aria-label="Search tools, lessons, and projects" type="search">${btn('close','x','Close search')}</div><div id="results"></div>`
 search.showModal()
 const input=$('#search input')
 input.focus();input.oninput=()=>results(input.value.trim());results('')
}
function results(q){
 const words=q.toLowerCase().split(/\s+/)
 const score=a=>{
  const name=a.title.toLowerCase(),description=(a.subtitle||a.desc||a.intro).toLowerCase()
  const index=(JSON.stringify(a)+' '+modules[a.m-1].name+' '+(exerciseFor(a)||[]).join(' ')+' '+keyDefinitions[a.id].flat().join(' ')).toLowerCase()
  if(!words.every(w=>index.includes(w)))return 0
  return (a.slug===q.toLowerCase()?120:name.startsWith(q.toLowerCase())?80:0)+words.reduce((r,w)=>r+(name.includes(w)?10:description.includes(w)?3:1),0)
 }
 const list=q?topics.map(t=>[t,score(t)]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]):[topics[0],find('guide/mcp'),find('guide/n8n'),find('project/rag'),find('lab/5')].filter(Boolean)
 const count=list.length+(list.length===1?' result':' results')
 $('#results').innerHTML=`<small>${q?count:'Suggested topics'}</small>${list.map(a=>`<a href="#${a.id}">${icon(topicIcon(a))}<span>${esc(a.title)}<small>${tracks[currentTrack(a)].name+' · '+kind(a)} · ${modules[a.m-1].name}</small></span></a>`).join('')||'<p>Try a related concept or a shorter phrase.</p>'}`
}
function render(){
 stopStudyRun('Stopped when you left the exercise.')
 const hash=location.hash.slice(1),a=find(hash)
 if(hash==='main'&&main.childElementCount){main.focus();return}
 let anchor=hash.startsWith('module-')?Number(hash.slice(7)):0
 if(!Number.isInteger(anchor)||anchor<1||anchor>modules.length)anchor=0
 if(anchor)opened.add(anchor)
 if(a)track=currentTrack(a)
 else if(anchor)track=modules[anchor-1].track
 else if(Object.hasOwn(tracks,hash))track=hash
 write('track',track)
 view=a?hash:['labs','projects','saved','resources'].includes(hash)?hash:'home'
 if(a){opened.add(a.m);last=a.id;write('last',last);historyByTrack[track]=a.id;write('last-per-track',historyByTrack)}
 nav()
 main.innerHTML=a?a.lab?labPage(a):a.guide?guidePage(a):a.build?projectPage(a):lesson(a):view==='projects'?projectListing():view==='labs'?labListing():view==='resources'?resources():view==='saved'?bookmarks():home()
 document.title=(main.querySelector('h1')?.textContent||'AI for Engineers')+' · Gradient'
 if(view==='home')landscape()
 if(a?.lab)initLab(a)
 if(a){defineInPlace(main.querySelector('article'));initDesk(a)}
 main.focus({preventScroll:true});window.scrollTo(0,0)
 if(anchor>=1&&anchor<=modules.length)$('#module-'+anchor)?.scrollIntoView()
}
function setDone(id,b){
 b?done.add(id):done.delete(id);write('done',[...done])
}
async function copyCode(b){
 const s=b.closest('.code').querySelector('pre code').textContent
 try{await navigator.clipboard.writeText(s)}
 catch{
 const tmp=document.createElement('textarea');tmp.value=s;document.body.append(tmp);tmp.select()
 const copied=document.execCommand('copy');tmp.remove();if(!copied){notice('Select the code to copy it.');return}
 }
 b.innerHTML=label('check','Copied',15)
 setTimeout(()=>b.innerHTML=label('copy','Copy',15),1800)
}
document.addEventListener('click',e=>{
 const el=e.target.closest('button,a')
 if(search.open&&(el?.closest('#results')||e.target===search))search.close()
 if(!el)return
 const {act,mod,save,option,next,filter}=el.dataset
 if(next)setDone(next,true)
 if(el.getAttribute('href')===location.hash&&location.hash)render()
 if(mod)toggleModule(+mod,!opened.has(+mod))
 if(save){
   if(saved.has(save))saved.delete(save);else saved.add(save)
   write('saved',[...saved]);notice(saved.has(save)?'Bookmark added':'Bookmark removed')
   if(view==='saved')main.innerHTML=bookmarks();else el.outerHTML=bookmark(find(save))
 }
 if(option!==undefined){
   answers[view]=+option;write('answers',answers)
   $('.quiz').innerHTML=quiz(find(view));$('[data-option="'+option+'"]').focus({preventScroll:true})
 }
 if(filter!==undefined){
   resourceFilter=+filter
   $('#mobile-select').value=filter
   $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b===el))
   $('#references').innerHTML=resourceBody()
 }
 switch(act){
 case 'theme':
   document.documentElement.classList.toggle('dark')
   try{localStorage.setItem('gradient-theme',dark()?'dark':'light')}catch{}
   nav();landscape();break
 case 'expand':{let expand=trackModules().some(m=>!opened.has(m.n));trackModules().forEach(m=>toggleModule(m.n,expand));break}
 case 'menu':$('#navigation').classList.toggle('open');break
 case 'search':openSearch();break
 case 'close':search.close();break
 case 'copy':copyCode(el);break
 case 'finish':
    setDone(view,!done.has(view));$('#completion').innerHTML=complete(find(view))
    if($('.study-side'))$('.study-side').outerHTML=side(find(view))
    notice(done.has(view)?'Progress saved':'Marked incomplete');break
 }
})
document.addEventListener('input',e=>{
 if(e.target.matches('.notes textarea')){notes[view]=e.target.value;write('notes',notes)}
 if(e.target.matches('#mobile-select'))$('[data-filter="'+e.target.value+'"]').click()
})
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!search.open)openSearch()}
 if(e.key==='Escape')$('#navigation')?.classList.remove('open')
 if(!search.open)return
 if(e.key==='Enter'&&e.target.matches('input'))$('#results a')?.click()
 if(['ArrowDown','ArrowUp'].includes(e.key)){
   e.preventDefault();const list=[$('#search input'),...$$('#results a')],i=list.indexOf(document.activeElement)
   list[Math.max(0,Math.min(list.length-1,i+(e.key==='ArrowDown'?1:-1)))].focus()
 }
})
window.addEventListener('hashchange',render)
render()
