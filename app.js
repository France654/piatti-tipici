{
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/ł/g, 'l');
const ic = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
// tipi di piatto: nome e due colori per le tessere senza foto
const TIPI = { Z: ['Zuppe e stufati', '#ff9a62', '#d9502a'], R: ['Riso e cereali', '#f7c95c', '#d08a1b'], P: ['Pasta e ravioli', '#ffb84d', '#e07a1f'], C: ['Carne', '#e8705a', '#a92c26'], F: ['Pesce', '#5cc3dc', '#1f7fa3'], V: ['Verdure, uova e formaggi', '#8cc56a', '#3f8545'], B: ['Pane e ripieni', '#dcae72', '#a56a33'], D: ['Dolci', '#f49ac1', '#c4497f'] };
const CONT = { EU: 'Europa', AS: 'Asia', AF: 'Africa', NA: 'Nord e Centro America', SA: 'Sud America', OC: 'Oceania' };
const tint = t => `--t1:${TIPI[t][1]};--t2:${TIPI[t][2]}`;
const phone = () => innerWidth <= 700;
const L = { C: [], c: {}, d: {}, n: 0 };                         // catalogo
const S = { tab: 'mappa', c: null, r: null, d: null, t: '', only: '', all: false }, drafts = {};
let mine = new Map(), demo = null, db = null, assets = null, col = null, stato = 'attesa', M;
const cur = () => demo || mine;

// ---------- calcoli
const fatti = c => c.d.filter(x => cur().has(x[0])).length, perc = c => fatti(c) / c.d.length;
// percentuale di ogni regione, ricalcolata solo quando cambia il diario
let qm = null, qk = null; const quota = (p, r) => { if (qk !== cur()) { qk = cur(); qm = {}; for (const c of L.C) for (const x of c.d) if (x[4]) { const q = qm[c.id + '|' + x[4]] ??= [0, 0]; q[1]++; if (qk.has(x[0])) q[0]++; } } return qm[p + '|' + r] || [0, 1]; };
const pct = v => { const n = v * 100; return (n > 0 && n < 1 ? '<1' : Math.floor(n)) + '%'; };
const src = p => !p ? '' : /^data:image\/jpeg;base64,/.test(p) || p.startsWith('blob:') ? p : '/_blob/' + encodeURIComponent(p);
const quanti = (n, uno, più) => `${n} ${n === 1 ? uno : più}`;

// ---------- pezzi ripetuti
const thumb = x => { const m = cur().get(x[0]); return `<span class="th${m ? '' : ' no'}" style="${tint(x[1])}">${ic(x[1])}${m && m.p ? `<img src="${esc(src(m.p))}" alt="">` : ''}</span>`; };
const riga = (x, sotto) => { const m = cur().get(x[0]); return `<button class="row" data-d="${x[0]}">${thumb(x)}<span><b>${esc(x[2])}</b><small>${esc(sotto || x[3])}</small></span>${m ? `<span class="ok" aria-label="Provato${m.s ? ', ' + m.s + ' stelle su 5' : ''}">${m.s ? m.s + ic('stella') : ic('ok').replace('class="i"', 'class="i" style="fill:none;stroke:currentColor;stroke-width:2.6"')}</span>` : ''}</button>`; };
const barra = v => `<div class="bar"><i style="width:${v ? Math.max(3, v * 100) : 0}%"></i></div>`;
let tt; const toast = s => { const t = $('#toast'); t.textContent = s; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3200); };

