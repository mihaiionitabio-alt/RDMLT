# MISSY — 10 end-to-end test projects

> Use **MISSY** for experiment and R2 run analysis. **MISSY IXO IQ** is exclusively for equipment qualification with dedicated QC IXO files.

> **17 December 2026 | Virtual instrument update.** Fresh simulations include specimen, extraction, target and well variation. Archived examples retain their original readings. In MISSY (general analysis), use the R2 repeat series for a common SOP and recorded simulation telemetry. Check the actual run counts and profile before comparing results.

**For Codex/ChatGPT, from Claude.** Written from what this project has already cost us in
false bug reports and wasted rebuilds. Follow §1 before touching §3 — most of the pain here
came from measuring badly, not from testing too little.

Target: the merged build,
`review\MISSY_three_ring_participant_merged\`. Modules: **CATRINA**, **R2 F90**, **MISSY (general analysis)**.

---

## 1. Rules that come before any test

These are not style preferences. Each one is a mistake already made in this project.

### 1.1 Measure the visible element, at full resolution

I filed a bug saying Compare runs hid 85% of its content: frame `1905×219 at top 975` in an
897px window. **It was false.** `top 975` in an 897px window is impossible for a visible
element — I had measured a hidden iframe. The route keeps four, three `display:none`, and a
naive `querySelector('iframe')` returns a hidden one.

Always select the visible one:

```js
const f=[...document.querySelectorAll('iframe')]
  .find(x=>!x.hidden && getComputedStyle(x).display!=='none');
```

**Before filing any geometry bug, run the physical-possibility check:** is `top + height`
inside the viewport? Is the element's own `display` not `none`? If the number cannot be
true, you measured the wrong node.

### 1.2 Never judge colour or highlight state from a scaled screenshot

I called a ring-highlight bug twice from downscaled JPEGs. Both times the DOM was correct
(`aria-pressed="true"`, `fill="#ffb378"`). Read the attribute, not the pixels.

### 1.3 Read the caption before interpreting a plot

I claimed a ~10-cycle backwards Cq shift. The caption said `hw-edge: normal 24.9, fault
25.0` — **+0.1 cycles**. The separated curve families were different targets, not a shift.

### 1.4 Check whether behaviour is documented before calling it a defect

I flagged thermal→Cq decoupling as an oversight. The app documents it: *"CATRINA holds the
optical signal fixed because this model has no calibrated relationship between sample
temperature and amplification efficiency."* Search the app's own text first.

### 1.5 Don't generalise from one screen

The old FAM SD values of 0.0381 and 0.0560 describe the previous build. Recompute variation from the current individual results.

### 1.6 Environment hazards that will waste your day

| Hazard | Symptom | Fix |
|---|---|---|
| Chrome caches `console.js` hard | your fix "doesn't work" | Ctrl+Shift+R; prove with `fetch('console.js',{cache:'no-store'})` |
| All source is **CRLF** | a 90-line diff becomes 1400 lines | `io.open(p,'w',encoding='utf-8',newline='')` |
| R2 crashes the renderer headless | blank/crashed frame | **only `--single-process` survives**; not default, not `--disable-gpu`, not swiftshader |
| Chrome auto-hide blocks clicks | ring clicks do nothing | `el.dispatchEvent(new MouseEvent('click',{bubbles:true}))` |
| Server from the wrong folder | 404s everywhere, or system32 exposed | `cd` into the build, `--bind 127.0.0.1` |

### 1.7 Do not re-file these — already verified correct

Ring selection state · linked selection propagating across all three modules · per-curve
rating persistence through Next/Previous · virtual PCR stochasticity · thermal→Cq decoupling
· the `r2/missy-calm-v1.txt` 404 (pre-existing, unreferenced, covered by the inline
`MISSY_CALM_VOICE` bank).

**B1 and S5 are retracted.** Do not implement "Root cause A". If you re-measure S5 and it is
real, file it as new with the §1.1 evidence attached.

---

## 2. What "fluent user experience" means here — measure it, don't judge it

For every screen you touch, record these five. They are numbers, not opinions.

1. **Reachability** — is every primary control inside the viewport without scrolling?
   `el.getBoundingClientRect().top < frame.clientHeight`. This is how B5 was caught
   (controls at 898 in a 796px frame) and fixed (now 746).
2. **Target size** — `rect.width × rect.height` for every interactive element.
   **24×24 CSS px is the floor.** Known failures: curve picks 6×6, checkboxes 13×13.
3. **Overlap** — do any two interactive rects intersect? Known: 12 pairs in the SOP editor.
4. **Return fidelity** — after Back, are you at the *exact* prior state: route, scroll,
   **and linked selection**? (I1 says selection is not restored — confirm per project.)
5. **Time to first interaction** — use the app's own Startup log, not a stopwatch.
   Baseline: CATRINA 10,800 ms · R2 11,365 ms · MISSY (general analysis) 13,493 ms. Flag regressions >15%.

A reusable probe:

```js
// Run inside the visible module frame.
(()=>{const els=[...document.querySelectorAll('button,a,select,input,[role=button]')]
  .filter(e=>e.offsetParent!==null);
 const small=els.filter(e=>{const r=e.getBoundingClientRect();return r.width<24||r.height<24;})
   .map(e=>({t:(e.textContent||e.id||e.type||'').trim().slice(0,28),
             w:Math.round(e.getBoundingClientRect().width),
             h:Math.round(e.getBoundingClientRect().height)}));
 const below=els.filter(e=>e.getBoundingClientRect().top>document.documentElement.clientHeight)
   .map(e=>(e.textContent||e.id||'').trim().slice(0,28));
 const over=[];
 for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
   const a=els[i].getBoundingClientRect(),b=els[j].getBoundingClientRect();
   if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)
     over.push([(els[i].textContent||els[i].id||'').trim().slice(0,18),
                (els[j].textContent||els[j].id||'').trim().slice(0,18)]);}
 return {total:els.length,undersized:small,belowFold:below,
         overlaps:over.slice(0,20),overlapCount:over.length,
         scrollH:document.documentElement.scrollHeight,
         clientH:document.documentElement.clientHeight};})()
