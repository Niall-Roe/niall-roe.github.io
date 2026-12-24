// The Word panel: notation in, a picture of the graph out. The notation is kept as the picture's description, so a graph
// can be selected later, changed and replaced. Reads and draws with the page's own code (../src).
const $ = id => document.getElementById(id), TAG = 'Existential graph: ';
let now = null, inWord = false;
function flat(s){                       // the page's classes written out, since a picture carries no style sheet
  return s.replace(/<rect class="sa"[^>]*\/>|<rect class="spotbg"[^>]*\/>/g, '')
    .replace(/<path class="cut( odd)?"/g, (m, odd) => `<path fill="${odd ? '#e6e6e6' : '#ffffff'}" stroke="#1a1a1a" stroke-width="1.5" stroke-linejoin="round"`)
    .replace(/<path class="loi[^"]*"/g, '<path fill="none" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"')
    .replace(/<circle class="branch[^"]*"/g, '<circle fill="#1a1a1a"')
    .replace(/<text class="hooknum[^"]*" /g, '<text font-family="Times New Roman" font-style="italic" font-weight="600" font-size="11" fill="#555555" ')
    .replace(/<tspan class="hookpl">/g, '<tspan font-family="Arial" font-style="normal" font-weight="400" font-size="11">')
    .replace(/<text x="([\d.]+)" y="([\d.]+)" dominant-baseline="central" /g, (m, x, y) => `<text x="${x}" y="${(+y + 4.3).toFixed(1)}" font-family="Times New Roman" font-size="14" fill="#1a1a1a" `)
    .replace(/ data-\w+="[^"]*"| class="[^"]*"/g, '');
}
const plainErr = e => { const m = String(e && e.message || e), at = m.match(/ at (\d+)$/); const t = at ? m.slice(0, at.index) + ', at character ' + (+at[1] + 1) : m; return t.replace(/ligature/g, 'line').replace(/^./, c => c.toUpperCase()).replace(/[.\s]*$/, '.'); };
function say(t, bad){ $('msg').textContent = t; $('msg').className = bad ? 'bad' : ''; }
function draw(){
  const s = $('src').value.trim(); now = null;
  try {
    if (!s) throw 0;
    const g = $('kind').value === 'fol' ? compileFormula(parseFormula(s)).graph : parseEG(s);
    const eg = writeEG(g), back = parseEG(eg);          // what is stored must draw the same graph again
    const svg = flat(svgDoc($('kind').value === 'fol' ? back : g, {shade: $('shade').checked, wobble: true, raised: false, pad: 4, hookNumbers: $('nums').checked}));
    const [, w, h] = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
    now = {svg, w: +w, h: +h, eg: $('kind').value === 'fol' ? eg : s};
    $('see').innerHTML = svg;
    let r = ''; try { r = fmtFull(sugar(readGraph(g))); } catch (e) {}
    say(r);
  } catch (e) { $('see').innerHTML = ''; if (e) say(plainErr(e), true); else say(''); }
  $('put').disabled = $('swap').disabled = !now || !inWord;
}
function png(n){                        // five dots to the pixel: sharp in print
  return new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'), k = 5; c.width = Math.ceil(n.w * k); c.height = Math.ceil(n.h * k);
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/png').split(',')[1]); }; im.onerror = () => no(new Error('The graph could not be drawn')); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(n.svg); });
}
async function insert(swap){
  if (!now) return; const n = now, k = +$('size').value * 0.75;     // Word measures in points
  $('put').disabled = $('swap').disabled = true;
  try {
    const b = await png(n);
    await Word.run(async cx => {
      const sel = cx.document.getSelection(); let pic;
      if (swap) { const old = sel.inlinePictures.getFirstOrNullObject(); old.load('isNullObject,altTextDescription'); await cx.sync();
        if (old.isNullObject || !(old.altTextDescription || '').startsWith(TAG)) throw new Error('Select a graph in the document first');
        pic = old.insertInlinePictureFromBase64(b, 'Replace'); }
      else pic = sel.insertInlinePictureFromBase64(b, 'End');
      pic.lockAspectRatio = true; pic.width = n.w * k; pic.height = n.h * k; pic.altTextDescription = TAG + n.eg;
      if (!swap) pic.getRange('End').select();
      await cx.sync();
    });
    say(swap ? 'Replaced.' : 'Inserted.');
  } catch (e) { say(plainErr(e), true); }
  $('put').disabled = $('swap').disabled = !now;
}
async function look(){                  // a graph selected in the document comes back into the box
  try { await Word.run(async cx => { const p = cx.document.getSelection().inlinePictures.getFirstOrNullObject(); p.load('isNullObject,altTextDescription'); await cx.sync();
    const d = p.isNullObject ? '' : p.altTextDescription || '', mine = d.startsWith(TAG); $('swap').hidden = !mine;
    if (mine && d !== look.last) { $('kind').value = 'eg'; $('src').value = d.slice(TAG.length); draw(); } look.last = mine ? d : ''; }); } catch (e) {}
}
$('take').onclick = async () => { try { await Word.run(async cx => { const r = cx.document.getSelection(); r.load('text'); await cx.sync();
    const s = r.text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").trim(); if (!s) { say('Select some text in the document first.', true); return; }
    let k = 'eg'; try { parseEG(s); } catch (e) { try { parseFormula(s); k = 'fol'; } catch (f) {} } $('kind').value = k; $('src').value = s; draw(); }); } catch (e) { say(plainErr(e), true); } };
$('src').oninput = $('kind').onchange = $('shade').onchange = $('nums').onchange = draw;
$('put').onclick = () => insert(false); $('swap').onclick = () => insert(true);
$('take').disabled = true; draw();
if (window.Office) Office.onReady(i => { inWord = !!(i && i.host === 'Word'); $('take').disabled = !inWord; draw();
  if (inWord) { Office.context.document.addHandlerAsync(Office.EventType.DocumentSelectionChanged, look); look(); } });