// ---------- pannello del paese e del piatto
const pad = () => phone() ? { l: 24, r: 24, t: 80, b: innerHeight * .56 } : { l: ($('#panel').hidden ? 40 : $('#panel').offsetWidth + 50), r: 90, t: 90, b: 110 };
function paese(id, reg, vola = true) {
  if (!L.c[id]) return; const giù = $('#panel').hidden; S.c = id; S.r = reg || null; S.d = null; if (S.tab !== 'mappa') tab('mappa');
  $('#hint').hidden = true; if (giù) altezza(1); pannello(); M.scegli(id, reg); if (vola) M.vaiA(id, reg, pad());
  if (reg) $(`#pb [data-reg="${CSS.escape(reg)}"]`)?.scrollIntoView();
}
function piatto(id, vola = true) { const c = L.c[L.d[id].c], z = L.d[id].x[4], reg = z && M.ha(c.id, z) ? z : null, giù = $('#panel').hidden; const cambia = S.c !== c.id; S.c = c.id; S.r = reg; S.d = id; if (S.tab !== 'mappa') tab('mappa'); $('#hint').hidden = true; if (giù || phone()) altezza(0); pannello(); M.scegli(c.id, reg); if (vola && (cambia || giù)) M.vaiA(c.id, null, pad()); }
function chiudi() { S.c = S.d = S.r = null; pannello(); M.scegli(null); }
function pannello() {
  const p = $('#panel'), c = L.c[S.c]; if (!c || S.tab !== 'mappa') { p.hidden = true; document.body.classList.remove('aperto', 'largo'); return; }
  p.hidden = false; p.classList.toggle('wide', !!S.d); document.body.classList.add('aperto'); document.body.classList.toggle('largo', !!S.d); const X = `<button class="round" data-x aria-label="Chiudi">${ic('x')}</button>`;
  if (S.d) return vistaPiatto(L.d[S.d].x, c, X);
  $('#ph').innerHTML = `<div><h1>${esc(c.n)}</h1><p class="soft">${CONT[c.k]}</p></div>${X}`;
  const regs = [...new Set(c.d.map(x => x[4]).filter(Boolean))], f = fatti(c);
  $('#pb').innerHTML = `<div class="prog">${barra(f / c.d.length)}<b>${pct(f / c.d.length)}</b><span class="soft small">${f} di ${quanti(c.d.length, 'piatto provato', 'piatti provati')}</span></div>`
    + (regs.length > 3 ? `<div class="chips">${regs.map(r => `<button class="chip" data-r="${esc(r)}">${r === 'Ovunque' ? 'In tutto il paese' : esc(r)}</button>`).join('')}</div>` : '')
    + (regs.length ? regs.map(r => { const d = c.d.filter(x => x[4] === r); return `<h2 data-reg="${esc(r)}">${r === 'Ovunque' ? 'In tutto il paese' : esc(r)}<span>${d.filter(x => cur().has(x[0])).length} di ${d.length}</span></h2>${d.map(x => riga(x)).join('')}`; }).join('') : c.d.map(x => riga(x)).join(''));
  $('#pb').scrollTop = 0;
}
const bozza = id => drafts[id] || (m => ({ s: m.s || 0, t: m.t || '', l: m.l || '', p: m.p || '' }))(cur().get(id) || {});
function vistaPiatto(x, c, X) {
  const id = x[0], b = bozza(id), m = cur().get(id), foto = b.url || src(b.p);
  $('#ph').innerHTML = `<button class="round" data-back aria-label="Torna a ${esc(c.n)}">${ic('indietro')}</button><div><h1>${esc(x[2])}</h1><p class="soft">${esc(c.n)}${x[4] && x[4] !== 'Ovunque' ? ', ' + esc(x[4]) : ''}</p></div>${X}`;
  $('#pb').innerHTML = `<form id="f"><p style="margin-bottom:14px;font-size:17px">${esc(x[3][0].toUpperCase() + x[3].slice(1))}.</p>
  <label id="pic" style="${tint(x[1])}"><input id="file" type="file" accept="image/*">${foto ? `<img src="${esc(foto)}" alt="La tua foto di ${esc(x[2])}"><em class="glass">Cambia foto</em>` : `${ic('foto')}<span>Aggiungi la tua foto</span>`}</label>
  <fieldset id="stars"><legend>Il tuo voto</legend>${[1, 2, 3, 4, 5].map(n => `<label class="${n <= b.s ? 'on' : ''}"><input type="radio" name="s" id="s${n}" value="${n}" aria-label="${n} ${n > 1 ? 'stelle' : 'stella'} su 5"${n === b.s ? ' checked' : ''}>${ic('stella')}</label>`).join('')}</fieldset>
  <label class="f">La tua recensione<textarea id="t" maxlength="2000" placeholder="Com'era?">${esc(b.t)}</textarea></label>
  <label class="f">Dove l'hai mangiato <small>(facoltativo)</small><input id="l" maxlength="120" value="${esc(b.l)}" placeholder="Nome del posto"></label>
  <div class="acts"><button class="btn main" id="save">${m ? 'Salva' : 'Segna come provato'}</button>${m && !demo ? `<button type="button" class="btn" id="del">Togli dai provati</button>` : ''}</div><p id="msg" role="status" class="soft"></p></form>
  <section class="soon"><h2>Ristoranti</h2><p class="soft">In arrivo. Qui vedrai chi ha questo piatto nel menù, in ordine di voto degli utenti.</p><ol aria-hidden="true">${[78, 60, 69].map((w, i) => `<li>${i + 1}<i style="--w:${w}%"></i><i></i></li>`).join('')}</ol></section>`;
  $('#pb').scrollTop = 0;
}
const scrivi = () => { const id = S.d; if (!id) return; const b = drafts[id] = { ...bozza(id) }; b.t = $('#t').value; b.l = $('#l').value; b.s = +(document.querySelector('[name=s]:checked')?.value || 0); return b; };
$('#panel').addEventListener('input', e => { if (e.target.id !== 'file') { const b = scrivi(); if (b && e.target.name === 's') document.querySelectorAll('#stars label').forEach((l, i) => l.classList.toggle('on', i < b.s)); } });
$('#panel').addEventListener('change', async e => {
  if (e.target.id !== 'file' || !e.target.files[0]) return; const id = S.d, b = scrivi();
  try { const blob = await riduci(e.target.files[0], 1600, .86); b.file = blob; b.url = URL.createObjectURL(blob); if (S.d === id) { const s = $('#pb').scrollTop; pannello(); $('#pb').scrollTop = s; } }
  catch { $('#msg').textContent = 'Questa immagine non si apre. Prova con un JPEG o un PNG.'; }
});
async function riduci(f, max, q) {
  const url = URL.createObjectURL(f); try { const im = new Image(); im.src = url; await im.decode(); const r = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * r); c.height = Math.round(im.naturalHeight * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('foto')), 'image/jpeg', q)); } finally { URL.revokeObjectURL(url); }
}
const testo = b => new Promise((ok, no) => { const r = new FileReader; r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
$('#panel').addEventListener('submit', async e => {
  e.preventDefault(); const id = S.d, b = scrivi(), btn = $('#save'), msg = $('#msg');
  if (demo) { msg.textContent = 'Esci dall\'esempio per salvare i tuoi piatti.'; return; }
  btn.disabled = true; btn.textContent = 'Salvo…'; msg.textContent = ''; await pronto;
  const old = mine.get(id), v = { s: b.s, t: b.t.trim(), l: b.l.trim(), p: b.p || '', at: old?.at || Date.now(), up: Date.now() }; let nota = '';
  try {
    if (b.file) { if (!db) v.p = await testo(await riduci(b.file, 560, .72)); else if (assets) v.p = (await assets.upload(b.file)).id; else nota = 'La foto non si può caricare da qui, il resto è salvo.'; }
    if (db) await col.doc(id).set(v); else { const n = new Map(mine).set(id, v); localStorage.setItem('piatti-provati', JSON.stringify([...n])); }
    if (db && assets && old?.p && old.p !== v.p && !old.p.startsWith('data:')) assets.delete(old.p).catch(() => { });
    const prima = vinte(); mine = new Map(mine).set(id, v); delete drafts[id]; tutto(); const nuove = vinte().filter(k => !prima.includes(k));
    if (S.d === id) $('#msg').textContent = nota || 'Salvato nel diario.';
    if (nuove.length) toast('Nuova medaglia: ' + MED.find(k => k.id === nuove[0]).n);
  } catch (err) { btn.disabled = false; btn.textContent = 'Riprova'; msg.textContent = err?.code === 'quota_exceeded' || err?.name === 'QuotaExceededError' ? 'Lo spazio è finito: togli qualche foto e riprova.' : 'Non sono riuscito a salvare. Quello che hai scritto è ancora qui.'; }
});
async function togli(btn) {
  const id = S.d, m = mine.get(id); if (btn.dataset.si !== '1') { btn.dataset.si = '1'; btn.textContent = 'Sicuro? Cancella foto e voto'; return; }
  try { btn.disabled = true; if (db) await col.doc(id).delete(); const n = new Map(mine); n.delete(id); if (!db) localStorage.setItem('piatti-provati', JSON.stringify([...n])); mine = n; delete drafts[id]; if (db && assets && m?.p && !m.p.startsWith('data:')) assets.delete(m.p).catch(() => { }); tutto(); }
  catch { btn.disabled = false; $('#msg').textContent = 'Non sono riuscito a toglierlo. Riprova.'; }
}

// ---------- foglio che si trascina sul telefono: 0 tutto aperto, 1 a metà
let alt = 1; const corsa = () => $('#panel').offsetHeight - innerHeight * .54;
function altezza(n) { alt = n; $('#panel').style.setProperty('--y', phone() && n ? Math.max(0, innerHeight - 70 - innerHeight * .54) + 'px' : '0px'); }
{ let y0 = null, b0 = 0, mv = 0; const P = $('#panel');
  const giù = e => { if (!phone() || e.target.closest('button:not(#grab)')) return; y0 = e.clientY; b0 = parseFloat(P.style.getPropertyValue('--y')) || 0; mv = 0; e.currentTarget.setPointerCapture(e.pointerId); };
  const va = e => { if (y0 === null) return; mv = e.clientY - y0; P.classList.add('pull'); P.style.setProperty('--y', Math.max(0, b0 + mv) + 'px'); };
  const su = () => { if (y0 === null) return; y0 = null; P.classList.remove('pull'); if (Math.abs(mv) < 6) return altezza(alt ? 0 : 1); if (alt && mv > 90) { altezza(1); return chiudi(); } altezza(mv < -40 ? 0 : mv > 60 ? 1 : alt); };
  for (const el of [$('#grab'), $('#ph')]) { el.addEventListener('pointerdown', giù); el.addEventListener('pointermove', va); el.addEventListener('pointerup', e => { if (el.id === 'ph' && Math.abs(mv) < 6) { y0 = null; P.classList.remove('pull'); return; } su(e); }); el.addEventListener('pointercancel', su); }
  $('#grab').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); altezza(alt ? 0 : 1); } }); }
