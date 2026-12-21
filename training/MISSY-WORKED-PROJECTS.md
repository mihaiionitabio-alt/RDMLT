# MISSY — six worked projects, plan to downloaded data

> Use **MISSY** for experiment and R2 run analysis. **MISSY IXO IQ** is exclusively for equipment qualification with dedicated QC IXO files.

> **17 December 2026 | Virtual instrument update.** Fresh simulations include specimen, extraction, target and well variation. Archived examples retain their original readings. In MISSY (general analysis), use the R2 repeat series for a common SOP and recorded simulation telemetry. Check the actual run counts and profile before comparing results.

Written the way you would actually run them: a question first, then a design, then the
panel values, the transfer, the QC, and the file you end up with. Every number given as
"expected" is one this build has actually produced, so a deviation means something changed.

The panel referred to throughout is **PRAME target expression / RNA** in CATRINA:
assays `T_PRAME`, `R1_RPLP0`, `R2_OAZ1`, `R3_RPL37A`; filters FAM, VIC, ROX, Cy5;
tubes W1–W4.

**Multiplexing convention used here: duplex.** One target plus one reference per tube. Five
genes become two duplexes and one simplex, not a 4-plex. Set `Multiplex pairs`, not
`All in one`.

Everything is simulated. None of this supports a validation or clinical-eligibility claim.

---

## P1 — PRAME expression screening across a sample cohort

**The question.** Across eight samples, which show PRAME expression clearly above the
reference, and is the call stable across extraction and PCR replicates?

### Plan
- Target `T_PRAME` (FAM), reference `R1_RPLP0` (VIC) — **one duplex**, W1
- 8 samples × 1 extraction × 3 PCR replicates = 24 reactions
- Controls per gene: PC, NTC, EB, No-RT → 8 more
- 45 cycles

### CATRINA setup
| Field | Value |
|---|---|
| Samples | `8` |
| Extractions / sample | `1` |
| PCR replicates | `3` |
| Cycles | `45` |
| Virtual runs | `1` |
| Seed | `101` |
| NTC / Blank / Positive / No-RT per gene | `1` each |
| Target baseline Cq | `26.000` |
| Reference baseline Cq | `23.000` |
| Net threshold | `150.000` |
| Max replicate SD | `0.500` |
| Minimum valid replicates | `2` |
| Fault scenario | `0` |
| Multiplex Cq penalty | `0.200` |

Click `Multiplex pairs`. Open `Plate map` and confirm the layout before generating — the
`Planned reactions` counter at the bottom should agree with your arithmetic. Check
`Reaction calculator` for volumes.

### Generate and transfer
`Generate runs`. Runs file as
`S1-E1-P1_RUN20261217-181500-01` and so on.

Export. The run appears in **Settings → Run bucket** with its byte count. From the bucket,
select the export and choose **Open selected in QC**. R2 requires its own instrument record.

### QC
Open MISSY → Results. For each sample read Cq(FAM) and Cq(VIC) and take
ΔCq = target − reference.

### Expected
Report detected and recorded counts, then calculate mean Cq and sample SD within each sample, extraction and target. The pooled SD of the three-sample CATRINA workbench example was 0.101 cycles. Individual triplicates can have very different SDs. Shared additive specimen and extraction effects cancel for paired target minus reference measurements. Target-specific shifts remain.

**P1 replay.** For the first seeded eight-sample duplex, S1 had PRAME 26.300 (SD 0.053) and RPLP0 23.493 (SD 0.039). The eight paired differences were 2.807, 4.096, 3.918, 5.958, 7.053, 7.475, 8.993 and 9.457 cycles. Target triplicate SD ranged from 0.017 to 0.170 cycles. These are replay examples.

- Any replicate set with SD > 0.500 is flagged; fewer than 2 valid replicates invalidates
  the sample
- Inspect control outcomes under the active SOP. A simulated control failure alone cannot identify its physical cause.

### Download
Keep the RDMLt and its embedded JSON. Save the profile for reproducibility. CATRINA fluorescence records do not supply R2 block telemetry.

---

## P2 — Choosing a reference gene

**The question.** Of RPLP0, OAZ1 and RPL37A, which is most stable across your samples and
therefore the right denominator for P1?

### Plan
Three duplexes, each PRAME + one candidate — **not one 4-plex**. The multiplex Cq penalty
applies per tube, so keeping the target constant across all three makes the comparison fair.

| Tube | Target | Reference | Filters |
|---|---|---|---|
| W1 | T_PRAME | R1_RPLP0 | FAM / VIC |
| W2 | T_PRAME | R2_OAZ1 | FAM / ROX |
| W3 | T_PRAME | R3_RPL37A | FAM / Cy5 |

6 samples × 1 extraction × 3 replicates × 3 tubes = 54 reactions, plus controls.

### Setup
As P1 but `Samples 6`, and add the two further references. Keep `Seed 101` so run-to-run
noise is the only thing that differs. Watch `Planned reactions` against the 384 ceiling.

### QC
For each candidate reference compute, across samples, the SD of its raw Cq. The most stable
reference has the smallest spread. Then compute ΔCq three ways and see which gives the
tightest separation between high and low PRAME samples.

### Expected
Compare paired differences across samples. Separate variation between specimens from repeatability within a sample. A fixed technical SD cannot rank reference stability.

