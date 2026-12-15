// Қолданылуы: npm run make-admin -- +77001234567
// Көрсетілген нөмірмен тіркелген пайдаланушыны әкімші етеді.
const db = require('../lib/db');
let d = String(process.argv[2] || '').replace(/\D/g, '');
if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
if (d.length === 10) d = '7' + d;
if (!/^7\d{10}$/.test(d)) { console.error('Телефон нөмірін жазыңыз, мысалы: npm run make-admin -- +77001234567'); process.exit(1); }
const r = db.prepare("UPDATE users SET role='admin' WHERE phone=?").run('+' + d);
console.log(r.changes ? `+${d} енді әкімші.` : `+${d} нөмірімен тіркелген пайдаланушы табылмады. Алдымен сайтта тіркеліңіз.`);
