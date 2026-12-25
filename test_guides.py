"""Check guide snippets and run the local project smoke tests without network access."""
import ast
import json
from pathlib import Path
import subprocess
import sys
import tempfile

import yaml

ROOT = Path(__file__).resolve().parent
STARTERS = ROOT / "docs" / "starters"
guides = json.loads(subprocess.check_output(
    ["node", "-e", """
    const fs = require('node:fs')
    global.window=global
    global.guides={}
    for(const name of fs.readdirSync('docs/guides')) require('./docs/guides/'+name)
    process.stdout.write(JSON.stringify(guides))
    """], cwd=ROOT
))
checked = 0
for slug, guide in guides.items():
    for example in guide["examples"]:
        code, lang = example["code"], example["lang"]
        if lang == "Python":
            ast.parse(code, filename=f"{slug}: {example['title']}")
        elif lang == "YAML":
            list(yaml.safe_load_all(code))
        elif lang == "JSON":
            json.loads(code)
        elif lang == "JavaScript":
            if code.startswith("import "):
                subprocess.run(["node", "--input-type=module", "--check"], input=code.encode(), check=True)
            else:
                subprocess.run(["node", "--check"], input=f"function run() {{\n{code}\n}}".encode(), check=True)
        else:
            continue
        checked += 1
print(f"Parsed {checked} example snippets", flush=True)


def run(file):
    subprocess.run([sys.executable, "-B", file.name, "--test"], cwd=file.parent,
                   check=True, timeout=60)


with tempfile.TemporaryDirectory() as tmp:
    for key in ("inference", "cost", "fastapi", "forecast", "anomaly", "calibration",
                "interpretability", "moe", "distillation", "multimodal", "reasoning",
                "numpy", "pandas", "sklearn", "context", "function-calling", "hybrid"):
        for idx, example in enumerate(guides[key]["examples"]):
            script = Path(tmp) / ("check.py" if idx else "app.py")
            script.write_text(example["code"], encoding="utf-8")
            run(script)
for starter in sorted(STARTERS.glob("*.py")):
    run(starter)