### Download
Export all three runs. In QC these compare side by side, so one signed report can carry the
whole selection decision — that report is what justifies the choice in P1.

---

## P3 — Investigating a suspected instrument fault

**The question.** A run looks wrong. Is it the instrument, and which subsystem?

### Plan
Reproduce a known-good run, then force each fault and compare against it. This is the
workflow the two modules exist to support together: CATRINA gives the clean reference,
R2 F90 gives the instrument behaviour.

### Steps
1. In CATRINA, generate a healthy run (`Fault scenario 0`). Export → bucket.
2. Keep that export in the bucket. Generate the instrument examples separately in R2.
3. In R2, run the same panel under each fault: cooling, dim LED, detector noise.
4. Review each compatible SOP group separately in MISSY (general analysis). Compare the summaries across groups.

### Expected — these are measured, not estimates
| Condition | Cq | Δ vs healthy |
|---|---|---|
| Healthy | 27.194 | — |
| Cooling lag | 27.194 | **0.000** |
| Dim LED | 28.248 | +1.054 |
| Detector noise | 27.042 | −0.152 |

**Read the cooling row carefully.** A thermal fault that leaves Cq unchanged is not a
broken simulation — CATRINA holds the optical signal fixed because the model has no
calibrated relationship between sample temperature and amplification efficiency. The
diagnostic consequence is the real lesson: **Cq alone cannot exonerate the thermal
subsystem.** Inspect the R2 archive in the QC control panel. A fluorescence-only file cannot supply block temperatures.

### Download
Export the fault set as one comparison. This is the artefact to attach to a maintenance
record.

**Known limitation:** a CATRINA-only archive cannot supply R2's instrument telemetry. The bucket disables that transfer.

---

## P4 — Sensitivity near the limit of detection

**The question.** Where do calls stop being reliable?

### Plan
**Exercise.** Inspect the simulated R2 six-repeat archive. Count detected and recorded traces by level and channel. Distinguish an acquired trace without a crossing from a missing record.

**Observed example.** Both low-level groups had 6/6 detections on each channel in the verified R2 replay. Treat 3/6 as a hypothetical comparison. One run cannot establish a detection limit or independent miss probability. In CATRINA a curve can finish before crossing, so a missing Cq can also reflect the end of the observation window.

### Download
Keep all replicate records including missing calls.

---

## P5 — Two analysts, one dataset: a threshold policy disagreement

**The question.** How much of a call depends on analysis choices rather than the data?

### Plan
One run, analysed twice under different thresholds. This is the most under-appreciated
source of disagreement in qPCR, and MISSY makes it measurable.

### Steps
1. Generate one run in CATRINA. Export → bucket → **Download copy**, so both analysts work
   from an identical archive.
2. In QC, analyse at `Net threshold 150`.
3. Re-analyse the same curves at `900`.

### Expected
The same curve gives **Cq 27.194 at threshold 150 and 30.127 at 900** — a **2.9-cycle**
difference with no change in the data. At ~1 cycle per doubling that is roughly a
seven-fold apparent difference in input, produced entirely by an analysis setting.

Then check whether ΔCq survives it. If both target and reference shift together, the ratio
is robust and the disagreement is cosmetic; if they shift differently, the threshold choice
is changing the result and must be fixed in the SOP.

### Download
Export both analyses. Keep the `sample-roles.sop.json` from each — the SOP is the thing
that differed, and a report without it cannot be reproduced.

---

## P6 — Assembling a reproducible data package

**The question.** Someone must be able to repeat your work from the files alone.

### Plan
Not new data — a packaging exercise on P1–P5. The MISSY-specific point is that these three
things are separable and all three are needed.

### Steps
1. `Save JSON profile` for every panel state used. Without this the parameters are lost even
   though the data survives.
2. Export each RDMLt. Check its RDML core and embedded SOP. Inspect block telemetry only when the archive contains R2 instrument records.
3. In QC, sign each review. An unsigned analysis records no reviewer and no time.
4. Reopen each archive in its originating module and verify its run identity and profile in QC.
5. Record the seed, software version, settings and position in the simulated run history.

### What a complete package contains
| File | Why |
|---|---|
| JSON profile per panel state | the parameters |
| RDMLt per run | the data, roles and available telemetry |
| Signed QC review per analysis | who concluded what, and when |
| Threshold and SOP used | P5 shows this changes the answer by ~2.9 cycles |
| Seed and run position | supports replay with the same build and settings |

### The check that matters
Hand the package to someone else and have them reproduce one ΔCq. If they cannot, something
above is missing — and it is almost always the profile or the SOP, not the data.

---

## A note on capacity while you plan

CATRINA holds **8** filed runs, R2 holds **32**. The Run bucket holds **64** outside either
engine. P2 (three tubes) and P4 (six replicates) will approach CATRINA's limit: export to
the bucket as you go rather than discovering the ceiling mid-cohort. R2 batches are the
better route for anything above eight runs — `Number of runs = 10` → `Start batch` files ten
in roughly 30 s each.

---

## Running the site

```
# Run from the extracted participant folder.
python -m http.server 8000 --bind 127.0.0.1
```

Then `http://127.0.0.1:8000/`. `--bind 127.0.0.1` keeps it off the network. Ctrl+C stops it.
Ctrl+Shift+R after any rebuild — the shell script is cached hard.