addEventListener('resize', () => altezza(alt));

// ---------- diario
function diario() {
  const T = cur(), ids = [...T.keys()].filter(i => L.d[i]).sort((a, b) => T.get(b).at - T.get(a).at), paesi = L.C.filter(fatti), pg = $('#page');
  if (stato === 'attesa' && !demo) { pg.innerHTML = '<h1>Il mio diario</h1><p class="soft" style="margin-top:14px">Carico i tuoi piatti…</p>'; return; }
  const ord = [...L.C].sort((a, b) => perc(b) - perc(a) || fatti(b) - fatti(a) || a.n.localeCompare(b.n, 'it')), lista = S.all ? ord : ord.filter(fatti);
  if (S.only && !paesi.some(c => c.id === S.only)) S.only = '';
  const vis = S.only ? ids.filter(i => L.d[i].c === S.only) : ids;
  pg.innerHTML = `<h1>Il mio diario</h1><div class="nums"><div><b>${ids.length}</b><span class="soft">${ids.length === 1 ? 'piatto provato' : 'piatti provati'} su ${L.n.toLocaleString('it')}</span></div><div><b>${paesi.length}</b><span class="soft">${paesi.length === 1 ? 'paese' : 'paesi'} su ${L.C.length}</span></div><div><b>${pct(ids.length / L.n)}</b><span class="soft">del mondo</span></div></div>
  ${stato === 'locale' && !demo ? '<p class="small soft">Salvo solo in questo browser: qui l\'archivio online non è disponibile.</p>' : ''}
  <div class="two"><section><h2>Foto e piatti</h2>${ids.length ? `${paesi.length > 1 ? `<div class="chips"><button class="chip" data-only="" aria-pressed="${!S.only}">Tutti</button>${paesi.map(c => `<button class="chip" data-only="${c.id}" aria-pressed="${S.only === c.id}">${esc(c.n)}</button>`).join('')}</div>` : ''}<div id="grid">${vis.map(i => { const { x, c } = L.d[i], m = T.get(i); return `<button class="tile" data-d="${i}" style="${tint(x[1])}">${m.p ? `<img src="${esc(src(m.p))}" alt="" loading="lazy">` : ic(x[1])}<span>${esc(x[2])}<small>${esc(L.c[c].n)}${m.s ? ', ' + m.s + ' su 5' : ''}</small></span></button>`; }).join('')}</div>`
    : `<div id="void"><p>Qui arriveranno le tue foto. Scegli un piatto dalla mappa, aggiungi la foto e dagli un voto.</p><button class="btn main" data-tab="mappa">Vai alla mappa</button><button class="btn" data-demo>Guarda un esempio</button></div>`}</section>
  <section><h2>Percentuale per paese</h2>${lista.map(c => `<button class="land" data-c="${c.id}"><b>${esc(c.n)}</b><small>${fatti(c)} di ${c.d.length} · ${pct(perc(c))}</small>${barra(perc(c))}</button>`).join('') || '<p class="soft">Ogni paese che inizi compare qui con la sua percentuale.</p>'}<button class="btn" data-all style="margin-top:14px">${S.all ? 'Solo i paesi iniziati' : `Mostra tutti i ${L.C.length}`}</button></section></div><div class="acts" style="border-top:.5px solid var(--hair);padding-top:20px;margin-top:28px"><div style="flex:1 1 100%"><h2 style="margin:0 0 4px">Copia di sicurezza</h2><p class="soft small">Il diario sta solo su questo telefono. Salva ogni tanto una copia su File o iCloud Drive.</p></div><button class="btn" data-salva>Salva una copia</button><button class="btn" data-carica>Carica una copia</button></div>`;
}

