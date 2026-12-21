# Five simulated R2 and CATRINA handoffs

Extract the participant archive and open index.html. In Menu > Settings > Run bucket, select a project and choose Review in CATRINA. Check the sample roles and apply. Return to the bucket and choose Return original to R2. Reopen the bucket, choose Open in MISSY analysis and confirm replacement of the current MISSY analysis workspace. Save previous work first. Selecting another project keeps your place in each until you reload.

Each project starts with a recorded native Fortran R2 simulation. CATRINA reviews the data and returns the original instrument archive. The console verifies every byte before the return and checks the archive digest before each transfer. Local role edits are confined to CATRINA. A standalone CATRINA export lacks the R2 instrument record and cannot replace the original.

MISSY receives the original rdml_data.xml and the project-specific sidecar SOP, then checks the run ID and the normalized profile hash. For manual use in the companion archive, load the .rdml file in MISSY, select Read, then open its matching .sop.json in SOP. Use the named sidecar instead of the earlier default profile embedded in the preserved source. The simulations share a control scheme so that the comparison remains meaningful. They are review-only exercises.

## Reading the results

Select Results by target. Use DNA-target, extraction S1-E1, wells A01 through A03. Compare like extractions, not the two channels. For the controls, inspect PC, NTC, EB and both LOD rows separately. Missing Cq is never zero. A late value on an LOD control can still satisfy the profile's detection requirement. No additional clinical threshold is implied.

| Project | Source | First extraction mean Cq | SD | Exercise |
|---|---|---:|---:|---|
| P11 Reference | Native-1 | 24.95 | 0.02 | Check the two blanks have no detections. Locate LOD1 and LOD2 at 36.34 and 36.10. |
| P12 Dim LED | Native-2 | 26.32 | 0.03 | Compare the +1.37 cycle difference to P11 and check LOD1 and LOD2 separately. |
| P13 Detector noise | Native-3 | 25.04 | 0.37 | Compare dispersion to P11 even though the means differ by only 0.09 cycles. |
| P14 Cooling | Native-4 | unavailable | unavailable | Inspect Runs. The raw exchange has curves and no stored Cq. Expect Profile not applicable. Do not report a negative result or a zero shift. |
| P15 Independent repeat | Native-10 | 24.93 | 0.06 | Compare the second reference acquisition with P11. Confirm separate run identifiers before comparing the means. |

These observations apply only to the supplied simulations. Fault names come from the R2 scenario selected at generation. A numerical difference alone cannot identify its cause.

## Bibliography

- Lefever et al. (2009). RDML, structured language and reporting guidelines for real-time quantitative PCR data. https://pubmed.ncbi.nlm.nih.gov/19223324/
- MISSY R2 native Fortran simulator, local native_rdmlt.f90 and native_ui.f90. Source archives preserve the recorded scenario and export metadata.
- MISSY, local 10-project test protocol, fault discrimination and batch exercises. The table uses the newly generated files.

## Comparing newly captured runs

Export selected runs in R2 or CATRINA. In Menu > Settings > Run bucket, tick individual exports or use Select all, then Open selected in MISSY. The button lists how many runs will be opened. Save any active analysis work before confirming replacement. The handoff checks the archive members, requires a single common profile and rejects duplicate run IDs. If a batch is refused, select a smaller matching group.

CATRINA research simulations may carry stored Cq without a named instrument. MISSY keeps its applicability warning and displays a separate comparison of stored values by sample, target and well. Missing records and unavailable readings remain separate. Verify that matching sample IDs refer to the same material.

In R2 dual-channel exercises a sample can serve as a control on one target while the other target has a sample result. Read the channel name beside each Cq. The controls retain the SOP's original acceptance rules. The review does not add a late cutoff.
