'use strict';
(() => {
  const chapters = [];
  let chapter;
  for (const row of window.CatrinaCueSource.trim().split('\n')) {
    const [type, start, end, target, text] = row.split('|');
    if (type === 'CHAPTER') {
      chapter = {durationMs:Number(end), audioHash:target, cues:[], speech:[], visuals:[]};
      chapters.push(chapter);
      continue;
    }
    const cue = {type,startMs:Number(start),endMs:Number(end),target,text};
    chapter.cues.push(cue);
    (type === 'SAY' ? chapter.speech : chapter.visuals).push(cue);
  }

  const image = document.getElementById('chapter-cue-visual');
  function active(list, ms) {
    let lo = 0, hi = list.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (list[mid].startMs <= ms) lo = mid + 1;
      else hi = mid;
    }
    const cue = list[lo-1];
    return cue && ms < cue.endMs ? cue : null;
  }
  function hide() { image.hidden = true; }
  function update(number, ms) {
    const chapter = chapters[number-1];
    if (!chapter || !Number.isFinite(ms)) { hide(); return ''; }
    const visual = active(chapter.visuals, ms);
    if (visual) {
      if(image.dataset.chapter!==String(number))image.dataset.chapter=String(number);
      if (image.dataset.cue !== visual.target) {
        image.alt = visual.text;
        image.src = 'media/scene-cues/' + visual.target + '.svg';
        image.dataset.cue = visual.target;
        window.bindCatrinaModelParts(visual.target);
      }
      image.hidden = false;
    } else hide();
    return active(chapter.speech, ms)?.text || '';
  }
  window.CatrinaCues = Object.freeze({chapters, update, hide});
})();
