# MISSY CATRINA — six training projects for new analysts

> Use **MISSY** for experiment and R2 run analysis. **MISSY IXO IQ** is exclusively for equipment qualification with dedicated QC IXO files.

> **17 December 2026 | Virtual instrument update.** Fresh simulations include specimen, extraction, target and well variation. Archived examples retain their original readings. In MISSY (general analysis), use the R2 repeat series for a common SOP and recorded simulation telemetry. Check the actual run counts and profile before comparing results.

A progressive curriculum. Each project teaches one judgement a qPCR analyst has to make
alone, practised on CATRINA's simulated data, with the decision structure taken from a real
PRAME trial: Williams et al., *Brenetafusp, a PRAME-targeting TCR bispecific, in advanced
solid tumors*, **Nature Cancer**, 10 December 2026 (NCT04262466).

**Why that paper.** It targets the same antigen as CATRINA's panel — brenetafusp is an
ImmTAC against the HLA-A*02:01-restricted PRAME peptide **SLLQHLIGL** — so the trainee is
practising on the assay the chapter already models. More useful still, the trial is full of
threshold decisions made explicitly, which is exactly what new analysts get wrong.

**Read this before using any of it.** CATRINA's data are simulated. The trial's numbers
supply *context and decision structure only*. Nothing a trainee produces here validates an
assay or supports any clinical or eligibility claim, and trainees must be told this on day
one, not in a footnote — the habit of separating a model's output from a measurement is
itself part of the training.

Each project: **objective · the real-world hook · setup · task · expected · how you know
they got it · the mistake to watch for.**

---

## T1 — The threshold is a decision, and it is yours

**Objective.** Understand that Cq is not read off the instrument; it is produced by a
choice the analyst makes.

**Hook.** The trial called a tumour PRAME-positive on *specific nuclear staining at any
intensity in ≥1% of viable tumour cells*, and excluded ctDNA variants *not exceeding 0.3%*
allele frequency. Both are continuous measurements turned binary by a declared cut-off. Who
chose 1%? Who chose 0.3%? Those numbers are policy, not nature.

**Setup.** One run, standard panel, `Samples 4`, `PCR replicates 3`, `Cycles 45`,
`Seed 101`, `Fault scenario 0`.

**Task.** Analyse at `Net threshold 150`. Record every Cq. Re-analyse the identical curves
at `900`. Record again. Compute the difference per well.

**Expected.** The same curve reads **27.194 at 150 and 30.127 at 900** — a **2.9-cycle**
shift with not one data point changed. At roughly one cycle per doubling that is a ~7-fold
apparent difference in input, manufactured entirely by a setting.

**How you know they got it.** Ask: *"Which of those two numbers is correct?"* The right
answer is that neither is, on its own — a Cq is only meaningful with its threshold declared,
and the comparison is only valid if both samples were analysed under the same one. A trainee
who picks one and defends it has not got it yet.

Then ask the follow-up that matters: *does ΔCq survive the change?* If target and reference
move together, the ratio is robust and the threshold argument is cosmetic. If they move
differently, the threshold is changing the result and belongs in the SOP, locked.

**Mistake to watch for.** Treating the software default as the truth. It is a default.

---

## T2 — Replicates: variance is data, not noise to be tidied away

**Objective.** Read a replicate set honestly, and know when to invalidate.

**Hook.** The trial reported CRS in 52% of patients and distinguished carefully between
transient grade 3–4 lymphopenia that returned to baseline before the next dose and events
with clinical sequelae. Same measurement, different meaning, resolved by looking at the
spread and the time course rather than a single value.

**Setup.** `Samples 6`, `Extractions / sample 2`, `PCR replicates 3`,
`Max replicate SD 0.500`, `Minimum valid replicates 2`.

**Task.** For every sample compute the replicate mean and SD. Separate *extraction* variance
(between E1 and E2) from *PCR* variance (within replicates of one extraction). State which
dominates.

**Expected.** Report detected and recorded counts, then calculate mean Cq and sample SD within each sample, extraction and target. The pooled SD of the three-sample CATRINA workbench example was 0.101 cycles. Individual triplicates can have very different SDs. Shared additive specimen and extraction effects cancel for paired target minus reference measurements. Target-specific shifts remain.

**How you know they got it.** They can say which source of variance a repeat experiment
would actually reduce. Re-running the PCR on the same extract addresses the small term;
re-extracting addresses the larger one. A trainee who proposes more PCR replicates to fix
an extraction problem has missed it.

