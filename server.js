// Абай әлемі — сервер
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('./lib/db');
const C = require('./lib/content');
const G = require('./lib/game');
const V = require('./lib/views');

const PORT = +process.env.PORT || 3000;
const ADMIN_PHONE = normPhone(process.env.ADMIN_PHONE || '');
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

/* ---------- қауіпсіздік тақырыптары ---------- */
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'X-Frame-Options': 'DENY'
  });
  next();
});
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));
app.use(express.urlencoded({ extended: false, limit: '50kb' }));
app.use(express.json({ limit: '20kb' }));

/* ---------- сессия ---------- */
const COOKIE = 'abai_sid';
function cookies(req) {
  const o = {};
  (req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); });
  return o;
}
function startSession(res, req, uid) {
  const token = crypto.randomBytes(32).toString('hex');
  const exp = Date.now() + 60 * 864e5;
  db.prepare('INSERT INTO sessions(token,user_id,exp) VALUES(?,?,?)').run(token, uid, exp);
  res.cookie(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 60 * 864e5, path: '/' });
}
app.use((req, res, next) => {
  const t = cookies(req)[COOKIE];
  if (t) {
    const s = db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.exp>?').get(t, Date.now());
    if (s && !s.blocked) {
      req.user = s; req.sid = t;
      G.touchDay(s);
      req.me = G.stats(s, C.poems.length);
    }
  }
  // POST сұраулары тек өз сайтымыздан келуі керек (CSRF қорғанысы)
  if (req.method === 'POST') {
    const o = req.headers.origin || req.headers.referer || '';
    if (o) { try { if (new URL(o).host !== req.headers.host) return res.status(403).send('Forbidden'); } catch (e) { return res.status(403).send('Forbidden'); } }
  }
  next();
});
const flashOf = req => ({ saved: 'Сақталды', pass: 'Құпия сөз өзгертілді', welcome: 'Қош келдіңіз! Оқуды бастаңыз', coll: 'Коллекция таңдалды' })[req.query.m] || '';
const need = (req, res, next) => req.user ? next() : res.redirect('/kiru?next=' + encodeURIComponent(req.originalUrl));
const admin = (req, res, next) => req.user && req.user.role === 'admin' ? next() : res.status(404).send(V.notFound({ user: req.user, me: req.me }));
const P = req => ({ user: req.user, me: req.me, flash: flashOf(req) });
const readSet = uid => new Set(uid ? db.prepare('SELECT item FROM reads WHERE user_id=?').all(uid).map(r => r.item) : []);

