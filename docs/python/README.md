# Local course interpreter

These unmodified browser assets come from [pyodide 314.0.8 on npm](https://www.npmjs.com/package/pyodide/v/314.0.8). The lock file identifies CPython 3.14.2 and Emscripten 5.0.3. The worker loads the core files only after the learner presses Run. There is no CDN dependency or package installation step.

Source and notices

- [Pyodide source](https://github.com/pyodide/pyodide/tree/314.0.8) and [MPL 2.0](LICENSE-pyodide.txt)
- [CPython source](https://github.com/python/cpython/tree/v3.14.2) and [license](LICENSE-python.txt)
- [Emscripten source](https://github.com/emscripten-core/emscripten/tree/5.0.3) and [license](LICENSE-emscripten.txt)

For a runtime update, take pyodide.mjs, pyodide.asm.mjs, pyodide.asm.wasm, pyodide-lock.json and python_stdlib.zip together from the same release and review its notices. Run the course exercise tests and a browser smoke test.
