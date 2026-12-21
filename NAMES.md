# MISSY module names

Effective 18 December 2026. Match the destination to the task.

| Menu name | Purpose |
| --- | --- |
| MISSY | Experiment analysis, SOP profiles, run summaries and charts |
| MISSY IXO IQ | Equipment qualification on supported 480-series qualification IXO files only |
| MISSY CATRINA | Teaching chapters, synthetic experiments and workbench |
| MISSY R2 F90 | Virtual instrument and simulation |

## Reading earlier notes

Through 17 December, some guides called general analysis “MISSY QC”. On 18 December the pass-38 release used that same label for equipment qualification. The release after pass 46 adopted MISSY IXO IQ. In historical instructions about demo analysis and run handoffs, choose MISSY. Keep the four equipment files in MISSY IXO IQ.

## Comparing results

The release after pass 46 also changed run totals to count primary sample targets. References remain visible in target results. A failed control still counts as a control failure. Compare the SOP name, version and digest in the results CSV together with the application build. R2 demos 25–28 now use SOP 1.4. Saved 1.2 and 1.3 profiles keep their original channel rules.

## Usage notes

- Open MISSY › Load files › Training examples to load 21 synthetic runs with their embedded review-only SOP or download the same RDMLt. Reopen this archive by itself in MISSY. The standard Results and Control panel use a separate training set. In Results by target, R01-S01 means run 01, sample 01. Subsample labels S01-01 to S01-03 identify the three technical replicates in well order. They do not establish three independent extractions.
- The synthetic timeline uses the original simulator dates and scales the training logs to approximately 97 minutes per run. Analysis and save events follow the run. These times are illustrative. Source timestamps in other files remain unchanged.
- For other RDMLt archives, MISSY reads analysis/missy.sop.json automatically when present. A stored result can be reviewed without a decision when the source or profile cannot be verified. Import an original instrument file separately from its matching exchange copy.
- The four equipment qualification demos belong to MISSY IXO IQ. Control panel exports reflect the device filter. CSV files can contain file names and device identifiers.
- In MISSY, Runs shows every outcome. Criteria can show everything or only entries that need action. The CSV and workbook assessment tables include assessment_scope. Match columns by header. Read that field separately from the result.
- An instrument name alone does not identify who generated results. An unattributed RDML file can therefore lose eligibility even if an earlier release accepted it. Check the original source and the selected profile before interpreting a refusal.
- Use printable ASCII for R2 and CATRINA profile identifiers. Accents and non-ASCII escapes can cause the profile to be refused. Stored numbers use 17 significant digits and scientific notation for precision. Keep the original file if you need to preserve its byte identity.
- MISSY keeps control-only entries out of the sample summary. Open Results by target to see the source roles, individual calls and matched rules. A control that has no matching rule may still require profile review.
- New CATRINA quality XML uses scientific notation for relativeIndex. A missing attribute means the value was unavailable. Keep earlier archives unchanged. Their rounded zeros cannot establish the exact original values.
