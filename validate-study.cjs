// Exercise the browser's pinned interpreter with no accounts, API calls or pip.
const fs=require('node:fs')
const vm=require('node:vm')
const assert=require('node:assert/strict')
const read=name=>fs.readFileSync('docs/'+name,'utf8')
const ctx=vm.createContext({course:{},guides:{},document:{addEventListener(){}},addEventListener(){}})
ctx.window=ctx
const run=code=>vm.runInContext(code,ctx)
for(const [,name] of read('index.html').matchAll(/<script defer src="([^"?]+)/g)){
  if(name==='app.js')break
  vm.runInContext(read(name),ctx,{filename:name})
}
run(read('app.js').split('const $=')[0]+'\nregisterTracks(modules)')
const topics=run('modules.flatMap(m=>[...m.lessons.map((t,i)=>({...t,m:m.n,n:i+1})),...(m.build?[m.build]:[])])')
assert.equal(topics.length,179)
async function validate(){
  let output=[]
  const {loadPyodide}=await import('./docs/python/pyodide.mjs')
  const {executeLesson}=await import('./docs/study/replay.mjs')
  const py=await loadPyodide({stdout:s=>output.push(s),stderr:s=>output.push(s)})
  function execute(program){
    output=[]
    const {steps,capped,error}=executeLesson(py,program)
    assert.ok(steps.length>0 && steps.length<=320 && (!capped || steps.length===320))
    if(error)throw Error(error)
    return output.join('\n')
  }
  const seen=new Set()
  const trace=executeLesson(py,'x = 2\nx += 7\nassert x == 10')
  assert.equal(trace.steps[1][3][0][1],'2')
  assert.equal(trace.steps[2][3][0][1],'9')
  assert.equal(trace.steps.at(-1)[4],'AssertionError')
  assert.ok(executeLesson(py,'for i in range(500): pass').capped)
  assert.match(executeLesson(py,'x=').error,/SyntaxError/)
  ctx.topic=topics.find(t=>t.m===1 && t.n===2)
  const fit=executeLesson(py,run('programFor(topic)'))
  assert.equal(fit.capped,false)
  assert.ok(fit.steps.at(-1)[3].some(([key,value])=>key==='best'&&value==='2.6'))
  assert.ok(fit.steps.some(([,fn,event,values,info])=>fn==='loss'&&event==='return'&&Math.abs(Number(info)-0.1)<1e-8&&values.some(([k,v])=>k==='w'&&v==='2.6')))
  let tests=0
  for(const t of topics){
    const id=t.id||'lesson/'+t.m+'/'+t.n
    ctx.topic=t
    const data=run('exerciseFor(topic)')
    assert.ok(data?.length>=4 && data.every(s=>s.trim()),id)
    const [title,,task,answer,,checks,reference]=data
    assert.ok(!seen.has(title) && task.length>25 && answer.length>55,id)
    seen.add(title)
    const src=run('programFor(topic)')
    try{
      if(t.build){
        assert.throws(()=>execute(src+'\n'+checks),/AssertionError/,id)
        assert.ok(execute(reference+'\n'+checks).includes('All project checks passed.'),id)
        tests++
      }else if(t.slug==='claude-code'){
        assert.throws(()=>execute(src),/AssertionError/)
        execute(src.replace('name.split(".")[1]','name.rsplit(".",1)[-1]'))
      }else{
        const result=execute(src)
        assert.ok(result.trim(),id+' has no output')
        if(t.audit){
          assert.match(result,/timeout_s contradicted\ndelay_s unknown/)
          assert.match(result,/Supported 2 of 4/)
          const fixed=src.replace('"timeout_s": 60','"timeout_s": 30')
          assert.match(execute(fixed),/Supported 3 of 4/)
          const known=fixed.replace('manual = {','manual = {"delay_s": 0, ')
          assert.match(execute(known),/delay_s contradicted/)
          assert.match(execute(known.replace('"delay_s": 5','"delay_s": 0')),/Supported 4 of 4/)
        }
        if(process.argv.includes('--show'))console.log(id,result.slice(0,80))
      }
    }catch(err){throw Error(id+' '+err.message)}
  }
  assert.equal(tests,10)
  console.log('Passed',topics.length,'unique exercises including',tests,'failing starters and passing reference solutions.')
}
validate().catch(e=>{console.error(e.message);process.exitCode=1})
