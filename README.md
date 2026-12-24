# Gradient · AI for Engineers

[Start learning](https://pirangitharun.github.io/Gradient/) | [Interactive labs](https://pirangitharun.github.io/Gradient/#labs) | [Resources](https://pirangitharun.github.io/Gradient/#resources)

GitHub Pages serves the `docs` directory of `main`. Push changes to this branch to publish updates.

Open `docs/index.html` directly, or serve `docs` with a static server. For a local preview run `python -m http.server 4863 --bind 127.0.0.1 --directory docs` from this folder. The site has no build step and makes no remote inference calls. Reading lists link to external sources. Learner progress, quiz answers, notes, bookmarks and display preferences stay in local storage for the current browser and origin. Changing browsers or clearing storage can lose that history.

## Course materials

The course has twelve sequential modules. Each module offers six lessons, a computational lab, an optional derivation and one Jupyter notebook. The final module includes two capstone briefs with synthetic baselines. The bike project links to the source dataset. The documentation project asks learners to choose a small corpus.

- Edit content under `docs/content/mNN.js`. Each lesson contains sections, worked examples, code, practice, a quiz with a zero-based answer index and references. `deeper.js` adds optional derivations.
- `docs/labs.js` implements the simulations with deterministic data. `docs/app.js` handles navigation, progress and reading tools. `docs/art.js` draws the course illustrations.
- Keep the numeric module and lesson positions stable to preserve saved learner links.
- Run `node validate.cjs` with Node 20+ after editing. It regenerates all notebooks, checks lesson structure, and runs lab scenarios at default and boundary values.
- Run `python test_notebooks.py` with Python 3.10+, nbformat and torch to validate notebooks and execute the examples. Only lesson 5.6 requires torch for learning. Other examples use the Python standard library.

## Credits

The Resources page lists the curriculum influences. Lesson references point to original papers, textbooks, courses and technical documentation. Inter and Lucide are bundled with their licenses in `docs`.