// ---------- medaglie
const conta = f => [...cur().keys()].filter(i => L.d[i] && f(L.d[i].x, L.d[i].c, cur().get(i))).length;
const regIT = () => { const r = {}; L.c.IT.d.forEach(x => { (r[x[4]] ??= [0, 0])[1]++; if (cur().has(x[0])) r[x[4]][0]++; }); return Object.values(r); };
const ORO = ['#fff3c4', '#d9a02b', '#8a5a0c'], ARG = ['#ffffff', '#b9c4cb', '#6d7a83'], BRO = ['#ffe1c9', '#c9824d', '#7a4320'];
const MED = [
  { id: 'primo', n: 'Primo assaggio', t: 'Prova il primo piatto', g: '1', f: 'c', m: BRO, e: ['#ff8a5c', '#d23a1c'], v: () => [conta(() => 1), 1] },
  { id: 'dieci', n: 'Buona forchetta', t: 'Prova 10 piatti', g: '10', f: 's', m: ARG, e: ['#ffc552', '#d98512'], v: () => [conta(() => 1), 10] },
  { id: 'cinquanta', n: 'Insaziabile', t: 'Prova 50 piatti', g: '50', f: 'e', m: ORO, e: ['#e4573f', '#8f1d1d'], v: () => [conta(() => 1), 50] },
  { id: 'paesi5', n: 'Passaporto', t: 'Assaggia 5 paesi', g: '5', f: 'e', m: BRO, e: ['#58c3dd', '#1b7598'], v: () => [L.C.filter(fatti).length, 5] },
  { id: 'paesi20', n: 'Giramondo', t: 'Assaggia 20 paesi', g: '20', f: 'c', m: ORO, e: ['#4aa3e8', '#1d4fa0'], v: () => [L.C.filter(fatti).length, 20] },
  { id: 'cont', n: 'Sei continenti', t: 'Un piatto in ognuno dei sei continenti', g: '#mondo', f: 's', m: ORO, e: ['#3fc1b0', '#0f6f6b'], v: () => [new Set(L.C.filter(fatti).map(c => c.k)).size, 6] },
  { id: 'italia', n: "Giro d'Italia", t: 'Un piatto in ognuna delle 20 regioni', g: 'IT', f: 'c', m: ORO, e: ['#86c66a', '#2f7a3f'], v: () => [regIT().filter(r => r[0]).length, 20] },
  { id: 'regione', n: 'Regione completa', t: 'Tutti i piatti di una regione, in qualsiasi paese', g: '#ok', f: 's', m: BRO, e: ['#b7d468', '#5f8a1f'], v: () => { quota('IT', ''); return Object.entries(qm).filter(([k]) => !k.endsWith('|Ovunque')).map(([, q]) => q).sort((a, b) => b[0] / b[1] - a[0] / a[1] || b[1] - a[1])[0]; } },
  { id: 'paese', n: 'Paese completo', t: 'Tutti i piatti di un paese', g: '#stella', f: 'e', m: ORO, e: ['#ffa24a', '#c9501a'], v: () => { const c = [...L.C].sort((a, b) => perc(b) - perc(a))[0]; return [fatti(c), c.d.length]; } },
  { id: 'dolci', n: 'Goloso', t: 'Prova 10 dolci', g: '#D', f: 'c', m: ARG, e: ['#f7a3c8', '#c0447c'], v: () => [conta(x => x[1] === 'D'), 10] },
  { id: 'pesce', n: 'Lupo di mare', t: 'Prova 10 piatti di pesce', g: '#F', f: 's', m: ARG, e: ['#5cc3dc', '#1a6a94'], v: () => [conta(x => x[1] === 'F'), 10] },
  { id: 'foto', n: 'Fotografo', t: 'Carica 20 foto', g: '#foto', f: 'e', m: BRO, e: ['#c79af0', '#6c3db0'], v: () => [conta((x, c, m) => m.p), 20] }];
