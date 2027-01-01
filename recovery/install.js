/* MISSY browser installer — no Python, no terminal, no extraction.
   Fetches and verifies the site into Cache Storage so it survives a closed
   browser, a reboot and a dropped link, and resumes at the point it stopped.

   Policy, and why:
     - files <= BIG start with a whole request. At 64 KiB or more they can resume.
     - files >  BIG are fetched in RANGE chunks. A range request forces identity
       encoding, so it costs more bytes, but a drop at 90% of a 28 MB document
       would otherwise throw all of it away. Resumability wins on a slow link.
*/
export const BIG = 2 * 1024 * 1024;
export const CHUNK = 1024 * 1024;
const scope = new URL('../',import.meta.url);
const CACHE = 'missy-site-v162-p10as:' + scope.pathname;
const PART = 'missy-part-v162-p10as:' + scope.pathname;
const META = 'missy-control-v162-p10as:' + scope.pathname;
const COMMIT = new URL('recovery/manifest.json',scope).href;
const VERSION = 'OI15.54-P10as';
// P10d and P10e have the same runtime paths. Do not confuse a partial
// Complete download with a usable prior runtime just because of its count.
const runtimeURLs = new Set(["ALERTS.md","NAMES.md","SHA256SUMS.json","Start-MISSY.py","THIRD-PARTY.md","VOICE.md","catrina/LICENSE","catrina/assets/anatomy-provenance.json","catrina/assets/systems-provenance.json","catrina/bibliography/bibliography.json","catrina/bibliography/catrina-additions.bib","catrina/bibliography/harvard-bibliography.txt","catrina/bibliography/index.html","catrina/bibliography/inherited-f90.bib","catrina/browser-host.js","catrina/build-info.json","catrina/demo-cards.css","catrina/demo-cards.js","catrina/examination.js","catrina/examples/PRAME-demo-1.rdmlt","catrina/examples/PRAME-demo-2.rdmlt","catrina/examples/PRAME-demo-3.rdmlt","catrina/examples/PRAME-demo-4.rdmlt","catrina/examples/PRAME-demo-5.rdmlt","catrina/examples/custom-matrix/NTC_asymmetric.json","catrina/examples/custom-matrix/NTC_asymmetric.rdmlt","catrina/examples/custom-matrix/asymmetric.json","catrina/examples/custom-matrix/asymmetric.rdmlt","catrina/examples/custom-matrix/loss_asymmetric.json","catrina/examples/custom-matrix/loss_asymmetric.rdmlt","catrina/examples/custom-matrix/low.json","catrina/examples/custom-matrix/low.rdmlt","catrina/examples/custom-matrix/measured-preset-a.json","catrina/examples/custom-matrix/measured-preset-b.json","catrina/examples/custom-matrix/network.json","catrina/examples/custom-matrix/network.rdmlt","catrina/examples/custom-matrix/preset_custom.json","catrina/examples/custom-matrix/preset_custom.rdmlt","catrina/examples/custom-matrix/preset_override.json","catrina/examples/custom-matrix/preset_override.rdmlt","catrina/examples/custom-matrix/seven-channel.json","catrina/examples/custom-matrix/zero.json","catrina/examples/custom-matrix/zero.rdmlt","catrina/examples/direct/arm0.rdmlt","catrina/examples/direct/arm1.rdmlt","catrina/examples/direct/arm2.rdmlt","catrina/examples/direct/arm3.rdmlt","catrina/examples/direct/catrina-detector-noise.rdmlt","catrina/examples/direct/catrina-dim-led.rdmlt","catrina/examples/direct/catrina-healthy.rdmlt","catrina/examples/direct/catrina-slow-cooling.rdmlt","catrina/examples/generic-sample-roles.sop.json","catrina/examples/matched-clean.optical.csv","catrina/examples/matched-spillover.optical.csv","catrina/examples/mixed_NTC_contamination_run_1.rdmlt","catrina/examples/mixed_NTC_contamination_run_2.rdmlt","catrina/examples/mixed_NTC_contamination_run_2_QC.zip","catrina/examples/mixed_channel_loss_run_1.rdmlt","catrina/examples/mixed_channel_loss_run_2.rdmlt","catrina/examples/mixed_channel_loss_run_2_QC.zip","catrina/examples/mixed_crosstalk_run_1.rdmlt","catrina/examples/mixed_crosstalk_run_2.rdmlt","catrina/examples/mixed_crosstalk_run_2_QC.zip","catrina/examples/mixed_panel_NTC_contamination.json","catrina/examples/mixed_panel_channel_loss.json","catrina/examples/mixed_panel_crosstalk.json","catrina/examples/mixed_panel_recipes.csv","catrina/examples/mixed_panel_research_QC.zip","catrina/examples/mixed_single_duplex_triplex_run_1.rdmlt","catrina/examples/mixed_single_duplex_triplex_run_2.rdmlt","catrina/examples/optical-stress/NTC.rdmlt","catrina/examples/optical-stress/NTC_asym.rdmlt","catrina/examples/optical-stress/above_025.rdmlt","catrina/examples/optical-stress/asym_sparse.rdmlt","catrina/examples/optical-stress/channel_loss.rdmlt","catrina/examples/optical-stress/fixture-truth.json","catrina/examples/optical-stress/loss_asym.rdmlt","catrina/examples/optical-stress/low_005.rdmlt","catrina/examples/optical-stress/low_010.rdmlt","catrina/examples/optical_clean_QC.zip","catrina/examples/optical_clean_run.rdmlt","catrina/examples/optical_detected_QC.zip","catrina/examples/optical_detected_run.rdmlt","catrina/examples/r17-mixed-panel.json","catrina/examples/training/MISSY-healthy.rdmlt","catrina/examples/training/MISSY-setB-B1-30-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B1-34-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B1-38-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B1-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B2a-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B2b-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B2c-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B4-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B5-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B6-RPLP0.rdmlt","catrina/examples/training/MISSY-setB-B6single-RPLP0.rdmlt","catrina/examples/training/MISSY-six.rdmlt","catrina/examples/training/MISSY-swap.rdmlt","catrina/examples/training/MISSY-training-T1-RPLP0.rdmlt","catrina/examples/training/MISSY-training-T2-RPLP0.rdmlt","catrina/examples/training/MISSY-training-T3-OAZ1.rdmlt","catrina/examples/training/MISSY-training-T3-RPL37A.rdmlt","catrina/examples/training/MISSY-training-T3-RPLP0.rdmlt","catrina/examples/training/MISSY-training-T4-RPLP0.rdmlt","catrina/examples/training/MISSY-training-case-capstone-RPLP0.rdmlt","catrina/examples/training/MISSY-training-case-noRT-RPLP0.rdmlt","catrina/index.html","catrina/licenses/Audio-notice.txt","catrina/licenses/BodyParts3D-NOTICE.txt","catrina/licenses/Molstar-MIT.txt","catrina/licenses/PhysiCell-BSD.txt","catrina/licenses/SimuCell3D-NOTICE.txt","catrina/licenses/Z-Anatomy-NOTICE.txt","catrina/licenses/fortran-toolchain.txt","catrina/licenses/gpl-3.0.txt","catrina/licenses/json-fortran-bsd-3-clause.txt","catrina/licenses/noto-cjk.txt","catrina/licenses/stdlib-mit.txt","catrina/literature/9PKV.cif","catrina/literature/fang-2022-figure-3.webp","catrina/literature/ribeiro-2024-figure-1.png","catrina/media/audio/ch01.mp3","catrina/media/audio/ch02.mp3","catrina/media/audio/ch03.mp3","catrina/media/audio/ch04.mp3","catrina/media/audio/ch05.mp3","catrina/media/audio/ch06.mp3","catrina/media/audio/ch07.mp3","catrina/media/audio/ch08.mp3","catrina/media/audio/ch09.mp3","catrina/media/chapter-cues-player.js","catrina/media/chapter-cues.js","catrina/media/cue-models.js","catrina/media/scene-cues/calibration.svg","catrina/media/scene-cues/construct.svg","catrina/media/scene-cues/controls.svg","catrina/media/scene-cues/cookbook.svg","catrina/media/scene-cues/crossing.svg","catrina/media/scene-cues/cutoff.svg","catrina/media/scene-cues/cycling.svg","catrina/media/scene-cues/drift.svg","catrina/media/scene-cues/efficiency.svg","catrina/media/scene-cues/expression.svg","catrina/media/scene-cues/genome.svg","catrina/media/scene-cues/growth.svg","catrina/media/scene-cues/inhibit.svg","catrina/media/scene-cues/late.svg","catrina/media/scene-cues/limits.svg","catrina/media/scene-cues/loss.svg","catrina/media/scene-cues/nort.svg","catrina/media/scene-cues/ntc.svg","catrina/media/scene-cues/overview.svg","catrina/media/scene-cues/persistence.svg","catrina/media/scene-cues/plan.svg","catrina/media/scene-cues/probe.svg","catrina/media/scene-cues/quality.svg","catrina/media/scene-cues/recipe.svg","catrina/media/scene-cues/recognition.svg","catrina/media/scene-cues/refs.svg","catrina/media/scene-cues/relative.svg","catrina/media/scene-cues/rt.svg","catrina/media/scene-cues/specimen.svg","catrina/media/scene-cues/tissue.svg","catrina/media/scene-cues/uses.svg","catrina/native-engine.js","catrina/native-web.js","catrina/native-web.wasm","catrina/previews/1.js","catrina/previews/1.svg","catrina/previews/10.js","catrina/previews/10.svg","catrina/previews/11.js","catrina/previews/11.svg","catrina/previews/12.js","catrina/previews/12.svg","catrina/previews/13.js","catrina/previews/13.svg","catrina/previews/14.js","catrina/previews/14.svg","catrina/previews/15.js","catrina/previews/15.svg","catrina/previews/16.js","catrina/previews/16.svg","catrina/previews/17.js","catrina/previews/17.svg","catrina/previews/18.js","catrina/previews/18.svg","catrina/previews/19.js","catrina/previews/19.svg","catrina/previews/2.js","catrina/previews/2.svg","catrina/previews/20.js","catrina/previews/20.svg","catrina/previews/21.js","catrina/previews/21.svg","catrina/previews/22.js","catrina/previews/22.svg","catrina/previews/23.js","catrina/previews/23.svg","catrina/previews/24.js","catrina/previews/24.svg","catrina/previews/25.js","catrina/previews/25.svg","catrina/previews/26.js","catrina/previews/26.svg","catrina/previews/27.js","catrina/previews/27.svg","catrina/previews/28.js","catrina/previews/28.svg","catrina/previews/29.js","catrina/previews/29.svg","catrina/previews/3.js","catrina/previews/3.svg","catrina/previews/30.js","catrina/previews/30.svg","catrina/previews/31.js","catrina/previews/31.svg","catrina/previews/32.js","catrina/previews/32.svg","catrina/previews/33.js","catrina/previews/33.svg","catrina/previews/34.js","catrina/previews/34.svg","catrina/previews/35.js","catrina/previews/35.svg","catrina/previews/36.js","catrina/previews/36.svg","catrina/previews/37.js","catrina/previews/37.svg","catrina/previews/38.js","catrina/previews/38.svg","catrina/previews/39.js","catrina/previews/39.svg","catrina/previews/4.js","catrina/previews/4.svg","catrina/previews/40.js","catrina/previews/40.svg","catrina/previews/41.js","catrina/previews/41.svg","catrina/previews/42.js","catrina/previews/42.svg","catrina/previews/43.js","catrina/previews/43.svg","catrina/previews/44.js","catrina/previews/44.svg","catrina/previews/45.js","catrina/previews/45.svg","catrina/previews/46.js","catrina/previews/46.svg","catrina/previews/47.js","catrina/previews/47.svg","catrina/previews/48.js","catrina/previews/48.svg","catrina/previews/49.js","catrina/previews/49.svg","catrina/previews/5.js","catrina/previews/5.svg","catrina/previews/50.js","catrina/previews/50.svg","catrina/previews/51.js","catrina/previews/51.svg","catrina/previews/52.js","catrina/previews/52.svg","catrina/previews/53.js","catrina/previews/53.svg","catrina/previews/54.js","catrina/previews/54.svg","catrina/previews/55.js","catrina/previews/55.svg","catrina/previews/56.js","catrina/previews/56.svg","catrina/previews/57.js","catrina/previews/57.svg","catrina/previews/58.js","catrina/previews/58.svg","catrina/previews/59.js","catrina/previews/59.svg","catrina/previews/6.js","catrina/previews/6.svg","catrina/previews/60.js","catrina/previews/60.svg","catrina/previews/61.js","catrina/previews/61.svg","catrina/previews/62.js","catrina/previews/62.svg","catrina/previews/7.js","catrina/previews/7.svg","catrina/previews/8.js","catrina/previews/8.svg","catrina/previews/9.js","catrina/previews/9.svg","catrina/previews/open-1.js","catrina/previews/open-10.js","catrina/previews/open-11.js","catrina/previews/open-12.js","catrina/previews/open-13.js","catrina/previews/open-14.js","catrina/previews/open-15.js","catrina/previews/open-16.js","catrina/previews/open-17.js","catrina/previews/open-18.js","catrina/previews/open-19.js","catrina/previews/open-2.js","catrina/previews/open-20.js","catrina/previews/open-21.js","catrina/previews/open-22.js","catrina/previews/open-23.js","catrina/previews/open-24.js","catrina/previews/open-25.js","catrina/previews/open-26.js","catrina/previews/open-27.js","catrina/previews/open-28.js","catrina/previews/open-29.js","catrina/previews/open-3.js","catrina/previews/open-30.js","catrina/previews/open-31.js","catrina/previews/open-32.js","catrina/previews/open-33.js","catrina/previews/open-34.js","catrina/previews/open-35.js","catrina/previews/open-36.js","catrina/previews/open-37.js","catrina/previews/open-38.js","catrina/previews/open-39.js","catrina/previews/open-4.js","catrina/previews/open-40.js","catrina/previews/open-41.js","catrina/previews/open-42.js","catrina/previews/open-43.js","catrina/previews/open-44.js","catrina/previews/open-45.js","catrina/previews/open-46.js","catrina/previews/open-47.js","catrina/previews/open-48.js","catrina/previews/open-49.js","catrina/previews/open-5.js","catrina/previews/open-50.js","catrina/previews/open-51.js","catrina/previews/open-52.js","catrina/previews/open-53.js","catrina/previews/open-54.js","catrina/previews/open-55.js","catrina/previews/open-56.js","catrina/previews/open-57.js","catrina/previews/open-58.js","catrina/previews/open-59.js","catrina/previews/open-6.js","catrina/previews/open-60.js","catrina/previews/open-61.js","catrina/previews/open-62.js","catrina/previews/open-7.js","catrina/previews/open-8.js","catrina/previews/open-9.js","catrina/reader/adapter.js","catrina/reader/missy-reader.html","catrina/reader/rdmlt-companion.js","catrina/reader/sample-roles.js","catrina/tests/schema/RDML_v1_3_REC.xsd","catrina/verification-results.json","catrina/wiki/3D-scientific-story.html","catrina/wiki/Curves-and-results.html","catrina/wiki/Custom-crosstalk.html","catrina/wiki/Cycling-protocol.html","catrina/wiki/Fault-scenarios.html","catrina/wiki/Getting-started.html","catrina/wiki/Home.html","catrina/wiki/Mixed-panel-validation.html","catrina/wiki/Multiplex-panel.html","catrina/wiki/Optical-controls.html","catrina/wiki/Optical-stress-validation.html","catrina/wiki/Plate-map.html","catrina/wiki/RDMLt-export.html","catrina/wiki/Reaction-calculator.html","catrina/wiki/References.html","catrina/wiki/Verification-and-limits.html","catrina/wiki/Virtual-PCR.html","catrina/wiki/Voice-commands.html","catrina/wiki/images/custom-matrix-editor.png","catrina/wiki/images/custom-matrix-live.png","catrina/wiki/images/custom-matrix-seven.png","catrina/wiki/images/fault-browser-10-QC-summary.png","catrina/wiki/images/fault-browser-10-complete-curves.png","catrina/wiki/images/fault-browser-16-QC-summary.png","catrina/wiki/images/fault-browser-16-complete-curves.png","catrina/wiki/images/fault-browser-4-QC-controls.png","catrina/wiki/images/optical-controls.png","catrina/wiki/images/optical-summary.png","catrina/wiki/images/r16-corrected-96-well-gapped-panel.png","catrina/wiki/images/r16-corrected-calculator-full-multiplex.png","catrina/wiki/images/r16-corrected-seven-assay-configuration.png","catrina/wiki/images/r17-mixed-final-all-curves-and-legend.png","catrina/wiki/images/r17-mixed-final-calculator-W7.png","catrina/wiki/images/r17-mixed-final-hover-sample-and-Cq.png","catrina/wiki/images/r17-mixed-final-plate-96.png","catrina/wiki/images/stress-NTC.png","catrina/wiki/images/stress-asymmetric.png","catrina/wiki/images/stress-channel-loss.png","console.html","console.js","curve-review/app.js","curve-review/index.html","curve-review/pack.json","curve-review/pilot-data.js","curve-review/protocol.html","curve-review/study.js","curve-review/style.css","index.html","investigations/analysis-steps.js","investigations/analysis.html","investigations/analysis.js","investigations/blind-assets/arm0.csv","investigations/blind-assets/arm0.rdml","investigations/blind-assets/arm1.csv","investigations/blind-assets/arm1.rdml","investigations/blind-assets/arm2.csv","investigations/blind-assets/arm2.rdml","investigations/blind-assets/arm3.csv","investigations/blind-assets/arm3.rdml","investigations/blind-assets/console-document.js","investigations/blind-assets/evidence.js","investigations/blind.html","investigations/blind.js","investigations/casebook.js","investigations/compare-runs.html","investigations/compare-runs.js","investigations/console-handoff.js","investigations/console-sections.html","investigations/console-sections.js","investigations/exports/catrina-detector-noise.rdml","investigations/exports/catrina-dim-led.rdml","investigations/exports/catrina-healthy.rdml","investigations/exports/catrina-slow-cooling.rdml","investigations/exports/fault-review-sop.json","investigations/exports/missy-stored-cq.csv","investigations/fault-readings.js","investigations/fault.html","investigations/index.html","investigations/missy-frames/01-upload.png","investigations/missy-frames/02-sop.png","investigations/missy-frames/03-console.png","investigations/missy-frames/03b-provenance.png","investigations/missy-frames/03c-console-graph.png","investigations/missy-frames/04-curves-cooling.png","investigations/missy-frames/04-curves-healthy.png","investigations/missy-frames/04-curves-led.png","investigations/missy-frames/04-curves-noise.png","investigations/missy-frames/05-endpoint.png","investigations/missy-frames/06-comparison.png","investigations/missy-frames/console-session.webm","investigations/missy-frames/cooling-catrina.png","investigations/missy-frames/cooling-r2.png","investigations/missy-frames/led-catrina.png","investigations/missy-frames/led-r2.png","investigations/missy-frames/noise-catrina.png","investigations/missy-frames/noise-r2.png","investigations/missy/index.html","investigations/module-runs.js","investigations/optical-detector.png","investigations/paired-inspector.js","investigations/two-core-view.png","launcher.js","lightcycler/LightCycler480_Instrument_QC_Verification_Improved.html","lightcycler/results-export.js","linked-curve.js","native-destinations.js","r2/LICENSE","r2/bibliography/bibliography.json","r2/bibliography/direct-use-evidence.json","r2/bibliography/harvard-bibliography.txt","r2/bibliography/index.html","r2/bibliography/ixo-bibliography.bib","r2/browser-host.js","r2/build-info.js","r2/build-info.json","r2/example-profile.json","r2/examples/01-normal.json","r2/examples/02-led-custom.json","r2/examples/03-droplets-samples.json","r2/examples/04-threshold-analysis.json","r2/examples/05-reference-variation.json","r2/examples/06-missing-readings.json","r2/examples/07-melt-edit-only.json","r2/examples/08-baseline-20-runs.json","r2/examples/09-asymmetric-matrix.json","r2/examples/10-asymmetric-matrix.rdmlt","r2/index.html","r2/licenses/fortran-toolchain.txt","r2/licenses/gpl-3.0.txt","r2/licenses/json-fortran-bsd-3-clause.txt","r2/licenses/noto-cjk.txt","r2/licenses/stdlib-mit.txt","r2/native-engine.js","r2/native-web.js","r2/native-web.wasm","r2/r2-examination.js","r2/simulation-recovery.js","r2/wiki/control-source.html","r2/wiki/curves.html","r2/wiki/images/contact-01.jpg","r2/wiki/images/contact-02.jpg","r2/wiki/images/curve-hover.png","r2/wiki/images/matrix.png","r2/wiki/images/part-01.png","r2/wiki/images/part-08.png","r2/wiki/images/part-15.png","r2/wiki/images/part-20.png","r2/wiki/images/part-29.png","r2/wiki/images/part-37.png","r2/wiki/index.html","r2/wiki/matrix.html","radial-layout.js","shared/MISSY-Caution.wav","shared/MISSY-Emergency.wav","shared/MISSY-Warning.wav","shared/alerts.css","shared/alerts.js","shared/browser-platform.js","shared/chapter-evidence/audit-fixture.js","shared/chapter-evidence/audit.css","shared/chapter-evidence/audit.html","shared/chapter-evidence/audit.js","shared/chapter-evidence/markers.html","shared/chapter-evidence/markers.js","shared/chapter-evidence/thermal.html","shared/chapter-evidence/thermal.js","shared/checkpoint.js","shared/console-footer.css","shared/console-footer.js","shared/console-native.js","shared/display.css","shared/document-back.js","shared/examination-models.js","shared/examination.js","shared/jobs/P11.sop.json","shared/jobs/P12.sop.json","shared/jobs/P13.sop.json","shared/jobs/P14.sop.json","shared/jobs/P15.sop.json","shared/jobs/README.md","shared/jobs/catalog.js","shared/lab-comparison/comparison.css","shared/lab-comparison/comparison.js","shared/lab-comparison/index.html","shared/lab-comparison/lab-engine.js","shared/lab-comparison/lab-rdml.js","shared/lab-comparison/r2_lab_comparison.f90","shared/measurements.js","shared/measurements.json","shared/native-footer.js","shared/page-exports.js","shared/qc-host.css","shared/qc-host.js","shared/qc/COPYING","shared/qc/NOTICE.txt","shared/qc/archive.js","shared/qc/charts.js","shared/qc/history-catalog.js","shared/qc/index.html","shared/qc/panel.css","shared/qc/panel.js","shared/qc/study.js","shared/tools/CATRINA/CMakeLists.txt","shared/tools/CATRINA/anatomy_mesh.f90","shared/tools/CATRINA/anatomy_systems.f90","shared/tools/CATRINA/build_wasm_modular.py","shared/tools/CATRINA/catrina_references.f90","shared/tools/CATRINA/cell_mesh.f90","shared/tools/CATRINA/history_archive.f90","shared/tools/CATRINA/literature_demos.f90","shared/tools/CATRINA/make_9pkv_backbone.py","shared/tools/CATRINA/native_io.f90","shared/tools/CATRINA/native_model.f90","shared/tools/CATRINA/native_molecule_view.f90","shared/tools/CATRINA/native_structure.f90","shared/tools/CATRINA/native_ui.f90","shared/tools/CATRINA/optical_qc.f90","shared/tools/CATRINA/package_digest.f90","shared/tools/CATRINA/pcr_md.f90","shared/tools/CATRINA/pmhc_9pkv.f90","shared/tools/CATRINA/prame_scene.f90","shared/tools/CATRINA/profile_codec.f90","shared/tools/CATRINA/r2_browser.f90","shared/tools/CATRINA/r2_font.f90","shared/tools/CATRINA/r2_framebuffer.f90","shared/tools/CATRINA/research_qc.f90","shared/tools/CATRINA/run_sidecars.f90","shared/tools/CATRINA/sensor_tables.f90","shared/tools/CATRINA/tests/cq_variation_check.f90","shared/tools/CATRINA/tests/profile_codec_check.f90","shared/tools/CATRINA/tests/ui_display_check.f90","shared/tools/CATRINA/tests/well_command_check.f90","shared/tools/CATRINA/therapy_io.f90","shared/tools/CATRINA/therapy_model.f90","shared/tools/CATRINA/wasm-product.json","shared/tools/R2/CMakeLists.txt","shared/tools/R2/build_wasm_modular.py","shared/tools/R2/json_fortran_browser_strings.f90","shared/tools/R2/native_anim.f90","shared/tools/R2/native_audio.f90","shared/tools/R2/native_audio_data.f90","shared/tools/R2/native_circuit.f90","shared/tools/R2/native_codec.f90","shared/tools/R2/native_io.f90","shared/tools/R2/native_model.f90","shared/tools/R2/native_parts.f90","shared/tools/R2/native_rdmlt.f90","shared/tools/R2/native_references.f90","shared/tools/R2/native_scenarios.f90","shared/tools/R2/native_schematic.f90","shared/tools/R2/native_structure.f90","shared/tools/R2/native_sys_gnu.f90","shared/tools/R2/native_sys_wasm.f90","shared/tools/R2/native_theatre.f90","shared/tools/R2/native_ui.f90","shared/tools/R2/profile_codec.f90","shared/tools/R2/r2_analysis.f90","shared/tools/R2/r2_browser.f90","shared/tools/R2/r2_chemistry.f90","shared/tools/R2/r2_font.f90","shared/tools/R2/r2_framebuffer.f90","shared/tools/R2/r2_math.f90","shared/tools/R2/r2_monitor.f90","shared/tools/R2/r2_oligo.f90","shared/tools/R2/r2_optics.f90","shared/tools/R2/r2_statistics.f90","shared/tools/R2/r2_thermal.f90","shared/tools/R2/stdlib_browser_stats.f90","shared/tools/R2/tests/archive_precision_check.f90","shared/tools/R2/tests/catalogue_audio_check.f90","shared/tools/R2/tests/poisson_bound.c","shared/tools/R2/tests/profile_codec_check.f90","shared/tools/R2/tests/ui_display_check.f90","shared/tools/R2/tests/variation_check.f90","shared/tools/R2/tests/voice_command_check.f90","shared/tools/R2/wasm-product.json","shared/tools/README.md","shared/tools/radial_layout.f90","shared/versions.json","shared/voice.js","shared/voice/APACHE-2.0.txt","shared/voice/UUID-LICENSE.md","shared/voice/capture.js","shared/voice/catalog.json","shared/voice/en-us-0.15.tar.gz","shared/voice/previews/1.wav","shared/voice/previews/10.wav","shared/voice/previews/100.wav","shared/voice/previews/101.wav","shared/voice/previews/102.wav","shared/voice/previews/103.wav","shared/voice/previews/104.wav","shared/voice/previews/105.wav","shared/voice/previews/106.wav","shared/voice/previews/107.wav","shared/voice/previews/108.wav","shared/voice/previews/109.wav","shared/voice/previews/11.wav","shared/voice/previews/110.wav","shared/voice/previews/111.wav","shared/voice/previews/112.wav","shared/voice/previews/113.wav","shared/voice/previews/114.wav","shared/voice/previews/115.wav","shared/voice/previews/116.wav","shared/voice/previews/117.wav","shared/voice/previews/118.wav","shared/voice/previews/119.wav","shared/voice/previews/12.wav","shared/voice/previews/120.wav","shared/voice/previews/121.wav","shared/voice/previews/122.wav","shared/voice/previews/123.wav","shared/voice/previews/124.wav","shared/voice/previews/125.wav","shared/voice/previews/126.wav","shared/voice/previews/127.wav","shared/voice/previews/128.wav","shared/voice/previews/129.wav","shared/voice/previews/13.wav","shared/voice/previews/130.wav","shared/voice/previews/131.wav","shared/voice/previews/132.wav","shared/voice/previews/133.wav","shared/voice/previews/134.wav","shared/voice/previews/135.wav","shared/voice/previews/136.wav","shared/voice/previews/137.wav","shared/voice/previews/138.wav","shared/voice/previews/139.wav","shared/voice/previews/14.wav","shared/voice/previews/140.wav","shared/voice/previews/141.wav","shared/voice/previews/142.wav","shared/voice/previews/143.wav","shared/voice/previews/144.wav","shared/voice/previews/145.wav","shared/voice/previews/146.wav","shared/voice/previews/147.wav","shared/voice/previews/148.wav","shared/voice/previews/149.wav","shared/voice/previews/15.wav","shared/voice/previews/150.wav","shared/voice/previews/151.wav","shared/voice/previews/152.wav","shared/voice/previews/153.wav","shared/voice/previews/154.wav","shared/voice/previews/155.wav","shared/voice/previews/156.wav","shared/voice/previews/157.wav","shared/voice/previews/158.wav","shared/voice/previews/159.wav","shared/voice/previews/16.wav","shared/voice/previews/160.wav","shared/voice/previews/161.wav","shared/voice/previews/162.wav","shared/voice/previews/163.wav","shared/voice/previews/164.wav","shared/voice/previews/165.wav","shared/voice/previews/166.wav","shared/voice/previews/167.wav","shared/voice/previews/168.wav","shared/voice/previews/169.wav","shared/voice/previews/17.wav","shared/voice/previews/170.wav","shared/voice/previews/171.wav","shared/voice/previews/172.wav","shared/voice/previews/173.wav","shared/voice/previews/174.wav","shared/voice/previews/175.wav","shared/voice/previews/176.wav","shared/voice/previews/177.wav","shared/voice/previews/178.wav","shared/voice/previews/179.wav","shared/voice/previews/18.wav","shared/voice/previews/180.wav","shared/voice/previews/181.wav","shared/voice/previews/182.wav","shared/voice/previews/183.wav","shared/voice/previews/184.wav","shared/voice/previews/185.wav","shared/voice/previews/186.wav","shared/voice/previews/187.wav","shared/voice/previews/188.wav","shared/voice/previews/189.wav","shared/voice/previews/19.wav","shared/voice/previews/190.wav","shared/voice/previews/191.wav","shared/voice/previews/192.wav","shared/voice/previews/193.wav","shared/voice/previews/194.wav","shared/voice/previews/195.wav","shared/voice/previews/196.wav","shared/voice/previews/197.wav","shared/voice/previews/198.wav","shared/voice/previews/199.wav","shared/voice/previews/2.wav","shared/voice/previews/20.wav","shared/voice/previews/200.wav","shared/voice/previews/201.wav","shared/voice/previews/202.wav","shared/voice/previews/203.wav","shared/voice/previews/204.wav","shared/voice/previews/205.wav","shared/voice/previews/206.wav","shared/voice/previews/207.wav","shared/voice/previews/208.wav","shared/voice/previews/209.wav","shared/voice/previews/21.wav","shared/voice/previews/210.wav","shared/voice/previews/211.wav","shared/voice/previews/212.wav","shared/voice/previews/213.wav","shared/voice/previews/214.wav","shared/voice/previews/215.wav","shared/voice/previews/216.wav","shared/voice/previews/217.wav","shared/voice/previews/218.wav","shared/voice/previews/219.wav","shared/voice/previews/22.wav","shared/voice/previews/220.wav","shared/voice/previews/221.wav","shared/voice/previews/222.wav","shared/voice/previews/223.wav","shared/voice/previews/224.wav","shared/voice/previews/225.wav","shared/voice/previews/226.wav","shared/voice/previews/227.wav","shared/voice/previews/228.wav","shared/voice/previews/229.wav","shared/voice/previews/23.wav","shared/voice/previews/230.wav","shared/voice/previews/231.wav","shared/voice/previews/232.wav","shared/voice/previews/233.wav","shared/voice/previews/234.wav","shared/voice/previews/235.wav","shared/voice/previews/236.wav","shared/voice/previews/237.wav","shared/voice/previews/238.wav","shared/voice/previews/239.wav","shared/voice/previews/24.wav","shared/voice/previews/240.wav","shared/voice/previews/241.wav","shared/voice/previews/242.wav","shared/voice/previews/243.wav","shared/voice/previews/244.wav","shared/voice/previews/245.wav","shared/voice/previews/246.wav","shared/voice/previews/247.wav","shared/voice/previews/248.wav","shared/voice/previews/249.wav","shared/voice/previews/25.wav","shared/voice/previews/250.wav","shared/voice/previews/251.wav","shared/voice/previews/252.wav","shared/voice/previews/253.wav","shared/voice/previews/254.wav","shared/voice/previews/255.wav","shared/voice/previews/256.wav","shared/voice/previews/257.wav","shared/voice/previews/258.wav","shared/voice/previews/259.wav","shared/voice/previews/26.wav","shared/voice/previews/260.wav","shared/voice/previews/261.wav","shared/voice/previews/262.wav","shared/voice/previews/263.wav","shared/voice/previews/264.wav","shared/voice/previews/265.wav","shared/voice/previews/266.wav","shared/voice/previews/267.wav","shared/voice/previews/268.wav","shared/voice/previews/269.wav","shared/voice/previews/27.wav","shared/voice/previews/270.wav","shared/voice/previews/271.wav","shared/voice/previews/272.wav","shared/voice/previews/273.wav","shared/voice/previews/274.wav","shared/voice/previews/275.wav","shared/voice/previews/276.wav","shared/voice/previews/277.wav","shared/voice/previews/278.wav","shared/voice/previews/279.wav","shared/voice/previews/28.wav","shared/voice/previews/280.wav","shared/voice/previews/281.wav","shared/voice/previews/282.wav","shared/voice/previews/283.wav","shared/voice/previews/284.wav","shared/voice/previews/285.wav","shared/voice/previews/286.wav","shared/voice/previews/287.wav","shared/voice/previews/288.wav","shared/voice/previews/289.wav","shared/voice/previews/29.wav","shared/voice/previews/290.wav","shared/voice/previews/291.wav","shared/voice/previews/292.wav","shared/voice/previews/293.wav","shared/voice/previews/294.wav","shared/voice/previews/295.wav","shared/voice/previews/296.wav","shared/voice/previews/297.wav","shared/voice/previews/298.wav","shared/voice/previews/299.wav","shared/voice/previews/3.wav","shared/voice/previews/30.wav","shared/voice/previews/300.wav","shared/voice/previews/301.wav","shared/voice/previews/302.wav","shared/voice/previews/303.wav","shared/voice/previews/304.wav","shared/voice/previews/305.wav","shared/voice/previews/306.wav","shared/voice/previews/307.wav","shared/voice/previews/308.wav","shared/voice/previews/309.wav","shared/voice/previews/31.wav","shared/voice/previews/310.wav","shared/voice/previews/311.wav","shared/voice/previews/312.wav","shared/voice/previews/313.wav","shared/voice/previews/314.wav","shared/voice/previews/315.wav","shared/voice/previews/316.wav","shared/voice/previews/317.wav","shared/voice/previews/318.wav","shared/voice/previews/319.wav","shared/voice/previews/32.wav","shared/voice/previews/320.wav","shared/voice/previews/321.wav","shared/voice/previews/322.wav","shared/voice/previews/323.wav","shared/voice/previews/324.wav","shared/voice/previews/325.wav","shared/voice/previews/326.wav","shared/voice/previews/327.wav","shared/voice/previews/328.wav","shared/voice/previews/329.wav","shared/voice/previews/33.wav","shared/voice/previews/330.wav","shared/voice/previews/331.wav","shared/voice/previews/332.wav","shared/voice/previews/333.wav","shared/voice/previews/334.wav","shared/voice/previews/335.wav","shared/voice/previews/336.wav","shared/voice/previews/337.wav","shared/voice/previews/338.wav","shared/voice/previews/339.wav","shared/voice/previews/34.wav","shared/voice/previews/340.wav","shared/voice/previews/341.wav","shared/voice/previews/342.wav","shared/voice/previews/343.wav","shared/voice/previews/344.wav","shared/voice/previews/345.wav","shared/voice/previews/346.wav","shared/voice/previews/347.wav","shared/voice/previews/348.wav","shared/voice/previews/349.wav","shared/voice/previews/35.wav","shared/voice/previews/350.wav","shared/voice/previews/351.wav","shared/voice/previews/352.wav","shared/voice/previews/353.wav","shared/voice/previews/354.wav","shared/voice/previews/355.wav","shared/voice/previews/356.wav","shared/voice/previews/357.wav","shared/voice/previews/358.wav","shared/voice/previews/359.wav","shared/voice/previews/36.wav","shared/voice/previews/360.wav","shared/voice/previews/361.wav","shared/voice/previews/362.wav","shared/voice/previews/363.wav","shared/voice/previews/364.wav","shared/voice/previews/365.wav","shared/voice/previews/366.wav","shared/voice/previews/367.wav","shared/voice/previews/368.wav","shared/voice/previews/369.wav","shared/voice/previews/37.wav","shared/voice/previews/370.wav","shared/voice/previews/371.wav","shared/voice/previews/372.wav","shared/voice/previews/373.wav","shared/voice/previews/374.wav","shared/voice/previews/375.wav","shared/voice/previews/376.wav","shared/voice/previews/377.wav","shared/voice/previews/378.wav","shared/voice/previews/379.wav","shared/voice/previews/38.wav","shared/voice/previews/380.wav","shared/voice/previews/381.wav","shared/voice/previews/382.wav","shared/voice/previews/383.wav","shared/voice/previews/384.wav","shared/voice/previews/385.wav","shared/voice/previews/386.wav","shared/voice/previews/387.wav","shared/voice/previews/388.wav","shared/voice/previews/389.wav","shared/voice/previews/39.wav","shared/voice/previews/390.wav","shared/voice/previews/391.wav","shared/voice/previews/392.wav","shared/voice/previews/393.wav","shared/voice/previews/394.wav","shared/voice/previews/4.wav","shared/voice/previews/40.wav","shared/voice/previews/41.wav","shared/voice/previews/42.wav","shared/voice/previews/43.wav","shared/voice/previews/44.wav","shared/voice/previews/45.wav","shared/voice/previews/46.wav","shared/voice/previews/47.wav","shared/voice/previews/48.wav","shared/voice/previews/49.wav","shared/voice/previews/5.wav","shared/voice/previews/50.wav","shared/voice/previews/51.wav","shared/voice/previews/52.wav","shared/voice/previews/53.wav","shared/voice/previews/54.wav","shared/voice/previews/55.wav","shared/voice/previews/56.wav","shared/voice/previews/57.wav","shared/voice/previews/58.wav","shared/voice/previews/59.wav","shared/voice/previews/6.wav","shared/voice/previews/60.wav","shared/voice/previews/61.wav","shared/voice/previews/62.wav","shared/voice/previews/63.wav","shared/voice/previews/64.wav","shared/voice/previews/65.wav","shared/voice/previews/66.wav","shared/voice/previews/67.wav","shared/voice/previews/68.wav","shared/voice/previews/69.wav","shared/voice/previews/7.wav","shared/voice/previews/70.wav","shared/voice/previews/71.wav","shared/voice/previews/72.wav","shared/voice/previews/73.wav","shared/voice/previews/74.wav","shared/voice/previews/75.wav","shared/voice/previews/76.wav","shared/voice/previews/77.wav","shared/voice/previews/78.wav","shared/voice/previews/79.wav","shared/voice/previews/8.wav","shared/voice/previews/80.wav","shared/voice/previews/81.wav","shared/voice/previews/82.wav","shared/voice/previews/83.wav","shared/voice/previews/84.wav","shared/voice/previews/85.wav","shared/voice/previews/86.wav","shared/voice/previews/87.wav","shared/voice/previews/88.wav","shared/voice/previews/89.wav","shared/voice/previews/9.wav","shared/voice/previews/90.wav","shared/voice/previews/91.wav","shared/voice/previews/92.wav","shared/voice/previews/93.wav","shared/voice/previews/94.wav","shared/voice/previews/95.wav","shared/voice/previews/96.wav","shared/voice/previews/97.wav","shared/voice/previews/98.wav","shared/voice/previews/99.wav","shared/voice/vosk.js","shared/workspace-transfer.js","shared/workspace.css","tests/iq_exports.py","training/MISSY-CATRINA-ANALYST-TRAINING.md","training/MISSY-CATRINA-TRAINING-SET-B.md","training/MISSY-TEST-PROTOCOL-10-PROJECTS.md","training/MISSY-WORKED-PROJECTS.md"].map(path=>new URL(path,scope).href));
async function coversRuntime(cache){
  const urls=new Set((await cache.keys()).map(req=>req.url));
  for(const key of runtimeURLs)if(!urls.has(key))return false;
  return true;
}
const RESCUE='missy-rescue-v162-p10as:'+scope.pathname;
const LAST='missy-site-v162-p10j:'+scope.pathname;
const EARLIER='missy-site-v162-p10i:'+scope.pathname;
async function receipt(meta,key=COMMIT){
  // A truncated primary inventory must not hide an intact second copy.
  for(const name of [META,RESCUE]){
    if(name===RESCUE&&!await caches.has(name))continue;
    const store=name===META?meta:await caches.open(name);
    const found=await store.match(key);
    if(!found)continue;
    try{
      const profile=found.headers.get('X-Missy-Profile');
      if(!['runtime','complete'].includes(profile))continue;
      const man=await found.clone().json();
      if(man.version!==VERSION || man.profiles.runtime.length!==runtimeURLs.size)continue;
      const paths=new Set(man.profiles[profile]);
      if(paths.size!==man.profiles[profile].length || !man.profiles.runtime.every(path=>paths.has(path)))continue;
      const urls=new Set(man.profiles.runtime.map(path=>new URL(path,scope).href));
      if(![...runtimeURLs].every(url=>urls.has(url)))continue;
      if(profile==='complete' && paths.size!==Object.keys(man.files).length)continue;
      if([...paths,...shell].every(path=>{
        const item=man.files[path];
        return Array.isArray(item)&&Number.isSafeInteger(item[0])&&item[0]>=0&&/^[a-f0-9]{64}$/.test(item[2]);
      }))return found;
    }catch{/* Try the independent receipt, then request an inventory. */}
  }
}
// Production OI15.09 used an origin-wide cache and a different runtime.
const classic='missy-site-v162';
const previous='missy-site-v162-p10z:'+scope.pathname;
const prior = ['missy-site-v162-p10ar:'+scope.pathname,'missy-site-v162-p10aq:'+scope.pathname,'missy-site-v162-p10ap:'+scope.pathname,'missy-site-v162-p10ao:'+scope.pathname,'missy-site-v162-p10an:'+scope.pathname,'missy-site-v162-p10am:'+scope.pathname,'missy-site-v162-p10al:'+scope.pathname,'missy-site-v162-p10ak:'+scope.pathname,'missy-site-v162-p10aj:'+scope.pathname,'missy-site-v162-p10ai:'+scope.pathname,'missy-site-v162-p10ah:'+scope.pathname,'missy-site-v162-p10ag:'+scope.pathname,'missy-site-v162-p10af:'+scope.pathname,'missy-site-v162-p10ae:'+scope.pathname,'missy-site-v162-p10ad:'+scope.pathname,'missy-site-v162-p10ac:'+scope.pathname,'missy-site-v162-p10ab:'+scope.pathname,'missy-site-v162-p10aa:'+scope.pathname,previous,'missy-site-v162-p10y:'+scope.pathname,'missy-site-v162-p10x:'+scope.pathname,'missy-site-v162-p10w:'+scope.pathname,'missy-site-v162-p10v:'+scope.pathname,'missy-site-v162-p10u:'+scope.pathname,'missy-site-v162-p10t:'+scope.pathname,'missy-site-v162-p10s:'+scope.pathname,'missy-site-v162-p10r:'+scope.pathname,'missy-site-v162-p10q:'+scope.pathname,'missy-site-v162-p10p:'+scope.pathname,'missy-site-v162-p10o:'+scope.pathname,'missy-site-v162-p10n:'+scope.pathname,'missy-site-v162-p10m:'+scope.pathname,'missy-site-v162-p10l:'+scope.pathname,'missy-site-v162-p10k:'+scope.pathname,LAST,EARLIER,'missy-site-v162-p10h:'+scope.pathname,'missy-site-v162-p10g:'+scope.pathname,'missy-site-v162-p10f:'+scope.pathname,'missy-site-v162-p10e','missy-site-v162-p10d',classic];
async function priorReady(name,cache){
  const paths=new Set(runtimeURLs);
  if(!name.startsWith('missy-site-v162-p10ar:')&&!name.startsWith('missy-site-v162-p10aq:')&&!name.startsWith('missy-site-v162-p10ap:')&&!name.startsWith('missy-site-v162-p10ao:')&&!name.startsWith('missy-site-v162-p10an:')&&!name.startsWith('missy-site-v162-p10am:'))for(const path of ["r2/native-web.js", "r2/native-web.wasm", "catrina/native-web.js", "catrina/native-web.wasm"]) paths.delete(new URL(path,scope).href);
  // P10ak added these native regression fixtures.
  if(!name.startsWith('missy-site-v162-p10ar:')&&!name.startsWith('missy-site-v162-p10aq:')&&!name.startsWith('missy-site-v162-p10ap:')&&!name.startsWith('missy-site-v162-p10ao:')&&!name.startsWith('missy-site-v162-p10an:')&&!name.startsWith('missy-site-v162-p10am:')&&!name.startsWith('missy-site-v162-p10al:')&&!name.startsWith('missy-site-v162-p10ak:'))paths.delete(new URL('shared/tools/R2/tests/archive_precision_check.f90',scope).href);
  if(!name.startsWith('missy-site-v162-p10ar:')&&!name.startsWith('missy-site-v162-p10aq:')&&!name.startsWith('missy-site-v162-p10ap:')&&!name.startsWith('missy-site-v162-p10ao:')&&!name.startsWith('missy-site-v162-p10an:')&&!name.startsWith('missy-site-v162-p10am:')&&!name.startsWith('missy-site-v162-p10al:')&&!name.startsWith('missy-site-v162-p10ak:'))paths.delete(new URL('shared/tools/R2/tests/catalogue_audio_check.f90',scope).href);
  // Earlier builds have their own embedded toolbar.
  if(!name.startsWith('missy-site-v162-p10ar:')&&!name.startsWith('missy-site-v162-p10aq:')&&!name.startsWith('missy-site-v162-p10ap:')&&!name.startsWith('missy-site-v162-p10ao:')&&!name.startsWith('missy-site-v162-p10an:')&&!name.startsWith('missy-site-v162-p10am:')&&!name.startsWith('missy-site-v162-p10al:')&&!name.startsWith('missy-site-v162-p10ak:')&&!name.startsWith('missy-site-v162-p10aj:')&&!name.startsWith('missy-site-v162-p10ai:')&&!name.startsWith('missy-site-v162-p10ah:')&&!name.startsWith('missy-site-v162-p10ag:'))for(const path of ["shared/native-footer.js", "shared/console-footer.js", "shared/console-footer.css"])paths.delete(new URL(path,scope).href);
  const previews=new URL('shared/voice/previews/',scope).href;
  if(!name.startsWith('missy-site-v162-p10ar:')&&!name.startsWith('missy-site-v162-p10aq:')&&!name.startsWith('missy-site-v162-p10ap:')&&!name.startsWith('missy-site-v162-p10ao:')&&!name.startsWith('missy-site-v162-p10an:')&&!name.startsWith('missy-site-v162-p10am:')&&!name.startsWith('missy-site-v162-p10al:')&&!name.startsWith('missy-site-v162-p10ak:')&&!name.startsWith('missy-site-v162-p10aj:')&&!name.startsWith('missy-site-v162-p10ai:')&&!name.startsWith('missy-site-v162-p10ah:')&&!name.startsWith('missy-site-v162-p10ag:')&&!name.startsWith('missy-site-v162-p10af:')&&!name.startsWith('missy-site-v162-p10ae:')&&!name.startsWith('missy-site-v162-p10ad:')&&!name.startsWith('missy-site-v162-p10ac:')&&!name.startsWith('missy-site-v162-p10ab:')&&!name.startsWith('missy-site-v162-p10aa:')&&name!==previous)for(const path of paths)if(path.startsWith(previews))paths.delete(path);
  if(!name.startsWith('missy-site-v162-p10ar:')&&!name.startsWith('missy-site-v162-p10aq:')&&!name.startsWith('missy-site-v162-p10ap:')&&!name.startsWith('missy-site-v162-p10ao:')&&!name.startsWith('missy-site-v162-p10an:')&&!name.startsWith('missy-site-v162-p10am:')&&!name.startsWith('missy-site-v162-p10al:')&&!name.startsWith('missy-site-v162-p10ak:')&&!name.startsWith('missy-site-v162-p10aj:')&&!name.startsWith('missy-site-v162-p10ai:')&&!name.startsWith('missy-site-v162-p10ah:')&&!name.startsWith('missy-site-v162-p10ag:')&&!name.startsWith('missy-site-v162-p10af:')&&!name.startsWith('missy-site-v162-p10ae:')&&!name.startsWith('missy-site-v162-p10ad:')&&!name.startsWith('missy-site-v162-p10ac:')&&!name.startsWith('missy-site-v162-p10ab:')&&!name.startsWith('missy-site-v162-p10aa:')&&name!==previous&&!name.startsWith('missy-site-v162-p10y:'))paths.delete(new URL('shared/voice/catalog.json',scope).href);
  if(!/^missy-site-v162-p10(?:ar|aq|ap|ao|an|am|al|ak|aj|ai|ah|ag|af|ae|ad|ac|ab|aa|[xyz]):/.test(name))paths.delete(new URL('shared/tools/R2/tests/voice_command_check.f90',scope).href);
  if(!/^missy-site-v162-p10(?:ar|aq|ap|ao|an|am|al|ak|aj|ai|ah|ag|af|ae|ad|ac|ab|aa|[n-z]):/.test(name))for(const path of ["r2/simulation-recovery.js","shared/checkpoint.js", "shared/measurements.js", "shared/measurements.json"])paths.delete(new URL(path,scope).href);
  if(name===classic){

    for(const k of ["shared/display.css", "shared/tools/CATRINA/tests/profile_codec_check.f90", "shared/tools/CATRINA/tests/ui_display_check.f90", "shared/tools/CATRINA/tests/well_command_check.f90", "shared/tools/R2/native_sys_gnu.f90", "shared/tools/R2/tests/poisson_bound.c", "shared/tools/R2/tests/profile_codec_check.f90", "shared/tools/R2/tests/ui_display_check.f90", "shared/workspace.css"])paths.delete(new URL(k,scope).href);
    for(const k of ["research/persistence.png", "research/prame-qpcr.html", "research/prame.html", "research/timeline.png"])paths.add(new URL(k,scope).href);
    const stored=new Set((await cache.keys()).map(req=>req.url));
    return [...paths].every(key=>stored.has(key));
  }
  if(/^missy-site-v162-p10(?:ar|aq|ap|ao|an|am|al|ak|aj|ai|ah|ag|af|ae|ad|ac|ab|aa|[f-z]):/.test(name)){
    const previousMeta=name.replace('missy-site-','missy-control-');
    const oldRescue=previousMeta.replace('missy-control-','missy-rescue-');
    let commit;
    for(const id of [previousMeta,oldRescue]){
      if(await caches.has(id))commit=await (await caches.open(id)).match(COMMIT);
      if(commit)break;
    }
    if(!commit || !['runtime','complete'].includes(commit.headers.get('X-Missy-Profile')))return false;
  }
  const keys=new Set((await cache.keys()).map(req=>req.url));
  for(const k of paths)if(!keys.has(k))return false;
  return true;
}

