# MISSY CATRINA — training set B: specificity, discrimination and screening

> Use **MISSY** for experiment and R2 run analysis. **MISSY IXO IQ** is exclusively for equipment qualification with dedicated QC IXO files.

> **17 December 2026 | Virtual instrument update.** Fresh simulations include specimen, extraction, target and well variation. Archived examples retain their original readings. In MISSY (general analysis), use the R2 repeat series for a common SOP and recorded simulation telemetry. Check the actual run counts and profile before comparing results.

Six further projects for new analysts, anchored to Pase et al., *Building a multi-product
TCR-T program for the treatment of mutant KRAS-driven malignancies*, Anocca AB,
**SITC26 poster 299** (VIDAR-1, EUCT 2024-513900-32-00 / NCT07145450).

**Read this first — it changes how you use the poster.** This is a TCR discovery and
engineering study: mass spectrometry, cell-based reporter assays, variant libraries,
allo-reactivity panels. Very little of it is qPCR, and far less than the brenetafusp paper
that anchors set A. Do **not** present it to trainees as a qPCR paper.

What it is instead is an unusually clean source of *specificity* problems — and specificity
is where set A is thinnest. Set A teaches measurement quality: thresholds, variance,
normalisation, controls, limits, instrument. Set B teaches the harder question underneath:
**are you measuring the thing you think you are measuring, and not its near neighbour?**

The anchor is one line in the poster:

> KRAS G12V (1-25) M T E Y K L V V V G **A** V G V G K S A L T I Q L I Q

Wild-type KRAS carries glycine at codon 12; G12V carries valine. At the DNA level that is a
**single base**. Everything in set B follows from the difficulty of telling two sequences
apart when they differ by one position — the hardest routine problem in qPCR, and one set A
never touches.

As before: CATRINA's data are simulated. The poster supplies context and decision structure
only. Nothing produced here validates an assay or supports a clinical or eligibility claim.

Each project: **objective · hook · setup · task · expected · how you know they got it ·
the mistake to watch for.**

---

## B1 — One base apart: allele-specific discrimination

**Objective.** Understand why distinguishing a point mutant from wild-type is a different
problem from measuring expression, and that the failure mode is quiet.

**Hook.** The poster's platform had to separate G12V from wild-type KRAS throughout — the
reporter assays were *"selective for G12V vs wild-type KRAS."* Selectivity was something they
had to demonstrate, not assume. The same is true of an allele-specific qPCR assay.

**Setup.** Model this with CATRINA's duplex as a mutant/wild-type pair rather than a
target/reference pair: `T_PRAME` stands in for the mutant assay, `R1_RPLP0` for the
wild-type assay, W1, FAM/VIC. `Samples 6`, `PCR replicates 3`, `Cycles 45`, `Seed 101`.

Set `Target baseline Cq 26.000` and `Reference baseline Cq 23.000` for a sample where
wild-type dominates — which is the realistic case, since a biopsy is mostly normal tissue.

**Task.** Compute ΔCq = mutant − wild-type per sample. Then model the failure: raise the
mutant baseline Cq stepwise and find the point at which the mutant call is no longer
distinguishable from the wild-type assay's own background.

**Expected.** With wild-type three cycles ahead, a mutant allele fraction of a few percent
sits close to where an imperfectly specific assay's wild-type cross-amplification would
appear. The two are **not distinguishable by Cq alone** — which is the entire point.

**How you know they got it.** Ask: *"Your mutant assay gives Cq 34 on a sample. Is the
mutation present?"* The correct answer is that you cannot say without knowing the assay's
wild-type cross-reactivity, measured on a confirmed wild-type sample at the same input. A
trainee who answers yes has not understood what they are holding.

**Mistake to watch for.** Treating a late Cq in the mutant channel as weak evidence of a
mutation. It is equally consistent with a tiny amount of wild-type leaking into a
not-quite-specific assay — and the sample is mostly wild-type, so there is a great deal of
it available to leak.

---

## B2 — Two gates, one decision: eligibility screening

**Objective.** Build a workflow where two independent assays feed one yes/no, and understand
what happens at each gate.