const vinte = () => MED.filter(k => { const [a, b] = k.v(); return a >= b; }).map(k => k.id);
const forma = (f, r) => { const n = f === 'e' ? 6 : 72, p = []; if (f === 's') return `M60 ${60 - r}C${60 + r * .5} ${60 - r * .8} ${60 + r * .75} ${60 - r * .78} ${60 + r * .9} ${60 - r * .76}V${60 + r * .1}C${60 + r * .9} ${60 + r * .62} ${60 + r * .42} ${60 + r * .88} 60 ${60 + r}C${60 - r * .42} ${60 + r * .88} ${60 - r * .9} ${60 + r * .62} ${60 - r * .9} ${60 + r * .1}V${60 - r * .76}C${60 - r * .75} ${60 - r * .78} ${60 - r * .5} ${60 - r * .8} 60 ${60 - r}Z`;
  for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI - Math.PI / 2, q = f === 'c' ? r * (i % 2 ? .965 : 1) : r; p.push((60 + q * Math.cos(a)).toFixed(1) + ' ' + (60 + q * Math.sin(a)).toFixed(1)); } return 'M' + p.join('L') + 'Z'; };
function disegna(k) {
  const g = 'm-' + k.id, sim = k.g[0] === '#', j = 'stroke-linejoin="round"';
  const seg = k.g === 'IT' ? `<g transform="translate(60 60) scale(${46 / 1500}) translate(${-L.it[0]} ${-L.it[1]})"><path d="${M.italia}" fill="#fff"/></g>` : sim ? `<use href="#i-${k.g.slice(1)}" x="39" y="39" width="42" height="42" fill="${k.g === '#stella' ? '#fff' : 'none'}" stroke="#fff" stroke-width="1.7" stroke-linecap="round" ${j}/>` : `<text x="60" y="61" text-anchor="middle" dominant-baseline="central" font-family="ui-rounded,'SF Pro Rounded',-apple-system,system-ui,sans-serif" font-weight="800" font-size="${k.g.length > 1 ? 38 : 46}" letter-spacing="-1.5" fill="#fff">${k.g}</text>`;
  return `<svg class="m" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="${g}a" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="${k.m[0]}"/><stop offset=".45" stop-color="${k.m[1]}"/><stop offset=".62" stop-color="${k.m[0]}"/><stop offset="1" stop-color="${k.m[2]}"/></linearGradient><linearGradient id="${g}b" x1=".9" y1="1" x2=".1" y2="0"><stop offset="0" stop-color="${k.m[0]}"/><stop offset="1" stop-color="${k.m[2]}"/></linearGradient><linearGradient id="${g}c" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${k.e[0]}"/><stop offset="1" stop-color="${k.e[1]}"/></linearGradient><clipPath id="${g}d"><path d="${forma(k.f, 44)}"/></clipPath></defs>
  <path d="${forma(k.f, 56)}" fill="url(#${g}a)" stroke="url(#${g}a)" stroke-width="4" ${j}/><path d="${forma(k.f, 48)}" fill="url(#${g}b)" stroke="url(#${g}b)" stroke-width="3" ${j}/><path d="${forma(k.f, 44)}" fill="url(#${g}c)"/>
  <g opacity=".22" transform="translate(1.500 2.500)" style="filter:brightness(0)">${seg}</g>${seg}<path clip-path="url(#${g}d)" d="M0 0H120V38C86 30 44 44 0 74Z" fill="#fff" opacity=".2"/></svg>`;
}
function medaglie() { const v = vinte(); $('#page').innerHTML = `<h1>Medaglie</h1><p class="soft" style="margin-top:8px;font-size:17px">${v.length ? `${quanti(v.length, 'vinta', 'vinte')} su ${MED.length}` : `Ne puoi vincere ${MED.length}. La prima arriva con il primo piatto.`}</p><ul id="med">${MED.map(k => { const [a, b] = k.v(), ok = a >= b; return `<li class="${ok ? '' : 'off'}">${disegna(k)}<h3>${esc(k.n)}</h3><p>${esc(k.t)}</p>${ok ? '<p style="color:var(--tom);font-weight:650">Vinta</p>' : `${barra(a / b)}<p>${a} di ${b}</p>`}</li>`; }).join('')}</ul>`; }

