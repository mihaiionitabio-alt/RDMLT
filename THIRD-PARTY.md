# Third-party review and bibliography

This record covers the seven archives supplied for the review of event history, amplification curve fitting and simulated thermal control. Existing product and dependency notices remain in their respective packages.

## Implementation and redistribution

The three openSylab downloads have identical SHA-256 digests. The five distinct projects informed the review. The event chain, numerical fitting code and simulated controller for this release are MISSY implementations. No source, demo plate, patient records, CAD drawing, firmware, image or binary from the five reviewed projects was added to the participant archive. A citation records provenance. Permission to distribute existing implementation material is governed by its applicable licence.

## Hardware identity

The reference BOM names three thermistors on one line. The value field reads “NTC 10k” and the manufacturer part field reads “NTCG164CH473JT1”. The driver line gives “IRL3103S” as its value and “IRFS4127TRLPBF” as its manufacturer part. The LED line lists one MHP5050RGBDT package. These entries do not establish which components were assembled, sensor positions or the number of calibrated fluorescence channels. The published design uses resistive PCB heaters and a fan; R2 models its own bidirectional thermal drive. R2's demonstration gains and duty limits are simulation parameters. A physical derating calculation needs verified part identity, operating conditions, measured or validated junction temperature and the applicable rule.

## Archive inventory

| Local archive | Root licence evidence | SHA-256 |
|---|---|---|
| openSylab-main.zip, openSylab-main (1).zip, openSylab-main (2).zip | LICENSE, MIT, AurevionSec 2026 | 11b247aecc9339c8477879d60b6dd95f61e33e8e20f9bdc27dccdd587cf2295a |
| ismailoglu-RT-analyzer-0.9.0-57-g15e0c78.tar.gz | LICENSE, MIT, RT-Analyzer Committee 2015. Bundled assets also carry their own notices. | 9f4e0dbecf06461ee0db1bc46f8aae7dc22065c889c58e2bd43c60f4b7e354c0 |
| iskylims-main.zip | LICENSE, GPL version 3 | 18346de87cd0335b88e99f8affbc9c19c9ce3d6dee5005286d973beb8b1ca5ad |
| Jay_qPCR-master.zip | license.txt, Jay Unruh 2020, states GNU Public License v2.0 and includes its text | cb0ca07f07bbe6119c820a3f7d8438a2b8e59e67ffb29f4f3adbad8c0ef53d6e |
| low-cost-PCR-instrument-main.zip | No software reuse licence identified in the supplied archive | cadb2dcc92dfae00f06ebf0b0fdd051d249bff1b85dd2ed845a768d2422970a0 |

## Bibliography

