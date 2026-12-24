Object.assign(window.guides, {
  "pinecone": {
    "title": "Pinecone",
    "subtitle": "Partition search across customer workspaces",
    "intro": "Two customers store runbooks with identical titles. A support bot must find the right procedure inside the signed-in customer’s workspace. Use a managed Pinecone index, one namespace per workspace and an explicit vector schema to make the boundary visible.",
    "flow": [
      "Identity",
      "Namespace",
      "Vector query",
      "Runbook"
    ],
    "mechanics": [
      "A document index declares the fields that support ranking. A dense field fixes a vector dimension and a metric. Ordinary metadata such as a release label can narrow eligible documents. With cosine similarity the direction of the query matters. In this exercise coordinate one stands for deployment and coordinate two for billing. Production vectors must come from a compatible encoder.",
      "An upsert replaces the complete document under its ID in one namespace. Replaying a complete write with a stable ID leaves one logical document. A different namespace may use that same ID independently. Derive the namespace from a trusted membership check in your application. Treat every string produced by a chatbot as untrusted input."
    ],
    "setup": [
      "Create an isolated development project in the Pinecone console after checking its plan. Put a project key in the server environment as `PINECONE_API_KEY`. Keep it out of notebooks and browser scripts.",
      "In a fresh Python environment run `python -m pip install -U \"pinecone>=10.1.0\"`. Verify `python -c \"from pinecone import Pinecone, SchemaBuilder\"`. These snippets use the Documents API. Older vector-index tutorials use a different interface."
    ],
    "examples": [
      {
        "title": "Write a two-topic catalog",
        "body": "Run this once in a new project. Choose an unused index name. The bounded polling loop waits for provisioning before sending two synthetic documents. Reuse this index in the next example.",
        "lang": "Python",
        "code": "import os, time\nfrom pinecone import Pinecone, SchemaBuilder\n\npc = Pinecone(api_key=os.environ[\"PINECONE_API_KEY\"])\nname = \"gradient-guides\"\nschema = (SchemaBuilder().add_dense_vector_field(\n    name=\"embedding\", dimension=2, metric=\"cosine\"\n).build())\npc.indexes.create(name=name, schema=schema)\nfor _ in range(60):\n    if pc.indexes.describe(name=name).status.ready:\n        break\n    time.sleep(2)\nelse:\n    raise TimeoutError(\"Check the console before retrying\")\nidx = pc.index(name=name)\nprint(idx.documents.upsert(namespace=\"team-red\", documents=[\n    {\"_id\": \"deploy\", \"embedding\": [1., 0.], \"title\": \"Rollout\"},\n    {\"_id\": \"bill\", \"embedding\": [0., 1.], \"title\": \"Invoices\"}\n]))",
        "result": "The console should show a ready index. Inspect the upsert response for success and confirm both document IDs in team-red after indexing."
      },
      {
        "title": "Prove isolation with a negative test",
        "body": "Use the same query in two namespaces after the write becomes searchable. The query aligns exactly with the rollout vector. The application would normally select only the authenticated team.",
        "lang": "Python",
        "code": "import os\nfrom pinecone import Pinecone\n\npc = Pinecone(api_key=os.environ[\"PINECONE_API_KEY\"])\nidx = pc.index(name=\"gradient-guides\")\nfor team in [\"team-red\", \"team-blue\"]:\n    print(team, idx.documents.search(\n        namespace=team, top_k=1, include_fields=[\"title\"],\n        score_by=[{\"type\": \"dense_vector\",\n                   \"fields\": [\"embedding\"], \"values\": [1., 0.]}]\n    ))",
        "result": "Team red returns Rollout first. An empty or absent team-blue namespace must yield no red documents. Handle a missing-namespace response by returning no evidence."
      }
    ],
    "project": {
      "title": "Build a tenant-aware runbook finder",
      "steps": [
        "Index ten synthetic runbooks for each of two teams, reusing document IDs deliberately. Store the encoder revision and a source ID with each document.",
        "Implement a server endpoint that maps a test session to a permitted namespace. Reject unknown memberships before querying.",
        "Replay one complete upsert and run twenty labeled questions. Record top-three hit rate, cross-team matches and request usage."
      ],
      "check": "Each ID appears once per team, every returned passage belongs to the caller and a request with no membership makes zero database calls."
    },
    "compare": "Pinecone handles index operations as a service. Choose pgvector when runbook updates must commit in the same PostgreSQL transaction as application records.",
    "cost": "Budget serverless read units, write units, storage and egress. Model calls for hosted embedding or reranking add separate usage. Limit the development dataset and review usage before bulk ingestion.",
    "pitfall": "An immediate query can miss a successful write. Track a known ID and poll with a deadline before evaluating a fresh index. Recreating the index on every transient miss adds risk and expense.",
    "quiz": [
      "A retry sends only a title for an existing ID. What is the safer way to retain its embedding?",
      [
        "Repeat the partial upsert",
        "Use a field update or upsert the complete document",
        "Change namespaces"
      ],
      1,
      "A document upsert replaces the entire record. Retain required fields explicitly or use the update operation."
    ],
    "refs": [
      [
        "Quickstart and SDK requirements",
        "https://docs.pinecone.io/guides/get-started/quickstart",
        "Pinecone"
      ],
      [
        "Document upserts",
        "https://docs.pinecone.io/guides/data/upsert-data",
        "Pinecone"
      ],
      [
        "Dense semantic search",
        "https://docs.pinecone.io/guides/search/semantic-search",
        "Pinecone"
      ],
      [
        "Usage and cost",
        "https://docs.pinecone.io/guides/cost/understand-cost",
        "Pinecone"
      ]
    ]
  },
  "chroma": {
    "title": "Chroma",
    "subtitle": "Build a persistent local search collection",
    "intro": "A developer needs to search internal troubleshooting notes on a laptop and recover the same results tomorrow. Chroma can store documents, metadata and embeddings together in a local directory. Start with explicit coordinates so the search behavior is easy to verify.",
    "flow": [
      "Note ID",
      "Embedding",
      "Collection",
      "Filtered hits"
    ],
    "mechanics": [
      "Each record has an ID unique within its collection. A client can compute embeddings from text through an embedding function or accept precomputed vectors. Explicit vectors make the encoder your responsibility. Use the same dimensions and encoding conventions for every stored record and query.",
      "The single-node HNSW index connects nearby points in layers. Sparse upper layers guide search into a promising region. Lower layers explore more candidates. Raising `ef_search` usually improves recall at the cost of additional work. A cosine configuration returns distance as one minus cosine similarity, so a smaller result is better. Chroma’s default squared Euclidean distance has different numerical behavior."
    ],
    "setup": [
      "Activate a clean environment and run `python -m pip install -U chromadb`. Create an empty directory for this exercise and run both examples there.",
      "Check `python -c \"import chromadb; print(chromadb.PersistentClient(path='notes-db').heartbeat())\"`. A numeric response verifies the local client. No embedding model is needed for the explicit vectors below."
    ],
    "examples": [
      {
        "title": "Persist two notes and reopen them",
        "body": "Store a build failure and a login failure with stable IDs. Disable automatic embedding and provide a vector for each text. Run the snippet twice to exercise replay behavior.",
        "lang": "Python",
        "code": "import chromadb\ndb = chromadb.PersistentClient(path=\"notes-db\")\nnotes = db.get_or_create_collection(\n    name=\"runbooks\", embedding_function=None,\n    configuration={\"hnsw\": {\"space\": \"cosine\"}}\n)\nnotes.upsert(\n    ids=[\"ci\", \"login\"],\n    embeddings=[[1., 0.], [0., 1.]],\n    documents=[\"Rebuild the cache\", \"Check session expiry\"],\n    metadatas=[{\"team\": \"tools\"}, {\"team\": \"identity\"}]\n)\nprint(notes.count())",
        "result": "Both runs report 2 in a fresh database. Stable IDs let an upsert revise the same record."
      },
      {
        "title": "Compare similarity and eligibility",
        "body": "In a new Python process, open the same path. Query once across both notes and once with a team filter. Inspect the inner result list for the single query vector.",
        "lang": "Python",
        "code": "import chromadb\ndb = chromadb.PersistentClient(path=\"notes-db\")\nnotes = db.get_collection(\"runbooks\", embedding_function=None)\nfor filters in [{}, {\"where\": {\"team\": \"identity\"}}]:\n    hits = notes.query(query_embeddings=[[1., 0.]],\n                       n_results=1, **filters)\n    print(hits[\"ids\"][0], hits[\"distances\"][0])",
        "result": "The first query returns ci at distance 0. The identity filter admits only login, at distance 1. A top result can still be a weak match."
      }
    ],
    "project": {
      "title": "Ship a searchable offline error diary",
      "steps": [
        "Create twenty fictional incidents with source paths, owning teams and stable IDs. Encode each with the same local model.",
        "Add a command-line search loop that displays distance, title and team. Choose a refusal threshold using both relevant and unrelated queries.",
        "Restart the program from another directory using an absolute database path, revise one note and rerun a fixed query set."
      ],
      "check": "The second process sees all twenty IDs. The revised note appears only once. Unrelated queries return a no-match message when the nearest distance exceeds your threshold."
    },
    "compare": "Chroma provides record persistence and metadata queries in a small local setup. FAISS suits a custom retrieval pipeline where another system already handles record storage and filtering.",
    "cost": "A local collection uses disk, RAM and encoder compute. Monitor index size and peak memory during ingestion. Hosted Chroma and external embedding providers have independent billing.",
    "pitfall": "`get_or_create_collection` can reopen a collection that already uses a different configuration. Inspect the stored configuration and rebuild into a new collection when changing the metric or encoder.",
    "quiz": [
      "Why can a filter produce a worse best distance?",
      [
        "It removed a closer record from the eligible set",
        "It automatically rotates the query",
        "It normalizes the database twice"
      ],
      0,
      "The closest unrestricted neighbor may be outside the requested team."
    ],
    "refs": [
      [
        "Persistent clients",
        "https://docs.trychroma.com/docs/run-chroma/clients",
        "Chroma"
      ],
      [
        "Add records and embeddings",
        "https://docs.trychroma.com/docs/collections/add-data",
        "Chroma"
      ],
      [
        "Collection configuration",
        "https://docs.trychroma.com/docs/collections/configure",
        "Chroma"
      ],
      [
        "Query and get",
        "https://docs.trychroma.com/docs/querying-collections/query-and-get",
        "Chroma"
      ]
    ]
  },
  "qdrant": {
    "title": "Qdrant",
    "subtitle": "Filter similar events by service and time",
    "intro": "An engineer investigates a checkout timeout. The nearest log pattern comes from a retired service. A useful search should first define which incidents are eligible, then rank those candidates. Qdrant lets you combine a similarity query with structured payload conditions.",
    "flow": [
      "Incident",
      "Point",
      "Payload filter",
      "Ranked cases"
    ],
    "mechanics": [
      "A point associates a numeric or UUID identifier with one or more vectors and a JSON payload. The vector represents similarity. The payload records fields such as service, timestamp or severity. A collection defines vector size and distance. Under cosine scoring an aligned vector scores near one and an orthogonal one near zero.",
      "For large server collections, payload indexes let the planner estimate filter selectivity and locate matches. A highly selective filter may make direct scoring of the matching points cheaper than graph traversal. Create indexes for commonly filtered fields before large uploads. The Python client’s in-memory mode is a convenient correctness check with different performance characteristics."
    ],
    "setup": [
      "Install the client with `python -m pip install -U qdrant-client`. Use `QdrantClient(\":memory:\")` to work with synthetic records in one process without running a server.",
      "Check `python -c \"from qdrant_client import QdrantClient; print(QdrantClient(':memory:').get_collections())\"`. Expect an empty collection list. Use `query_points` for current query examples."
    ],
    "examples": [
      {
        "title": "Find the closest checkout failure",
        "body": "Represent similarity to a timeout on the first axis. The retired service has a perfect match. Add a required service condition so only valid checkout incidents compete.",
        "lang": "Python",
        "code": "from qdrant_client import QdrantClient, models as m\ndb = QdrantClient(\":memory:\")\ndb.create_collection(\"cases\", vectors_config=m.VectorParams(\n    size=2, distance=m.Distance.COSINE))\ndb.upsert(\"cases\", points=[\n    m.PointStruct(id=1, vector=[1., 0.], payload={\"svc\":\"old\"}),\n    m.PointStruct(id=2, vector=[.8, .6], payload={\"svc\":\"cart\"}),\n    m.PointStruct(id=3, vector=[0., 1.], payload={\"svc\":\"cart\"})\n])\nonly_cart = m.Filter(must=[m.FieldCondition(\n    key=\"svc\", match=m.MatchValue(value=\"cart\"))])\nhits = db.query_points(\"cases\", query=[1., 0.],\n                       query_filter=only_cart, limit=1)\nprint([(p.id, round(p.score, 2)) for p in hits.points])",
        "result": "Point 2 wins with score 0.8. Point 1 would rank higher if the service filter were removed."
      },
      {
        "title": "Audit a freshness window",
        "body": "A compliance report needs every event from day 5 onward regardless of similarity. Use a numeric range and scroll one record at a time. Follow the returned offset until the server ends the scan.",
        "lang": "Python",
        "code": "from qdrant_client import QdrantClient, models as m\ndb = QdrantClient(\":memory:\")\ndb.create_collection(\"days\", vectors_config=m.VectorParams(\n    size=2, distance=m.Distance.COSINE))\ndb.upsert(\"days\", points=[\n    m.PointStruct(id=i, vector=[1., 0.], payload={\"day\": i})\n    for i in [2, 5, 8]\n])\nrecent = m.Filter(must=[m.FieldCondition(\n    key=\"day\", range=m.Range(gte=5))])\noffset = None\nwhile True:\n    rows, offset = db.scroll(\"days\", scroll_filter=recent,\n                             limit=1, offset=offset)\n    print([row.id for row in rows])\n    if offset is None:\n        break",
        "result": "The two pages contain IDs 5 and 8. The inclusive lower bound keeps day 5."
      }
    ],
    "project": {
      "title": "Create an incident similarity explorer",
      "steps": [
        "Generate 100 cases across three services with day numbers. Keep an exact cosine calculation for comparison.",
        "Combine the service and day filters. Return up to three ranked incidents and their original timestamps.",
        "Move test data to a development server, index service as a keyword and day as an integer. Compare query latency and top-three recall before and after indexing."
      ],
      "check": "No returned case violates either filter. A future day yields zero matches. Evaluate recall only where the exact eligible set is nonempty."
    },
    "compare": "Choose Qdrant for a separate search service with structured filtering. Prefer pgvector for products already enforcing access and joins inside PostgreSQL.",
    "cost": "Local mode needs only local resources. A server adds RAM, storage and replica costs. Benchmark with real filter selectivity and include payload-index storage.",
    "pitfall": "A timestamp stored as a string can fail a numeric range condition silently. Validate types on ingestion and include boundary values in regression tests.",
    "quiz": [
      "You need every eligible point, including weak similarities. Which operation fits?",
      [
        "A top-one query",
        "A high score cutoff",
        "A filtered scroll through every page"
      ],
      2,
      "Scrolling enumerates records under a filter without ranking them by similarity."
    ],
    "refs": [
      [
        "Python client and local mode",
        "https://github.com/qdrant/qdrant-client",
        "Qdrant"
      ],
      [
        "Filtering conditions",
        "https://qdrant.tech/documentation/search/filtering/",
        "Qdrant"
      ],
      [
        "Payload indexing",
        "https://qdrant.tech/documentation/manage-data/indexing/",
        "Qdrant"
      ],
      [
        "Scroll points",
        "https://api.qdrant.tech/api-reference/points/scroll-points",
        "Qdrant"
      ]
    ]
  },
  "weaviate": {
    "title": "Weaviate",
    "subtitle": "Search product objects with custom vectors",
    "intro": "A catalog has a searchable product description, an exact SKU and a semantic representation. Engineers need both lexical and vector lookup over the same records. Weaviate stores objects and vector indexes together and lets the application choose the search operation for each request.",
    "flow": [
      "Product",
      "Object fields",
      "Search mode",
      "Ranked objects"
    ],
    "mechanics": [
      "Each collection defines its properties and vector configuration. A vectorizer can generate vectors during ingestion. Self-provided vectors instead let your application control the model and preprocessing. If title and image occupy different embedding spaces, assign named vectors and choose a compatible target for each query.",
      "A vector search compares a query against stored representations. A BM25 search uses token statistics, rewarding terms that identify a small part of the corpus and adjusting for field length. Hybrid search combines lexical and semantic evidence. Their raw scores use different scales, so test fusion with labeled queries before choosing weights."
    ],
    "setup": [
      "On a local Docker host, start a temporary, loopback-only development instance using `docker run --rm -p 127.0.0.1:8080:8080 -p 127.0.0.1:50051:50051 cr.weaviate.io/semitechnologies/weaviate:1.41.3`. Use only fictional records. Stopping this disposable instance discards its data.",
      "In a separate shell with Python 3.10 or newer, run `python -m pip install -U \"weaviate-client>=4.16,<5\"`. Check `http://127.0.0.1:8080/v1/.well-known/ready` for HTTP 200. The Python v4 client also requires a working gRPC port."
    ],
    "examples": [
      {
        "title": "Retrieve by direction",
        "body": "Run once against a fresh instance. Define a single unnamed vector, then insert two objects with deliberately orthogonal meanings. Search by a supplied vector using the same dimensions.",
        "lang": "Python",
        "code": "import weaviate\nfrom weaviate.classes.config import Configure, DataType, Property\nwith weaviate.connect_to_local() as client:\n    items = client.collections.create(\n        name=\"Parts\",\n        properties=[Property(name=\"label\", data_type=DataType.TEXT)],\n        vector_config=Configure.Vectors.self_provided()\n    )\n    items.data.insert(properties={\"label\":\"steel bracket\"},\n                      vector=[1., 0.])\n    items.data.insert(properties={\"label\":\"nylon strap\"},\n                      vector=[0., 1.])\n    hits = items.query.near_vector(near_vector=[.9, .1], limit=1)\n    print(hits.objects[0].properties[\"label\"])",
        "result": "The nearest direction is steel bracket. No external embedding provider participates in this query."
      },
      {
        "title": "Find a rare label word",
        "body": "Keep the first instance running. Reconnect to Parts and search its label property for the material nylon. This tests the text index independently of the vectors.",
        "lang": "Python",
        "code": "import weaviate\nwith weaviate.connect_to_local() as client:\n    items = client.collections.use(\"Parts\")\n    hits = items.query.bm25(query=\"nylon\",\n                            query_properties=[\"label\"], limit=1)\n    print([o.properties[\"label\"] for o in hits.objects])",
        "result": "The lexical search returns nylon strap. Repeating the query with bracket selects the steel part."
      }
    ],
    "project": {
      "title": "Compare catalog retrieval strategies",
      "steps": [
        "Model twenty products with a description and SKU. Encode descriptions consistently and pin the encoder version.",
        "Label ten literal part-number queries and ten paraphrases. Run keyword and vector search on each, recording the rank of the desired object.",
        "Add hybrid ranking to the same evaluation. Choose a fusion setting using half the questions and report mean reciprocal rank on the remainder."
      ],
      "check": "Show one query where keyword search wins and one where semantic search wins, or explain the measured tie. Unknown SKUs must never silently become confirmed exact matches."
    },
    "compare": "Weaviate fits a catalog that needs multiple ranking modes on shared objects. FAISS is lighter for offline nearest-neighbor experiments where a separate layer already manages product metadata.",
    "cost": "Self-hosting consumes index RAM, disk and operations time. Managed clusters add provisioned capacity costs. Separate those costs from any model provider used to vectorize objects.",
    "pitfall": "An HTTP health check can succeed while the client fails its gRPC handshake. Check port 50051 and the routing configuration before changing the schema or rebuilding vectors.",
    "quiz": [
      "The collection uses only self-provided vectors. How can a text query use semantic search?",
      [
        "Change the SKU to an integer",
        "Encode the query using the same model and call near_vector",
        "Search BM25 and treat its score as cosine"
      ],
      1,
      "The client must supply coordinates compatible with the existing vector space."
    ],
    "refs": [
      [
        "Local Docker installation",
        "https://docs.weaviate.io/deploy/installation-guides/docker-installation",
        "Weaviate"
      ],
      [
        "Vector index configuration",
        "https://docs.weaviate.io/weaviate/manage-collections/vector-config",
        "Weaviate"
      ],
      [
        "Vector similarity search",
        "https://docs.weaviate.io/weaviate/search/similarity",
        "Weaviate"
      ],
      [
        "Keyword search",
        "https://docs.weaviate.io/weaviate/search/bm25",
        "Weaviate"
      ]
    ]
  },
  "pgvector": {
    "title": "pgvector",
    "subtitle": "Join similarity search with relational data",
    "intro": "Your documentation already lives in PostgreSQL. Every change updates a page, its revision and its visibility. pgvector adds vector columns and distance operators to SQL, letting those updates share the same transaction and backup process.",
    "flow": [
      "SQL row",
      "Vector column",
      "Distance sort",
      "Visible pages"
    ],
    "mechanics": [
      "A `vector(2)` column accepts two coordinates per row. The cosine distance operator `<=>` returns a smaller number for a closer direction. Subtracting the distance from one gives cosine similarity for nonzero vectors. Exact search scores eligible rows and sorts by distance. It provides a useful reference when evaluating faster indexes.",
      "An HNSW index trades build time and memory for approximate search. Match its operator class to the distance expression. PostgreSQL can exploit the ordered index when the query sorts the distance operator directly in ascending order and requests a limited number of rows. An equivalent expression sorted by descending similarity can lead to a different plan."
    ],
    "setup": [
      "In a disposable PostgreSQL database with the pgvector server extension installed, connect with `psql`. If you need a local instance, the project publishes Docker images such as `pgvector/pgvector:pg17`. Use a development role and keep the database private.",
      "Have an authorized database owner run `CREATE EXTENSION IF NOT EXISTS vector` in the test database. Run `SELECT extversion FROM pg_extension WHERE extname = 'vector'` and confirm one version row. Run the examples in the same SQL session."
    ],
    "examples": [
      {
        "title": "Search inside an authorized workspace",
        "body": "Create temporary rows for two fictional teams. The workspace value is fixed here. A real service must derive it from authenticated membership and bind it as a query parameter.",
        "lang": "SQL",
        "code": "CREATE TEMP TABLE notes (\n  id int PRIMARY KEY, team text, embedding vector(2)\n);\nINSERT INTO notes VALUES\n  (1, 'red',  '[1,0]'),\n  (2, 'blue', '[0.8,0.6]'),\n  (3, 'blue', '[0,1]');\n\nSELECT id, 1 - (embedding <=> '[1,0]') AS similarity\nFROM notes WHERE team = 'blue'\nORDER BY embedding <=> '[1,0]'\nLIMIT 1;",
        "result": "ID 2 scores about 0.8. ID 1 has an even closer vector but belongs to a different team."
      },
      {
        "title": "Inspect the plan before tuning",
        "body": "Build a matching cosine index on the temporary table. Ask PostgreSQL to execute and explain a nearest-neighbor read. Notice which scan the optimizer selects for three records.",
        "lang": "SQL",
        "code": "CREATE INDEX notes_cos ON notes\nUSING hnsw (embedding vector_cosine_ops);\nANALYZE notes;\nEXPLAIN (ANALYZE, BUFFERS)\nSELECT id FROM notes\nORDER BY embedding <=> '[1,0]'\nLIMIT 2;",
        "result": "The plan reports two output rows. A sequential scan and sort can be cheapest for a tiny table. On larger data check for an index scan using notes_cos."
      }
    ],
    "project": {
      "title": "Add similarity search to a release database",
      "steps": [
        "Create a test table containing 5,000 synthetic release entries, product ID and embedding version. Keep the same rows for every benchmark.",
        "Before indexing, save exact top-five IDs for fifty representative queries. Add an HNSW index and rerun those queries using the same filters.",
        "Compare top-five overlap, latency and index size at two `hnsw.ef_search` settings. Capture the actual query plans."
      ],
      "check": "Report recall against the exact baseline for each product. A product with no records must return an empty list, including under approximate search."
    },
    "compare": "Use pgvector when transactional writes, SQL joins and existing database governance dominate. Qdrant provides an independently scalable search service when index workloads compete with transactional traffic.",
    "cost": "Budget PostgreSQL RAM, disk, index builds, write-ahead logging and replicas. Measure incremental database load and index size before selecting a larger instance.",
    "pitfall": "Selective filters can leave fewer than k rows after approximate scanning. Test higher search effort, iterative scans on supporting versions, partial indexes or exact search over a smaller filtered set.",
    "quiz": [
      "Which ordering best matches a cosine HNSW index?",
      [
        "ORDER BY embedding <=> query_vector LIMIT 5",
        "ORDER BY id LIMIT 5",
        "ORDER BY embedding <-> query_vector LIMIT 5"
      ],
      0,
      "The cosine operator and ascending distance order match vector_cosine_ops. The last expression requests Euclidean distance."
    ],
    "refs": [
      [
        "Extension and SQL operations",
        "https://github.com/pgvector/pgvector#querying",
        "pgvector"
      ],
      [
        "HNSW indexes",
        "https://github.com/pgvector/pgvector#hnsw",
        "pgvector"
      ],
      [
        "Filtering and iterative scans",
        "https://github.com/pgvector/pgvector#filtering",
        "pgvector"
      ],
      [
        "Reading execution plans",
        "https://www.postgresql.org/docs/current/using-explain.html",
        "PostgreSQL"
      ]
    ]
  },
  "faiss": {
    "title": "FAISS",
    "subtitle": "Benchmark nearest neighbors in memory",
    "intro": "An approximate search service returns a plausible shortlist. How many true neighbors did it miss? FAISS gives you a fast exact baseline and several approximate indexes under one interface, so you can measure recall and speed on identical vectors.",
    "flow": [
      "Float matrix",
      "Index",
      "Query batch",
      "IDs and scores"
    ],
    "mechanics": [
      "FAISS consumes matrices with one vector per row. Use contiguous float32 arrays and a fixed dimension. A flat index stores every component and checks every candidate. `IndexFlatL2` returns squared Euclidean distances. `IndexFlatIP` maximizes inner products. Normalize each nonzero stored vector and each query to compare cosine similarity using inner products.",
      "An inverted file index clusters training vectors into coarse regions. At query time it searches a specified number of nearby lists, controlled by `nprobe`. Fewer probes can save work but miss a neighbor across a cluster boundary. Product quantization can shrink each vector into compact codes by representing groups of coordinates with learned codebooks, trading some score accuracy for memory."
    ],
    "setup": [
      "Install the CPU package in a clean Python environment with `python -m pip install faiss-cpu numpy`. Use Python 3.10 or later on a supported platform.",
      "Check `python -c \"import faiss; print(faiss.IndexFlatL2(2).ntotal)\"`. An empty index reports zero. Keep stable document IDs in a side table if you rely on row numbers."
    ],
    "examples": [
      {
        "title": "Calculate an exact reference by hand",
        "body": "Two points differ from the origin by [3, 4] and [1, 1]. Ask the index for both. Squaring and summing each coordinate predicts the order before you run it.",
        "lang": "Python",
        "code": "import faiss\nimport numpy as np\n\ndata = np.array([[3, 4], [1, 1]], dtype=\"float32\")\nindex = faiss.IndexFlatL2(2)\nindex.add(data)\ndist, ids = index.search(np.zeros((1, 2), \"float32\"), 2)\nprint(ids.tolist(), dist.tolist())",
        "result": "IDs are [[1, 0]] and distances are [[2.0, 25.0]]. The second distance corresponds to Euclidean length five."
      },
      {
        "title": "Expose a magnitude bias",
        "body": "A long but angled candidate [5, 5] competes with a short, aligned candidate [2, 0]. Compare the top hit before and after normalizing fresh copies. FAISS normalization mutates the arrays.",
        "lang": "Python",
        "code": "import faiss\nimport numpy as np\n\nfor unit in [False, True]:\n    x = np.array([[5, 5], [2, 0]], \"float32\")\n    q = np.array([[1, 0]], \"float32\")\n    if unit:\n        faiss.normalize_L2(x)\n        faiss.normalize_L2(q)\n    index = faiss.IndexFlatIP(2)\n    index.add(x)\n    scores, ids = index.search(q, 1)\n    print(int(ids[0, 0]), round(float(scores[0, 0]), 3))",
        "result": "Raw inner product returns row 0 with score 5. Cosine search returns row 1 with score 1. The ranking changed even though the text labels did not."
      }
    ],
    "project": {
      "title": "Measure the recall–latency tradeoff",
      "steps": [
        "Generate 20,000 seeded 64-dimensional float32 vectors and 200 independent queries. Record exact top-ten IDs from IndexFlatL2.",
        "Train an IndexIVFFlat with 64 lists on the corpus, add those records and run the same queries at 1, 4, 16 and 64 probes.",
        "After warmup, record the median batch latency and mean intersection size divided by ten. Save the seed, thread count and metric."
      ],
      "check": "With every list examined, uncompressed IVF should agree with flat search up to ties and numerical precision. A large discrepancy calls for checking row order, training and normalization."
    },
    "compare": "FAISS suits embedded or batch search with explicit control over indexing. Choose Chroma when persistence, metadata filters and document storage should come through one client.",
    "cost": "Flat float32 storage alone is about 4 × count × dimensions bytes. One million 768-dimensional records need about 3.07 GB before application copies or metadata. Include query buffers in peak memory tests.",
    "pitfall": "A search requesting more candidates than available may return −1 IDs. Mask them before indexing a Python list, where −1 would select its last record.",
    "quiz": [
      "What does IndexFlatL2 return for points [0, 0] and [3, 4]?",
      [
        "5",
        "7",
        "25"
      ],
      2,
      "The L2 index reports squared distance, 3² + 4² = 25."
    ],
    "refs": [
      [
        "Installation",
        "https://github.com/facebookresearch/faiss/blob/main/INSTALL.md",
        "FAISS"
      ],
      [
        "Getting started",
        "https://github.com/facebookresearch/faiss/wiki/Getting-started",
        "FAISS"
      ],
      [
        "Metrics and distances",
        "https://github.com/facebookresearch/faiss/wiki/MetricType-and-distances",
        "FAISS"
      ],
      [
        "Index families",
        "https://github.com/facebookresearch/faiss/wiki/Faiss-indexes",
        "FAISS"
      ]
    ]
  }
})