// ---------- sezioni
function tab(t) {
  S.tab = t; document.querySelectorAll('#tabs button').forEach((b, i) => { const on = b.dataset.tab === t; b.toggleAttribute('aria-current', on); if (on) { b.setAttribute('aria-current', 'page'); $('#thumb').style.transform = `translateX(${i * 100}%)`; } });
  const pg = $('#page'); pg.hidden = t === 'mappa'; $('#zoom').hidden = t !== 'mappa'; if (t !== 'mappa') { $('#hint').hidden = true; pg.scrollTop = 0; } corpo(); pannello();
}
const corpo = () => { document.body.classList.toggle('prova', !!demo); $('#demo').hidden = !demo || S.tab === 'mappa' && !!S.c; if (S.tab === 'diario') diario(); else if (S.tab === 'medaglie') medaglie(); };
function tutto() { M.draw(); const pg = $('#page'), s = pg.scrollTop; corpo(); pg.scrollTop = s; if (S.tab === 'mappa' && S.c && !(S.d && drafts[S.d])) { const b = $('#pb'), s = b.scrollTop; pannello(); b.scrollTop = s; } }
const ESEMPIO = 'it-pizzoccheri it-risotto-alla-milanese it-cotoletta-alla-milanese it-panettone it-tiramisu it-trofie-al-pesto it-tagliatelle-al-ragu it-piadina-romagnola it-ribollita it-carbonara it-cacio-e-pepe it-pizza-margherita it-orecchiette-alle-cime-di-rapa it-cannoli it-arancini fr-ratatouille fr-creme-brulee fr-quiche-lorraine es-paella-valenciana es-gazpacho es-churros-con-chocolate pt-pastel-de-nata de-brezel at-sachertorte gr-moussaka gr-gyros-pita ma-harira ma-tajine-di-agnello-e-prugne jp-shoyu-ramen jp-mochi jp-okonomiyaki th-pad-thai mx-tacos-al-pastor mx-guacamole us-hamburger us-apple-pie pe-ceviche ar-empanadas'.split(' ');
function esempio(on) { demo = on ? new Map(ESEMPIO.filter(i => L.d[i]).map((i, n) => [i, { s: 3 + (n * 7 % 3), t: '', l: '', p: '', at: 1e12 - n }])) : null; S.only = ''; tutto(); if (!on) corpo(); }

// ---------- ricerca
let idx = [];
function cerca() {
  const q = norm($('#q').value.trim()), r = $('#res'); r.hidden = false; $('#qx').hidden = false; $('#hint').hidden = true;
  const chips = `<div class="chips"><button class="chip" data-dado>${ic('dado')}Sorprendimi</button>${Object.entries(TIPI).map(([k, v]) => `<button class="chip" data-t="${k}" aria-pressed="${S.t === k}">${ic(k)}${v[0]}</button>`).join('')}</div>`;
  const p = q.length ? idx.filter(e => e.q.some(w => w.startsWith(q)) || q.length > 2 && e.k.includes(q)) : idx;
  const lead = e => e.k.startsWith(q) ? 0 : 1, by = t => p.filter(e => e.t === t).sort((a, b) => lead(a) - lead(b) || a.n.localeCompare(b.n, 'it'));
  const pa = q && !S.t ? by('c').slice(0, 5) : [], re = q && !S.t ? by('r').slice(0, 3) : [], di = q || S.t ? by('d').filter(e => !S.t || e.x[1] === S.t) : [];
  r.innerHTML = chips + (pa.length + re.length ? `<h3>Paesi e regioni</h3>${pa.map(e => `<button class="row" data-c="${e.id}"><span class="th no">${ic('mondo')}</span><span><b>${esc(e.n)}</b><small>${quanti(L.c[e.id].d.length, 'piatto', 'piatti')}</small></span></button>`).join('')}${re.map(e => `<button class="row" data-c="${e.c}" data-r="${esc(e.n)}"><span class="th no">${ic('mappa')}</span><span><b>${esc(e.n)}</b><small>${esc(L.c[e.c].n)}</small></span></button>`).join('')}` : '')
    + (di.length ? `<h3>${quanti(di.length, 'piatto', 'piatti')}</h3>${di.slice(0, 40).map(e => riga(e.x, L.c[e.c].n + ', ' + e.x[3])).join('')}${di.length > 40 ? '<p class="soft small" style="padding-top:10px">Scrivi qualche lettera per restringere la lista.</p>' : ''}` : '')
    + ((q || S.t) && !pa.length && !re.length && !di.length ? '<p style="padding-top:14px">Nessun risultato. Prova con un altro nome.</p>' : '') + (!q && !S.t ? `<p class="soft small" style="padding-top:12px">${L.C.length} paesi e territori, ${L.n.toLocaleString('it')} piatti.</p>` : '');
}
const finecerca = () => { $('#res').hidden = true; $('#qx').hidden = true; $('#q').value = ''; S.t = ''; $('#q').blur(); };
$('#q').addEventListener('focus', cerca); $('#q').addEventListener('input', cerca); $('#qx').addEventListener('click', finecerca);
$('#q').addEventListener('keydown', e => { if (e.key === 'Escape') finecerca(); if (e.key === 'Enter' && $('#q').value.trim()) $('#res .row')?.click(); if (e.key === 'ArrowDown') { e.preventDefault(); $('#res .row')?.focus(); } });
$('#res').addEventListener('keydown', e => { if (e.key === 'Escape') { finecerca(); return; } const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const a = [...document.querySelectorAll('#res .row')], i = a.indexOf(document.activeElement) + d; (i < 0 ? $('#q') : a[i])?.focus(); });

