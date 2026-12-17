---
title: "Identity and Difference: One Trade-off in Testing, Classification, and Generation"
slug: identity-and-difference
date: 2026-12-15
status: published
summary: "Hypothesis tests, classifiers, and generative models face the same problem: drawing a boundary around a class whose members vary and whose neighbours resemble it. One trade-off, read three ways."
tags:
- statistics
- decision-making
- machine-learning
related_modules: []
---
Every category has two properties that pull against each other. Its members differ from one another, and some of them resemble members of other categories. A rule that accepts all the legitimate variety inside a class will also accept some outsiders. A rule strict enough to exclude every outsider will also reject some genuine members. When the classes overlap, no rule escapes both.

Three ideas from statistics and machine learning describe this problem from different directions:

1. A **statistical test** chooses a threshold between two hypotheses and accepts two kinds of error: false positives (type I) and false negatives (type II).
2. A **classifier** must accommodate the variability of features within classes while resolving the similarity of features between classes.
3. A **generative model** must represent identity without eliminating difference, and generate difference without dissolving identity.

The argument of this article is that these are one trade-off, read three ways. Each method chooses an operating point on a curve fixed by how much the classes overlap. Moving along that curve exchanges one error for the other. Only a better representation, one that separates the classes more cleanly, moves the curve itself and reduces both errors at once.

The figure shows the same two overlapping classes in all three settings. One slider drives all three panels.

{{identity-difference-figure}}

## Two overlapping distributions

A hypothesis test compares two accounts of the data. Under the null hypothesis, H₀, there is no effect: observations come from one distribution. Under the alternative, H₁, they come from another. The test sets a threshold and rejects H₀ when an observation, or a statistic computed from many, falls beyond it.

Because the two distributions overlap, the threshold produces two kinds of error:

- **Type I error (false positive):** rejecting H₀ when it is true. Its rate, α, is the tail of H₀ beyond the threshold. In the language of the other two concepts, this is mistaking *variation within a class* for a *difference between classes*: an unusual but ordinary observation is read as an effect.
- **Type II error (false negative):** failing to reject H₀ when H₁ is true. Its rate, β, is the tail of H₁ before the threshold. Here a real difference between classes is dismissed as ordinary variation within one.

Neyman and Pearson's 1933 formulation made the trade explicit: fix the type I rate you will tolerate, then choose the test that minimises type II error at that rate. Moving the threshold right in panel 1 shrinks α and grows β. Moving it left does the reverse. There is no position at which both vanish while the distributions overlap.

What determines how badly they overlap is the ratio of two quantities marked in the panel: the distance between the class centres, Δμ, and the spread within each class, σ. Their ratio is the effect size. The same ratio appears in analysis of variance as the F-statistic, between-group variance divided by within-group variance. A large effect relative to the noise makes both errors small at once; a small one makes the trade-off harsh. The power of a test, 1 − β, is this ratio expressed as a probability.

## Classification: the same test in many dimensions

A classifier makes the same decision across many features and, often, many classes. The "dual challenge" in the second concept is the α–β trade-off restated:

- If the classifier **under-accommodates variability within a class**, it rejects unusual but genuine members. Those are false negatives.
- If it **under-resolves similarity between classes**, it admits look-alikes from neighbouring classes. Those are false positives.

Fisher's 1936 linear discriminant made the connection to the test exact. It looks for the direction in feature space that maximises between-class scatter relative to within-class scatter: the same ratio as the effect size, generalised to many dimensions. Projected onto that direction, a two-class problem becomes the one-dimensional picture in panel 1.

Panel 2 shows what changes when the threshold moves. A receiver operating characteristic (ROC) curve plots the true-positive rate against the false-positive rate for every possible threshold. The dot is the current threshold. The slider moves the dot along the curve, never off it. The curve itself is fixed by the separation of the classes, written d′ (the between-class distance in units of within-class spread). Where the classes overlap, some error is irreducible: no threshold removes it. Statisticians call the minimum the Bayes error.

The only way to reach the higher, dashed curve in panel 2 is to change the features. This is what representation learning attempts. A good representation is **invariant** to variation that does not change class membership (lighting, pose, phrasing) and **sensitive** to variation that does. Invariance shrinks the within-class spread; sensitivity widens the between-class distance. Both increase d′, and both errors fall together. Threshold tuning trades errors; representation reduces them.

## Generation: the problem run in reverse

A classifier maps many instances to one identity. It learns, in effect, the probability of a class given the features. A generative model runs the mapping the other way: from an identity to many instances, sampling features given the class. It cannot merely tolerate variation within a class; it must reproduce it. And it cannot merely stay away from other classes; every sample it produces must remain recognisably a member.

The third concept names the two failures:

- **Eliminating difference.** The model represents identity by suppressing variation. Samples cluster around a prototype: bland, averaged, repetitive. In generative adversarial networks ([Goodfellow et al., 2014](https://arxiv.org/abs/1406.2661)) the extreme form is mode collapse, where the generator produces a few outputs that reliably pass as real while ignoring most of the real distribution.
- **Dissolving identity.** The model generates variation without constraint. Samples drift off the class: implausible images, fluent but false text, members of a neighbouring class wearing this one's label.

These map onto the two error types. Eliminating difference corresponds to a boundary drawn too tightly, which treats legitimate variety as noise. Dissolving identity corresponds to a boundary drawn too loosely, which admits what does not belong.

The correspondence is not only an analogy. [Sajjadi et al. (2018)](https://arxiv.org/abs/1806.00035) and [Kynkäänniemi et al. (2019)](https://arxiv.org/abs/1904.06991) proposed evaluating generative models with **precision** and **recall**:

- **Precision** is the share of generated samples that fall within the support of the real distribution. It measures whether identity was kept.
- **Recall** is the share of the real distribution that the generated samples cover. It measures whether difference was kept.

Panel 3 shows a simplified version. The generated distribution has the same centre as the real class; its spread is set by a temperature, τ. At low temperature it is narrow: nearly every sample is a plausible member, so precision is high, but the real tails go unrepresented, so recall is low. At high temperature it is wide: it covers the real variety, but a growing share of samples fall outside the class and toward its neighbour. The cat names under the panel make this concrete. Too strict, and every name is "Whiskers". Too lenient, and the names drift first into nonsense and then into a neighbouring class: "Buddy the Labrador" is a fluent sample of the wrong identity.

Practical generative systems expose this knob directly. Sampling temperature in language models, the truncation trick in image generators, and the guidance scale in diffusion models all trade diversity for fidelity. Classifier-free guidance ([Ho and Salimans, 2022](https://arxiv.org/abs/2207.12598)) makes the link to the second concept explicit: it steers each sample toward what a classifier for the requested class would recognise, raising precision at the cost of recall. The generator's temperature is the test's threshold under another name.

## The common structure

{{identity-difference-table}}

Each method needs a model of two things at once. **Identity** is what members share and what separates them from other classes; it delivers discrimination and precision. **Difference** is the legitimate variation within the class; it delivers tolerance and recall.

The hard question is the same in every column: *which variation is noise within an identity, and which is evidence of a different identity?* The data alone do not settle it. A change in lighting is irrelevant to recognising a face and decisive in recognising a time of day. The same pixels carry identity for one task and nuisance for another. Choosing what counts as within-class variation is a modelling decision, made by the person who defines the classes.

Choosing the operating point is also a decision, not a calculation. The midpoint of the slider equalises the two errors, but nothing makes equal errors correct. A screening test for a serious disease should accept false positives to avoid missing cases. A spam filter should do the reverse. A generative model writing fiction can afford lower precision than one summarising medical records. The relative cost of the two errors fixes the right setting; the overlap of the classes fixes what any setting can achieve.

The three settings also differ in where the difficulty lies. A test makes the decision once, along one dimension, between two hypotheses. A classifier makes it across many features and classes, and must learn the features as well as the threshold. A generator must reproduce the decision: it has to carry the variation forward, not merely tolerate it, while staying inside the boundary. Its errors appear not as individual misclassifications but as a mismatch between whole distributions, which is why they are harder to see and to measure.

## Coda: forms and family resemblance

The problem is older than statistics. Plato's account of Forms separates identity from difference: the Form is what every particular shares, and the particulars are its varied, imperfect copies. On that view, a classifier recognises the Form in its copies, and a generator must produce new copies that are recognisably of the Form without all being the same copy.

Wittgenstein's notion of [family resemblance](https://plato.stanford.edu/entries/wittgenstein/) challenges the premise. Many concepts, he argued, have no single feature common to all members, only overlapping similarities, as among the members of a family or the activities we call games. For such concepts there is no sharp boundary to find. In the vocabulary of this article, family resemblance is the Bayes error of concepts: overlap that no threshold removes, because it belongs to the categories themselves rather than to the method used to draw them.

That is the shared lesson of the three concepts. The errors cannot be wished away by a better threshold, a stricter classifier, or a cooler temperature. They can be exchanged, and they can be reduced by a representation that separates what matters from what does not. Deciding which is which remains the work.

The catalogue module [Identity and Difference](../../modules/identity-and-difference/) proves the central claim step by step: when two classes share probability mass, every boundary between them errs, and the smallest achievable error equals the shared mass. It also sets out what the claim does not imply, including two corrections to this article: a representation computed from the same observations cannot reduce the overlap, and family resemblance concerns the structure within a concept rather than the overlap between concepts.
