// Each topic starts with two definitions chosen for its examples. IDs also key learner progress.
const keyDefinitions = {
  "lesson/1/1": [
    ["Artificial intelligence (AI)","Software that performs tasks such as recognizing patterns, reasoning about choices or planning a route to a goal."],
    ["Machine learning (ML)","A way to build an AI system by learning a rule from examples. A travel planner can learn how long each road takes."]
  ],
  "lesson/1/2": [
    ["Model","A function that turns an input into a prediction. In a time estimate, the input could be the number of test suites."],
    ["Weight","A number the model learns. If the weight is 2.6 minutes per suite, five suites give a prediction of 13 minutes."]
  ],
  "lesson/1/3": [
    ["Supervised learning","Learning from examples paired with the desired result, such as messages labeled spam or legitimate."],
    ["Reinforcement learning","Learning which actions to take from their consequences. A useful action can earn a reward several steps later."]
  ],
  "lesson/1/4": [
    ["State","A description of the current situation that contains what the planner needs to choose its next move. In a maze it might be your location and the keys you hold."],
    ["Path cost","The total cost of all moves along a route. Two moves costing 3 and 4 beat a single move costing 9 when the goal is to minimize cost."]
  ],
  "lesson/1/5": [
    ["Target","The outcome the system should predict. For a build assistant, this might be whether a build will fail within ten minutes."],
    ["Proxy","A measurable substitute for the goal. Clicks are easy to count but may rise even when users are less satisfied."]
  ],
  "lesson/1/6": [
    ["Baseline","A simple rule used to judge whether learning helps. Compare a trained model with always predicting the average training time."],
    ["Generalization","How well the learned rule works on new examples drawn from the intended setting. Test it on builds excluded from training."]
  ],
  "lab/1": [
    ["Slope","The change in predicted output for one more unit of input. A slope of 2 adds two minutes per job."],
    ["Intercept","Where a line crosses the vertical axis. An intercept of 3 predicts three minutes even with zero jobs."]
  ],
  "lesson/2/1": [
    ["Vector","An ordered list of numbers describing one item. Switching the coordinates of [price, distance] changes its meaning."],
    ["Cosine similarity","A measure of how closely two nonzero vectors point in the same direction. Multiplying either by a positive number leaves it unchanged."]
  ],
  "lesson/2/2": [
    ["Matrix","A rectangular table of numbers that can encode a transformation. Each output can be computed by combining inputs with one row of weights."],
    ["Shape","The sizes of an array’s axes in order. A batch of 32 images with 28 rows and 28 columns can have shape [32, 28, 28]."]
  ],
  "lesson/2/3": [
    ["Prior probability","The probability assigned before seeing a new observation. If one build in 100 usually fails, the prior failure probability is 1%."],
    ["Posterior probability","The updated probability after incorporating evidence. A warning changes the failure estimate according to how often it occurs in failed and successful builds."]
  ],
  "lesson/2/4": [
    ["Expected value","The probability-weighted average of possible outcomes. An equal chance of waiting two or eight minutes gives a five-minute expectation."],
    ["Variance","The average squared distance from that expectation. For waits of two and eight minutes it is nine minutes squared."]
  ],
  "lesson/2/5": [
    ["Derivative","The local rate of change of an output with respect to one input. Its sign tells you which way the function rises nearby."],
    ["Gradient descent","An optimization method that repeatedly moves parameters against the slope of the loss. The learning rate controls the step size."]
  ],
  "lesson/2/6": [
    ["Entropy","Average surprise when outcomes follow a given distribution. A fair coin needs one bit per outcome on average."],
    ["Cross-entropy","Average surprise when scoring the actual outcomes with a proposed distribution. The excess above entropy is the KL divergence."]
  ],
  "lab/2": [
    ["Minimum","A point whose loss is no larger than that of nearby points. The bottom of a bowl is a minimum."],
    ["Learning rate","The multiplier on the gradient in an update. An oversized step can jump across the bottom and increase the loss."]
  ],
  "lesson/3/1": [
    ["Unit of observation","The entity or event each row represents. A row per customer answers different questions from a row per purchase."],
    ["Prediction time","The instant when the system must decide. Only facts available by that instant can be valid inputs."]
  ],
  "lesson/3/2": [
    ["Sampling bias","A systematic mismatch between the examples you collect and the population you want to serve. Surveying only paying users excludes people who left."],
    ["Label noise","Errors or inconsistencies in the recorded answers. Two reviewers may label the same ambiguous ticket differently."]
  ],
  "lesson/3/3": [
    ["Feature engineering","Turning raw data into useful inputs, such as converting a timestamp into hour of day."],
    ["Standardization","Subtracting a training mean and dividing by the training standard deviation. Reuse those same statistics on future rows."]
  ],
  "lesson/3/4": [
    ["Data leakage","Using information unavailable at prediction time or letting evaluation data influence training. A completion timestamp can reveal a job’s duration."],
    ["Holdout set","Examples kept separate from fitting. A final test set should also stay out of tuning decisions."]
  ],
  "lesson/3/5": [
    ["Decision threshold","The score at which an application changes its action. Lowering the cutoff for an alert typically catches more failures and raises more false alarms."],
    ["Expected cost","The average penalty across possible outcomes, weighted by their probabilities. Missing one outage may cost more than sending ten needless alerts."]
  ],
  "lesson/3/6": [
    ["Cross-validation","Rotating which part of a dataset is held out so you can measure a training procedure on multiple splits."],
    ["Confidence interval","A range computed by a method designed to cover the true quantity at a stated frequency over repeated samples under its assumptions."]
  ],
  "lab/3": [
    ["Precision","The share of alerts that correspond to real problems. Eight correct alerts out of ten give 80% precision."],
    ["Recall","The share of real problems that trigger an alert. Finding eight of sixteen gives 50% recall."]
  ],
  "lesson/4/1": [
    ["Linear regression","A model that predicts a number by adding a constant to a weighted sum of input features."],
    ["Regularization","A constraint or penalty used to discourage overly complex fits. Ridge regression penalizes the sum of squared weights."]
  ],
  "lesson/4/2": [
    ["Logistic regression","A classifier that converts a weighted sum into a probability using the sigmoid function."],
    ["Odds","The probability of an event divided by the probability of its opposite. A probability of 0.8 gives odds of four to one."]
  ],
  "lesson/4/3": [
    ["Nearest neighbors","The training examples closest to a new input according to a chosen distance. Their labels can vote on its class."],
    ["Support vectors","Training points that determine the separating boundary of a support vector machine. Points on or inside the margin can influence it."]
  ],
  "lesson/4/4": [
    ["Decision tree","A sequence of branching questions that routes an example to a prediction. A split might ask whether a queue has more than five jobs."],
    ["Ensemble","A predictor that combines several models. A forest averages many trees, while boosting adds trees that correct earlier errors."]
  ],
  "lesson/4/5": [
    ["Clustering","Grouping examples by similarity when no target labels are supplied. Different distances can produce different groups."],
    ["Centroid","The coordinate-wise average of the members of a cluster. K-means alternates between assigning points and recomputing these centers."]
  ],
  "lesson/4/6": [
    ["Principal component analysis (PCA)","A method for finding perpendicular directions that capture as much variation in centered data as possible."],
    ["Projection","The coordinates of a point along selected directions. Keeping only the first two components turns a high-dimensional example into a point on a plot."]
  ],
  "lab/4": [
    ["Neighborhood size (k)","The number of nearest training examples consulted for a prediction. One neighbor gives a single example complete control."],
    ["Decision boundary","The set of locations where a small move can change the predicted class. Irregular boundaries can follow individual noisy labels."]
  ],
  "lesson/5/1": [
    ["Neuron","A unit that adds up weighted inputs and a bias, then applies a function to produce its output."],
    ["Activation function","The rule applied to the sum. ReLU returns zero for negative inputs and keeps positive inputs unchanged."]
  ],
  "lesson/5/2": [
    ["Multilayer perceptron (MLP)","A network of layers in which each unit can combine all outputs from the preceding layer. Nonlinear functions let it learn curved boundaries."],
    ["Hidden layer","An intermediate set of units between the input and final prediction. Its outputs become learned features for the next layer."]
  ],
  "lesson/5/3": [
    ["Backpropagation","Computing how each parameter influences a loss by working backward through the operations that produced it."],
    ["Chain rule","The derivative rule for connected functions. If one stage scales a small change by 2 and the next by 3, together they scale it by 6."]
  ],
  "lesson/5/4": [
    ["Stochastic gradient descent (SGD)","A training rule that estimates the loss gradient from sampled examples and steps in the opposite direction."],
    ["Momentum","A running combination of previous gradients that helps updates keep moving in directions that repeatedly reduce loss."]
  ],
  "lesson/5/5": [
    ["Dropout","A training technique that randomly switches off some activations for each pass so the network learns to cope without them."],
    ["Normalization","Rescaling a group of values using statistics such as its mean and variance. The chosen group distinguishes batch normalization from layer normalization."]
  ],
  "lesson/5/6": [
    ["Training loop","The repeated sequence of predicting, measuring loss, computing gradients and updating parameters."],
    ["Autograd","PyTorch’s automatic differentiation system. It records operations on tensors that require gradients so a backward pass can compute derivatives."]
  ],
  "lab/5": [
    ["Width","The number of units in a layer. More units let a layer compute more features in parallel."],
    ["Depth","The number of successive layers of computation. Each added layer can combine patterns learned by the previous one."]
  ],
  "lesson/6/1": [
    ["Convolution","Applying the same small set of weights at many image locations to detect a recurring pattern such as an edge."],
    ["Feature map","The grid of responses produced by a filter. A high value indicates a strong response at that location."]
  ],
  "lesson/6/2": [
    ["Stride","The spacing between successive filter positions. A stride of two skips every other position along an axis."],
    ["Receptive field","The part of the original image that can affect one output unit. Stacking layers can make this region larger."]
  ],
  "lesson/6/3": [
    ["Transfer learning","Reusing knowledge learned on one task to help solve another. An image encoder trained on many objects can supply features for a small new dataset."],
    ["Frozen layer","A layer whose weights stay fixed while other parts of the network learn. It still computes outputs."]
  ],
  "lesson/6/4": [
    ["Object detection","Finding individual objects and predicting their classes and locations, typically with rectangles called bounding boxes."],
    ["Segmentation","Assigning categories or object identities to individual pixels. It can trace the shape of a bicycle inside its box."]
  ],
  "lesson/6/5": [
    ["Patch embedding","A vector computed from one small tile of an image. A vision transformer treats these vectors as a sequence of inputs."],
    ["Positional encoding","Information supplied to a model about where an input occurs. It helps distinguish identical tiles in different parts of an image."]
  ],
  "lesson/6/6": [
    ["Contrastive learning","Training representations to score matching pairs above mismatched ones, such as a photograph and its correct caption."],
    ["Shared embedding space","A coordinate system where vectors from different kinds of inputs can be compared directly, such as text and images."]
  ],
  "lab/6": [
    ["Filter","A small grid of weights. Neighboring pixels with opposite weights can reveal a sharp brightness change."],
    ["Padding","Values added around an image so the filter can operate near its edges. Zero padding can introduce a visible border response."]
  ],
  "lesson/7/1": [
    ["Tokenizer","The procedure that splits text into units and assigns their integer IDs before a model processes them."],
    ["Subword vocabulary","A set of reusable text fragments. A rare word can be represented by several familiar pieces."]
  ],
  "lesson/7/2": [
    ["Embedding","A vector representing an item. When trained for semantic search, related meanings can appear near one another."],
    ["Semantic similarity","An estimate of how closely meanings match. “Restart the service” and “reboot the server” can be close even with little word overlap."]
  ],
  "lesson/7/3": [
    ["Recurrent network","A model that applies the same update at each sequence position using both the new input and information from earlier positions."],
    ["Hidden state","The vector passed from one step to the next. It summarizes information the network has retained so far."]
  ],
  "lesson/7/4": [
    ["Attention","A weighted lookup. A query scores available keys and the resulting weights determine how much of each corresponding value to combine."],
    ["Query, key and value","The query describes what a position seeks, the key describes what another position can match, and the value carries the information it can contribute."]
  ],
  "lesson/7/5": [
    ["Transformer block","A repeated network unit that exchanges information across positions through attention and transforms features at each position through a small network."],
    ["Residual connection","A shortcut that adds a block’s input to its computed update. A zero update preserves the original input."]
  ],
  "lesson/7/6": [
    ["Pretraining","Learning broad patterns from a large collection of examples before specializing a model for a particular task."],
    ["Next-token prediction","Estimating which token follows a prefix. The next token in the original text supplies the training label."]
  ],
  "lab/7": [
    ["Attention head","One set of learned query, key and value transformations with its own pattern of attention across positions."],
    ["Causal mask","A rule that prevents each position from attending to later tokens. It stops the model from reading the answer during training."]
  ],
  "lesson/8/1": [
    ["Autoregressive generation","Producing one token, adding it to the sequence and using the enlarged sequence to predict the next token."],
    ["Sampling","Drawing a token according to a probability distribution. Less likely choices can sometimes be selected."]
  ],
  "lesson/8/2": [
    ["Latent variable","An unobserved quantity the model uses to explain variation in data. It could encode aspects of a handwritten digit’s shape."],
    ["Variational autoencoder (VAE)","A model that encodes an input as a distribution over latent variables, samples a point and decodes it to reconstruct the input."]
  ],
  "lesson/8/3": [
    ["Generator","The network in a generative adversarial network (GAN) that transforms random input into synthetic examples."],
    ["Discriminator","The network trained to distinguish generated examples from real training examples. Its feedback gives the generator a learning signal."]
  ],
  "lesson/8/4": [
    ["Diffusion model","A generative model that learns to reverse a gradual corruption process. Generation can begin with random noise."],
    ["Denoising step","One update that estimates a cleaner sample from a noisy one using the model and the current noise level."]
  ],
  "lesson/8/5": [
    ["Conditioning","Providing information that should influence what gets generated, such as a text description or class label."],
    ["Guidance scale","A multiplier controlling how strongly a sampler favors the requested condition. Very high values can reduce variety or introduce distortion."]
  ],
  "lesson/8/6": [
    ["Fidelity","How closely generated outputs resemble the desired data or satisfy the requested content. A realistic sample can still ignore part of a prompt."],
    ["Diversity","How much the generated examples vary across the desired possibilities. Repeating one convincing image gives very little diversity."]
  ],
  "lab/8": [
    ["Temperature","A positive number that divides token scores before probabilities are computed. Smaller values concentrate probability on high-scoring choices."],
    ["Top-p sampling","Sampling from the smallest high-probability group whose combined probability reaches a chosen threshold, then rescaling within that group."]
  ],
  "lesson/9/1": [
    ["Prompt","The instructions, context and examples provided to a model for the current task."],
    ["Context window","The number of tokens a model can work with in one request. A long document can crowd out other evidence or the space for a reply."]
  ],
  "lesson/9/2": [
    ["Supervised fine-tuning","Updating a pretrained model using examples of inputs paired with desired responses."],
    ["Low-rank adaptation (LoRA)","Learning a weight update as the product of two smaller matrices while keeping the original weights fixed."]
  ],
  "lesson/9/3": [
    ["Reinforcement learning from human feedback (RLHF)","A process that uses human judgments to train a reward signal and then improves a model against that signal."],
    ["Direct preference optimization (DPO)","Training directly on preferred and rejected answers by adjusting their relative likelihoods against a reference model."]
  ],
  "lesson/9/4": [
    ["Retrieval-augmented generation (RAG)","Searching a collection for relevant evidence and giving the selected passages to a language model to help it answer."],
    ["Grounding","Tying each factual statement to evidence that supports it. A reference to a manual should point to a passage that actually answers the question."]
  ],
  "lesson/9/5": [
    ["Tool call","A structured request for an application to run an operation with specified arguments. The application decides whether to execute it."],
    ["Agent loop","A cycle of selecting an action, observing the result and choosing the next step until a goal or stopping condition is reached."]
  ],
  "lesson/9/6": [
    ["Evaluation set","A collection of representative tasks with expected results or scoring rules used to compare versions of a system."],
    ["Abstention","Declining to answer a question when the evidence is insufficient. Measure unnecessary abstentions alongside unsupported answers."]
  ],
  "lesson/9/7": [
    ["Hallucination","A plausible-sounding claim generated by a model that is false or unsupported by the evidence the task requires. An invented API method is one example."],
    ["Faithfulness","How well a response follows the provided material. A faithful summary of an obsolete manual can still be wrong for the current release."]
  ],
  "lab/9": [
    ["Retriever","The component that ranks and selects evidence for a question. It can miss the relevant passage even when it exists."],
    ["Top k","The first k results in a ranking. Raising k can supply missing evidence but can also add distractions."]
  ],
  "lesson/10/1": [
    ["Multi-armed bandit","A repeated choice among actions with uncertain rewards. Each round reveals only the reward for the action taken."],
    ["Regret","The gap in expected cumulative reward between a reference strategy and the choices actually made. It measures the cost of learning or choosing poorly."]
  ],
  "lesson/10/2": [
    ["Markov decision process (MDP)","A model of sequential choices in which the current state and action determine the distribution of the next state and reward."],
    ["Return","The total future reward from a point in time, often with later rewards discounted. A reward of 10 one step later contributes 9 at discount 0.9."]
  ],
  "lesson/10/3": [
    ["Value function","The expected return from a state under a particular strategy. It summarizes what future choices are worth."],
    ["Bellman update","Recomputing a value from the immediate reward and the discounted values of possible next states, weighted by their probabilities."]
  ],
  "lesson/10/4": [
    ["Q-value","The expected return from taking one particular action in a state and following a specified strategy afterward."],
    ["Temporal difference error","The gap between a new reward-plus-future estimate and the current prediction. Q-learning uses this gap to adjust the chosen action’s value."]
  ],
  "lesson/10/5": [
    ["Policy gradient","An estimate of how changing a decision rule’s parameters would change expected reward. It can increase the probability of actions that did better than expected."],
    ["Actor–critic","An approach where an actor selects actions and a critic estimates how valuable states or actions are to guide those updates."]
  ],
  "lesson/10/6": [
    ["Offline reinforcement learning","Learning a policy from previously recorded interactions without collecting new outcomes while training."],
    ["Off-policy evaluation","Estimating how a proposed strategy would perform using data collected under another strategy. Actions never tried are especially hard to evaluate."]
  ],
  "lab/10": [
    ["Exploration","Trying an uncertain action to learn about its payoff. It can cost reward now and improve later choices."],
    ["Exploitation","Choosing the action currently estimated to work best. A lucky early observation can cause repeated poor choices."]
  ],
  "lesson/11/1": [
    ["Training pipeline","A repeatable sequence that prepares data, fits a model, evaluates it and stores the outputs."],
    ["Data lineage","The record of which inputs, transformations and versions produced an artifact. It lets you trace a surprising model back to its training data."]
  ],
  "lesson/11/2": [
    ["Data parallelism","Running copies of a model on different batches and coordinating their gradient updates."],
    ["Sharding","Splitting data or model state across devices so each holds only a portion. This can reduce memory per device while adding communication."]
  ],
  "lesson/11/3": [
    ["Quantization","Representing model values using a smaller set of numerical levels. Fewer bits can save memory while introducing rounding error."],
    ["Scale factor","A conversion between stored numbers and approximate real values. At scale 0.1 and zero offset, stored 7 represents 0.7."]
  ],
  "lesson/11/4": [
    ["Dynamic batching","Combining incoming requests for one computation, often after a short wait. Measure the delay as well as the extra throughput."],
    ["Canary rollout","Sending a small share of traffic to a new version and monitoring it before expanding deployment."]
  ],
  "lesson/11/5": [
    ["Data drift","A change in the distribution of incoming examples, such as a new mix of languages or devices."],
    ["Feedback loop","A cycle in which model decisions affect the data used for future training. Recommended items get more chances to collect clicks."]
  ],
  "lesson/11/6": [
    ["Model governance","The responsibilities, review procedures and records that determine when a model can be used, changed or retired."],
    ["Model card","A short report describing a model’s intended uses, evaluation results, limitations and conditions where it needs extra scrutiny."]
  ],
  "lab/11": [
    ["Weight memory","Storage needed for a model’s parameters. One billion parameters at two bytes each take roughly two decimal gigabytes before overhead."],
    ["KV cache","The attention keys and values saved for earlier tokens during generation. Longer conversations and more simultaneous requests increase its size."]
  ],
  "lesson/12/1": [
    ["Research claim","A specific result asserted by a paper, with a dataset, comparison, metric and conditions that make it testable."],
    ["Ablation","An experiment that removes or changes one component while holding other conditions as steady as possible to measure its contribution."]
  ],
  "lesson/12/2": [
    ["Scaling law","An empirical relationship between performance and resources such as data, model size or computation. Extrapolation far beyond the measured range is uncertain."],
    ["Compute budget","The amount of computation available to an experiment. Increasing model size can leave fewer resources for training examples."]
  ],
  "lesson/12/3": [
    ["Causal effect","The difference an intervention makes compared with what would otherwise have happened to the same population."],
    ["Random assignment","Using chance to allocate treatment, so the groups are comparable in expectation before the intervention."]
  ],
  "lesson/12/4": [
    ["Graph","A set of nodes connected by edges. In a recommender, users and products can be nodes and purchases can be edges."],
    ["Message passing","Updating each node’s representation with information gathered from its neighbors. Multiple rounds can bring in more distant information."]
  ],
  "lesson/12/5": [
    ["Forecast horizon","How far ahead the prediction reaches. Predicting demand for tomorrow uses a different horizon from predicting the next seven days."],
    ["Seasonal baseline","A forecast that repeats an observation from the same point in a previous cycle, such as the same weekday last week."]
  ],
  "lesson/12/6": [
    ["Evidence passage","A specific excerpt that can justify a claim. Keep its document ID and version so another person can check it."],
    ["Answerability","Whether the permitted material contains enough evidence to answer the question. A related passage can still leave the requested detail unknown."]
  ],
  "lab/12": [
    ["Paired comparison","Evaluating two systems on the same cases so every difference reflects performance on a shared example."],
    ["Bootstrap resampling","Drawing cases with replacement to create many simulated datasets. In a paired comparison, keep both systems’ results together for every draw."]
  ],
  "guide/cursor": [
    ["AI code editor","An editor such as Cursor that uses a model and selected project context to suggest or apply changes to code."],
    ["Codebase indexing","Preparing repository content for search so an assistant can find relevant files. A newly edited or excluded file may be missing from the index."]
  ],
  "guide/claude-code": [
    ["Coding agent","A program such as Claude Code that can inspect files, propose changes and run permitted commands in a development environment."],
    ["Regression test","A test that captures previously broken behavior. It should fail on the original bug and pass after the repair."]
  ],
  "guide/codex": [
    ["Delegated coding task","A bounded request to a coding agent such as Codex with a goal, allowed changes and a way to check the result."],
    ["Acceptance criteria","Observable conditions that count as success. A fix might need to pass existing tests and handle one new edge case."]
  ],
  "guide/copilot": [
    ["Inline completion","A suggested continuation of code at the cursor. The editor inserts it when accepted, so review the proposed behavior first."],
    ["Unit test","A check of one small behavior in isolation, such as how a parser responds to an empty string."]
  ],
  "guide/windsurf": [
    ["Multi-file edit","A coordinated change across related files, such as a renamed function, its callers and its tests."],
    ["Diff","A comparison that identifies added and removed lines. Review the diff to find changes outside the requested scope."]
  ],
  "project/review": [
    ["Pull request","A proposed set of changes to a shared repository presented for review before merging."],
    ["Review finding","A specific problem tied to changed code, with a location, a triggering input and a consequence someone can reproduce."]
  ],
  "guide/mcp": [
    ["Model Context Protocol (MCP)","A common protocol that lets an AI application discover and use tools, data and reusable prompts exposed by servers."],
    ["MCP host","The application the user interacts with. It manages connections, decides what the model can see and enforces user permissions."]
  ],
  "guide/mcp-clients": [
    ["MCP client","The part of a host that communicates with one MCP server, sends requests and handles its responses."],
    ["Transport","How messages travel between programs. A local process can use standard input and output, while a remote service can communicate over HTTP."]
  ],
  "guide/mcp-tools": [
    ["Tool","A named operation a server offers, such as looking up the status of a build by number."],
    ["Input schema","A machine-readable description of accepted arguments. A build lookup might require an integer ID and reject a missing value."]
  ],
  "guide/mcp-resources": [
    ["Resource","A piece of content identified by an address that an MCP client can read, such as a particular build log."],
    ["Prompt template","A reusable message pattern that can accept arguments, such as a request to summarize a selected log."]
  ],
  "guide/mcp-auth": [
    ["Authorization","Deciding whether a particular identity is allowed to perform an operation on a particular resource."],
    ["Scope","A named permission describing a limited area of access. Reading builds and restarting them can require different permissions."]
  ],
  "guide/mcp-server": [
    ["MCP server","A program that exposes selected capabilities through MCP. A build server might translate one tool request into a read from a test database."],
    ["Handler","The function that validates a request, performs the permitted operation and converts the result into a response."]
  ],
  "project/mcp": [
    ["Tool discovery","Asking a server which operations it offers and what arguments each accepts before choosing a call."],
    ["Structured result","Named output fields that a client can check directly. A status and a build ID are easier to validate separately than in a paragraph."]
  ],
  "guide/webhooks": [
    ["Webhook","An HTTP request one service sends another when an event occurs. A build finishing can trigger a request to a workflow."],
    ["Delivery ID","An identifier for a delivery. Check whether the sender reuses it on retries or provides a separate stable event ID for detecting duplicates."]
  ],
  "guide/n8n": [
    ["n8n workflow","A connected series of steps that starts with a trigger and passes data between nodes. A test run can trigger a failure report."],
    ["Item","One record passed through an n8n workflow. Its json field holds values such as a test name and a pass or fail status."]
  ],
  "guide/make": [
    ["Scenario","Make’s term for a workflow of connected modules that receive, transform and deliver data."],
    ["Bundle","One collection of fields passed between Make modules. An iterator can turn an array into several bundles for separate processing."]
  ],
  "guide/zapier": [
    ["Zap","An automation that starts with a trigger and performs one or more actions, such as preparing a ticket when a form arrives."],
    ["Filter","A condition that lets only matching records continue. A billing path might require the normalized category to equal “billing”."]
  ],
  "project/testing": [
    ["Test fixture","A small repeatable input with known outcomes. It lets you inspect a workflow without connecting a live test system."],
    ["Deduplication","Recognizing repeated reports of the same event so they produce one intended action. Combine run and test identifiers to separate different failures."]
  ],
  "guide/ollama": [
    ["Local model runtime","Software such as Ollama that loads a model on a machine and serves generation requests from applications."],
    ["Streaming response","Output delivered in parts as it is generated. Collect the parts and check for completion before treating the answer as final."]
  ],
  "guide/lm-studio": [
    ["Model server","A running process that accepts requests for a loaded model. LM Studio can provide a local endpoint for a client application."],
    ["Model identifier","The name a request uses to select a model. It must match a model the server actually exposes."]
  ],
  "guide/llama-cpp": [
    ["llama.cpp","A C and C++ inference engine that can run language models on local hardware with several numerical formats."],
    ["GGUF","A file format for model tensors and metadata. Check the model architecture, numerical precision and runtime support before loading it."]
  ],
  "guide/vllm": [
    ["Continuous batching","A serving technique that allows new requests to join while earlier requests are still generating tokens."],
    ["Paged attention","Managing the stored attention keys and values in blocks that can be allocated as sequences grow. This helps vLLM share memory across requests."]
  ],
  "project/local": [
    ["Local inference","Running a trained model on hardware you control. Check where the client sends requests and what it records in logs."],
    ["Health check","A small probe of whether a service can respond. A successful probe alone says little about the quality of its answers."]
  ],
  "guide/prompt-injection": [
    ["Prompt injection","An attempt to make a model follow instructions embedded in untrusted input, such as a retrieved document."],
    ["Trust boundary","The point where information crosses between components with different permissions. Verify proposed actions at the boundary."]
  ],
  "guide/access-control": [
    ["Access control","Rules and checks that restrict which records or actions a user or service can reach."],
    ["Least privilege","Giving a component only the permissions it needs. A search assistant can often use read-only access to a limited collection."]
  ],
  "guide/guardrails": [
    ["Guardrail","A check or constraint around an AI system that limits what it can accept, produce or do."],
    ["Output validation","Testing a response against requirements before using it. A value can have the right type while still being outside an allowed range."]
  ],
  "guide/sandboxing": [
    ["Sandbox","An isolated environment with explicit limits on files, network access and resources available to a program."],
    ["Resource limit","A ceiling on work such as CPU time or memory use. A time limit lets the runner stop a loop that never ends."]
  ],
  "guide/openai": [
    ["Responses API","An interface for sending input to an OpenAI model and receiving typed output items such as messages and tool requests."],
    ["Output item","One part of a response with its own type and contents. Check the type before reading text or handling a proposed call."]
  ],
  "guide/anthropic": [
    ["Messages API","An interface that accepts conversation turns and returns a response containing content blocks."],
    ["Content block","One typed part of a message. Text, a tool request and a tool result carry different information and need different handling."]
  ],
  "guide/gemini": [
    ["Multimodal request","A request that combines input types, such as an image and a text question about it, for a model that supports both."],
    ["Candidate","One possible generated answer. Check the completion status and available parts before using its text."]
  ],
  "guide/openrouter": [
    ["Model router","A service that directs requests to model providers through a shared interface using available capabilities and routing rules."],
    ["Fallback","An alternative route used when the preferred route fails. It should still meet the task’s privacy, capability and cost requirements."]
  ],
  "guide/vercel-ai": [
    ["AI SDK","A collection of application helpers for model calls, structured responses and streaming. The Vercel AI SDK can connect several providers through a common interface."],
    ["Stream event","A typed update sent during a response. A text fragment, a completion signal and an error require different client behavior."]
  ],
  "guide/streamlit": [
    ["Script rerun","Streamlit’s re-execution of application code after an interaction. An unguarded model call may run again when a widget changes."],
    ["Session state","Values kept across reruns for one user session, such as a conversation or the last accepted result."]
  ],
  "guide/gradio": [
    ["Component","A Gradio input or output control, such as a text box or image display, that exchanges data with a Python function."],
    ["Event handler","A function registered to run when an interaction occurs. A submit click can pass text to a predictor and return its result."]
  ],
  "guide/langchain": [
    ["Chain","A sequence of connected operations, such as formatting a prompt, calling a model and parsing the result."],
    ["Runnable","A component with a standard execution interface that can be called on its own or composed with other steps."]
  ],
  "guide/langgraph": [
    ["State graph","A workflow whose nodes read and update shared state, with edges determining which node runs next."],
    ["Conditional edge","A transition chosen from the current state. A missing source could route the workflow back to retrieval."]
  ],
  "guide/crewai": [
    ["Crew","A group of agents assigned roles and tasks for a shared goal. Their responsibilities should have explicit boundaries."],
    ["Task output","The result one agent must provide before another step can use it, such as a list of findings with file references."]
  ],
  "guide/autogen": [
    ["Conversational agent","A component that receives messages and responds according to its role, available tools and instructions."],
    ["Termination condition","A rule that stops the exchange, such as an accepted result or a maximum number of messages."]
  ],
  "guide/openai-agents": [
    ["Runner","The component that coordinates model requests, tool results and transfers between agents during a task."],
    ["Handoff","A transfer of responsibility to another agent, such as a specialist reviewer. Specify which context and permissions accompany it."]
  ],
  "guide/a2a": [
    ["Agent2Agent (A2A)","A protocol that lets independent agent services describe their capabilities and exchange work and results."],
    ["Agent card","A machine-readable description of an agent’s endpoint, supported skills and interaction requirements."]
  ],
  "guide/orchestration": [
    ["Orchestration","Coordinating which agent works next, what information it receives and how its output is checked."],
    ["Dependency","A result that must exist before a later task can proceed. A reviewer needs a proposed change before reviewing it."]
  ],
  "guide/agent-memory": [
    ["Working memory","Information available for the current task, such as recent messages, retrieved facts and intermediate results."],
    ["Persistent memory","Selected information saved across tasks. Store its source, owner and expiry so it can be corrected or removed."]
  ],
  "guide/approvals": [
    ["Human-in-the-loop approval","A pause that requires an authorized person to review and accept a proposed action before execution."],
    ["Approval scope","The exact operation, target and arguments covered by a decision. A changed destination may need a new review."]
  ],
  "project/agents": [
    ["Pipeline stage","A bounded part of a workflow with defined inputs and outputs. A planning stage can produce tasks for an implementation stage."],
    ["Review gate","A condition that must pass before work proceeds. Failed tests or unresolved findings can block a proposed release."]
  ],
  "guide/faiss": [
    ["FAISS index","A data structure for searching a collection of vectors by distance or similarity. An exact flat index compares the query with every stored vector."],
    ["Nearest neighbor","The stored vector closest to a query under the chosen metric. Its position identifies the matching source item."]
  ],
  "guide/chroma": [
    ["Collection","A named group of documents, IDs, embeddings and metadata in Chroma that can be queried together."],
    ["Metadata filter","A restriction on record attributes, such as a document version, that limits the candidates considered for retrieval."]
  ],
  "guide/pgvector": [
    ["pgvector","A PostgreSQL extension that stores vectors and provides operations and indexes for similarity search alongside ordinary table columns."],
    ["Distance operator","An expression comparing two vectors. With cosine distance, lower values indicate closer directions."]
  ],
  "guide/qdrant": [
    ["Point","A record in Qdrant that combines an ID with vector data and optional descriptive fields."],
    ["Payload","The extra fields attached to a point. A language or version field can restrict which points qualify for a query."]
  ],
  "guide/weaviate": [
    ["Object","A Weaviate record with an identifier and named properties, often accompanied by vectors for similarity search."],
    ["Hybrid search","Combining a keyword search with a vector search so exact identifiers and similar meanings can both affect ranking."]
  ],
  "guide/pinecone": [
    ["Vector index","A searchable structure holding vector records. Its dimension and comparison rule must fit the embeddings being stored."],
    ["Namespace","A named partition within a Pinecone index. Requests specify which partition to read or update."]
  ],
  "guide/embeddings": [
    ["Embedding model","A function that turns an input into a vector for tasks such as semantic retrieval. Queries and documents need compatible representations."],
    ["Vector dimension","The number of coordinates in an embedding. Two models with equal dimensions can still use incompatible coordinate systems."]
  ],
  "guide/chunking": [
    ["Chunk","A passage stored and retrieved as one unit. Its boundaries determine whether a rule and its exception travel together."],
    ["Overlap","Content repeated across adjacent chunks to preserve context near the boundary. It also increases storage and duplicate matches."]
  ],
  "guide/llamaindex": [
    ["Node","A unit of indexed content in LlamaIndex, often a passage carrying metadata and a link to its original document."],
    ["Provenance","The origin and history of a piece of evidence. Document ID, revision and location let a reader verify an answer."]
  ],
  "guide/reranking": [
    ["Candidate set","The initial group of results selected by a fast search. A relevant document left out here cannot be promoted later."],
    ["Reranker","A second scoring stage that compares the question and each candidate more closely to reorder the results."]
  ],
  "guide/graphrag": [
    ["Knowledge graph","A representation of entities and the relationships between them, such as services connected by dependencies."],
    ["Community summary","A condensed description of a connected group of entities. It can help answer broad questions but can omit details needed for a specific claim."]
  ],
  "project/rag": [
    ["Code retrieval","Finding source fragments relevant to a question, such as the line that sets a retry limit."],
    ["Citation","An exact reference to the evidence for a claim. A file, line range and revision make a code answer checkable."]
  ],
  "guide/ragas": [
    ["Faithfulness","The degree to which claims in an answer follow from the retrieved material. Check each distinct claim separately."],
    ["Context precision","A measure of how well useful passages appear near the top of the retrieved results. Irrelevant early results can lower it."]
  ],
  "guide/deepeval": [
    ["Evaluation case","A single input paired with the actual response and any reference answer or context needed for scoring."],
    ["Metric threshold","The minimum acceptable score for a check. Choose it using reviewed cases where you understand the consequences of passing or failing."]
  ],
  "guide/promptfoo": [
    ["Prompt comparison","Running different prompts or models on the same fixtures so the effects of a change can be inspected side by side."],
    ["Assertion","A check with an expected result, such as requiring valid JSON or an exact citation ID."]
  ],
  "guide/langsmith": [
    ["Trace","The recorded sequence of operations for a request. It can show the query, retrieved context, model call and final response."],
    ["Run","One recorded operation within a trace. Comparing its inputs and outputs helps locate where the answer went wrong."]
  ],
  "guide/langfuse": [
    ["Observation","A recorded operation in a trace, such as a retrieval or generation step with timing information."],
    ["Score","A measurement or judgment attached to an interaction, such as a reviewer’s assessment of factual support."]
  ],
  "guide/phoenix": [
    ["Span","A timed record of one operation, often linked to a parent operation. A retrieval span can explain a slow request."],
    ["Annotation","A judgment attached to a recorded operation. A reviewer can mark a retrieved passage as irrelevant or flag an unsupported answer."]
  ],
  "guide/mlflow": [
    ["Experiment","A named group of related training or evaluation runs that you want to compare."],
    ["Artifact","A saved file from a run, such as a model, a chart or a table of predictions. It preserves more detail than a single metric."]
  ],
  "guide/wandb": [
    ["Run configuration","The settings that define an experiment, such as learning rate, model version and seed."],
    ["Sweep","A coordinated set of runs that varies selected settings to explore their effect on a measured result."]
  ],
  "guide/hugging-face": [
    ["Model repository","A versioned collection of weights, configuration, tokenizer files and documentation that can be loaded together."],
    ["Revision","The exact version of a repository used for an experiment. Pinning a commit helps others reproduce the same model."]
  ],
  "guide/pytorch": [
    ["Tensor","A numerical array with a shape, data type and device. PyTorch can also record operations on it for differentiation."],
    ["Backward pass","The computation that propagates derivatives from a loss to the parameters. The optimizer uses the resulting gradients to update weights."]
  ],
  "guide/tensorflow": [
    ["Keras model","A collection of connected layers with a common interface for training, evaluation and prediction."],
    ["Training epoch","One pass through the designated training examples, usually in smaller batches. Check validation behavior after each pass."]
  ],
  "guide/unsloth": [
    ["Adapter","A small set of learned parameters added to a base model for a particular task. The adapter depends on a compatible base version."],
    ["QLoRA","A fine-tuning method that trains low-rank adapters while keeping the underlying model frozen in a quantized representation."]
  ],
  "guide/gpu": [
    ["Graphics processing unit (GPU)","A processor that performs many similar operations in parallel, useful for multiplying the large matrices in neural networks."],
    ["Device memory","Storage available directly to the accelerator for weights, activations and working buffers. Running out can stop a computation."]
  ],
  "guide/cuda": [
    ["CUDA kernel","A function executed in parallel by many threads on a compatible GPU. Each thread can handle a different element of an array."],
    ["Thread block","A group of GPU threads that can coordinate and share a small area of fast memory while processing part of a problem."]
  ],
  "guide/inference": [
    ["Prefill","The phase where a language model processes the prompt and prepares the state used to generate its response."],
    ["Decoding","The phase where the model repeatedly selects a next token and updates its state until it reaches a stopping condition."]
  ],
  "guide/cost": [
    ["Token usage","The counted input and generated units for a request. These can carry different prices and include repeated context."],
    ["Cost per successful task","Total spending, including retries and failures, divided by the number of tasks that meet the acceptance criteria."]
  ],
  "guide/fastapi": [
    ["Route","An HTTP method and path connected to a handler. A POST request to a prediction route might supply the model’s input."],
    ["Request model","A typed description of the input fields and constraints that FastAPI can check before invoking the handler."]
  ],
  "guide/docker": [
    ["Image","A packaged filesystem and configuration used to start a program with its dependencies."],
    ["Container","A running or stopped instance created from an image. Multiple containers can share one image while keeping separate runtime state."]
  ],
  "guide/bentoml": [
    ["Inference service","An application that exposes a trained model through an interface and handles incoming requests."],
    ["Bento","A packaged BentoML service containing code, configuration and the information needed to obtain its model and dependencies."]
  ],
  "guide/kubernetes": [
    ["Pod","The smallest deployable unit in Kubernetes. Its containers share a network identity and can share storage."],
    ["Readiness probe","A check that tells Kubernetes whether a pod is ready to receive service traffic, for example after model loading finishes."]
  ],
  "project/deploy": [
    ["Service-level objective","A measurable reliability target for a period, such as completing 99% of requests within a second."],
    ["Rollback","Returning to a previously working release when a deployment violates a reliability or quality requirement."]
  ],
  "guide/forecast": [
    ["Time series","Observations indexed by time, such as hourly requests. Their order carries information about trends and repeating cycles."],
    ["Lag feature","A previous observation used as an input. Yesterday’s demand is a one-day lag for today’s forecast."]
  ],
  "guide/anomaly": [
    ["Anomaly score","A number measuring how unusual an observation looks relative to a reference pattern. A high score alone does not explain the cause."],
    ["Contamination","The proportion of unusual examples in a dataset. Some detectors use an assumed fraction to choose an alert threshold."]
  ],
  "guide/calibration": [
    ["Calibration","Agreement between predicted probabilities and observed frequencies. Among comparable predictions of 80%, roughly eight in ten should occur."],
    ["Conformal prediction","A method that uses errors on held-out examples to build prediction sets or intervals with a target coverage under assumptions such as exchangeability."]
  ],
  "guide/interpretability": [
    ["Feature attribution","An estimate of how much an input feature contributes to a particular model prediction relative to a reference."],
    ["Group audit","Comparing measurements such as missed cases or false alarms across relevant groups while accounting for sample sizes and uncertainty."]
  ],
  "project/forecast-audit": [
    ["Backtest","Simulating earlier predictions using only the data available at each historical decision time and comparing with what happened later."],
    ["Rolling origin","A series of cutoffs that move forward through time. At each cutoff, fit on the past and score a future window."]
  ],
  "guide/moe": [
    ["Mixture of experts (MoE)","A network that directs each input to a selected subset of specialized subnetworks called experts."],
    ["Router","The learned component that scores experts for an input and decides which ones receive it. An uneven routing pattern can overload one expert."]
  ],
  "guide/distillation": [
    ["Knowledge distillation","Training a student model to reproduce useful behavior of a teacher model, often to reduce serving cost."],
    ["Soft target","A distribution of teacher probabilities over possible answers. It preserves information about alternatives that a single winning label discards."]
  ],
  "guide/multimodal": [
    ["Modality","A type of signal such as audio, text or images. A multimodal system works across more than one kind of signal."],
    ["Word error rate","The number of word substitutions, deletions and insertions needed to match a reference transcript, divided by its word count."]
  ],
  "guide/reasoning": [
    ["Test-time compute","Processing spent on a particular problem after training, such as generating several solutions and checking them."],
    ["Verifier","A rule or model that evaluates a proposed answer. A test suite can verify some behaviors of generated code while missing untested cases."]
  ],
  "lab/30": [
    ["Expert capacity","The maximum number of token assignments an expert can handle in a batch under the chosen limit."],
    ["Load imbalance","Uneven use of experts. One expert can reach capacity while others still have room for more work."]
  ],
  "guide/notebooks": [
    ["Notebook kernel","The running process that executes notebook cells and remembers variables. Running cells out of order can hide a missing dependency."],
    ["Virtual environment","An isolated set of Python packages for a project. A tool such as uv can create it and install the required versions."]
  ],
  "guide/numpy": [
    ["Vectorization","Expressing operations over whole arrays so optimized routines can process many values without a Python loop per element."],
    ["Broadcasting","NumPy’s rules for combining compatible array shapes. Adding one three-value row to a table with three columns applies it to every row."]
  ],
  "guide/pandas": [
    ["DataFrame","A labeled table in pandas with rows and named columns. Different columns can store different kinds of values."],
    ["Join key","The field or combination of fields used to match records between tables. Duplicate keys can multiply rows unexpectedly."]
  ],
  "guide/sklearn": [
    ["Estimator","An object that learns from data when its fit method runs. It can be a transformer or a predictive model."],
    ["Pipeline","An ordered sequence of transforms and a final estimator. Fitting it inside each training split keeps validation rows out of learned preprocessing."]
  ],
  "project/data-audit": [
    ["Data audit","A repeatable set of checks for missing values, duplicates, inconsistent labels and inputs that could leak the answer."],
    ["Group split","Assigning related rows to the same partition so a customer, device or other shared entity cannot appear in both training and evaluation."]
  ],
  "guide/context": [
    ["Context engineering","Selecting, organizing and maintaining what a model sees for a task. This includes instructions, evidence and tool results."],
    ["Token budget","The available space for those inputs after reserving capacity for a response and any required overhead."]
  ],
  "guide/skills": [
    ["Agent skill","A reusable procedure an assistant can load for a particular task, often with instructions, examples or supporting scripts."],
    ["AGENTS.md","A repository instruction file for compatible coding agents. It can describe how to run tests, which conventions to follow and where changes belong."]
  ],
  "guide/gemini-cli": [
    ["Command-line assistant","A program such as Gemini CLI that accepts a task through a terminal and can use selected project context and tools."],
    ["Working directory","The folder from which a command runs. It affects relative paths and which files a project operation may touch."]
  ],
  "guide/playwright": [
    ["Locator","A Playwright description of an element to find when an action runs, such as a button identified by its accessible name."],
    ["Web assertion","A check of a visible outcome that can retry until it succeeds or times out. For example, check that a saved item appears after submitting."]
  ],
  "guide/presidio": [
    ["Personally identifiable information (PII)","Data that can identify a person by itself or in combination with other information, such as an email address."],
    ["Recognizer","A detector for a particular kind of sensitive information. It can use patterns or models and can miss examples or flag harmless text."]
  ],
  "lab/32": [
    ["Output reserve","Space held back for the generated answer. A larger reserve leaves fewer tokens for supporting evidence."],
    ["Packing order","The sequence in which candidate records are considered for a limited context window. Early large records may crowd out more useful ones."]
  ],
  "guide/function-calling": [
    ["Structured output","A model response constrained to a specified format, such as an object with required fields and allowed values."],
    ["Function calling","A model proposing a named operation and its arguments. The application must validate and authorize the proposal before executing it."]
  ],
  "guide/hybrid": [
    ["BM25","A keyword ranking method that rewards matching terms, gives more weight to rare terms and adjusts for document length."],
    ["Reciprocal rank fusion","A method of combining ranked lists by adding scores based on each item’s position in each list. It needs no common raw score scale."]
  ],
  "guide/litellm": [
    ["Model gateway","An intermediary such as a LiteLLM proxy that routes requests to model deployments while applying shared controls."],
    ["Retry budget","The allowed number or duration of additional attempts after failure. It limits extra cost and delay during service problems."]
  ],
  "guide/bedrock": [
    ["Managed model service","A hosted service such as Amazon Bedrock that provides access to models while the provider runs the underlying serving infrastructure."],
    ["Inference request","A call specifying a model or deployment, its input and generation settings. The service verifies access before returning a result."]
  ],
  "lab/33": [
    ["Rank","An item’s position in an ordered result list. Rank one is the highest position even if two systems use different scoring scales."],
    ["Fusion constant","A positive offset added to each rank before taking its reciprocal. Larger offsets reduce the advantage of the very first results."]
  ],
  "guide/dvc": [
    ["Dataset version","A specific snapshot of the data used in an experiment. Tracking it with the code helps reproduce the same training run."],
    ["DVC metadata","Small files that describe tracked data and its content identifiers so Git can record the version while the large files live separately."]
  ],
  "guide/github-actions": [
    ["Workflow run","One execution of an automated GitHub Actions workflow, triggered by an event such as a pull request."],
    ["Release gate","A required check that decides whether a candidate can advance. A new critical error can block release even if average quality improves."]
  ],
  "guide/otel": [
    ["Distributed trace","A record that connects operations across services for one request. A shared trace ID links the steps."],
    ["Span attribute","A named value recorded on one timed operation. A model version helps debugging without recording the full user prompt."]
  ],
  "guide/onnx": [
    ["ONNX","An open representation of a model’s computation graph and parameters that compatible runtimes can execute."],
    ["Numerical parity","Agreement between the original and exported model outputs within a chosen tolerance. Compare decisions as well as raw scores."]
  ],
  "guide/temporal": [
    ["Durable workflow","A sequence of decisions whose recorded history lets the system resume after failures. Replaying the history reconstructs workflow state."],
    ["Activity","A unit of external work such as calling a model service. A retry may repeat it, so protect real-world effects from duplication."]
  ],
  "project/release-gate": [
    ["Release candidate","The exact combination of model, prompt, code and configuration proposed for deployment."],
    ["Regression budget","The maximum acceptable worsening against a baseline. A team might allow a small delay increase while allowing zero new critical failures."]
  ]
}