// ---------- tocchi
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (!e.target.closest('#find') && !$('#res').hidden) finecerca(); return; } const a = b.dataset, inR = b.closest('#res');
  if (a.tab) return finecerca(), tab(a.tab);
  if (a.demo !== undefined) return esempio(true);
  if (a.t) { S.t = S.t === a.t ? '' : a.t; const s = $('#res .chips').scrollLeft; cerca(); $('#res .chips').scrollLeft = s; return; }
  if (a.dado !== undefined) { const d = Object.keys(L.d), i = d[Math.floor(Math.random() * d.length)]; finecerca(); return piatto(i); }
  if (a.d) { if (inR) finecerca(); return piatto(a.d); }
  if (a.c) { finecerca(); return paese(a.c, a.r); }
  if (a.r) { $(`#pb [data-reg="${CSS.escape(a.r)}"]`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); if (M.ha(S.c, a.r)) { M.scegli(S.c, a.r); if (!phone()) M.vaiA(S.c, a.r, pad()); } return; }
  if (a.x !== undefined) return chiudi(), corpo();
  if (a.back !== undefined) { const d = S.d; S.d = null; altezza(1); pannello(); const r = $(`#pb [data-d="${d}"]`); r?.scrollIntoView({ block: 'center' }); r?.focus({ preventScroll: true }); return; }
  if (a.only !== undefined) { S.only = a.only; const s = $('#page .chips').scrollLeft; diario(); $('#page .chips').scrollLeft = s; return; }
  if (a.all !== undefined) { S.all = !S.all; const s = $('#page').scrollTop; diario(); $('#page').scrollTop = s; return; }
  if (a.salva !== undefined) return window.copia.salva().catch(x => { if (x?.name !== 'AbortError') toast('Non sono riuscito a salvare la copia.'); });
  if (a.carica !== undefined) { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = () => f.files[0] && window.copia.carica(f.files[0]).then(n => toast(n ? `Copia caricata: ${quanti(n, 'piatto', 'piatti')}.` : 'Il diario era già aggiornato.'), () => toast('Questo file non è una copia dei Piatti tipici.')); return f.click(); }
  if (b.id === 'del') return togli(b); if (b.id === 'dx') return esempio(false);
  if (b.id === 'zi') return M.step(1.8); if (b.id === 'zo') return M.step(1 / 1.8); if (b.id === 'zw') return M.mondo();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && $('#res').hidden && S.c && S.tab === 'mappa') { chiudi(); corpo(); } });

// ---------- vetro liquido: dove il browser lo consente (Chrome da computer) i bordi piegano davvero la mappa sotto
function lente(el) {
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return; const r = Math.min(+el.dataset.lens, h / 2, w / 2), z = Math.min(18, r), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), a = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const cx = Math.min(Math.max(x + .5, r), w - r), cy = Math.min(Math.max(y + .5, r), h - r); let dx = x + .5 - cx, dy = y + .5 - cy; const d = Math.hypot(dx, dy) || 1, e = r - d, i = (y * w + x) * 4, f = e < z ? (1 - e / z) ** 2 : 0; a[i] = 128 - dx / d * f * 127; a[i + 1] = 128 - dy / d * f * 127; a[i + 2] = 128; a[i + 3] = 255; }
  g.putImageData(im, 0, 0); const id = 'lens-' + (el.id || 'x'); document.getElementById(id)?.remove();
  $('#lenses').insertAdjacentHTML('beforeend', `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="34" xChannelSelector="R" yChannelSelector="G"/></filter>`);
  el.style.backdropFilter = `url(#${id}) blur(5px) saturate(145%)`;
}
if (navigator.userAgentData?.brands?.some(b => b.brand === 'Chromium') && matchMedia('(pointer:fine)').matches && !matchMedia('(prefers-reduced-transparency:reduce)').matches) { const lensWatch = new ResizeObserver(es => es.forEach(e => lente(e.target))); document.querySelectorAll('[data-lens]').forEach(e => lensWatch.observe(e)); }

