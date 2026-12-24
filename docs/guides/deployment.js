Object.assign(window.guides, {
  "fastapi": {
    "title": "FastAPI",
    "subtitle": "Put a validated HTTP boundary around a predictor and test it without a socket.",
    "intro": "A model accepts a number, but a service also needs units, error behavior and a stable response. Build an endpoint that estimates queue delay in seconds from the number of jobs ahead. The tiny linear model keeps the API contract visible.",
    "flow": [
      "JSON request",
      "Validation",
      "Predictor",
      "Typed result"
    ],
    "mechanics": [
      "FastAPI turns type annotations and Pydantic models into request validation and an OpenAPI schema. A body that fails validation ordinarily gets a 422 response before your endpoint runs. A response model also controls the fields clients see. Preserve that contract when changing the model.",
      "Load an expensive model during application lifespan and mark readiness only after warm-up succeeds. Each server process typically holds its own copy. The small predictor below is available at import time, so the readiness check can be constant.",
      "A synchronous endpoint can run in a thread pool. Declaring a heavy calculation asynchronous does not make it yield. Bound concurrent work and move slow or CPU-heavy jobs to a suitable worker or inference server when profiling shows contention."
    ],
    "setup": [
      "Create an empty folder and activate an isolated Python 3.11 environment. Install `python -m pip install \"fastapi>=0.115,<1\" \"pydantic>=2,<3\" uvicorn httpx`.",
      "Save the first example as `app.py` and the second as `check_api.py`. Run `python check_api.py` before starting a server."
    ],
    "examples": [
      {
        "title": "Expose a queue predictor",
        "body": "Use strict integer counts so a fractional job or a numeric string cannot slip through. The intercept is a fixed overhead and the slope is seconds per job.",
        "lang": "Python",
        "code": "from fastapi import FastAPI\nfrom pydantic import BaseModel, Field\n\napp = FastAPI()\n\nclass Queue(BaseModel):\n    jobs: int = Field(strict=True, ge=0, le=1000)\n\nclass Prediction(BaseModel):\n    seconds: float\n    version: str\n\n@app.get(\"/ready\")\ndef ready():\n    return {\"ready\": True}\n\n@app.post(\"/predict\", response_model=Prediction)\ndef predict(q: Queue):\n    return {\"seconds\": 0.5 + 2.0*q.jobs, \"version\": \"v1\"}",
        "result": "Run `python -m uvicorn app:app --host 127.0.0.1` and open `http://127.0.0.1:8000/docs`. Submitting three jobs should return 6.5 seconds and version v1."
      },
      {
        "title": "Lock the boundary with regression tests",
        "body": "TestClient invokes the application in process. A context manager also runs lifespan hooks when you add them later.",
        "lang": "Python",
        "code": "from fastapi.testclient import TestClient\nfrom app import app\n\nwith TestClient(app) as client:\n    assert client.get(\"/ready\").status_code == 200\n    res = client.post(\"/predict\", json={\"jobs\": 3})\n    assert res.json() == {\"seconds\": 6.5, \"version\": \"v1\"}\n    for bad in [-1, 1001, 1.5, \"3\", True]:\n        assert client.post(\"/predict\", json={\"jobs\": bad}).status_code == 422\nprint(\"contract passed\")",
        "result": "The valid case passes and five invalid payloads get 422. Remove strict validation to see why the string fixture matters."
      }
    ],
    "project": {
      "title": "Ship a versioned prediction contract",
      "steps": [
        "Add a second route for batches of 1 to 32 queues with a typed list of predictions. Preserve input order and reuse the single predictor.",
        "Test an empty list, a batch of 33 queues, an invalid row and a pair of identical requests. Write down whether failure is atomic.",
        "Replace the slope with 1.8 in a v2 model. Keep the original endpoint stable and compare both against recorded wait times."
      ],
      "check": "The v1 tests still pass, invalid batches return 422 and every element in the new response identifies its model version."
    },
    "compare": "Choose FastAPI for a Python service with custom HTTP semantics and an existing inference function. Consider BentoML for model packaging and serving abstractions or a dedicated engine for continuous batching.",
    "cost": "A process per core can multiply model memory. Measure peak memory under concurrency, set deadlines and keep the public gateway responsible for authentication and payload limits.",
    "pitfall": "A 422 usually points to the field path in the response detail. Confirm that the client sent a JSON object with the specified key instead of a query parameter. Never log private inputs for routine diagnostics.",
    "quiz": [
      "Which change can multiply resident model memory?",
      [
        "Adding more worker processes",
        "Adding a response field",
        "Opening the schema page"
      ],
      0,
      "Each process can load its own model instance. Measure memory after warm-up and under peak load."
    ],
    "refs": [
      [
        "Request body models",
        "https://fastapi.tiangolo.com/tutorial/body/",
        "FastAPI"
      ],
      [
        "Testing an API",
        "https://fastapi.tiangolo.com/tutorial/testing/",
        "FastAPI"
      ],
      [
        "Containers and workers",
        "https://fastapi.tiangolo.com/deployment/docker/",
        "FastAPI"
      ]
    ]
  },
  "docker": {
    "title": "Docker",
    "subtitle": "Package the queue predictor and run an isolated local smoke test.",
    "intro": "A build that works only in your virtual environment will be difficult to roll back. Package the app, interpreter and dependencies into a versioned image. Test the very image you plan to promote.",
    "flow": [
      "Build context",
      "Image layers",
      "Container",
      "Health check"
    ],
    "mechanics": [
      "A Dockerfile describes how to assemble a filesystem and default process. The builder can reuse cached steps when their inputs are unchanged. Copying the dependency lock before application code lets a one-line model change reuse the install layer.",
      "Running the image adds a writable layer and starts its entry process. Removing the container discards that layer. Mount large immutable artifacts read-only when appropriate, verify their versions and warm the model before advertising readiness.",
      "The listener inside the container must accept traffic on its container interface. Publishing a port decides how the host can reach it. Bind the host side to loopback for this lab. A container shares the host kernel and is only one part of an isolation design."
    ],
    "setup": [
      "Complete the FastAPI example first. Install Docker with a Linux container engine. Create a clean build folder with `app.py` and a `Dockerfile`.",
      "In a clean Linux Python 3.11 environment matching the image, install the FastAPI exercise dependencies and run `python -m pip freeze > requirements.txt`. Review the lock for local paths or credentials and place it in the folder. Exclude private files and virtual environments via `.dockerignore`."
    ],
    "examples": [
      {
        "title": "Build a non-root runtime",
        "body": "Choose an absolute working directory. The numeric user needs read access to the installed packages and code. Use the exec form so the server receives stop signals.",
        "lang": "Dockerfile",
        "code": "FROM python:3.11-slim\nWORKDIR /srv\nCOPY requirements.txt .\nRUN python -m pip install --no-cache-dir -r requirements.txt\nCOPY app.py .\nENV PYTHONDONTWRITEBYTECODE=1\nUSER 10001:10001\nEXPOSE 8000\nCMD [\"python\", \"-m\", \"uvicorn\", \"app:app\", \"--host\", \"0.0.0.0\", \"--port\", \"8000\"]",
        "result": "Run `docker build -t queue-api:v1 .` in that folder. For a release record the base and built image digests. Tags can move."
      },
      {
        "title": "Test the running artifact",
        "body": "Run in one terminal and use a second for the requests once the server is ready. These commands use a POSIX shell. The small app requires no persistent writes.",
        "lang": "Shell",
        "code": "docker run --rm --read-only --tmpfs /tmp --cap-drop=ALL \\\n  -p 127.0.0.1:8080:8000 queue-api:v1\n\n# Second terminal\ncurl -fsS http://127.0.0.1:8080/ready\ncurl -fsS -H 'Content-Type: application/json' \\\n  -d '{\"jobs\":3}' http://127.0.0.1:8080/predict",
        "result": "The first call returns ready and the second returns 6.5 seconds. Stop the foreground process with Ctrl+C. The image remains available for another run."
      }
    ],
    "project": {
      "title": "Rehearse a rollback",
      "steps": [
        "Record the v1 image ID and smoke-test output. Change the predictor slope and response version, then build `queue-api:v2`.",
        "Start the two images on distinct loopback ports. Send the same three fixtures and inspect their responses and memory use.",
        "Simulate a regression by setting the new slope to zero in a third build. Switch the test client back to the known-good image."
      ],
      "check": "Your test rejects the bad image even though readiness passes. The original digest still returns v1 results without a rebuild."
    },
    "compare": "Use Docker to distribute a consistent runtime, especially with native packages. A local virtual environment is often enough for quick experiments before packaging.",
    "cost": "Image pulls and weight downloads contribute to cold start. Small layers can speed rollout. Track disk space, memory limits and any registry transfer fees.",
    "pitfall": "If a service works inside the container only, inspect the host port, container port and listener address separately. EXPOSE documents a port. Publishing it requires the run configuration.",
    "quiz": [
      "Which change preserves the dependency installation cache for a code-only edit?",
      [
        "Copy every file before installation",
        "Install from a separate lock before copying app.py",
        "Always disable the build cache"
      ],
      1,
      "A code change then invalidates only the layers after installation. The lock still controls dependency changes."
    ],
    "refs": [
      [
        "Writing a Dockerfile",
        "https://docs.docker.com/get-started/docker-concepts/building-images/writing-a-dockerfile/",
        "Docker"
      ],
      [
        "Build best practices",
        "https://docs.docker.com/build/building/best-practices/",
        "Docker"
      ],
      [
        "Run containers",
        "https://docs.docker.com/engine/containers/run/",
        "Docker"
      ]
    ]
  },
  "bentoml": {
    "title": "BentoML",
    "subtitle": "Define a model service, exercise its typed client and plan a reproducible release.",
    "intro": "When training and serving change on different schedules, a model artifact alone leaves out preprocessing, runtime libraries and API behavior. BentoML groups serving code and its dependencies around a service class.",
    "flow": [
      "Service class",
      "API schema",
      "Bento build",
      "Serving worker"
    ],
    "mechanics": [
      "A service decorator marks a class as a serving unit. An API decorator exposes selected methods. Input names and type annotations define how clients call the method. Keep feature extraction and the weight revision aligned so an old client can reproduce its results.",
      "Initialize weights in the service instance so requests can reuse them. Multiple workers can create multiple copies. If a model artifact is stored separately, package an immutable reference, verify compatibility and distinguish a missing artifact from invalid user input.",
      "A Bento is a build artifact. A running service is an instance of a specific release. Test both the source service and a clean run from the packaged version. For batching, define which axis contains independent examples, preserve output order and budget the extra waiting time."
    ],
    "setup": [
      "Use a separate Python 3.11 virtual environment on Linux or WSL. Install `python -m pip install \"bentoml>=1.4,<2\"` and record the resolved version.",
      "Save the service as `service.py` in an empty project folder. Use the same environment in two terminals. This example embeds tiny fitted coefficients and needs no model download."
    ],
    "examples": [
      {
        "title": "Define a latency estimator",
        "body": "Use a known calibration line to isolate serving behavior from training. A keyword argument maps to one named input.",
        "lang": "Python",
        "code": "import bentoml\n\n@bentoml.service\nclass Latency:\n    def __init__(self):\n        self.intercept, self.slope = 0.5, 2.0\n\n    @bentoml.api\n    def estimate(self, jobs: int) -> float:\n        return self.intercept + self.slope * jobs",
        "result": "Launch `bentoml serve service:Latency --host 127.0.0.1 --port 3000`. Inspect the generated API page at `http://127.0.0.1:3000`. This minimal signature still needs business-range checks."
      },
      {
        "title": "Check a release with a typed client",
        "body": "Save the client separately. Run it in the second terminal after startup. Keep the expected values in your test data so a new model cannot silently rewrite its own baseline.",
        "lang": "Python",
        "code": "import bentoml\n\nwith bentoml.SyncHTTPClient(\"http://127.0.0.1:3000\") as client:\n    outputs = [client.estimate(jobs=n) for n in (0, 3, 5)]\n    assert outputs == [0.5, 6.5, 10.5]\n    print(outputs)",
        "result": "The three values are in seconds. A mismatch in only the nonzero cases suggests a slope or feature-unit change. Failure on every request suggests a startup or schema issue."
      }
    ],
    "project": {
      "title": "Package a calibrated predictor",
      "steps": [
        "Add input bounds for jobs and test a negative count. Record how a client distinguishes rejected input from a genuine prediction.",
        "Add a `bentofile.yaml` with `service: \"service:Latency\"` and `include: [\"service.py\"]` on separate lines. Run `bentoml build` in the project and record its versioned tag.",
        "Stop the development server, serve the recorded tag on the same loopback port and repeat the test. Change the local source and rerun the unchanged artifact."
      ],
      "check": "The packaged version returns the original three predictions after the source edit. Your release notes include the environment, tag and invalid-input contract."
    },
    "compare": "Use BentoML when the serving unit, versioned package and model lifecycle belong together. Choose FastAPI when integrating a predictor into a broader web product with custom middleware.",
    "cost": "Each worker consumes memory. Measure cold starts and calls per second before adding replicas. Local testing needs no managed endpoint. Hosted infrastructure is billed separately.",
    "pitfall": "When a source service works but a Bento fails, compare included files, imported dependencies and the exact service reference. An undeclared local weights path can work only on the training machine.",
    "quiz": [
      "Where should you load reusable weights in this class-based example?",
      [
        "On every prediction",
        "In the HTTP client",
        "Once during service instance initialization"
      ],
      2,
      "Initialization lets requests reuse the model. Memory still depends on the number of workers and instances."
    ],
    "refs": [
      [
        "Class-based service quickstart",
        "https://github.com/bentoml/BentoML/blob/main/docs/source/get-started/hello-world.rst",
        "BentoML"
      ],
      [
        "Packaging for deployment",
        "https://github.com/bentoml/BentoML/blob/main/docs/source/get-started/packaging-for-deployment.rst",
        "BentoML"
      ],
      [
        "Project and releases",
        "https://github.com/bentoml/BentoML",
        "BentoML"
      ]
    ]
  },
  "kubernetes": {
    "title": "Kubernetes",
    "subtitle": "Plan a rollout that keeps cold inference replicas away from traffic.",
    "intro": "A container can be running while the model is still loading. Kubernetes separates desired replica count, traffic eligibility and restart policy. Use those controls to replace a predictor without routing requests to cold instances.",
    "flow": [
      "Deployment",
      "ReplicaSet",
      "Ready pods",
      "Service"
    ],
    "mechanics": [
      "A Deployment reconciles a pod template and desired replica count through ReplicaSets. A rolling update gradually replaces replicas. With two desired replicas, zero unavailable and one extra allowed, plan for an extra pod during rollout plus any terminating pods still consuming resources.",
      "A startup probe can protect slow initialization before normal probes begin. A readiness failure removes a pod from normal Service traffic while it recovers. Repeated liveness failures cause a restart. Avoid tying liveness to a slow downstream model API or you may restart every replica together.",
      "The scheduler uses resource requests to decide placement. Limits constrain runtime use. Model weights, cache, activation peaks and temporary download space all matter. A stable Service name can route to changing replica IPs through a selector that matches pod labels."
    ],
    "setup": [
      "Use a disposable local cluster with kubectl configured for its context. Check `kubectl config current-context` first. The manifests target the queue image from the Docker exercise.",
      "Save the examples as `deploy.yaml` and `service.yaml`. Load `queue-api:v1` into each local node using your cluster tool before an actual rollout. Keep the experiment in its own test namespace."
    ],
    "examples": [
      {
        "title": "Gate new replicas on readiness",
        "body": "Set a 60-second nominal startup window. These sample resource sizes are for the tiny queue model only. A separate liveness endpoint would need to measure local health independently.",
        "lang": "YAML",
        "code": "apiVersion: apps/v1\nkind: Deployment\nmetadata: {name: queue}\nspec:\n  replicas: 2\n  strategy:\n    rollingUpdate: {maxUnavailable: 0, maxSurge: 1}\n  selector:\n    matchLabels: {app: queue}\n  template:\n    metadata:\n      labels: {app: queue}\n    spec:\n      containers:\n        - name: api\n          image: queue-api:v1\n          imagePullPolicy: IfNotPresent\n          ports: [{containerPort: 8000}]\n          resources:\n            requests: {cpu: 100m, memory: 128Mi}\n            limits: {cpu: 500m, memory: 256Mi}\n          startupProbe:\n            httpGet: {path: /ready, port: 8000}\n            periodSeconds: 5\n            failureThreshold: 12\n          readinessProbe:\n            httpGet: {path: /ready, port: 8000}\n            periodSeconds: 3",
        "result": "A new pod must finish startup and pass readiness to receive traffic. If the image is unavailable, fix image distribution before changing probes."
      },
      {
        "title": "Expose one stable in-cluster address",
        "body": "The client uses port 80. The Service forwards to port 8000 on pods selected by the app label. This manifest creates no public load balancer.",
        "lang": "YAML",
        "code": "apiVersion: v1\nkind: Service\nmetadata: {name: queue}\nspec:\n  type: ClusterIP\n  selector: {app: queue}\n  ports:\n    - name: http\n      port: 80\n      targetPort: 8000",
        "result": "Use `kubectl apply --dry-run=client -f deploy.yaml -f service.yaml` to check the manifests against your configured environment without persisting them. Dry-run alone cannot confirm image pulls or routing."
      }
    ],
    "project": {
      "title": "Practice a failed rollout locally",
      "steps": [
        "On the disposable cluster create a namespace with `kubectl create namespace gradient-lab`. Apply both files with `kubectl -n gradient-lab apply -f deploy.yaml -f service.yaml` and watch `kubectl -n gradient-lab rollout status deployment/queue`.",
        "Run `kubectl -n gradient-lab port-forward service/queue 8080:80` and test the local predictor. Inspect the ready endpoints with `kubectl -n gradient-lab get endpointslices`.",
        "Change only the readiness path to `/missing` and reapply the Deployment. Inspect pod events, then recover with `kubectl -n gradient-lab rollout undo deployment/queue`. Restore the file and remove your disposable environment after testing."
      ],
      "check": "With capacity for the extra pod, the bad replica stays unready while two old ones remain available. After undo, two healthy pods serve predictions. Port forwarding checks a chosen pod, so also verify endpoint membership."
    },
    "compare": "Prefer Kubernetes when multiple services need coordinated rollouts, scheduling and isolation across nodes. A single container can be easier to operate for low-traffic prototypes.",
    "cost": "Include surge capacity, idle replicas, downloads and monitoring in cost estimates. GPU services may need a different rollout policy when no spare device is available.",
    "pitfall": "A healthy pod with no Service traffic often has mismatched labels or a wrong target port. Check selectors and EndpointSlices before changing replica count.",
    "quiz": [
      "A loaded model is temporarily too busy to take requests. Which probe controls traffic eligibility?",
      [
        "Readiness",
        "Startup only",
        "Liveness"
      ],
      0,
      "Readiness controls normal Service routing. Restarting a busy model can increase pressure by adding a cold start."
    ],
    "refs": [
      [
        "Deployments and rollout strategy",
        "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/",
        "Kubernetes"
      ],
      [
        "Startup, liveness and readiness probes",
        "https://kubernetes.io/docs/concepts/configuration/liveness-readiness-startup-probes/",
        "Kubernetes"
      ],
      [
        "Service routing",
        "https://kubernetes.io/docs/concepts/services-networking/service/",
        "Kubernetes"
      ]
    ]
  }
})
