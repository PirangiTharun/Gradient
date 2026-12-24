Object.assign(window.guides, {
  "vercel-ai": {
    "title": "Vercel AI SDK",
    "subtitle": "Stream a response and validate structured data",
    "intro": "A dashboard needs a short release summary for engineers and a typed status for a widget. Use a single TypeScript interface for model calls, then choose an output contract that matches each consumer.",
    "flow": [
      "Server route",
      "Provider adapter",
      "Model",
      "Text or object"
    ],
    "mechanics": [
      "AI SDK Core converts a common call into a provider request. A provider adapter handles the model-specific wire format and normalizes results. Support for tools, structured output and usage fields still varies by model. Keep provider-specific options in one server module and test the feature combinations you depend on.",
      "Streaming reduces time to first visible text. The response can fail after the first chunk, so keep partial text separate from a completed record. When you need a machine-readable result, describe a schema and wait for the complete, validated value before updating application state.",
      "The examples are server-side Node scripts. Put API credentials behind your own authenticated backend. A GitHub Pages frontend can display results returned by that backend, but cannot keep a provider key secret."
    ],
    "setup": [
      "With a current Node.js LTS version, use a fresh folder and run `npm init -y` followed by `npm install ai @ai-sdk/openai zod`. Save each example in its own .mjs file. Commit the generated lockfile in a real project.",
      "Set `OPENAI_API_KEY` in the server environment and `OPENAI_MODEL` to a text model available in your account that supports structured outputs. Run with `node summary.mjs` or `node status.mjs`. Requests may incur API charges."
    ],
    "examples": [
      {
        "title": "Stream a release summary",
        "body": "Create summary.mjs. Read each chunk as it arrives. A short factual input makes it easy to check whether the result invented an outcome.",
        "lang": "JavaScript",
        "code": "import { streamText } from \"ai\"\nimport { openai } from \"@ai-sdk/openai\"\nconst result = streamText({\n  model: openai(process.env.OPENAI_MODEL),\n  prompt: \"Summarize in one line. 31 tests passed. Two skipped.\",\n  maxOutputTokens: 160\n})\nfor await (const chunk of result.textStream) {\n  process.stdout.write(chunk)\n}",
        "result": "A complete result should preserve both counts. Treat output ending before the second count as incomplete. Timing and exact phrasing vary."
      },
      {
        "title": "Produce a status widget",
        "body": "In status.mjs, constrain the output to a small vocabulary. Independently compare the classification with the source counters.",
        "lang": "JavaScript",
        "code": "import { generateText, Output } from \"ai\"\nimport { openai } from \"@ai-sdk/openai\"\nimport { z } from \"zod\"\nconst { output } = await generateText({\n  model: openai(process.env.OPENAI_MODEL),\n  output: Output.object({\n    schema: z.object({ state: z.enum([\"pass\", \"fail\", \"unknown\"]) })\n  }),\n  prompt: \"Any failing test means fail. 2 failed, 20 passed.\"\n})\nconsole.log(output.state)",
        "result": "Expect fail. A valid pass would still be a semantic error. Deterministic counters should ultimately control the release decision."
      }
    ],
    "project": {
      "title": "Build a dual-output release card",
      "steps": [
        "Send one synthetic test record through both scripts and preserve a request ID.",
        "Render the text incrementally and mark the card complete only after validation.",
        "Simulate a truncated stream and a valid but contradictory status using recorded fixtures."
      ],
      "check": "Partial output is labeled, invalid data cannot change a release, and refreshing does not expose credentials."
    },
    "compare": "Use a provider SDK when you need a vendor-specific feature immediately. A shared interface simplifies swapping compatible providers and sharing tests.",
    "cost": "Measure input, output and retry usage per successful card. Two independent generations can cost twice as much as one if their usage is similar.",
    "pitfall": "If a model cannot honor a schema, inspect model compatibility and the generated schema before retrying. A successful text response does not prove support for structured output.",
    "quiz": [
      "Which event should authorize storing the final status?",
      [
        "First streamed character",
        "Completion, schema validation and a domain check",
        "A successful connection"
      ],
      1,
      "An open connection or a partial stream provides no guarantee of complete, correct content."
    ],
    "refs": [
      [
        "Node.js quickstart",
        "https://ai-sdk.dev/docs/getting-started/nodejs",
        "Vercel"
      ],
      [
        "Text generation and streaming",
        "https://ai-sdk.dev/docs/ai-sdk-core/generating-text",
        "Vercel"
      ],
      [
        "Structured data",
        "https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data",
        "Vercel"
      ],
      [
        "OpenAI provider",
        "https://ai-sdk.dev/providers/ai-sdk-providers/openai",
        "Vercel"
      ]
    ]
  },
  "streamlit": {
    "title": "Streamlit",
    "subtitle": "Turn a Python experiment into an app",
    "intro": "Your evaluation notebook has a threshold variable. Reviewers want to change it, compare false alarms and add notes. Streamlit can turn that interaction into a Python app with no separate JavaScript build.",
    "flow": [
      "Browser widget",
      "Script rerun",
      "Session state",
      "Rendered view"
    ],
    "mechanics": [
      "Streamlit runs the script from top to bottom when a user changes most widgets. A variable created at the top is re-created on a rerun. Session State survives reruns for that session and can hold user-specific selections or conversation history. It is not a durable database.",
      "Use `st.cache_data` for repeatable data computations and `st.cache_resource` for expensive resources such as a model handle. A global cached resource can be shared between users. It must be safe for concurrent use. Keep personal chats out of shared resources and scope any permission-sensitive cache keys correctly.",
      "For expensive or paid inference, put submission behind an explicit form or button and store the last successful result. Separate rendering a stored result from performing a new request."
    ],
    "setup": [
      "In an isolated Python environment run `python -m pip install streamlit` and confirm `python -m streamlit version`.",
      "Save each example as a separate file. Launch the first with `python -m streamlit run metrics.py --server.address 127.0.0.1`. Stop it before running the second as chat.py."
    ],
    "examples": [
      {
        "title": "Explore a threshold",
        "body": "Create metrics.py. Three predictions come with known labels. Increasing the cutoff can reduce false positives while losing true positives.",
        "lang": "Python",
        "code": "import streamlit as st\nrows = [(.9, 1), (.65, 0), (.55, 1)]\nt = st.slider(\"Threshold\", 0.0, 1.0, 0.5, 0.05)\nchosen = [y for score, y in rows if score >= t]\nst.metric(\"True positives\", sum(chosen))\nst.metric(\"False positives\", len(chosen) - sum(chosen))",
        "result": "At 0.5 there are two true positives and one false positive. At 0.8 one true positive remains."
      },
      {
        "title": "Keep a session transcript",
        "body": "Create chat.py and use an echo function as a free stand-in. Render the saved messages after processing new input so each appears once.",
        "lang": "Python",
        "code": "import streamlit as st\nif \"messages\" not in st.session_state:\n    st.session_state.messages = []\nhistory = st.session_state.messages\nif q := st.chat_input(\"Enter a sample question\"):\n    history.extend([(\"user\", q), (\"assistant\", \"Echo \" + q)])\nfor role, text in history:\n    st.chat_message(role).write(text)",
        "result": "Two submissions produce four messages. A separate browser session starts empty. Reloading can reset the session."
      }
    ],
    "project": {
      "title": "Build a review console",
      "steps": [
        "Display synthetic predictions with a slider and evidence table.",
        "Add a form that saves a reviewer note to session state.",
        "Instrument a fake model with a counter and move the slider ten times."
      ],
      "check": "Changing the threshold never spends an inference call. A submission increments the counter once and another session cannot see the note."
    },
    "compare": "Streamlit works well for Python dashboards. Gradio gives direct function-to-component bindings for demos with several media types.",
    "cost": "Include server memory for caches and concurrent sessions. Measure rerun duration, model calls per submission and cold-start latency.",
    "pitfall": "Repeated responses often mean an inference call runs at module scope. Move it under a submit event and display a previous result on unrelated reruns.",
    "quiz": [
      "Where does an individual reviewer’s draft belong?",
      [
        "A global model resource",
        "A shared module variable",
        "That user’s session state"
      ],
      2,
      "Session state isolates transient user data across reruns. Persist important records separately."
    ],
    "refs": [
      [
        "Caching overview",
        "https://docs.streamlit.io/develop/concepts/architecture/caching",
        "Streamlit"
      ],
      [
        "Session State",
        "https://docs.streamlit.io/develop/api-reference/caching-and-state/st.session_state",
        "Streamlit"
      ],
      [
        "Chat input",
        "https://docs.streamlit.io/develop/api-reference/chat/st.chat_input",
        "Streamlit"
      ]
    ]
  },
  "gradio": {
    "title": "Gradio",
    "subtitle": "Expose model functions through a review UI",
    "intro": "You have a Python function that scores text. A reviewer should be able to paste a sample, inspect the returned value and test a second input without learning the function signature. Gradio binds typed interface components to Python callbacks.",
    "flow": [
      "Input component",
      "Event queue",
      "Callback",
      "Output component"
    ],
    "mechanics": [
      "An Interface maps inputs to positional function arguments and return values to output components. A Blocks app makes the event graph explicit. An event names the triggering widget, input components, callback and output components. The order matters when two values share the same type.",
      "Use state components for temporary per-session values. A module-level model can be shared across calls, so check resource safety under concurrency. A queue can limit simultaneous execution to protect a GPU from several memory-heavy calls. Queueing does not reduce the work inside each call.",
      "Keep development apps on loopback. A share URL or public deployment changes who can submit requests and consume capacity. Use authenticated access and explicit limits before exposing private data or expensive compute."
    ],
    "setup": [
      "Create a Python virtual environment, run `python -m pip install gradio` and inspect `python -m pip show gradio`.",
      "Save each example as a separate script and start one with `python demo.py`. Open the local address it prints. Leave public sharing disabled."
    ],
    "examples": [
      {
        "title": "Expose a deterministic baseline",
        "body": "A token counter is useful for smoke testing a UI before connecting a real tokenizer. Here the count is explicitly whitespace-delimited words.",
        "lang": "Python",
        "code": "import gradio as gr\n\ndef words(text):\n    return len(text.split())\n\ndemo = gr.Interface(words, inputs=\"text\", outputs=\"number\")\nif __name__ == \"__main__\":\n    demo.launch(server_name=\"127.0.0.1\", share=False)",
        "result": "“three short words” yields 3. Extra spaces produce the same result. A real tokenizer may give a different count."
      },
      {
        "title": "Wire an explicit decision button",
        "body": "Create review.py. Compare a score to a user-selected threshold only when the button is clicked. Bound simultaneous callback execution.",
        "lang": "Python",
        "code": "import gradio as gr\ndef review(score, threshold):\n    return \"review\" if score >= threshold else \"skip\"\n\nwith gr.Blocks() as app:\n    s = gr.Number(value=0.7, label=\"Score\")\n    t = gr.Slider(0, 1, value=0.6, label=\"Threshold\")\n    result = gr.Textbox(label=\"Decision\")\n    gr.Button(\"Check\").click(review, [s, t], result,\n                             concurrency_limit=1)\napp.queue().launch(server_name=\"127.0.0.1\", share=False)",
        "result": "The default pair yields review. Moving the threshold to 0.8 and clicking again yields skip."
      }
    ],
    "project": {
      "title": "Build an evaluation workbench",
      "steps": [
        "Create two named callbacks returning a prediction and its elapsed time.",
        "Display results side by side and bind both model calls to the same concurrency group if sharing a device.",
        "Test blank text, repeated clicks and a deliberately slow synthetic callback."
      ],
      "check": "Blank text gets an explicit diagnostic. A slow run cannot silently update the wrong input’s result."
    },
    "compare": "Use Interface for a single prediction and Blocks for an event-driven workflow. Streamlit is convenient when most of the page is a data report.",
    "cost": "The Python package can run locally. Budget for hosting, queue wait, temporary uploads and accelerator time when moving to a shared server.",
    "pitfall": "Unexpected output order often comes from reversed input bindings. Feed distinct values and inspect the callback directly before investigating model quality.",
    "quiz": [
      "What does a concurrency limit primarily control?",
      [
        "How many callbacks run together",
        "The model vocabulary",
        "The accuracy of a prediction"
      ],
      0,
      "Limiting active jobs protects scarce resources but can lengthen the waiting queue."
    ],
    "refs": [
      [
        "Gradio quickstart and examples",
        "https://github.com/gradio-app/gradio",
        "Gradio"
      ],
      [
        "Blocks and event execution",
        "https://github.com/gradio-app/gradio/blob/main/gradio/blocks.py",
        "Gradio"
      ],
      [
        "Installation and releases",
        "https://pypi.org/project/gradio/",
        "Gradio maintainers"
      ]
    ]
  }
})