export async function connect(){

  const check=async()=>{
    const sw=navigator.serviceWorker.controller;
    if(!sw)return false;
    const ch=new MessageChannel();
    return new Promise(resolve=>{
      const done=ok=>{clearTimeout(timer);ch.port1.close();resolve(ok)};
      const timer=setTimeout(()=>done(false),600);
      ch.port1.onmessage=e=>done(e.data===VERSION);
      sw.postMessage('missy-version',[ch.port2]);
    });
  };
  if(await check())return;
  const reg=await navigator.serviceWorker.register(new URL('sw.js',scope),{scope:scope.href,updateViaCache:'none'});
  if(await check())return;
  if(!reg.waiting&&!reg.installing)await reg.update();
  const deadline=performance.now()+45000;
  while(performance.now()<deadline){if(await check())return;await sleep(1500)}
  throw Error('Offline service is still updating. Reopen this page to retry.');
}
// A pending receipt is never an active release. Keep the exact inventory
// and chosen profile so a cold start does not depend on a working network.
const PENDING=new URL('recovery/.pending',scope).href;
export const shell=['sw.js','recovery/install.js','recovery/export.js','recovery/StreamSaver.js',
             'recovery/zip-stream.js','recovery/mitm.html','recovery/index.html'];
// Backups may use a committed receipt only. Never publish a pending installation.
export async function installedReceipt(){
  return receipt(await caches.open(META));
}
export async function savedState(){
  const meta=await caches.open(META);
  const [active,pending]=await Promise.all([receipt(meta),receipt(meta,PENDING)]);
  const profile=r=>r?.headers.get('X-Missy-Profile');
  const installed=profile(active), target=profile(pending);
  return {installed,pending:installed==='complete'||installed===target?null:target};
}
export async function inventory(job=new Installer()){
  const meta=await caches.open(META);
  const hit=await receipt(meta) || await receipt(meta,PENDING);
  if(hit){
    const raw=await hit.text();
    const man=JSON.parse(raw);
    if(man.version!==VERSION)throw Error('Saved inventory is for another build.');
    Object.defineProperty(man,'source',{value:raw});
    return man;
  }
  const {bytes}=await job._retry(()=>job._read(COMMIT,{cache:'no-store'},'file list'),'file list');
  const raw=new TextDecoder().decode(bytes);
  const man=JSON.parse(raw);
  Object.defineProperty(man,"source",{value:raw});
  if(man.version!==VERSION)throw Error('Build changed. Reload the installer.');
  return man;
}
export async function installedBuild(){
  const hit=await receipt(await caches.open(META));
  if(hit)return VERSION;
  for(const name of prior){
    if(!(await caches.keys()).includes(name))continue;
    const c=await caches.open(name);
    if (!await priorReady(name,c)) continue;
    if (name === classic) return 'OI15.09';
    if (name === 'missy-site-v162-p10d') return 'OI15.13-P10d';
    if (name === 'missy-site-v162-p10e') return 'OI15.14-P10e';
    const meta = name.replace('missy-site-', 'missy-control-');
    for (const id of [meta,meta.replace('missy-control-', 'missy-rescue-')]) {
      if (!await caches.has(id)) continue;
      const response = await (await caches.open(id)).match(COMMIT);
      if (!response) continue;
      try {
        const {version} = await response.json();
        if (typeof version !== 'string') continue;
        const m = /^OI\d+\.\d+-(P10[a-z]{1,2})$/.exec(version);
        if (m && name === 'missy-site-v162-'+m[1].toLowerCase()+':'+scope.pathname)
          return version;
      } catch { /* Try the rescue receipt. */ }
    }
    return 'Previous build (version unavailable)';
  }
  return '';
}
const sha256 = async buf => {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

export class Installer extends EventTarget {
  constructor({ base = '../', manifest = 'manifest.json', profile = 'runtime', parallel = 2 } = {}) {
    super();
    if (!Number.isInteger(parallel) || parallel < 1 || parallel > 16) throw new RangeError('Invalid transfer concurrency');
    Object.assign(this, { base, manifestUrl: manifest, profile, parallel });
    this.state = {
      phase: 'idle', filesDone: 0, filesTotal: 0, bytesDone: 0, bytesTotal: 0,
      rate: 0, etaSec: null, current: '', retries: 0, verified: 0, errors: 0, note: ''
    };
    this._stop = false; this._marks = []; this._abort=new AbortController();
  }

  _emit(patch = {}) {
    Object.assign(this.state, patch);
    this.dispatchEvent(new CustomEvent('progress', { detail: { ...this.state } }));
  }

// Count decoded payload bytes as the stream advances. Idle time is included.
  _mark(bytes) {
    const now=performance.now();
    this._received=(this._received||0)+bytes;
    this._marks.push([now,this._received]);
    while(this._marks.length>2 && now-this._marks[1][0]>10000)this._marks.shift();
    // Even the last short chunk must count when the UI is paint-limited.
    Object.assign(this.state,{received:this._received,lastByte:now,retryAt:0});
    if(now-(this._lastPaint||0)<250)return;
    this._lastPaint=now;
    const [start,total]=this._marks[0], seconds=(now-start)/1000;
    const rate=seconds>=.5?(this._received-total)/seconds:0;
    const left=Math.max(0,this.state.bytesTotal-this.state.bytesDone);
    this._emit({received:this._received, retryAt:0, lastByte:now, rate, etaSec:rate && left?Math.ceil(left/rate):null});
  }

  _fetch(url,init) {
    return fetch(url,{...init,headers:{...init.headers,'X-Missy-Install':VERSION}});
  }

  // Reset the deadline on each fragment. A healthy link can take hours.
  async _read(url,init,label,plan={}) {
    const stop=this._abort.signal;
    if(stop.aborted || this._stop)throw Error('paused');
    const req=new AbortController();
    const cancel=()=>req.abort();
    let alarm,expired=false,reader,done=false;
    const reset=()=>{
      clearTimeout(alarm);
      alarm=setTimeout(()=>{expired=true;cancel()},15000);
    };
    stop.addEventListener('abort',cancel,{once:true});
    reset();
    if(!this.state.readers)this.state.readSince=performance.now();
    this.state.readers=(this.state.readers||0)+1;
    if(!this._marks.length)this._marks.push([performance.now(),this._received||0]);
    try{
      const response=await this._fetch(url,{...init,signal:req.signal},label);
      const ranged=response.status===206;
      if(!response.ok)throw Error('HTTP '+response.status);
      if(plan.quiet){
        // A server ignoring Range could otherwise send the entire site at line speed.
        if(!ranged)throw Error('Range support required');
        if(plan.discover){
          const total=Number(response.headers.get('Content-Range')?.split('/')[1]);
          if(!Number.isSafeInteger(total)||total<=0||total>4194304)throw Error('Invalid inventory');
          plan.size=total;plan.to=Math.min(plan.to,total-1);
        }
      }
      if(ranged && (!init.headers?.Range || response.headers.get('Content-Range')!==
        'bytes '+plan.from+'-'+plan.to+'/'+plan.size))throw Error('Unexpected range');
      if(!ranged && response.status!==200)throw Error('Unexpected response');
      const start=ranged?plan.from:0;
      const expected=ranged?plan.to-start+1:plan.size;
      const chunks=[];
      let length=0,last=performance.now(),savedLength=0;
      const collect=()=>{
        const bytes=new Uint8Array(length);
        let pos=0;
        for(const chunk of chunks){bytes.set(chunk,pos);pos+=chunk.byteLength}
        return bytes;
      };
      const save=async()=>{
        if(!plan.store || length===savedLength || start+length<=plan.from || length>=expected)return;
        await plan.store(start,collect());
        savedLength=length;
        last=performance.now();
      };
      reader=response.body?.getReader();
      if(reader){
        try{
          for(;;){
            const part=await reader.read();
            if(part.done){done=true;break}
            if(!part.value.byteLength)continue;
            reset();
            length+=part.value.byteLength;
            if(length>(expected??4*1024*1024))throw Error(ranged?'Incomplete range':'Incomplete file');
            chunks.push(part.value);
            this._mark(part.value.byteLength);
            if(performance.now()-last>=12000)await save();
          }
        }finally{
          clearTimeout(alarm);
          if(length<expected)await save();
        }
      }
      if(expected!=null && length!==expected)throw Error(ranged?'Incomplete range':'Incomplete file');
      return {start,bytes:collect()};
    }catch(err){
      if(stop.aborted)throw Error('paused');
      if(expired)throw Error('No data for 15 seconds');
      throw err;
    }finally{
      clearTimeout(alarm);
      this.state.readers--;
      stop.removeEventListener('abort',cancel);
      if(!done){cancel();if(reader)await reader.cancel().catch(()=>{})}
    }
  }

  async _retry(call,label){
    for(let n=0;;n++){
      if(this._stop)throw Error('paused');
      try{return await call()}
      catch(err){
        if(this._stop)throw Error('paused');
        // Retry only transport failures. Bad ranges and content must be refused.
        if(n>=8 || !(err instanceof TypeError || err.name==='NetworkError' ||
          /^(No data|HTTP (408|429|5\d\d))/.test(err.message)))throw err;
        const seconds=[1,2,4,8,15,20,20,20][n];
        this._emit({retries:this.state.retries+1,retryAt:performance.now()+seconds*1000,rate:0,etaSec:null,
          note:err.message+' · retry in '+seconds+' s · '+label});
        await new Promise(resolve=>{
          const finish=()=>{clearTimeout(timer);this._abort.signal.removeEventListener('abort',finish);resolve()};
          const timer=setTimeout(finish,seconds*1000);
          this._abort.signal.addEventListener('abort',finish,{once:true});
          if(this._abort.signal.aborted)finish();
        });
      }
    }
  }

  async _whole(path,want,size) {
    const {bytes}=await this._retry(()=>this._read(this.base+path,{cache:'no-store'},path,{size}),path);
    if(await sha256(bytes)!==want){
      if(this.background)await this.clearBlocks(path,size);
      throw Error('checksum mismatch');
    }
    return bytes.buffer;
  }

  async _ranged(path,want,size) {
    if(!Number.isSafeInteger(size)||size<=0)throw Error('Invalid size');
    if(this._stop)throw Error('paused');
    const part=await caches.open(PART),key=new Request(this.base+path+'#part');
    const prev=await part.match(key);
    const have=new Uint8Array(size);
    let offset=0;
    if(prev){
      const data=await prev.arrayBuffer();
      if(data.byteLength<=size){have.set(new Uint8Array(data));offset=data.byteLength}
    }
    const store=async(start,bytes)=>{
      // A server ignoring Range returns a fresh full body, never append it.
      if(start+bytes.length<=offset)return;
      have.set(bytes,start);
      const end=start+bytes.length;
      await part.put(key,new Response(have.subarray(0,end)));
      offset=end;
      this._emit({checkpointBytes:end,checkpointPath:path});
    };
    const initialOffset=offset;
    // A verified body is held until the destination cache write succeeds.
    while(offset<size){
      if(this._stop)throw Error('paused');
      const prevOffset=offset;
      await this._retry(async()=>{
        const from=offset,to=Math.min(from+CHUNK,size)-1;
        const headers=from||size>BIG?{Range:'bytes='+from+'-'+to}:{};
        if(from>0&&prevOffset===initialOffset)
          this._emit({current:path,note:path+' · resuming at byte '+from});
        const data=await this._read(this.base+path,{headers,cache:'no-store'},path,{size,from,to,store});
        await store(data.start,data.bytes);
      },path);
      if(offset<=prevOffset)throw Error('Transfer made no progress');
    }
    if(await sha256(have)!==want){await part.delete(key);throw Error('checksum mismatch')}
    return have.buffer;
  }

  async start() {
    const run=async()=>{
      if(this.background && this._stop)throw Error('paused');
      this._stop=false;this._marks=[];this._received=0;this._lastPaint=0;
      Object.assign(this.state,{received:0,lastByte:0,readers:0,readSince:0,retryAt:0,checkpointPath:'',checkpointBytes:0});
      this._abort=new AbortController();
      try {await this._install()}
      catch(e){
        if(!this._stop || (e.name!=='AbortError' && e.message!=='paused'))throw e;
        this._emit({phase:'paused',note:'Paused · saved files kept'});
      }
    };
    if(!navigator.locks)return run();
    if(this.background && this._stop)throw Error('paused');
    // A console in another tab needs time to checkpoint its last fragment.
    if(!this.background){
      const abort=new AbortController();
      const timeout=setTimeout(()=>abort.abort(),3500);
      try{
        return await navigator.locks.request(CACHE,{signal:abort.signal},()=>{
          clearTimeout(timeout);
          if(this._stop)throw Error('paused');
          return run();
        });
      }catch(e){
        if(abort.signal.aborted)throw Error('An installation is active in another tab.');
        throw e;
      }finally{clearTimeout(timeout)}
    }
    return navigator.locks.request(CACHE,{ifAvailable:true},lock=>{
      if(!lock)throw Error('An installation is active in another tab.');
      return run();
    });
  }
  async _install() {
    this._stop = false;
    this._emit({phase:'manifest',filesDone:0,filesTotal:0,bytesDone:0,bytesTotal:0,verified:0,rate:0,note:'reading the file list'});
    const man = this.inventory || await inventory(this);
    if(man.version!==VERSION)throw Error('Build changed. Reopen the installer.');
    if(this.background){
      this.inventory=man;
      if(this._stop)throw Error('paused');
    }
    const available=await caches.keys();
    const older=await Promise.all(prior.filter(k=>available.includes(k)).map(k=>caches.open(k)));
    const meta=await caches.open(META);
    let reused=0;
    const list = man.profiles[this.profile];
    if(!['runtime','complete'].includes(this.profile))throw Error('Unknown installation profile');
    const cache = await caches.open(CACHE);
    const committed=await receipt(meta);
    // Store recovery assets before the first payload byte. Recheck the
    // bootstrap when resuming. Keep the previous runtime live throughout.
    const rescue=await caches.open(RESCUE);
    {
      for(const path of shell){
        if(this._stop)throw Error('paused');
        const url=new URL(path,scope), hash=man.files[path][2];
        // Re-seed a lost management cache from an intact copy before using the network.
        let body;
        const missing=[];
        for(const store of [meta,rescue]){
          const hit=await store.match(url);
          const data=hit && await hit.arrayBuffer().catch(()=>null);
          if(data && await sha256(data)===hash)body=data;
          else missing.push(store);
        }
        if(!missing.length)continue;
        if(!body)body=await this._whole(path,hash,man.files[path][0]);
        for(const store of missing)await store.put(url,new Response(body,{headers:{'Content-Type':path.endsWith('.html')?'text/html':'text/javascript'}}));
        if(this.background)await this.clearBlocks(path,man.files[path][0]);
      }
    }
    if(this.background){
      if(this._stop)throw Error('paused');
      await connect();
    }
    const updating=!committed || (this.profile==='complete' && committed.headers.get('X-Missy-Profile')!=='complete');
    if(updating){
      for(const store of [meta,rescue]){
        const record=await store.match(PENDING);
        if(record?.headers.get('X-Missy-Profile')===this.profile)continue;
        if(record)await store.delete(PENDING);
        await store.put(PENDING,new Response(man.source,{headers:{'Content-Type':'application/json','X-Missy-Profile':this.profile}}));
      }
    }

    // An installed or pending receipt now owns the file list.
    await (await caches.open(PART)).delete(COMMIT);
    // what is already here? resume means never re-downloading these.
    let done = 0, bytesDone = 0, wire = list.reduce((n,k)=>n+man.files[k][0],0);
    const todo = [];
    for (const p of list) {
      if (this._stop) break;
      if((done+todo.length)%16===0)this._emit({phase:'checking',filesTotal:list.length,bytesTotal:wire,bytesDone,filesDone:done,verified:done,current:p,note:'Checking saved files before download'});
      const [size] = man.files[p];

      const key = new Request(this.base + p);
      const old = await cache.match(key);
      if (old && await old.arrayBuffer().then(sha256).catch(()=>null) === man.files[p][2]) {
        done++; bytesDone += size;
      } else {
        // Read older releases only. Never copy a changed or damaged file.
        let copied=false;
        for(const c of older){
          const hit=await c.match(key);
          if(!hit)continue;
          const bytes=await hit.arrayBuffer().catch(()=>null);
          if(!bytes || bytes.byteLength!==size || await sha256(bytes)!==man.files[p][2])continue;
          await cache.put(key,new Response(bytes,{headers:hit.headers}));
          reused++;done++;bytesDone+=size;copied=true;break;
        }
        if(copied)continue;
        todo.push(p);
      }
    }
    this._emit({
      phase: 'downloading', filesTotal: list.length, filesDone: done,
      bytesTotal: wire, bytesDone,
      verified: done, reused, errors: 0,
      note: done ? `resuming — ${done} of ${list.length} files already here` : 'starting'
    });

    const queue = todo.slice(), attempts = new Map();
    const worker = async () => {
      while (queue.length && !this._stop) {
        const p = queue.shift();
        const [size, , want] = man.files[p];
        this._emit({ current: p,fragment:0,fragmentSize:0 });
        try {
          const buf = size >= 65536 ? await this._ranged(p, want, size) : await this._whole(p, want, size);
          const types = {js:'text/javascript',mjs:'text/javascript',css:'text/css',html:'text/html',wasm:'application/wasm',json:'application/json',svg:'image/svg+xml'};
          const type = types[p.split('.').pop().toLowerCase()];
          const headers = { 'Content-Length': String(size) };
          if (typeof type === 'string') headers['Content-Type'] = type;
          await cache.put(new Request(this.base + p), new Response(buf, { headers }));
          if(this.background)await this.clearBlocks(p,size);
          if(size>=65536)await (await caches.open(PART)).delete(new Request(this.base+p+'#part'));
          this._emit({
            filesDone: this.state.filesDone + 1, verified: this.state.verified + 1,
            bytesDone: this.state.bytesDone + size,fragment:0,fragmentSize:0
          });
        } catch (err) {
          if (err.message === 'paused' || (this._stop && err.name==='AbortError')) { queue.unshift(p); return; }
          this._emit({ errors: this.state.errors + 1, note: `${p}: ${err.message}` });
          const count = (attempts.get(p) || 0) + 1;
          attempts.set(p,count);
          if (count >= 3 || /^(No data|HTTP |Failed to fetch|NetworkError|Load failed)/.test(err.message)) {
            this._stop=true;this._abort.abort();throw err;
          }
          this._emit({retries:this.state.retries+1});
          queue.push(p);
        }
      }
    };
    const results = await Promise.allSettled(Array.from({ length: this.parallel }, worker));
    const failed = results.find(r => r.status === 'rejected');
    if (failed) throw failed.reason;
    if (this._stop) { this._emit({ phase: 'paused', note: 'paused — progress is kept' }); return; }
    if(this.state.filesDone!==list.length)throw Error('Incomplete installation');
    // A single atomic response selects this release. Failed or paused upgrades
    // have no commit and the previous installation remains available.
    const profile=committed?.headers.get('X-Missy-Profile')==='complete'?'complete':this.profile;
    // Count verified paths again before publishing, in case storage was
    // evicted while the transfer was running.
    if(await Installer.installed(man,this.profile)!==list.length)
      throw Error('Saved files changed during transfer. Resume to check them again.');
    if(this._stop){this._emit({phase:'paused',note:'Paused before activation'});return;}
    for(const store of [meta,rescue]){
      // Refresh both receipts after verification, including a damaged primary.
      await store.put(COMMIT,new Response(man.source,{headers:{'Content-Type':'application/json','X-Missy-Profile':profile}}));
    }
    await Promise.all([meta.delete(PENDING),rescue.delete(PENDING)]);
    navigator.serviceWorker.controller?.postMessage('missy-refresh');
    try{localStorage.setItem('missy-installed-version',VERSION)}catch{}
    this._emit({phase:'done',current:'',note:'Installed and verified · '+reused+' files reused from earlier versions'});
  }

  pause() { this._stop = true; this._abort.abort(); }

  async verify(onEach) {
    this._emit({ phase: 'verifying', note: 're-hashing every file' });
    const man = this.inventory || await inventory(this);
    const cache = await caches.open(CACHE);
    let ok = 0, bad = [], missing = [], faults = [];
    for (const p of man.profiles[this.profile]) {
      const hit = await cache.match(new Request(this.base + p));
      const [expectedBytes,,expectedSha256]=man.files[p];
      let actualSha256=null,actualBytes=null;
      if(hit){
        try{
          const body=await hit.arrayBuffer();
          actualBytes=body.byteLength;
          actualSha256=await sha256(body);
        }catch{/* Treat unreadable storage as damage and finish checking the other paths. */}
      }
      if(actualSha256===expectedSha256 && actualBytes===expectedBytes)ok++;
      else{
        (hit?bad:missing).push(p);
        faults.push({path:p,reason:!hit?'missing':actualSha256?'damaged':'unreadable',
          expectedBytes,actualBytes,expectedSha256,actualSha256});
      }
      onEach && onEach(ok + bad.length + missing.length,ok);
    }
    this._emit({ phase: 'done', note: `verified ${ok} · damaged ${bad.length} · missing ${missing.length}` });
    return { ok, bad, missing, faults };
  }

  async repair() {
    // start rehashes existing files and replaces a damaged entry only after verification.
    return this.start();
  }

  static async present(man,profile) {
    const keys=new Set((await (await caches.open(CACHE)).keys()).map(r=>r.url));
    return man.profiles[profile].filter(path=>keys.has(new URL(path,scope).href));
  }
  static async installed(man,profile) {
    const c = await caches.open(CACHE);
    const keys=await c.keys();
    if(!man)return keys.length;
    const allowed=new Set(man.profiles[profile].map(p=>new URL(p,scope).href));
    return keys.filter(r=>allowed.has(r.url)).length;
  }
  static async remove() {
    const remove=async()=>{
      await caches.delete(RESCUE);await caches.delete(META);
      await caches.delete(CACHE);await caches.delete(PART);
      navigator.serviceWorker.controller?.postMessage('missy-refresh');
      const old=await installedBuild();
      try{
        if(old)localStorage.setItem('missy-installed-version',old);
        else localStorage.removeItem('missy-installed-version');
      }catch{}
    };
    if(!navigator.locks)return remove();
    // Removal cannot race an installation in another tab. Leave an active writer alone.
    return navigator.locks.request(CACHE,{ifAvailable:true},lock=>{
      if(!lock)throw Error('An installation is active in another tab.');
      return remove();
    });
  }
}

export const BUILD=VERSION;
// The console stages exactly the same inventory as the manual installer.
// Checkpoint small slices independently so cancelling background work never
// rewrites the growing prefix of a large file on every foreground action.
export class QuietInstaller extends Installer {
  constructor(rate) {
    super({base:scope.href,parallel:1,profile:'complete'});
    this.rate=Number.isSafeInteger(rate)&&rate>0?rate:1024;
    this.next=performance.now()+2000;
    this.background=true;
  }
  async _pace(){
    const signal=this._abort.signal;
    if(this._stop || signal.aborted)throw Error('paused');
    const ms=this.next-performance.now();
    if(ms>0)await new Promise(resolve=>{
      const end=()=>{clearTimeout(timer);signal.removeEventListener('abort',end);resolve()};
      const timer=setTimeout(end,ms);
      signal.addEventListener('abort',end,{once:true});
    });
    if(this._stop || signal.aborted)throw Error('paused');
  }
  async _read(url,init,label,plan={}){
    const target=new URL(url,scope);
    if(target.origin!==scope.origin || !target.href.startsWith(scope.href))throw Error('Outside installation');
    const meta=target.href===COMMIT;
    // A module switch can happen after the file list is complete, before
    // either pending receipt exists. This checkpoint never marks a site ready.
    if(meta){
      const staged=await caches.open(PART);
      const hit=await staged.match(COMMIT);
      if(hit){
        const bytes=new Uint8Array(await hit.arrayBuffer());
        if(await sha256(bytes)===hit.headers.get('X-Missy-Inventory-SHA256'))return {start:0,bytes};
        await staged.delete(COMMIT);
      }
    }
    let size=meta?0:plan.size??this.inventory.files[label][0];
    if(!meta && !size)return {bytes:new Uint8Array(),start:0};
    const part=await caches.open(PART);
    const group=256*1024;
    const key=i=>target.href+'?quiet-block='+i;
    let offset=0,bytes;
    // At most one unfinished group is rewritten, even for a 30 MB asset.
    const save=async at=>{
      if(offset>at)await part.put(key(at),new Response(bytes.slice(at,offset),
        {headers:{'X-Total':String(size)}}));
    };
    for(let at=0;!size || at<size;at+=group){
      if(this._stop)throw Error('paused');
      const old=await part.match(key(at));
      if(old){
        const total=Number(old.headers.get('X-Total'));
        if(meta && !size && Number.isSafeInteger(total) && total>0 && total<=4194304)size=total;
        const b=await old.arrayBuffer();
        if(total===size && b.byteLength<=Math.min(group,size-at)){
          bytes??=new Uint8Array(size);
          bytes.set(new Uint8Array(b),at);offset+=b.byteLength;
        }
      }
      let last=offset;
      try{
        while(!size || offset<Math.min(at+group,size)){
          await this._pace();
          // At most one 64 KiB request in flight. Charge request time against
          // this slice only. A long outage must never accumulate burst credit.
          const started=performance.now();
          const to=Math.min(offset+Math.min(65536,this.rate*2),at+group,size||Infinity)-1;
          const spec={from:offset,to,size,discover:!size,quiet:true};
          const body=await super._read(target.href,{cache:'no-store',priority:'low',
            headers:{Range:'bytes='+offset+'-'+to,'X-Missy-Background':'1'}},label,spec);
          if(!size)size=spec.size;
          if(body.start!==offset || !size || !body.bytes.length)throw Error('Unexpected range');
          bytes??=new Uint8Array(size);
          bytes.set(body.bytes,offset);offset+=body.bytes.length;
          this.next=started+1000*body.bytes.length/this.rate;
          this._emit({current:label,fragment:offset,fragmentSize:size});
          if(offset-last>=65536){await save(at);last=offset}
        }
      }finally{if(offset>last)await save(at)}
    }
    if(meta){
      let valid=false;
      try{
        const data=JSON.parse(new TextDecoder().decode(bytes));
        valid=data.version===VERSION && data.files && Array.isArray(data.profiles?.complete) && Array.isArray(data.profiles?.runtime);
      }catch{}
      if(valid)await part.put(COMMIT,new Response(bytes,{headers:{'X-Missy-Inventory-SHA256':await sha256(bytes)}}));
    }
    // Retain payload blocks until the verified destination write has succeeded.
    if(meta)for(let at=0;at<size;at+=group)await part.delete(key(at));
    return {start:0,bytes};
  }
  async clearBlocks(path,size){
    const part=await caches.open(PART),url=new URL(path,scope);
    for(let at=0;at<size;at+=256*1024)await part.delete(url.href+'?quiet-block='+at);
  }
  _ranged(path,want,size){return this._whole(path,want,size)}
}
