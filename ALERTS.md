# MISSY alerts

Open **Alerts** in the upper-right corner to see events from connected workspaces. The panel covers the current page. Close returns to that page. Escape stops speech first if speech is active.

| Indicator | Meaning |
| --- | --- |
| W · Warning | Review the affected operation before relying on its output. |
| C · Caution | Inspect a condition or correct an input. |
| A · Advisory | Context or a receipt. Silent. |
| E · Emergency | Reserved. This build has no confirmed workspace-wide loss detector. |

The alert list shows active conditions first. Select a row to read its source, counts and checklist. Use the workspace filters or search by title or identifier. The summary remains global. Acknowledgment records that you saw an alert. Checkboxes track your actions. Neither changes a result, clears a condition or changes an SOP.

Where available, **Show evidence** returns to the current source, and **Recheck** asks the source to report its current decision. A new review set or import can supersede an earlier one. **History** retains recently ended events for this session. Ended means the alert no longer applies to the current view or operation. It does not certify the old data. Keep named receipts with their source files. **Save log** exports the alert codes, counts, times and checklist state as JSON.

- **MISSY** shows analysis status for the selected experiment set. Always verify its active SOP. A missing, incompatible or rejected assessment cannot establish acceptance.
- **MISSY IXO IQ** handles equipment qualification. **Open Why Review?** shows evidence within the equipment workspace. The shared alert log does not include equipment file names, identifiers or raw records.
- **MISSY R2 F90** reports import problems, profile storage issues, simulated bias settings and automatic transfer failures.
- **MISSY CATRINA** reports rejected settings, incomplete imports, insufficient history capacity and automatic archive problems. Select a rejected field again to edit it.

The workspace connection labels indicate which producers initialized. They do not monitor physical devices. An empty queue does not prove a successful run. Opening a standalone page starts a separate alert session.

Alert audio starts off unless previously enabled on this origin. Use **Audio** in the panel or **Alert audio** under Settings. **Silence 2 min** stops the current alert sound and temporarily mutes new signals. It does not stop narration. Display cycles between normal, glare and dim themes.

This local research and training interface has no clinical, safety or equipment certification. It does not control hardware.

## Find an alert

Choose a workspace, search by rule or title, and select a severity or Unseen. Reset filters returns to all active alerts. Sort by severity and category, newest first, or workspace. Select an alert to see its evidence. Review chart evidence alongside another series when available, then use Back to alerts. Accept or Reject applies only to the relevance of that signal.

History includes ended alerts. Save log exports session activity. Audio, preview, timed silence and display modes remain in the toolbar.

## Review file alerts and exported results

Files includes IQ staging refusals and unreadable archives, alongside file evidence, transfers and data coverage. The FILE light identifies file problems. DATA GAP identifies coverage issues. Acknowledgment records review without clearing the underlying issue.

In MISSY analysis, run totals include primary targets and references. The breakdown separates them so a detected reference cannot be mistaken for a positive primary target. Review the Source role and SOP rule separately. Undeclared means the input provided no explicit role. The SOP export includes the software version independently of the profile identity.

## Display and results in OI15.03

Display cycles through normal, glare and dim. The panel and corner indicator follow the selected palette. Open Alerts for chart evidence, Control panel for the charts and File integrity for file checks. The Results page keeps the five summary counts, review scope and table. The SOP-06 screening profile uses the original taxon reference wording for HMG and LEC.

## Evidence and file checks in OI15.04

AN-132 compares an IXO file’s stored checksum with the checksum calculated over the loaded object stream. The cause of any difference is unknown. The source SHA-256 identifies the bytes read and can be compared with a separately retained original. A report timestamp alone cannot demonstrate an edit to measurements. The SOP independently determines what a failed check means for the run.

The panel lists the affected runs and individual rule observations. Open the corresponding File integrity item to compare checksums. The JSON log retains aggregate counts and marks ended records separately. It omits sample names, file names and raw values. The Results cards still show run and action totals. A profile that has not been selected cannot fail an applicability check.

## Page downloads

Open **Downloads** in the footer, or in a chart comparison. The panel captures the current page and selection when it opens. Use PNG for an image, SVG for vector graphics where available, and CSV for data. **Download all images and tables** saves the captured items in one ZIP. Read its manifest to check the scope and any skipped items. Close and reopen Downloads to refresh a capture.

A native canvas is a raster image, so its SVG contains a PNG. A CSV labelled as image metadata describes the picture and does not provide measurements. A displayed-rows export includes only the table rows rendered on the page. The MISSY Results exporter includes all filtered rows across pages. Masked views with pixels that cannot be safely anonymised can omit image formats. Keep exported data and screenshots in an appropriate location.

To save the entire website, open **Menu** and select the download arrow at the bottom right. The browser verifies the release files and prepares a ZIP. Extract it and run python Start-MISSY.py with Python 3.8 or later. Open http://127.0.0.1:8027/console.html. Your uploads, browser storage and session history stay outside this archive.

## Tones, suppression and the log

A Warning or Emergency tone repeats until the alert is acknowledged: 4 seconds after the previous clip ends, the highest level still owed plays again. Lower levels are not repeated while a higher one is owed. Audio off ends the sound. **Silence 2 min** holds it for two minutes, after which unacknowledged alerts sound again. Alerts that are suppressed do not sound. Advisory is silent. The corner chip stays outlined while a tone can still be heard.

**Recorded deviation for Caution.** NASA-STD-3001 Volume 2, table 10.3-1, has a tone repeat until it is terminated. MISSY repeats a Caution tone three times after the first and then stops. In a desk-side tool a Caution that never stops leads operators to turn audio off, and an operator with audio off also misses Warnings. The alert itself stays active and unacknowledged.

Turning an alarm off, or raising a sensitivity floor, is a **suppression**: the sound, the header alarm border and the "new" jump are withheld, while the condition is still monitored, recorded and counted. MISSY implements no inhibit, because nothing here ever stops monitoring. While anything is suppressed, a header button states how much and opens Advanced settings, which lists each suppressed scope with the time it was last set.

On the wheel each severity also has the shape used by the list badge: circle for Advisory, square for Caution, octagon for Warning, double-bordered square for Emergency. Human-factors standards were used as design guidance only. They do not make MISSY flight-qualified, certified or validated.

**Ended** records carry the reason. "Source disconnected; the condition was not reported clear" means the workspace closed while the alert was active.

**Save log** writes version 2. Each record has `state` and `endedBy`: `condition-cleared` (the source reported the condition false for its current view), `source-disconnected`, `superseded` (a newer record replaced it) or `null` while active. `unacknowledgedAtEnd: true` marks a Warning or Emergency that ended without acknowledgment. `annunciation: {state: "suppressed", scope}` replaces the version 1 `alarm` field and reflects the settings at the time of saving. `alarmSettingChanges` lists `{at, scope, from, to}` for every change in this session, so a record can be placed before or after a suppression.
