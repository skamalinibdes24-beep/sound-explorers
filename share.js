/* Sound Explorers – phone sharing page
   Opens from the kiosk QR code: share.html?id=<ID>. Loads that one composition from Supabase,
   plays it with the same instrument engine as the kiosk, and lets the visitor download it as a WAV file. */
(() => {
'use strict';
const CFG = window.SE_CONFIG || {};
const $ = s => document.querySelector(s);
const INST = { tabla: { name: 'Tabla', ic: '🥁' }, sitar: { name: 'Sitar', ic: '🪕' }, bansuri: { name: 'Bansuri', ic: '🎶' } };
const MOODS = { happy: { name: 'Happy', c: '#f4c04e' }, calm: { name: 'Calm', c: '#5fb7c4' }, excited: { name: 'Excited', c: '#f0705a' }, dreamy: { name: 'Dreamy', c: '#b9a6e0' } };
const id = new URLSearchParams(location.search).get('id') || '';
let comp = null, AC = null, master = null, playing = null;

function show(which) { ['loading', 'error', 'player'].forEach(k => { $('#' + k).hidden = k !== which; }); }
function fail(icon, title, text, retry) {
  $('#errIcon').textContent = icon; $('#errTitle').textContent = title; $('#errText').textContent = text;
  $('#retry').hidden = !retry; show('error');
}
const fmt = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

async function load() {
  show('loading');
  if (!/^[A-Za-z0-9]{8,32}$/.test(id)) return fail('🔍', "This link isn't complete", 'Please scan the QR code on the museum kiosk again.', false);
  if (!CFG.SUPABASE_URL || !CFG.SUPABASE_ANON_KEY) return fail('🛠️', 'Sharing is not set up yet', 'This page has not been connected to its music storage yet. Please tell a museum guide.', false);
  if (!navigator.onLine) return fail('📶', 'No internet connection', 'Connect to Wi-Fi or mobile data, then try again.', true);
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
  try {
    const res = await fetch(CFG.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/get_composition', {
      method: 'POST', signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', apikey: CFG.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + CFG.SUPABASE_ANON_KEY },
      body: JSON.stringify({ p_id: id })
    });
    if (!res.ok) throw new Error('Server error ' + res.status);
    const rows = await res.json();
    const row = Array.isArray(rows) ? rows[0] : rows;
    if (!row || !Array.isArray(row.notes) || !row.notes.length) return fail('🎵', "We couldn't find this music", 'It may have been removed, or the code was not scanned completely. Please scan the QR code again.', false);
    comp = row; render();
  } catch (e) {
    console.warn(e);
    fail('📶', "We couldn't load your music", (e.name === 'AbortError' ? 'The connection is very slow.' : 'There was a problem connecting.') + ' Please try again.', true);
  } finally { clearTimeout(to); }
}

function render() {
  const I = INST[comp.instrument] || INST.tabla, M = MOODS[comp.mood] || MOODS.happy;
  document.documentElement.style.setProperty('--mc', M.c);
  $('#title').textContent = `My ${I.name} Music`;
  const made = comp.created_at ? new Date(comp.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  $('#meta').innerHTML = '';
  [[I.ic + ' ' + I.name, ''], [M.name + ' mood', 'mood'], [comp.notes.length + ' notes', ''], [made, '']].forEach(([t, c]) => {
    if (!t) return; const s = document.createElement('span'); s.className = 'chip ' + c; s.textContent = t; $('#meta').appendChild(s);
  });
  $('#bars').innerHTML = Array.from({ length: 24 }, (_, i) => `<span style="animation-delay:${(i % 6) * 0.07}s"></span>`).join('');
  $('#notes').innerHTML = '';
  comp.notes.forEach(n => { const s = document.createElement('span'); s.textContent = (n.name || '♪') + (n.oct === 0 ? '↑' : n.oct === 2 ? '↓' : ''); $('#notes').appendChild(s); });
  $('#tAll').textContent = fmt(totalMs());
  document.title = `My ${I.name} Music – Sound Explorers`;
  show('player');
}
function totalMs() { return Math.max(...comp.notes.map(n => +n.dt || 0)) + 1500; }

function audio() {
  if (!AC) {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) throw new Error('This browser cannot play sound');
    AC = new C(); master = AC.createGain(); master.gain.value = .9;
    const comp_ = AC.createDynamicsCompressor(); master.connect(comp_); comp_.connect(AC.destination);
  }
  if (AC.state !== 'running') AC.resume();
  return AC;
}
function stop() {
  if (!playing) return;
  playing.timers.forEach(clearTimeout); cancelAnimationFrame(playing.raf);
  try { playing.g.gain.setTargetAtTime(0, AC.currentTime, .05); setTimeout(() => { try { playing.g.disconnect(); } catch (e) { } }, 400); } catch (e) { }
  playing = null;
  $('#bars').classList.remove('playing'); $('#play').textContent = '↻ PLAY AGAIN';
  document.querySelectorAll('#notes span.on').forEach(s => s.classList.remove('on'));
}
function play() {
  if (playing) { stop(); return; }
  let ctx; try { ctx = audio(); } catch (e) { alert(e.message); return; }
  const g = ctx.createGain(); g.gain.value = 1; g.connect(master);
  const t0 = ctx.currentTime + .1, chips = [...document.querySelectorAll('#notes span')], all = totalMs(), start = performance.now();
  const timers = [];
  comp.notes.forEach((n, i) => {
    window.SEAudio.play(n.inst || comp.instrument, +n.f, t0 + (+n.dt || 0) / 1000, .9, g, ctx);
    timers.push(setTimeout(() => { chips.forEach((c, j) => c.classList.toggle('on', j === i)); }, (+n.dt || 0) + 100));
  });
  timers.push(setTimeout(stop, all + 300));
  playing = { g, timers, raf: 0 };
  $('#bars').classList.add('playing'); $('#play').textContent = '■ STOP';
  const tick = () => {
    if (!playing) return;
    const ms = performance.now() - start;
    $('#fill').style.width = Math.min(100, ms / all * 100) + '%'; $('#tNow').textContent = fmt(Math.min(ms, all));
    playing.raf = requestAnimationFrame(tick);
  };
  tick();
}
async function download() {
  const b = $('#download'); b.disabled = true; b.textContent = 'Making your file…';
  try {
    const blob = await window.SEAudio.renderWav(comp.notes.map(n => ({ ...n, inst: n.inst || comp.instrument })));
    const url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = `sound-explorers-${comp.instrument}-${comp.mood}-${id}.wav`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    b.textContent = '✓ DOWNLOADED';
  } catch (e) { console.warn(e); b.textContent = '⬇ DOWNLOAD (.WAV)'; alert('Sorry, the file could not be made on this phone.'); }
  finally { setTimeout(() => { b.disabled = false; b.textContent = '⬇ DOWNLOAD (.WAV)'; }, 2500); }
}
$('#play').addEventListener('click', play);
$('#download').addEventListener('click', download);
$('#retry').addEventListener('click', load);
window.__share = { get comp() { return comp; }, get playing() { return !!playing; } };
load();
})();
