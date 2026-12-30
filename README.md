# Gradient · AI for Engineers

[Learn AI](https://pirangitharun.github.io/Gradient/#learn) | [Use AI](https://pirangitharun.github.io/Gradient/#use) | [Build AI](https://pirangitharun.github.io/Gradient/#build) | [Projects](https://pirangitharun.github.io/Gradient/#projects) | [Interactive labs](https://pirangitharun.github.io/Gradient/#labs) | [Resources](https://pirangitharun.github.io/Gradient/#resources)

Gradient is a self-paced course for software engineers. Start with the fundamentals or jump directly into a tool, workflow or project. Search across all three tracks with Ctrl+K or Cmd+K.

| Track | Curriculum | Practice |
| --- | --- | --- |
| Learn AI | 73 core lessons and 8 advanced guides in 14 modules | 13 labs, 12 notebooks, 2 research capstones and a forecasting project |
| Use AI | 32 guides in 7 modules on coding assistants, MCP, automation, local inference, security and data workflows | 5 guided projects and an interactive context lab |
| Build AI | 56 guides in 13 modules on APIs, agents, retrieval, evaluation, model development and production operations | 4 guided projects and an interactive hybrid search lab |

Each module starts with an introduction. All 194 topics include two key definitions. Select a dotted term for an explanation or expand the additional glossary. [Lesson 9.7](https://pirangitharun.github.io/Gradient/#lesson/9/7) covers hallucinations, with a four-claim evidence check and a runnable fact checker for structured data. Every core lesson and tool guide has an editable Python exercise, a question to investigate, and a worked explanation. After running an example, replay up to 320 execution steps, filter by line and inspect local variables, function results and errors. The 10 guided projects include in-page starter code, tests, and a reference implementation. All 15 labs include two reproducible settings and an explanation of the comparison.

The in-page exercises use synthetic examples and need no accounts, installations or API keys. Tool exercises isolate the underlying decision or algorithm. The optional integration examples show actual SDKs, commands, device requirements and paid services. The [support desk](docs/study/desk.js) connects a trained classifier, a simulated workflow and an extractive assistant. All course routes use the existing hash IDs.

Serve the site over HTTP with `python -m http.server 4870 --bind 127.0.0.1 --directory docs`. Open [the first exercise](http://127.0.0.1:4870/#lesson/1/1). A module worker loads the [bundled Python interpreter](docs/python/README.md) on the first run. Each execution starts fresh and stops after 12 seconds of execution. Edits persist while moving between topics until reload. Only run code you understand. The worker isolates work from the UI and does not provide a secure sandbox for arbitrary third-party code.

## Advanced topics

Each track links to two extensions from its curriculum heading. Earlier lessons link to related guides where they are useful.

| Track | Topics | Interactive lab | Guided project |
| --- | --- | --- | --- |
| [Learn AI](https://pirangitharun.github.io/Gradient/#module-29) | Time series, anomaly detection, uncertainty, fairness, mixture of experts, distillation, multimodal inputs and reasoning | [Balance experts](https://pirangitharun.github.io/Gradient/#lab/30) | [Backtest a forecast](https://pirangitharun.github.io/Gradient/#project/forecast-audit) |
| [Use AI](https://pirangitharun.github.io/Gradient/#module-31) | JupyterLab, uv, NumPy, pandas, scikit-learn, context engineering, agent skills, Gemini CLI, Playwright and Presidio | [Pack a context window](https://pirangitharun.github.io/Gradient/#lab/32) | [Audit a training pipeline](https://pirangitharun.github.io/Gradient/#project/data-audit) |
| [Build AI](https://pirangitharun.github.io/Gradient/#module-33) | Function calling, hybrid search, LiteLLM, Amazon Bedrock, DVC, GitHub Actions, OpenTelemetry, ONNX and Temporal | [Fuse search rankings](https://pirangitharun.github.io/Gradient/#lab/33) | [Gate a release in CI](https://pirangitharun.github.io/Gradient/#project/release-gate) |

## Local preview and deployment

GitHub Pages serves the `docs` directory of `main`. Push changes to this branch to publish updates.

Use the local HTTP preview above to run exercises. Opening `docs/index.html` directly only supports reading. The site has no build step and makes no remote inference calls. Reading lists link to external sources. Learner progress, quiz answers, notes, bookmarks and display preferences stay in local storage for the current browser and origin. Changing browsers or clearing storage can lose that history.

## Course materials

Learn AI starts with twelve sequential modules. The modules have six lessons each, with a seventh in Module 9. Each includes a computational lab, an optional derivation and a Jupyter notebook with the same key definitions. The final core module includes two capstone briefs with synthetic baselines. The bike project includes 84 days of synthetic demand and links to the original dataset for optional replication. The documentation project supplies versioned passages, questions and expected evidence.

- Edit content under `docs/content/mNN.js`. Each lesson contains sections, worked examples, code, practice, a quiz with a zero-based answer index and references. `deeper.js` adds optional derivations.
- `docs/labs.js` implements the simulations with deterministic data. `docs/app.js` handles navigation, progress and reading tools. `docs/art.js` draws the course illustrations.
- `docs/tracks.js` defines track order and guide routes. Each guide in `docs/guides` includes its own source list. Add scripts to `docs/index.html` before `tracks.js`.
- `docs/extensions.js` defines the six extension modules, cross-track recommendations and their three additional labs. The codes L1 through B2 keep existing module numbers and progress keys stable.
- `docs/projects.js` and `docs/workshops.js` connect project instructions and acceptance tests to files in `docs/starters`. Use `--test` on any Python starter to run offline checks. Import `triage.json` as an inactive n8n workflow and execute it manually.
- Keep the numeric module and lesson positions stable to preserve saved learner links.
- Run `node validate.cjs` with Node 20+ after editing. It regenerates all notebooks, checks lesson structure, and runs lab scenarios at default and boundary values.
- Run `python test_notebooks.py` with Python 3.10+, nbformat and torch to validate notebooks and execute the examples. The optional notebook version of 5.6 uses torch. Its in-page exercise and the other examples use the Python standard library.

## Practical track checks

Run `node validate-study.cjs` from the repository root to execute all 179 practice programs with the bundled interpreter. It verifies that every incomplete project starter fails a check, every reference passes, and the intentional debugging exercise fails before its repair. Use `--show` to inspect short output samples. The study material is under `docs/study/`. The course uses the same static assets in local previews and on GitHub Pages.

Run `node validate-tracks.cjs` for navigation, curriculum structure, cross-links, search and the n8n Code nodes. It executes the workflow snippets against fixtures without starting an n8n instance.

In a fresh Python 3.11+ virtual environment, run the following commands from the repository root. Node 20+ is also required.

```sh
python -m pip install "mcp>=1.25,<2" "fastapi>=0.115,<1" httpx uvicorn pyyaml numpy pandas scikit-learn
python test_guides.py
```

This parses Python, JavaScript, JSON and YAML examples and executes selected offline examples and every Python starter. The MCP smoke test starts a local subprocess. The serving test uses an in-process client. These checks do not call paid providers or validate every external service.

## Credits

The Resources page lists the curriculum influences. Lesson references point to original papers, textbooks, courses and technical documentation. Inter and Lucide are bundled with their licenses in `docs`.