**Mistake to watch for.** Dropping the outlying replicate to get under the SD limit. That is
the single most common integrity failure in routine qPCR. The rule is declared in advance
(`Max replicate SD 0.500`, `Minimum valid replicates 2`) and applied blind — deciding after
seeing which replicate is inconvenient is not analysis.

---

## T3 — Composite reference scores, and the trap of the median split

**Objective.** Build a multi-gene normaliser, and understand why the cut-off you apply to it
is the weakest part of the result.

**Hook.** The trial's T cell fitness score is the **mean log₂ expression of TESPA1, CD28 and
GPR183** in baseline whole blood, with patients split at the **median**. High TCF gave median
OS of **28.7 vs 9.4 months, HR 0.27**. A striking result — resting on a cut-off defined by
whichever patients happened to be enrolled.

**Setup.** Three duplexes, PRAME held constant, one candidate reference each (RPLP0 / OAZ1 /
RPL37A). `Samples 8`, `PCR replicates 3`. Keep `Seed 101` so run noise is the only variable.

**Task.** Three parts.
1. Compute each reference's SD across samples. The most stable has the smallest spread.
2. Build a composite: the mean of the three log-transformed references per sample. Compare
   its SD with each single reference.
3. Split your samples at the median composite and compare the two groups. Then **re-split at
   the 40th and 60th percentiles** and compare again.

**Expected.** The composite is usually more stable than any single reference — that is the
case for using one. But the group difference will move, sometimes a lot, as the split point
moves a little.

**How you know they got it.** They can state what a median split actually means: it is
defined by the cohort, not by biology, so the same patient can be "high" in one study and
"low" in another. The honest report gives the cut-off, the n each side, and whether the
finding survives moving it.

**Mistake to watch for.** Reporting the split that gives the best separation. Searching
cut-offs and reporting the winner manufactures significance — and a trainee who does it here,
on simulated data where they can see the truth, learns it cheaply.

---

## T4 — Controls, contamination, and knowing when qPCR is the wrong tool

**Objective.** Run a full control set and interpret each failure mode. Then learn the harder
lesson: sometimes the right call is not to use this assay.

**Hook.** This is the best teaching line in the paper. PRAME expression was determined by
**IHC instead of RT-qPCR** — explicitly *"due to the poor RNA quality in FFPE tissue."* A
trial built around a PRAME assay chose not to measure PRAME by qPCR, because the sample type
could not support it. Technique selection is an analyst's judgement, not a given.

**Setup.** Full control set: `NTC / gene 1`, `Blank / gene 1`, `Positive / gene 1`,
`No-RT / gene 1`, plus `EB_`. `RT yield fraction 0.800`.

**Task.** Generate a clean run and record what each control does. Then raise
`DNA calibration factor` and `gDNA ng / reaction` to model genomic carryover and generate
again.

**Expected.** NTC and No-RT undetermined in the clean run. With carryover modelled, the
**No-RT control amplifies** — that is its entire purpose, separating RNA signal from gDNA
contamination.

**How you know they got it.** Give them four scenarios and ask what each means and what they
would do:
- NTC amplifies at Cq 38 → contamination or primer-dimer; check the melt, re-run, do not
  report
- No-RT amplifies near the sample Cq → gDNA carryover; the "expression" result is partly DNA
- PC fails but samples look fine → the run is uncontrolled; samples are not reportable even
  though they look plausible
- EB amplifies → contamination in extraction, not PCR; everything from that batch is suspect

Then the real question: *"Your sample is a 6-year-old FFPE block. Is RT-qPCR the right
assay?"* The trial's answer was no.

**Mistake to watch for.** Reporting samples from a run whose controls failed, because the
sample values "look reasonable". Plausibility is not control.

---

## T5 — Near the limit: detected, undetermined, and absent are three different things

**Objective.** Report at low copy number without overclaiming.

**Hook.** The trial reported ctDNA in tiers — *any* reduction 82%, *≥50%* 46%, *half-log*
33%, *clearance* 14% — and defined clearance as absence of detectable variants in a patient
who had them at baseline. Note what it does **not** say: that the tumour DNA is gone. Absence
of detection, stated as such.

**Exercise.** Inspect the simulated R2 six-repeat archive. Count detected and recorded traces by level and channel. Distinguish an acquired trace without a crossing from a missing record.

**Observed example.** Both low-level groups had 6/6 detections on each channel in the verified R2 replay. Treat 3/6 as a hypothetical comparison. One run cannot establish a detection limit or independent miss probability. In CATRINA a curve can finish before crossing, so a missing Cq can also reflect the end of the observation window.

