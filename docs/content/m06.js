window.course[6] = [
  {
    title: "Convolutions and feature maps",
    intro: "A barcode reader should recognize a vertical edge anywhere in a photograph. How can we build a detector that uses the same rule at every location, learns from examples and still preserves the position of each edge?",
    sections: [
      ["Slide one detector across the image",
       "Represent a color image as a grid of height H and width W, with three numbers per pixel for red, green and blue. A **kernel** is a small grid of learned weights spanning all input channels. At each valid position, multiply matching entries of the kernel and the image patch, sum them, then add a bias. These responses form one **feature map**.",
       "Deep learning libraries usually call this operation convolution even though they skip the kernel reversal in the mathematical definition. The precise term is cross-correlation. Either convention can learn the same family of filters."],
      ["Work out the dimensions",
       "The **stride** S sets how far the window moves. Padding P adds pixels at each edge, often zeros. For kernel width K and no gaps between its elements, count the horizontal positions with",
       "=W_out = floor((W + 2P − K) / S) + 1",
       "Apply the same calculation vertically. Use a bank of F filters to get F output channels. With square kernels, C input channels and one bias per filter, there are F × (K²C + 1) trainable numbers, independent of image width."],
      ["Understand the assumption",
       "Sharing weights makes a stride-one detector shift its responses when a pattern shifts, away from boundaries. This is called **translation equivariance**. Classification often needs a further operation that combines responses across locations. Subsampling can change the response sharply after even a one-pixel shift, so test small translations explicitly."]
    ],
    examples: [
      ["Find an edge on a scan line", "Apply the filter [−1, 0, 1] to [2, 2, 2, 8, 8] with stride one and zero bias. The first window gives −2 + 2 = 0. The next two each give −2 + 8 = 6. The output [0, 6, 6] marks the transition. A darkening transition would give negative responses."],
      ["Budget a color layer", "On a 32 × 32 RGB frame, use sixteen 3 × 3 filters with padding one and stride two. Each dimension becomes floor(31 / 2) + 1 = 16. The 16 × 16 × 16 output contains 4,096 activations, but the layer only learns 16 × (27 + 1) = 448 parameters."]
    ],
    code: `def correlate(row, kernel, stride=1):
    starts = range(0, len(row) - len(kernel) + 1, stride)
    return [sum(row[i+j] * w for j, w in enumerate(kernel))
            for i in starts]

print(correlate([2, 2, 2, 8, 8], [-1, 0, 1]))  # [0, 6, 6]`,
    task: "Replace that RGB layer with eight 5 × 5 filters, stride one and no padding. Compute the output shape and parameter count.",
    solution: "Each dimension shrinks to 32 − 5 + 1 = 28. The shape is 28 × 28 × 8. Each filter has 75 weights and a bias, giving 608 parameters. Halving the filter count still increased the parameter budget because the area grew from 9 to 25.",
    quiz: ["If we double only the image width, which quantity stays constant?", ["The number of output positions", "The number of learned weights", "The number of multiplications"], 1, "The kernel bank is reused at every position. A wider input generally creates more positions and more work for the same weights."],
    refs: [["CS231n · Convolutional neural networks", "https://cs231n.github.io/convolutional-networks/", "Stanford University"], ["A guide to convolution arithmetic for deep learning", "https://arxiv.org/abs/1603.07285", "Dumoulin & Visin · 2016"]]
  },
  {
    title: "Designing a convolutional network",
    intro: "A patch of orange pixels could be part of a traffic cone or a sunset. A useful classifier needs local detail and a wide view. The order of convolutions, nonlinearities and downsampling determines when those views meet.",
    sections: [
      ["Build a hierarchy",
       "A **convolutional neural network** (CNN) repeatedly turns a spatial grid into another grid. Early filters can detect texture and edges. Later filters combine earlier responses into larger patterns. A nonlinearity such as ReLU between layers lets the network respond differently to different combinations of those features.",
       "A typical stage keeps resolution fixed, then halves it with a strided convolution or pooling operation. Downsampling saves work later, but may erase small objects. Global average pooling takes each final channel’s spatial mean, giving a fixed-length vector to a classifier."],
      ["Track the receptive field",
       "The theoretical **receptive field** is the region of the input that can influence a particular activation. Track its width r and the distance j between neighboring activations in input pixels. Start with r = 1, j = 1. For a layer with kernel width k and stride s, update both using the old j.",
       "=r′ = r + (k − 1)j     j′ = sj",
       "This counts potential influence for ordinary undilated layers. Learned weights can concentrate actual influence near the center."],
      ["Let deep blocks learn corrections",
       "A residual block computes y = x + F(x). If learning a useful change is difficult, F can stay close to zero. The derivative of the sum includes an identity path, so gradients have a direct route through the block. When resolution or channel count changes, a projection on the skip path can make the shapes compatible."]
    ],
    examples: [
      ["Stack small filters", "Two stride-one 3 × 3 convolutions see a 5 × 5 neighborhood. At 32 channels throughout, their combined weight count is 2 × 9 × 32² = 18,432. One 5 × 5 layer uses 25 × 32² = 25,600 weights. The stack also has room for an extra nonlinearity."],
      ["Downsample before detecting", "A 3 × 3 stride-one convolution gives r = 3 and j = 1. A 2 × 2 stride-two max pool gives r = 4 and j = 2. Another 3 × 3 convolution now covers eight input pixels per side. That expansion costs precise position information."]
    ],
    code: `def field(layers):
    width, jump = 1, 1
    for kernel, stride in layers:
        width += (kernel - 1) * jump
        jump *= stride
    return width, jump

print(field([(3, 1), (2, 2), (3, 1)]))  # (8, 2)`,
    task: "A residual branch maps 56 × 56 × 64 to 28 × 28 × 128. Design a single skip projection and count its weights, ignoring bias.",
    solution: "Use 128 filters of size 1 × 1, stride two, with 64 inputs each. The spatial dimensions halve and the output channels match, so elementwise addition is defined. The projection needs 64 × 128 = 8,192 weights.",
    quiz: ["Why keep a high-resolution stage for locating tiny defects?", ["A final classifier requires fixed-size images", "More channels guarantee greater spatial precision", "Early pooling may discard the only evidence of a defect"], 2, "Once different fine patterns produce identical pooled outputs, subsequent layers cannot distinguish them from that representation alone."],
    refs: [["Very Deep Convolutional Networks for Large-Scale Image Recognition", "https://arxiv.org/abs/1409.1556", "Simonyan & Zisserman · 2014"], ["Deep Residual Learning for Image Recognition", "https://arxiv.org/abs/1512.03385", "He et al. · 2015"], ["CS231n · Convolutional neural networks", "https://cs231n.github.io/convolutional-networks/", "Stanford University"]]
  },
  {
    title: "Transfer learning with pretrained features",
    intro: "Your inspection team labeled 800 photos of circuit boards. Training a large image classifier from scratch would give it many opportunities to memorize the boards. A pretrained network lets you test how much of the problem has already been solved elsewhere.",
    sections: [
      ["Start with a frozen feature extractor",
       "Separate the network into a **backbone** f that maps an image to a vector and a **head** that maps that vector to class scores. Replace the original head and train a linear classifier on frozen features. This **linear probe** measures how readily the existing representation separates the new classes.",
       "=scores = W f(image) + b",
       "Match the pretrained model’s resizing, color order and normalization. For a fixed transform, cache one vector per image so that testing heads takes seconds. Caching a single view removes the variety of fresh random crops each epoch."],
      ["Choose which layers to adapt",
       "If the probe underfits, try unfreezing late blocks and updating the backbone with a smaller learning rate than the head. Early filters often transfer across natural photographs. Specialized textures or a different sensor may require deeper adaptation. Compare these choices on a validation split that reflects deployment.",
       "Freezing gradients does not automatically freeze every state change. Batch normalization can continue updating running statistics in training mode. Put a fully frozen extractor in evaluation mode and deliberately choose the behavior of each block when fine-tuning."],
      ["Guard the experiment",
       "Split by physical board before making augmented views. Otherwise, nearly identical pictures may appear on both sides of the split. Check that each transformation preserves the label. A horizontal flip might create impossible text or reverse the orientation of a component whose direction is precisely the target."]
    ],
    examples: [
      ["Estimate probe size", "A backbone outputs 512 features. Six defect classes require 6 × 512 weights and 6 biases, a total of 3,078 trainable parameters. At four bytes per float, 800 cached vectors occupy 1,638,400 bytes, roughly 1.56 MiB."],
      ["Diagnose an adaptation", "A frozen probe scores 81% on training boards and 79% on validation boards. Unfreezing all blocks gives 99% and 74%. The 25-point gap suggests overfitting. Try only the last block, then test whether validation performance improves across multiple seeds before choosing it."]
    ],
    code: `# A binary linear probe on four cached feature vectors
from math import exp
data = [([1., 0.], 0), ([.8, .2], 0),
        ([0., 1.], 1), ([.2, .8], 1)]
w = [0., 0.]
def predict(x):
    return 1 / (1 + exp(-sum(a*b for a, b in zip(w, x))))

for epoch in range(100):
    for x, label in data:
        error = predict(x) - label
        w = [a - .2 * error * b for a, b in zip(w, x)]
print(predict([.1, .9]) > .5)  # True`,
    task: "A model falls from 95% validation accuracy to 68% after you switch from a random photo split to a board-level split. Design a follow-up evaluation.",
    solution: "Keep whole boards together, stratify defect classes where possible and inspect per-class recall. Compare a frozen probe and a partially tuned model on the same board folds. Reserve a new production batch for a final test. The initial result may have relied on board-specific marks shared across photos.",
    quiz: ["Why might a supposedly frozen extractor produce different features for the same image?", ["Dropout or batch normalization is still in training mode", "A linear probe always changes the input pixels", "Freezing automatically randomizes the weights"], 0, "Gradient tracking and training mode are separate settings. Dropout masks and batch statistics can affect the forward pass with frozen weights."],
    refs: [["CS231n · Transfer learning", "https://cs231n.github.io/transfer-learning/", "Stanford University"], ["How transferable are features in deep neural networks?", "https://arxiv.org/abs/1411.1792", "Yosinski et al. · 2014"]]
  },
  {
    title: "Object detection and segmentation",
    intro: "A shelf photo contains three mugs, two touching. A presence label can tell you that a mug exists. Counting the mugs or tracing each handle requires a different target, loss and evaluation method.",
    sections: [
      ["Choose the right prediction unit",
       "**Detection** returns a class, confidence and bounding box for each object. **Semantic segmentation** assigns a class to every pixel, so adjacent mugs may form one region. **Instance segmentation** also identifies which mug owns each foreground pixel. These targets require progressively different annotation work.",
       "For rectangular boxes, choose and document a coordinate convention. With continuous corner coordinates, a box with corners (x₁, y₁) and (x₂, y₂) has area (x₂ − x₁)(y₂ − y₁). Convert resized predictions back to the original image coordinates before scoring."],
      ["Train a two-stage detector",
       "Faster R-CNN computes one shared feature grid. A proposal network scores candidate regions for object presence and predicts box adjustments. A second stage extracts regional features, predicts a class including background, and refines each box. Mask R-CNN adds a parallel head to estimate a foreground mask within each positive region.",
       "Mask R-CNN uses **RoIAlign** to sample features at fractional positions with bilinear interpolation. Rounding region boundaries to a coarse grid can shift a thin object by several pixels."],
      ["Measure overlap and deduplicate",
       "=IoU = area(prediction ∩ target) / area(prediction ∪ target)",
       "Intersection over union works for boxes and masks. During class-wise non-maximum suppression, keep the highest-scoring box and discard lower-scoring boxes that overlap it beyond a chosen threshold. Repeat on survivors. During evaluation, match predictions to ground truth under a stated IoU criterion. Duplicate predictions for one target usually count as false positives. Average precision summarizes a precision–recall curve as confidence varies."]
    ],
    examples: [
      ["Shift a 10 × 10 box", "Shift the box right by two pixels. The intersection is 8 × 10 = 80 and the union is 100 + 100 − 80 = 120. IoU is about 0.667. It passes a 0.5 matching threshold and fails a 0.75 threshold."],
      ["Separate two touching mugs", "Two predictions score 0.94 and 0.89 with box IoU 0.6. Class-wise suppression at 0.5 removes the second prediction, even if there really are two mugs. Raising the threshold to 0.7 keeps both. Check for extra duplicates on isolated mugs before adopting the change."]
    ],
    code: `def iou(a, b):
    def area(r):
        return max(0, r[2]-r[0]) * max(0, r[3]-r[1])
    overlap = (max(a[0], b[0]), max(a[1], b[1]),
               min(a[2], b[2]), min(a[3], b[3]))
    inter = area(overlap)
    union = area(a) + area(b) - inter
    return inter / union if union else 0.

print(round(iou((0, 0, 10, 10), (2, 0, 12, 10)), 3))  # 0.667`,
    task: "A predicted mask covers 40 pixels, the target covers 50, and 30 pixels coincide. Compute IoU, pixel precision and pixel recall.",
    solution: "The union contains 40 + 50 − 30 = 60 pixels. IoU is 30 / 60 = 0.50. Precision is 30 / 40 = 0.75 and recall is 30 / 50 = 0.60. The model misses 20 true pixels and adds 10 extra ones.",
    quiz: ["Which target directly supports measuring the visible area of each overlapping mug?", ["Image-level class scores", "Individual instance masks", "A single binary mug map"], 1, "An instance mask links each visible foreground pixel to a specific object. A class map can merge neighboring mugs."],
    refs: [["Faster R-CNN", "https://arxiv.org/abs/1506.01497", "Ren et al. · 2015"], ["Mask R-CNN", "https://arxiv.org/abs/1703.06870", "He et al. · 2017"]]
  },
  {
    title: "Vision transformers and image patches",
    intro: "A model checking a dashboard may need to relate a warning icon to a gauge on the far side of the image. A vision transformer gives each patch a way to consult every other patch within a single layer.",
    sections: [
      ["Turn a grid into a sequence",
       "Cut an H × W image with C channels into nonoverlapping P × P patches. Flatten each into P²C numbers. The same learned projection maps every patch into a D-dimensional vector, called a **token**. With dimensions divisible by P, the token count is",
       "=N = (H / P)(W / P)",
       "The original Vision Transformer (ViT) prepends a learned classification token and adds a position embedding to each token. Without position information, rearranging patch tokens leaves a symmetric classification readout unable to tell where they came from."],
      ["Mix information across patches",
       "In **self-attention**, each token produces a query for what it seeks, a key describing what it offers and a value carrying its information. Match one query against all keys, convert scores to positive weights summing to one, and average the values. The next module derives the exact weights.",
       "A transformer block alternates this cross-token exchange with a small neural network applied independently to each token. Residual connections preserve a path for the previous representation. A classifier can read the final classification token."],
      ["Trade detail for computation",
       "One full attention head compares every token to every other token. This creates (N + 1)² scores including the classification token. Implementations can avoid storing all scores together, but the pairwise work remains. Smaller patches can preserve finer detail at substantial cost. Training data, augmentation and distillation from a teacher also affect how well the model learns spatial patterns."]
    ],
    examples: [
      ["Count patch parameters", "A 224 × 224 RGB image split into 16 × 16 patches produces 14² = 196 patches. Each flattened patch has 768 values. Projecting them to 384 dimensions takes 768 × 384 = 294,912 shared weights, plus 384 biases."],
      ["Budget smaller patches", "Reduce P from 16 to 8 at the same resolution. Now there are 784 patches. Including the classification token, the pair count grows from 197² = 38,809 to 785² = 616,225, about 15.9 times as many. The entire model need not slow by this factor because other operations scale differently."]
    ],
    code: `def vit_budget(height, width, patch, heads=8):
    assert height % patch == width % patch == 0
    tokens = (height // patch) * (width // patch) + 1
    scores = heads * tokens**2
    return tokens, scores

print(vit_budget(224, 224, 16))  # (197, 310472)
print(vit_budget(224, 224, 8))   # (785, 4929800)`,
    task: "Compare a 384 × 384 image with 16-pixel patches to a 192 × 192 image with 8-pixel patches. Which requires more attention scores?",
    solution: "Each image is split into a 24 × 24 grid. Both use 577 tokens including the classification token and 332,929 scores per full attention head. The first patch projection handles four times as many input values per patch, so equal attention cost need not mean equal total work.",
    quiz: ["What happens to patch count if both image dimensions double and patch size stays fixed?", ["It quadruples", "It doubles", "It increases sixteenfold"], 0, "Both dimensions of the patch grid double. The resulting fourfold increase in patch count creates about sixteen times as many pairs."],
    refs: [["An Image is Worth 16x16 Words", "https://arxiv.org/abs/2010.11929", "Dosovitskiy et al. · 2020"], ["Training data-efficient image transformers & distillation through attention", "https://arxiv.org/abs/2012.12877", "Touvron et al. · 2020"]]
  },
  {
    title: "Learning from paired images and text",
    intro: "An image catalog needs to answer searches like “red bicycle beside a bridge” without a hand-built class for every phrase. Paired photos and captions can teach two encoders to place related items near each other.",
    sections: [
      ["Construct a shared vector space",
       "A **dual encoder** maps images and text separately to vectors of the same dimension. Divide each nonzero vector by its length. The dot product of two normalized vectors is their cosine similarity. Because encoding is independent, you can compute the entire image index ahead of time and only encode the query at request time.",
       "For a batch of B pairs, write uᵢ for image i and vⱼ for caption j. Form a B × B score matrix. Temperature τ is positive and controls how strongly differences in similarity affect the loss.",
       "=sᵢⱼ = (uᵢ · vⱼ) / τ"],
      ["Train by distinguishing pairs",
       "In CLIP-style contrastive learning, the paired examples lie on the diagonal. Each row asks which caption belongs with this image. Each column asks which image belongs with this caption. Apply cross-entropy to both sets of questions and average the losses.",
       "=row lossᵢ = −log(exp(sᵢᵢ) / Σⱼ exp(sᵢⱼ))",
       "A bigger batch supplies more competing examples. It also increases the chance of a **false negative**, such as two interchangeable photos of the same product. Known duplicates can be grouped or treated as additional positives."],
      ["Use labels as queries",
       "For zero-shot classification, encode short descriptions of candidate classes, then choose the one most similar to an image. Test multiple phrasings and report per-class errors. A softmax over a small label list must allocate all probability within that list, even when the correct answer is missing. Validate any rejection threshold on relevant examples."]
    ],
    examples: [
      ["Compute one training loss", "A photo scores 0.8 with its own caption and 0.4 with another. At τ = 0.2, the logits are 4 and 2. The correct probability is 1 / (1 + exp(−2)) ≈ 0.881 and its loss is about 0.127. Reversing the similarities raises the loss to 2.127."],
      ["Search a two-item catalog", "A normalized query [0.6, 0.8] scores 0.6 against image A = [1, 0] and 0.8 against image B = [0, 1]. Return B first. Multiplying the unnormalized B vector by ten would leave this ranking unchanged after normalization."]
    ],
    code: `from math import exp, log

def pair_loss(similarities, correct, tau):
    scaled = [s / tau for s in similarities]
    peak = max(scaled)
    log_z = peak + log(sum(exp(s - peak) for s in scaled))
    return log_z - scaled[correct]

print(round(pair_loss([.8, .4], 0, .2), 3))  # 0.127`,
    task: "A batch contains two equally good captions for the same image. If both have the same score and there are no other candidates, what is the single-positive row loss? Suggest a correction.",
    solution: "Each caption receives probability 0.5 so the loss is −log(0.5) ≈ 0.693. To accept either caption, add their probabilities before taking the negative log. The combined probability is one, giving zero loss for this row. This correction requires knowing which captions are valid.",
    quiz: ["Why can a large image catalog be searched without re-encoding each image for every query?", ["The captions all have identical length", "Softmax stores image features permanently", "Image vectors are computed independently of the query"], 2, "Only the text vector changes. A stored image index remains valid while its encoder and preprocessing stay fixed."],
    refs: [["Learning Transferable Visual Models From Natural Language Supervision", "https://arxiv.org/abs/2103.00020", "Radford et al. · 2021"], ["Representation Learning with Contrastive Predictive Coding", "https://arxiv.org/abs/1807.03748", "van den Oord, Li & Vinyals · 2018"]]
  }
];
