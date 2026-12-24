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
  vm.runInContext(read(src),context,{filename:src})
}
// The independent lab test covers interactive updates. Here test routing and markup.
run('landscape = () => {}; initLab = () => {}')
const topics = run('topics')
const ids = new Set(topics.map(t=>t.id))
assert.equal(ids.size, topics.length)
assert.equal(run('modules.length'), 28)
const guides = topics.filter(t=>t.guide)
const projects = topics.filter(t=>t.build)
assert.equal(guides.length,70)
assert.equal(guides.length,Object.keys(context.guides).length)
assert.equal(projects.length,7)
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
const anchors=Array.from({length:28},(_,i)=>'module-'+(i+1))
const paths=new Set([...routes,...anchors])
for(const id of paths) {
  context.location.hash = '#'+id
  run('render()')
  const html = stub('#main').innerHTML
  assert.ok(html.includes('<h1>') && !html.includes('>undefined<'),id)
  assert.ok(!/<svg aria-hidden="true"[^>]*><\/svg>/.test(html),'missing icon on '+id)
  for (const [,href] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(paths.has(href),id+' links to '+href)
  if(ids.has(id))assert.equal(run('view'),id)
  if(['use','build','learn'].includes(id)) assert.equal(run('track'),id)
}
for(let i=0;i<=28;i++) assert.ok(run('resourceFilter='+i+';resourceBody()').includes('class="reference"'))
for(const query of ['n8n','mcp','langgraph','kubernetes','ollama']) {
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
console.log({routes:paths.size,topics:ids.size,guides:guides.length,
  examples:guides.flatMap(t=>t.examples).length,projects:projects.length,
  references:refs.length,uniqueURLs:new Set(refs.map(t=>t[1])).size,n8n:'passed'})
