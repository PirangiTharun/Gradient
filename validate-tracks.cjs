/* Run the same scripts in the same order as index.html, without a network or browser. */
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const read = name => fs.readFileSync(path.join(__dirname, 'docs', name), 'utf8')
const elements = new Map()
const stub = selector => {
  if (selector === '#terrain') return null
  if (!elements.has(selector)) elements.set(selector, {
    innerHTML: '', focus(){}, querySelector(){return null}, scrollIntoView(){}
  })
  return elements.get(selector)
}
const state = new Map()
const context = vm.createContext({
  course: {}, guides: {}, navigator:{platform:'Win32'}, location:{hash:''},
  document:{
    documentElement:{classList:{contains(){return false}}},
    querySelector:stub, querySelectorAll(){return []}, addEventListener(){}
  },
  localStorage:{getItem:k=>state.get(k), setItem:(k,v)=>state.set(k,v)},
  addEventListener(){}, scrollTo(){}
})
context.window = context
const run = code => vm.runInContext(code, context)
for (const [,src] of read('index.html').matchAll(/<script defer src="([^"]+)"/g)) {
  vm.runInContext(read(src.split('?')[0]),context,{filename:src})
}
// The independent lab test covers interactive updates. Here test routing and markup.
run('landscape = () => {}; initLab = () => {}')
const topics = run('topics')
const ids = new Set(topics.map(t=>t.id))
assert.equal(ids.size, topics.length)
const moduleCount=run('modules.length')
assert.equal(moduleCount,34)
assert.equal(topics.length,194)
const definitions=run('keyDefinitions')
assert.deepEqual(Object.keys(definitions).sort(),[...ids].sort())
const audit=topics.find(t=>t.id==='lesson/9/7').audit
assert.deepEqual(Array.from(audit.claims,x=>x[1]),[0,1,2,0])
assert.ok(audit.source && audit.response && audit.revision)
const guides = topics.filter(t=>t.guide)
const projects = topics.filter(t=>t.build)
assert.equal(guides.length,96)
assert.equal(guides.length,Object.keys(context.guides).length)
assert.equal(projects.length,10)
assert.equal(projects.length,Object.keys(context.projects).length)
const refs = []
for(const t of [...guides,...projects]) {
  for(const key of ['title','intro','subtitle','code','expect','lang']) {
    if (t.build || ['title','intro','subtitle'].includes(key)) assert.ok(t[key]?.trim(),t.id+' '+key)
  }
  assert.equal(t.flow.length,4,t.id)
  assert.ok(t.setup.length>=2 && t.project.steps.length>=3 && t.project.check,t.id)
  if(t.build){
    assert.ok(t.solution.length && t.cases.length>=2 && read('starters/'+t.file).length,t.id)
    for (const slug of t.related) assert.ok(ids.has('guide/'+slug),slug)
  } else {
    assert.ok(t.mechanics.length>=2 && t.pitfall && t.compare && t.cost,t.id)
    assert.ok(t.examples.length>=2,t.id)
    for(const item of t.examples) for(const key of ['title','body','lang','code','result']) assert.ok(item[key]?.trim(),t.id+' '+key)
    const [q,opts,idx,why] = t.quiz
    assert.ok(q && opts.length>=3 && Number.isInteger(idx) && opts[idx] && why,t.id)
    assert.ok(t.refs.length>=2,t.id)
    refs.push(...t.refs)
  }
  for (const [title,url,author] of t.refs) assert.ok(title && author && new URL(url).protocol==='https:',t.id)
}
const routes=['learn','use','build','home','projects','labs','saved','resources',...ids]
const anchors=Array.from({length:moduleCount},(_,i)=>'module-'+(i+1))
const paths=new Set([...routes,...anchors])
for(const id of paths) {
  context.location.hash = '#'+id
  run('render()')
  const html = stub('#main').innerHTML
  assert.ok(html.includes('<h1>') && !html.includes('>undefined<'),id)
  assert.ok(!/<svg aria-hidden="true"[^>]*><\/svg>/.test(html),'missing icon on '+id)
  for (const [,href] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(paths.has(href),id+' links to '+href)
  if(ids.has(id))assert.equal(run('view'),id)
  if(ids.has(id)){
    const topic=topics.find(t=>t.id===id)
    assert.ok(html.includes('class="lesson-definitions"') && html.includes('>Key definitions</h2>'),id)
    assert.equal(new Set(definitions[id].map(([name])=>name)).size,2,id)
    for(const [name,body] of definitions[id]){
      assert.ok(name.trim() && body.length>=40,id+' '+name)
      assert.ok(html.includes('<dt>'+run('esc')(name)+'</dt><dd>'+run('inline')(body)+'</dd>'),id)
    }
    if(topic.audit)assert.equal(html.split('data-claim="').length-1,12)
    assert.ok(html.includes('class="study-help"') && html.includes('class="study-sources"'),id)
    assert.ok(!html.includes('target="_blank"'),id+' should not open another tab')
    if(topic.lab){
      assert.ok(html.includes('Load run A') && html.includes('Load run B'),id)
      for(const settings of run('labPairs')[topic.m].slice(0,2)){
        assert.equal(settings.length,topic.controls.length)
        settings.forEach((x,i)=>{
          const [,lo,hi,step]=topic.controls[i]
          if(Array.isArray(lo))assert.ok(Number.isInteger(x)&&lo[x]!=null,id)
          else assert.ok(x>=lo && x<=hi && Math.abs(Math.round((x-lo)/step)-(x-lo)/step)<1e-6,id)
        })
        const [,values]=topic.run(settings)
        assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(values)),id)
      }
    }else{
      assert.equal(html.split('id="study-code"').length,2,id)
      assert.ok(html.includes('data-study="run"') && html.includes(topic.build?'Compare your implementation':'Check your reasoning'),id)
    }
  }
  if(['use','build','learn'].includes(id)) assert.equal(run('track'),id)
}
for(let i=0;i<=moduleCount;i++) assert.ok(run('resourceFilter='+i+';resourceBody()').includes('class="reference"'))
assert.equal(run('Object.keys(moduleStudy).length'),moduleCount)
run('results("hallucinations")')
assert.ok(stub('#results').innerHTML.includes('href="#lesson/9/7"'))
assert.equal(run('trainDesk(1).weights.get("build")'),.1875)
const stage=run('trainDesk(40)')
for(const [s,intended] of [['build failed','build support'],['refund invoice','billing'],['printer offline','manual review']]){
  const {matched,prob}=stage.inspect(s)
  assert.equal(run('deskRoute')(prob,matched),intended)
}
const workflow=run('deskWorkflow')
assert.match(workflow(43,true,true).at(-1)[1],/4 failed rows\. 1 review draft\./)
assert.match(workflow(43,false,true).at(-1)[1],/permission missing/)
assert.match(workflow(99,true,false).at(-1)[1],/No matching fixture/)
const searchManual=run('deskSearch')
assert.match(searchManual('how many retries for a failed build','all',2)[2][1],/one retry/)
assert.match(searchManual('how many retries for a failed build','v2',2)[2][1],/three retries/)
assert.match(searchManual('invoice price','v2',2)[2][1],/cannot answer/)
for(const [source,guide] of Object.entries(run('furtherStudy'))){
  assert.ok(ids.has(source) && ids.has('guide/'+guide),source+' to '+guide)
}
const labs=topics.filter(t=>t.lab)
assert.equal(labs.length,15)
let extensionScenarios=0
for (const lab of labs.filter(t=>t.m>28)) {
  const values=lab.controls.map(([,min,max,step])=>Array.isArray(min)?min.map((_,i)=>i):Array.from({length:1+(max-min)/step},(_,i)=>min+i*step))
  for (const a of values[0]) for (const b of values[1]) for (const c of values[2]){
    const [svg,results]=lab.run([a,b,c])
    assert.ok(svg && !/NaN|Infinity|undefined/.test(svg+JSON.stringify(results)),lab.title)
    assert.equal(results.length,3)
    extensionScenarios++
  }
}
assert.equal(run('extraLabs.L2.run([4,1,1])[1][2][1]'),48)
assert.equal(run('extraLabs.U2.run([4096,512,0])[1][2][1]'),98)
assert.equal(run('extraLabs.B1.run([50,60,2])[1][0][1]'),'Runbook')
assert.equal(run('extraLabs.B1.run([50,60,1])[1][0][1]'),'Tie')
for(const query of ['n8n','mcp','langgraph','kubernetes','ollama','moe','numpy','context','hybrid','onnx','bedrock']) {
  run('results('+JSON.stringify(query)+')')
  assert.ok(stub('#results').innerHTML.includes('href="#guide/'+query+'"'),query)
}
const flow=JSON.parse(read('starters/triage.json'))
assert.equal(flow.active,false)
const [trigger, cases, report]=flow.nodes
assert.equal(flow.connections[trigger.name].main[0][0].node,cases.name)
assert.equal(flow.connections[cases.name].main[0][0].node,report.name)
const execute=(node,input=[])=>new Function('$input',node.parameters.jsCode)({all:()=>input})
const rows=execute(cases)
const triage=input=>execute(report,input)[0].json
assert.equal(triage(rows).total,4)
assert.equal(triage(rows).failed,2)
assert.equal(triage(rows).unique,1)
assert.equal(triage(rows.filter(x=>x.json.pass)).status,'green')
rows[2].json.run='demo-2'
assert.equal(triage(rows).unique,2)
assert.throws(()=>triage([{json:{}}]))
console.log({routes:paths.size,topics:ids.size,guides:guides.length,extensionScenarios,
  examples:guides.flatMap(t=>t.examples).length,projects:projects.length,
  references:refs.length,uniqueURLs:new Set(refs.map(t=>t[1])).size,n8n:'passed'})
