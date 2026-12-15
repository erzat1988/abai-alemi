// Мәтіндерді жүктеу: data/words.json, data/poems.json, data/quiz.json
// Әкімші енгізген түсіндірмелер (notes кестесі) үстінен қосылады.
const fs = require('fs');
const path = require('path');
const db = require('./db');

const D = path.join(__dirname, '..', 'data');
const load = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); } catch (e) { return d; } };

const words = load('words.json', []);          // [{n,title,theme,paras:[...]}]
const poems = load('poems.json', []);          // [{id,title,year,theme,stanzas:[...]}]
const quiz = load('quiz.json', []);            // [{q,o:[...],a}]
const seedNotes = load('notes.json', {});      // {item:{idea,questions:[],today,gloss:{}}}
const quotes = load('quotes.json', []);

const wordByN = new Map(words.map(w => [w.n, w]));
const poemById = new Map(poems.map(p => [p.id, p]));
const THEMES = [...new Set(poems.map(p => p.theme).filter(Boolean))];

function notes(item) {
  const s = seedNotes[item] || {};
  const r = db.prepare('SELECT * FROM notes WHERE item=?').get(item);
  const gloss = {};
  const parseGloss = t => String(t || '').split('\n').forEach(l => {
    const m = l.split(/\s+[—–-]\s+/);
    if (m.length >= 2 && m[0].trim()) gloss[m[0].trim()] = m.slice(1).join(' — ').trim();
  });
  if (r) {
    parseGloss(r.gloss);
    return {
      idea: r.idea, today: r.today, gloss,
      questions: r.questions.split('\n').map(x => x.trim()).filter(Boolean), edited: true
    };
  }
  Object.assign(gloss, s.gloss || {});
  return { idea: s.idea || '', today: s.today || '', gloss, questions: s.questions || [], edited: false };
}

function itemTitle(item) {
  if (item[0] === 'w') { const w = wordByN.get(+item.slice(1)); return w ? `${w.n}-сөз` : item; }
  const p = poemById.get(item.slice(2)); return p ? p.title : item;
}

module.exports = { words, poems, quiz, quotes, wordByN, poemById, THEMES, notes, itemTitle };
