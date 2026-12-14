// Christmas Quiz Night: live quiz server.
// Host screen: /host?key=YOUR_KEY   Players: /   (the host screen shows a QR code for it)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');
const QRCode = require('qrcode');
const CONFIG = require('./questions.js');

const PORT = process.env.PORT || 3000;
const HOST_KEY = process.env.HOST_KEY || 'christmas';
const MAX_PLAYERS = +process.env.MAX_PLAYERS || 100;
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

// ---------------------------------------------------------------- web server
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/healthz') { res.end('ok'); return; }
  if (url.pathname === '/qr.svg') {
    const text = (url.searchParams.get('u') || '').slice(0, 300) || 'https://example.com';
    try {
      const svg = await QRCode.toString(text, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0d3a2b', light: '#ffffff' } });
      res.writeHead(200, { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'no-store' }); res.end(svg);
    } catch (e) { res.writeHead(400); res.end(); }
    return;
  }
  const file = url.pathname === '/' ? 'index.html' : url.pathname === '/host' ? 'host.html' : url.pathname.slice(1);
  const full = path.join(PUBLIC, path.normalize(file));
  if (!full.startsWith(PUBLIC)) { res.writeHead(403); res.end(); return; }
  fs.readFile(full, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});
const io = new Server(server, { maxHttpBufferSize: 1e5, pingInterval: 10000, pingTimeout: 20000 });

// ---------------------------------------------------------------- game state
const players = new Map();          // pid -> {pid, name, score, sid, online, bot, last}
let G = fresh();
let timer = null, botTimers = [];
function fresh() {
  return { phase: 'lobby', pos: { round: -1, qi: -1, board: -1, total: 0 }, q: null, priv: null,
           startedAt: 0, endsAt: 0, answers: new Map(), reveal: null, lb: null, seq: 0 };
}
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯]/g, '').trim().slice(0, n);
const norm = s => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/^\s*the\s+/, '').replace(/[^a-z0-9]/g, '');

