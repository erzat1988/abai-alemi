// Әкімші беті: тек role='admin' пайдаланушыға көрінеді
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('./db');
const C = require('./content');
const G = require('./game');
const V = require('./views');
const { h } = V;

const NAV = [['/admin', 'Жалпы көрініс'], ['/admin/users', 'Қатысушылар'], ['/admin/notices', 'Хабарландыру'], ['/admin/content', 'Мазмұн']];
function page(req, cur, title, inner, msg) {
  const body = `${V.phead('', 'Әкімші беті', '')}
<section class="band" style="padding-top:8px"><div class="wrap adm">
 <nav aria-label="Әкімші мәзірі">${NAV.map(([u, t]) => `<a href="${u}"${u === cur ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a href="/admin/export.csv">CSV жүктеу</a></nav>
 <div><h2 style="margin-bottom:20px">${title}</h2>${msg ? `<p class="ok">${h(msg)}</p>` : ''}${inner}</div>
</div></section>`;
  return V.layout({ title: 'Әкімші', user: req.user, me: req.me, active: '/admin', body });
}
const fmtDate = t => { const d = new Date(t + 5 * 3600e3); return d.toISOString().slice(0, 16).replace('T', ' '); };
const ROLE = { student: 'Студент', teacher: 'Мұғалім', admin: 'Әкімші' };

module.exports = function (app, { admin }) {
  /* ---------- жалпы көрініс ---------- */
  app.get('/admin', admin, (req, res) => {
    const all = G.allScores(C.poems.length, true);
    const today = G.dayStr();
    const k = {
      st: all.filter(r => r.role === 'student').length, te: all.filter(r => r.role === 'teacher').length,
      gr: new Set(all.filter(r => r.grp).map(r => (r.grp + '|' + r.college).toUpperCase())).size,
      reads: db.prepare('SELECT COUNT(*) c FROM reads').get().c,
      act: db.prepare('SELECT COUNT(*) c FROM visits WHERE day=?').get(today).c,
      avg: all.length ? Math.round(all.reduce((s, r) => s + r.points, 0) / all.length) : 0
    };
    const days = [];
    for (let i = 13; i >= 0; i--) { const d = G.dayStr(new Date(Date.now() - i * 864e5)); days.push([d, db.prepare('SELECT COUNT(*) c FROM visits WHERE day=?').get(d).c]); }
    const mx = Math.max(1, ...days.map(d => d[1]));
    const top = db.prepare('SELECT item, COUNT(*) c FROM reads GROUP BY item ORDER BY c DESC LIMIT 10').all();
    const tm = Math.max(1, ...top.map(t => t.c));
    const fresh = all.sort((a, b) => b.created_at - a.created_at).slice(0, 8);
    const words = db.prepare(`SELECT CAST(SUBSTR(item,2) AS INTEGER) n, COUNT(*) c FROM reads WHERE item LIKE 'w%' GROUP BY n`).all();
    const wm = new Map(words.map(w => [w.n, w.c])), wmax = Math.max(1, ...words.map(w => w.c));
    const inner = `
<div class="grid g3" style="margin-bottom:20px">
 <div class="card kpi"><b>${k.st}</b><span>студент</span></div><div class="card kpi"><b>${k.te}</b><span>мұғалім</span></div><div class="card kpi"><b>${k.gr}</b><span>топ</span></div>
 <div class="card kpi"><b>${k.reads}</b><span>барлығы оқылған мәтін</span></div><div class="card kpi"><b>${k.act}</b><span>бүгін кірген</span></div><div class="card kpi"><b>${k.avg}</b><span>орташа ұпай</span></div>
</div>
<div class="grid g2">
 <div class="card"><h4>Соңғы 14 күнде кіргендер</h4><div class="cols">${days.map(([d, c]) => `<i style="height:${(c / mx * 100).toFixed(0)}%" title="${d}: ${c}"><span>${c || ''}</span></i>`).join('')}</div><div class="row mut" style="justify-content:space-between;font-size:13px;margin-top:6px"><span>${days[0][0].slice(5)}</span><span>бүгін</span></div></div>
 <div class="card"><h4>Ең көп оқылған мәтіндер</h4>${top.length ? top.map(t => `<div class="hb"><span>${h(C.itemTitle(t.item))}</span><i style="width:${(t.c / tm * 100).toFixed(0)}%"></i><span>${t.c}</span></div>`).join('') : '<p class="mut">Әлі ешкім оқымады.</p>'}</div>
</div>
<div class="card" style="margin-top:16px"><h4>45 қара сөз: әрқайсысын неше адам оқыды</h4><div class="cols" style="height:120px">${Array.from({ length: 45 }, (_, i) => { const c = wm.get(i + 1) || 0; return `<i style="height:${(c / wmax * 100).toFixed(0)}%" title="${i + 1}-сөз: ${c}"></i>`; }).join('')}</div><div class="row mut" style="justify-content:space-between;font-size:13px;margin-top:6px"><span>1-сөз</span><span>45-сөз</span></div></div>
<div class="card" style="margin-top:16px"><h4>Жаңа тіркелгендер</h4><div class="scroll"><table class="stack"><thead><tr><th>Аты</th><th>Рөлі</th><th>Топ</th><th>Колледж</th><th>Тіркелген</th></tr></thead><tbody>${fresh.map(r => `<tr><td data-l="Аты">${h(r.name)}</td><td data-l="Рөлі">${ROLE[r.role]}</td><td data-l="Топ">${h(r.grp)}</td><td data-l="Колледж">${h(r.college)}</td><td data-l="Тіркелген">${fmtDate(r.created_at)}</td></tr>`).join('')}</tbody></table></div></div>`;
    res.send(page(req, '/admin', 'Жалпы көрініс', inner));
  });

  /* ---------- қатысушылар ---------- */
  app.get('/admin/users', admin, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase(), g = String(req.query.g || ''), role = String(req.query.r || '');
    let all = G.allScores(C.poems.length, true);
    const groups = [...new Set(all.map(r => r.grp).filter(Boolean))].sort();
    all = all.filter(r => (!q || (r.name + ' ' + r.phone + ' ' + r.college).toLowerCase().includes(q)) && (!g || r.grp === g) && (!role || r.role === role)).sort((a, b) => b.points - a.points);
    const msgs = { reset: 'Прогресс нөлденді', del: 'Пайдаланушы жойылды', role: 'Рөлі өзгертілді', block: 'Сақталды' };
    const rows = all.map(r => `<tr${r.blocked ? ' style="opacity:.55"' : ''}>
 <td data-l="Аты"><b>${h(r.name)}</b>${r.blocked ? ' <span class="tag red">бұғатталған</span>' : ''}<br><small class="mut">${h(r.phone)}</small></td>
 <td data-l="Рөлі"><form method="post" action="/admin/users/${r.id}/role"><select name="role" class="mini" data-autosubmit>${Object.entries(ROLE).map(([k, t]) => `<option value="${k}"${r.role === k ? ' selected' : ''}>${t}</option>`).join('')}</select></form></td>
 <td data-l="Топ">${h(r.grp)}<br><small class="mut">${h(r.college)}</small></td>
 <td data-l="Ұпай"><b>${r.points}</b></td><td data-l="Сөз">${r.words}/45</td><td data-l="Өлең">${r.poems}</td><td data-l="Тест">${r.quiz_best}/10</td><td data-l="Соңғы кіру">${h(r.last_day)}</td>
 <td data-l="Әрекет">${r.id === req.user.id ? '<span class="mut">Сіз</span>' : `<div class="row" style="gap:6px">
  <form method="post" action="/admin/users/${r.id}/password" data-confirm="${h(r.name)} үшін жаңа құпия сөз жасалсын ба?"><button class="mini">Құпия сөз</button></form>
  <form method="post" action="/admin/users/${r.id}/block"><button class="mini">${r.blocked ? 'Ашу' : 'Бұғаттау'}</button></form>
  <form method="post" action="/admin/users/${r.id}/reset" data-confirm="${h(r.name)}: барлық прогресі нөлденсін бе?"><button class="mini warn">Нөлдеу</button></form>
  <form method="post" action="/admin/users/${r.id}/delete" data-confirm="${h(r.name)} толығымен жойылсын ба? Бұл әрекетті қайтару мүмкін емес."><button class="mini warn">Жою</button></form>
 </div>`}</td></tr>`).join('');
    const inner = `<form class="row" method="get" style="margin-bottom:14px"><input name="q" value="${h(q)}" placeholder="Аты, телефон немесе колледж" style="flex:1 1 220px"><select name="g" style="flex:0 1 160px"><option value="">Барлық топ</option>${groups.map(x => `<option${x === g ? ' selected' : ''}>${h(x)}</option>`).join('')}</select><select name="r" style="flex:0 1 160px"><option value="">Барлық рөл</option>${Object.entries(ROLE).map(([k, t]) => `<option value="${k}"${k === role ? ' selected' : ''}>${t}</option>`).join('')}</select><button class="btn sm gold">Іздеу</button></form>
<p class="mut" style="font-size:14px">${all.length} адам</p>
<div class="scroll"><table class="stack"><thead><tr><th>Аты</th><th>Рөлі</th><th>Топ</th><th>Ұпай</th><th>Сөз</th><th>Өлең</th><th>Тест</th><th>Соңғы кіру</th><th>Әрекет</th></tr></thead><tbody>${rows}</tbody></table></div>`;
    res.send(page(req, '/admin/users', 'Қатысушылар', inner, msgs[req.query.m]));
  });
  const uid = req => +req.params.id;
  const back = (res, m) => res.redirect('/admin/users?m=' + m);
  app.post('/admin/users/:id/role', admin, (req, res) => {
    if (ROLE[req.body.role] && uid(req) !== req.user.id) db.prepare('UPDATE users SET role=? WHERE id=?').run(req.body.role, uid(req));
    back(res, 'role');
  });
  app.post('/admin/users/:id/block', admin, (req, res) => {
    if (uid(req) !== req.user.id) { db.prepare('UPDATE users SET blocked=1-blocked WHERE id=?').run(uid(req)); db.prepare('DELETE FROM sessions WHERE user_id=?').run(uid(req)); }
    back(res, 'block');
  });
  app.post('/admin/users/:id/reset', admin, (req, res) => {
    db.prepare('DELETE FROM reads WHERE user_id=?').run(uid(req));
    db.prepare('DELETE FROM views WHERE user_id=?').run(uid(req));
    db.prepare('UPDATE users SET quiz_best=0, days=0, streak=0, best_streak=0 WHERE id=?').run(uid(req));
    back(res, 'reset');
  });
  app.post('/admin/users/:id/delete', admin, (req, res) => {
    if (uid(req) !== req.user.id) db.prepare('DELETE FROM users WHERE id=?').run(uid(req));
    back(res, 'del');
  });
  app.post('/admin/users/:id/password', admin, (req, res) => {
    const np = String(crypto.randomInt(100000, 999999)) + 'ab';
    db.prepare('UPDATE users SET pass=? WHERE id=?').run(bcrypt.hashSync(np, 10), uid(req));
    db.prepare('DELETE FROM sessions WHERE user_id=?').run(uid(req));
    const u = db.prepare('SELECT name, phone FROM users WHERE id=?').get(uid(req));
    res.send(page(req, '/admin/users', 'Жаңа құпия сөз', `<div class="card"><p>${h(u ? u.name + ' (' + u.phone + ')' : '')} үшін жаңа уақытша құпия сөз:</p><p class="big" style="font-size:56px">${np}</p><p class="mut">Оны пайдаланушыға беріңіз. Ол кіргеннен кейін кабинетте өзгерте алады. Бұл бетті жапқаннан кейін құпия сөз қайта көрсетілмейді.</p><a class="btn gold" href="/admin/users">Қатысушыларға оралу</a></div>`));
  });

  app.get('/admin/export.csv', admin, (req, res) => {
    const all = G.allScores(C.poems.length, true).sort((a, b) => b.points - a.points);
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = '﻿' + [['Аты', 'Телефон', 'Рөлі', 'Колледж', 'Топ', 'Ұпай', 'Деңгей', 'Қара сөз', 'Өлең', 'Тест', 'Соңғы кіру'].map(q).join(',')]
      .concat(all.map(r => [r.name, r.phone, ROLE[r.role], r.college, r.grp, r.points, r.level, r.words, r.poems, r.quiz_best, r.last_day].map(q).join(','))).join('\r\n');
    res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="abai-qatysushylar-${G.dayStr()}.csv"` }).send(csv);
  });

  /* ---------- хабарландыру ---------- */
  app.get('/admin/notices', admin, (req, res) => {
    const list = db.prepare('SELECT * FROM notices ORDER BY id DESC LIMIT 30').all();
    const inner = `<form class="card" method="post" action="/admin/notices" style="display:grid;gap:12px;margin-bottom:20px"><label class="field">Хабарландыру мәтіні (басты беттің жоғарғы жағында барлығына көрінеді)<textarea name="text" maxlength="280" required placeholder="Мысалы: Сенбіде колледжде «Абай оқулары» өтеді. Барлығы шақырылады!"></textarea></label><div class="row"><button class="btn red">Жариялау</button></div></form>
<div class="scroll"><table class="stack"><thead><tr><th>Мәтін</th><th>Күні</th><th>Күйі</th><th></th></tr></thead><tbody>${list.map(n => `<tr><td data-l="Мәтін">${h(n.text)}</td><td data-l="Күні">${fmtDate(n.created_at)}</td><td data-l="Күйі">${n.active ? '<span class="tag">көрінеді</span>' : '<span class="mut">жасырылған</span>'}</td><td><form method="post" action="/admin/notices/${n.id}/toggle"><button class="mini">${n.active ? 'Жасыру' : 'Көрсету'}</button></form></td></tr>`).join('')}</tbody></table></div>`;
    res.send(page(req, '/admin/notices', 'Хабарландыру', inner, req.query.m ? 'Сақталды' : ''));
  });
  app.post('/admin/notices', admin, (req, res) => {
    const t = String(req.body.text || '').trim().slice(0, 280);
    if (t) { db.prepare('UPDATE notices SET active=0').run(); db.prepare('INSERT INTO notices(text,created_at) VALUES(?,?)').run(t, Date.now()); }
    res.redirect('/admin/notices?m=1');
  });
  app.post('/admin/notices/:id/toggle', admin, (req, res) => {
    const n = db.prepare('SELECT active FROM notices WHERE id=?').get(+req.params.id);
    if (n) { if (!n.active) db.prepare('UPDATE notices SET active=0').run(); db.prepare('UPDATE notices SET active=? WHERE id=?').run(n.active ? 0 : 1, +req.params.id); }
    res.redirect('/admin/notices?m=1');
  });

  /* ---------- мазмұн: түсіндірме, сұрақтар ---------- */
  app.get('/admin/content', admin, (req, res) => {
    const edited = new Set(db.prepare('SELECT item FROM notes').all().map(r => r.item));
    const row = (item, title) => { const n = C.notes(item); const full = n.idea && n.questions.length; return `<a class="card" href="/admin/content/${encodeURIComponent(item)}" style="padding:12px 16px"><b>${h(title)}</b><br><small class="mut">${full ? 'толтырылған' : n.idea || n.questions.length ? 'жартылай' : 'бос'}${edited.has(item) ? ' · өңделген' : ''}</small></a>`; };
    const inner = `<p class="lead" style="margin-bottom:20px">Әр мәтінге негізгі ой, сөздік, семинар сұрақтары және «Абай бүгін» бөлімін жаза аласыз. Бос бөлімдер оқу бетінде көрсетілмейді.</p>
<h3 style="margin-bottom:12px">Қара сөздер</h3><div class="grid g4">${C.words.map(w => row('w' + w.n, w.n + '-сөз')).join('')}</div>
<h3 style="margin:28px 0 12px">Өлеңдер</h3><div class="grid g4">${C.poems.map(p => row('p:' + p.id, p.title)).join('')}</div>`;
    res.send(page(req, '/admin/content', 'Мазмұн', inner));
  });
  const validItem = it => (/^w\d+$/.test(it) && C.wordByN.get(+it.slice(1))) || (it.startsWith('p:') && C.poemById.get(it.slice(2)));
  app.get('/admin/content/:item', admin, (req, res, next) => {
    const it = req.params.item; if (!validItem(it)) return next();
    const n = C.notes(it);
    const link = it[0] === 'w' ? '/sozder/' + it.slice(1) : '/olender/' + it.slice(2);
    const inner = `<p><a class="gold" href="${link}">Оқу бетін ашу →</a></p><form class="card" method="post" style="display:grid;gap:14px">
 <label class="field">Негізгі ой<textarea name="idea" maxlength="1000">${h(n.idea)}</textarea></label>
 <label class="field">Сөздік: әр жолға «сөз — түсіндірме»<textarea name="gloss" maxlength="4000" style="min-height:180px">${h(Object.entries(n.gloss).map(([a, b]) => a + ' — ' + b).join('\n'))}</textarea></label>
 <label class="field">Семинар сұрақтары: әр жолға бір сұрақ<textarea name="questions" maxlength="3000">${h(n.questions.join('\n'))}</textarea></label>
 <label class="field">Абай бүгін<textarea name="today" maxlength="1000">${h(n.today)}</textarea></label>
 <div class="row"><button class="btn red">Сақтау</button><a class="btn" href="/admin/content">Тізімге оралу</a></div>
</form>`;
    res.send(page(req, '/admin/content', h(C.itemTitle(it)), inner, req.query.m ? 'Сақталды' : ''));
  });
  app.post('/admin/content/:item', admin, (req, res, next) => {
    const it = req.params.item; if (!validItem(it)) return next();
    const b = req.body, s = (v, n) => String(v || '').slice(0, n);
    db.prepare(`INSERT INTO notes(item,idea,questions,today,gloss,updated_at) VALUES(?,?,?,?,?,?)
      ON CONFLICT(item) DO UPDATE SET idea=excluded.idea, questions=excluded.questions, today=excluded.today, gloss=excluded.gloss, updated_at=excluded.updated_at`)
      .run(it, s(b.idea, 1000), s(b.questions, 3000), s(b.today, 1000), s(b.gloss, 4000), Date.now());
    res.redirect('/admin/content/' + encodeURIComponent(it) + '?m=1');
  });
};