**Mistake to watch for.** Averaging across replicates where some did not amplify, which
silently converts a detection-frequency question into a fabricated mean.

---

## T6 — Is this the biology or the instrument?

**Objective.** Before interpreting any result, rule out the machine — and know what Cq alone
cannot tell you.

**Hook.** The trial found **no association between response and PRAME expression level**:
responders had H-scores spanning **10 to 300**, the full range. A quantitative biomarker that
predicted presence but not magnitude of benefit. Measuring something precisely does not make
it the thing that matters.

**Setup.** Generate a healthy reference run in CATRINA (`Fault scenario 0`). Then work
through the fault scenarios.

**Task.** Compare each fault against the healthy baseline and decide, for each, whether an
analyst looking only at Cq would catch it.

**Expected — measured in this build.**

| Condition | Cq | Δ vs healthy | Would Cq alone catch it? |
|---|---|---|---|
| Healthy | 27.194 | — | — |
| Cooling lag | 27.194 | **0.000** | **No** |
| Dim LED | 28.248 | +1.054 | Probably |
| Detector noise | 27.042 | −0.152 | Marginal |
| `hw-edge` | 25.0 (from 24.9) | +0.1 | **No** |
| `hu-dye` | 34.0 (from 24.9) | +9.1 | Yes, obviously |

The table above records historical examples. New seeded runs may differ.

**The cooling row is the whole lesson.** A thermal fault that leaves Cq completely unchanged
is not a broken simulation — CATRINA holds the optical signal fixed because this model has no
calibrated relationship between sample temperature and amplification efficiency. The
consequence for the analyst is real and general: **Cq alone cannot exonerate the thermal
subsystem.** Read R2 block telemetry when available. Fluorescence alone cannot supply that history.

**How you know they got it.** Ask: *"Your Cq values look normal. Can you sign the run off?"*
The answer is not yet — normal Cq is consistent with a healthy instrument *and* with a
cooling fault. Check the telemetry.

**Mistake to watch for.** Assuming a big deviation means a big problem and a small one means
none. `hw-edge` at +0.1 cycles is nearly invisible and would quietly shift every result in
the run; `hu-dye` at +9.1 is unmissable and therefore far less dangerous. **Small
consistent biases are more hazardous than large obvious ones.**

---

## Assessment: the capstone

After T1–T6, give the trainee one run they have not seen, containing a deliberate problem —
a failed control, a replicate set over SD, a near-threshold call, or a small instrument bias.
Ask for a one-page report that states:

1. The threshold used, and why
2. Control status, each one, and whether the run is reportable at all
3. Per-sample ΔCq with replicate SD and n
4. Any sample invalidated, with the pre-declared rule that invalidated it
5. Whether instrument telemetry was checked
6. **What they cannot conclude from this run**

Point 6 is the one that distinguishes a trained analyst. The trial itself models it well: it
reports an 11% response rate and 54% disease control, and then says plainly that the sample
is small, the population heterogeneous and the follow-up short.

---

## Teaching order and timing

| Project | Teaches | Session |
|---|---|---|
| T1 | thresholds are decisions | 1 |
| T2 | variance, and when to invalidate | 1–2 |
| T3 | normalisation, cut-off fragility | 2 |
| T4 | controls, and technique selection | 3 |
| T5 | reporting at low copy number | 3 |
| T6 | instrument before biology | 4 |
| Capstone | all of it, plus stating limits | 4 |

T1 and T2 are the foundation — a trainee who has not internalised those will produce
confident, wrong numbers in every later project. T6 is deliberately last: it is the habit of
asking *is this real?* before asking *what does it mean?*, and it lands better once they have
spent three sessions producing results they believed.

---

## Running CATRINA

```
# Run from the extracted participant folder.
python -m http.server 8000 --bind 127.0.0.1
```

`http://127.0.0.1:8000/` → CATRINA → PRAME target expression / RNA.
`--bind 127.0.0.1` keeps it off the network. Ctrl+Shift+R after any rebuild.

Capacity while planning: CATRINA holds **8** filed runs, the Run bucket holds **64** outside
the engine. T3 (three duplexes) and T5 (six replicates) will approach that ceiling — export
to the bucket as you go.

**Source.** Williams A, Friedman CF, Hamid O, et al. Brenetafusp, a PRAME-targeting TCR
bispecific, in advanced solid tumors: results from dose-escalation cohorts of a phase 1/2
trial. *Nature Cancer*, 10 December 2026. Open access. NCT04262466.
