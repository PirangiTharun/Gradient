window.course[10] = [
  {
    title: "Bandits and the cost of exploration",
    intro: "A compiler can choose one of several optimization presets for each independent build. You only observe how well the chosen preset worked. Should the compiler keep using its current favorite or try a less familiar alternative?",
    sections: [
      ["Learn from partial feedback",
        "A **multi-armed bandit** makes one choice per round. Each action, called an arm, produces a reward. In the basic stochastic setting, each arm draws independent rewards from a fixed distribution with unknown mean μₐ. The aim is to accumulate reward while learning which arm is best.",
        "Track the sample mean Qₐ and count nₐ for each arm. After increasing the chosen count by one, update the estimate without storing past rewards.",
        "=Qₐ ← Qₐ + (reward − Qₐ) / nₐ",
        "Compare a strategy with always selecting an arm of highest mean μ★. For the actions taken, the sum of gaps μ★ − μₐ measures reward forgone in terms of means, removing random noise from the individual outcomes. Its expectation is the strategy's expected regret."],
      ["Give uncertain actions a chance",
        "A greedy strategy can get stuck after an unlucky first observation. An ε-greedy strategy picks a uniformly random arm with probability ε, and a current favorite otherwise. Constant ε keeps paying for exploration even after the estimates stabilize.",
        "An upper confidence bound (UCB) uses an uncertainty bonus. For rewards in [0, 1], one classic rule tries each arm once, then at round t selects the highest score.",
        "=UCBₐ = Qₐ + √(2 ln(t) / nₐ)",
        "The bonus shrinks with visits and grows slowly with elapsed rounds. It encourages trying plausible alternatives. The score can exceed one because it is used for ranking."],
      ["Consider the feedback loop",
        "If build size matters, use a contextual bandit that conditions the action on features. If a choice changes the cache and affects future builds, include those future consequences in a sequential model."]
    ],
    examples: [
      ["One more build",
        "A preset succeeds on 7 out of 10 builds. An eleventh build succeeds. The update is 0.7 + (1 − 0.7)/11 ≈ 0.727, exactly 8/11."],
      ["Optimism under uncertainty",
        "At round 101, preset A has mean 0.8 from 90 trials and B has 0.6 from 10. Their scores are about 1.12 and 1.56. UCB tries B because its uncertainty bonus outweighs the smaller mean."]
    ],
    code: `from math import log, sqrt

arms = {"A": (72, 90), "B": (6, 10)}
t = 1 + sum(n for _, n in arms.values())
scores = {k: wins/n + sqrt(2*log(t)/n)
          for k, (wins, n) in arms.items()}
print(max(scores, key=scores.get))  # B`,
    task: "An ε-greedy strategy uses ε = 0.1 and four arms. The greedy choice is uniquely best with true mean 0.9. Each alternative has mean 0.7. What expected reward does one round give?",
    solution: "The best arm gets probability 0.9 + 0.1/4 = 0.925. The rest share 0.075. Expected reward is 0.925 × 0.9 + 0.075 × 0.7 = 0.885, a gap of 0.015 from always choosing the best.",
    quiz: ["Why might a purely greedy rule fail even with thousands of rounds?", ["The sample mean requires all prior observations to be stored", "More observations always increase uncertainty", "A good arm can be abandoned after one poor observation"], 2, "An arm that is never chosen again keeps its original estimate. More rounds on the other arms cannot correct it."],
    refs: [
      ["Bandit Algorithms", "https://tor-lattimore.com/downloads/book/book.pdf", "Lattimore & Szepesvári · 2020"],
      ["Regret Analysis of Stochastic and Nonstochastic Multi-armed Bandit Problems", "https://arxiv.org/abs/1204.5721", "Bubeck & Cesa-Bianchi · 2012"],
      ["Exploration and Exploitation", "https://inst.eecs.berkeley.edu/~cs188/textbook/rl/eae.html", "UC Berkeley · CS 188"]
    ]
  },
  {
    title: "Markov decision processes and returns",
    intro: "A cloud scheduler can start a worker now or wait for demand. Waiting saves money immediately but can leave a queue tomorrow. A Markov decision process gives us a precise way to value those future consequences.",
    sections: [
      ["Describe the environment",
        "A **Markov decision process** (MDP) specifies states, available actions, transition probabilities, rewards and a discount factor. At time t the agent observes state sₜ, samples action aₜ from its policy π(a|s), then receives reward rₜ₊₁ and moves to sₜ₊₁.",
        "The Markov assumption says that given the current state and action, earlier history adds no information about the distribution of the next state and reward. A queue length alone may omit workers already starting. Include pending workers and time until startup, or model the missing state as uncertain."],
      ["Value a trajectory",
        "The **return** Gₜ is the sum of rewards from time t onward, discounted once for each step into the future. Discount γ ranges from zero to one. For bounded rewards in continuing tasks, γ below one keeps the sum finite.",
        "=Gₜ = rₜ₊₁ + γrₜ₊₂ + γ²rₜ₊₃ + …",
        "At zero, only the next reward matters. For a finite episode you can use one and value every reward equally. If a deadline changes the best action, make the remaining time part of the state."],
      ["Connect states and actions",
        "Vπ(s) is expected return from state s under policy π. Qπ(s,a) conditions on taking a first and following π thereafter. Average Qπ over the action probabilities to recover Vπ. Splitting the return after the first reward gives the Bellman expectation equation.",
        "=Vπ(s) = Eπ[rₜ₊₁ + γVπ(sₜ₊₁) | sₜ = s]",
        "This recursion lets us reason about a long task through one transition and an estimate of the remaining value."]
    ],
    examples: [
      ["Pay now or later",
        "Starting costs 2 now and gives reward 5 next step. Waiting gives 1 now and 0 next. At γ = 0.9 the returns are 2.5 and 1. At γ = 0.4 they are 0 and 1. Changing the objective reverses the decision."],
      ["A stochastic policy",
        "In one state a scheduler starts a worker with probability 0.7 and waits with probability 0.3. Suppose the two action values are 6 and 2. The state value is 0.7 × 6 + 0.3 × 2 = 4.8."]
    ],
    code: `def returns(rewards, gamma):
    future = 0
    result = []
    for r in reversed(rewards):
        future = r + gamma * future
        result.append(future)
    return result[::-1]

print(returns([-2, 5], 0.9))  # [2.5, 5.0]`,
    task: "Choose between a terminal reward of 3 now and a trajectory with rewards [0, 0, 6]. For which discounts is the latter better?",
    solution: "The delayed trajectory is worth 6γ². It beats 3 when γ² > 0.5, so γ > √0.5 ≈ 0.7071. At equality either choice has the same value.",
    quiz: ["Two queues have the same length but different numbers of workers about to start. What change helps restore the Markov property?", ["Raise the discount factor", "Add pending worker counts and startup times to the state", "Remove the next reward"], 1, "Pending workers can affect future transitions even when queue length and the chosen action match."],
    refs: [
      ["Markov Decision Processes", "https://inst.eecs.berkeley.edu/~cs188/textbook/mdp/markov-decision-processes.html", "UC Berkeley · CS 188"],
      ["Key Concepts in RL", "https://spinningup.openai.com/en/latest/spinningup/rl_intro.html", "OpenAI · Spinning Up"]
    ]
  },
  {
    title: "Planning with dynamic programming",
    intro: "A simulator tells you the probability and reward of every possible transition. How can you choose an optimal policy without listing all future trajectories? Dynamic programming reuses the value of each successor state.",
    sections: [
      ["Back up one decision",
        "Start with a table V containing an estimate of each state's future return. For an action a in state s, compute the expected immediate reward plus discounted value of the successor s′. Let R be the expected reward for a particular transition.",
        "=Q(s,a) = Σₛ′ P(s′|s,a) [R(s,a,s′) + γV(s′)]",
        "Take the expectation over outcomes **inside** each action before choosing the maximum. Reversing this order would grant the agent advance knowledge of the random outcome. A true terminal state has zero remaining value after its final transition reward."],
      ["Iterate to a solution",
        "Value iteration replaces every V(s) with maxₐ Q(s,a) using the previous table. Starting at zero, the first sweep considers one reward, the second considers two, and so on. Extract a greedy policy by selecting an action attaining the maximum in each state.",
        "For a finite discounted MDP, call one sweep the optimality operator T. After a sweep, the largest absolute difference between two tables is at most γ times the previous difference.",
        "=‖T(V) − T(W)‖∞ ≤ γ ‖V − W‖∞",
        "An expectation cannot amplify the largest error, and taking a maximum cannot either. With γ below one, repeated sweeps converge to the unique optimal value table."],
      ["Alternate evaluation and improvement",
        "Policy iteration instead holds the policy fixed, computes its values, then makes the policy greedy with respect to those values. Evaluation can use repeated expectation updates or a linear solve. Large state spaces make even a single full sweep expensive."]
    ],
    examples: [
      ["A noisy shortcut",
        "A shortcut succeeds with probability 0.8 and pays 6, otherwise it pays −4. Both outcomes end the episode. Its expected value is 0.8 × 6 − 0.2 × 4 = 4. A guaranteed 4.2 is better."],
      ["A decision changes after two sweeps",
        "At A, exit for 2 or move to B for 0. B exits for 5. With γ = 0.9 and V₀ = 0, sweep one gives A = 2 and B = 5. Sweep two gives A = max(2, 0.9 × 5) = 4.5. Moving now wins."]
    ],
    code: `v = {"A": 0.0, "B": 0.0}
for _ in range(3):
    v = {"A": max(2.0, 0.9 * v["B"]), "B": 5.0}
    print(v)
# A takes values 2.0, 4.5, 4.5`,
    task: "A state permits exiting for 4 or staying for 1 reward per step forever. Solve its optimal value for γ = 0.8 and γ = 0.5.",
    solution: "V = max(4, 1 + γV). At 0.8 the stay-forever value is 1/(1 − 0.8) = 5, so stay. At 0.5 that value is 2. Exiting gives 4 and delaying exit by one step gives only 3, so exit immediately.",
    quiz: ["Why does a reward two transitions away influence A only after two synchronous sweeps starting from zero?", ["Each sweep reads only the previous table", "The algorithm discards future rewards", "Discounting requires integer returns"], 0, "A first learns the immediate reward. Its next update can use the newly learned value of its successor."],
    refs: [
      ["Value Iteration", "https://inst.eecs.berkeley.edu/~cs188/textbook/mdp/value-iteration.html", "UC Berkeley · CS 188"],
      ["Policy Iteration", "https://inst.eecs.berkeley.edu/~cs188/textbook/mdp/policies-iteration.html", "UC Berkeley · CS 188"]
    ]
  },
  {
    title: "Temporal differences and Q-learning",
    intro: "A game simulator gives you a reward and the next screen after each move, but no transition probabilities. You can learn directly from these samples by comparing a prediction with an updated estimate one step later.",
    sections: [
      ["Bootstrap from the next state",
        "Monte Carlo prediction waits for the full return at the end of an episode. **Temporal-difference** prediction instead uses a sample reward r and the current estimate of the next state. This use of a prediction inside the target is called bootstrapping.",
        "=δ = r + γV(s′) − V(s)",
        "Update V(s) by adding αδ, with α the learning rate. The update is available immediately and can have lower variance than a complete sampled return. A poor next-state estimate can also bias the target."],
      ["Learn a control policy",
        "Q-learning stores action values and backs up the best estimated action at the next state. An exploratory behavior policy generates the samples while the target assumes a greedy continuation. This makes the update off-policy.",
        "=Q(s,a) ← Q(s,a) + α[r + γ max_b Q(s′,b) − Q(s,a)]",
        "SARSA instead uses the next action actually sampled under the behavior policy. At a true terminal transition the target is just r. If data collection stops solely because of an external time limit in a continuing task, bootstrap from the final observed state."],
      ["Scale beyond tables",
        "Classical convergence guarantees depend on assumptions including repeated visits and suitably decreasing step sizes in a finite tabular setting. With images, a deep Q-network estimates many action values from shared features. Replay buffers mix transitions from different times, and a separate, slowly updated target network can stabilize learning. Function approximation removes the simple tabular guarantee."]
    ],
    examples: [
      ["One Q update",
        "Current Q is 2. A move earns 1 and reaches a state with action values 4 and 3. At γ = 0.9 and α = 0.5, the target is 4.6. The updated value is 2 + 0.5 × 2.6 = 3.3."],
      ["The price of exploration",
        "In the same transition, suppose the next action sampled has value 3. SARSA uses 1 + 0.9 × 3 = 3.7 and updates to 2.85. It accounts for the exploratory choice that Q-learning's greedy target skips."]
    ],
    code: `def update(q, reward, next_q, terminal, alpha=0.5, gamma=0.9):
    target = reward
    if not terminal:
        target += gamma * max(next_q)
    return q + alpha * (target - q)

print(update(2, 1, [4, 3], False))  # 3.3
print(update(2, 1, [], True))       # 1.5`,
    task: "An agent receives −5 on entering a terminal state. Its old Q is 3, α = 0.25, and the next screen accidentally contains a predicted value of 20. Compute the correct update.",
    solution: "The remaining value is zero at termination. Target = −5 and error = −5 − 3 = −8. The update gives 3 + 0.25 × (−8) = 1. Ignore the screen's prediction.",
    quiz: ["Which choice makes ordinary Q-learning off-policy?", ["Storing a value for every action", "Using a greedy target while acting exploratorily", "Observing a reward after a move"], 1, "The policy used to compute the continuation can differ from the policy collecting samples."],
    refs: [
      ["Model-Free Learning", "https://inst.eecs.berkeley.edu/~cs188/textbook/rl/mfl.html", "UC Berkeley · CS 188"],
      ["Q-learning", "https://link.springer.com/article/10.1007/BF00992698", "Watkins & Dayan · 1992"],
      ["Playing Atari with Deep Reinforcement Learning", "https://arxiv.org/abs/1312.5602", "Mnih et al. · 2013"]
    ]
  },
  {
    title: "Policy gradients, actor–critic and PPO",
    intro: "A robot chooses a steering angle from a continuum. Maximizing a table over all possible angles is impractical. Instead, let a neural network define a distribution of angles and directly improve its expected return.",
    sections: [
      ["Differentiate a sampled decision",
        "For a stochastic policy πθ, the identity ∇p = p∇log p rewrites the derivative of an expectation using sampled actions. In an undiscounted finite episode, the REINFORCE estimator sums the following terms across time.",
        "=∇θ log πθ(aₜ|sₜ) · (Gₜ − b(sₜ))",
        "Gₜ is return from the decision onward. During gradient ascent, better-than-baseline choices tend to become more likely. A state-only baseline b leaves the expected gradient unchanged because the probabilities of all actions in that state sum to one. A good baseline reduces variance."],
      ["Give the actor a critic",
        "The **actor** proposes actions. The **critic** estimates Vπ(s), the return expected under the policy. Advantage Aπ(s,a) = Qπ(s,a) − Vπ(s) measures how much an action improves on that expectation. A one-step TD error can estimate advantage. Longer estimates trade more sampling noise for less dependence on the critic.",
        "Fit the critic to return targets. When differentiating the actor objective, treat computed advantage estimates as fixed weights."],
      ["Limit the incentive for large updates",
        "PPO-Clip collects data under an old policy, then updates on that batch. Let ρ be the probability of a sampled action under the new policy divided by its old probability. Maximize the average of",
        "=min(ρA, clip(ρ, 1−ε, 1+ε) · A)",
        "The minimum removes extra credit for moving too far in an improving direction. It does not impose a hard bound on the actual policy change. Monitor divergence and refresh samples regularly."]
    ],
    examples: [
      ["A positive advantage",
        "Old probability 0.20 becomes 0.30, giving ρ = 1.5. With A = 2 and ε = 0.2, compare 3.0 and 2.4. The objective uses 2.4, so increasing this probability further earns no additional credit for this sample."],
      ["A negative advantage",
        "A poor action has A = −3 and ρ = 0.5. Compare −1.5 and 0.8 × (−3) = −2.4. The smaller value is −2.4. Lowering the probability further no longer improves this term."]
    ],
    code: `def ppo_term(ratio, advantage, eps=0.2):
    clipped = max(1 - eps, min(1 + eps, ratio))
    return min(ratio * advantage, clipped * advantage)

for r, a in [(1.5, 2), (0.5, -3), (1.5, -3)]:
    print(round(ppo_term(r, a), 2))
# 2.4, -2.4, -4.5`,
    task: "A sampled action with advantage −2 becomes 40% more probable. With ε = 0.2, compute its clipped surrogate term. Why does the sign matter?",
    solution: "ρ = 1.4. The two values are −2.8 and −2.4. The minimum is −2.8. Increasing a bad action's probability worsens the objective, so the penalty continues beyond the clipping interval.",
    quiz: ["Why can a state-only baseline be subtracted in REINFORCE?", ["It forces all sampled returns to be positive", "It makes the environment differentiable", "The expected score gradient over actions at that state is zero"], 2, "Summing π(a|s)∇log π(a|s) over actions gives the gradient of their total probability, which is the gradient of one."],
    refs: [
      ["Intro to Policy Optimization", "https://spinningup.openai.com/en/latest/spinningup/rl_intro3.html", "OpenAI · Spinning Up"],
      ["Proximal Policy Optimization Algorithms", "https://arxiv.org/abs/1707.06347", "Schulman et al. · 2017"],
      ["Proximal Policy Optimization", "https://spinningup.openai.com/en/latest/algorithms/ppo.html", "OpenAI · Spinning Up"]
    ]
  },
  {
    title: "Offline RL and policy evaluation",
    intro: "A team has six months of routing logs and wants to improve its dispatch policy. The logs show what happened after actual decisions. What can the team infer about a policy that would have made different decisions?",
    sections: [
      ["Identify what the logs cover",
        "Offline reinforcement learning learns from a fixed collection of transitions. The **behavior policy** b generated those transitions. The target policy π is the one you want to evaluate or improve. A simple baseline, behavior cloning, learns to imitate recorded actions with supervised learning.",
        "For off-policy evaluation by reweighting, any action the target might take must have positive probability under the behavior policy on relevant histories. Log the action probabilities at decision time and the information used to make each decision. Hidden factors influencing both actions and rewards can invalidate estimates."],
      ["Reweight observed rewards",
        "For independent, one-step decisions with matching context distributions and known behavior probabilities, ordinary importance sampling estimates the target mean reward by",
        "=V̂ = (1/N) Σᵢ [π(aᵢ|sᵢ) / b(aᵢ|sᵢ)] rᵢ",
        "The ratio cancels the sampling probability and replaces it with the target probability in expectation. Rare actions get large weights. For full trajectories, multiplying ratios across many steps can make variance enormous. Clipping weights trades variance for bias. Doubly robust methods combine a predictive value model with weighted corrections."],
      ["Avoid optimistic extrapolation",
        "Q-learning's maximum can select an action whose predicted value is high only because it barely appeared in the logs. Conservative Q-learning adds a regularizer that lowers estimates for competing actions relative to logged actions. This reduces one source of optimism. Missing evidence remains a limitation. Compare with imitation, quantify uncertainty and restrict decisions to supported regions."]
    ],
    examples: [
      ["A four-row estimate",
        "A behavior policy picks A or B equally often. The target picks A with probability 0.75. Logged actions A, B, A, B earn 4, 2, 2, 0. The weights are 1.5, 0.5, 1.5, 0.5. Estimated value is (6 + 1 + 3 + 0)/4 = 2.5."],
      ["No evidence for a route",
        "At peak load, dispatch always chose route A. A proposed policy uses B half the time at peak load. The logs contain no peak-load B outcomes. Off-peak B samples alone cannot identify this missing reward without additional assumptions."]
    ],
    code: `log = [("A", 4), ("B", 2), ("A", 2), ("B", 0)]
behavior = {"A": 0.5, "B": 0.5}
target = {"A": 0.75, "B": 0.25}
assert all(behavior.get(a, 0) > 0 for a, p in target.items() if p)
weighted = [r * target[a]/behavior[a] for a, r in log]
print(sum(weighted) / len(log))  # 2.5`,
    task: "At each of four steps a recorded action has behavior probability 0.1 and target probability 0.5. What is the trajectory weight? What risk does it illustrate?",
    solution: "Each ratio is 5, hence the product is 5⁴ = 625. A single rare trajectory can dominate the estimate. Inspect the distribution of weights, compare several estimators and report wide uncertainty when effective coverage is low.",
    quiz: ["A target action was never possible under the logging policy in a relevant state. What is the central problem?", ["Its outcome there is unidentifiable from those logs alone", "The target action must be worse", "More passes over the same logs will fill the gap"], 0, "There is no observation to reweight for that action in that state. Additional assumptions or suitable data are needed."],
    refs: [
      ["Offline Reinforcement Learning: Tutorial, Review, and Perspectives on Open Problems", "https://arxiv.org/abs/2005.01643", "Levine et al. · 2020"],
      ["Conservative Q-Learning for Offline Reinforcement Learning", "https://arxiv.org/abs/2006.04779", "Kumar et al. · 2020"],
      ["Doubly Robust Off-policy Value Evaluation for Reinforcement Learning", "https://arxiv.org/abs/1511.03722", "Jiang & Li · 2015"]
    ]
  }
];
