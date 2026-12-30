// Record only the learner's Python frames. A bounded trace avoids slowing long loops.
const runner=`
import json, linecache, reprlib, sys, types
_preview = reprlib.Repr()
_preview.maxstring = 100
_preview.maxother = 80
_preview.maxlevel = 3
_steps = []
_capped = False

def _brief(value):
    try:
        return _preview.repr(value)[:180]
    except Exception:
        return "(no preview)"

def _capture(frame, event, value):
    global _capped
    if frame.f_code.co_filename != "lesson.py":
        return None
    if event == "call":
        return _capture
    if event == "return" and _steps and _steps[-1][:3] == [frame.f_lineno, frame.f_code.co_name, "exception"]:
        return _capture
    if len(_steps) >= 320:
        _capped = True
        sys.settrace(None)
        return None
    if event in ("line", "return", "exception"):
        local = []
        for key, item in frame.f_locals.items():
            if key.startswith("__") or isinstance(item, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)):
                continue
            local.append((key, _brief(item)))
            if len(local) == 12:
                break
        info = ""
        if event == "return" and frame.f_code.co_name != "<module>":
            info = _brief(value)
        if event == "exception":
            info = value[0].__name__
        _steps.append([frame.f_lineno,frame.f_code.co_name,event,local,info])
    return _capture

linecache.cache["lesson.py"] = (len(_exercise_text), None, _exercise_text.splitlines(True), "lesson.py")
_lesson = compile(_exercise_text,"lesson.py","exec")
sys.settrace(_capture)
try:
    exec(_lesson, {"__name__": "__main__"})
finally:
    sys.settrace(None)
`
export function executeLesson(python,source){
  python.globals.set('_exercise_text',source)
  let error=''
  try{python.runPython(runner)}
  catch(err){
    const message=String(err.message||err)
    const start=message.indexOf('File "lesson.py"')
    error=(start>=0?message.slice(start):message).slice(0,3500)
  }
  const [steps,capped]=JSON.parse(python.runPython('json.dumps([_steps,_capped])'))
  return {steps,capped,error}
}
