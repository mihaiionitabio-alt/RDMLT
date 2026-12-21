module catrina_references
 implicit none
 integer,parameter::bib_count=200
 integer,parameter::bib_group(bib_count)=[1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3]
 character(len=2048),parameter::bib_text(bib_count)=[character(len=2048):: &
"Wermke, M. et al. (2025) Autologous T cell therapy for PRAME+ advanced solid tumors in HLA-A*02+ patients: a phase 1 trial. Nature Medicine, 31, pp. 2365-2374. Available at: https://doi.org/10.1038/s41591-025-03650-6 (Accessed: 1 December 2026).", &
"van Amerongen, R.A. et al. (2023) PRAME and CTCFL-reactive TCRs for the treatment of ovarian cancer. Frontiers in Immunology, 14, 1121973. Available at: https://doi.org/10.3389/fimmu.2023.1121973 (Accessed: 1 December 2026).", &
"SantaLucia, J., Jr (1998) A unified view of polymer, dumbbell, and oligonucleotide DNA nearest-neighbor thermodynamics. PNAS, 95(4), pp. 1460-1465. Available at: https://doi.org/10.1073/pnas.95.4.1460 (Accessed: 1 December 2026).", &
"Vandesompele, J. et al. (2002) Accurate normalization of real-time quantitative RT-PCR data by geometric averaging of multiple internal control genes. Genome Biology, 3(7), research0034. Available at: https://doi.org/10.1186/gb-2002-3-7-research0034 (Accessed: 1 December 2026).", &
"Hellemans, J., Mortier, G., De Paepe, A., Speleman, F. and Vandesompele, J. (2007) qBase relative quantification framework and software for management and automated analysis of real-time quantitative PCR data. Genome Biology, 8, R19. Available at: https://doi.org/10.1186/gb-2007-8-2-r19 (Accessed: 1 December 2026).", &
"Ruijter, J.M. et al. (2009) Amplification efficiency: linking baseline and bias in the analysis of quantitative PCR data. Nucleic Acids Research, 37(6), e45. Available at: https://doi.org/10.1093/nar/gkp045 (Accessed: 1 December 2026).", &
"Pfaffl, M.W. (2001) A new mathematical model for relative quantification in real-time RT-PCR. Nucleic Acids Research, 29(9), e45. Available at: https://doi.org/10.1093/nar/29.9.e45 (Accessed: 1 December 2026).", &
"Mullins, E.A. et al. (2024) A mechanistic model of primer synthesis from catalytic structures of DNA polymerase alpha-primase. Nature Structural and Molecular Biology, 31. Available at: https://doi.org/10.1038/s41594-024-01227-4 (Accessed: 1 December 2026).", &
"RCSB Protein Data Bank (n.d.) 8UCU: Partial DNA termination subcomplex of Xenopus laevis DNA polymerase alpha-primase [structural dataset]. Available at: https://www.rcsb.org/structure/8UCU (Accessed: 1 December 2026).", &
"RCSB Protein Data Bank (n.d.) 1RFF: Tyrosyl-DNA phosphodiesterase 1 complex [structural dataset]. Available at: https://www.rcsb.org/structure/1RFF (Accessed: 1 December 2026).", &
"RCSB Protein Data Bank (n.d.) 1A3Q: NF-kappaB p52 homodimer-DNA complex [structural dataset]. Available at: https://www.rcsb.org/structure/1A3Q (Accessed: 1 December 2026).", &
"RCSB Protein Data Bank (n.d.) 1RM1: TFIIA/TBP/TATA-box DNA complex [structural dataset]. Available at: https://www.rcsb.org/structure/1RM1 (Accessed: 1 December 2026).", &
"Mitsuhashi, N. et al. (2009) BodyParts3D: 3D structure database for anatomical concepts. Nucleic Acids Research, 37(Database issue), pp. D782-D785. Available at: https://doi.org/10.1093/nar/gkn613 (Accessed: 1 December 2026).", &
"Database Center for Life Science (n.d.) BodyParts3D data archive [dataset]. Available at: https://doi.org/10.18908/lsdba.nbdc00837-000 (Accessed: 1 December 2026).", &
"Moerman, K.M. (n.d.) BodyParts3D [GitHub repository]. Available at: https://github.com/Kevin-Mattheus-Moerman/BodyParts3D (Accessed: 1 December 2026).", &
"Z-Anatomy contributors (n.d.) Models-of-human-anatomy [GitHub repository]. Available at: https://github.com/Z-Anatomy/Models-of-human-anatomy (Accessed: 1 December 2026).", &
"Okubo, K. and Kervyn, G. (2021) Open source atlas of human anatomy [dataset]. Available at: https://doi.org/10.5281/zenodo.4953712 (Accessed: 1 December 2026).", &
"Runser, S., Vetter, R. and Iber, D. (2024) SimuCell3D [source repository]. Available at: https://git.bsse.ethz.ch/iber/Publications/2024_runser_simucell3d (Accessed: 1 December 2026).", &
"Iber, D., Runser, S. and Vetter, R. (2024) SimuCell3D, version 01 [software archive]. Available at: https://zenodo.org/records/10796908 (Accessed: 1 December 2026).", &
"MISSY project contributors (n.d.) MISSY R2 F90 [software and documentation]. Available at: https://sourceforge.net/projects/missy-r2-f90/ (Accessed: 1 December 2026).", &
"mihaiionitabio-alt (n.d.) RDMLT [GitHub repository]. Available at: https://github.com/mihaiionitabio-alt/RDMLT (Accessed: 1 December 2026).", &
"MDN contributors (n.d.) SpeechRecognition: install() and on-device speech recognition [API documentation]. Available at: https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static (Accessed: 1 December 2026).", &
"Wikipedia contributors (n.d.) Curtea de Argeș. Wikipedia, Romanian edition. Available at: https://ro.wikipedia.org/wiki/Curtea_de_Arge%C8%99 (Accessed: 1 December 2026).", &
"LFortran contributors (n.d.) LFortran [GitHub repository]. Available at: https://github.com/lfortran/lfortran (Accessed: 1 December 2026).", &
"Emscripten contributors (n.d.) Emscripten [GitHub repository]. Available at: https://github.com/emscripten-core/emscripten (Accessed: 1 December 2026).", &
"Fortran-lang contributors (n.d.) stdlib [GitHub repository]. Available at: https://github.com/fortran-lang/stdlib (Accessed: 1 December 2026).", &
"Williams, J. and contributors (n.d.) JSON-Fortran [GitHub repository]. Available at: https://github.com/jacobwilliams/json-fortran (Accessed: 1 December 2026).", &
"RByers and contributors (n.d.) zpcrweb [GitHub repository]. Available at: https://github.com/RByers/zpcrweb (Accessed: 1 December 2026).", &
"Microsoft (n.d.) Playwright [GitHub repository]. Available at: https://github.com/microsoft/playwright (Accessed: 1 December 2026).", &
"Ames, T., Koons, L., Sall, K. and Warsaw, C. (2000). Using XML and Java for Astronomical Instrumentation Control. Available at: https://ntrs.nasa.gov/citations/20000082015 (Accessed: 21 November 2026).", &
"andreww (n.d.). andreww/fox [GitHub repository]. Available at: https://github.com/andreww/fox (Accessed: 21 November 2026).", &
"Barbau-Piednoir, E., Stragier, P., Roosens, N., Mazzara, M., Savini, C., Van den Eede, G. and Van den Bulcke, M. (2014). 'Inter-laboratory Testing of GMO Detection by Combinatory SYBR®Green PCR Screening (CoSYPS)', Food Analytical Methods. Available at: https://doi.org/10.1007/s12161-014-9837-3 (Accessed: 21 November 2026).", &
"Blecher, S., Horton, M. and Norrod, V. (1970). A self-study course in FORTRAN programming. Volume 1 - Textbook. Available at: https://ntrs.nasa.gov/citations/19700015982 (Accessed: 21 November 2026).", &
"Bustin, S.A., Benes, V., Garson, J.A., Hellemans, J., Huggett, J., Kubista, M., Mueller, R., Nolan, T., Pfaffl, M.W., Shipley, G.L., Vandesompele, J. and Wittwer, C.T. (2009). 'The MIQE Guidelines: Minimum Information for Publication of Quantitative Real-Time PCR Experiments', Clinical Chemistry, 55(4), pp. 611-622. Available at: https://doi.org/10.1373/clinchem.2008.112797 (Accessed: 21 November 2026).", &
"Bustin, S.A., Ruijter, J.M., van den Hoff, M.J.B., Kubista, M., Pfaffl, M.W., Shipley, G.L., Tran, N., Rödiger, S., Untergasser, A., Mueller, R., Nolan, T., Milavec, M., Burns, M.J., Huggett, J.F., Vandesompele, J. and Wittwer, C.T. (2025). 'MIQE 2.0: Revision of the Minimum Information for Publication of Quantitative Real-Time PCR Experiments Guidelines', Clinical Chemistry, 71(6), pp. 634-651. Available at: https://doi.org/10.1093/clinchem/hvaf043 (Accessed: 21 November 2026).", &
"Carroll, S.R., Garba, I., Figueroa-Rodríguez, O.L., Holbrook, J., Lovett, R., Materechera, S., Parsons, M., Raseroka, K., Rodriguez-Lonebear, D., Rowe, R., Sara, R., Walker, J.D., Anderson, J. and Hudson, M. (2020). 'The CARE Principles for Indigenous Data Governance', Data Science Journal, 19, article 43. Available at: https://doi.org/10.5334/dsj-2020-043 (Accessed: 21 November 2026).", &
"chaibio (n.d.). chaibio/chaipcr [GitHub repository]. Available at: https://github.com/chaibio/chaipcr (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2002). DEDSL - XML/DTD Syntax (CCSDS 647.3-B-1). Available at: https://public.ccsds.org/Pubs/647x3b1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2008). XML Formatted Data Unit (XFDU) Structure and Construction Rules (CCSDS 661.0-B-1). Available at: https://public.ccsds.org/Pubs/661x0b1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2009a). Spacecraft Onboard Interface Services—Subnetwork Device Discovery Service (CCSDS 854.0-M-1). Available at: https://public.ccsds.org/Pubs/854x0m1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2009b). Spacecraft Onboard Interface Services—Subnetwork Memory Access Service (CCSDS 852.0-M-1). Available at: https://public.ccsds.org/Pubs/852x0m1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2009c). Spacecraft Onboard Interface Services—Subnetwork Packet Service (CCSDS 851.0-M-1). Available at: https://public.ccsds.org/Pubs/851x0m1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2009d). Spacecraft Onboard Interface Services—Subnetwork Synchronisation Service (CCSDS 853.0-M-1). Available at: https://public.ccsds.org/Pubs/853x0m1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2009e). Spacecraft Onboard Interface Services—Subnetwork Test Service (CCSDS 855.0-M-1). Available at: https://public.ccsds.org/Pubs/855x0m1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2012). Spacecraft Onboard Interface Services—RFID-Based Inventory Management Systems (CCSDS 881.0-M-1). Available at: https://public.ccsds.org/Pubs/881x0m1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2013a). Spacecraft Onboard Interface Services (CCSDS 850.0-G-2). Available at: https://public.ccsds.org/Pubs/850x0g2.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2013b). Spacecraft Onboard Interface Systems—Low Data-Rate Wireless Communications for Spacecraft Monitoring and Control (CCSDS 882.0-M-1). Available at: https://public.ccsds.org/Pubs/882x0m1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2017a). Spacecraft Onboard Interface Services—RFID Tag Encoding Specification (CCSDS 881.1-B-1). Available at: https://public.ccsds.org/Pubs/881x1b1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2017b). Wireless Network Communications Overview for Space Mission Operations (CCSDS 880.0-G-3). Available at: https://public.ccsds.org/Pubs/880x0g3.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2018a). Data Entity Dictionary Specification Language (DEDSL)—XML/XSD Syntax (CCSDS 647.4-O-1). Available at: https://public.ccsds.org/Pubs/647x4o1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2018b). Mission Operations—Message Abstraction Layer Binding to HTTP Transport and XML Encoding (CCSDS 524.3-B-1). Available at: https://public.ccsds.org/Pubs/524x3b1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2019). Spacecraft Onboard Interface Services—XML Specification for Electronic Data Sheets (CCSDS 876.0-B-1). Available at: https://public.ccsds.org/Pubs/876x0b1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2020). XML Telemetric and Command Exchange—Version 1.2 (CCSDS 660.0-B-2). Available at: https://public.ccsds.org/Pubs/660x0b2.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2021a). CAST Flight Software as a CCSDS Onboard Reference Architecture (CCSDS 811.1-O-1). Available at: https://public.ccsds.org/Pubs/811.1o1e1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2021b). MO Services and SOIS Electronic Datasheets (CCSDS 870.10-Y-1). Available at: https://public.ccsds.org/Pubs/870x10y1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2021c). XML Telemetric and Command Exchange (XTCE) (CCSDS 660.2-G-2). Available at: https://public.ccsds.org/Pubs/660x2g2.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2021d). XML Telemetric and Command Exchange (XTCE)—Element Description (CCSDS 660.1-G-2). Available at: https://public.ccsds.org/Pubs/660x1g2.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2023). XML Specification for Navigation Data Messages (CCSDS 505.0-B-3). Available at: https://public.ccsds.org/Pubs/505x0b3e2.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2024a). Electronic Data Sheets and Dictionary of Terms for Onboard Devices and Components (CCSDS 870.0-G-1). Available at: https://public.ccsds.org/Pubs/870x0g1.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2024b). Spacecraft Onboard Interface Services—High Data Rate Wireless Proximity Network Communications (CCSDS 883.0-B-2). Available at: https://public.ccsds.org/Pubs/883x0b2.pdf (Accessed: 21 November 2026).", &
"Consultative Committee for Space Data Systems (2024c). Spacecraft Onboard Interface Services—Specification for Dictionary of Terms for Electronic Data Sheets (CCSDS 876.1-M-1). Available at: https://public.ccsds.org/Pubs/876x1m1.pdf (Accessed: 21 November 2026).", &
"d3 (n.d.a). d3/d3-format [GitHub repository]. Available at: https://github.com/d3/d3-format (Accessed: 21 November 2026).", &
"d3 (n.d.b). d3/d3-time-format [GitHub repository]. Available at: https://github.com/d3/d3-time-format (Accessed: 21 November 2026).", &
"Debode, F., Huber, I., Macarthur, R., Rischitor, P.E., Mazzara, M., Herau, V., Sebah, D., Dobnik, D., Broeders, S., Roosens, N.H., Busch, U., Berben, G., Morisset, D. and Zel, J. (2017). 'Inter-laboratory studies for the validation of two singleplex (tE9 and pea lectin) and one duplex (pat/bar) real-time PCR methods for GMO detection', Food Control, 73, pp. 452-461. Available at: https://doi.org/10.1016/j.foodcont.2016.08.037 (Accessed: 21 November 2026).", &
"European Cooperation for Space Standardization (2008). Space engineering: human factors engineering (ECSS-E-ST-10-11C, 31 July 2008). Available at: https://ecss.nl/standard/ecss-e-st-10-11c-human-factors-engineering/ (Accessed: 21 November 2026).", &
"fortran-lang (n.d.a). fortran-lang/minpack [GitHub repository]. Available at: https://github.com/fortran-lang/minpack (Accessed: 21 November 2026).", &
"fortran-lang (n.d.b). fortran-lang/stdlib [GitHub repository]. Available at: https://github.com/fortran-lang/stdlib (Accessed: 21 November 2026).", &
"fortran-lang (n.d.c). fortran-lang/test-drive [GitHub repository]. Available at: https://github.com/fortran-lang/test-drive (Accessed: 21 November 2026).", &
"fprime-community (n.d.). fprime-community/fprime-python-model [GitHub repository]. Available at: https://github.com/fprime-community/fprime-python-model (Accessed: 21 November 2026).", &
"Grohmann, L., Brünen-Nieweler, C., Nemeth, A. and Waiblinger, H.U. (2009). 'Collaborative Trial Validation Studies of Real-Time PCR-Based GMO Screening Methods for Detection of the bar Gene and the ctp2-cp4epsps Construct', Journal of Agricultural and Food Chemistry, 57(19), pp. 8913-8920. Available at: https://doi.org/10.1021/jf901598r (Accessed: 21 November 2026).", &
"Huff, V.N. and Strack, W.C. (1963). The N-body code: a general Fortran code for the numerical solution of space mechanics problems on an IBM 7090 computer. Available at: https://ntrs.nasa.gov/citations/19640000265 (Accessed: 21 November 2026).", &
"jacobwilliams (n.d.a). jacobwilliams/dop853 [GitHub repository]. Available at: https://github.com/jacobwilliams/dop853 (Accessed: 21 November 2026).", &
"jacobwilliams (n.d.b). jacobwilliams/json-fortran [GitHub repository]. Available at: https://github.com/jacobwilliams/json-fortran (Accessed: 21 November 2026).", &
"Japan Aerospace Exploration Agency (2009). Design standard: spacecraft thermal control system (JERG-2-310). Available at: https://sma.jaxa.jp/TechDoc/Docs/E_JAXA-JERG-2-310.pdf (Accessed: 21 November 2026).", &
"Japan Aerospace Exploration Agency (2021). Software development standard for spacecraft (JERG-2-610B). Available at: https://sma.jaxa.jp/TechDoc/Docs/E_JAXA-JERG-2-610B.pdf (Accessed: 21 November 2026).", &
"Jones, H.W. (2025). Common cause failures dominate and defeat redundancy (RAMS 2025, presentation). Available at: https://ntrs.nasa.gov/citations/20240013667 (Accessed: 21 November 2026).", &
"Kalendar, R. (2025). 'Comprehensive web-based platform for advanced PCR design, genotyping, synthetic biology, molecular diagnostics, and sequence analysis', Molecular Therapy Nucleic Acids, 36(4), article 102716. Available at: https://doi.org/10.1016/j.omtn.2025.102716 (Accessed: 21 November 2026).", &
"kubo-azu (n.d.). kubo-azu/Click-qPCR [GitHub repository]. Available at: https://github.com/kubo-azu/Click-qPCR (Accessed: 21 November 2026).", &
"Kubota, A. and Tajima, A. (2025). 'Click-qPCR: A Simple Tool for Interactive qPCR Data Analysis', BIO-PROTOCOL, 15(1384). Available at: https://doi.org/10.21769/bioprotoc.5513 (Accessed: 21 November 2026).", &
"Lancraft, R.E. and Caglayan, A.K. (1983). FINDS: A fault inferring nonlinear detection system. User's guide. Available at: https://ntrs.nasa.gov/citations/19840003088 (Accessed: 21 November 2026).", &
"Lefever, S., Hellemans, J., Pattyn, F., Przybylski, D.R., Taylor, C., Geurts, R., Untergasser, A., Vandesompele, J. and {on behalf of the RDML consortium} (2009). 'RDML: structured language and reporting guidelines for real-time quantitative PCR data', Nucleic Acids Research, 37(7), pp. 2065-2069. Available at: https://doi.org/10.1093/nar/gkp056 (Accessed: 21 November 2026).", &
"Lin, D., Crabtree, J., Dillo, I., Downs, R.R., Edmunds, R., Giaretta, D., De Giusti, M., L'Hours, H., Hugo, W., Jenkyns, R., Khodiyar, V., Martone, M.E., Mokrane, M., Navale, V., Petters, J., Sierman, B., Sokolova, D.V., Stockhause, M. and Westbrook, J. (2020). 'The TRUST Principles for digital repositories', Scientific Data, 7(1), article 144. Available at: https://doi.org/10.1038/s41597-020-0486-7 (Accessed: 21 November 2026).", &
"Livak, K.J. and Schmittgen, T.D. (2001). 'Analysis of Relative Gene Expression Data Using Real-Time Quantitative PCR and the 2−ΔΔCT Method', Methods, 25(4), pp. 402-408. Available at: https://doi.org/10.1006/meth.2001.1262 (Accessed: 21 November 2026).", &
"Mahmood-M-Ali (n.d.). Mahmood-M-Ali/qPCR-plate-planner [GitHub repository]. Available at: https://github.com/Mahmood-M-Ali/qPCR-plate-planner (Accessed: 21 November 2026).", &
"Maussion, G., Thomas, R.A., Demirova, I., Gu, G., Cai, E., Chen, C.X.Q., Abdian, N., Strauss, T.J.P., Kelaï, S., Nauleau-Javaudin, A., Beitel, L.K., Ramoz, N., Gorwood, P. and Durcan, T.M. (2021). 'Auto-qPCR; a python-based web app for automated and reproducible analysis of qPCR data', Scientific Reports, 11(1), article 21293. Available at: https://doi.org/10.1038/s41598-021-99727-6 (Accessed: 21 November 2026).", &
"mihaiionitabio-alt (n.d.a). mihaiionitabio-alt/lc480-ixo-qc-export [GitHub repository]. Available at: https://github.com/mihaiionitabio-alt/lc480-ixo-qc-export (Accessed: 21 November 2026).", &
"mihaiionitabio-alt (n.d.b). mihaiionitabio-alt/lc480-ixo-qc-exportv2 [GitHub repository]. Available at: https://github.com/mihaiionitabio-alt/lc480-ixo-qc-exportv2 (Accessed: 21 November 2026).", &
"mihaiionitabio-alt (n.d.c). mihaiionitabio-alt/lc480-ixo-qc-kit [GitHub repository]. Available at: https://github.com/mihaiionitabio-alt/lc480-ixo-qc-kit (Accessed: 21 November 2026).", &
"mihaiionitabio-alt (n.d.d). mihaiionitabio-alt/LIMS [GitHub repository]. Available at: https://github.com/mihaiionitabio-alt/LIMS (Accessed: 21 November 2026).", &
"mihaiionitabio-alt (n.d.e). mihaiionitabio-alt/RDMLT [GitHub repository]. Available at: https://github.com/mihaiionitabio-alt/RDMLT (Accessed: 21 November 2026).", &
"mihaiionitabio-alt (n.d.f). mihaiionitabio-alt/VIRTUALPCR-MISSYR2 [GitHub repository]. Available at: https://github.com/mihaiionitabio-alt/VIRTUALPCR-MISSYR2 (Accessed: 21 November 2026).", &
"mihaiionitabio-alt (n.d.g). mihaiionitabio-alt/zpcrweb [GitHub repository]. Available at: https://github.com/mihaiionitabio-alt/zpcrweb (Accessed: 21 November 2026).", &
"mirzaghaderi (n.d.a). mirzaghaderi/rtpcr [GitHub repository]. Available at: https://github.com/mirzaghaderi/rtpcr (Accessed: 21 November 2026).", &
"mirzaghaderi (n.d.b). mirzaghaderi/shiny_rtpcr [GitHub repository]. Available at: https://github.com/mirzaghaderi/shiny_rtpcr (Accessed: 21 November 2026).", &
"nasa (n.d.). nasa/fprime [GitHub repository]. Available at: https://github.com/nasa/fprime (Accessed: 21 November 2026).", &
"NASA Jet Propulsion Laboratory (n.d.a). F Prime data products. Available at: https://fprime.jpl.nasa.gov/latest/docs/how-to/develop/data-products/ (Accessed: 21 November 2026).", &
"NASA Jet Propulsion Laboratory (n.d.b). F Prime development practice. Available at: https://fprime.jpl.nasa.gov/latest/docs/user-manual/overview/development-practice/ (Accessed: 21 November 2026).", &
"NASA Jet Propulsion Laboratory (n.d.c). F Prime GDS command line interface. Available at: https://fprime.jpl.nasa.gov/latest/docs/user-manual/gds/gds-cli/ (Accessed: 21 November 2026).", &
"NASA Jet Propulsion Laboratory (n.d.d). F Prime integration test API guide. Available at: https://fprime.jpl.nasa.gov/latest/docs/user-manual/gds/gds-test-api-guide/ (Accessed: 21 November 2026).", &
"NASA Jet Propulsion Laboratory (n.d.e). FPP users guide. Available at: https://nasa.github.io/fpp/fpp-users-guide.html (Accessed: 21 November 2026).", &
"NASA Navigation and Ancillary Information Facility (2023). Writing a SPICE (Fortran) based program (April 2023 tutorial). Available at: https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/Tutorials/pdf/individual_docs/41_program_fortran.pdf (Accessed: 21 November 2026).", &
"National Aeronautics and Space Administration (1975). FORTRAN Automated Code Evaluation System (faces) system documentation, version 2, mod 0. Available at: https://ntrs.nasa.gov/citations/19750025673 (Accessed: 21 November 2026).", &
"National Aeronautics and Space Administration (2012). Fault management handbook, Draft 2, 2 April 2012 (NASA-HDBK-1002 (draft)). Available at: https://s3vi.ndc.nasa.gov/ssri-kb/static/resources/636372main_NASA-HDBK-1002_Draft.pdf (Accessed: 21 November 2026).", &
"National Aeronautics and Space Administration (2017). Human-rating requirements for space systems, updated with Change 2 (NPR 8705.2C). Available at: https://nodis3.gsfc.nasa.gov/npg_img/N_PR_8705_002C_/N_PR_8705_002C_.pdf (Accessed: 21 November 2026).", &
"National Aeronautics and Space Administration (2026). NASA Spaceflight Human-System Standard, Volume 2: Human Factors, Habitability, and Environmental Health (NASA-STD-3001, Volume 2, Revision F). Available at: https://www.nasa.gov/wp-content/uploads/2025/05/nasa-std-3001-vol-2.pdf (Accessed: 21 November 2026).", &
"National Space Science Data Center (1998). CDF Fortran reference manual, version 2.6 (Version 2.6, 1 October 1998).", &
"neuroeddu (n.d.). neuroeddu/Auto-qPCR [GitHub repository]. Available at: https://github.com/neuroeddu/Auto-qPCR (Accessed: 21 November 2026).", &
"Nguyen, D.D., Owen, J.W., Smith, D.A. and Lewter, W.J. (1994). A programmable heater control circuit for spacecraft. Available at: https://ntrs.nasa.gov/citations/19950004744 (Accessed: 21 November 2026).", &
"notofonts (n.d.). notofonts/noto-cjk [GitHub repository]. Available at: https://github.com/notofonts/noto-cjk (Accessed: 21 November 2026).", &
"PCRuniversum (n.d.). PCRuniversum/RDML [GitHub repository]. Available at: https://github.com/PCRuniversum/RDML (Accessed: 21 November 2026).", &
"Pfaffl, M.W. (2001). 'A new mathematical model for relative quantification in real-time RT-PCR', Nucleic Acids Research, 29(9), article 45e-45. Available at: https://doi.org/10.1093/nar/29.9.e45 (Accessed: 21 November 2026).", &
"plotly (n.d.). plotly/plotly.js [GitHub repository]. Available at: https://github.com/plotly/plotly.js (Accessed: 21 November 2026).", &
"RByers (n.d.). RByers/zpcrweb [GitHub repository]. Available at: https://github.com/RByers/zpcrweb (Accessed: 21 November 2026).", &
"RDML-consortium (n.d.). RDML-consortium/rdmlpython [GitHub repository]. Available at: https://github.com/RDML-consortium/rdmlpython (Accessed: 21 November 2026).", &
"rkalendar (n.d.). rkalendar/PCRtools [GitHub repository]. Available at: https://github.com/rkalendar/PCRtools (Accessed: 21 November 2026).", &
"Salazar, G.A. (2023). Establishing trust in NASA's Artemis campaign computer-human interface (CHI) implementation (Revision D). Available at: https://ntrs.nasa.gov/citations/20230000983 (Accessed: 21 November 2026).", &
"shellygil (n.d.). ShellyGil/PCR-Calculator [GitHub repository]. Available at: https://github.com/ShellyGil/PCR-Calculator (Accessed: 21 November 2026).", &
"Shelton, K.J., Arthur, J.J.I., Prinzel, L.J.I., Nicholas, S.N., Williams, S.P. and Bailey, R.E. (2015). Flight Test of a Head-Worn Display as an Equivalent-HUD for Terminal Operations. Available at: https://ntrs.nasa.gov/citations/20150010973 (Accessed: 21 November 2026).", &
"Thurston, E. (2026). Development of the METMAN Thermal Desktop human model for system integration (ICES-2026-465).", &
"Torres-Pomales, W. (2000). Software Fault Tolerance: A Tutorial. Available at: https://ntrs.nasa.gov/citations/20000120144 (Accessed: 21 November 2026).", &
"Untergasser, A., Hellemans, J., Pfaffl, M.W., Ruijter, J.M., van den Hoff, M.J.B., Dragomir, M.P., Adamoski, D., Dias, S.M.G., Reis, R.M., Ferracin, M., Dias‐Neto, E., Marsh, I., Kubista, M., Fabbri, M., Goel, A., Slabý, O., Knutsen, E., Chen, B., Negrini, M., Mimori, K., Pichler, M., Papatriantafyllou, M., Anfossi, S., Schmittgen, T.D., Huggett, J., Bustin, S., Vandesompele, J., Calin, G.A. and {for the HEROIC (tHe initiativE gRoup On qRT dIsClosure) Consortium} (2023). 'Disclosing quantitative RT‐PCR raw data during manuscript submission: a call for action', Molecular Oncology, 17(5), pp. 713-717. Available at: https://doi.org/10.1002/1878-0261.13418 (Accessed: 21 November 2026).", &
"Vandesompele, J., De Preter, K., Pattyn, F., Poppe, B., Van Roy, N., De Paepe, A. and Speleman, F. (2002). 'Accurate normalization of real-time quantitative RT-PCR data by geometric averaging of multiple internal control genes', Genome Biology, 3(7), article research0034.1. Available at: https://doi.org/10.1186/gb-2002-3-7-research0034 (Accessed: 21 November 2026).", &
"Waiblinger, H.U., Ernst, B., Anderson, A. and Pietsch, K. (2007). 'Validation and collaborative study of a P35S and T-nos duplex real-time PCR screening method to detect genetically modified organisms in food products', European Food Research and Technology, 226(5), pp. 1221-1228. Available at: https://doi.org/10.1007/s00217-007-0748-z (Accessed: 21 November 2026).", &
"WebAudio (n.d.). WebAudio/web-speech-api [GitHub repository]. Available at: https://github.com/WebAudio/web-speech-api (Accessed: 21 November 2026).", &
"Weighardt, F., Barbati, C., Paoletti, C., Querci, M., Kay, S., De Beuckeleer, M. and Van den Eede, G. (2004). 'Real-Time Polymerase Chain Reaction-Based Approach for Quantification of the pat Gene in the T25 Zea mays Event', Journal of AOAC INTERNATIONAL, 87(6), pp. 1342-1355. Available at: https://doi.org/10.1093/jaoac/87.6.1342 (Accessed: 21 November 2026).", &
"Wenig, P. and Odermatt, J. (2010). 'OpenChrom: a cross-platform open source software for the mass spectrometric analysis of chromatographic data', BMC Bioinformatics, 11(1), article 405. Available at: https://doi.org/10.1186/1471-2105-11-405 (Accessed: 21 November 2026).", &
"Wilkinson, M.D., Dumontier, M., Aalbersberg, I.J., Appleton, G., Axton, M., Baak, A., Blomberg, N., Boiten, J.W., da Silva Santos, L.B., Bourne, P.E., Bouwman, J., Brookes, A.J., Clark, T., Crosas, M., Dillo, I., Dumon, O., Edmunds, S., Evelo, C.T., Finkers, R., Gonzalez-Beltran, A., Gray, A.J.G., Groth, P., Goble, C., Grethe, J.S., Heringa, J., 't Hoen, P.A.C., Hooft, R., Kuhn, T., Kok, R., Kok, J., Lusher, S.J., Martone, M.E., Mons, A., Packer, A.L., Persson, B., Rocca-Serra, P., Roos, M., van Schaik, R., Sansone, S.A., Schultes, E., Sengstag, T., Slater, T., Strawn, G., Swertz, M.A., Thompson, M., van der Lei, J., van Mulligen, E., Velterop, J., Waagmeester, A., Wittenburg, P., Wolstencroft, K., Zhao, J. and Mons, B. (2016). 'The FAIR Guiding Principles for scientific data management and stewardship', Scientific Data, 3(1), article 160018. Available at: https://doi.org/10.1038/sdata.2016.18 (Accessed: 21 November 2026).", &
"Yamaguchi, S.P., Itakura, R., Inoue, S. and Otsuka, A. (2025). Common human-robotic manipulation interface: lessons learned from the ground robotic manipulation tests imitating ISS internal environments (ICES-2025-333).", &
"fortran-lang (n.d.b). fortran-lang/stdlib [GitHub repository]. Used for: mean and variance in the temperature statistics of every RDMLt export and in the startup checks (browser subset stdlib_browser_stats). Licence: MIT.", &
"jacobwilliams (n.d.b). jacobwilliams/json-fortran [GitHub repository]. Used for: JSON string escaping in the profile and provenance exports (browser subset json_fortran_browser_strings). Licence: MIT-style.", &
"Lefever, S. et al. (2009). RDML: structured language and reporting guidelines for real-time quantitative PCR data. With the RDML consortium RDML 1.3 schema. Used for: the rdml_data.xml core (dyes, samples, targets, thermal cycling conditions, reactions, amplification points); every export is validated against RDML 1.3 in the test suite.", &
"mihaiionitabio-alt (n.d.e). mihaiionitabio-alt/RDMLT [GitHub repository]. RDMLt 1.0-draft companion schema. Used for: rdmlt_data.xml (files with SHA-256, dictionary, instrument sensors and channels, conditions, temperature logs, series, acquisitions, events, analyses, reactions with signals and results).", &
"mihaiionitabio-alt (n.d.f). mihaiionitabio-alt/VIRTUALPCR-MISSYR2 [GitHub repository]. Used for: the package layout reproduced by this edition (telemetry, acquisitions, simulator record, run input, chemistry, evaluation, assay detail, temperature statistics), the startup screen design, and the origin of the thermal, chemistry and optics models ported to Fortran.", &
"National Institute of Standards and Technology (2015). Secure Hash Standard (SHS) (FIPS PUB 180-4). Available at: https://doi.org/10.6028/NIST.FIPS.180-4 (Accessed: 23 November 2026). Used for: SHA-256 digests of every manifest entry (native_codec).", &
"Deutsch, P. (1996). DEFLATE Compressed Data Format Specification version 1.3 (RFC 1951). Available at: https://doi.org/10.17487/RFC1951 (Accessed: 23 November 2026). Used for: compressed ZIP entries (fixed Huffman codes with LZ77 matching, native_codec).", &
"PKWARE Inc. (n.d.). APPNOTE.TXT - .ZIP File Format Specification. Available at: https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT (Accessed: 23 November 2026). Used for: the ZIP container of .rdmlt packages (local headers, central directory, CRC-32).", &
"notofonts (n.d.). notofonts/noto-cjk [GitHub repository]. Used for: the two-bit bitmap font of the Fortran renderer (Noto Sans CJK SC, SIL OFL 1.1), including the glyphs added for this page.", &
"lfortran (n.d.). lfortran/lfortran [GitHub repository]. Available at: https://github.com/lfortran/lfortran (Accessed: 23 November 2026). Used for: compiling the Fortran kernel to WebAssembly (LFortran 0.69).", &
"emscripten-core (n.d.). emscripten-core/emscripten [GitHub repository]. Available at: https://github.com/emscripten-core/emscripten (Accessed: 23 November 2026). Used for: linking the WebAssembly module and its browser runtime.", &
"Mullins, E.A., Salay, L.E., Durie, C.L., Bradley, N.P., Jackman, J.E., Ohi, M.D., Chazin, W.J. and Eichman, B.F. (2024). A mechanistic model of primer synthesis from catalytic structures of DNA polymerase alpha-primase. Nature Structural & Molecular Biology, 31, 777. Available at: https://doi.org/10.1038/s41594-024-01227-4 (Accessed: 24 November 2026). Used for: the rotating polymerase-DNA structure view (PDB entry 8UCU, https://doi.org/10.2210/pdb8UCU/pdb, wwPDB data CC0 1.0): C-alpha trace, template, primer, incoming dGTP, ddC and Mg2+ (native_structure).", &
"Joshi, M. (2025). ProteinDNAInterfaceAnalysis [GitHub repository]. Licence: MIT. Used for: the DNA-contact residues of the 8UCU polymerase (Naccess .int output distributed with the repository), highlighted in the structure view.", &
"Hoover, D.M. and Lubkowski, J. (2002). DNAWorks: an automated method for designing oligonucleotides for PCR-based gene synthesis. Nucleic Acids Research, 30(10), e43. Used for: an independent check of the nearest-neighbour enthalpy table used for the example primer Tm shown in the annealing scenes (no DNAWorks code is included; DNAWorks is GPL-2.0).", &
"SantaLucia, J. Jr. (1998). A unified view of polymer, dumbbell, and oligonucleotide DNA nearest-neighbor thermodynamics. Proceedings of the National Academy of Sciences USA, 95(4), 1460-1465. Available at: https://doi.org/10.1073/pnas.95.4.1460 (Accessed: 24 November 2026). Used for: nearest-neighbour duplex thermodynamics in r2_tm_nn.", &
"Owczarzy, R., Moreira, B.G., You, Y., Behlke, M.A. and Walder, J.A. (2008). Predicting stability of DNA duplexes in solutions containing magnesium and monovalent cations. Biochemistry, 47(19), 5336-5353. Available at: https://doi.org/10.1021/bi702363u (Accessed: 24 November 2026). Used for: the salt and magnesium correction in r2_tm_nn.", &
"Chai Biotechnologies Inc. (2018). Open qPCR User Manual, Revision B. Used for: the generic instrument drawings (per-tube LED and excitation filter in the heated lid, side emission filters and photodiode boards, two block thermistors, dual Peltier modules on a copper spreader, heat sink and fan), redrawn as a generic 16-tube cycler; no figure or value is reproduced.", &
"Chai Biotechnologies Inc. chaipcr open-source instrument software and Open qPCR hardware files (GitHub, chaibio). Used for: the MISSY R2 instrument model (lid and block sensor curves, LED on / off detector sampling) inherited from MISSY R2 and shown in the detector-timing animation.", &
"Bio-Rad Laboratories (n.d.). iCycler iQ Real-Time PCR Detection System Instruction Manual, catalog number 170-8740 (document 4006200 Rev E). Used for: general background on optical detection in plate cyclers; the earlier drawing adapted from it was replaced by the generic cycler.", &
"Davies, D.R., Interthal, H., Champoux, J.J. and Hol, W.G.J. (2004). Explorations of peptide and oligonucleotide binding sites of tyrosyl-DNA phosphodiesterase using vanadate complexes. Journal of Medicinal Chemistry, 47, 829. Used for: structure view 2 (PDB entry 1RFF, wwPDB data CC0 1.0), a DNA repair enzyme shown as a general protein-DNA teaching scene.", &
"Cramer, P., Larson, C.J., Verdine, G.L. and Muller, C.W. (1997). Structure of the human NF-kappaB p52 homodimer-DNA complex at 2.1 A resolution. EMBO Journal, 16, 7078. Used for: structure view 3 (PDB entry 1A3Q, wwPDB data CC0 1.0), a transcription factor shown as a general protein-DNA teaching scene.", &
"Jin, X., Gewirth, D.T. and Geiger, J.H. High resolution structure of a yeast TFIIA/TBP/TATA-box DNA complex. PDB entry 1RM1, to be published, https://doi.org/10.2210/pdb1RM1/pdb (wwPDB data CC0 1.0). Used for: structure view 4, TATA-binding protein and TFIIA on bent DNA, shown as a general protein-DNA teaching scene.", &
"Yang, X., Fu, Q. and Heidrich, W. (2024). Curriculum learning for ab initio deep learned refractive optics. Nature Communications, 15(1), 6572. Used for: background to the lens and ray-tracing concepts in the optics animation (DeepLens project, below).", &
"DeepLens: differentiable optical lens simulator (Yang, Fu, Heidrich; GitHub vccimaging/DeepLens). Licence: Apache-2.0. Used for: sequential ray tracing and wave-optics concepts behind the optics animation; no code included.", &
"Kraken Optical Simulator (KrakenOS; Herrera V., J. et al., UNAM) [GitHub repository]. Licence: GPL-3.0. Used for: sequential surface-by-surface ray tracing with Snell refraction as a model for the LED-filter-cap-wall-liquid ray tracer; no code included.", &
"raychaser: 3-D optical simulation (wezu, 2018) [GitHub repository]. Licence: BSD-style. Used for: the idea of an interactive 3-D optics bench; no code included.", &
"RayTran: ray tracer in pure Fortran (lewisfish) [GitHub repository], after P. Shirley, Ray Tracing in One Weekend. Used for: Monte Carlo ray sampling, refraction and total internal reflection in the optics animation; re-implemented.", &
"Rodrigo, S.G. (2012). Optical Properties of Nanostructured Metallic Systems: Studied with the Finite-Difference Time-Domain Method. Springer, Berlin. IrisFDTD-Academic [GitHub repository], licence AGPL. Used for: the Yee-grid FDTD scheme of the live wave panel (re-implemented, no code included).", &
"Yee, K.S. (1966). Numerical solution of initial boundary value problems involving Maxwell's equations in isotropic media. IEEE Transactions on Antennas and Propagation, 14(3), 302-307. Used for: the FDTD wave panel.", &
"Landskron, D. (2018). RADIATE (VieVS ray-tracer), TU Wien [GitHub TUW-VieVS/RADIATE]. Licence: GPL-3.0. Used for: reference for ray tracing through media with varying refractive index (step-wise index map in the optics animation); no code included.", &
"Muller, M., Charypar, D. and Gross, M. (2003). Particle-based fluid simulation for interactive applications. Proceedings of the ACM SIGGRAPH/Eurographics Symposium on Computer Animation, 154-159. Used for: the poly6, spiky and viscosity kernels of the SPH fluid animation.", &
"Zuern, J. (2016). sph-fluidsim-fortran [GitHub jzuern/sph-fluidsim-fortran]. Used for: structure of a Fortran SPH solver (density, pressure, viscosity, integration); re-implemented.", &
"molecular-dynamics-FORTRAN [GitHub repository]. Used for: velocity-Verlet molecular dynamics, here with a Langevin thermostat for the dNTP thermal motion in the 3-D DNA animation; re-implemented.", &
"particleDynamics1D [GitHub repository]. Licence: GPL-3.0. Used for: particle-tracking ideas in the enzyme-kinetics animation; no code included.", &
"Laizet, S. and Lamballais, E. (2009). High-order compact schemes for incompressible flows: a simple and efficient method with quasi-spectral accuracy. Journal of Computational Physics, 228(16), 5989-6015. Incompact3d / Xcompact3d [GitHub], licence BSD-3-Clause. Used for: finite-difference solver concepts in the live heat-equation animation (explicit second-order scheme here).", &
"OFF: Open source Finite volume Fluid dynamics code (Fortran) [GitHub repository]. Licence: GPL-3.0. Used for: reference for structured-grid conservation solvers; no code included.", &
"3Drendering / view: Fortran fast 3-D renderer (stewmasterj) [GitHub stewmasterj/3Drendering]. Licence: GPL-3.0. Used for: quaternion rotation of the 3-D scenes (re-implemented in native_theatre).", &
"FortranGL and Fortran-Engine [GitHub repositories]. Used for: structure of 3-D primitives (boxes, cylinders) and a Fortran game loop; the theatre uses its own depth-buffered software rasteriser instead of OpenGL.", &
"tiny-fizics (giorgianb) and blocktran (fortran-gaming) [GitHub repositories]. Licences: GPL-3.0 and Apache-2.0. Used for: fixed-step simulation and interactive frame loops; no code included.", &
"CAMPA Consortium. Accelerator simulation codes: a community database. Available at: https://campa-consortium.github.io/accelerator_simulation_codes/ (Accessed: 24 November 2026). Used for: particle tracking, particle-in-cell and transfer-matrix concepts behind the particle and ray animations.", &
"Chai Biotechnologies Inc. Open qPCR hardware snapshot 7 (CAD assembly 001526: renders, STEP model and bill of materials; LED, photodiode, mainboard and LCD board files). Used for: the form of the 3-D instrument (wedge chassis, sloped touchscreen, raised lid housing with knob and handle) and the order of its internal assembly (2 x 8 aluminium block with two thermistors, two Peltier modules, heat spreader, extruded heat sink, 60 mm fan, two dual-channel optics modules with 520/24 and 585/24 band-pass filters and photodiode boards, LED board). Shapes are simplified; no CAD geometry is reproduced.", &
"Chai Open qPCR [CAD model]. GrabCAD Community Library. Available at: https://grabcad.com/library/chai-open-qpcr-1 (link given by the chaipcr project, GitHub issue chaibio/chaipcr #44). Used for: the form and internal assembly order of the 3D instrument views (cited on the full-screen views); shapes are simplified and no CAD geometry is reproduced.", &
"Chai Biotechnologies (@ChaiBio). Open qPCR Real-Time PCR Thermocycler [3D mesh preview]. Sketchfab, 12 November 2014. Available at: https://sketchfab.com/3d-models/open-qpcr-real-time-pcr-thermocycler-3854ffd8d9d44b3caa3951366ab3e87a. Used for: visual reference of the exterior (chassis, lid housing, touchscreen).", &
"Chai Biotechnologies. Open qPCR User Manual. Available at: https://static.chaibio.com/spree/products/114/Open_qPCR_User_Manual.pdf, and Chai PCR GitHub repository, https://github.com/chaibio/chaipcr. Used for: specifications and software conventions of the instrument shown.", &
"GaudiLabs (Gaudenz, U.). qPocketPCR: the ultra-compact real-time PCR thermocycler. PocketPCR project. Available at: https://gaudi.ch/PocketPCR/index.php/qpocketpcr-quantitative-real-time-pcr/. Used for: background on open, low-cost real-time PCR hardware.", &
"Mulberry, G., White, K.A., Vaidya, M., Sugaya, K. and Kim, B.N. (2017). 3D printing and milling a real-time PCR device for infectious disease diagnostics. PLOS ONE. https://doi.org/10.1371/journal.pone.0179133 (PMC5460903). Used for: background on 3D-printed real-time PCR instruments.", &
"Chai Biotechnologies Inc. chaipcr instrument software (GitHub chaibio/chaipcr, Apache-2.0): protocol editor and run screens. Used for: the run-page conventions in the Fortran edition (HOLDING / CYCLING stages, step temperature and hold time, gather-data marker, STAGE / STEP status, Block Temp and Lid Temp). No code included.", &
"Wittwer, C.T., Herrmann, M.G., Gundry, C.N. and Elenitoba-Johnson, K.S.J. (2001) Real-time multiplex PCR assays. Methods, 25(4), pp. 430-442. Available at: https://doi.org/10.1006/meth.2001.1265 (Accessed: 1 December 2026).", &
"Elnifro, E.M., Ashshi, A.M., Cooper, R.J. and Klapper, P.E. (2000) Multiplex PCR: optimization and application in diagnostic virology. Clinical Microbiology Reviews, 13(4), pp. 559-570. Available at: https://doi.org/10.1128/CMR.13.4.559 (Accessed: 1 December 2026).", &
"Sint, D., Raso, L. and Traugott, M. (2012) Advances in multiplex PCR: balancing primer efficiencies and improving detection success. Methods in Ecology and Evolution, 3(5), pp. 898-905. Available at: https://doi.org/10.1111/j.2041-210X.2012.00215.x (Accessed: 1 December 2026).", &
"Livak, K.J. and Schmittgen, T.D. (2001) Analysis of relative gene expression data using real-time quantitative PCR and the 2(-Delta Delta C(T)) method. Methods, 25(4), pp. 402-408. Available at: https://doi.org/10.1006/meth.2001.1262 (Accessed: 1 December 2026).", &
"Nolan, T., Hands, R.E. and Bustin, S.A. (2006) Quantification of mRNA using real-time RT-PCR. Nature Protocols, 1(3), pp. 1559-1582. Available at: https://doi.org/10.1038/nprot.2006.236 (Accessed: 1 December 2026).", &
"Ruijter, J.M., Pfaffl, M.W., Zhao, S., Spiess, A.N., Boggy, G., Blom, J., Rutledge, R.G., Sisti, D., Lievens, A., De Preter, K., Derveaux, S., Hellemans, J. and Vandesompele, J. (2013) Evaluation of qPCR curve analysis methods for reliable biomarker discovery: Bias, resolution, precision, and implications. Methods, 59(1), pp. 32-46. Available at: https://doi.org/10.1016/j.ymeth.2012.08.011 (Accessed: 1 December 2026).", &
"Lefever, S., Hellemans, J., Pattyn, F., Przybylski, D.R., Taylor, C., Geurts, R., Untergasser, A. and Vandesompele, J. (2009) RDML: structured language and reporting guidelines for real-time quantitative PCR data. Nucleic Acids Research, 37(7), pp. 2065-2069. Available at: https://doi.org/10.1093/nar/gkp056 (Accessed: 1 December 2026).", &
"Taylor, S.C., Nadeau, K., Abbasi, M., Lachance, C., Nguyen, M. and Fenrich, J. (2019) The ultimate qPCR experiment: producing publication quality, reproducible data the first time. Trends in Biotechnology, 37(7), pp. 761-774. Available at: https://doi.org/10.1016/j.tibtech.2018.12.002 (Accessed: 1 December 2026).", &
"Ikeda, H., Lethe, B., Lehmann, F., van Baren, N., Baurain, J.F., de Smet, C., Chambost, H., Vitale, M., Moretta, A., Boon, T. and Coulie, P.G. (1997) Characterization of an antigen that is recognized on a melanoma showing partial HLA loss by CTL expressing an NK inhibitory receptor. Immunity, 6(2), pp. 199-208. Available at: https://doi.org/10.1016/S1074-7613(00)80426-4 (Accessed: 1 December 2026).", &
"European Medicines Agency (n.d.) Clinical Trials Information System: trial 2024-515114-41-00 [trial record]. Available at: https://euclinicaltrials.eu/search-for-clinical-trials/?lang=en&EUCT=2024-515114-41-00 (Accessed: 1 December 2026).", &
"NASA Jet Propulsion Laboratory (n.d.) F Prime (F') flight software framework [GitHub repository]. Available at: https://github.com/nasa/fprime (Accessed: 1 December 2026).", &
"NASA Jet Propulsion Laboratory (n.d.) FPP: the F Prime modelling language [GitHub repository]. Available at: https://github.com/nasa/fpp (Accessed: 1 December 2026).", &
"NASA Jet Propulsion Laboratory (n.d.) F Prime documentation [user guide]. Available at: https://nasa.github.io/fprime/ (Accessed: 1 December 2026).", &
"MISSY project contributors (n.d.) MISSY R2 F90 wiki [project documentation]. Available at: https://sourceforge.net/p/missy-r2-f90/wiki/Home/ (Accessed: 1 December 2026).", &
"LLVM Project contributors (n.d.) llvm-project [GitHub repository]. Available at: https://github.com/llvm/llvm-project (Accessed: 1 December 2026).", &
"WebAssembly community (n.d.) Binaryen [GitHub repository]. Available at: https://github.com/WebAssembly/binaryen (Accessed: 1 December 2026).", &
"GNU Project (n.d.) GCC, the GNU Compiler Collection: gfortran [compiler documentation]. Available at: https://gcc.gnu.org/fortran/ (Accessed: 1 December 2026).", &
"W3C Web Platform Incubator Community Group (n.d.) Web Speech API [specification]. Available at: https://wicg.github.io/speech-api/ (Accessed: 1 December 2026).", &
"World Wide Web Consortium (n.d.) WebAssembly Core Specification [specification]. Available at: https://www.w3.org/TR/wasm-core-2/ (Accessed: 1 December 2026).", &
"Rhasspy contributors (n.d.) Piper: a fast, local neural text-to-speech system [GitHub repository]. Available at: https://github.com/rhasspy/piper (Accessed: 1 December 2026).", &
"FFmpeg contributors (n.d.) FFmpeg [GitHub repository]. Available at: https://github.com/FFmpeg/FFmpeg (Accessed: 1 December 2026).", &
"Google Fonts (n.d.) Noto CJK fonts [GitHub repository]. Available at: https://github.com/notofonts/noto-cjk (Accessed: 1 December 2026).", &
"RDML consortium (n.d.) Real-time PCR Data Markup Language [format specification]. Available at: https://rdml.org/ (Accessed: 1 December 2026).", &
"Promega Corporation (n.d.) qPCR: Guidelines for Validating a Multiplex Assay. Application Note AN305. Available at: https://www.promega.com/-/media/files/resources/application-notes/pcr/an305-qpcr-guidelines-for-validating-a-multiplex-assay.pdf?la=en (Accessed: 1 December 2026).", &
"Thermo Fisher Scientific (n.d.) What is multiplexing? Multiplex qPCR basics. Available at: https://www.thermofisher.com/de/en/home/life-science/pcr/real-time-pcr/real-time-pcr-learning-center/real-time-pcr-basics/what-is-multiplex-qpcr.html (Accessed: 1 December 2026)."]
 character(len=512),parameter::bib_url(bib_count)=[character(len=512):: &
"https://doi.org/10.1038/s41591-025-03650-6", &
"https://doi.org/10.3389/fimmu.2023.1121973", &
"https://doi.org/10.1073/pnas.95.4.1460", &
"https://doi.org/10.1186/gb-2002-3-7-research0034", &
"https://doi.org/10.1186/gb-2007-8-2-r19", &
"https://doi.org/10.1093/nar/gkp045", &
"https://doi.org/10.1093/nar/29.9.e45", &
"https://doi.org/10.1038/s41594-024-01227-4", &
"https://www.rcsb.org/structure/8UCU", &
"https://www.rcsb.org/structure/1RFF", &
"https://www.rcsb.org/structure/1A3Q", &
"https://www.rcsb.org/structure/1RM1", &
"https://doi.org/10.1093/nar/gkn613", &
"https://doi.org/10.18908/lsdba.nbdc00837-000", &
"https://github.com/Kevin-Mattheus-Moerman/BodyParts3D", &
"https://github.com/Z-Anatomy/Models-of-human-anatomy", &
"https://doi.org/10.5281/zenodo.4953712", &
"https://git.bsse.ethz.ch/iber/Publications/2024_runser_simucell3d", &
"https://zenodo.org/records/10796908", &
"https://sourceforge.net/projects/missy-r2-f90/", &
"https://github.com/mihaiionitabio-alt/RDMLT", &
"https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/install_static", &
"https://ro.wikipedia.org/wiki/Curtea_de_Arge%C8%99", &
"https://github.com/lfortran/lfortran", &
"https://github.com/emscripten-core/emscripten", &
"https://github.com/fortran-lang/stdlib", &
"https://github.com/jacobwilliams/json-fortran", &
"https://github.com/RByers/zpcrweb", &
"https://github.com/microsoft/playwright", &
"https://ntrs.nasa.gov/citations/20000082015", &
"https://github.com/andreww/fox", &
"https://doi.org/10.1007/s12161-014-9837-3", &
"https://ntrs.nasa.gov/citations/19700015982", &
"https://doi.org/10.1373/clinchem.2008.112797", &
"https://doi.org/10.1093/clinchem/hvaf043", &
"https://doi.org/10.5334/dsj-2020-043", &
"https://github.com/chaibio/chaipcr", &
"https://public.ccsds.org/Pubs/647x3b1.pdf", &
"https://public.ccsds.org/Pubs/661x0b1.pdf", &
"https://public.ccsds.org/Pubs/854x0m1.pdf", &
"https://public.ccsds.org/Pubs/852x0m1.pdf", &
"https://public.ccsds.org/Pubs/851x0m1.pdf", &
"https://public.ccsds.org/Pubs/853x0m1.pdf", &
"https://public.ccsds.org/Pubs/855x0m1.pdf", &
"https://public.ccsds.org/Pubs/881x0m1.pdf", &
"https://public.ccsds.org/Pubs/850x0g2.pdf", &
"https://public.ccsds.org/Pubs/882x0m1.pdf", &
"https://public.ccsds.org/Pubs/881x1b1.pdf", &
"https://public.ccsds.org/Pubs/880x0g3.pdf", &
"https://public.ccsds.org/Pubs/647x4o1.pdf", &
"https://public.ccsds.org/Pubs/524x3b1.pdf", &
"https://public.ccsds.org/Pubs/876x0b1.pdf", &
"https://public.ccsds.org/Pubs/660x0b2.pdf", &
"https://public.ccsds.org/Pubs/811.1o1e1.pdf", &
"https://public.ccsds.org/Pubs/870x10y1.pdf", &
"https://public.ccsds.org/Pubs/660x2g2.pdf", &
"https://public.ccsds.org/Pubs/660x1g2.pdf", &
"https://public.ccsds.org/Pubs/505x0b3e2.pdf", &
"https://public.ccsds.org/Pubs/870x0g1.pdf", &
"https://public.ccsds.org/Pubs/883x0b2.pdf", &
"https://public.ccsds.org/Pubs/876x1m1.pdf", &
"https://github.com/d3/d3-format", &
"https://github.com/d3/d3-time-format", &
"https://doi.org/10.1016/j.foodcont.2016.08.037", &
"https://ecss.nl/standard/ecss-e-st-10-11c-human-factors-engineering/", &
"https://github.com/fortran-lang/minpack", &
"https://github.com/fortran-lang/stdlib", &
"https://github.com/fortran-lang/test-drive", &
"https://github.com/fprime-community/fprime-python-model", &
"https://doi.org/10.1021/jf901598r", &
"https://ntrs.nasa.gov/citations/19640000265", &
"https://github.com/jacobwilliams/dop853", &
"https://github.com/jacobwilliams/json-fortran", &
"https://sma.jaxa.jp/TechDoc/Docs/E_JAXA-JERG-2-310.pdf", &
"https://sma.jaxa.jp/TechDoc/Docs/E_JAXA-JERG-2-610B.pdf", &
"https://ntrs.nasa.gov/citations/20240013667", &
"https://doi.org/10.1016/j.omtn.2025.102716", &
"https://github.com/kubo-azu/Click-qPCR", &
"https://doi.org/10.21769/bioprotoc.5513", &
"https://ntrs.nasa.gov/citations/19840003088", &
"https://doi.org/10.1093/nar/gkp056", &
"https://doi.org/10.1038/s41597-020-0486-7", &
"https://doi.org/10.1006/meth.2001.1262", &
"https://github.com/Mahmood-M-Ali/qPCR-plate-planner", &
"https://doi.org/10.1038/s41598-021-99727-6", &
"https://github.com/mihaiionitabio-alt/lc480-ixo-qc-export", &
"https://github.com/mihaiionitabio-alt/lc480-ixo-qc-exportv2", &
"https://github.com/mihaiionitabio-alt/lc480-ixo-qc-kit", &
"https://github.com/mihaiionitabio-alt/LIMS", &
"https://github.com/mihaiionitabio-alt/RDMLT", &
"https://github.com/mihaiionitabio-alt/VIRTUALPCR-MISSYR2", &
"https://github.com/mihaiionitabio-alt/zpcrweb", &
"https://github.com/mirzaghaderi/rtpcr", &
"https://github.com/mirzaghaderi/shiny_rtpcr", &
"https://github.com/nasa/fprime", &
"https://fprime.jpl.nasa.gov/latest/docs/how-to/develop/data-products/", &
"https://fprime.jpl.nasa.gov/latest/docs/user-manual/overview/development-practice/", &
"https://fprime.jpl.nasa.gov/latest/docs/user-manual/gds/gds-cli/", &
"https://fprime.jpl.nasa.gov/latest/docs/user-manual/gds/gds-test-api-guide/", &
"https://nasa.github.io/fpp/fpp-users-guide.html", &
"https://naif.jpl.nasa.gov/pub/naif/toolkit_docs/Tutorials/pdf/individual_docs/41_program_fortran.pdf", &
"https://ntrs.nasa.gov/citations/19750025673", &
"https://s3vi.ndc.nasa.gov/ssri-kb/static/resources/636372main_NASA-HDBK-1002_Draft.pdf", &
"https://nodis3.gsfc.nasa.gov/npg_img/N_PR_8705_002C_/N_PR_8705_002C_.pdf", &
"https://www.nasa.gov/wp-content/uploads/2025/05/nasa-std-3001-vol-2.pdf", &
"", &
"https://github.com/neuroeddu/Auto-qPCR", &
"https://ntrs.nasa.gov/citations/19950004744", &
"https://github.com/notofonts/noto-cjk", &
"https://github.com/PCRuniversum/RDML", &
"https://doi.org/10.1093/nar/29.9.e45", &
"https://github.com/plotly/plotly.js", &
"https://github.com/RByers/zpcrweb", &
"https://github.com/RDML-consortium/rdmlpython", &
"https://github.com/rkalendar/PCRtools", &
"https://ntrs.nasa.gov/citations/20230000983", &
"https://github.com/ShellyGil/PCR-Calculator", &
"https://ntrs.nasa.gov/citations/20150010973", &
"", &
"https://ntrs.nasa.gov/citations/20000120144", &
"https://doi.org/10.1002/1878-0261.13418", &
"https://doi.org/10.1186/gb-2002-3-7-research0034", &
"https://doi.org/10.1007/s00217-007-0748-z", &
"https://github.com/WebAudio/web-speech-api", &
"https://doi.org/10.1093/jaoac/87.6.1342", &
"https://doi.org/10.1186/1471-2105-11-405", &
"https://doi.org/10.1038/sdata.2016.18", &
"", &
"", &
"", &
"", &
"", &
"", &
"https://doi.org/10.6028/NIST.FIPS.180-4", &
"https://doi.org/10.17487/RFC1951", &
"https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT", &
"", &
"https://github.com/lfortran/lfortran", &
"https://github.com/emscripten-core/emscripten", &
"https://doi.org/10.1038/s41594-024-01227-4", &
"", &
"", &
"https://doi.org/10.1073/pnas.95.4.1460", &
"https://doi.org/10.1021/bi702363u", &
"", &
"", &
"", &
"", &
"", &
"https://doi.org/10.2210/pdb1RM1/pdb", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"", &
"https://campa-consortium.github.io/accelerator_simulation_codes/", &
"", &
"https://grabcad.com/library/chai-open-qpcr-1", &
"https://sketchfab.com/3d-models/open-qpcr-real-time-pcr-thermocycler-3854ffd8d9d44b3caa3951366ab3e87a", &
"https://static.chaibio.com/spree/products/114/Open_qPCR_User_Manual.pdf", &
"https://gaudi.ch/PocketPCR/index.php/qpocketpcr-quantitative-real-time-pcr/", &
"https://doi.org/10.1371/journal.pone.0179133", &
"", &
"https://doi.org/10.1006/meth.2001.1265", &
"https://doi.org/10.1128/CMR.13.4.559", &
"https://doi.org/10.1111/j.2041-210X.2012.00215.x", &
"https://doi.org/10.1006/meth.2001.1262", &
"https://doi.org/10.1038/nprot.2006.236", &
"https://doi.org/10.1016/j.ymeth.2012.08.011", &
"https://doi.org/10.1093/nar/gkp056", &
"https://doi.org/10.1016/j.tibtech.2018.12.002", &
"https://doi.org/10.1016/S1074-7613(00)80426-4", &
"https://euclinicaltrials.eu/search-for-clinical-trials/?lang=en&EUCT=2024-515114-41-00", &
"https://github.com/nasa/fprime", &
"https://github.com/nasa/fpp", &
"https://nasa.github.io/fprime/", &
"https://sourceforge.net/p/missy-r2-f90/wiki/Home/", &
"https://github.com/llvm/llvm-project", &
"https://github.com/WebAssembly/binaryen", &
"https://gcc.gnu.org/fortran/", &
"https://wicg.github.io/speech-api/", &
"https://www.w3.org/TR/wasm-core-2/", &
"https://github.com/rhasspy/piper", &
"https://github.com/FFmpeg/FFmpeg", &
"https://github.com/notofonts/noto-cjk", &
"https://rdml.org/", &
"https://www.promega.com/-/media/files/resources/application-notes/pcr/an305-qpcr-guidelines-for-validating-a-multiplex-assay.pdf?la=en", &
"https://www.thermofisher.com/de/en/home/life-science/pcr/real-time-pcr/real-time-pcr-learning-center/real-time-pcr-basics/what-is-multiplex-qpcr.html"]
end module
