'use strict';
// Codes are the public target numbers in each engine's native_console_view ABI.
window.MissyNativeDestinations = Object.freeze({
  catrina: [
    ['ch1','What CATRINA is','Foundations'], ['ch2','Genes, DNA and RNA','Foundations'],
    ['ch3','PRAME and T cells','Foundations'], ['ch4','RT-qPCR','PCR'],
    ['ch5','The Cq value','PCR'], ['ch6','Reference genes','PCR'],
    ['ch7','Controls and faults','Interpretation'], ['ch8','T-cell tracking','Interpretation'],
    ['ch9','Simulation limits','Interpretation']
  ].map(([id,label,category],i)=>({id,label,category,code:i+1})),
  r2: [
    ['home','Instrument home','How do I set up?'], ['scenarios','PCR fault scenarios','How do I set up?'],
    ['profile','Protocol and profile','How do I set up?'], ['results','Run results','What changed?'],
    ['theatre','Resume theatre','How does it work?'], ['thermal','Temperature trace','How is heat controlled?'],
    ['optics','Optical schematic','How is light measured?'], ['electrical','Thermal electronics','How is heat controlled?'],
    ['references','References','How do I set up?'], ['load','Load run files','How do I set up?'], ['virtual','Virtual PCR','How do I set up?'],
    ['matrix','Crosstalk matrix','How is light measured?'], ['components','View catalogue','What is inside?'],
    ['fault-drawing','Fault drawing','What is inside?'], ['drawing','Instrument drawing','What is inside?'],
    ['cutaway','3D assembly','What is inside?'], ['molecule','Molecular structure','What is inside?'],
    ['amplification','Amplification graph','What changed?'], ['theatre-instrument','Instrument cutaway','How does it work?'],
    ['theatre-dna','DNA cycling','How does it work?'], ['theatre-electrical','Electrical circuit','How is heat controlled?'],
    ['theatre-heat','Block heating','How is heat controlled?'], ['theatre-optics','Optical ray tracing','How is light measured?'],
    ['theatre-fluid','Well fluid','How does it work?'], ['theatre-enzyme','Enzyme kinetics','How does it work?'],
    ['theatre-surface','Amplification surface','How does it work?'], ['theatre-zoom','Active-site zoom','How does it work?']
  ].map(([id,label,category],i)=>({id,label,category,code:i+1}))
});
