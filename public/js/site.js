// Абай әлемі — клиенттік скрипт
{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const store = { get(k, d) { try { const v = localStorage.getItem('abai.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('abai.' + k, JSON.stringify(v)); } catch (e) { } } };

  const toastEl = $('#toast');
  const toast = (t, ms = 3200) => { if (!toastEl) return; toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => toastEl.classList.remove('on'), ms); };
  if (document.body.dataset.toast) setTimeout(() => toast(document.body.dataset.toast), 300);

  const post = (url, data) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), credentials: 'same-origin' }).then(r => r.json().then(j => ({ ok: r.ok, j })));
  const reward = j => {
    const parts = [];
    if (j.added > 0) parts.push(`+${j.added} ұпай`);
    if (j.newItems && j.newItems.length) parts.push(`Жаңа ${j.unit}: ${j.newItems.join(', ')}!`);
    if (j.newBadges && j.newBadges.length) parts.push(`Жаңа белгі: ${j.newBadges.join(', ')}`);
    if (parts.length) toast(parts.join(' · '), 5000);
    const pill = $('.me-pill b'); if (pill && j.points) pill.textContent = j.points;
  };

  /* ---------- оқу беті ---------- */
  const page = $('#page');
  if (page) {
    const mode = m => { page.classList.toggle('day', m === 'day'); $('#mDay').setAttribute('aria-pressed', m === 'day'); $('#mNight').setAttribute('aria-pressed', m !== 'day'); store.set('mode', m); };
    let fs = store.get('fs', 19);
    const setFs = v => { fs = Math.max(15, Math.min(28, v)); $('#rtext').style.setProperty('--fs', fs + 'px'); store.set('fs', fs); };
    mode(store.get('mode', 'night')); setFs(fs);
    $('#mDay').onclick = () => mode('day'); $('#mNight').onclick = () => mode('night');
    $('#fsUp').onclick = () => setFs(fs + 1); $('#fsDown').onclick = () => setFs(fs - 1);
    $('#rtext').addEventListener('click', e => {
      const g = e.target.closest('.g'); if (!g) return;
      $$('.g.act,#gloss div.act').forEach(x => x.classList.remove('act')); g.classList.add('act');
      const row = $$('#gloss div').find(d => d.dataset.w === g.dataset.w);
      if (row) { row.classList.add('act'); if (innerWidth < 900) toast(g.dataset.w + ' — ' + g.title, 5000); }
    });
  }

  const rb = $('#readbox');
  if (rb) {
    let left = +rb.dataset.wait;
    const btn = $('#rbbtn'), hint = $('#rbhint');
    const tick = () => {
      if (left <= 0) { btn.disabled = false; hint.textContent = 'Оқып болсаңыз, батырманы басыңыз.'; return; }
      hint.textContent = `Мәтінді асықпай оқыңыз. Батырма ${left} секундтан кейін ашылады.`;
      left--; setTimeout(tick, 1000);
    };
    tick();
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        const { ok, j } = await post('/api/read', { item: rb.dataset.item });
        if (!ok) { toast(j.error || 'Қате шықты'); if (j.left) { left = j.left; tick(); } else btn.disabled = false; return; }
        rb.innerHTML = '<b class="gold">Оқылды ✓</b><span class="mut" style="font-size:15px">Жарайсыз! Келесі мәтінге өтіңіз.</span>';
        reward(j);
      } catch (e) { toast('Байланыс үзілді. Қайталап көріңіз.'); btn.disabled = false; }
    };
  }

  /* ---------- өлеңдер сүзгісі ---------- */
  const pgrid = $('#pgrid');
  if (pgrid) {
    let theme = '', q = '';
    const cards = $$('#pgrid .pc');
    const apply = () => {
      let n = 0;
      cards.forEach(c => { const v = (!theme || c.dataset.theme === theme) && (!q || c.dataset.s.includes(q)); c.hidden = !v; if (v) n++; });
      $('#pcount').textContent = n ? `${n} өлең` : 'Ештеңе табылмады';
    };
    $('#pchips').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; theme = b.dataset.t; $$('#pchips .chip').forEach(x => x.setAttribute('aria-pressed', x === b)); apply(); });
    $('#ps').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); apply(); });
    apply();
  }

  /* ---------- тест ---------- */
  const quiz = $('#quiz');
  if (quiz) quiz.addEventListener('submit', async e => {
    e.preventDefault();
    const n = $$('#quiz .q').length, ans = [];
    for (let k = 0; k < n; k++) { const c = quiz.querySelector(`input[name=q${k}]:checked`); ans.push(c ? +c.value : -1); }
    try {
      const { j } = await post('/api/quiz', { ids: quiz.dataset.ids, ans });
      $$('#quiz .q').forEach((q, k) => q.querySelectorAll('label').forEach((l, i) => { l.classList.toggle('right', i === j.correct[k]); l.classList.toggle('wrong', i === ans[k] && i !== j.correct[k]); }));
      $('#qres').textContent = `${j.score}/${j.total}`;
      quiz.querySelector('button[type=submit]').disabled = true;
      $('#qres').scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (j.added > 0) reward(j); else toast(j.score === j.total ? 'Керемет! Барлығы дұрыс.' : 'Дұрыс жауаптар жасылмен белгіленді.');
    } catch (err) { toast('Байланыс үзілді. Қайталап көріңіз.'); }
  });

  /* ---------- «Желсіз түнде жарық ай» әні ---------- */
  const song = $('#song');
  if (song) {
    const a = song.querySelector('audio'), b = song.querySelector('button'), ic = song.querySelector('.pl');
    const set = p => { song.classList.toggle('play', p); ic.setAttribute('d', p ? 'M5 3h4v14H5zM11 3h4v14h-4z' : 'M5 3l12 7-12 7z'); b.setAttribute('aria-label', p ? 'Тоқтату' : 'Әнді ойнату'); };
    b.onclick = () => { if (a.paused) a.play().then(() => set(true)).catch(() => toast('Әнді ойнату мүмкін болмады')); else { a.pause(); set(false); } };
    a.onended = () => set(false);
  }

  /* ---------- әкімші: растау және автожіберу ---------- */
  $$('form[data-confirm]').forEach(f => f.addEventListener('submit', e => { if (!confirm(f.dataset.confirm)) e.preventDefault(); }));
  $$('[data-autosubmit]').forEach(s => s.addEventListener('change', () => s.form.submit()));
}
