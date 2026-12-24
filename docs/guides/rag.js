Object.assign(window.guides, {
  "llamaindex": {
    "title": "LlamaIndex",
    "subtitle": "Retrieve cited passages from a handbook",
    "intro": "A release assistant quotes the wrong timeout. Before changing its prompt, inspect the documents it retrieved. LlamaIndex exposes each step from a source document to scored passages, so you can isolate a retrieval error without paying for a generated answer.",
    "flow": [
      "Document",
      "Nodes",
      "Vector index",
      "Evidence"
    ],
    "mechanics": [
      "A **Document** contains source text and metadata. A parser splits it into smaller **Nodes** that keep a relationship to the source. A transformation pipeline can attach metadata, compute embeddings and store the results. Use stable source identifiers so a returned node can point back to a specific document revision.",
      "At query time a retriever embeds the question, finds nearby nodes and returns scored candidates. A query engine can then synthesize an answer with a language model. Testing the retriever directly lets you ask whether the correct fact reached that second stage. A fluent answer can still be unsupported.",
      "Metadata can enter the text passed to both the embedding model and the generator. A long source path repeated on every passage may dominate a short policy line. Decide separately which fields support search, which support citations and which require server-side access checks."
    ],
    "setup": [
      "In a new Python environment install `python -m pip install llama-index-core llama-index-embeddings-huggingface`. The first example downloads a small public encoder to the local model cache. Reserve disk space and review its model card.",
      "Save the first example in `lookup.py` and run `python lookup.py`. Run the second in a separate file in that directory. Supplying an embedding model explicitly keeps retrieval local after the download."
    ],
    "examples": [
      {
        "title": "Retrieve a policy with provenance",
        "body": "Index two independent facts and inspect both the winning passage and its source. The query uses a different phrase for the deployment deadline.",
        "lang": "Python",
        "code": "from llama_index.core import Document, VectorStoreIndex\nfrom llama_index.embeddings.huggingface import HuggingFaceEmbedding\n\ndocs = [\n    Document(text=\"Deployments time out after 90 seconds.\",\n             metadata={\"source\": \"deploy-v2\"}),\n    Document(text=\"Invoice history is retained for 12 months.\",\n             metadata={\"source\": \"billing-v1\"}),\n]\nencoder = HuggingFaceEmbedding(\n    model_name=\"sentence-transformers/all-MiniLM-L6-v2\"\n)\nindex = VectorStoreIndex.from_documents(docs, embed_model=encoder)\nif __name__ == \"__main__\":\n    retrieve = index.as_retriever(similarity_top_k=1)\n    hit = retrieve.retrieve(\"How long can deployment take?\")[0]\n    print(hit.node.metadata[\"source\"], hit.node.get_content())",
        "result": "The target is deploy-v2 with the 90-second policy. A different winner warrants inspecting both scored candidates."
      },
      {
        "title": "Measure retrieval misses",
        "body": "Build a two-question regression check. Each label points to an authoritative source, so the test can run independently of wording in a generated answer.",
        "lang": "Python",
        "code": "from lookup import index\n\nretrieve = index.as_retriever(similarity_top_k=1)\ncases = {\n    \"What is the deployment timeout?\": \"deploy-v2\",\n    \"How long do we retain invoices?\": \"billing-v1\",\n}\nhits = 0\nfor question, expected in cases.items():\n    found = retrieve.retrieve(question)\n    ok = any(x.node.metadata[\"source\"] == expected for x in found)\n    hits += int(ok)\n    print(ok, question)\nprint(\"Hit rate\", hits / len(cases))",
        "result": "The acceptance target is 1.0. One wrong or missing passage yields 0.5. This tiny fixture verifies the wiring only."
      }
    ],
    "project": {
      "title": "Create a handbook evidence browser",
      "steps": [
        "Give six synthetic documents stable IDs and revisions. Include an obsolete and a current policy with conflicting timeouts.",
        "Build an index of authorized current material. Display each candidate with its source, score and exact passage.",
        "Evaluate ten paraphrases and two unsupported questions. Add a visible way to report insufficient evidence when the passage cannot support an answer."
      ],
      "check": "At least nine labeled questions return their source in the first three. Obsolete policies never appear. Both unsupported questions require a human check."
    },
    "compare": "Use LlamaIndex when document loading, splitting, retrieval and synthesis need independent tests. A direct FAISS search is leaner for a fixed matrix of vectors with existing metadata handling.",
    "cost": "Local encoding uses CPU or GPU time and the default in-memory index consumes process RAM. Persist embeddings for unchanged revisions. Hosted synthesis adds prompt and output charges.",
    "pitfall": "Reloading a vector store with a different query encoder can ruin rankings even when dimensions match. Save encoder revision, normalization and parser settings with the index.",
    "quiz": [
      "The best candidate already quotes the wrong policy version. Which step should you test first?",
      [
        "Output formatting",
        "Generation temperature",
        "Index membership and retrieval filters"
      ],
      2,
      "The wrong source reached retrieval before the language model was involved."
    ],
    "refs": [
      [
        "Build a vector index",
        "https://developers.llamaindex.ai/python/framework/module_guides/indexing/vector_store_index/",
        "LlamaIndex"
      ],
      [
        "Configure an embedding model",
        "https://developers.llamaindex.ai/python/framework/module_guides/models/embeddings/",
        "LlamaIndex"
      ],
      [
        "Node parser modules",
        "https://developers.llamaindex.ai/python/framework/module_guides/loading/node_parsers/modules/",
        "LlamaIndex"
      ],
      [
        "all-MiniLM-L6-v2 model card",
        "https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2",
        "Sentence Transformers"
      ]
    ]
  },
  "embeddings": {
    "title": "Embeddings",
    "subtitle": "Search by meaning and verify vector compatibility",
    "intro": "A developer asks how to “undo a release” while the manual calls it a rollback. A text encoder can bring the question and the answer close together in a numeric space. That lets a search service retrieve candidates even when exact phrases differ.",
    "flow": [
      "Input text",
      "Tokenizer",
      "Encoder & pooling",
      "Similarity"
    ],
    "mechanics": [
      "The tokenizer turns text into model-specific IDs. A transformer produces a contextual vector per token. A pooling operation, such as a masked mean, combines those token vectors into a sentence embedding. Training encourages related pairs to score well under a chosen similarity measure. The learned geometry depends on the training pairs.",
      "For nonzero vectors u and v, cosine similarity is their dot product divided by the product of their lengths. Normalize each to unit length once and the dot product equals cosine. For unit vectors, squared Euclidean distance becomes 2 − 2 × cosine. These two metrics then give identical ordering.",
      "Encoders for asymmetric retrieval can expect different instructions for queries and passages. Follow the model card and use `encode_query` and `encode_document` when supported. Similarity ranks candidates. A score of 0.8 has no universal interpretation as a probability of relevance."
    ],
    "setup": [
      "Use Python 3.11 for the first test. Save it as `geometry.py` and run `python geometry.py` to establish a numerical reference.",
      "For text search, install `python -m pip install -U sentence-transformers`. The second example downloads the public all-MiniLM-L6-v2 model. Check its 384-coordinate output and record the model revision for future indexes."
    ],
    "examples": [
      {
        "title": "Catch an unintended ranking change",
        "body": "The first document points exactly along the query direction. The second has a much larger norm. Compare the ranking before and after normalization.",
        "lang": "Python",
        "code": "from math import hypot\n\nq = (1, 0)\ndocs = [(1, 0), (3, 4)]\nfor d in docs:\n    dot = sum(a*b for a, b in zip(q, d, strict=True))\n    cosine = dot / (hypot(*q) * hypot(*d))\n    print(dot, cosine)",
        "result": "The rows are 1 and 1.0, then 3 and 0.6. Raw dot product prefers the larger vector. Cosine prefers the direction match."
      },
      {
        "title": "Find a paraphrased operation",
        "body": "Encode a static corpus once. Multiply the matrix by the normalized query to score every row in one operation.",
        "lang": "Python",
        "code": "from sentence_transformers import SentenceTransformer\n\nmodel = SentenceTransformer(\"sentence-transformers/all-MiniLM-L6-v2\")\ndocs = [\"Roll back a failed software deployment.\",\n        \"Download a copy of an invoice.\",\n        \"Edit a user's profile picture.\"]\nmatrix = model.encode_document(docs, normalize_embeddings=True)\nquery = model.encode_query(\"Undo the last release\",\n                           normalize_embeddings=True)\nassert matrix.shape == (3, 384)\nscores = matrix @ query\nfor i in scores.argsort()[::-1]:\n    print(round(float(scores[i]), 3), docs[i])",
        "result": "The desired first result is the rollback passage. Save the ranking and compare it against a literal word-overlap baseline."
      }
    ],
    "project": {
      "title": "Benchmark an encoder migration",
      "steps": [
        "Collect twenty synthetic queries covering exact identifiers, paraphrases and ambiguous terms. Label the acceptable passage IDs.",
        "Create a fresh index for each of two encoders. Keep chunk boundaries and queries fixed. Encode each query with its matching model.",
        "Compare recall at five, median query time and memory. Add a test that refuses a query with an incompatible encoder revision."
      ],
      "check": "A matching revision can query its index. The wrong revision is rejected even if its vector has the same width. Review any lost exact-ID matches."
    },
    "compare": "BM25 is useful for rare error codes and exact names. Combine its ranked candidates with embeddings for mixed queries and evaluate both query types.",
    "cost": "One million 384-dimensional float32 vectors require about 1.54 GB before index and metadata overhead. Hosted embedding services may also charge by input tokens. Cache by text, model and preprocessing revision.",
    "pitfall": "Long passages may be silently truncated. Count tokens with the actual encoder tokenizer and ensure the final sentence of each important passage survives encoding.",
    "quiz": [
      "Which change guarantees dot-product and cosine rankings agree for nonzero embeddings?",
      [
        "Normalize vectors to unit length",
        "Double every coordinate",
        "Increase batch size"
      ],
      0,
      "With both vector lengths equal to one the cosine denominator is one."
    ],
    "refs": [
      [
        "Semantic search",
        "https://www.sbert.net/examples/sentence_transformer/applications/semantic-search/README.html",
        "Sentence Transformers"
      ],
      [
        "Encoder methods",
        "https://www.sbert.net/docs/package_reference/sentence_transformer/SentenceTransformer.html",
        "Sentence Transformers"
      ],
      [
        "all-MiniLM-L6-v2 model card",
        "https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2",
        "Sentence Transformers"
      ]
    ]
  },
  "chunking": {
    "title": "Chunking",
    "subtitle": "Keep answers intact across passage boundaries",
    "intro": "A manual says a feature is available by default. Its next sentence excludes the free plan. If retrieval drops that exception, the assistant can give a plausible answer that misleads a customer. Design chunks around evidence that must travel together.",
    "flow": [
      "Source",
      "Boundaries",
      "Token budget",
      "Source spans"
    ],
    "mechanics": [
      "Chunking determines the smallest unit your retriever can return. Long chunks can bury an answer among unrelated topics. Very short chunks lose definitions, conditions and context. Preserve structural units such as a heading with its rule, a table header with its rows, or a function with its docstring.",
      "With a window of W units and overlap O, adjacent starts are W − O units apart. For long uniform text, repeated processing approaches a factor of W divided by W − O. A window of 200 with 50 overlap processes about one third more units than disjoint windows.",
      "Character counts are cheap proxies. Embedding models usually enforce a token limit. Count with the relevant tokenizer and leave space for any titles or instructions prepended at encoding time. Store document revision and offsets so adjacent matches can be merged before generation."
    ],
    "setup": [
      "Run the first example with Python 3.11. It deliberately uses words to make the boundaries easy to inspect.",
      "For the second install `python -m pip install langchain-text-splitters transformers`. The tokenizer downloads once. Use the same model tokenizer that will process the indexed passages."
    ],
    "examples": [
      {
        "title": "Expose a lost exception",
        "body": "Compare the same manual under two overlap settings. Stop as soon as a window reaches the end so you avoid creating a redundant final chunk.",
        "lang": "Python",
        "code": "words = \"All accounts can export except trial users today\".split()\ndef windows(width, overlap):\n    assert 0 <= overlap < width\n    for start in range(0, len(words), width - overlap):\n        stop = min(len(words), start + width)\n        yield start, \" \".join(words[start:stop])\n        if stop == len(words):\n            break\n\nfor overlap in [0, 1]:\n    print(list(windows(4, overlap)))",
        "result": "With zero overlap “export” and “except trial users” are separated. With one word repeated, the second chunk reads “export except trial users”."
      },
      {
        "title": "Split by structure and check actual tokens",
        "body": "Use a recursive splitter to prefer paragraph boundaries. Verify the output size independently with special tokens included.",
        "lang": "Python",
        "code": "from transformers import AutoTokenizer\nfrom langchain_text_splitters import RecursiveCharacterTextSplitter\n\ntok = AutoTokenizer.from_pretrained(\"sentence-transformers/all-MiniLM-L6-v2\")\nsplit = RecursiveCharacterTextSplitter.from_huggingface_tokenizer(\n    tok, chunk_size=48, chunk_overlap=8,\n    add_start_index=True\n)\ntext = (\"Policy. Export is disabled during trial.\\n\\n\"\n        \"Upgrade. Paid plans include manual export.\\n\\n\") * 5\nparts = split.create_documents([text], metadatas=[{\"source\": \"v3\"}])\nfor part in parts:\n    count = len(tok.encode(part.page_content))\n    assert count <= 64\n    print(part.metadata, count)",
        "result": "The output should contain several chunks with the v3 source label and start positions. The independent check enforces a 64-token ceiling for this fixture."
      }
    ],
    "project": {
      "title": "Run a boundary audit",
      "steps": [
        "Annotate ten rule-and-exception pairs in a sample manual. Store the source span for both parts of each pair.",
        "Try fixed windows, recursive splitting and section-based splitting. Track how many gold pairs survive together in one chunk.",
        "Retrieve the first three chunks for each question. Deduplicate overlapping spans and measure supported answers per thousand context tokens."
      ],
      "check": "The winning policy keeps all critical exceptions visible, respects the token budget and preserves a way to locate the original text. Inspect at least one failed baseline case."
    },
    "compare": "Use a recursive splitter for regular prose. A LlamaIndex node parser with document-aware structure may fit Markdown or code where headings or function boundaries carry meaning.",
    "cost": "Overlap multiplies index storage and encoding work. Compare new evidence per returned token. Duplicate context can raise generation cost while displacing useful passages.",
    "pitfall": "Repeated text can make offset recovery ambiguous. Verify offsets against the exact indexed revision and preserve an original-to-cleaned-text map when preprocessing changes whitespace.",
    "quiz": [
      "With 120-token windows and 30-token overlap, where does the second window begin if the first starts at zero?",
      [
        "30",
        "90",
        "150"
      ],
      1,
      "Adjacent windows advance by the window length minus the overlap."
    ],
    "refs": [
      [
        "Recursive text splitting",
        "https://docs.langchain.com/oss/python/integrations/splitters/recursive_text_splitter",
        "LangChain"
      ],
      [
        "Tokenizer inputs and offsets",
        "https://huggingface.co/docs/transformers/main_classes/tokenizer",
        "Hugging Face"
      ],
      [
        "Node parser modules",
        "https://developers.llamaindex.ai/python/framework/module_guides/loading/node_parsers/modules/",
        "LlamaIndex"
      ]
    ]
  },
  "reranking": {
    "title": "Reranking",
    "subtitle": "Rescore a shortlist for relevance",
    "intro": "A query asks about restoring a deleted branch. The search index returns a page about deleting branches before the recovery instructions. A second-stage ranking model can inspect the question together with each passage and promote the evidence that actually answers it.",
    "flow": [
      "Query",
      "Candidate set",
      "Pair scoring",
      "Top passages"
    ],
    "mechanics": [
      "A bi-encoder represents the question and each document separately. Documents can be indexed in advance. A **cross-encoder** places the question and one passage into the same input so attention can connect individual words across them. It typically produces a relevance score for that pair.",
      "Retrieve a modest candidate pool, apply access checks before external processing, score each eligible pair and keep a small final set. A reranker cannot promote a passage that never entered the pool. Measure first-stage recall separately from final ordering.",
      "Some checkpoints produce logits that can be negative or greater than one. A monotonic sigmoid preserves ranking but does not establish probability calibration. Keep the raw score and the model revision for debugging. Select rejection thresholds on held-out, domain-specific examples."
    ],
    "setup": [
      "Install `python -m pip install -U sentence-transformers`. Use public example text and allow the model to download to the local cache on first use.",
      "Run the first block as `score.py` on CPU. The second block is a stand-alone metric check that uses Python alone. Inspect query and passage token counts before interpreting unexpected rankings."
    ],
    "examples": [
      {
        "title": "Rerank three workflow notes",
        "body": "Supply the passages in their original retrieval order. The identifiers returned by rank are positions in this list, so preserve the mapping back to your own source IDs.",
        "lang": "Python",
        "code": "from sentence_transformers import CrossEncoder\n\nnotes = [\"Delete a stale branch using the branches menu.\",\n         \"Restore a deleted branch from its merged pull request.\",\n         \"Rename a branch from the settings page.\"]\nranker = CrossEncoder(\"cross-encoder/ms-marco-MiniLM-L6-v2\",\n                      device=\"cpu\")\nhits = ranker.rank(\"How can I recover a deleted branch?\", notes)\nfor hit in hits:\n    i = int(hit[\"corpus_id\"])\n    print(i, round(float(hit[\"score\"]), 3), notes[i])",
        "result": "The target first result is source 1. Inspect the words around restore if the model ranks deletion first. Treat the absolute score as model-specific."
      },
      {
        "title": "Separate ranking gains from retrieval misses",
        "body": "Compute mean reciprocal rank for two queries. An absent answer contributes zero. Simulate a better order on the first query while holding the candidate sets fixed.",
        "lang": "Python",
        "code": "def rr(ids, target):\n    return 1 / (ids.index(target) + 1) if target in ids else 0\n\nbefore = [[\"delete\", \"restore\"], [\"rename\", \"merge\"]]\nafter = [[\"restore\", \"delete\"], [\"merge\", \"rename\"]]\ntargets = [\"restore\", \"permissions\"]\nfor rank in [before, after]:\n    values = [rr(ids, t) for ids, t in zip(rank, targets)]\n    print(sum(values) / len(values), values)",
        "result": "The mean improves from 0.25 to 0.5. The second query still fails because permissions is absent from both lists."
      }
    ],
    "project": {
      "title": "Tune a two-stage search service",
      "steps": [
        "Label a relevant passage for each of thirty engineering questions. Save a fixed first-stage ranking of twenty passages per question.",
        "Rerank pools of five, ten and twenty. Log the original rank and final rank for every target, including absent targets.",
        "Compare recall, reciprocal rank, final prompt length and tail latency. Simulate a reranker timeout and return only authorized first-stage results."
      ],
      "check": "A chosen configuration improves ordering within an explicit latency budget. A missing target remains recorded as a retrieval miss and timeout fallback preserves permissions."
    },
    "compare": "Reciprocal rank fusion cheaply combines multiple ranked lists. A cross-encoder costs more per pair but can judge the question and passage together.",
    "cost": "A pool of twenty for one hundred queries creates two thousand pair evaluations. Batch similarly sized pairs to reduce padding. Include provider limits, device time and network overhead in latency tests.",
    "pitfall": "An apparent quality regression can come from sorting similarities in ascending order. Test with a known relevant pair, verify the score direction and retain the original candidate indices.",
    "quiz": [
      "Which observation points to a first-stage retrieval problem?",
      [
        "A relevant candidate moves from third to first",
        "A raw score exceeds one",
        "The target never appears among the candidates"
      ],
      2,
      "Only passages in the original candidate set can be rescored."
    ],
    "refs": [
      [
        "Retrieve and rerank",
        "https://www.sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html",
        "Sentence Transformers"
      ],
      [
        "Cross-encoder usage",
        "https://www.sbert.net/docs/cross_encoder/usage/usage.html",
        "Sentence Transformers"
      ],
      [
        "MS MARCO MiniLM checkpoint",
        "https://huggingface.co/cross-encoder/ms-marco-MiniLM-L6-v2",
        "Sentence Transformers"
      ]
    ]
  },
  "graphrag": {
    "title": "Microsoft GraphRAG",
    "subtitle": "Investigate relationships across many reports",
    "intro": "Incident notes mention an API, a queue and several teams. A question about common failure themes spans many documents. GraphRAG builds an index of entities, relationships and community reports so you can examine connected evidence at different levels.",
    "flow": [
      "Text units",
      "Entity graph",
      "Communities",
      "Cited answer"
    ],
    "mechanics": [
      "The standard indexing pipeline breaks text into units, extracts named entities and relationships, consolidates their descriptions and identifies communities of connected entities. Model-generated reports summarize those communities. Save the original text and reference identifiers because extraction and summarization can introduce errors.",
      "**Local search** starts from relevant entities and builds context from nearby relationships, text units and related reports. It fits a targeted question about one service. **Global search** works across community reports, producing partial answers and combining the most useful material. It fits questions that demand coverage across many incidents.",
      "Each report compresses evidence. A repeated mention may dominate a rare exception. A generated edge between two services supports further investigation. Establishing a causal chain still requires source-level evidence such as timestamps or a controlled test."
    ],
    "setup": [
      "In an isolated Python 3.12 environment install `python -m pip install graphrag`. In a clean folder run `graphrag init` and select the configured chat and embedding models. Verify the command syntax with `graphrag query --help` for your installed version.",
      "Inspect `settings.yaml`. For the OpenAI configuration place the development key in `GRAPHRAG_API_KEY` in the private `.env` file. Exclude it from Git. Check provider costs and set a test budget before indexing. Only use synthetic text.",
      "Write three `.txt` files in `input` describing Atlas calling Beacon, Beacon using Cedar Queue, and an independent Delta failure. Add document IDs, ownership and a date to each. Run `graphrag index` and inspect the Parquet artifacts in `output` before querying."
    ],
    "examples": [
      {
        "title": "Follow one dependency",
        "body": "Ask a narrow local question. Include an instruction to distinguish a directly stated edge from an inferred path, then check the returned source references.",
        "lang": "Shell",
        "code": "graphrag query \"Which service does Atlas call directly? Identify any indirect dependency separately.\" --method local",
        "result": "Atlas calls Beacon. Cedar Queue should appear only as an indirect dependency. Check entity names in the index if a direct edge to Cedar is asserted."
      },
      {
        "title": "Audit cross-report coverage",
        "body": "Add two dated incidents about queue saturation, two about slow retries and one about an unrelated configuration change. Rebuild the index after reviewing the additional cost, then ask for themes across the corpus.",
        "lang": "Shell",
        "code": "graphrag index\ngraphrag query \"Which failure themes recur across incidents? Cite the reports and flag isolated cases.\" --method global",
        "result": "Verify recurring themes against at least two source notes each. Check that the isolated configuration change is not described as common. Results can vary with the extraction model and corpus."
      }
    ],
    "project": {
      "title": "Build a small incident atlas",
      "steps": [
        "Write twelve fake reports spanning three teams. Include a service that shares a name with a team, then annotate the correct entities and six dependency edges.",
        "Compare local and global answers against a plain passage retriever on four targeted and four corpus-wide questions.",
        "Trace every generated dependency back to a note. Record unsupported edges, missing themes, input tokens and indexing time."
      ],
      "check": "The atlas distinguishes the ambiguous names, recovers the six labeled edges and flags unsupported causal claims for review. Revisit extraction settings if the tiny graph produces no usable communities."
    },
    "compare": "Start with a vector index for direct document lookup. GraphRAG can justify additional indexing work when connected evidence and corpus-level summaries matter to users.",
    "cost": "Extraction and community summarization can require many paid model calls. Measure a small subset first. Track reindexing costs as well as the number of reports processed per global query.",
    "pitfall": "Aliases can split one service into several nodes. Normalize canonical service IDs during ingestion and spot-check whether different organizations accidentally merged under a shared name.",
    "quiz": [
      "Which query most naturally fits global search?",
      [
        "Which incident patterns repeat across all teams?",
        "Who owns the Atlas API?",
        "What port does Beacon use?"
      ],
      0,
      "A cross-team theme requires broad coverage of reports, which is the purpose of global search."
    ],
    "refs": [
      [
        "Initialize, index and query",
        "https://microsoft.github.io/graphrag/get_started/",
        "Microsoft GraphRAG"
      ],
      [
        "Local search architecture",
        "https://microsoft.github.io/graphrag/query/local_search/",
        "Microsoft GraphRAG"
      ],
      [
        "Global search architecture",
        "https://microsoft.github.io/graphrag/query/global_search/",
        "Microsoft GraphRAG"
      ],
      [
        "GraphRAG source and version guidance",
        "https://github.com/microsoft/graphrag",
        "Microsoft"
      ]
    ]
  }
})
