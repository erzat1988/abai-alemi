// HTML шаблондары. Барлық сыртқы мән h() арқылы экрандалады.
const fs = require('fs');
const path = require('path');
const C = require('./content');
const G = require('./game');

const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ver = Date.now().toString(36);
const imgExists = p => fs.existsSync(path.join(__dirname, '..', 'public', p));
const collImg = (k, i) => `/img/coll/${G.COLLS[k].img}${i + 1}.jpg`;

const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 36V20C20 10 10 4 5 9 0 14 6 22 11 18c3-3 0-7-3-5M20 20C20 10 30 4 35 9c5 5-1 13-6 9-3-3 0-7 3-5" fill="none" stroke="#d6ae62" stroke-width="2.4" stroke-linecap="round"/></svg>`;
const MENU = [['/', 'Басты бет'], ['/sozder', 'Қара сөздер'], ['/olender', 'Өлеңдер'], ['/test', 'Тест'], ['/reyting', 'Рейтинг'], ['/omir', 'Өмір жолы']];

function layout({ title, desc, user, me, active, body, flash }) {
  const menu = MENU.concat(user && user.role === 'admin' ? [['/admin', 'Әкімші']] : [])
    .map(([u, t]) => `<a href="${u}"${active === u ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const right = user
    ? `<a class="me-pill" href="/kabinet" title="Жеке кабинет"><span class="av">${h((user.name.trim()[0] || 'А').toUpperCase())}</span><span><b>${me ? me.points : 0}</b> ұпай</span></a>`
    : `<a class="btn sm red" href="/kiru">Кіру</a>`;
  return `<!DOCTYPE html>
<html lang="kk"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${h(title ? title + ' · Абай әлемі' : 'Абай әлемі')}</title>
<meta name="description" content="${h(desc || 'Абайдың қара сөздері мен өлеңдерін түсініп оқитын, ұпай жинап, коллекция толтыратын колледж студенттеріне арналған сайт.')}">
<meta name="theme-color" content="#0b1d23">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=PT+Serif:ital,wght@0,400;0,700;1,400&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/site.css?v=${ver}">
</head><body${flash ? ` data-toast="${h(flash)}"` : ''}>
<header class="nav"><div class="wrap"><a class="logo" href="/">${LOGO}Абай әлемі</a><nav class="menu" aria-label="Негізгі мәзір">${menu}</nav>${right}</div></header>
<main>${body}</main>
<footer><div class="wrap">
 <div><a class="logo" href="/" style="font-size:22px">${LOGO}Абай әлемі</a><p style="margin-top:10px;max-width:40ch">Абай Құнанбайұлының қара сөздері мен өлеңдерін колледж студенттеріне түсіндіріп оқытатын сайт.</p></div>
 <div style="display:grid;gap:6px">${MENU.map(([u, t]) => `<a href="${u}">${t}</a>`).join('')}</div>
 <div style="max-width:36ch">Абай шығармаларының мәтіндері қоғамдық игілік, Уикидереккөз (wikisource.org) басылымы бойынша берілген. Суреттер жасанды интеллект арқылы жасалған.</div>
</div></footer>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script src="/js/site.js?v=${ver}" defer></script>
</body></html>`;
}

const phead = (img, title, lead, crumb) => `<section class="phead${img ? '' : ' plain'}">${img && imgExists('img/page/' + img) ? `<img src="/img/page/${img}" alt="" fetchpriority="high">` : ''}<div class="wrap">${crumb ? `<a class="crumb" href="${crumb[0]}">← ${crumb[1]}</a><br>` : ''}<h1>${title}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div></section>`;
const orn = '<div class="orn" aria-hidden="true"></div>';
const bar = (v, max) => `<div class="bar"><i style="width:${max ? Math.min(100, v / max * 100).toFixed(1) : 0}%"></i></div>`;

/* ---------- басты бет ---------- */
function home({ user, me, notice, quote, song, top, next, flash }) {
  const W = C.words.length, P = C.poems.length;
  const cta = user ? `<a class="btn red" href="${next}">Оқуды жалғастыру</a><a class="btn" href="/kabinet">Жеке кабинет</a>`
    : `<a class="btn red" href="/tirkelu">Тіркеліп, ұпай жинау</a><a class="btn" href="/sozder/1">Бірден оқу</a>`;
  const collCards = Object.entries(G.COLLS).map(([k, c]) => `<a class="card" href="${user ? '/kabinet#coll' : '/tirkelu'}" style="padding:0;overflow:hidden">
    <img src="${collImg(k, 9)}" alt="${h(c.items[9])}" loading="lazy" style="aspect-ratio:4/3;object-fit:cover;width:100%">
    <div style="padding:18px 20px 22px"><h3>${c.title}</h3><p class="mut" style="margin:8px 0 0;font-size:15px">${c.about}</p></div></a>`).join('');
  const podium = top.length >= 3 ? `<div class="podium">${[top[1], top[0], top[2]].map((r, i) => r ? `<div><span class="num">${[2, 1, 3][i]}</span><b>${h(r.name)}</b><small>${h(r.grp || '')} · ${r.points} ұпай</small></div>` : '<div></div>').join('')}</div>` : top.length ? top.map((r, i) => `<div class="rk top"><span class="n">${i + 1}</span><span><b>${h(r.name)}</b><small>${h(r.grp || '')}</small></span><span class="p">${r.points}</span></div>`).join('') + '<div style="height:20px"></div>' : '<p class="mut">Рейтинг әлі бос. Бірінші болып ұпай жинаңыз!</p>';
  const body = `
<section class="hero"><img src="/img/page/hero.jpg" alt="Желсіз түнде: ай сәулесі суда дірілдейді, өзен жағасында киіз үй" fetchpriority="high">
 <div class="wrap">
  ${notice ? `<div class="notice">${h(notice)}</div>` : ''}
  <h1>Абай әлемі</h1>
  <p class="sub">Қара сөздер мен өлеңдерді түсініп оқы, ұпай жина, өз коллекцияңды толтыр.</p>
  <div class="row">${cta}</div>
  ${song ? `<div class="song" id="song"><button type="button" aria-label="Әнді ойнату"><svg width="20" height="20" viewBox="0 0 20 20"><path class="pl" d="M5 3l12 7-12 7z" fill="currentColor"/></svg></button><div><b>Желсіз түнде жарық ай</b><small>Абай әні</small></div><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><audio preload="none" src="${song}"></audio></div>` : ''}
  ${quote ? `<div class="qday"><small>Күннің сөзі</small><blockquote>${h(quote)}</blockquote></div>` : ''}
 </div>
</section>
${orn}
<section class="band"><div class="wrap">
 <div class="grid g4" style="margin-bottom:48px">
  <div class="kpi"><b>${W}</b><span>қара сөз, толық мәтінімен</span></div>
  <div class="kpi"><b>${P}</b><span>өлең</span></div>
  <div class="kpi"><b>30</b><span>коллекция заты</span></div>
  <div class="kpi"><b>5</b><span>деңгей: Шәкірттен Абайтанушыға дейін</span></div>
 </div>
 <div class="feature">
  <img src="/img/page/words.jpg" alt="Шам жарығындағы қолжазба" loading="lazy">
  <div><h2>45 баспалдақ</h2><p class="lead" style="margin-top:14px">Қара сөздер шыңға апаратын жол сияқты. Әр сөздің астында ескі сөздердің түсіндірмесі, негізгі ой, семинарға сұрақтар және «Абай бүгін» бөлімі бар.</p><a class="btn gold" href="/sozder">Картаны ашу</a></div>
 </div>
</div></section>
<section class="band" style="background:var(--deep)"><div class="wrap">
 <div class="feature">
  <div><h2>Өлеңдер бағы</h2><p class="lead" style="margin-top:14px">${P} өлең тақырып бойынша топталған: махаббат, табиғат, ғылым, қоғам, ақын мен өлең. Іздеу арқылы кез келген жолды табасыз.</p><a class="btn gold" href="/olender">Өлеңдерге өту</a></div>
  <img src="/img/page/poems.jpg" alt="Көктемгі дала, қызғалдақтар" loading="lazy">
 </div>
</div></section>
<section class="band"><div class="wrap">
 <h2>Оқы да, жина</h2>
 <p class="lead" style="margin:14px 0 28px">Әр оқылған сөз бен өлең, әр дұрыс жауап ұпай әкеледі. Ұпай жиналған сайын коллекцияңызға жаңа зат ашылады. Коллекцияны өзіңіз таңдайсыз.</p>
 <div class="grid g3">${collCards}</div>
</div></section>
<section class="band" style="background:var(--deep)"><div class="wrap feature">
 <div><h2>Үздіктер</h2><p class="lead" style="margin:14px 0 24px">Студенттер жеке рейтингте, ал топтар өз жетекшісімен бірге топ рейтингінде жарысады.</p>${podium}<a class="btn gold" href="/reyting">Толық рейтинг</a></div>
 <img src="/img/page/rating.jpg" alt="Таң шапағындағы дала, қыран" loading="lazy">
</div></section>
<section class="band"><div class="wrap feature">
 <img src="/img/page/life.jpg" alt="Шыңғыстау баурайы" loading="lazy">
 <div><h2>Абайдың өмір жолы</h2><p class="lead" style="margin:14px 0 24px">Шыңғыстау баурайынан бүкіл әлем танитын ақынға дейін: 1845–1904.</p><a class="btn gold" href="/omir">Толығырақ</a></div>
</div></section>`;
  return layout({ title: '', user, me, active: '/', body, flash });
}

/* ---------- қара сөздер картасы ---------- */
function mapSvg(readSet) {
  const pts = [];
  for (let i = 0; i < 45; i++) { const r = Math.floor(i / 9), c = i % 9, col = r % 2 ? 8 - c : c; pts.push([90 + col * 102.5, 560 - r * 105 + Math.sin(c * 1.3) * 10]); }
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < 45; i++) {
    const [a, b] = pts[i - 1], [x, y] = pts[i];
    if (i % 9 === 0) { const e = a > 500 ? a + 60 : a - 60; d += ` C${e} ${b} ${e} ${y} ${x} ${y}`; } else { const m = (a + x) / 2; d += ` C${m} ${b} ${m} ${y} ${x} ${y}`; }
  }
  const [tx, ty] = pts[44];
  let s = `<svg viewBox="0 0 1000 620" role="img" aria-label="45 қара сөздің картасы">
<path d="M${tx - 130} ${ty + 12}L${tx - 45} ${ty - 72}L${tx - 12} ${ty - 46}L${tx + 30} ${ty - 100}L${tx + 125} ${ty + 12}Z" fill="#163a45"/>
<path d="M${tx + 30} ${ty - 100}L${tx + 50} ${ty - 74}L${tx + 36} ${ty - 69}L${tx + 21} ${ty - 84}Z" fill="#f3ead7" opacity=".85"/>
<text x="${tx + 30}" y="${ty - 110}" fill="#d6ae62" text-anchor="middle" style="font:600 24px 'Cormorant Garamond',serif">Шың</text>
<path d="${d}" fill="none" stroke="#26525e" stroke-width="11" stroke-linecap="round"/>
<path d="${d}" fill="none" stroke="#d6ae62" stroke-width="2" stroke-dasharray="2 11" stroke-linecap="round" opacity=".6"/>`;
  pts.forEach(([x, y], i) => {
    const n = i + 1, rd = readSet.has('w' + n), w = C.wordByN.get(n);
    s += `<a href="/sozder/${n}" aria-label="${n}-сөз${w && w.title ? ': ' + h(w.title) : ''}${rd ? ', оқылды' : ''}"><title>${n}-сөз${w && w.title ? ' · ' + h(w.title) : ''}</title>
<circle class="ring" cx="${x}" cy="${y}" r="26" fill="none" stroke="transparent" stroke-width="3"/>
<circle cx="${x}" cy="${y + 4}" r="20" fill="#061216"/><circle cx="${x}" cy="${y}" r="20" fill="${rd ? '#d6ae62' : w ? '#f3ead7' : '#163a45'}"/>
<text x="${x}" y="${y + 5}" fill="${rd || w ? '#0b1d23' : '#a9bcbf'}">${n}</text></a>`;
  });
  return s + '</svg>';
}

function wordsList({ user, me, readSet, flash }) {
  const done = [...readSet].filter(x => x[0] === 'w').length;
  const body = `${phead('words.jpg', 'Қара сөздер', 'Абайдың 45 қара сөзі — ойға толы жол. Баспалдақты басып, кез келген сөзден бастаңыз. Оқылған сөз алтынмен жанады.')}
<section class="band"><div class="wrap">
 <div class="mapwrap">
  <div class="map">${mapSvg(readSet)}<div class="legend"><span style="--c:#d6ae62">Оқылды</span><span style="--c:#f3ead7">Оқуға дайын</span></div></div>
  <div class="card">
   <h4>Сіздің жолыңыз</h4>
   ${user ? `<div class="big">${done}<span class="mut" style="font-size:.4em"> / 45</span></div>${bar(done, 45)}<p class="mut">Әр оқылған сөз үшін +${G.PTS.word} ұпай. 10, 23 және 45 сөзге жеткенде белгі беріледі.</p><a class="btn red" href="/sozder/${nextWord(readSet)}">Келесі сөзді оқу</a>`
    : `<p class="mut">Тіркелсеңіз, оқылған сөздеріңіз картада белгіленіп, ұпай жинала бастайды.</p><a class="btn red" href="/tirkelu">Тіркелу</a>`}
  </div>
 </div>
 <div class="wlist">${C.words.map(w => `<a href="/sozder/${w.n}" class="${readSet.has('w' + w.n) ? 'done' : ''}"><span class="n">${w.n}</span><span><b>${h(w.title || w.n + '-сөз')}</b><small>${Math.max(1, Math.round(w.paras.join(' ').length / 1100))} мин оқу</small></span></a>`).join('')}</div>
</div></section>`;
  return layout({ title: 'Қара сөздер', user, me, active: '/sozder', body, flash });
}
const nextWord = rs => { for (let i = 1; i <= 45; i++) if (!rs.has('w' + i) && C.wordByN.get(i)) return i; return 1; };

/* ---------- оқу беті (сөз де, өлең де) ---------- */
function glossify(paras, gloss) {
  const used = new Set();
  const terms = Object.keys(gloss).sort((a, b) => b.length - a.length);
  return paras.map(p => {
    let t = h(p);
    for (const g of terms) {
      if (used.has(g)) continue;
      const e = h(g), i = t.indexOf(e);
      if (i < 0) continue;
      // тег ішіне түсіп кетпеу үшін тексеру
      if (t.lastIndexOf('<', i) > t.lastIndexOf('>', i)) continue;
      t = t.slice(0, i) + `<button type="button" class="g" data-w="${e}" title="${h(gloss[g])}">${e}</button>` + t.slice(i + e.length);
      used.add(g);
    }
    return `<p>${t}</p>`;
  }).join('');
}

function reader({ user, me, kind, item, title, sub, paras, poem, note, prev, next, back, isRead, wait, flash, img }) {
  const glossDl = Object.entries(note.gloss).map(([w, m]) => `<div data-w="${h(w)}"><dt>${h(w)}</dt><dd>${h(m)}</dd></div>`).join('');
  const pts = item[0] === 'w' ? G.PTS.word : G.PTS.poem;
  const readbox = !user ? `<div class="readbox"><b>Ұпай жинағыңыз келе ме?</b><span class="mut" style="font-size:15px">Тіркеліп кірсеңіз, оқыған әр мәтін үшін +${pts} ұпай аласыз.</span><a class="btn red" href="/kiru?next=${encodeURIComponent(item[0] === 'w' ? '/sozder/' + item.slice(1) : '/olender/' + item.slice(2))}">Кіру</a></div>`
    : isRead ? `<div class="readbox"><b class="gold">Оқылды ✓</b><span class="mut" style="font-size:15px">Бұл мәтін үшін ұпай алдыңыз.</span></div>`
      : `<div class="readbox" id="readbox" data-item="${h(item)}" data-wait="${wait}"><b>Оқып болдыңыз ба?</b><span class="mut" style="font-size:15px" id="rbhint">Мәтінді асықпай оқыңыз. Батырма ${wait} секундтан кейін ашылады.</span><button class="btn red" id="rbbtn" type="button" disabled>Оқыдым · +${pts} ұпай</button></div>`;
  const body = `${phead(img, h(title), sub ? h(sub) : '', back)}
<section class="band" style="padding-top:28px"><div class="wrap reader">
 <article class="page" id="page">
  <div class="tools"><button class="chip" id="mNight" aria-pressed="true" type="button">Түн</button><button class="chip" id="mDay" aria-pressed="false" type="button">Күн</button><span class="sp"></span><button class="chip" id="fsDown" type="button" aria-label="Қаріпті кішірейту">А−</button><button class="chip" id="fsUp" type="button" aria-label="Қаріпті үлкейту">А+</button></div>
  <div class="text${poem ? ' poem' : ''}" id="rtext">${glossify(paras, note.gloss)}</div>
  ${Object.keys(note.gloss).length ? '<p class="mut" style="font-size:14px;margin:24px 0 0">Нүктелі сызығы бар сөзді бассаңыз, түсіндірмесі сөздіктен шығады.</p>' : ''}
  <div class="pager">${prev ? `<a class="btn sm" href="${prev[0]}">← ${h(prev[1])}</a>` : '<span></span>'}${next ? `<a class="btn sm" href="${next[0]}">${h(next[1])} →</a>` : ''}</div>
 </article>
 <aside class="side">
  ${readbox}
  ${note.idea ? `<div class="card"><h4>Негізгі ой</h4><p style="margin:0">${h(note.idea)}</p></div>` : ''}
  ${glossDl ? `<div class="card"><h4>Сөздік</h4><dl id="gloss">${glossDl}</dl></div>` : ''}
  ${note.questions.length ? `<div class="card"><h4>Семинарға сұрақтар</h4><ol>${note.questions.map(q => `<li>${h(q)}</li>`).join('')}</ol></div>` : ''}
  ${note.today ? `<div class="card"><h4>Абай бүгін</h4><p style="margin:0">${h(note.today)}</p></div>` : ''}
 </aside>
</div></section>`;
  return layout({ title, user, me, active: kind === 'word' ? '/sozder' : '/olender', body, flash });
}

/* ---------- өлеңдер ---------- */
function poemsList({ user, me, readSet, flash }) {
  const chips = ['Барлығы', ...C.THEMES].map((t, i) => `<button class="chip" type="button" data-t="${i ? h(t) : ''}" aria-pressed="${i === 0}">${h(t)}</button>`).join('');
  const cards = C.poems.map(p => `<a class="pc" href="/olender/${p.id}" data-theme="${h(p.theme || '')}" data-s="${h((p.title + ' ' + p.stanzas.join(' ')).toLowerCase())}"><h3>${h(p.title)}</h3><span class="l">${h((p.stanzas[0] || '').split('\n').slice(0, 2).join('\n'))}</span><span class="m"><b>${h(p.theme || '')}</b><span>${p.year ? p.year : ''}${readSet.has('p:' + p.id) ? ' · оқылды ✓' : ''}</span></span></a>`).join('');
  const body = `${phead('poems.jpg', 'Өлеңдер', `${C.poems.length} өлең. Тақырыпты таңдаңыз немесе кез келген жолды іздеңіз. Әр оқылған өлең үшін +${G.PTS.poem} ұпай.`)}
<section class="band" style="padding-top:28px"><div class="wrap">
 <div class="search"><input id="ps" type="search" placeholder="Атауы немесе жолы бойынша іздеу" aria-label="Өлең іздеу"></div>
 <div class="row" style="margin-top:14px" id="pchips">${chips}</div>
 <p class="mut" id="pcount" style="margin:16px 0 0;font-size:14px"></p>
 <div class="pgrid" id="pgrid">${cards}</div>
</div></section>`;
  return layout({ title: 'Өлеңдер', user, me, active: '/olender', body, flash });
}

/* ---------- тест ---------- */
function test({ user, me, qs, best, flash }) {
  const body = `${phead('test.jpg', 'Өзіңді тексер', `Абайдың шығармалары мен өмірі туралы 10 сұрақ. Ең жақсы нәтижеңіздегі әр дұрыс жауап үшін +${G.PTS.quiz} ұпай. 10/10 алсаңыз, «Ойшыл» белгісін аласыз.`)}
<section class="band redband"><div class="wrap">
 <div class="row" style="justify-content:space-between;margin-bottom:24px"><div>${user ? `Ең жақсы нәтижеңіз: <b class="num" style="font-size:30px">${best}/10</b>` : 'Нәтиже сақталуы үшін <a href="/kiru?next=/test">кіріңіз</a>.'}</div><a class="btn sm" href="/test" style="border-color:#fff;color:#fff">Жаңа сұрақтар</a></div>
 <form class="quiz" id="quiz" data-ids="${qs.map(q => q.i).join(',')}">
  ${qs.map((q, k) => `<div class="q"><fieldset><legend><span class="n">${k + 1}-сұрақ</span>${h(q.q)}</legend>${q.o.map((o, j) => `<label><input type="radio" name="q${k}" value="${j}" required> ${h(o)}</label>`).join('')}</fieldset></div>`).join('')}
  <div class="row"><button class="btn" style="background:#2a1714;border-color:#2a1714;color:#fff" type="submit">Тексеру</button><b id="qres" class="num" style="font-size:40px"></b></div>
 </form>
</div></section>`;
  return layout({ title: 'Тест', user, me, active: '/test', body, flash });
}

/* ---------- рейтинг ---------- */
function rating({ user, me, tab, list, groups, flash }) {
  const tabs = `<div class="row" style="margin-bottom:22px"><a class="chip${tab === 's' ? ' on' : ''}" href="/reyting">Студенттер</a><a class="chip${tab === 'g' ? ' on' : ''}" href="/reyting?t=g">Топтар</a><a class="chip${tab === 't' ? ' on' : ''}" href="/reyting?t=t">Мұғалімдер</a></div>`;
  let inner;
  if (tab === 'g') {
    inner = groups.length ? groups.map((g, i) => `<div class="rk${i < 3 ? ' top' : ''}${user && g.grp === user.grp && g.college === user.college ? ' mine' : ''}"><span class="n">${i + 1}</span><span><b>${h(g.grp)}</b><small>${h(g.college || 'Колледж көрсетілмеген')} · ${g.n} студент · жетекшісі: ${g.t.length ? h(g.t.join(', ')) : 'көрсетілмеген'}</small></span><span class="p">${g.pts}</span></div>`).join('') : '<p class="mut">Топтар әлі жоқ.</p>';
  } else {
    const L = list.slice(0, 100);
    const pod = L.length >= 3 ? `<div class="podium">${[L[1], L[0], L[2]].map((r, i) => `<div><span class="num">${[2, 1, 3][i]}</span><b>${h(r.name)}</b><small>${h(r.grp || '')} · ${r.points} ұпай</small></div>`).join('')}</div>` : '';
    inner = L.length ? pod + L.map((r, i) => `<div class="rk${i < 3 ? ' top' : ''}${user && r.id === user.id ? ' mine' : ''}"><span class="n">${i + 1}</span><span><b>${h(r.name)}</b><small>${h([r.grp, r.college].filter(Boolean).join(' · ') || 'Топ көрсетілмеген')} · ${h(r.level)}${r.coll && G.COLLS[r.coll] ? ` · ${r.unlocked} ${G.COLLS[r.coll].unit}` : ''}</small></span><span class="p">${r.points}</span></div>`).join('') : '<p class="mut">Әзірге ешкім жоқ. Бірінші болыңыз!</p>';
  }
  const body = `${phead('rating.jpg', 'Рейтинг', tab === 'g' ? 'Топ ұпайы — сол топ студенттерінің ұпайларының қосындысы. Мұғалім өз тобының жетекшісі ретінде көрсетіледі.' : tab === 't' ? 'Мұғалімдер де оқып, ұпай жинайды. Студенттеріңізге үлгі болыңыз!' : 'Ең көп оқитын студенттер. Ұпай серверде есептеледі, сондықтан бәріне әділ.')}
<section class="band" style="padding-top:28px"><div class="wrap" style="max-width:900px">${tabs}${inner}</div></section>`;
  return layout({ title: 'Рейтинг', user, me, active: '/reyting', body, flash });
}

/* ---------- жеке кабинет ---------- */
function cabinet({ user, me, group, flash, err }) {
  const lv = me.level, c = G.COLLS[user.coll];
  const pick = Object.entries(G.COLLS).map(([k, x]) => `<button type="submit" name="coll" value="${k}" aria-pressed="${user.coll === k}"><img src="${collImg(k, 0)}" alt="" loading="lazy"><b>${x.title}</b><small>${x.about}</small></button>`).join('');
  const show = c ? c.items.map((n, i) => {
    const open = i < me.unlocked;
    return `<div class="item${open ? '' : ' lock'}"><img src="${collImg(user.coll, i)}" alt="${open ? h(n) : 'Жабық'}" loading="lazy">${open ? '' : `<span class="lk">${G.UNLOCK[i]} ұпай</span>`}<div class="cap"><b>${open ? h(n) : '???'}</b><small>${open ? (i === 9 ? 'Аңыз' : `${i + 1}-зат`) : `тағы ${G.UNLOCK[i] - me.points} ұпай`}</small></div></div>`;
  }).join('') : '';
  const groupHtml = user.role === 'teacher' ? `<div class="card" style="margin-top:20px"><h4>Менің тобым: ${h(user.grp || 'көрсетілмеген')}</h4>${group.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Студент</th><th>Ұпай</th><th>Сөз</th><th>Өлең</th><th>Тест</th><th>Соңғы кіру</th></tr></thead><tbody>${group.map(s => `<tr><td data-l="Студент">${h(s.name)}</td><td data-l="Ұпай">${s.points}</td><td data-l="Сөз">${s.words}/45</td><td data-l="Өлең">${s.poems}</td><td data-l="Тест">${s.quiz_best}/10</td><td data-l="Соңғы кіру">${h(s.last_day)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mut" style="margin:0">Тобыңызда әлі студент жоқ. Студенттер тіркелгенде дәл осы топ пен колледж атауын жазуы керек.</p>'}</div>` : '';
  const body = `${phead('test.jpg', 'Жеке кабинет', '')}
<section class="band" style="padding-top:8px"><div class="wrap">
 ${err ? `<p class="err">${h(err)}</p>` : ''}
 <div class="cab">
  <div class="card">
   <div class="mehead"><div class="ava">${h((user.name.trim()[0] || 'А').toUpperCase())}</div><div><h3>${h(user.name)}</h3><div class="gold" style="font-size:15px;margin-top:4px">${lv.i + 1}-деңгей · ${lv.name}${user.role === 'teacher' ? ' · мұғалім' : user.role === 'admin' ? ' · әкімші' : ''}</div><div class="mut" style="font-size:14px">${h([user.grp, user.college].filter(Boolean).join(' · '))}</div></div></div>
   <div class="row" style="align-items:flex-end;margin-top:22px"><span class="big">${me.points}</span><span class="mut" style="padding-bottom:14px">ұпай</span></div>
   ${lv.next ? `<div style="font-size:14px">«${lv.nextName}» деңгейіне дейін ${lv.next - me.points} ұпай</div>${bar(me.points - lv.from, lv.next - lv.from)}` : '<div class="gold">Ең жоғары деңгей!</div>'}
   <div class="stats" style="margin-top:8px"><div><b>${me.words}</b><span>қара сөз</span></div><div><b>${me.poems}</b><span>өлең</span></div><div><b>${user.quiz_best}/10</b><span>тест</span></div><div><b>${user.streak}</b><span>күн қатарынан</span></div></div>
   <h4 style="margin:22px 0 10px;font:600 15px var(--ui);color:var(--gold)">Белгілер</h4>
   <div class="badges">${me.badges.map(b => `<span class="badge${b.on ? ' on' : ''}" title="${h(b.d)}">${h(b.t)}</span>`).join('')}</div>
  </div>
  <div class="card" id="coll">
   <h4>Менің коллекциям${c ? `: ${c.title}` : ''}</h4>
   ${c ? `<div class="row" style="justify-content:space-between"><span class="big" style="font-size:56px">${me.unlocked}<span class="mut" style="font-size:.45em"> / 10 ${c.unit}</span></span>${me.unlocked < 10 ? `<span class="mut">Келесісі: ${G.UNLOCK[me.unlocked]} ұпайда</span>` : '<span class="gold">Коллекция толық!</span>'}</div><div class="show">${show}</div>
   <details style="margin-top:20px"><summary class="mut" style="cursor:pointer">Коллекцияны ауыстыру</summary><form method="post" action="/kabinet/coll" class="pick" style="margin-top:14px">${pick}</form><p class="mut" style="font-size:14px;margin-top:10px">Ауыстырсаңыз, ұпайыңыз сақталады: жаңа коллекцияда да сонша зат ашық болады.</p></details>`
      : `<p class="mut">Оқыған сайын не жинағыңыз келеді? Біреуін таңдаңыз, кейін ауыстыруға болады.</p><form method="post" action="/kabinet/coll" class="pick">${pick}</form>`}
  </div>
 </div>
 ${groupHtml}
 <div class="grid g2" style="margin-top:20px">
  <form class="card" method="post" action="/kabinet/profile" style="display:grid;gap:12px">
   <h4>Профиль</h4>
   <label class="field">Аты-жөніңіз<input name="name" required maxlength="60" value="${h(user.name)}"></label>
   <label class="field">Колледж<input name="college" maxlength="80" value="${h(user.college)}"></label>
   <label class="field">Топ<input name="grp" maxlength="20" value="${h(user.grp)}" placeholder="Мысалы, ҚТ-21"></label>
   <button class="btn red" type="submit">Сақтау</button>
  </form>
  <form class="card" method="post" action="/kabinet/password" style="display:grid;gap:12px;align-content:start">
   <h4>Құпия сөзді өзгерту</h4>
   <label class="field">Қазіргі құпия сөз<input type="password" name="old" required autocomplete="current-password"></label>
   <label class="field">Жаңа құпия сөз (кемінде 6 таңба)<input type="password" name="pass" required minlength="6" autocomplete="new-password"></label>
   <div class="row"><button class="btn" type="submit">Өзгерту</button></div>
   <hr style="border:0;border-top:1px solid var(--line);width:100%"><div class="row" style="justify-content:space-between"><span class="mut">${h(user.phone)}</span><button class="btn sm" formaction="/shygu" formnovalidate>Шығу</button></div>
  </form>
 </div>
</div></section>`;
  return layout({ title: 'Жеке кабинет', user, me, active: '', body, flash });
}

/* ---------- кіру / тіркелу ---------- */
function login({ err, phone, next }) {
   const body = `${phead('hero.jpg', 'Кіру', 'Телефон нөміріңіз бен құпия сөзіңізді енгізіңіз.')}
<section class="band" style="padding-top:8px"><div class="wrap"><form class="card auth" method="post" action="/kiru" style="display:grid;gap:14px">
 ${err ? `<p class="err">${h(err)}</p>` : ''}
 <input type="hidden" name="next" value="${h(next || '')}">
 <label class="field">Телефон нөмірі<input name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="+7 700 000 00 00" value="${h(phone || '')}"></label>
 <label class="field">Құпия сөз<input name="pass" type="password" autocomplete="current-password" required></label>
 <button class="btn red" type="submit">Кіру</button>
 <p class="mut" style="margin:0;font-size:14px">Аккаунтыңыз жоқ па? <a href="/tirkelu" class="gold">Тіркеліңіз</a>. Құпия сөзді ұмытсаңыз, колледждегі сайт әкімшісіне хабарласыңыз: ол жаңа құпия сөз береді.</p>
</form></div></section>`;
  return layout({ title: 'Кіру', body });
}
function register({ err, v = {} }) {
  const coll = Object.entries(G.COLLS).map(([k, x]) => `<label style="flex-direction:column;align-items:stretch;padding:0;overflow:hidden"><img src="${collImg(k, 0)}" alt="" style="aspect-ratio:4/3;object-fit:cover"><span style="display:flex;gap:8px;padding:10px 12px"><input type="radio" name="coll" value="${k}" ${v.coll === k ? 'checked' : ''} required> ${x.title}</span></label>`).join('');
  const body = `${phead('poems.jpg', 'Тіркелу', 'Бір минутта тіркеліп, оқыған әр мәтін үшін ұпай жинай бастаңыз.')}
<section class="band" style="padding-top:8px"><div class="wrap"><form class="card auth" method="post" action="/tirkelu" style="display:grid;gap:14px;max-width:620px">
 ${err ? `<p class="err">${h(err)}</p>` : ''}
 <label class="field">Аты-жөніңіз<input name="name" required maxlength="60" autocomplete="name" value="${h(v.name || '')}"></label>
 <label class="field">Телефон нөмірі<input name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="+7 700 000 00 00" value="${h(v.phone || '')}"></label>
 <div class="grid g2"><label class="field">Құпия сөз (кемінде 6 таңба)<input name="pass" type="password" minlength="6" autocomplete="new-password" required></label><label class="field">Құпия сөзді қайталаңыз<input name="pass2" type="password" minlength="6" autocomplete="new-password" required></label></div>
 <div class="field">Кімсіз?<div class="radio"><label><input type="radio" name="role" value="student" ${v.role !== 'teacher' ? 'checked' : ''}> Студент</label><label><input type="radio" name="role" value="teacher" ${v.role === 'teacher' ? 'checked' : ''}> Мұғалім, топ жетекшісі</label></div></div>
 <div class="grid g2"><label class="field">Колледж<input name="college" maxlength="80" value="${h(v.college || '')}" placeholder="Колледж атауы"></label><label class="field">Топ<input name="grp" maxlength="20" value="${h(v.grp || '')}" placeholder="Мысалы, ҚТ-21"></label></div>
 <div class="field">Не жинағыңыз келеді?<div class="pick" style="gap:8px">${coll}</div></div>
 <button class="btn red" type="submit">Тіркелу</button>
 <p class="mut" style="margin:0;font-size:14px">Аккаунтыңыз бар ма? <a href="/kiru" class="gold">Кіріңіз</a>. Аты-жөніңіз, тобыңыз және ұпайыңыз рейтингте көрінеді. Телефон нөміріңізді тек сайт әкімшісі көреді.</p>
</form></div></section>`;
  return layout({ title: 'Тіркелу', body });
}

/* ---------- өмір жолы ---------- */
function life({ user, me }) {
  const T = [
    ['1845', '10 тамызда (жаңа стиль) Шыңғыстау баурайында дүниеге келді. Әкесі — аға сұлтан Құнанбай, анасы — Ұлжан. Азан шақырып қойған аты — Ибраһим, «Абай» деп әжесі Зере еркелетіп атаған.'],
    ['1850-жж.', 'Семейдегі Ахмет Риза медресесінде оқыды, қатар орыс мектебінде де үш ай білім алды. Шығыс ақындары Низами, Фзули, Науаиды оқып, жастайынан өлең жаза бастады.'],
    ['1858', 'Оқуын тоқтатып, әкесінің қасында ел басқару, би-болыс істеріне араласты. Халықтың тұрмысын, әділетсіздікті жақыннан көрді.'],
    ['1870–1880-жж.', 'Семейде жер аударылған орыс зиялыларымен (Е. Михаэлис, т.б.) танысып, Пушкин, Лермонтов, Крылов, Толстойды, Еуропа ойшылдарын оқыды.'],
    ['1886', 'Өлеңдерін өз атымен жаза бастады. «Жаз», «Ғылым таппай мақтанба» осы жылдары туды.'],
    ['1880-жж. соңы', 'Пушкиннің «Евгений Онегинінен» үзінділерді, Лермонтов пен Крыловтың шығармаларын аударды. «Татьянаның хаты» ән болып бүкіл далаға тарады.'],
    ['1890–1898', 'Қара сөздерін жазды — барлығы 45 сөз. Қазақ прозасындағы философиялық ойдың биік үлгісі.'],
    ['1904', 'Шыңғыстауда дүниеден өтті. Жидебайдағы әкесінің қыстауында жерленді.'],
    ['1909', 'Петербургте алғашқы жинағы «Қазақ ақыны Ибраһим Құнанбайұлының өлеңі» басылып шықты.'],
    ['1995', 'ЮНЕСКО шешімімен Абайдың 150 жылдығы әлем бойынша аталып өтті.']
  ];
  const body = `${phead('life.jpg', 'Абайдың өмір жолы', 'Ибраһим Құнанбайұлы (1845–1904) — ақын, ойшыл, аудармашы, композитор, қазақ жазба әдебиетінің негізін салушы.')}
<section class="band"><div class="wrap feature" style="align-items:start">
 <ol class="tl">${T.map(([y, t]) => `<li><b>${y}</b><span>${t}</span></li>`).join('')}</ol>
 <div class="card" style="position:sticky;top:84px"><h4>Абай — композитор</h4><p>Абай 20-дан астам ән шығарған. «Желсіз түнде жарық ай», «Көзімнің қарасы», «Айттым сәлем, Қаламқас», «Татьянаның хаты» — бүгінге дейін айтылып жүрген әндер.</p><h4 style="margin-top:20px">Мұрасы</h4><p style="margin:0">170-тен астам өлең мен поэма, 56 аударма, 45 қара сөз. Шығармалары әлемнің көптеген тілдеріне аударылған.</p></div>
</div></section>`;
  return layout({ title: 'Өмір жолы', user, me, active: '/omir', body });
}

function notFound({ user, me }) {
  return layout({ title: 'Бет табылмады', user, me, body: `${phead('', 'Бет табылмады', 'Мұндай бет жоқ. Басты бетке оралыңыз.')}<section class="band" style="padding-top:0"><div class="wrap"><a class="btn red" href="/">Басты бет</a></div></section>` });
}

module.exports = { h, layout, phead, bar, home, wordsList, reader, poemsList, test, rating, cabinet, login, register, life, notFound, collImg, nextWord };
