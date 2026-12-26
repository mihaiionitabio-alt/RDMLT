/* Local RDML transport. Numerical calling and comparison belong to the Fortran engine. */
window.MissyLabRdml = (() => {
  const elements = (node, name) => Array.from(node.children).filter(el => el.localName === name);
  const first = (node, name) => elements(node, name)[0];
  const value = (node, name) => first(node, name)?.textContent.trim() || '';
  const id = node => node?.getAttribute('id')?.trim() || '';
  const numeric = text => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text) ? Number(text) : NaN;

  async function read(file, lab, engine) {
    if (file.size > 128*1024*1024) throw Error('RDML file exceeds 128 MiB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const source = await sha256(bytes);
    let xml;
    if (bytes[0] === 80 && bytes[1] === 75) {
      const archive = await openArchive(bytes);
      xml = await archive.text('rdml_data.xml');
      if (!xml) throw Error('The archive has no rdml_data.xml.');
    } else xml = new TextDecoder().decode(bytes);
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const root = doc.documentElement;
    if (doc.querySelector('parsererror') || root.localName !== 'rdml') throw Error('Expected an RDML XML document.');
    const dye = new Map(elements(root, 'target').map(t => [id(t), id(first(t, 'dyeId'))]));
    const runs = elements(root, 'experiment').flatMap(exp => elements(exp, 'run').map(run => [id(exp), run]));
    const frequencies = new Map();
    for (const [,run] of runs) frequencies.set(id(run), (frequencies.get(id(run))||0)+1);
    const rows = [], runKeys = new Set(), reactionKeys = new Set();
    for (const [experiment, runNode] of runs) {
      const runId = id(runNode);
      const run = frequencies.get(runId) > 1 ? JSON.stringify([experiment,runId]) : runId;
      if (!runId || runKeys.has(run)) throw Error('Missing or ambiguous RDML run ID.');
      runKeys.add(run);
      const reactions = elements(runNode,'react');
      let lastCycle = 0;
      for (const react of reactions) for (const data of elements(react,'data')) {
        for (const point of elements(data,'adp')) {
          const cycle = numeric(value(point,'cyc'));
          if (Number.isFinite(cycle) && cycle > lastCycle) lastCycle = cycle;
        }
      }
      for (const react of reactions) {
        const reaction = id(react), material = id(first(react,'sample'));
        for (const data of elements(react,'data')) {
          const target = id(first(data,'tar'));
          if (!reaction || !material || !target) throw Error('RDML reaction is missing its ID, sample or target.');
          const key = JSON.stringify([run,reaction,target]);
          if (reactionKeys.has(key)) throw Error('Duplicate RDML reaction/target in '+run+'.');
          reactionKeys.add(key);
          const exclusion = first(data,'excl') ? value(data,'excl') || 'Excluded by source' : '';
          const call = value(data,'cq');
          const n = numeric(call);
          // Same conservative last-cycle convention as the MISSY RDML reader.
          const atLimit = lastCycle > 0 && Math.abs(n-lastCycle) < 1e-9 &&
            !Number.isFinite(numeric(value(data,'N0'))) && !Number.isFinite(numeric(value(data,'ampEff')));
          let status = 'missing', cq = null, reason = exclusion;
          if (exclusion) status = 'invalid';
          else if (call && n !== -1) {
            if (Number.isFinite(n) && lastCycle > 0 && (n > lastCycle || atLimit)) {
              status = 'invalid';
              reason = n > lastCycle ? 'Reported Cq exceeds the last acquired cycle ('+lastCycle+').' :
                'Reported Cq equals the last acquired cycle without N0 or efficiency. Treated as undetermined.';
            } else if (Number.isFinite(n) && n >= 0) { status = 'detected'; cq = n; }
            else status = 'invalid';
          }
          const points = elements(data,'adp');
          const cycles = points.map(pt => numeric(value(pt,'cyc')));
          const fluorescence = points.map(pt => numeric(value(pt,'fluor')));
          const commonThreshold = 1;
          const common = exclusion ? {status:'invalid',cq:null,reason:'excluded'} :
            engine.crossingEvidence(cycles, fluorescence, commonThreshold);
          rows.push({lab, source, fileName:file.name, experiment, run, reaction, material, target,
            instrument:value(runNode,'instrument'), method:value(runNode,'cqDetectionMethod'),
            channel:dye.get(target)||'', status, cq, reportedCq:Number.isFinite(n)?n:null, reason:reason || (status==='missing'?'No reported Cq':''),
            commonStatus:common.status, commonCq:common.cq, commonEvidence:common, commonThreshold, cycles, fluorescence});
        }
      }
    }
    if (!rows.length) throw Error('No RDML reaction/target records were found.');
    return rows;
  }

  function map(rows, manifest) {
    if (manifest?.version !== 1 || !Array.isArray(manifest.mappings)) throw Error('Expected version 1 and a mappings array.');
    const lookup = new Map();
    for (const [i,m] of manifest.mappings.entries()) {
      if (!m || !['A','B'].includes(m.lab) ||
          ['run','material','target','commonMaterial','commonTarget'].some(k=>typeof m[k]!=='string'||!m[k].trim()))
        throw Error('Incomplete mapping at entry '+(i+1)+'.');
      const key = JSON.stringify([m.lab,m.run,m.material,m.target]);
      const entries = lookup.get(key)||[];
      entries.push(m); lookup.set(key,entries);
    }
    return rows.map(row => {
      const key = JSON.stringify([row.lab,row.run,row.material,row.target]);
      const matches = (lookup.get(key)||[]).filter(m=>!m.source || m.source===(row.fileName||row.sourceName||row.source));
      if(matches.length!==1) throw Error('Expected one mapping for '+key+'; found '+matches.length+'.');
      const m = matches[0];
      return {...row, originalMaterial:row.material, originalTarget:row.target,
        material:m.commonMaterial, target:m.commonTarget, mappedInstrument:m.instrument, mappedMethod:m.method};
    });
  }
  return {read,map};
})();