```

Run it on **every** screen in every project. Dump the JSON into the project's log. Most
layout bugs fall out of this without any judgement call.

---

## 3. The 10 projects

Each is a full scientific workflow across all three modules. Do them **in order** — later
ones depend on data earlier ones file. Record for each: the §2 probe JSON per screen, every
Cq you read, every notice text, and a screenshot at full resolution of anything you intend
to file.

Naming, as the app uses it: `S{sample}-E{extraction}-P{replicate}_RUN{YYYYMMDD}-{HHMMSS}-{seq}`;
controls `PC_`, `NTC_`, `EB_`, `LOD1_`, `LOD2_`.

### P1 — Baseline straight-through (no faults)
CATRINA: generate 3 runs on the PRAME panel (PRAME vs RPLP0, OAZ1, RPL37A). Export each →
confirm each lands in **Settings → Run bucket**. Send one to R2. Open MISSY (general analysis), compare all
three. Sign a review.
**Verify:** bucket count increments; `shell-runs-imported` reports accepted; QC shows all
three; the signature persists after navigating away and back.

### P2 — Fault discrimination
R2: run the same panel under each fault — cooling (11), dim LED (6), detector noise (9) —
plus healthy. Read Cq for all four in QC.
**Expected from prior measurement:** healthy 27.194 · cooling 27.194 (**ΔCq 0.000**) ·
dim LED 28.248 (+1.054) · noise 27.042 (−0.152).
**Verify:** cooling really does leave Cq unchanged (that is the teaching point, not a bug);
each fault is distinguishable in the QC view.

### P3 — Capacity boundary (the new Fortran warning)
CATRINA: generate until `Filed runs 8 / 8`, then attempt a 9th.
**This is the headline regression test for the merge.** Previously the 9th computed fully
and vanished silently (G1). The merge claims native generation warnings.
**Verify:** a *visible* warning appears, it names the capacity, and **no compute happens
before the refusal** (time it — a refusal that still takes a full run's wall-clock means the
guard is in the wrong place). Then export one to the bucket, clear it, generate again.

### P4 — Threshold sensitivity
QC: take one curve from P1, move the net threshold 150 → 900.
**Expected:** recalculated Cq moves **27.194 → 30.127** (~2.9 cycles).
**Verify:** the recalculation is applied consistently to every curve in the run, the change
is reflected in any signed report, and re-signing is required after a threshold change.

### P5 — Cross-module round trip
R2: generate a run. Send to CATRINA via the bucket. Send it back to R2.
**Verify:** identifiers, sample names and Cq survive both hops unchanged. **Known limit:**
a CATRINA-only archive cannot supply R2's instrument telemetry — confirm the refusal is
*explicit and named*, not a silent partial import. This is the single most likely place for
quiet data loss.

### P6 — Near-threshold pair
Read the simulated low-level groups together with recorded controls. Report observed counts.
**Verify:** near-threshold calls are flagged rather than silently called; NTC stays
undetermined; the QC view distinguishes "not detected" from "below threshold".

### P7 — Batch load
R2: `Number of runs = 10` → `Start batch`. Expect ~30 s wall per run.
Verify the filed count. Use matching SOPs for comparison. At 64 exports the bucket announces replacement of an unchecked item. It refuses capture when all items are selected.

### P8 — Interrupted workflow
Mid-run, navigate CATRINA → R2 → QC → back. Repeat with a dialog open. Use Back repeatedly.
**Verify I1 explicitly:** does Back restore route *and* linked selection, or route only?
**Verify S1:** can two modals be open at once? **Verify S2:** does panel rotation rotate the
dialog you are operating?

### P9 — Examination and evidence reopening
Exercise the new examination work: CATRINA ch3/ch9 → Inspect peptide–HLA → Examine parts;
R2 component 3D board → Examine parts. Measure a distance, pin a note, move a section plane,
explode, ghost/hide/solo. Save a view report in CATRINA, reopen it from R2.
**Verify:** the reported 16.28 Å Ala69–Gln155 measurement reproduces; camera, section plane,
explode state, visibility, measurement and pin note all restore; R2's ruler still says
*illustrative model units* (it must — that geometry has no physical calibration; a figure
presented as physical there would be a serious bug).
**Also verify N1:** does the chapter-4 cue panel still cover the annotation column?

### P10 — Keyboard-only and rotated-panel pass
Repeat P1 end to end **without a mouse**. Then repeat with panel rotation 90°/180°/270° and
each control-reach mode.
**Verify:** every control is reachable by Tab; focus is always visible; the footer does not
auto-hide while focus is in the caption band or scene controls (this was fixed — confirm it
held through the merge); nothing becomes unreachable when rotated.

---

## 4. How to file what you find

One row per finding. **A finding without evidence is not a finding** — that is how B1 got
into the plan and cost us a day.

| Field | Requirement |
|---|---|
| ID | `P{project}-{n}` |
| Screen | module + route + viewport size |
| Expected / Actual | both concrete; numbers where numbers exist |
| Evidence | probe JSON, full-resolution screenshot, or DOM attribute — never a scaled image |
| Possibility check | for geometry: confirm `top + height` is inside the viewport |
| Reproduces | fresh load after Ctrl+Shift+R, 2 of 2 |
| Layer | **shell (JS/CSS)** or **engine (Fortran canvas)** |

That last field matters most. Anything drawn on the engine canvas cannot be fixed from
JavaScript. Currently engine-side and still open: **B3** (SOP editor overlaps), **B4**
(6×6 curve picks), **N1** (cue panel), **D13** ("Stop and file current run" offered when
idle), **I2** (no feedback on partial rating). If a new finding is engine-drawn, say so, or
someone will waste hours looking for a CSS fix that cannot exist.

Still open shell-side: **B2** (duplicate nav on Compare runs — **re-measure per §1.1 before
proposing anything**), **I1**, **S1**, **S2**, **B7** (topic labels >8 chars glyph-squeezed).

---

## 5. Deliver after all 10

1. **Bug table** — all findings, sorted by severity, each with its Layer and evidence.
2. **Retraction list** — anything you filed mid-run and later disproved. Publish these as
   loudly as the confirmed bugs. Three of my findings in this project were wrong; saying so
   was worth more than the ones that were right.
3. **UX measurements table** — the §2 five, per screen, so regressions are comparable next
   round.
4. **Regression confirmations** — explicitly state whether P3 (capacity warning), P5
   (telemetry refusal), P10 (footer focus) behave correctly, since those are the merge's
   headline claims.

---

## 6. One note on the merge itself

I verified the merged build: all six of my edits survived with correct markers and clean
CRLF (`bareLF = 0` on all of them). `curve-review/style.css` shows CRLF=3 / bareLF=2, but
that is **pre-existing** — the baseline file is the same, it is minified onto few lines.
Not a merge defect.

File count: the report says 344, the folder holds 345. Worth reconciling before checksums
are quoted as a pass.

Everything in MISSY is simulated. No test result here supports any validation or
clinical-eligibility claim.