function ranked() {
  const list = [...players.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  let rank = 0, prev = null;
  list.forEach((p, i) => { if (p.score !== prev) { rank = i + 1; prev = p.score; } p.rank = rank; });
  return list;
}
const activePlayers = () => [...players.values()].filter(p => p.online || p.bot);

// ---------------------------------------------------------------- state out
function playerView(p) {
  const s = { phase: G.phase, seq: G.seq, serverNow: Date.now(), title: CONFIG.title, pos: G.pos, endsAt: G.endsAt };
  const r = CONFIG.rounds[G.pos.round];
  if (r) s.round = { num: G.pos.round + 1, of: CONFIG.rounds.length, name: r.name, title: r.title };
  if (G.q && (G.phase === 'question' || G.phase === 'reveal')) s.q = { id: G.q.id, kind: G.q.kind, text: G.q.text, options: G.q.options, time: G.q.time, label: G.q.label };
  if (G.phase === 'reveal' && G.reveal) s.reveal = { answerText: G.reveal.answerText, correctIndex: G.reveal.correctIndex };
  if (p) {
    const a = G.answers.get(p.pid);
    s.me = { pid: p.pid, name: p.name, score: p.score, rank: p.rank || null, of: players.size,
             answered: a ? (G.q && G.q.kind === 'mc' ? a.v : String(a.v)) : null,
             result: G.phase === 'reveal' ? (a ? { correct: a.correct, gained: a.gained } : { correct: false, gained: 0, missed: true }) : null };
  }
  return s;
}
function hostView() {
  const s = playerView(null);
  s.q = G.q; s.reveal = G.reveal; s.lb = G.lb; s.startedAt = G.startedAt;
  s.players = [...players.values()].map(p => ({ pid: p.pid, name: p.name, score: p.score, online: p.online, bot: !!p.bot, rank: p.rank || null }));
  s.answered = G.answers.size; s.active = activePlayers().length;
  return s;
}
function sendHost() { io.to('host').emit('host:state', hostView()); }
function sendPlayer(p) { if (p.sid && p.online) io.to(p.sid).emit('state', playerView(p)); }
function broadcast() { G.seq++; ranked(); sendHost(); players.forEach(sendPlayer); }

// ---------------------------------------------------------------- questions
function openQuestion(pub, priv) {
  clearTimeout(timer); botTimers.forEach(clearTimeout); botTimers = [];
  G.phase = 'question'; G.q = pub; G.priv = priv; G.answers = new Map(); G.reveal = null;
  G.startedAt = Date.now(); G.endsAt = G.startedAt + pub.time * 1000;
  timer = setTimeout(endQuestion, pub.time * 1000 + 400);
  players.forEach(p => { if (p.bot) scheduleBot(p); });
  broadcast();
}
function endQuestion() {
  if (G.phase !== 'question') return;
  clearTimeout(timer); botTimers.forEach(clearTimeout); botTimers = [];
  const q = G.q, limit = q.time * 1000, counts = q.options ? q.options.map(() => 0) : null;
  G.answers.forEach((a, pid) => {
    const p = players.get(pid); if (!p) return;
    a.correct = q.kind === 'mc' ? a.v === G.priv.answer : G.priv.accept.includes(norm(a.v));
    a.gained = a.correct ? Math.round(q.points * (1 - Math.min(a.t, limit) / limit / 2)) : 0;
    p.score += a.gained;
    if (counts && counts[a.v] != null) counts[a.v]++;
  });
  const fastest = [...G.answers.entries()].filter(([, a]) => a.correct).sort((x, y) => x[1].t - y[1].t).slice(0, 5)
    .map(([pid, a]) => ({ name: (players.get(pid) || {}).name || '?', t: Math.round(a.t / 100) / 10, gained: a.gained }));
  const wrong = q.kind === 'type' ? [...G.answers.values()].filter(a => !a.correct).map(a => String(a.v)).slice(0, 8) : [];
  G.reveal = { correctIndex: q.kind === 'mc' ? G.priv.answer : null, answerText: G.priv.answerText, alt: G.priv.alt || [],
               counts, correctCount: [...G.answers.values()].filter(a => a.correct).length, answeredCount: G.answers.size, fastest, wrong, fact: G.priv.fact || '' };
  G.phase = 'reveal';
  broadcast();
}
function scheduleBot(p) {
  const q = G.q, delay = 1500 + Math.random() * q.time * 700;
  botTimers.push(setTimeout(() => {
    if (G.phase !== 'question' || G.answers.has(p.pid)) return;
    let v;
    if (q.kind === 'mc') v = Math.random() < 0.6 ? G.priv.answer : Math.floor(Math.random() * q.options.length);
    else v = Math.random() < 0.5 ? G.priv.answerText : 'no idea';
    takeAnswer(p, v);
  }, delay));
}
function takeAnswer(p, v) {
  G.answers.set(p.pid, { v, t: Date.now() - G.startedAt });
  sendPlayer(p); sendHost();
  const act = activePlayers();
  if (act.length && act.every(x => G.answers.has(x.pid))) { clearTimeout(timer); timer = setTimeout(endQuestion, 900); }
}

// ---------------------------------------------------------------- sockets
io.on('connection', socket => {
  socket.emit('hello', { serverNow: Date.now(), title: CONFIG.title });

  // ----- players
  socket.on('join', (msg, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    const pid = clean(msg && msg.pid, 40), wanted = clean(msg && msg.name, 16);
    if (!pid) return reply({ error: 'Something went wrong. Reload the page.' });
    let p = players.get(pid);
    if (!p) {
      if (!wanted) return reply({ error: 'Type a name first.' });
      if ([...players.values()].filter(x => !x.bot).length >= MAX_PLAYERS) return reply({ error: 'Sorry, the game is full.' });
      let name = wanted, n = 2;
      const taken = nm => [...players.values()].some(x => x.name.toLowerCase() === nm.toLowerCase());
      while (taken(name)) name = `${wanted.slice(0, 13)} ${n++}`;
      p = { pid, name, score: 0, sid: null, online: false };
      players.set(pid, p);
    }
    p.sid = socket.id; p.online = true; socket.data.pid = pid;
    reply({ ok: true, name: p.name });
    broadcast();
  });
  socket.on('answer', msg => {
    const p = players.get(socket.data.pid);
    if (!p || G.phase !== 'question' || !msg || msg.qid !== G.q.id || G.answers.has(p.pid)) return;
    let v;
    if (G.q.kind === 'mc') { v = Number.isInteger(msg.v) && msg.v >= 0 && msg.v < G.q.options.length ? msg.v : null; if (v === null) return; }
    else { v = clean(msg.v, 40); if (!v) return; }
    takeAnswer(p, v);
  });
  socket.on('leave', () => { const pid = socket.data.pid; if (pid && players.delete(pid)) { socket.data.pid = null; broadcast(); } });

  // ----- host
  socket.on('host:auth', (key, ack) => {
    if (key !== HOST_KEY) return typeof ack === 'function' && ack({ error: 'Wrong host key.' });
    socket.data.host = true; socket.join('host');
    if (typeof ack === 'function') ack({ ok: true, config: CONFIG });
    ranked(); socket.emit('host:state', hostView());
  });
  const host = (ev, fn) => socket.on(ev, (...a) => { if (socket.data.host) fn(...a); });

  host('host:intro', ({ round }) => {
    if (!CONFIG.rounds[round]) return;
    clearTimeout(timer); G.phase = 'intro'; G.pos = { round, qi: -1, board: -1, total: 0 }; broadcast();
  });
  host('host:question', ({ round, qi }) => {
    const r = CONFIG.rounds[round], q = r && r.questions && r.questions[qi]; if (!q) return;
    G.pos = { round, qi, board: -1, total: r.questions.length };
    const id = `r${round}q${qi}-${Date.now().toString(36)}`;
    const points = q.example ? 0 : (q.points || r.points), time = q.time || r.time;
    const scored = r.questions.filter(x => !x.example), num = scored.indexOf(q) + 1;
    const label = q.example ? 'Example · no points' : `Question ${num} of ${scored.length}`;
    if (r.type === 'type') {
      openQuestion({ id, kind: 'type', text: 'What phrase is this?', time, points, label, puzzle: q.puzzle, example: !!q.example },
                   { answerText: q.answer, alt: q.accept || [], accept: [q.answer, ...(q.accept || [])].map(norm) });
    } else {
      openQuestion({ id, kind: 'mc', text: q.q, options: q.options, time, points, label },
                   { answer: q.answer, answerText: q.options[q.answer], fact: q.fact });
    }
  });
  host('host:memoryShow', ({ round, board, total }) => {
    if (!CONFIG.rounds[round]) return;
    clearTimeout(timer); G.phase = 'memory'; G.pos = { round, qi: -1, board, total }; broadcast();
  });
  host('host:memoryQuestion', ({ round, board, total, box, options, answer }) => {
    const r = CONFIG.rounds[round]; if (!r || !Array.isArray(options)) return;
    const opts = options.slice(0, 4).map(o => clean(o, 40) || '?');
    if (!(answer >= 0 && answer < opts.length)) return;
    G.pos = { round, qi: -1, board, total };
    openQuestion({ id: `r${round}b${board}-${Date.now().toString(36)}`, kind: 'mc', text: `Who is in box ${+box}?`, options: opts,
                   time: r.time, points: r.points, label: `Board ${board + 1} of ${total}`, box: +box },
                 { answer, answerText: opts[answer] });
  });
  host('host:end', () => endQuestion());
  host('host:leaderboard', ({ final }) => {
    clearTimeout(timer); G.phase = final ? 'final' : 'leaderboard';
    G.lb = ranked().map(p => ({ name: p.name, score: p.score, rank: p.rank, bot: !!p.bot })); broadcast();
  });
  host('host:lobby', () => { clearTimeout(timer); G.phase = 'lobby'; G.pos = { round: -1, qi: -1, board: -1, total: 0 }; broadcast(); });
  host('host:resetScores', () => { players.forEach(p => { p.score = 0; }); clearTimeout(timer); G = fresh(); broadcast(); });
  host('host:clearPlayers', () => {
    players.forEach(p => { if (p.sid) io.to(p.sid).emit('kicked'); }); players.clear(); clearTimeout(timer); G = fresh(); broadcast();
  });
  host('host:kick', pid => { const p = players.get(pid); if (!p) return; if (p.sid) io.to(p.sid).emit('kicked'); players.delete(pid); broadcast(); });
  host('host:bots', n => {
    const have = [...players.values()].filter(p => p.bot).length;
    for (let i = 1; i <= Math.min(+n || 0, 60); i++) {
      const pid = 'bot-' + Math.random().toString(36).slice(2, 9);
      const p = { pid, name: `Test Elf ${have + i}`, score: 0, sid: null, online: false, bot: true };
      players.set(pid, p); if (G.phase === 'question') scheduleBot(p);
    }
    broadcast();
  });
  host('host:removeBots', () => { players.forEach((p, k) => { if (p.bot) players.delete(k); }); broadcast(); });

  socket.on('disconnect', () => {
    const p = players.get(socket.data.pid);
    if (p && p.sid === socket.id) { p.online = false; sendHost(); }
  });
});

server.listen(PORT, () => {
  console.log(`Christmas Quiz Night is running on port ${PORT}`);
  console.log(`Host screen: /host?key=${HOST_KEY === 'christmas' ? 'christmas  (set HOST_KEY to change it)' : '<your HOST_KEY>'}`);
});