**Hook.** VIDAR-1 screens on both axes: *"Initial pre-screening for HLA status (from
peripheral blood) and KRAS status (from standard biopsy or approved ctDNA)."* Two
compartments, two sample types, two assays. A patient must pass both. And note the
alternative sources for KRAS — biopsy **or** ctDNA — which are not equivalent in sensitivity.

**Setup.** Two runs on one plate: a genotyping gate (`Samples 12`, `PCR replicates 2`) and a
mutation gate (`Samples 12`, `PCR replicates 3`). Full control set on both.

**Task.** Score each of 12 simulated patients at both gates and produce a single eligibility
table. Count how many fail at gate 1, at gate 2, and at both. Then re-run the mutation gate
at a near-threshold input to model a ctDNA sample rather than a biopsy, and see how many
calls change.

**Expected.** The two gates are independent, so overall pass rate is roughly the product of
the two — the cohort shrinks faster than trainees expect. Switching biopsy → ctDNA moves
borderline samples into *undetermined*, not into *negative*.

**How you know they got it.** They report three categories, not two: eligible, ineligible,
and **indeterminate pending a better sample**. The third is where real screening lives, and
a trainee who forces every patient into pass/fail is producing false confidence at the
exact point where a person's access to a trial is decided.

**Mistake to watch for.** Treating a ctDNA-negative result as a wild-type result. The poster
allows ctDNA as an alternative source; it does not claim the two sources are equally
sensitive. Absence of detection in plasma is not absence of mutation in tumour.

---

## B3 — Looking for something rare

**Objective.** Reason correctly about screening depth when the target is genuinely rare.

**Hook.** The poster quantifies rarity directly: G12V/A\*03:01-reactive clones are
*"relatively infrequent in naïve repertoires"*, reported per **100 million** naive cells, and
explains why — *"similarity between wild-type and mutant epitopes."* The thing that makes the
target rare is the same thing that makes it hard to distinguish. That is not a coincidence,
and it generalises.

**Exercise.** Inspect the simulated R2 six-repeat archive. Count detected and recorded traces by level and channel. Distinguish an acquired trace without a crossing from a missing record.

**Observed example.** Both low-level groups had 6/6 detections on each channel in the verified R2 replay. Treat 3/6 as a hypothetical comparison. One run cannot establish a detection limit or independent miss probability. In CATRINA a curve can finish before crossing, so a missing Cq can also reflect the end of the observation window.

---

## B4 — Fitted parameters inherit the uncertainty of the fit

**Objective.** Understand that a number produced by curve fitting is an estimate with error,
not a measurement.

**Hook.** The poster reports EC50 values throughout: parental TCR around **450 nM** median
sensitivity, a parental candidate at **100 nM**, evolved variants *"up to 3× more
sensitive."* Every one of those is a parameter fitted to a sigmoid dose-response curve. "3×
more sensitive" is a ratio of two fitted parameters — and carries both their uncertainties.

**Setup.** `Samples 8`, `PCR replicates 3`. Generate a run, then re-generate with
`Seed` changed while holding every other parameter constant.

**Task.** An amplification curve is also a sigmoid, and Cq is also a fitted parameter. Have
the trainee take the same nominal sample across runs and look at the spread in Cq — then
express a two-fold difference between two samples as a ratio, and propagate the replicate
SD into that ratio.

**Expected.** Report detected and recorded counts, then calculate mean Cq and sample SD within each sample, extraction and target. The pooled SD of the three-sample CATRINA workbench example was 0.101 cycles. Individual triplicates can have very different SDs. Shared additive specimen and extraction effects cancel for paired target minus reference measurements. Target-specific shifts remain.

For paired values, Var(T - R) = Var(T) + Var(R) - 2 Cov(T,R). Estimate uncertainty at the level of independent sampling. Display precision alone does not establish repeatability.

---

## B5 — Big screens produce false positives by construction

**Objective.** Reason about specificity screening and multiple testing.

**Hook.** The poster's numbers are ideal for this. A diversification library of **68,000
variants** was narrowed to **280** by sorting, then **30** characterised in depth. Separately,
candidates were screened against **86 HLA alleles** and against *"more than 400 predicted
potential cross-reactive hits."* A funnel with four orders of magnitude of attrition.

**Setup.** `Samples 12`, `PCR replicates 3`, full controls. Model a specificity panel: run
the same assay against many nominally negative samples.

