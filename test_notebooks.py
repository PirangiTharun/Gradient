"""Run with Python 3.10+, nbformat, and torch from the site directory."""
import ast
import contextlib
import io
from pathlib import Path
import nbformat

tested = 0
files = sorted(Path("docs/notebooks").glob("*.ipynb"))
assert len(files) == 12
for path in files:
    nb = nbformat.read(path, as_version=4)
    nbformat.validate(nb)
    state = {}
    for n, cell in enumerate(nb.cells):
        if cell.cell_type == "code" and not cell.source.startswith("# Write and test"):
            src = compile(ast.parse(cell.source), f"{path} cell {n}", "exec")
            with contextlib.redirect_stdout(io.StringIO()) as stdout:
                exec(src, state)
            if "import torch" in cell.source:
                assert "[0, 1, 1, 1]" in stdout.getvalue()
            tested += 1
    print(f"{path.name} passed")
assert tested == 72
print(f"{tested} Python examples passed.")