/* ---------- телефон ---------- */
function normPhone(s) {
  let d = String(s || '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return /^7\d{10}$/.test(d) ? '+' + d : '';
}

/* ---------- кіру әрекеттерін шектеу ---------- */
const tries = new Map();
function limited(key) {
  const now = Date.now(), t = (tries.get(key) || []).filter(x => now - x < 15 * 60e3);
  tries.set(key, t);
  return t.length >= 8;
}
const hit = key => tries.set(key, [...(tries.get(key) || []), Date.now()]);

/* ---------- беттер ---------- */
const songFile = ['zhelsiz-tunde.mp3', 'zhelsiz-tunde.ogg', 'zhelsiz-tunde.m4a'].find(f => fs.existsSync(path.join(__dirname, 'public', 'audio', f)));
function quoteOfDay() {
  if (!C.quotes.length) return '';
  const d = G.dayStr(); let n = 0; for (const c of d) n = n * 31 + c.charCodeAt(0) >>> 0;
  return C.quotes[n % C.quotes.length];
}

app.get('/', (req, res) => {
  const notice = db.prepare('SELECT text FROM notices WHERE active=1 ORDER BY id DESC LIMIT 1').get();
  const top = G.allScores(C.poems.length).filter(r => r.role === 'student').sort((a, b) => b.points - a.points).slice(0, 3);
  const rs = readSet(req.user && req.user.id);
  res.send(V.home({ ...P(req), notice: notice && notice.text, quote: quoteOfDay(), song: songFile && '/audio/' + songFile, top, next: '/sozder/' + V.nextWord(rs) }));
});

app.get('/sozder', (req, res) => res.send(V.wordsList({ ...P(req), readSet: readSet(req.user && req.user.id) })));

// Мәтінді оқу уақыты: ұпай алу үшін бетте кемінде осынша секунд болу керек
const minWait = (paras, poem) => { const n = paras.join(' ').length; return poem ? Math.min(45, Math.max(10, Math.round(n / 60))) : Math.min(90, Math.max(20, Math.round(n / 45))); };
function openItem(req, item, paras, poem) {
  if (!req.user) return { isRead: false, wait: 0 };
  const isRead = !!db.prepare('SELECT 1 FROM reads WHERE user_id=? AND item=?').get(req.user.id, item);
  if (isRead) return { isRead, wait: 0 };
  db.prepare('INSERT OR IGNORE INTO views(user_id,item,at) VALUES(?,?,?)').run(req.user.id, item, Date.now());
  const v = db.prepare('SELECT at FROM views WHERE user_id=? AND item=?').get(req.user.id, item);
  return { isRead, wait: Math.max(0, Math.ceil(minWait(paras, poem) - (Date.now() - v.at) / 1000)) };
}

app.get('/sozder/:n', (req, res) => {
  const n = +req.params.n, w = C.wordByN.get(n);
  if (!w) return res.status(404).send(V.notFound(P(req)));
  const st = openItem(req, 'w' + n, w.paras, false);
  const pw = C.wordByN.get(n - 1), nw = C.wordByN.get(n + 1);
  res.send(V.reader({
    ...P(req), ...st, kind: 'word', item: 'w' + n, title: `${n}-сөз`, sub: w.title && w.title !== `${n}-сөз` ? w.title : (w.theme || ''), paras: w.paras, poem: false,
    note: C.notes('w' + n), prev: pw && ['/sozder/' + (n - 1), `${n - 1}-сөз`], next: nw && ['/sozder/' + (n + 1), `${n + 1}-сөз`], back: ['/sozder', 'Қара сөздер'], img: 'words.jpg'
  }));
});

app.get('/olender', (req, res) => res.send(V.poemsList({ ...P(req), readSet: readSet(req.user && req.user.id) })));
app.get('/olender/:id', (req, res) => {
  const p = C.poemById.get(req.params.id);
  if (!p) return res.status(404).send(V.notFound(P(req)));
  const i = C.poems.indexOf(p), pp = C.poems[i - 1], np = C.poems[i + 1];
  const st = openItem(req, 'p:' + p.id, p.stanzas, true);
  res.send(V.reader({
    ...P(req), ...st, kind: 'poem', item: 'p:' + p.id, title: p.title, sub: [p.theme, p.year].filter(Boolean).join(' · '), paras: p.stanzas, poem: true,
    note: C.notes('p:' + p.id), prev: pp && ['/olender/' + pp.id, pp.title], next: np && ['/olender/' + np.id, np.title], back: ['/olender', 'Өлеңдер'], img: 'poems.jpg'
  }));
});

app.get('/test', (req, res) => {
  const idx = C.quiz.map((_, i) => i).sort(() => Math.random() - .5).slice(0, 10);
  res.send(V.test({ ...P(req), qs: idx.map(i => ({ i, q: C.quiz[i].q, o: C.quiz[i].o })), best: req.user ? req.user.quiz_best : 0 }));
});

app.get('/reyting', (req, res) => {
  const tab = ['g', 't'].includes(req.query.t) ? req.query.t : 's';
  const all = G.allScores(C.poems.length);
  const list = all.filter(r => tab === 't' ? r.role === 'teacher' : r.role === 'student').sort((a, b) => b.points - a.points);
  const g = {};
  all.forEach(r => {
    if (!r.grp) return;
    const k = (r.grp + '|' + r.college).toUpperCase();
    const o = g[k] || (g[k] = { grp: r.grp, college: r.college, pts: 0, n: 0, t: [] });
    if (r.role === 'teacher') o.t.push(r.name); else if (r.role === 'student') { o.pts += r.points; o.n++; }
  });
  res.send(V.rating({ ...P(req), tab, list, groups: Object.values(g).filter(x => x.n).sort((a, b) => b.pts - a.pts) }));
});

app.get('/omir', (req, res) => res.send(V.life(P(req))));

/* ---------- кабинет ---------- */
app.get('/kabinet', need, (req, res) => {
  const u = req.user;
  const group = u.role === 'teacher' && u.grp ? G.allScores(C.poems.length).filter(r => r.role === 'student' && r.grp.toUpperCase() === u.grp.toUpperCase() && r.college.toUpperCase() === u.college.toUpperCase()).sort((a, b) => b.points - a.points) : [];
  res.send(V.cabinet({ ...P(req), group, err: req.query.e === 'pass' ? 'Қазіргі құпия сөз қате немесе жаңасы тым қысқа.' : '' }));
});
app.post('/kabinet/coll', need, (req, res) => {
  if (G.COLLS[req.body.coll]) db.prepare('UPDATE users SET coll=? WHERE id=?').run(req.body.coll, req.user.id);
  res.redirect('/kabinet?m=coll#coll');
});
const clean = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
app.post('/kabinet/profile', need, (req, res) => {
  const name = clean(req.body.name, 60);
  if (name) db.prepare('UPDATE users SET name=?, college=?, grp=? WHERE id=?').run(name, clean(req.body.college, 80), clean(req.body.grp, 20).toUpperCase(), req.user.id);
  res.redirect('/kabinet?m=saved');
});
app.post('/kabinet/password', need, (req, res) => {
  const p = String(req.body.pass || '');
  if (p.length < 6 || !bcrypt.compareSync(String(req.body.old || ''), req.user.pass)) return res.redirect('/kabinet?e=pass');
  db.prepare('UPDATE users SET pass=? WHERE id=?').run(bcrypt.hashSync(p, 10), req.user.id);
  db.prepare('DELETE FROM sessions WHERE user_id=? AND token<>?').run(req.user.id, req.sid);
  res.redirect('/kabinet?m=pass');
});

/* ---------- кіру, тіркелу, шығу ---------- */
const safeNext = n => (typeof n === 'string' && /^\/[^/\\]/.test(n)) ? n : '/kabinet';
app.get('/kiru', (req, res) => req.user ? res.redirect('/kabinet') : res.send(V.login({ next: req.query.next })));
app.post('/kiru', (req, res) => {
  const phone = normPhone(req.body.phone), key = 'l:' + req.ip;
  if (limited(key)) return res.status(429).send(V.login({ err: 'Тым көп әрекет. 15 минуттан кейін қайталаңыз.', phone: req.body.phone }));
  const u = phone && db.prepare('SELECT * FROM users WHERE phone=?').get(phone);
  if (!u || !bcrypt.compareSync(String(req.body.pass || ''), u.pass)) { hit(key); return res.send(V.login({ err: 'Телефон нөмірі немесе құпия сөз қате.', phone: req.body.phone, next: req.body.next })); }
  if (u.blocked) return res.send(V.login({ err: 'Аккаунтыңыз уақытша бұғатталған. Әкімшіге хабарласыңыз.' }));
  startSession(res, req, u.id);
  res.redirect(safeNext(req.body.next));
});
app.get('/tirkelu', (req, res) => req.user ? res.redirect('/kabinet') : res.send(V.register({})));
app.post('/tirkelu', (req, res) => {
  const b = req.body, v = { name: clean(b.name, 60), phone: b.phone, role: b.role === 'teacher' ? 'teacher' : 'student', college: clean(b.college, 80), grp: clean(b.grp, 20).toUpperCase(), coll: G.COLLS[b.coll] ? b.coll : '' };
  const phone = normPhone(b.phone), key = 'r:' + req.ip;
  let err = '';
  if (limited(key)) err = 'Тым көп әрекет. Кейінірек қайталаңыз.';
  else if (!v.name) err = 'Аты-жөніңізді жазыңыз.';
  else if (!phone) err = 'Телефон нөмірін дұрыс жазыңыз, мысалы: +7 700 123 45 67.';
  else if (String(b.pass || '').length < 6) err = 'Құпия сөз кемінде 6 таңба болсын.';
  else if (b.pass !== b.pass2) err = 'Құпия сөздер сәйкес емес.';
  else if (db.prepare('SELECT 1 FROM users WHERE phone=?').get(phone)) err = 'Бұл нөмір тіркелген. Кіру бетіне өтіңіз.';
  if (err) { hit(key); return res.send(V.register({ err, v })); }
  hit(key);
  const role = phone === ADMIN_PHONE ? 'admin' : v.role;
  const r = db.prepare('INSERT INTO users(phone,name,pass,role,college,grp,coll,created_at) VALUES(?,?,?,?,?,?,?,?)').run(phone, v.name, bcrypt.hashSync(String(b.pass), 10), role, v.college, v.grp, v.coll, Date.now());
  startSession(res, req, r.lastInsertRowid);
  res.redirect('/?m=welcome');
});
app.post('/shygu', (req, res) => {
  if (req.sid) db.prepare('DELETE FROM sessions WHERE token=?').run(req.sid);
  res.clearCookie(COOKIE, { path: '/' });
  res.redirect('/');
});

/* ---------- API ---------- */
app.post('/api/read', (req, res) => {
  if (!req.user) return res.status(401).json({ error: 'Кіріңіз' });
  const item = String(req.body.item || '');
  let paras, poem = false;
  if (/^w\d+$/.test(item) && C.wordByN.get(+item.slice(1))) paras = C.wordByN.get(+item.slice(1)).paras;
  else if (item.startsWith('p:') && C.poemById.get(item.slice(2))) { paras = C.poemById.get(item.slice(2)).stanzas; poem = true; }
  else return res.status(400).json({ error: 'Белгісіз мәтін' });
  const v = db.prepare('SELECT at FROM views WHERE user_id=? AND item=?').get(req.user.id, item);
  const left = v ? Math.ceil(minWait(paras, poem) - (Date.now() - v.at) / 1000) : 999;
  if (left > 0) return res.status(409).json({ error: `Тағы ${left} секунд оқыңыз`, left });
  const before = req.me;
  const r = db.prepare('INSERT OR IGNORE INTO reads(user_id,item,at) VALUES(?,?,?)').run(req.user.id, item, Date.now());
  const after = G.stats(req.user, C.poems.length);
  const c = G.COLLS[req.user.coll];
  const newItems = c ? c.items.slice(before.unlocked, after.unlocked) : [];
  const newBadges = after.badges.filter((b, i) => b.on && !before.badges[i].on).map(b => b.t);
  res.json({ ok: true, added: r.changes ? after.points - before.points : 0, points: after.points, newItems, newBadges, unit: c ? c.unit : '' });
});

app.post('/api/quiz', (req, res) => {
  const ids = String(req.body.ids || '').split(',').map(Number).filter(i => C.quiz[i]).slice(0, 10);
  const ans = Array.isArray(req.body.ans) ? req.body.ans.map(Number) : [];
  let score = 0;
  const correct = ids.map((i, k) => { if (ans[k] === C.quiz[i].a) score++; return C.quiz[i].a; });
  let added = 0, points = 0, newItems = [], newBadges = [];
  if (req.user && ids.length === 10) {
    const before = req.me;
    if (score > req.user.quiz_best) { db.prepare('UPDATE users SET quiz_best=? WHERE id=?').run(score, req.user.id); req.user.quiz_best = score; }
    const after = G.stats(req.user, C.poems.length);
    added = after.points - before.points; points = after.points;
    const c = G.COLLS[req.user.coll];
    newItems = c ? c.items.slice(before.unlocked, after.unlocked) : [];
    newBadges = after.badges.filter((b, i) => b.on && !before.badges[i].on).map(b => b.t);
  }
  res.json({ score, total: ids.length, correct, added, points, newItems, newBadges });
});

/* ---------- әкімші ---------- */
require('./lib/admin')(app, { admin, P, normPhone });

app.use((req, res) => res.status(404).send(V.notFound(P(req))));
app.use((err, req, res, next) => { console.error(err); res.status(500).send('Серверде қате шықты. Кейінірек қайталаңыз.'); });

// Ескірген сессияларды тазалау
setInterval(() => db.prepare('DELETE FROM sessions WHERE exp<?').run(Date.now()), 3600e3).unref();

app.listen(PORT, () => console.log(`Абай әлемі http://localhost:${PORT} мекенжайында іске қосылды`));
