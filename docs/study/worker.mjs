// A new worker per execution gives each learner run a fresh Python interpreter.
// Local examples only. This is not a security boundary for untrusted code.
import {loadPyodide} from '../python/pyodide.mjs'
import {executeLesson} from './replay.mjs'
self.onmessage=async ({data:source})=>{
  let text='',truncated=false
  function collect(line){
    const left=16000-text.length
    if(line.length+1>left)truncated=true
    if(left>0)text+=(line+'\n').slice(0,left)
  }
  try{
    const python=await loadPyodide({
      indexURL:new URL('../python/', import.meta.url).href, stdout:collect,stderr:collect
    })
    self.postMessage({ready:true})
    const result=executeLesson(python,source)
    self.postMessage({text,truncated,...result})
  }catch(error){
    let message=String(error.message||error)
    const start=message.indexOf('File "lesson.py"')
    if(start>=0)message=message.slice(start)
    self.postMessage({text,truncated,error:message.slice(0,3500)})
  }
}
