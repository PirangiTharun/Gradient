# Gradient · AI for Engineers

[Learn AI](https://pirangitharun.github.io/Gradient/#learn) | [Use AI](https://pirangitharun.github.io/Gradient/#use) | [Build AI](https://pirangitharun.github.io/Gradient/#build) | [Projects](https://pirangitharun.github.io/Gradient/#projects) | [Interactive labs](https://pirangitharun.github.io/Gradient/#labs) | [Resources](https://pirangitharun.github.io/Gradient/#resources)

Gradient is a self-paced course for software engineers. Start with the fundamentals or jump directly into a tool, workflow or project. Search across all three tracks with Ctrl+K or Cmd+K.

| Track | Curriculum | Practice |
| --- | --- | --- |
| Learn AI | 72 lessons in 12 modules from mathematics through research | 12 interactive labs, 12 notebooks and 2 capstones |
| Use AI | 23 guides in 5 modules on coding assistants, MCP, automation, local inference and security | Review a patch, build an MCP server, automate testing with n8n and run a local assistant |
| Build AI | 47 guides in 11 modules on APIs, agents, retrieval, evaluation, model development and deployment | Coordinate agents, chat with a codebase and monitor a classifier |

Each practical guide includes two worked examples, a project checklist, a quiz and links to official sources. The seven guided projects have downloadable starter files. The exercises use synthetic data. Some walkthroughs require a vendor account, model download, compatible hardware or paid usage.

## Local preview and deployment

GitHub Pages serves the `docs` directory of `main`. Push changes to this branch to publish updates.

Open `docs/index.html` directly, or serve `docs` with a static server. For a local preview run `python -m http.server 4863 --bind 127.0.0.1 --directory docs` from this folder. The site has no build step and makes no remote inference calls. Reading lists link to external sources. Learner progress, quiz answers, notes, bookmarks and display preferences stay in local storage for the current browser and origin. Changing browsers or clearing storage can lose that history.

## Course materials

Learn AI has twelve sequential modules. Each module offers six lessons, a computational lab, an optional derivation and one Jupyter notebook. The final module includes two capstone briefs with synthetic baselines. The bike project links to the source dataset. The documentation project asks learners to choose a small corpus.

- Edit content under `docs/content/mNN.js`. Each lesson contains sections, worked examples, code, practice, a quiz with a zero-based answer index and references. `deeper.js` adds optional derivations.
- `docs/labs.js` implements the simulations with deterministic data. `docs/app.js` handles navigation, progress and reading tools. `docs/art.js` draws the course illustrations.
- `docs/tracks.js` defines track order and guide routes. Each guide in `docs/guides` includes its own source list. Add scripts to `docs/index.html` before `tracks.js`.
- `docs/projects.js` connects project instructions and acceptance tests to files in `docs/starters`. Use `--test` on any Python starter to run offline checks. Import `triage.json` as an inactive n8n workflow and execute it manually.
- Keep the numeric module and lesson positions stable to preserve saved learner links.
- Run `node validate.cjs` with Node 20+ after editing. It regenerates all notebooks, checks lesson structure, and runs lab scenarios at default and boundary values.
- Run `python test_notebooks.py` with Python 3.10+, nbformat and torch to validate notebooks and execute the examples. Only lesson 5.6 requires torch for learning. Other examples use the Python standard library.

## Practical track checks

Run `node validate-tracks.cjs` for navigation, curriculum structure, cross-links, search and the n8n Code nodes. It executes the workflow snippets against fixtures without starting an n8n instance.

In a fresh Python 3.11+ virtual environment, run the following commands from the repository root. Node 20+ is also required.

```sh
python -m pip install "mcp>=1.25,<2" "fastapi>=0.115,<1" httpx uvicorn pyyaml
python test_guides.py
```

This parses Python, JavaScript, JSON and YAML examples and executes selected offline examples and every Python starter. The MCP smoke test starts a local subprocess. The serving test uses an in-process client. These checks do not call paid providers or validate every external service.

## Credits

The Resources page lists the curriculum influences. Lesson references point to original papers, textbooks, courses and technical documentation. Inter and Lucide are bundled with their licenses in `docs`.