**Task.** Count how many negatives give any signal at all, at any Cq. Then ask: if your assay
has a 1% false-positive rate per well and you screen 400 wells, how many positives do you
expect from nothing at all?

**Expected.** Four. And if your true hit rate is low, most of what you find will be false —
which is why the poster's funnel ends with only 30 candidates characterised *in depth*
rather than trusting the sort.

**How you know they got it.** They can explain why a confirmatory assay on a smaller set
beats a bigger primary screen, and why the poster's "no cross-reactivity detected across
>400 hits" is a stronger claim precisely because the panel was large and pre-specified.

**Mistake to watch for.** Treating a hit from a large screen as a result. It is a candidate.
The poster never calls a sorted variant a result — it re-tests.

---

## B6 — Two related species, far apart in abundance

**Objective.** Quantify one species in the presence of a much more abundant relative.

**Hook.** The clearest quantitative statement on the poster: both a 9mer and a 10mer KRAS
G12V epitope are presented, and *"the 10mer form is preferentially presented, at 20–100×
intensity than the 9mer."* Two closely related species from the same source, differing
roughly 20–100-fold — and the team chose to pursue the abundant one.

**Setup.** This is what the multiplex Cq penalty exists to model. Set `Multiplex pairs`,
`Multiplex Cq penalty 0.200`. Give the two assays baselines about 5–6 cycles apart
(2⁵ ≈ 32, within the stated 20–100× range): `Reference baseline Cq 23.000`,
`Target baseline Cq 28.500`.

**Task.** Quantify both in the same tube. Then run each singleplex and compare. Measure what
the multiplex penalty costs the **rare** species specifically.

**Expected.** A fixed Cq penalty is not a fixed proportional cost — it falls much harder on
the scarce target, which is closer to its own detection limit to begin with. The abundant
species consumes shared reagent early, and the rare one pays for it.

**How you know they got it.** Asked whether to multiplex, they answer *it depends on the
abundance ratio* — and can say that at 20–100× apart, the rare species may be better served
by a separate reaction, exactly as set A's duplex convention implies.

**Mistake to watch for.** Assuming multiplexing is free because the control looks fine. The
control is usually abundant. It is the rare target that pays, and it is the rare target you
were trying to measure.

---

## How set B relates to set A

| | Set A (brenetafusp) | Set B (KRAS TCR-T) |
|---|---|---|
| Teaches | measurement quality | specificity and screening |
| Core question | *is this number right?* | *is this the right thing?* |
| T1 / B1 | thresholds are decisions | one base apart |
| T2 / B4 | variance | fitted parameters carry it |
| T3 / B5 | cut-off fragility | big screens, false positives |
| T4 / B2 | controls, technique choice | two gates, one decision |
| T5 / B3 | reporting at low copy | screening depth for rare targets |
| T6 / B6 | instrument vs biology | competition between species |

**Run set A first.** B1 is meaningless to someone who has not internalised T1 — you cannot
reason about discriminating two alleles until you accept that Cq is produced by a choice.

Taken together the two sets give a trainee the two halves of the job: produce a number you
can defend, then establish that it refers to what you claim.

---

## Suggested combined schedule

| Week | Projects | Theme |
|---|---|---|
| 1 | T1, T2 | thresholds and variance |
| 2 | T3, T4 | normalisation and controls |
| 3 | T5, T6 | limits and instrument |
| 4 | B1, B2 | discrimination and eligibility |
| 5 | B3, B4 | rarity and fitted parameters |
| 6 | B5, B6 | screening and competition |
| 7 | Capstone | unseen run with a planted defect |

Capacity: CATRINA holds **8** filed runs, the Run bucket **64** outside the engine. B2 (two
gates × 12 samples), B3 and B5 all approach that ceiling — export to the bucket as you go.

---

**Sources.**
Pase L, Parrot T, Horta S, et al. *Building a multi-product TCR-T program for the treatment
of mutant KRAS-driven malignancies.* Anocca AB, SITC26 poster 299.
EUCT 2024-513900-32-00; NCT07145450.

Williams A, Friedman CF, Hamid O, et al. *Brenetafusp, a PRAME-targeting TCR bispecific, in
advanced solid tumors.* Nature Cancer, 10 December 2026. NCT04262466. (Set A.)