// ---------- archivio: ogni persona ha il suo, privato
const leggiLocale = () => { try { return new Map(JSON.parse(localStorage.getItem('piatti-provati') || '[]')); } catch { return new Map(); } };
const entro = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(r, ms, null))]);
const pronto = (async () => {
  const use = n => window.claude?.use ? window.claude.use(n) : null;
  const [d, u, a] = await Promise.all(['db', 'user', 'assets'].map(n => entro(use(n), 12000))), uid = u && await entro(u.id(), 8000);
  if (!d || !uid) { stato = 'locale'; mine = leggiLocale(); return; }
  db = d; assets = a; col = db.collection('data/users/' + uid);
  await new Promise(ok => { const t = setTimeout(() => { if (stato === 'attesa') { stato = 'lento'; toast('Non riesco ancora a leggere il tuo diario. Continuo a provare.'); if (M) tutto(); } ok(); }, 10000);
    col.onSnapshot(s => { const n = new Map; s.docs.forEach(x => n.set(x.id, x.data())); mine = n; if (!s.metadata.fromCache || n.size) stato = 'online'; if (!s.metadata.fromCache) { clearTimeout(t); ok(); } if (M) tutto(); }, () => { clearTimeout(t); stato = 'lento'; toast('Il diario online non risponde. Ricarica la pagina più tardi.'); ok(); if (M) tutto(); }); });
})();

// ---------- avvio
async function scarica(f, dire) { const r = await fetch(f); if (!r.ok) throw new Error(f); const rd = r.body.getReader(), parti = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; parti.push(value); n += value.length; dire?.(n); } return JSON.parse(await new Blob(parti).text()); }
async function start(h) {
  h ||= {}; try {
    const [C, D] = await Promise.all([scarica('piatti.json'), scarica('mappa.json', n => $('#wait').textContent = `Carico la mappa… ${Math.round(n / 1024)} KB`)]);
    L.C = C.sort((a, b) => a.n.localeCompare(b.n, 'it')); for (const c of L.C) { L.c[c.id] = c; for (const x of c.d) { L.d[x[0]] = { x, c: c.id }; L.n++; } }
    const e = (o, s) => ({ ...o, k: norm(s), q: norm(s).split(/[^a-z0-9]+/) });
    idx = L.C.flatMap(c => [e({ t: 'c', id: c.id, n: c.n }, c.n), ...[...new Set(c.d.map(x => x[4]))].filter(r => r && r !== 'Ovunque').map(r => e({ t: 'r', c: c.id, n: r }, r)), ...c.d.map(x => e({ t: 'd', c: c.id, n: x[2], x }, x[2]))]); idx.forEach(o => { const w = o.k; if (!o.q.includes(w)) o.q.push(w); });
    const it = D.paesi.find(p => p.id === 'IT'); L.it = [(it.m[0] + it.m[2]) / 2, (it.b[1] + it.b[3]) / 2];
    M = Mappa($('#map'), D, { attivo: i => !!L.c[i], nome: i => L.c[i]?.n || '', colore: i => L.c[i] ? perc(L.c[i]) : 0, regColore: (p, r) => { const [a, b] = quota(p, r); return a / b; },
      tocca(id, reg) { if (!$('#res').hidden) return finecerca(); if (!id) { if (S.c) { chiudi(); corpo(); } return; } if (!L.c[id]) return toast('Per questo territorio non ci sono ancora piatti.'); paese(id, reg); corpo(); } });
    $('#wait').remove(); $('#hint').hidden = false; scarica('regioni.json').then(l => { M.regioni(l); if (S.d && !S.r) { const z = L.d[S.d].x[4]; if (M.ha(S.c, z)) M.scegli(S.c, S.r = z); } }).catch(() => toast('I confini delle regioni non si sono caricati. Ricarica la pagina per vederli.')); Object.assign(drafts, h.drafts); if (h.demo) esempio(true); if (h.v) M.vista(h.v); tab(h.tab || 'mappa');
    if (h.d && L.d[h.d]) piatto(h.d, false); else if (h.c) paese(h.c, h.r, false);
    window.claude?.hot?.snapshot?.(() => ({ tab: S.tab, c: S.c, r: S.r, d: S.d, demo: !!demo, v: M.vista(), drafts: Object.fromEntries(Object.entries(drafts).map(([i, b]) => [i, { s: b.s, t: b.t, l: b.l, p: b.p }])) }));
  } catch (err) { console.error(err); $('#wait') && ($('#wait').textContent = 'La mappa non si è caricata. Ricarica la pagina.'); }
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
