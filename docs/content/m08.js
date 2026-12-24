window.course[8] = [
  {
    title: "Autoregressive generation and sampling",
    intro: "Two applications run the same pretrained model. One suggests consistent field names for a schema. The other proposes varied descriptions for a product. A change to the decoding algorithm can make their outputs very different without modifying a single learned weight.",
    sections: [
      ["Factor a sequence into decisions",
       "An **autoregressive model** assigns probability to a sequence by multiplying conditional probabilities, one token at a time. Given a prompt c and output tokens x₁ through xₙ, including a stopping token when appropriate, the chain rule gives",
       "=p(x₁…xₙ | c) = ∏ₜ p(xₜ | c, x₁…xₜ₋₁)",
       "To generate a continuation, compute logits for the next position, select a token, append it and repeat until a stopping condition. Greedy decoding selects the largest logit. Beam search keeps several promising prefixes, usually ranked using sums of log probabilities with a length policy. Both can miss higher-probability complete sequences."],
      ["Change the distribution deliberately",
       "Temperature T divides every logit z before normalization. For T > 0 the ranking stays fixed, but the gap between probabilities changes.",
       "=pᵢ(T) = exp(zᵢ / T) / Σⱼ exp(zⱼ / T)",
       "With T below one, larger logits gain probability. With T above one, the distribution flattens. A zero-temperature setting commonly means greedy selection. Never divide by zero in the formula."],
      ["Control the tail",
       "**Top-k sampling** keeps k highest-scoring tokens. **Nucleus sampling** keeps the smallest descending prefix whose probability reaches a chosen mass p. Renormalize over the survivors and draw one token. A nucleus can shrink to one item in a confident context and expand in an uncertain one. For strict output formats, constrain valid continuations and validate the final result. Sampling settings alone cannot guarantee valid syntax."]
    ],
    examples: [
      ["Watch greedy decoding miss a better pair", "First-token probabilities are A = 0.6 and B = 0.4. The best second token after A has probability 0.5, while the best after B has probability 0.95. A greedy two-token continuation scores 0.6 × 0.5 = 0.30. The best B continuation scores 0.4 × 0.95 = 0.38."],
      ["Find a nucleus", "For probabilities [0.55, 0.25, 0.15, 0.05] and p = 0.75, the first token alone falls short. The first two reach 0.8. Renormalization gives [0.6875, 0.3125]. In another context [0.9, 0.06, 0.03, 0.01], the same threshold keeps just one token."]
    ],
    code: `from math import exp
from random import Random

def nucleus(logits, temperature=1., p=.9):
    assert temperature > 0 and 0 < p <= 1
    peak = max(logits)
    w = [exp((z - peak)/temperature) for z in logits]
    total, kept, mass = sum(w), [], 0.
    for i in sorted(range(len(w)), key=w.__getitem__, reverse=True):
        kept.append(i)
        mass += w[i]
        if mass >= p * total:
            break
    return kept, [w[i]/mass for i in kept]

ids, weights = nucleus([2., 1., 0.], p=.8)
print(ids)  # [0, 1]
print(Random(42).choices(ids, weights, k=5))`,
    task: "Two candidate logits are ln(3) and 0. Find the first candidate’s probability at temperatures 1, 0.5 and 2.",
    solution: "The odds are 3 raised to the power 1/T. At T = 1 the probability is 3 / 4 = 0.75. At 0.5 it is 9 / 10 = 0.90. At 2 it becomes √3 / (1 + √3) ≈ 0.634. The first candidate stays ahead throughout.",
    quiz: ["Why might top-p return the same token on repeated draws despite a positive temperature?", ["The model must be retraining", "The leading token alone reaches the mass threshold", "A positive temperature always forces greedy decoding"], 1, "When the nucleus contains only one token, its renormalized probability is one. No random draw can select another."],
    refs: [["The Curious Case of Neural Text Degeneration", "https://arxiv.org/abs/1904.09751", "Holtzman et al. · 2019"], ["Hierarchical Neural Story Generation", "https://arxiv.org/abs/1805.04833", "Fan, Lewis & Dauphin · 2018"]]
  },
  {
    title: "Latent variables and variational autoencoders",
    intro: "A handwritten digit varies in slant, stroke weight and position. Can a network learn hidden coordinates that explain those variations and also let us sample a fresh example? A variational autoencoder supplies a probability model for both operations.",
    sections: [
      ["Specify a generative story",
       "Draw an unobserved **latent variable** z from a prior p(z), often a standard normal distribution. A decoder turns z into the parameters of an observation distribution pθ(x | z). This could be a Bernoulli probability for each binary pixel. To find the probability of a real observation x, average its conditional likelihood over all possible latent values.",
       "=pθ(x) = ∫ pθ(x | z) p(z) dz",
       "For a neural decoder the integral is often impractical. A second network, the encoder, instead predicts a distribution qφ(z | x) approximating the posterior over latent values for each observation."],
      ["Optimize a lower bound",
       "Insert q inside the integral by multiplying and dividing by it wherever the densities have support. Applying Jensen’s inequality to the logarithm gives the **evidence lower bound** (ELBO).",
       "=ln pθ(x) ≥ E_q[ln pθ(x | z)] − KL(qφ(z | x) ‖ p(z))",
       "The first term rewards explaining the observation. The Kullback–Leibler divergence penalizes a posterior that departs from the prior. The gap to the log likelihood equals KL from the approximate posterior to the true posterior. Training minimizes the negative bound."],
      ["Differentiate through a random draw",
       "For a diagonal Gaussian encoder, sample standard normal noise ε independently of the parameters, then set z = μ + σ ⊙ ε. This **reparameterization** leaves a differentiable path to the predicted mean and scale. At generation time draw from the prior and run the decoder. If the decoder learns to ignore z, the KL term can approach zero while useful information in the latent code disappears. Inspect reconstructions and samples alongside loss curves."]
    ],
    examples: [
      ["Compute the latent penalty", "For a one-dimensional Gaussian against a standard normal prior, KL = (μ² + σ² − 1 − ln σ²) / 2. With μ = 2 and σ = 1 the penalty is 2 nats. With μ = 0 and σ = 1 the two distributions agree, so KL is zero."],
      ["Compare reconstruction and compression", "Encoder A gives a reconstruction negative log likelihood of 5 and KL of 3. Encoder B gives 6 and 1. Their negative ELBOs are 8 and 7. B wins this objective despite a weaker reconstruction term. Compare these estimates over many observations and noise draws."]
    ],
    code: `from math import exp
from random import Random

def encode(mu, log_variance, rng):
    variance = exp(log_variance)
    z = mu + exp(.5 * log_variance) * rng.gauss(0, 1)
    kl = .5 * (mu**2 + variance - 1 - log_variance)
    return z, kl

sample, penalty = encode(2., 0., Random(7))
print(round(sample, 3), penalty)  # 1.744 2.0`,
    task: "A diagonal Gaussian encoder returns means [1, 0] and variances [1, 4]. Compute its KL divergence from a standard normal prior. Then add a reconstruction cost of 3 nats.",
    solution: "The first coordinate contributes 0.5. The second contributes (4 − 1 − ln 4) / 2 ≈ 0.807. Independence lets us sum them for KL ≈ 1.307. The negative ELBO is approximately 4.307 nats.",
    quiz: ["Why sample ε independently and transform it using μ and σ?", ["To eliminate the need for a decoder", "To ensure every observation uses the same latent value", "To let reconstruction gradients reach the encoder through the sampled latent value"], 2, "For fixed ε the transformation is differentiable. Gradients can flow through μ and σ while the sample still has the desired Gaussian distribution."],
    refs: [["Auto-Encoding Variational Bayes", "https://arxiv.org/abs/1312.6114", "Kingma & Welling · 2013"], ["Stochastic Backpropagation and Approximate Inference in Deep Generative Models", "https://arxiv.org/abs/1401.4082", "Rezende, Mohamed & Wierstra · 2014"]]
  },
  {
    title: "Adversarial training and GANs",
    intro: "Suppose a generator can produce a texture in one forward pass, but writing a useful formula for its probability density is difficult. A generative adversarial network learns a signal from the difference between real and generated textures.",
    sections: [
      ["Train two networks with competing objectives",
       "The **generator** G maps random noise z to synthetic examples. The **discriminator** D estimates the probability that an input came from the real dataset under an equal mixture of real and generated samples. The original minimax objective is",
       "=min_G max_D E_data[ln D(x)] + E_z[ln(1 − D(G(z)))]",
       "For a fixed generator and point x, maximize a ln D + b ln(1 − D) with a and b equal to the real and generated densities. Setting the derivative a/D − b/(1 − D) to zero gives D* = a/(a + b) wherever the sum is positive. If the distributions match, the optimal discriminator returns one half."],
      ["Trace each update",
       "On the discriminator step, label real samples one and generated samples zero. Detach the generated examples from G’s gradient graph. On the generator step, hold the discriminator’s weights fixed but differentiate through its computations back to G.",
       "When D confidently rejects a fake, minimizing ln(1 − D) gives a small gradient through the sigmoid. A common **non-saturating loss** minimizes −ln D(G(z)) instead. This changes the learning signal while retaining the incentive to produce convincing samples."],
      ["Check what the generator misses",
       "In **mode collapse**, many noise inputs produce similar outputs that fool the current discriminator. Track coverage of meaningful groups, inspect fixed noise seeds over time, and compare generated examples with nearest training neighbors. Wasserstein GANs replace the probabilistic discriminator with a constrained real-valued critic, changing the discrepancy being optimized and the training behavior."]
    ],
    examples: [
      ["Calculate the best discriminator", "In one category, real probability mass is 0.30 and generated mass is 0.10. The optimal score there is 0.30 / 0.40 = 0.75. In a category with masses 0.05 and 0.20 the score is 0.20. Lower scores indicate areas overrepresented by the generator."],
      ["Compare gradients", "Let D = sigmoid(s) = 0.01 for a fake. The derivative of ln(1 − D) with respect to logit s is −D = −0.01. The derivative of −ln D is D − 1 = −0.99. The latter delivers a much larger signal to the preceding computation."]
    ],
    code: `from math import exp, log

def sigmoid(s):
    return 1 / (1 + exp(-s))

def derivative(loss, s, h=1e-5):
    return (loss(s + h) - loss(s - h)) / (2*h)

s = log(.01 / .99)
print(round(derivative(lambda t: log(1-sigmoid(t)), s), 2))
print(round(derivative(lambda t: -log(sigmoid(t)), s), 2))
# -0.01 and -0.99`,
    task: "Real data is equally split across four categories. A generator draws only from the first two in equal proportions. Compute the optimal discriminator score for each category.",
    solution: "The first two each have a score of 0.25 / (0.25 + 0.5) = 1/3. The missing categories each score 0.25 / 0.25 = 1. A generator that only receives feedback at its sampled locations can struggle to discover the missing categories.",
    quiz: ["A discriminator outputs 0.5 on every input. What does this establish on its own?", ["It may be confused because distributions match or because it failed to learn", "It proves the generator covers every class", "It proves generated examples are all duplicates"], 0, "The equilibrium argument assumes an optimal discriminator. An undertrained or low-capacity model can also output a constant."],
    refs: [["Generative Adversarial Networks", "https://arxiv.org/abs/1406.2661", "Goodfellow et al. · 2014"], ["Improved Techniques for Training GANs", "https://arxiv.org/abs/1606.03498", "Salimans et al. · 2016"], ["Wasserstein GAN", "https://arxiv.org/abs/1701.07875", "Arjovsky, Chintala & Bottou · 2017"]]
  },
  {
    title: "Diffusion and iterative denoising",
    intro: "It is easy to corrupt a clean image by adding random noise. A diffusion model learns a family of denoising predictions at different noise levels. Starting from fresh noise, a sampler uses those predictions repeatedly to construct new data.",
    sections: [
      ["Define a forward process",
       "At each step t multiply the preceding state by √αₜ and add independent Gaussian noise with variance βₜ = 1 − αₜ per coordinate. Let āₜ be the product of α values from step 1 to t. The sum of the scaled Gaussian increments is Gaussian. This gives a shortcut from clean data x₀ to any chosen step.",
       "=xₜ = √āₜ x₀ + √(1 − āₜ) ε     ε ∼ N(0, I)",
       "If āₜ is close to zero by the final step, little signal remains and the distribution approaches standard normal noise. The schedule sets how rapidly different levels of detail disappear."],
      ["Turn corruption into a training target",
       "Draw a clean example, choose a random timestep and sample ε. Construct xₜ in one operation and ask a neural network εθ(xₜ, t) to predict the noise. A widely used simplified training objective is",
       "=L = E[‖ε − εθ(xₜ, t)‖²]",
       "Many clean examples could lead to the same noisy observation. Squared-error training favors the conditional mean of ε. Dividing its negative by √(1 − āₜ) estimates the score, the gradient of the noisy distribution’s log density with respect to xₜ."],
      ["Run a reverse step",
       "A standard DDPM parameterization computes the reverse mean by subtracting a scaled noise estimate and compensating for the forward shrinkage.",
       "=μθ = (xₜ − βₜ εθ(xₜ, t) / √(1 − āₜ)) / √αₜ",
       "The sampler adds noise according to its reverse variance at intermediate steps. DDIM offers another update using the same denoiser and can use fewer timesteps with a deterministic path for fixed initial noise. Evaluate the quality cost of fewer network evaluations."]
    ],
    examples: [
      ["Corrupt a single coordinate", "Set x₀ = 0.8, āₜ = 0.64 and ε = −0.5. The noisy coordinate is 0.8 × 0.8 + 0.6 × (−0.5) = 0.34. Knowing the exact noise lets us recover (0.34 + 0.30) / 0.8 = 0.8."],
      ["Measure error amplification", "If the noise prediction is too large by 0.1, the direct estimate of x₀ shifts by −0.1 × √((1 − āₜ) / āₜ). At āₜ = 0.64 the shift is −0.075. At āₜ = 0.01 it is roughly −0.995. A high-noise observation poorly constrains a single clean reconstruction."]
    ],
    code: `from math import sqrt

def corrupt(clean, alpha_bar, noise):
    return sqrt(alpha_bar)*clean + sqrt(1-alpha_bar)*noise

def estimate_clean(noisy, alpha_bar, prediction):
    return (noisy - sqrt(1-alpha_bar)*prediction) / sqrt(alpha_bar)

x = corrupt(.8, .64, -.5)
print(round(x, 3))                             # 0.34
print(round(estimate_clean(x, .64, -.4), 3))  # 0.725`,
    task: "Two successive forward steps have α₁ = 0.9 and α₂ = 0.8. Find the signal coefficient and noise variance at step two. Verify the variance by expanding both updates.",
    solution: "The cumulative product is 0.72. The signal coefficient is √0.72 ≈ 0.849 and the noise variance is 0.28. The first noise’s variance 0.1 gets scaled by 0.8 and the second contributes 0.2. Independence gives 0.08 + 0.2 = 0.28.",
    quiz: ["Why can training jump from a clean example to a randomly chosen timestep?", ["The network knows the exact data distribution", "Every step adds the same noise vector", "The forward Gaussian process has a closed-form marginal at each timestep"], 2, "Independent Gaussian increments remain Gaussian when scaled and summed. The cumulative product determines the resulting signal strength and variance."],
    refs: [["Denoising Diffusion Probabilistic Models", "https://arxiv.org/abs/2006.11239", "Ho, Jain & Abbeel · 2020"], ["Denoising Diffusion Implicit Models", "https://arxiv.org/abs/2010.02502", "Song, Meng & Ermon · 2020"]]
  },
  {
    title: "Conditional generation and guidance",
    intro: "A product designer asks for a blue ceramic cup with a narrow handle. How can the phrase guide an image generator at each denoising step, and why might a stronger prompt signal eventually harm the result?",
    sections: [
      ["Model a conditional distribution",
       "A generator conditioned on c aims to sample from p(x | c). The condition might be a class label, a caption or another image. In a text-conditioned latent diffusion model, an encoder first compresses training images into smaller spatial tensors. Diffusion operates on these latents. An image decoder converts final denoised latents back into pixels.",
       "A text encoder turns the prompt into a sequence of vectors. At cross-attention layers, spatial features supply queries while text vectors supply keys and values. Different spatial positions can receive different mixtures of token information. This mechanism can still confuse bindings like which of two objects should be blue."],
      ["Train with a missing condition",
       "In **classifier-free guidance**, randomly replace some training conditions with an empty input. The same denoiser learns how to predict noise both with and without a prompt. At sampling time evaluate both branches at the same noisy state and timestep. Write U for the empty condition’s noise estimate and C for the prompt’s noise estimate.",
       "=Guided noise estimate = U + s(C − U)",
       "Under this convention, s = 0 gives the empty branch and s = 1 gives ordinary conditioning. Larger values extrapolate along the difference. Some publications parameterize the extra guidance beyond the conditional branch, so check the equation when comparing settings."],
      ["Budget and evaluate guidance",
       "Evaluating two branches roughly doubles denoiser work per step, though batching can improve latency. Large scales may strengthen prompt adherence while reducing diversity or creating artifacts. Compare scales with the same initial noise, vary seeds across trials and score both attribute correctness and visual quality. Latent compression itself can limit the smallest recoverable features."]
    ],
    examples: [
      ["Compute a guided prediction", "The empty branch predicts [0.2, −0.1] and the prompt branch [0.5, 0.1]. Their difference is [0.3, 0.2]. With s = 2, add [0.6, 0.4] to the empty branch and obtain [0.8, 0.3]. This is a noise estimate for the sampler."],
      ["Count latent sites", "Compress a 512 × 512 RGB image by a factor of eight per spatial axis into a four-channel latent. The grid now has 64 × 64 = 4,096 positions, down from 262,144. Total scalar count falls from 786,432 to 16,384, a factor of 48. Network runtime also depends on hidden widths, attention and decoding."]
    ],
    code: `def guided(empty, prompt, scale):
    return [u + scale*(c-u) for u, c in zip(empty, prompt)]

for s in (0, 1, 2):
    values = guided([.2, -.1], [.5, .1], s)
    print(s, [round(v, 2) for v in values])
# 0 [0.2, -0.1]
# 1 [0.5, 0.1]
# 2 [0.8, 0.3]`,
    task: "A paper uses C + w(C − U) with w = 3. What is the equivalent scale s in this lesson? How many branch predictions are needed for 30 steps using standard two-branch guidance?",
    solution: "Substitute C = U + (C − U). The expression becomes U + (1 + w)(C − U), so s = 4. Each of the 30 steps evaluates both branches for 60 predictions. Batching the two branches can keep the number of network invocations at 30.",
    quiz: ["What makes it possible for one denoiser to provide a meaningful empty-condition estimate?", ["A larger image decoder", "Training some examples with the condition dropped", "Repeating every word of the prompt twice"], 1, "Condition dropout teaches the network to denoise without the prompt, providing a baseline to compare with conditional predictions."],
    refs: [["Classifier-Free Diffusion Guidance", "https://arxiv.org/abs/2207.12598", "Ho & Salimans · 2022"], ["High-Resolution Image Synthesis with Latent Diffusion Models", "https://arxiv.org/abs/2112.10752", "Rombach et al. · 2021"]]
  },
  {
    title: "Evaluating generative models",
    intro: "A new generator produces impressive samples in a demo. Your team needs to know whether it follows instructions, covers uncommon cases and improves the actual product. A useful evaluation separates these questions and reports how uncertain the answers are.",
    sections: [
      ["Define a matched comparison",
       "Freeze a set of prompts representative of deployment and reserve a separate challenge set. Decide which failures are unacceptable before looking at results. Compare candidate and baseline on the same requests, document generation settings and resource costs, and retain all trials. Repeated draws from one prompt estimate within-prompt variation. They do not create new independent prompts.",
       "For structured outputs, parse the response and test constraints. For factual text, check specific claims against evidence. For open-ended work, use a rubric with separate axes for correctness, relevance and style. Blind raters to model identity and randomize display order. Automated judges can favor longer answers or the first result, so check agreement with independent human labels."],
      ["Distinguish realism from coverage",
       "For images, Fréchet Inception Distance (FID) compares means and covariances of features from a fixed network. With fitted Gaussian distributions in one dimension, the squared distance simplifies to",
       "=FID₁ᴅ = (μ_real − μ_gen)² + (σ_real − σ_gen)²",
       "Lower is closer on those statistics. Two different distributions can have the same moments. Use consistent sample counts, preprocessing and feature extractors. Also measure whether generated samples resemble real ones and whether the generator covers the range of real data. These are the motivations behind generative precision and recall."],
      ["Report variation and decision criteria",
       "Compute paired differences per prompt and resample prompts with replacement to estimate a bootstrap interval. If several prompts come from the same document, resample documents to preserve dependence. Report subgroup performance and a distribution of costs alongside the aggregate. A favorable average may hide regressions in an important subgroup."]
    ],
    examples: [
      ["Expose a coverage gap", "A catalog contains 80% mugs and 20% plates. A generator produces convincing mugs every time. Its sample realism can be high even while its plate coverage is zero. Evaluate per-category counts and check whether distinct examples within each category match the variation of the reference set."],
      ["Read a paired win rate", "In 100 blinded comparisons, the candidate wins 55, ties 20 and loses 25. Counting ties as half yields (55 + 10) / 100 = 65%. Dropping ties yields 55 / 80 = 68.75%. State the rule in advance and report raw counts so readers can interpret it."]
    ],
    code: `from random import Random
from statistics import mean

# One paired judgment per independent prompt
scores = [1.]*55 + [.5]*20 + [0.]*25
rng = Random(2026)
draws = sorted(mean(rng.choices(scores, k=len(scores)))
               for _ in range(2000))
print(mean(scores))              # 0.65
print(draws[49], draws[1949])    # approximate 95% interval`,
    task: "The real feature distribution gives equal mass to −1 and +1. The generator puts half its mass at 0 and a quarter at each of −√2 and +√2. Compute their population one-dimensional FID and explain the result.",
    solution: "Both means are zero by symmetry. Their second moments are 1 and 0.25 × 2 + 0.25 × 2 = 1, so both standard deviations are 1. The one-dimensional Gaussian distance is zero even though the supports are disjoint. A distributional check beyond first and second moments would expose the mismatch.",
    quiz: ["A benchmark uses 50 distinct requests and 20 generations per request. What is the right bootstrap unit for generalizing to new independent requests?", ["The request, preserving its repeated outputs", "Each output independently", "Every token in the answers"], 0, "Outputs from one request share its difficulty. Resampling whole requests preserves that grouping and avoids treating 1,000 outputs as 1,000 independent prompts."],
    refs: [["GANs Trained by a Two Time-Scale Update Rule Converge to a Local Nash Equilibrium", "https://arxiv.org/abs/1706.08500", "Heusel et al. · 2017"], ["Improved Precision and Recall Metric for Assessing Generative Models", "https://arxiv.org/abs/1904.06991", "Kynkäänniemi et al. · 2019"], ["Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena", "https://arxiv.org/abs/2306.05685", "Zheng et al. · 2023"]]
  }
];