1. AurevionSec. openSylab, revision fcd0a7887a178deaf561df9ed5738997d85b12b6. Audit entries and event ordering. Project (AurevionSec/openSylab)
2. RT-Analyzer Committee. RT-analyzer, archive revision 15e0c78. Browser-based analysis and results presentation. Project (ismailoglu/RT-analyzer)
3. BU-ISCIII. iSkyLIMS, revision 04e2369e445f867b4f4f99c93f7ab9d43402d9fe. Sample tracking and laboratory workflow. Project (BU-ISCIII/iSkyLIMS)
4. Jay Unruh. Jay_qPCR, archived revision e18e37f9e755042623aa51439424ebd6a0b68c8b. Supplied files include license.txt, code/FitLogistic.py and code/NLLSfit.py.
5. Low-cost PCR instrument, archived revision 4eceecafade80456924bf42e6151e49fa1c57004. Firmware, hardware BOM and schematic. de Oliveira et al. (2021). A low-cost PCR instrument for molecular disease diagnostics based on customized printed circuit board heaters. Biomedical Microdevices 23, 24. Instrument paper (DOI 10.1007/s10544-021-00563-2)
6. Golub, G. H. and Pereyra, V. (1973). The differentiation of pseudo-inverses and nonlinear least squares problems whose variables separate. SIAM Journal on Numerical Analysis (DOI 10.1137/0710036)
7. Nelder, J. A. and Mead, R. (1965). A simplex method for function minimization. The Computer Journal (DOI 10.1093/comjnl/7.4.308)
8. Guescini et al. (2008). A new real-time PCR method to overcome significant quantitative inaccuracy due to slight amplification inhibition. Equations 3–6. BMC Bioinformatics (DOI 10.1186/1471-2105-9-326)
9. Åström, K. J. and Rundqwist, L. (1989). Integrator windup and how to avoid it. American Control Conference (DOI 10.23919/ACC.1989.4790464)
10. GitHub. Licensing a repository. Licence guidance
11. Analytik Jena AG. qTOWER 2.0 and 2.2 technical data, p. 4. Maximum heating and cooling rates for the 96-well block system. The brochure does not specify the measurement window or load. Manufacturer brochure archived by RRID Instruments
12. Parra et al. (2017). Microgravity validation of a novel system for RNA isolation and multiplex quantitative real time PCR analysis of gene expression on the International Space Station. The observations motivate the optical fault. The transmission trace in chapter 7 is simulated. PLOS ONE (DOI 10.1371/journal.pone.0183480)
13. Microsoft. Window-to-object coordinate conversion and the model, projection and viewport inputs used in unprojection. gluUnProject
14. Khronos Group. Coordinate origin and clip-space depth conventions. ARB_clip_control (KhronosGroup/OpenGL-Registry)
15. Kitware. Plane intersections, outlines and generated cut faces in closed solids. VTK clip closed surface
16. Microsoft. Fragment acceptance by a screen-space stipple pattern. glPolygonStipple
17. RCSB Protein Data Bank. HU-38 Fab with PRAME pMHC, 9PKV. Chain A, Cα records for Ala69 and Gln155 in the deposited atom-site table have coordinates (133.829, 129.520, 114.330) and (128.334, 144.732, 112.450) Å. The Euclidean separation is 16.282947 Å. Bundled mmCIF SHA-256 `620b560fae2c08d96c59a202f62e3a6c5666ab38926350443fdb80c170ef7990`. Deposited structure

## Compare runs playback

Both wells display full simulated RDML traces. The cursor cue uses the later of the two consecutive readings that bracket the selected threshold. Cq is interpolated between them. The cue does not count native telemetry samples or alter the original Cq. Missing data can prevent a crossing estimate. The four local run exports and MISSY linked-curve.js supply the data and calculation. This change adds no external assets, code or licences.

## Offline English voice commands

- Vosk small English US 0.15 by Alpha Cephei. Distributed under Apache 2.0. The source ZIP was checked for CRC errors and repackaged as a tar archive with explicit directories. Its SHA-256 was `30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498`. Model weights are unchanged.
- vosk-browser 0.0.8 (ccoreilly/vosk-browser) by Ciaran O’Reilly, Apache 2.0. MISSY changes the bundled worker to use an in-memory filesystem and skip persistent storage synchronization. The original bundle includes its runtime notices.
- [Apache License 2.0](shared/voice/APACHE-2.0.txt) and [uuid 9.0.0 MIT notice](shared/voice/UUID-LICENSE.md) are included for offline use.

See [Voice controls](VOICE.md) for microphone permission, local playback and timeline details.

## Update 162 · Engineering and testing references

These sources informed the repair review and test design. They do not validate assay performance. The shipped code uses the existing MISSY engines, with GNU Fortran and CTest for native checks and Playwright for browser checks. The review archives below are reference material only. No new third-party runtime or scientific dataset was imported from them.

- NASA Appendix F, Display Standard informed the review of visual state, labels and alert visibility.
- FPP language specification, sections 5.4 and 7.1, and NASA F Prime (nasa/fprime) informed the separation of commands, events and recorded values. Reviewed archives include fprime-devel.zip, fprime-amsat-reference-main.zip and fprime-amsat-main-board-reference-master.zip.
- J3 Fortran 2018 working draft 18-007r1, section 16.9.94, and NPARC programming standards (pgmstds.pdf, pages 2–3 and 5–7) informed the review of bit masks, interfaces and bounds.
- NASA CDF manual and examples and CDF Fortran Reference Manual v3.9.1 (cdf391frm.pdf, sections 4.1–4.3) provided examples for record indexing, storage limits and error status. MISSY does not require CDF.
- test-drive (fortran-lang/test-drive), pFUnit (Goddard-Fortran-Ecosystem/pFUnit), pFUnit_demos-main.zip, funit-master.zip and fruit_3.4.3.zip informed numerical boundary cases and isolated fixture testing. The review also consulted astro-fortran-master.zip and Fortran Astrodynamics Toolkit (jacobwilliams/Fortran-Astrodynamics-Toolkit) for numerical test examples.
- Apollo 11 guidance code (chrislgarry/Apollo-11), Virtual AGC (virtualagc/virtualagc) and Apollo 11 walkthrough (juliensimon/apollo11-ai-walkthrough) were historical design references for the retired instrument prototype. This release uses the standard Alerts screen. Its audio clips belong to the MISSY interface.

