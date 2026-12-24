Object.assign(window.guides, {
  "cursor": {
    "title": "Cursor (Grok Build)",
    "subtitle": "Plan and review changes across files",
    "intro": "A new API version renames a response field. A global replace would also change stored fixtures and historical migrations. Use the coding assistant to trace who reads the field, propose a migration and let you inspect each edit. Cursor’s desktop product now appears as Grok Build. The examples use its Agents Window.",
    "flow": [
      "Selected files",
      "Context & rules",
      "Agent edits",
      "Diff review"
    ],
    "mechanics": [
      "The agent combines your instruction with project rules and context it gathers through file reads and search. For an API migration, name the source of truth and ask it to identify each consumer. Retrieved snippets can omit dynamic calls and generated clients. A search hit is a lead to investigate.",
      "**Plan mode** creates a proposal that can be edited before implementation. A project rule in `.cursor/rules/*.mdc` can apply globally or match certain paths. This is a channel for coding standards. Enforce public contracts through automated tests and protect directories with actual access controls."
    ],
    "setup": [
      "Install the desktop application from the vendor’s quickstart, sign in and open a disposable folder. Create `api.py` containing `def user(): return {\"user_id\": 7}` and `view.py` containing `def label(u): return str(u[\"user_id\"])`.",
      "Create a local Git baseline. Open the Agents Window and ask it to list both Python files without editing them. Check that the paths point to your exercise folder and that the diff is empty."
    ],
    "examples": [
      {
        "title": "Map a schema migration",
        "body": "Use Plan mode. Ask for a staged migration so the caller can be upgraded independently of the producer. Compare the proposed stages with the two files on disk.",
        "lang": "Prompt",
        "code": "Trace user_id from api.py through view.py.\nPlan a migration to id that supports old responses.\nList changes in deployment order, include tests for\nmixed versions, and leave files untouched.",
        "result": "The reader accepts both shapes before the producer switches. The old field can be retired once producers and stored payloads have migrated."
      },
      {
        "title": "Preserve a valid zero",
        "body": "Open a fresh agent session. Add a local rule at `.cursor/rules/compat.mdc` using the text below. Then ask for a reader-only patch to prefer `id` with a fallback to `user_id`.",
        "lang": "MDC",
        "code": "---\nalwaysApply: true\n---\nFor compatibility readers, check key presence explicitly.\nTest zero, missing fields, and mixed versions.\nDo not edit migration history.",
        "result": "With both `id=0` and `user_id=7`, the label must be `\"0\"`. A truthiness-based fallback returns the wrong value. Inspect the tests before accepting the patch."
      }
    ],
    "project": {
      "title": "Ship a backward-compatible reader",
      "steps": [
        "Create three Python fixtures for old, new and mixed responses. Specify which field wins in writing.",
        "Ask for a reader patch and a `unittest` suite, with a separate plan for retiring compatibility.",
        "Run `python -m unittest discover` locally, inspect every diff and confirm no producer or historical file changed."
      ],
      "check": "All three fixtures render correctly, both fields missing produces a deliberate error, and versioned fixtures stay identical."
    },
    "compare": "Choose the desktop editor for file-by-file review beside the code. Codex CLI fits a shell-based review that you repeat across repositories.",
    "cost": "Included usage and third-party model charges depend on the account and selected model. Check the usage meter before and after a representative migration. Repeated broad scans can consume the budget quickly.",
    "pitfall": "A project rule seems inactive. In the Agents Window confirm the `.mdc` extension, rule scope and matched file. A plain Markdown file in that rules folder may behave differently in the terminal interface.",
    "quiz": [
      "Which test catches the most subtle fallback bug?",
      [
        "Only user_id is present",
        "id is 0 and user_id is 7",
        "Both fields contain 7"
      ],
      1,
      "Zero can be a valid identifier even though it evaluates to false in Python. Checking key membership preserves it."
    ],
    "refs": [
      [
        "Cursor is now Grok Build",
        "https://forum.cursor.com/t/cursor-is-now-grok-build/179623",
        "Cursor · Announcements"
      ],
      [
        "Desktop quickstart",
        "https://docs.grok.com/build/agents-window/get-started/quickstart",
        "Grok Build"
      ],
      [
        "Project rules",
        "https://docs.grok.com/build/agents-window/rules",
        "Grok Build"
      ],
      [
        "Models and pricing",
        "https://docs.grok.com/build/agents-window/models-and-pricing",
        "Grok Build"
      ]
    ]
  },
  "claude-code": {
    "title": "Claude Code",
    "subtitle": "Turn a failing test into a patch",
    "intro": "An overnight job drops the last record of a batch. Claude Code can read the implementation, reproduce the bug and propose a small change from the terminal. The useful deliverable is a reproducible failure and a reviewed fix.",
    "flow": [
      "Failure report",
      "Source inspection",
      "Local test",
      "Patch review"
    ],
    "mechanics": [
      "A session cycles through the model, tools such as file reads and command execution, and observations returned by those tools. Scope the investigation to one symptom. Concrete failing input and expected output make the model’s next decision easier to check.",
      "A shared `CLAUDE.md` supplies repository conventions such as how to run tests. Permission settings govern which actions can run or require review. Start a diagnosis in plan mode and review the changes before permitting any write. Keep sensitive fixtures outside the working directory."
    ],
    "setup": [
      "Use the native installation steps in the quickstart. On Windows with WinGet, run `winget install Anthropic.ClaudeCode`. On macOS with Homebrew, run `brew install --cask claude-code`. Start `claude` in a synthetic project and authenticate through the supported sign-in flow.",
      "Create `batch.py` containing `def take(rows, n): return rows[:n-1]`. Add `CLAUDE.md` with the test command `python -m unittest discover`. Check `claude --version` and ask which test command the project uses."
    ],
    "examples": [
      {
        "title": "Reproduce a boundary error",
        "body": "Start `claude --permission-mode plan` in the folder and request a manual trace. Require an independent expected value before deciding on a change.",
        "lang": "Prompt",
        "code": "Read batch.py. Trace take([10, 20, 30], 2) by hand.\nThe contract is at most n rows, preserving order.\nShow the slice bounds and propose a regression test.\nDo not edit or run commands.",
        "result": "The current endpoint is 1 and the exclusive upper bound yields `[10]`. The contract expects `[10, 20]`. A second test with n=0 exposes negative slicing."
      },
      {
        "title": "Guard an ambiguous input",
        "body": "Choose the explicit policy that negative sizes raise `ValueError`. In an editing session, request tests first. Inspect permission requests for the local test run.",
        "lang": "Prompt",
        "code": "In test_batch.py add unittest cases for n = -1, 0, 2, 9.\nNegative n must raise ValueError. Show the failing cases.\nThen change only take(), run the same suite and report\nthe before/after counts. Do not commit.",
        "result": "The three-row input gives an error, an empty list, two rows and all three rows respectively. Verify the same assertions ran before and after the patch."
      }
    ],
    "project": {
      "title": "Build a batch-processing regression kit",
      "steps": [
        "Write down the contract for empty input, negative sizes and oversized requests in a short project note.",
        "Have the assistant write parameterized boundary tests using `unittest.subTest`. Add a test that the input list remains unchanged.",
        "Change the slice back temporarily in a scratch copy. Confirm the suite catches the regression and rerun with the reviewed fix."
      ],
      "check": "A fresh checkout passes the tests. Reintroducing the off-by-one error fails at least the exact-size and zero-size cases."
    },
    "compare": "Claude Code fits interactive terminal work with repository guidance. GitHub Copilot on GitHub suits an issue-to-review workflow where a remote branch is the deliverable.",
    "cost": "Subscription allowances and API-based usage have different limits. Track session length, tool output and model selection. Include the cost of extra agents when estimating a batch of tasks.",
    "pitfall": "An agent reports a green build after discovering zero tests. Confirm the directory, module naming and nonzero test count in command output. Keep a known-failing mutation in your QA routine.",
    "quiz": [
      "A run exits successfully after discovering zero tests. What proves the harness is useful?",
      [
        "A longer prompt",
        "Granting broader permissions",
        "A known regression makes the intended test fail"
      ],
      2,
      "A controlled failure checks discovery as well as the assertion. An exit status alone cannot distinguish an empty suite."
    ],
    "refs": [
      [
        "Install and start Claude Code",
        "https://code.claude.com/docs/en/quickstart",
        "Anthropic"
      ],
      [
        "Configure permissions",
        "https://code.claude.com/docs/en/permissions",
        "Anthropic"
      ],
      [
        "Project instructions and memory",
        "https://code.claude.com/docs/en/memory",
        "Anthropic"
      ],
      [
        "Manage costs",
        "https://code.claude.com/docs/en/costs",
        "Anthropic"
      ]
    ]
  },
  "codex": {
    "title": "OpenAI Codex",
    "subtitle": "Automate repeatable repository reviews from a shell",
    "intro": "Your team upgrades a dependency across several repositories. Every review should identify affected calls, show evidence and record untested assumptions. Use Codex CLI to make the review repeatable while keeping changes under human control.",
    "flow": [
      "Working tree",
      "AGENTS.md",
      "Inspect & test",
      "Review report"
    ],
    "mechanics": [
      "Codex assembles instructions at the beginning of a run. Project guidance is discovered from the repository root toward the starting directory. A file deeper on that path can narrow a broad convention. Start in the intended package, especially in a monorepo with different build systems.",
      "The CLI can search files, propose patches and execute commands. The **sandbox** constrains actions, and the approval policy governs requests to proceed beyond specified boundaries. Use a read-only sandbox for inventory work. For scripted jobs, `codex exec` takes a prompt and emits a final answer that a reviewer can inspect."
    ],
    "setup": [
      "With Node and npm installed, run `npm install -g @openai/codex`. Check `codex --version`, then start `codex` and complete sign-in. Use an approved account for any real project.",
      "Initialize an empty Git repository for the exercise. Add `client.py` with `def page(size=20): return size` and `caller.py` with `from client import page` followed by `limit = page()`. In `AGENTS.md` ask for file names and evidence in every review."
    ],
    "examples": [
      {
        "title": "Inventory a breaking default",
        "body": "Run the following command in the repository root. Changing the default affects callers that omit the argument. Review the evidence from both the definition and the call.",
        "lang": "Shell",
        "code": "codex exec --sandbox read-only \"Inspect client.py and caller.py. If page defaults to 50 instead of 20, identify affected calls, old and new values, and any uncertainty. Include file references.\"",
        "result": "The report should identify `limit` in `caller.py` and explain its change from 20 to 50. Check `git diff` to confirm the source files stayed unchanged."
      },
      {
        "title": "Keep one consumer stable",
        "body": "Open `codex` interactively in the same folder. Review the proposed edit and local test command before approving. Keep the API default intact for this stage.",
        "lang": "Prompt",
        "code": "Pin the existing caller to 20 using an explicit argument.\nAdd a unittest that checks the value of caller.limit.\nLeave client.py alone. Show the test output and diff.\nStop before creating a commit.",
        "result": "`page(size=20)` preserves the value. In a separate scratch copy, change the library default to 50 and rerun the test in a fresh process to rule out an import cache effect."
      }
    ],
    "project": {
      "title": "Create a reusable upgrade audit",
      "steps": [
        "Add a second consumer that already passes a size of 7 and one consumer that forwards a runtime value.",
        "Save a read-only audit prompt requesting a table of explicit, implicit and uncertain callers with path references.",
        "Run it after a proposed migration. Manually sample all three categories and retain a local before-and-after report."
      ],
      "check": "Explicit callers stay stable, omitted defaults are flagged, and the report states what must be observed at runtime. Check that the audit produced no source edits."
    },
    "compare": "Codex CLI supports shell-driven audits. A deterministic AST query is better when the target is a known syntax pattern and complete enumeration is essential. Feed those matches to the reviewer.",
    "cost": "Plan allowances or metered usage depend on the selected authentication and model. Start with one repository and check usage before scheduling a larger review.",
    "pitfall": "A changed instruction file appears to be ignored. Verify the launch directory, check for more specific overrides and start a fresh run so guidance is rediscovered.",
    "quiz": [
      "Which change exposes a test that only passes with today’s default?",
      [
        "Vary the default and run in a fresh process",
        "Rename the test file",
        "Increase the context window"
      ],
      0,
      "Changing the hidden dependency while holding the expected behavior fixed checks whether the caller was actually insulated."
    ],
    "refs": [
      [
        "Codex CLI",
        "https://developers.openai.com/codex/cli",
        "OpenAI"
      ],
      [
        "Command reference",
        "https://developers.openai.com/codex/cli/reference",
        "OpenAI"
      ],
      [
        "Custom instructions with AGENTS.md",
        "https://developers.openai.com/codex/guides/agents-md",
        "OpenAI"
      ],
      [
        "Plans and usage",
        "https://developers.openai.com/codex/pricing/",
        "OpenAI"
      ]
    ]
  },
  "copilot": {
    "title": "GitHub Copilot",
    "subtitle": "Turn an issue into a reviewable change",
    "intro": "A maintainer needs to fix a documentation error without changing an API. On GitHub, Copilot can investigate a repository and prepare a change for review. Clear evidence and a narrow task keep a small issue from expanding into an unrelated refactor.",
    "flow": [
      "Issue scope",
      "Repository context",
      "Draft change",
      "Human review"
    ],
    "mechanics": [
      "A repository question asks Copilot to gather context and explain its findings. A delegated coding task can create changes in a remote environment and produce a pull request. These paths have different side effects. Use a question first to settle disputed requirements.",
      "Put common build and verification guidance in `.github/copilot-instructions.md`. Keep it short and test whether relevant conventions appear in the answer. Instructions influence behavior. Repository permissions, required checks and reviewer approval independently control what reaches the default branch."
    ],
    "setup": [
      "Sign in to GitHub and verify Copilot is enabled for a practice repository you control. The web interface works without a local extension. Check that your plan and organization permit cloud coding tasks before requesting a pull request.",
      "Create a synthetic `format.py` containing `def label(n): return f\"{n} ms\"` and a README claiming `label(3)` yields `3 s`. Use the repository’s Copilot interface to ask where `label` is defined. Confirm the answer identifies `format.py`."
    ],
    "examples": [
      {
        "title": "Investigate a unit mismatch",
        "body": "Ask a read-only question on the repository. Provide both file names so the model has to compare the example with executable behavior.",
        "lang": "Prompt",
        "code": "Read README.md and format.py. For label(3), quote the\nobserved return value and the documented value.\nWhich file should change if milliseconds are canonical?\nCite both paths. Do not create files or a pull request.",
        "result": "The code produces `3 ms`. The answer should recommend a documentation edit and explicitly tie that recommendation to the stated unit policy."
      },
      {
        "title": "Constrain a delegated patch",
        "body": "After approving the scope, use a practice repository where you intend to create a test pull request. Give the cloud agent the following task. Review the diff yourself and leave it unmerged.",
        "lang": "Task brief",
        "code": "Update only the README example for label(3) to use ms.\nExplain how it follows from format.py. Preserve the\nimplementation and all public signatures. Include a\nmanual verification command in the pull request body.",
        "result": "The patch changes a single file. A reviewer can run `python -c \"from format import label; print(label(3))\"` from the checked-out exercise and compare the output with the README."
      }
    ],
    "project": {
      "title": "Design a documentation drift check",
      "steps": [
        "Add a second documented function with a correct example. Record which of the two examples is stale before starting.",
        "Ask for a separate Python test that compares the documented examples with the real functions. Keep the test independent of Copilot.",
        "Introduce a wrong unit in a disposable branch. Confirm the check identifies exactly that example and require review before merging any changes."
      ],
      "check": "The clean branch passes. A stale unit fails the check with the relevant function and actual output. The reference implementation remains unchanged."
    },
    "compare": "Use the GitHub interface when reviewers need an issue, branch and discussion in one place. Cursor’s desktop workflow fits rapid edits while inspecting several files locally.",
    "cost": "GitHub documents AI credit allowances for current individual plans. Long remote tasks can consume more credits, and automation may also consume CI resources. Inspect billing and spending controls before bulk delegation.",
    "pitfall": "A patch passes because it changed the assertion to match the bug. Compare expected behavior with the original issue and review test changes independently of implementation edits.",
    "quiz": [
      "Which acceptance rule best protects a documentation-only fix?",
      [
        "Require a long explanation",
        "Check the allowed file list and run the original function",
        "Let the generated patch choose its own scope"
      ],
      1,
      "A path constraint catches unintended edits, while running the original function verifies the documented behavior."
    ],
    "refs": [
      [
        "Get started on GitHub.com",
        "https://docs.github.com/en/copilot/get-started/quickstart-for-using-github-copilot-on-github-com",
        "GitHub"
      ],
      [
        "Repository custom instructions",
        "https://docs.github.com/en/copilot/how-tos/configure-custom-instructions/add-repository-instructions",
        "GitHub"
      ],
      [
        "Usage-based billing for individuals",
        "https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing",
        "GitHub"
      ]
    ]
  },
  "windsurf": {
    "title": "Windsurf (Devin Desktop)",
    "subtitle": "Package a repeatable review as a skill",
    "intro": "The same checklist appears in every release review. Make it reusable and discoverable in the editor. Windsurf’s desktop IDE is now called Devin Desktop. This walkthrough uses Devin Local, and keeps the distinction from legacy Cascade configurations visible.",
    "flow": [
      "Repository rules",
      "Skill discovery",
      "Local session",
      "Review notes"
    ],
    "mechanics": [
      "A root `AGENTS.md` supplies always-relevant project guidance. A skill packages a task-specific procedure and supporting material. The agent initially sees the skill name and description. The full instructions become available when it invokes the skill. That keeps an occasional release checklist out of unrelated conversations.",
      "Devin Local discovers workspace skills in `.devin/skills/` and also reads compatible legacy `.windsurf/skills/` directories. Review existing customizations before migrating them. A local session can inspect your workspace. Cloud execution can require separate setup for repository access, tools and configuration."
    ],
    "setup": [
      "Download Devin Desktop for your system, sign in and open an isolated folder. Select a Devin Local session. Create `CHANGELOG.md` with the line `Fixed the timeout` and `VERSION` with `1.2.0`.",
      "Create a root `AGENTS.md` asking for evidence with every finding. Start a fresh session and ask which version file exists. Confirm it identifies `VERSION` and reports `1.2.0`."
    ],
    "examples": [
      {
        "title": "Make release checks reusable",
        "body": "Save the text below in `.devin/skills/release-check/SKILL.md`. Open a fresh session and ask it to use the release-check skill on the two files. Inspect the loaded skill if it does not trigger.",
        "lang": "Markdown",
        "code": "---\nname: release-check\ndescription: Compare VERSION with the current CHANGELOG.md entry.\n---\nRead VERSION and CHANGELOG.md without editing them.\nReport a missing version heading and a missing impact note.\nInclude the relevant paths and propose a minimal correction.",
        "result": "The report flags a missing `1.2.0` heading and missing user impact. Neither file should change. A claim about the actual timeout duration would lack evidence."
      },
      {
        "title": "Distinguish facts from guesses",
        "body": "Provide a synthetic issue note stating that downloads now retry once after a timeout. Ask for a draft with an explicit evidence boundary.",
        "lang": "Prompt",
        "code": "Draft one release entry in chat for the version in VERSION.\nEvidence: downloads retry once after a timeout.\nMention observable behavior and list unknowns separately.\nDo not infer timeout durations or edit files.",
        "result": "The entry mentions version 1.2.0 and one retry. It leaves the timeout duration unspecified. Add the approved note locally and rerun the skill to check both findings clear."
      }
    ],
    "project": {
      "title": "Create a release review kit",
      "steps": [
        "Write a release template covering version, user impact and evidence. Store it beside the skill.",
        "Prepare one correct release, one incorrect heading and one note with an unsupported metric.",
        "Extend the skill to compare each note with an issue fixture. Record which findings were correct and which required human judgment."
      ],
      "check": "A mismatch produces a precise finding, a correct note stays clean and an unsupported metric gets routed to review. The kit makes no release or publication calls."
    },
    "compare": "Use a Devin Local skill for a recurring contextual review. Use a deterministic CI check for rules such as the exact version format. Claude Code offers a terminal-oriented alternative.",
    "cost": "Devin Desktop plans differ in model availability and usage limits. Review the usage dashboard after running the kit on several files and check existing plan terms during migration.",
    "pitfall": "Two copies of a migrated skill can conflict. Inspect the session’s loaded customizations, choose a canonical folder and verify the effective skill in a new workspace before retiring any shared configuration.",
    "quiz": [
      "Where should a long procedure used only at release time live?",
      [
        "Every source file",
        "An always-loaded global rule",
        "A named release skill"
      ],
      2,
      "The skill description aids discovery, and its longer instructions load when used. This limits irrelevant context in other tasks."
    ],
    "refs": [
      [
        "Windsurf migration FAQ",
        "https://devin.ai/download",
        "Cognition"
      ],
      [
        "Desktop setup",
        "https://docs.devin.ai/desktop/getting-started",
        "Devin"
      ],
      [
        "Devin Local customizations",
        "https://docs.devin.ai/desktop/devin-local/customizations",
        "Devin"
      ],
      [
        "Plans and usage",
        "https://docs.devin.ai/desktop/accounts/usage",
        "Devin"
      ]
    ]
  }
})
