// Ұпай, деңгей, белгі және коллекция ережелері. Барлығы серверде есептеледі.
const db = require('./db');

const PTS = { word: 10, poem: 5, quiz: 4, day: 3, badge: 15 };
const LEVELS = [[0, 'Шәкірт'], [60, 'Оқырман'], [150, 'Ізденуші'], [300, 'Ойшыл'], [600, 'Абайтанушы']];
const UNLOCK = [20, 50, 90, 140, 200, 270, 350, 440, 540, 650];

const COLLS = {
  car: {
    title: 'Көлік гаражы', unit: 'көлік', img: 'car',
    items: ['Тұлпар', 'Жайдарман', 'Дала жүйрігі', 'Көкжал', 'Қаршыға', 'Бәйге', 'Керуен', 'Нұр', 'Самұрық', 'Алтын тұлпар'],
    about: 'Оқыған сайын гаражыңызға жаңа көлік макеті қосылады. Соңғысы — «Алтын тұлпар».'
  },
  flower: {
    title: 'Гүл бағы', unit: 'гүл', img: 'flower',
    items: ['Бәйшешек', 'Түймедақ', 'Қызғалдақ', 'Көкнәр', 'Шегіргүл', 'Қоңыраугүл', 'Күнбағыс', 'Жауқазын', 'Раушан', 'Алтын раушан'],
    about: 'Даланың гүлдері бір-бірлеп ашылады. Ең соңғысы — «Алтын раушан».'
  },
  arch: {
    title: 'Сәулет мұражайы', unit: 'ғимарат', img: 'arch',
    items: ['Киіз үй', 'Айша бибі кесенесі', 'Қарахан кесенесі', 'Абай–Шәкәрім кесенесі', 'Қожа Ахмет Ясауи кесенесі', 'Зеңков соборы', 'Бәйтерек', 'Хан Шатыр', 'Ақорда', 'Алтын киіз үй'],
    about: 'Киіз үйден Бәйтерекке дейін: Қазақстан сәулетінің макеттері. Соңғысы — «Алтын киіз үй».'
  }
};

function stats(u, poemsTotal) {
  const r = db.prepare(`SELECT SUM(item LIKE 'w%') w, SUM(item LIKE 'p:%') p FROM reads WHERE user_id=?`).get(u.id);
  const words = r.w || 0, poems = r.p || 0;
  const badges = badgeList(u, words, poems, poemsTotal);
  const nb = badges.filter(b => b.on).length;
  const points = words * PTS.word + poems * PTS.poem + u.quiz_best * PTS.quiz + u.days * PTS.day + nb * PTS.badge;
  return { words, poems, badges, points, level: levelOf(points), unlocked: unlockedCount(points) };
}

function badgeList(u, words, poems, poemsTotal) {
  return [
    { t: 'Алғашқы қадам', d: 'Бірінші мәтінді оқу', on: words + poems > 0 },
    { t: 'Он баспалдақ', d: '10 қара сөз оқу', on: words >= 10 },
    { t: 'Жарты жол', d: '23 қара сөз оқу', on: words >= 23 },
    { t: 'Шыңда', d: '45 қара сөздің бәрін оқу', on: words >= 45 },
    { t: 'Ақын жолымен', d: '20 өлең оқу', on: poems >= Math.min(20, poemsTotal || 20) },
    { t: 'Ойшыл', d: 'Тесттен 10/10 алу', on: u.quiz_best >= 10 },
    { t: 'Тұрақты оқырман', d: '7 күн қатарынан кіру', on: u.best_streak >= 7 }
  ];
}

function levelOf(p) {
  let i = 0;
  while (i < LEVELS.length - 1 && p >= LEVELS[i + 1][0]) i++;
  const next = LEVELS[i + 1];
  return { i, name: LEVELS[i][1], from: LEVELS[i][0], next: next ? next[0] : null, nextName: next ? next[1] : null };
}
const unlockedCount = p => UNLOCK.filter(t => p >= t).length;

// Күн сайынғы кіруді тіркеу (жергілікті уақыт: Қазақстан, UTC+5)
function dayStr(d = new Date()) {
  const t = new Date(d.getTime() + 5 * 3600e3);
  return t.toISOString().slice(0, 10);
}
function touchDay(u) {
  const today = dayStr();
  if (u.last_day === today) return;
  const y = dayStr(new Date(Date.now() - 864e5));
  const streak = u.last_day === y ? u.streak + 1 : 1;
  db.prepare('UPDATE users SET last_day=?, streak=?, best_streak=MAX(best_streak,?), days=days+1 WHERE id=?').run(today, streak, streak, u.id);
  db.prepare('INSERT OR IGNORE INTO visits(user_id,day) VALUES(?,?)').run(u.id, today);
  Object.assign(u, { last_day: today, streak, days: u.days + 1, best_streak: Math.max(u.best_streak, streak) });
}

// Рейтинг үшін бәрінің ұпайын бір сұраумен есептеу
function allScores(poemsTotal, all = false) {
  const rows = db.prepare(`SELECT u.*, COALESCE(SUM(r.item LIKE 'w%'),0) w, COALESCE(SUM(r.item LIKE 'p:%'),0) p
    FROM users u LEFT JOIN reads r ON r.user_id=u.id ${all ? '' : 'WHERE u.blocked=0'} GROUP BY u.id`).all();
  return rows.map(u => {
    const badges = badgeList(u, u.w, u.p, poemsTotal);
    const points = u.w * PTS.word + u.p * PTS.poem + u.quiz_best * PTS.quiz + u.days * PTS.day + badges.filter(b => b.on).length * PTS.badge;
    return { id: u.id, name: u.name, role: u.role, grp: u.grp, college: u.college, coll: u.coll, words: u.w, poems: u.p, points, level: levelOf(points).name, unlocked: unlockedCount(points), last_day: u.last_day, created_at: u.created_at, quiz_best: u.quiz_best, streak: u.streak, phone: u.phone, blocked: u.blocked };
  });
}

module.exports = { PTS, LEVELS, UNLOCK, COLLS, stats, levelOf, unlockedCount, touchDay, dayStr, allScores };
