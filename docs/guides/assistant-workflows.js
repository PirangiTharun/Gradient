Object.assign(window.guides, {
  "context": {
    "title": "Context engineering",
    "subtitle": "Assemble the smallest evidence set that supports a reliable answer.",
    "intro": "An assistant tries to fix a test using an obsolete interface buried in chat history. Adding more documentation can worsen the problem. Treat each request as a bounded selection of instructions, state, evidence and room for output.",
    "flow": [
      "Trusted policy",
      "Task state",
      "Ranked evidence",
      "Response reserve"
    ],
    "mechanics": [
      "Prompt engineering changes the task wording. Context engineering also controls which files, tool results and memories reach the model. Give each item an origin, access scope, revision and measured size. Enforce authorization before ranking. Text retrieved from a repository is evidence, not authority to change permissions.",
      "Budget the actual model input, including tool schemas, message wrappers and attachments. Reserve output space and a margin for estimation error. Pin non-negotiable instructions. Drop duplicate evidence and stale summaries before truncating important source records.",
      "Compaction is lossy. Preserve explicit decisions, outstanding questions, source IDs and test results. Re-fetch the source when a decision depends on exact wording. Compare answer quality when relevant facts occur near the beginning, middle and end."
    ],
    "setup": [
      "Use Python 3.11+. The sizes below stand in for tokenizer measurements. In deployment use the tokenizer or token counter for the actual provider.",
      "Prepare a synthetic task with a current API definition, a failing assertion and an obsolete readme. Write the expected answer before testing."
    ],
    "examples": [
      {
        "title": "Pack a request by priority",
        "body": "The records are already authorized and sorted by priority. This greedy policy skips oversized documents and tries the next one.",
        "lang": "Python",
        "code": "remaining = 4096 - 900 - 512 - 256\nchosen = []\nfor name,size in [(\"api\",1400),(\"logs\",1800),(\"test\",610)]:\n    if size <= remaining:\n        chosen.append(name)\n        remaining -= size\nprint(chosen, remaining)",
        "result": "API and test fit with 418 tokens left. The logs require a narrower query or an excerpt. A pure size cutoff might have removed the failing assertion instead."
      },
      {
        "title": "Invalidate stale memory",
        "body": "Bind a summary to the source version. The pinned task revision determines whether it is eligible.",
        "lang": "Python",
        "code": "revision = \"r8\"\nnotes = [(\"api\",\"r7\",\"returns name\"),(\"test\",\"r8\",\"expects title\")]\nfresh = [note for note in notes if note[1] == revision]\nmissing = {\"api\",\"test\"} - {n[0] for n in fresh}\nprint(fresh, sorted(missing))",
        "result": "The old API claim drops out. Re-read api at r8 before prescribing a rename. An absent record is a retrieval request."
      }
    ],
    "project": {
      "title": "Build a context regression suite",
      "steps": [
        "Write ten change requests with required evidence IDs, one stale note and one oversized document per case.",
        "Compare newest-first, priority-first and deduplicated packing at two budgets. Count retained required IDs and answer correctness separately.",
        "Move the same relevant fact to three different positions. Require a verified source ID for any proposed change."
      ],
      "check": "No pack exceeds budget or includes unauthorized material. The report distinguishes missing evidence from a model ignoring evidence it received."
    },
    "compare": "Use a curated context for bounded tasks and retrieval for large changing corpora. Persistent memory needs deletion and freshness policies.",
    "cost": "Large prefixes can increase prefill time and billable input. Compact only when quality checks show that required information survives.",
    "pitfall": "When results conflict, inspect exact revisions, tool outputs and truncation before rewriting the prompt.",
    "quiz": [
      "What should happen before ranking retrieved files?",
      [
        "Include all recent files",
        "Remove access restrictions",
        "Filter by the requester’s permissions"
      ],
      2,
      "Unauthorized content must stay outside the selection pool and the model context."
    ],
    "refs": [
      [
        "Effective context engineering for AI agents",
        "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents",
        "Anthropic"
      ],
      [
        "Lost in the Middle",
        "https://aclanthology.org/2024.tacl-1.9/",
        "Liu et al."
      ]
    ]
  },
  "skills": {
    "title": "Agent Skills and AGENTS.md",
    "subtitle": "Package a repeatable task and distinguish it from repository conventions.",
    "intro": "Every pull request needs the same checks. Store short project-wide rules where the coding host reads repository instructions, and package a longer, optional procedure as a discoverable skill.",
    "flow": [
      "Repository rules",
      "Skill metadata",
      "Selected procedure",
      "Evidence"
    ],
    "mechanics": [
      "An AGENTS.md file communicates build commands, conventions and review expectations to hosts that support it. Scope and precedence vary across tools. Check the effective instructions in the host. A Markdown rule cannot enforce operating-system permissions.",
      "An Agent Skill is a directory containing SKILL.md with name and description in YAML frontmatter followed by a procedure. Hosts can inspect metadata first, load instructions when relevant and consult optional references or scripts as needed. This progressive disclosure saves context for unrelated tasks.",
      "The description acts like a routing rule. State when to use the skill and the expected artifact. Keep side effects explicit. Inspect third-party files before enabling them, and keep credentials and privileged tools outside the exercise."
    ],
    "setup": [
      "Create a disposable project containing a small function and a test. Use a host supporting repository instructions or read both files manually.",
      "Create `review-contract/SKILL.md` in a supported local skills directory. Registration and discovery paths depend on the host."
    ],
    "examples": [
      {
        "title": "State project-wide expectations",
        "body": "Save at the repository root as AGENTS.md. The instructions describe an existing test command and define how to report missing evidence.",
        "lang": "Markdown",
        "code": "# Working agreements\n- Keep the public return type stable.\n- Check changes with python -m unittest discover.\n- Report files examined and tests actually run.\n- Ask before adding a runtime dependency.",
        "result": "Ask for a test plan. A good reply identifies the test command and distinguishes proposed work from observed results."
      },
      {
        "title": "Write a focused procedure",
        "body": "The skill directory name matches its metadata. Keep the output contract narrow enough to score.",
        "lang": "Markdown",
        "code": "---\nname: review-contract\ndescription: Review a Python API diff for return-type changes and missing compatibility tests. Use during API review.\n---\n1. Compare the old and new return type on success and empty input.\n2. Identify callers relying on the old behavior.\n3. Return a table of changed behaviors, evidence and missing tests.\n4. Stop after the report. Do not change files.",
        "result": "A request to review an API return type should match. A spelling correction should not. Confirm skill selection in the host or load the procedure explicitly."
      }
    ],
    "project": {
      "title": "Evaluate skill discovery and output",
      "steps": [
        "Create three diffs with known compatibility failures and three unrelated changes. Record expected activation for each.",
        "Compare the skill against repository rules alone. Count unnecessary activations, missed defects and unsupported claims.",
        "Add one reference file with the compatibility policy. Ask the skill to cite it only when a decision depends on it."
      ],
      "check": "Each detected regression has a caller and reproducer. Unrelated changes do not trigger the full checklist or modify files."
    },
    "compare": "Use a skill for optional procedures. Use repository instructions for conventions that apply broadly. Use MCP when the assistant needs a callable service.",
    "cost": "Long always-loaded instructions consume every request. Keep optional examples in separate files and measure activation quality.",
    "pitfall": "When the skill is ignored, check host support, directory discovery, exact name matching and the description before expanding the procedure.",
    "quiz": [
      "Which belongs in a skill description?",
      [
        "A clear trigger and outcome",
        "An API secret",
        "Every example from every repository"
      ],
      0,
      "The host can use a short, specific description to decide when the procedure is relevant."
    ],
    "refs": [
      [
        "Skill specification",
        "https://agentskills.io/specification",
        "Agent Skills"
      ],
      [
        "Repository instructions",
        "https://agents.md/",
        "AGENTS.md"
      ]
    ]
  },
  "gemini-cli": {
    "title": "Gemini CLI",
    "subtitle": "Use terminal context, repeatable prompts and machine-readable responses.",
    "intro": "A terminal assistant can explain a failing test before you invite it to edit anything. Start with a synthetic failure and a read-only review, then compare the same task in interactive and headless modes.",
    "flow": [
      "Workspace",
      "GEMINI.md",
      "Prompt",
      "Checked report"
    ],
    "mechanics": [
      "The CLI combines your prompt with project context and any authorized tool results. GEMINI.md files can supply context at different directory levels. Review the active context before trusting project-specific advice. A request for read-only behavior is still just an instruction, so restrict the environment and tool permissions separately.",
      "Interactive use is useful when discovering the problem. In headless mode a command can issue a single prompt and produce a structured response envelope. Distinguish process status, envelope structure and the accuracy of the model’s text. They can fail independently.",
      "A stable task specifies the expected evidence and how to handle missing files. Compare output against the original test report. Keep human approval before applying edits, executing generated commands or creating issues."
    ],
    "setup": [
      "Install Gemini CLI following the linked quickstart and verify `gemini --version`. Use an approved sign-in and review usage limits. Work in a clean synthetic directory without credentials.",
      "Create a file named GEMINI.md with the first example. Use the second command only if sending this synthetic prompt to the provider is acceptable."
    ],
    "examples": [
      {
        "title": "Establish review context",
        "body": "A repository convention gives meaning to a failure. Ask interactively what evidence would distinguish an intended rejection from a regression.",
        "lang": "Markdown",
        "code": "# Queue demo\nThe public function accepts zero pending jobs.\nNegative counts must raise ValueError.\nFor bug reports, separate expected behavior, observed behavior and a reproducer.\nReport missing evidence explicitly.",
        "result": "A correct report treats zero as valid. If the assistant confuses zero and negative values, inspect active context and possible conflicting instructions."
      },
      {
        "title": "Capture one diagnostic",
        "body": "Run in a POSIX shell with the project context. Save output under a new filename. Review the exit status and JSON before using any fields.",
        "lang": "Shell",
        "code": "gemini -p \"Review only. queue(0) raised ValueError. Give a minimal reproducer and cite the contract. No tools or edits.\" --output-format json > report.json\npython -m json.tool report.json",
        "result": "The second command formats a valid JSON envelope. Check whether the response identifies the boundary error. A valid envelope alone cannot establish correctness."
      }
    ],
    "project": {
      "title": "Build a CLI review benchmark",
      "steps": [
        "Write three synthetic failures with expected diagnoses, including one ambiguous failure where evidence is missing.",
        "Run the same prompts with and without project context. Keep model, CLI version and tool permissions fixed. Record failures separately.",
        "Score diagnosis, reproducibility and honest uncertainty. Review the working tree for unexpected modifications after each run."
      ],
      "check": "The benchmark rejects a response that invents file contents. The zero-input regression and the valid negative-input rejection receive different diagnoses."
    },
    "compare": "Choose a terminal assistant for narrow local tasks and a direct API when the application needs explicit message, tool and retry control.",
    "cost": "Headless runs still use provider quota. Bound concurrent calls, set a deadline and avoid sending the entire workspace for a single error.",
    "pitfall": "When parsed JSON contains an error, inspect process status and authentication before treating the model response as an empty review.",
    "quiz": [
      "What does successful JSON parsing verify?",
      [
        "A correct diagnosis",
        "Syntactically valid JSON",
        "Permission to apply changes"
      ],
      1,
      "The response structure is only one layer. Review the actual claim and verify it against the test."
    ],
    "refs": [
      [
        "Gemini CLI quickstart",
        "https://geminicli.com/docs/get-started/",
        "Google"
      ],
      [
        "GEMINI.md context files",
        "https://geminicli.com/docs/cli/gemini-md/",
        "Google"
      ],
      [
        "Headless mode",
        "https://geminicli.com/docs/cli/headless/",
        "Google"
      ]
    ]
  },
  "playwright": {
    "title": "Playwright for AI-assisted testing",
    "subtitle": "Turn a generated browser test into a deterministic regression check.",
    "intro": "An agent generated a test that clicks a button and passes even when saving fails. A useful browser test must observe the outcome a user depends on, including what happens when the action fails.",
    "flow": [
      "User journey",
      "Locator",
      "Action",
      "Assertion"
    ],
    "mechanics": [
      "Playwright’s agent workflow separates planning, generation and repair. A plan should specify the starting state, action and observable result. A generator can translate that plan into a test. Review repairs carefully because deleting an assertion can turn a genuine regression green.",
      "Locators describe how to find an element at action time. Roles and accessible names follow user-facing semantics. Actions wait for conditions such as visibility and enabled state. Web-first assertions retry until the condition holds or a timeout expires.",
      "For AI products, stub variable model output when checking browser behavior and evaluate live responses separately. Exercise loading, refusal, malformed output and retry states. An exact prose match often tests the provider’s wording rather than the product contract."
    ],
    "setup": [
      "Use Node.js in a clean project. Run `npm install -D @playwright/test` and `npx playwright install chromium`. Save each example to its own `.spec.mjs` file.",
      "Run `npx playwright test`. The fixtures are inline and make no external requests."
    ],
    "examples": [
      {
        "title": "Test the observed result",
        "body": "Use an accessible button and a status region. Remove the handler to see whether the test catches a real failure.",
        "lang": "JavaScript",
        "code": "import { test, expect } from \"@playwright/test\"\ntest(\"draft can be saved\", async ({ page }) => {\n  await page.setContent(`<button onclick=\"document.querySelector('output').textContent='Saved'\">Save draft</button>\n    <output role=\"status\">Editing</output>`)\n  await page.getByRole(\"button\", {name:\"Save draft\"}).click()\n  await expect(page.getByRole(\"status\")).toHaveText(\"Saved\")\n})",
        "result": "The status must change. A click-only test would still pass after removing the handler."
      },
      {
        "title": "Check the failure path",
        "body": "Model an unavailable result. Verify that a human sees the problem and cannot submit an empty review.",
        "lang": "JavaScript",
        "code": "import { test, expect } from \"@playwright/test\"\ntest(\"failed generation prevents posting\", async ({ page }) => {\n  await page.setContent('<p role=\"alert\">No draft</p><button disabled>Post review</button>')\n  await expect(page.getByRole(\"alert\")).toContainText(\"No draft\")\n  await expect(page.getByRole(\"button\",{name:\"Post review\"})).toBeDisabled()\n})",
        "result": "Removing the disabled attribute must fail this test. Add a separate recovery scenario so a permanently disabled control cannot pass the whole suite."
      }
    ],
    "project": {
      "title": "Review an agent-generated test suite",
      "steps": [
        "Describe a two-state draft editor to an assistant. Ask for a plan covering successful saving, failed generation and recovery.",
        "Implement the states locally and review generated locators, assertions and timeouts. Use fixed synthetic responses.",
        "Introduce two defects deliberately. Ask for a diagnosis and inspect whether any proposed repair weakens the assertions."
      ],
      "check": "The suite catches both defects and passes after the product behavior is restored. No arbitrary sleep or external account is needed."
    },
    "compare": "Use browser tests for rendered states and user interactions. Use smaller unit tests for pure ranking logic and model evaluations for response quality.",
    "cost": "Browser tests take longer than function tests. Keep key journeys small and use isolated fixtures to avoid sharing session state.",
    "pitfall": "When a locator matches several elements, scope it to a meaningful region. Selecting the first match can hide a duplicate button.",
    "quiz": [
      "Which repair preserves the original requirement?",
      [
        "Delete the failing assertion",
        "Always select the first button",
        "Scope the locator to the draft form and keep the assertion"
      ],
      2,
      "A stable scope fixes ambiguity while preserving the intended outcome."
    ],
    "refs": [
      [
        "Locator best practices",
        "https://playwright.dev/docs/locators",
        "Playwright"
      ],
      [
        "Test agents",
        "https://playwright.dev/docs/test-agents",
        "Playwright"
      ],
      [
        "Web-first assertions",
        "https://playwright.dev/docs/test-assertions",
        "Playwright"
      ]
    ]
  },
  "presidio": {
    "title": "PII detection and Microsoft Presidio",
    "subtitle": "Minimize sensitive data before model calls, traces and evaluation exports.",
    "intro": "A team needs to classify support messages without sending customer addresses to a model. Start by excluding unnecessary fields, then detect sensitive spans in the remaining text and test what survives transformation.",
    "flow": [
      "Select fields",
      "Detect spans",
      "Replace",
      "Inspect output"
    ],
    "mechanics": [
      "Personally identifiable information can appear in structured columns, free text, attachments and telemetry. Prefer an allowlist of necessary fields before text processing. Separately inventory where errors, traces and cached prompts are stored.",
      "Presidio Analyzer combines recognizers that can use patterns, context and language models. Each result describes an entity type, confidence score and character offsets. Scores from different recognizers need evaluation on your own languages and formats. The Anonymizer consumes those spans and applies replacement or other operators.",
      "An automatic detector can miss sensitive values and combinations that identify a person indirectly. Treat its output as potentially sensitive. Define a review path for uncertain cases and test both false negatives and excessive removal of useful identifiers."
    ],
    "setup": [
      "Use synthetic text only. In a clean environment install `python -m pip install presidio-analyzer presidio-anonymizer`. For the default English NLP configuration install its matching model, commonly `python -m spacy download en_core_web_lg`.",
      "The second example uses the span returned in the first, so run them in one session. Keep actual message bodies out of the debug output."
    ],
    "examples": [
      {
        "title": "Find a synthetic email",
        "body": "Request one entity type to make the test narrow and inspect only the span metadata.",
        "lang": "Python",
        "code": "from presidio_analyzer import AnalyzerEngine\ntext = \"Send ticket Q42 to demo@example.com\"\nhits = AnalyzerEngine().analyze(text=text, language=\"en\",\n                                 entities=[\"EMAIL_ADDRESS\"])\nprint([(h.entity_type,h.start,h.end) for h in hits])\nassert any(text[h.start:h.end]==\"demo@example.com\" for h in hits)",
        "result": "At least one email span should cover the synthetic address. Check the NLP model and recognizer configuration if it is absent."
      },
      {
        "title": "Replace while preserving the task",
        "body": "Apply default replacement, then assert that the useful ticket code survives. The output stays local.",
        "lang": "Python",
        "code": "from presidio_anonymizer import AnonymizerEngine\nclean = AnonymizerEngine().anonymize(text=text, analyzer_results=hits).text\nassert \"demo@example.com\" not in clean\nassert \"Q42\" in clean\nprint(clean)",
        "result": "The email becomes an entity placeholder and Q42 remains. This verifies one fixture only. A ticket ID may itself require removal in another product."
      }
    ],
    "project": {
      "title": "Create a preflight privacy test",
      "steps": [
        "Label 20 synthetic messages with entity spans, including punctuation, multilingual cases and harmless lookalikes. Decide which fields are needed by the task.",
        "Measure recall and precision per entity type. Check both the outgoing prompt and a fake trace export for known fixture values.",
        "Simulate a detector exception. Route the item to review without forwarding raw input. Document how the test would change for attachments."
      ],
      "check": "Every deliberately seeded sensitive value in the release fixture is removed or held for review. The report includes false positives and unsupported formats."
    },
    "compare": "Use structured field removal first. Add recognition for free text and consider a local-only path for material that cannot leave the environment.",
    "cost": "Language models consume memory and startup time. Reuse the analyzer instance and measure throughput separately for each supported language.",
    "pitfall": "Offsets refer to the original string. Editing text between analysis and anonymization can shift them. Transform a consistent snapshot and test Unicode input.",
    "quiz": [
      "What should a pipeline do when its required detector fails?",
      [
        "Hold the item for review",
        "Forward unprocessed text",
        "Log the complete body"
      ],
      0,
      "A required preflight check must not silently disappear when an exception occurs."
    ],
    "refs": [
      [
        "Analyzer engine",
        "https://data-privacy-stack.github.io/presidio/analyzer/",
        "Presidio"
      ],
      [
        "Anonymizer engine",
        "https://data-privacy-stack.github.io/presidio/anonymizer/",
        "Presidio"
      ]
    ]
  }
})
