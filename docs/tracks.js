// Public route names and the original 12 numeric modules stay stable across releases.
const tracks = {
 learn:{name:"Learn AI",icon:"graduation-cap",tag:"Foundations & theory",title:"AI for Engineers",lead:"Understand how AI works, use it in your daily workflow, and build systems ready for production.",level:"Beginner to expert",start:1},
 use:{name:"Use AI",icon:"zap",tag:"Tools & automation",title:"Use AI at work",lead:"Pair with coding assistants, connect tools through MCP, and automate testing with n8n.",level:"Developer workflows",start:13,feature:"mcp"},
 build:{name:"Build AI",icon:"code-xml",tag:"Applications & systems",title:"Build AI systems",lead:"Turn model calls into applications with retrieval, agents, evaluations, and production monitoring.",level:"Applied engineering",start:18,feature:"rag"}
}
const pathways = [
 ['AI coding assistants','square-code','cursor claude-code codex copilot windsurf','review'],
 ['Model Context Protocol (MCP)','puzzle','mcp mcp-clients mcp-tools mcp-resources mcp-auth mcp-server','mcp'],
 ['Workflow automation','workflow','webhooks n8n make zapier','testing'],
 ['Local models & inference','terminal','ollama lm-studio llama-cpp vllm','local'],
 ['AI security & guardrails','eye','prompt-injection access-control guardrails sandboxing'],
 ['Language model APIs','braces','openai anthropic gemini openrouter'],
 ['AI application development','layout-grid','vercel-ai streamlit gradio'],
 ['Agent frameworks','bot','langchain langgraph crewai autogen openai-agents'],
 ['Multi-agent systems','network','a2a orchestration agent-memory approvals','agents'],
 ['Vector search & databases','database','faiss chroma pgvector qdrant weaviate pinecone'],
 ['Retrieval-augmented generation','library','embeddings chunking llamaindex reranking graphrag','rag'],
 ['AI testing & evaluation','test-tubes','ragas deepeval promptfoo'],
 ['Observability & experiments','chart-spline','langsmith langfuse phoenix mlflow wandb'],
 ['Model development','brain-circuit','hugging-face pytorch tensorflow unsloth'],
 ['AI infrastructure & cost','cpu','gpu cuda inference cost'],
 ['Deployment & operations','rocket','fastapi docker bentoml kubernetes','deploy']
]
function registerTracks(modules){
 for(const m of modules)m.track='learn'
 const core=pathways.map((entry,index)=>[index+13<tracks.build.start?'use':'build',null,...entry])
 for(const [track,code,name,icon,keys,key] of [...core,...extensions]){
   const n=modules.length+1
   const lessons=keys.split(' ').map(slug=>{
     const entry=window.guides[slug]
     if(!entry)throw Error('Missing guide '+slug)
     return {...entry,guide:true,id:'guide/'+slug,slug}
   })
   const build=key?{...window.projects[key],build:true,slug:key,id:'project/'+key,m:n}:null
   modules.push({n,name,icon,track,lessons,build,code,lab:extraLabs[code]})
 }
}
const moduleCode=m=>modules[m-1].code||m
const moduleLabel=m=>m.code?'Extension '+m.code:'Module '+pad(m.n)
const kind=a=>a.lab?'Lab':a.build?'Project':a.guide?'Guide':'Lesson'
const topicIcon=a=>a.lab?'flask-conical':a.build?'square-code':a.guide?'book-open-text':'book-open'
const currentTrack=a=>modules[a.m-1].track
const trackModules=()=>modules.filter(m=>m.track===track)
const trackTopics=()=>topics.filter(a=>currentTrack(a)===track)
const trackLink=m=>'#'+m.track
function trackSwitch(){
 return `<div class="track-switch" role="navigation" aria-label="Learning tracks">${Object.entries(tracks).map(([key,t])=>`<a href="#${key}" class="track-link" ${key===track?'aria-current="page"':''}>
 <span class="track-icon">${icon(t.icon,23)}</span><span><b>${t.name}</b><small>${t.tag}</small></span>
 </a>`).join('')}</div>`
}
function featured(){
 if(track==='learn')return `<section class="panel featured">
   <div class="feature-head">${heading('flask-conical','Featured lab')}</div>
   <a href="#lab/5" class="visual" aria-label="Open neural network lab">${neuralArt()}</a>
   <div class="feature-text"><h3>Neural network playground</h3><p>Change the layers and see how a network learns a decision boundary.</p>
   <a class="secondary" href="#lab/5">${label('flask-conical','Open lab',17)}</a></div>
 </section>`
 const a=find('project/'+tracks[track].feature)
 return `<section class="panel featured"><div class="feature-head">${heading('square-code','Featured project')}</div>
 <a class="visual sequence" href="#${a.id}" aria-label="${esc(a.title)}">${['terminal',track==='use'?'puzzle':'database','bot'].map(name=>`<span>${icon(name,23)}</span>`).join('')}</a>
 <div class="feature-text"><h3>${esc(a.title)}</h3><p>${esc(a.subtitle)}</p><a class="secondary" href="#${a.id}">${label('square-code','Open project',17)}</a></div></section>`
}
function codePanel(lang,code){
 return `<div class="code"><div>${label('terminal',esc(lang),17)}<button data-act="copy">${label('copy','Copy',15)}</button></div><pre tabindex="0"><code>${esc(code)}</code></pre></div>`
}
function diagram(flow){
 return `<ol class="diagram" aria-label="How data flows through the system">${flow.map((t,i)=>`<li>${i?icon('chevron-right',17):''}<span>${esc(t)}</span></li>`).join('')}</ol>`
}
function checklist(p,a){
 return `<section class="practice project-steps"><div>${heading('list-checks','Hands-on project')}<h2>${esc(p.title)}</h2></div>
 ${p.steps.map((step,i)=>`<label><input type="checkbox" data-step="${i}" ${checks[a.id]?.[i]?'checked':''}><span>${inline(step)}</span></label>`).join('')}
 <p><strong>Acceptance test</strong> ${inline(p.check)}</p></section>`
}
function guidePage(a){
 const build=modules[a.m-1].build
 return `${crumb(a)}<div class="study"><article class="guide">
  ${heading('book-open-text',`Guide ${moduleCode(a.m)}.${a.n} · ${a.time} min`)}
  <h1>${esc(a.title)}</h1><p class="intro">${inline(a.intro)}</p>
  ${diagram(a.flow)}
  ${readingHelp(a)}
  <h2>How it works</h2>${paragraphs(a.mechanics)}
  ${practiceEditor(a)}
  <details class="study-extra"><summary>Optional tool setup and ${a.examples.length} worked examples</summary>
  <h2>Set up your workspace</h2><ol class="setup">${a.setup.map(s=>`<li>${inline(s)}</li>`).join('')}</ol>
  <h2>Worked examples</h2>
  ${a.examples.map(ex=>`<section class="example"><h3>${inline(ex.title)}</h3><p>${inline(ex.body)}</p>${codePanel(ex.lang,ex.code)}<p class="expect">${icon('circle-check',19)}<span>${inline(ex.result)}</span></p></section>`).join('')}
  ${checklist(a.project,a)}</details>
  <h2>Engineering decisions</h2>
  ${[['When to choose it',a.compare],['Costs and limits',a.cost],['Troubleshooting',a.pitfall]].map(([title,t])=>`<section class="decision"><h3>${title}</h3><p>${inline(t)}</p></section>`).join('')}
  <section class="panel quiz" aria-live="polite">${quiz(a)}</section>
  ${exploreNext(a)}
  ${build?`<a class="lab-callout panel" href="#${build.id}">${icon('square-code',22)}<span><small>Guided project</small><strong>${esc(build.title)}</strong></span></a>`:''}
  ${studySources(a.refs)}
  <div id="completion">${complete(a)}</div>
 </article>${side(a)}</div>`
}
function projectListing(){
 const list=Object.keys(tracks).flatMap(key=>topics.filter(a=>currentTrack(a)===key&&(a.build||a.m===12&&a.n>=5)))
 return pageTitle('Hands-on projects','Choose a project to practice across tools. Edit the starter and run checks directly in each guided project. The two research capstones include data and runnable examples. Downloads are optional.')+
 `<div class="lab-grid">${list.map(a=>`<a class="panel lab-card" href="#${a.id}"><div>${moduleIcon(modules[a.m-1])}<small>${tracks[currentTrack(a)].name} · ${a.time} min</small>${done.has(a.id)?icon('circle-check'):''}</div><h2>${esc(a.title.replace('Capstone project · ',''))}</h2><p>${esc(a.subtitle||a.intro)}</p></a>`).join('')}</div>`
}
function projectPage(a){
 const related=a.related.map(slug=>find('guide/'+slug))
 return `${crumb(a)}<div class="study"><article class="guide">
  ${heading('square-code',`Guided project · ${a.time} min`)}
  <h1>${esc(a.title)}</h1><p class="intro">${inline(a.intro)}</p>
  ${diagram(a.flow)}${readingHelp(a)}
  <p class="study-note">Start with a small working part of the project. The starter deliberately fails a check. Edit the code and run the tests until they all pass. The full integration is available below.</p>
  ${practiceEditor(a)}
  <details class="study-extra"><summary>Full project with downloadable starter and setup</summary>
  <a class="primary" href="starters/${a.file}" download>${label('download','Download '+a.file,17)}</a>
  <h2>Before you start</h2>${paragraphs(a.setup)}
  <div class="panel rows">${related.map(t=>item(t)).join('')}</div>
  <h2>Run the starter</h2>${codePanel(a.lang,a.code)}
  <p class="expect">${icon('circle-check',19)}<span>${inline(a.expect)}</span></p>
  ${checklist(a.project,a)}
  <h2>Test your work</h2>${a.cases.map(([title,body])=>`<section class="worked"><h3>${esc(title)}</h3><p>${inline(body)}</p></section>`).join('')}
  <details class="deep"><summary>Compare with a reference approach</summary>${paragraphs(a.solution)}</details>
  </details>${studySources((a.refs||[]).concat(related.map(t=>t.refs[0])))}
  <div id="completion">${complete(a)}</div></article>${side(a)}</div>`
}
document.addEventListener('change',e=>{
 if(!e.target.matches('[data-step]'))return
 const flags=checks[view]??=[]
 flags[Number(e.target.dataset.step)]=e.target.checked
 write('steps',checks)
})
