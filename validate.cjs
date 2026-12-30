// Run from the site directory with Node 20+ after editing any lessons or labs.
const fs = require("node:fs")
const vm = require("node:vm")
const assert = require("node:assert/strict")
global.window = {course:{}}
global.course = window.course
const pad=m=>String(m).padStart(2,"0")
for(let m=1;m<=12;m++)require('./docs/content/m'+pad(m)+'.js')
require('./docs/content/deeper.js')
require('./docs/labs.js')
const init=fs.readFileSync('docs/app.js','utf8').split('const $=')[0]
const modules=vm.runInThisContext(init+'\nmodules')
const definitions=vm.runInNewContext(fs.readFileSync('docs/study/definitions.js','utf8')+'\nkeyDefinitions')
const md=source=>({source,metadata:{},cell_type:"markdown"})
const py=source=>({source,metadata:{},cell_type:"code",execution_count:null,outputs:[]})
const markdown=([head,...ps])=>['### '+head,...ps.map(p=>p.startsWith('=')?'    '+p.slice(1):p)].join('\n\n')
const urls=new Set()
let citations=0,examples=0,deep=0,tests=0
fs.mkdirSync('docs/notebooks',{recursive:true})
for(const m of modules){
 const {n,lessons,name,lab}=m
 assert.equal(lessons.length,n===9?7:6)
 const cells=[md(`# Gradient · ${pad(n)} · ${name}\n\nRun each example in Python 3.10 or newer. Use the empty practice cells for your own experiments and compare with the worked solutions at the end.${n===5?' The final example needs PyTorch (torch).':''}\n\n`+lessons.map((a,i)=>`${i+1}. ${a.title}`).join('\n'))]
 const answerKey=[]
 lessons.forEach((a,i)=>{
   const id=n+'.'+(i+1)
   assert(a.code&&a.title&&a.intro&&a.sections.length>=2&&a.examples.length>=2&&a.task&&a.solution&&a.refs.length>=2,id)
   const [q,options,index,why]=a.quiz
   assert(options.length>=3&&options[index]&&why&&q)
   for(const r of a.refs){
     assert(r[0]&&r[2]&&new URL(r[1]).protocol==='https:',id)
     urls.add(r[1]);citations++
   }
   examples+=a.examples.length
   deep+=a.deep?1:0
   const cards=[...a.sections,...(a.deep?[['Deep dive · '+a.deep[0],...a.deep.slice(1)]]:[]),...a.examples]
   const glossary=definitions['lesson/'+n+'/'+(i+1)].map(([name,meaning])=>'**'+name+'**  \n'+meaning)
   cells.push(md(['## '+id+' · '+a.title,a.intro,'### Key definitions',...glossary,...cards.map(markdown)].join('\n\n')))
   if(a.audit){
     const {source,response,claims,revision}=a.audit
     cells.push(md(['### Check the four claims',source,'**Assistant’s answer**  \n'+response,'Mark each claim as supported, contradicted or unknown.',...claims.map(([text],i)=>(i+1)+'. '+text)].join('\n\n')))
     answerKey.push(['### Check the four claims',...claims.map(([,value,why],i)=>(i+1)+'. **'+['Supported','Contradicted','Unknown'][value]+'**  \n'+why),'**Revised answer**  \n'+revision].join('\n\n'))
   }
   cells.push(py(a.code))
   cells.push(md('### Exercise\n\n'+a.task),py('# Write and test your answer here.'))
   cells.push(md('### Knowledge check\n\n'+q+'\n\n'+options.map((o,j)=>'- **'+'ABCD'[j]+'** '+o).join('\n')+'\n\n### References\n\n'+a.refs.map(([t,u,by])=>'- ['+t+']('+u+') · '+by).join('\n')))
   answerKey.push('### '+id+' · '+a.title+'\n\n'+a.solution+'\n\n**'+'ABCD'[index]+'** · '+why)
 })
 cells.push(md('## Worked solutions\n\n'+answerKey.join('\n\n')))
 const notebook={cells,metadata:{kernelspec:{display_name:"Python 3",language:"python",name:"python3"}},nbformat:4,nbformat_minor:4}
 fs.writeFileSync('docs/notebooks/gradient-'+pad(n)+'.ipynb',JSON.stringify(notebook,null,1)+'\n')
 assert(lessons[lab.lesson-1]&&lab.insight&&lab.task)
 const defaults=lab.controls.map(c=>c.at(-1))
 const limits=lab.controls.map(([,min,max])=>Array.isArray(min)?min.map((_,i)=>i):[min,max])
 const scenarios=limits.reduce((arr,opts)=>arr.flatMap(x=>opts.map(o=>x.concat(o))),[[]])
 for(const v of [defaults,...scenarios]){
   const [svg,readout]=lab.run(v)
   assert(!/NaN|Infinity|undefined/.test(svg+JSON.stringify(readout)),lab.title+' '+v)
   assert(svg.length&&readout.length===3)
   tests++
 }
}
assert.equal(deep,12)
assert.equal(modules[0].lab.run([2,1])[1][1][1],'0.5 s')
assert.equal(modules[1].lab.run([.5,1,7])[1][2][1],'0')
assert.equal(modules[4].lab.run([1,5,200])[1][0][1],'100%')
console.log({lessons:modules.flatMap(m=>m.lessons).length,examples,citations,distinctURLs:urls.size,deep,labScenarios:tests,notebooks:modules.length})