The references and source names remain available offline.

## P10 software sources

NASA Software Catalog 2025–26 and GitHub source revisions consulted for the MISSY software review. The identifiers refer to source snapshots. They do not imply NASA endorsement or laboratory validation.

| Project | Catalog ID | Repository | Revision | Review topic |
|---|---|---|---|---|
| Open Mission Control Technologies | ARC-15256-1D | nasa/openmct | 1deac4633fa1 | Linked chart inspection and alarm review |
| MiniWall | ARC-18270-1 | nasa/MiniWall | a9de083b1a6e | Comparison of multiple views |
| cFS Limit Checker | GSC-18921-1 | nasa/LC | 615098b0c0c9 | Alarm conditions and repeated events |
| cFS CFDP Application | GSC-16125-1 | nasa/CF | 4c900ce88c39 | Transfer completion and recovery |
| cFS Health and Safety | GSC-18920-1 | nasa/HS | 2b90339f688e | Progress and stall detection |
| cFS Data Storage | GSC-18917-1 | nasa/DS | cdeeafd67aaf | Write errors and export integrity |
| Trick Simulation Environment | MSC-25665-1 | nasa/trick | b9b058529f4d | Simulation checkpoints and replay |
| pFUnit |  | Goddard-Fortran-Ecosystem/pFUnit | a1217b8c6dfc | Fortran regression tests |
| Core Flight System Command and Data Dictionary |  | nasa/CCDD | a857ea657a36 | Measurement names and units |
| NASA Open Source Catalog |  | nasa/Open-Source-Catalog | e4ae5bc2afd2 | Project identification |

## Related engineering literature

- Holzmann, G. J. (2006). The Power of 10: Rules for Developing Safety-Critical Code. Computer, 39(6), 95–97. DOI 10.1109/MC.2006.212
- Woeltjen, V., and Trimble, J. (2015). Open MCT Web Developer Guide. Developer guide. NASA NTRS 20150021312
- Hill, J. (2022). Open e2e Testing Initiative with Open MCT. Presentation. NASA NTRS 20220014459
- Rilee, M. L., and Clune, T. L. (2014). Towards Test Driven Development for Computational Science with pFUnit. Conference paper. NASA NTRS 20150001291
- Prajapati, A. (2025). The Core Flight System (cFS). Presentation at the NASA cFS Symposium. NASA NTRS 20240014471
- Levison, J. W., Reder, L. J., Watney, G. J., Canham, T. K., and Bocchino, R. L., Jr. (2018). F Prime: An Open-Source Framework for Small-Scale Flight Software Systems. Preprint. NASA NTRS 20210008573
- Starch, M. D., Levison, J. W., and Bocchino, R. L., Jr. (2022). FPP: A Modeling Language for F Prime. Preprint. NASA NTRS 20220012872


## Speech activity detection

Bundled in shared/voice.js from fvad-wasm revision 83dbdab67a2424ded4423c376702fd775cae86d3.

WebRTC voice activity detector (libfvad)
@echogarden/fvad-wasm 0.2.0, Echogarden project, BSD-3-Clause
The embedded module is an unchanged copy of fvad-wasm-main/fvad.wasm.
SHA-256 f81d42b107a2198a3aa0f8ae4f27a8b7a2cc4218896adae5ff82012178eff727

Copyright (c) 2012 The WebRTC project authors. All Rights Reserved.
Copyright (c) 2016 The WebRTC project authors. All Rights Reserved.
Copyright (c) 2016 Daniel Pirch.

============================
Copyright (c) 2011, The WebRTC project authors. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are
met:

  * Redistributions of source code must retain the above copyright
    notice, this list of conditions and the following disclaimer.

  * Redistributions in binary form must reproduce the above copyright
    notice, this list of conditions and the following disclaimer in
    the documentation and/or other materials provided with the
    distribution.

  * Neither the name of Google nor the names of its contributors may
    be used to endorse or promote products derived from this software
    without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS
"AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT
LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR
A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT
HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY
THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
