/* Пропущенный вызов — движок текстовой игры.
   Сцены описываются в js/story/*.js через scene(id, def).

   def = {
     title:  'Акт 1 · 3 года',          // подпись в верхней строке
     bg:     'hall',                    // ключ фона из Game.bgs
     route:  s => 'id' | null,          // (необязательно) перенаправить до показа
     text:   [ элементы текста ],       // показываются по одному экрану
     choices:[ выбор, ... ],
     after:  [ элементы текста ],       // общий текст после любого выбора
     next:   'id' | s => 'id',
     custom: 'имя'                      // особый экран (ввод имени, итоги)
   }

   Элемент текста: строка | {flash:'…'} | {note:'…'} | s => элемент | массив | null

   выбор = {
     text:  'Текст кнопки',
     risk:  'yellow' | 'orange' | 'red',
     if:    s => bool,  hint: 'почему недоступно',   // серый, если условие ложно
     hidden:s => bool,                               // не показывать вовсе
     fx:    эффекты,
     check: { stat:'sword', diff: 5 | s => 5 },
     ok:    { text:[…], fx:{…} },  fail: { text:[…], fx:{…} },
     out:   [ текст результата ],
     next:  'id' | s => 'id'
   }

   эффекты = { sword:1, mind:1, links:1, exp:1, susp:1, resp:1, regret:1,
               rel:{mother:1}, flags:['a','b'], set:{key:value},
               wound:'light'|'heavy', fn: s => {} }
*/

const STAT_NAMES = { sword: 'Меч', mind: 'Ум', links: 'Связи' };
const HIDDEN_STATS = ['susp', 'resp', 'regret', 'exp']; // опыт не показываем: он решает только, выживет ли герой при смертельном провале
const REL_NAMES = { mother: 'Мать', father: 'Отец', ilva: 'Ильва', gron: 'Грон', kaya: 'Кая' }; // пути дописывают своих
const RISK = {
  yellow: '🟡 Осторожно',
  orange: '🟠 Опасно',
  red: '🔴 Смертельно',
};
const RISK_EXP = { yellow: 1, orange: 2, red: 3 };
const SAVE_KEY = 'pv_save_v1';

const Game = {
  scenes: {},
  custom: {},
  bgs: {},
  endings: {},     // id -> { n, name, img, kind:'main'|'death', hint }
  pathStart: {},   // путь -> первая сцена
  pathStats: {},   // ключ -> { name, icon } для статов путей (хранятся в s.vars)
  s: null,
  queue: [],
  onQueueEnd: null,
  current: null,
};

function scene(id, def) { Game.scenes[id] = def; }

/* ---------- Состояние ---------- */

function newState() {
  return {
    name: '', pastG: 'm', newG: 'm', hero: '',
    trait: null,
    stats: { sword: 0, mind: 0, links: 0, exp: 0, susp: 0, resp: 0, regret: 0 },
    rel: { mother: 0, father: 0, ilva: 0, gron: 0, kaya: 0 },
    flags: {},
    vars: {},
    wounds: [],
    sceneCount: 0,
    scene: 'P1',
  };
}

function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(Game.s)); } catch (e) { /* без сохранения */ }
}
/* Старые сохранения: золото в полоске академии магии, полоска пересчитывается заново */
function fixSave(s) {
  const bar = s && s.vars && s.vars.bar;
  if (bar && bar.length === 1 && bar[0] === 'magic') bar.push('gold');
  if (s) delete s.shown;
  return s;
}
function loadSave() {
  try { const raw = localStorage.getItem(SAVE_KEY); return raw ? fixSave(JSON.parse(raw)) : null; } catch (e) { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }

/* ---------- Шаблоны текста ---------- */

function t(str) {
  const s = Game.s;
  if (typeof str !== 'string') return '';
  return str
    .replace(/\[п:\s*([^|\]]*?)\s*\|\s*([^\]]*?)\s*\]/g, (_, m, f) => (s.pastG === 'f' ? f : m))
    .replace(/\[н:\s*([^|\]]*?)\s*\|\s*([^\]]*?)\s*\]/g, (_, m, f) => (s.newG === 'f' ? f : m))
    .replace(/\{имя\}/g, s.name || '…')
    .replace(/\{герой\}/g, s.hero || '…')
    .replace(/\{отряд\}/g, (s.vars && s.vars.squad) || 'отряд')
    .replace(/\{дом\}/g, (s.vars && s.vars.house) || 'торговый дом');
}

function esc(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ---------- Эффекты ---------- */

function apply(fx) {
  if (!fx) return [];
  const s = Game.s;
  const notes = [];
  for (const k of Object.keys(STAT_NAMES).concat(HIDDEN_STATS)) {
    if (typeof fx[k] === 'number' && fx[k] !== 0) {
      s.stats[k] += fx[k];
      if (STAT_NAMES[k]) notes.push(`${STAT_NAMES[k]} ${fx[k] > 0 ? '+' : ''}${fx[k]}`);
    }
  }
  if (fx.rel) {
    for (const [k, v] of Object.entries(fx.rel)) {
      if (Game.relGone && Game.relGone(s, k)) continue;
      s.rel[k] = Math.max(-5, Math.min(5, (s.rel[k] || 0) + v));
      if (v) notes.push(`${REL_NAMES[k] || k} ${v > 0 ? '+' : ''}${v}`);
    }
  }
  if (fx.flags) {
    const list = Array.isArray(fx.flags) ? fx.flags : Object.keys(fx.flags);
    list.forEach(f => { s.flags[f] = true; });
  }
  if (fx.unflag) fx.unflag.forEach(f => { delete s.flags[f]; });
  if (fx.set) Object.assign(s.vars, fx.set);
  if (fx.add) {
    for (const [k, v] of Object.entries(fx.add)) {
      if (!v) continue;
      s.vars[k] = (s.vars[k] || 0) + v;
      const ps = Game.pathStats[k];
      if (ps && ps.name && !ps.hidden) notes.push(ps.note ? ps.note(v) : `${ps.name} ${v > 0 ? '+' : ''}${v}`);
    }
  }
  if (fx.wound) {
    const len = fx.wound === 'heavy' ? 3 : 1;
    s.wounds.push({ type: fx.wound, until: s.sceneCount + len });
    notes.push(fx.wound === 'heavy' ? 'Тяжёлая рана' : 'Лёгкая рана');
  }
  if (fx.fn) fx.fn(s);
  return notes;
}

const MAIM_NAMES = {
  broken_arm_childhood: 'криво сросшаяся рука', scar_face: 'шрам через глаз',
  maim_eye: 'потерянный глаз', right_arm_maimed: 'искалеченная правая рука', maim_leg: 'хромая нога',
};
function maimList(s) { return Object.keys(MAIM_NAMES).filter(k => s.flags[k]).map(k => MAIM_NAMES[k]); }

function woundPenalty() {
  const s = Game.s;
  return s.wounds.filter(w => w.until >= s.sceneCount).length;
}

/* ---------- Проверки ---------- */

function statValue(key) {
  const s = Game.s;
  if (key.includes('+')) return key.split('+').reduce((a, k) => a + statValue(k), 0);
  if (key in s.stats) return s.stats[key];
  const ps = Game.pathStats[key];
  if (ps && ps.calc) return ps.calc(s);
  return s.vars[key] || 0;
}

const STAT_INSTR = { sword: 'Мечом', mind: 'Умом', links: 'Связями' };
function statName(key) {
  if (key.includes('+')) return key.split('+').map(statName).join(' + ');
  return STAT_NAMES[key] || (Game.pathStats[key] && Game.pathStats[key].name) || key;
}

/* Всё, что нужно знать о проверке до броска */
function checkInfo(check) {
  const s = Game.s;
  const diff = typeof check.diff === 'function' ? check.diff(s) : check.diff;
  const base = statValue(check.stat);
  const sw = check.stat.split('+').includes('sword');
  const bonus = (sw && s.trait === 'persist') ? 1 : 0;
  const maim = sw ? (s.vars.maimPen || 0) : 0;
  const pen = sw ? woundPenalty() + maim : 0;
  const mod = base + bonus - pen;
  const wins = [1, 2, 3].filter(r => mod + r >= diff).length;
  return { diff, base, bonus, pen, mod, wins };
}

function chanceText(wins) {
  if (wins >= 3) return 'наверняка';
  if (wins <= 0) return 'шансов нет';
  return `шанс ${wins} из 3`;
}

function doCheck(check) {
  const i = checkInfo(check);
  const roll = 1 + Math.floor(Math.random() * 3);
  const total = i.mod + roll;
  const ok = total >= i.diff;
  Game.s.vars._lastFail = !ok;
  const name = statName(check.stat);
  let parts = `${name} ${i.base}`;
  if (i.bonus) parts += ` + черта ${i.bonus}`;
  if (i.pen) parts += ` − раны и увечья ${i.pen}`;
  parts += ` + кубик ${roll} = ${total}, нужно ${i.diff}`;
  let verdict;
  if (ok) {
    verdict = i.mod + 1 >= i.diff ? 'Успех. Хватило навыка.' : 'Успех. Повезло с кубиком.';
  } else {
    const sure = i.diff - 1 - i.bonus + i.pen; // значение стата, при котором успех наверняка
    verdict = `Неудача. Не хватило ${i.diff - total}.`;
    if (STAT_INSTR[check.stat]) verdict += ` С ${STAT_INSTR[check.stat]} ${sure} вышло бы наверняка.`;
    if (i.pen) verdict += ' Мешают раны.';
  }
  return { ok, html: `🎲 ${parts}<br><b>${verdict}</b>` };
}

/* ---------- Экран ---------- */

const $ = id => document.getElementById(id);

const IMG_DIR = 'img/';
const imgCache = {};

function bgUrl(bg) { return bg && bg.img ? IMG_DIR + bg.img + '.webp' : null; }

/* Подгружаем картинку заранее, чтобы фон не мигал */
function preload(file) {
  if (!file || imgCache[file]) return;
  const im = new Image();
  im.src = IMG_DIR + file + '.webp';
  imgCache[file] = im;
}

function setBg(key) {
  if (typeof key === 'function') key = key(Game.s);
  if (Game.map) Game.map.onBg(key);
  const bg = Game.bgs[key] || { label: key || '', g: 'linear-gradient(160deg,#1b1f2e,#0e1016)' };
  const url = bgUrl(bg);
  $('bg').style.background = url ? `url("${url}") center / cover no-repeat, ${bg.g}` : bg.g;
  const showLabel = !url && bg.label;
  $('bgLabel').textContent = showLabel ? `фон: ${bg.label}` : '';
  $('bgLabel').hidden = !showLabel;
  if (bg.img) preload(bg.img);
}

/* Портрет персонажа: Game.portraits[key] — имя файла или функция от состояния */
function portraitFile(key) {
  let p = Game.portraits && Game.portraits[key];
  if (typeof p === 'function') p = p(Game.s);
  return p || null;
}
function portraitUrl(key) { const p = portraitFile(key); return p ? IMG_DIR + p + '.webp' : null; }
/* Маленький кадр с лицом для меню */
function avatarUrl(key) { const p = portraitFile(key); return p ? IMG_DIR + 'av/' + p + '.webp' : null; }

function setChapter(title) {
  if (typeof title === 'function') title = title(Game.s);
  $('topbar').hidden = !title;
  $('chapter').textContent = title ? t(title) : '';
}

function expand(items) {
  const out = [];
  const walk = it => {
    if (it == null || it === false) return;
    if (typeof it === 'function') return walk(it(Game.s));
    if (Array.isArray(it)) return it.forEach(walk);
    out.push(it);
  };
  walk(items);
  return out;
}

function renderItem(it) {
  const el = document.createElement('p');
  el.className = 'fade';
  if (typeof it === 'string') {
    el.innerHTML = esc(t(it));
  } else if (it.fade) {
    el.classList.add('flash', 'faded');
    el.innerHTML = esc(t(it.fade));
  } else if (it.flash) {
    el.classList.add('flash');
    el.innerHTML = esc(t(it.flash));
  } else if (it.note) {
    el.classList.add('note');
    el.innerHTML = esc(t(it.note));
  } else if (it.epi) {
    el.classList.add('epi');
    el.innerHTML = esc(t(it.epi));
  } else if (it.check) {
    el.classList.add('check', it.ok ? 'ok' : 'fail');
    el.innerHTML = it.check;
  }
  return el;
}

function playQueue(items, done) {
  Game.queue = expand(items);
  Game.onQueueEnd = done;
  $('choices').innerHTML = '';
  nextScreen();
}

function nextScreen() {
  const box = $('text');
  if (!Game.queue.length) {
    $('tapHint').hidden = true;
    syncBar();
    const done = Game.onQueueEnd;
    Game.onQueueEnd = null;
    if (done) done();
    return;
  }
  // смена фона посреди сцены: {bg: 'ключ'}
  while (Game.queue.length && Game.queue[0].bg) setBg(Game.queue.shift().bg);
  if (!Game.queue.length) return nextScreen();
  const it = Game.queue.shift();
  box.innerHTML = '';
  box.appendChild(renderItem(it));
  // заметки и проверки показываем вместе со следующим экраном
  let hasNote = !!it.note;
  while (Game.queue.length && (Game.queue[0].note || Game.queue[0].check)) {
    const nx = Game.queue.shift();
    if (nx.note) hasNote = true;
    box.appendChild(renderItem(nx));
  }
  if (hasNote) syncBar();
  $('tapHint').hidden = false;
  $('panel').scrollTop = 0;
}

/* ---------- Ход игры ---------- */

function resolveNext(next) {
  return typeof next === 'function' ? next(Game.s) : next;
}

function goto(id) {
  let def = Game.scenes[id];
  // перенаправления
  let guard = 0;
  while (def && def.route && guard++ < 20) {
    const r = def.route(Game.s);
    if (!r || r === id) break;
    id = r;
    def = Game.scenes[id];
  }
  if (!def) { console.error('Нет сцены', id); return; }

  const s = Game.s;
  s.scene = id;
  save();
  s.sceneCount += 1;
  Game.current = def;

  setChapter(def.title);
  setBg(def.bg);
  $('text').innerHTML = '';
  $('choices').innerHTML = '';

  if (def.custom) {
    if (def.fx) apply(def.fx);
    if (def.custom === 'textInput') renderBar(); else showBar(false);
    Game.custom[def.custom](def);
    return;
  }
  renderBar();
  if (def.fx) {
    const notes = apply(def.fx);
    def._notes = notes;
  }
  playQueue(def.text || [], () => showChoices(def));
}

/* Подсказка, когда варианты ответа не видны без прокрутки */
function updateMore() {
  const first = $('choices').querySelector('.choice');
  $('moreHint').hidden = !first || !$('overlay').hidden ||
    first.getBoundingClientRect().top <= $('panel').getBoundingClientRect().bottom - 40;
}
function watchMore() {
  new MutationObserver(updateMore).observe($('choices'), { childList: true });
  new MutationObserver(updateMore).observe($('overlay'), { attributes: true, attributeFilter: ['hidden'] });
  $('panel').addEventListener('scroll', updateMore);
  window.addEventListener('resize', updateMore);
  $('moreHint').addEventListener('click', () => {
    const p = $('panel');
    p.scrollBy({ top: $('choices').getBoundingClientRect().top - p.getBoundingClientRect().top - 60, behavior: 'smooth' });
  });
}

function showChoices(def) {
  const s = Game.s;
  const box = $('choices');
  box.innerHTML = '';
  const list = (def.choices || []).filter(c => !(c.hidden && c.hidden(s)));
  if (!list.length) {
    if (def.ending) return playQueue(def.after || [], () => showEnding(def));
    return playQueue(def.after || [], () => goto(resolveNext(def.next)));
  }
  let places = !!def.map;
  list.forEach(c => {
    const b = document.createElement('button');
    b.className = 'choice';
    const allowed = !c.if || c.if(s);
    const risk = typeof c.risk === 'function' ? c.risk(s) : c.risk;
    let html = '';
    if (risk || c.check) {
      let tag = risk ? RISK[risk] : '🎲 Проверка';
      if (c.check && allowed) {
        const ci = checkInfo(c.check);
        tag += ` · ${statName(c.check.stat)} · ${chanceText(ci.wins)}`;
      }
      html += `<span class="risk ${risk || 'plain'}">${tag}</span>`;
    }
    html += esc(t(typeof c.text === 'function' ? c.text(s) : c.text));
    const about = allowed && Game.map && Game.map.about(c, s);
    if (about) { html += `<span class="hint">${esc(about)}</span>`; places = true; }
    if (!allowed && c.hint) html += `<span class="hint">${esc(t(c.hint))}</span>`;
    b.innerHTML = html;
    if (!allowed) {
      if (!c.hint) return;
      b.disabled = true;
    } else {
      b.addEventListener('click', ev => { ev.stopPropagation(); choose(def, c, risk); });
    }
    box.appendChild(b);
  });
  if (places && Game.map && Game.map.known(s)) {
    const m = document.createElement('button');
    m.className = 'maplink';
    m.textContent = '🗺 Посмотреть карту';
    m.addEventListener('click', ev => { ev.stopPropagation(); openMap(); });
    box.appendChild(m);
  }
  if (list.some(c => c.risk || c.check)) maybeTip('risk');
}

function choose(def, c, risk) {
  $('choices').innerHTML = '';
  const items = [];
  const notes = apply(c.fx);
  if (c.out) items.push(c.out);
  if (c.check) {
    const r = doCheck(c.check);
    items.push({ check: r.html, ok: r.ok });
    const branch = r.ok ? c.ok : c.fail;
    let bnotes = [];
    if (branch) bnotes = apply(branch.fx);
    if (r.ok && risk) bnotes = bnotes.concat(apply({ exp: RISK_EXP[risk] }));
    if (branch && branch.text) items.push(branch.text);
    const all = notes.concat(bnotes);
    if (all.length) items.push({ note: all.join(' · ') });
  } else if (notes.length) {
    items.push({ note: notes.join(' · ') });
  }
  if (def.after) items.push(def.after);
  const next = c.next !== undefined ? c.next : def.next;
  playQueue(items, () => goto(resolveNext(next)));
}

/* ---------- Полоска навыков ---------- */

const BAR_STATS = [['sword', '⚔'], ['mind', '🧠'], ['links', '🤝']];

function showBar(on) { $('statbar').hidden = !on; }

/* Показываем то, что игрок уже «увидел» в тексте; новые значения раскрываются вместе с заметкой */
function renderBar(changed) {
  const s = Game.s;
  if (!s || !s.hero) { showBar(false); return; }
  if (!s.shown) s.shown = barNow();
  const v = s.shown;
  let html = '';
  for (const [k, icon] of BAR_STATS) {
    const d = changed && changed[k];
    html += `<span class="st${d ? ' bump' : ''}" title="${STAT_NAMES[k]}">${icon} <b>${v[k]}</b>${d ? `<i class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d}</i>` : ''}</span>`;
  }
  for (const k of (s.vars.bar || [])) {
    const ps = Game.pathStats[k];
    if (!ps) continue;
    const d = changed && changed[k];
    const val = ps.fmt ? ps.fmt(v[k] || 0, s) : (v[k] || 0);
    html += `<span class="st${d ? ' bump' : ''}" title="${ps.name}">${ps.icon} <b>${val}</b>${d ? `<i class="${d > 0 ? 'up' : 'down'}">${ps.cur ? (d > 0 ? '↑' : '↓') : (d > 0 ? '+' : '') + d}</i>` : ''}</span>`;
  }
  if (v.wound) html += `<span class="st wound${changed && changed.wound ? ' bump' : ''}">🩸 −${v.wound} к Мечу</span>`;
  $('statbar').innerHTML = html;
  showBar(true);
}

/* cur: показываем не само число, а то, что из него следует (например, ранг) */
function pathVal(k) {
  const ps = Game.pathStats[k];
  return ps && ps.cur ? ps.cur(Game.s) : (Game.s.vars[k] || 0);
}

function barNow() {
  const s = Game.s;
  const now = { ...s.stats, wound: woundPenalty() };
  for (const k of (s.vars.bar || [])) now[k] = pathVal(k);
  return now;
}

function syncBar() {
  const s = Game.s;
  if (!s || !s.hero) return renderBar();
  const prev = s.shown || { ...s.stats, wound: 0 };
  const now = barNow();
  const changed = {};
  let any = false;
  for (const k of ['sword', 'mind', 'links', 'wound'].concat(s.vars.bar || [])) {
    if (now[k] !== prev[k]) { changed[k] = now[k] - prev[k]; any = true; }
  }
  s.shown = now;
  renderBar(any ? changed : null);
}

/* ---------- Подсказки и «Как играть» ---------- */

const TIPS_KEY = 'pv_tips_v1';
const TIPS = {
  risk: {
    title: 'Риск и удача',
    body: [
      'Цветная метка на кнопке означает риск: 🟡 осторожно, 🟠 опасно, 🔴 смертельно.',
      'Исход зависит от навыка и немного от удачи. К навыку добавляется кубик от 1 до 3, и если сумма не меньше сложности, всё получается.',
      'На кнопке сразу написан шанс. Чем выше навык, тем меньше решает случай.',
      'Удачный риск закаляет: бывалый герой может выжить там, где новичок погибнет. Неудача стоит раны, а иногда и жизни.',
      'Твои навыки всегда видны внизу экрана.',
    ],
  },
};

function tipsSeen() { try { return JSON.parse(localStorage.getItem(TIPS_KEY)) || {}; } catch (e) { return {}; } }

function maybeTip(key) {
  const seen = tipsSeen();
  if (seen[key]) return;
  seen[key] = true;
  try { localStorage.setItem(TIPS_KEY, JSON.stringify(seen)); } catch (e) {}
  const tip = TIPS[key];
  const o = $('overlay');
  o.innerHTML = `<div class="tip"><h2>${tip.title}</h2>${tip.body.map(p => `<p>${p}</p>`).join('')}
    <button class="primary" id="tipOk">Понятно</button></div>`;
  o.hidden = false;
  $('tipOk').onclick = ev => { ev.stopPropagation(); o.hidden = true; };
}

function openHelp(back) {
  const o = $('overlay');
  o.innerHTML = `<div class="tip">
    <h2>Как играть</h2>
    <p>Ты читаешь историю и делаешь выбор. Нажми на текст, чтобы листать дальше.</p>
    <h3>Навыки</h3>
    <p>⚔ Меч: драка, выносливость, всё, что делается телом.<br>🧠 Ум: хитрость, наблюдательность, слова.<br>🤝 Связи: знакомства и репутация.</p>
    <p>Навыки растут от твоих решений и всегда видны внизу экрана. Каждое новое прохождение начинается с нуля.</p>
    <h3>Риск</h3>
    <p>🟡 Осторожно, 🟠 Опасно, 🔴 Смертельно. В рискованном выборе к навыку добавляется кубик от 1 до 3. Если сумма не меньше сложности, получилось. Шанс написан прямо на кнопке.</p>
    <p>Удачный риск закаляет. Бывалый герой может выжить там, где новичок погибнет.</p>
    <h3>Раны</h3>
    <p>🩸 Рана отнимает очки Меча, пока не заживёт. Лёгкая проходит за сцену, тяжёлая держится дольше. Некоторые увечья остаются навсегда.</p>
    <h3>Последствия</h3>
    <p>Многое из того, что ты делаешь, не отражается в цифрах. Люди запоминают, как ты с ними поступил(а). Это скажется позже.</p>
    <p>Игра сохраняется сама в начале каждой сцены.</p>
    <button class="primary" id="helpOk">Назад</button>
  </div>`;
  o.hidden = false;
  $('helpOk').onclick = ev => { ev.stopPropagation(); if (back) back(); else o.hidden = true; };
}

/* ---------- Меню ---------- */

function openMenu() {
  const s = Game.s;
  const o = $('overlay');
  let html = '<h2>Меню</h2>';
  if (s && s.hero) {
    html += `<h3>${esc(s.hero)} Вальмер</h3>`;
    for (const [k, n] of Object.entries(STAT_NAMES)) {
      html += `<div class="statrow"><span>${n}</span><span>${s.stats[k]}</span></div>`;
    }
    for (const k of (s.vars.bar || [])) {
      const ps = Game.pathStats[k];
      if (ps) html += `<div class="statrow"><span>${ps.name}</span><span>${ps.fmt ? ps.fmt(pathVal(k), s) : pathVal(k)}</span></div>`;
      const more = ps && ps.more && ps.more(s);
      if (more) html += `<div class="statrow"><span>${more[0]}</span><span>${more[1]}</span></div>`;
    }
    const w = s.wounds.filter(x => x.until >= s.sceneCount);
    const maims = maimList(s);
    html += `<div class="statrow"><span>Раны</span><span>${w.length ? w.map(x => x.type === 'heavy' ? 'тяжёлая' : 'лёгкая').join(', ') : 'нет'}</span></div>`;
    if (maims.length) html += `<div class="statrow"><span>Увечья</span><span>${maims.join(', ')}</span></div>`;
    html += '<h3>Отношения</h3>';
    for (const k of Object.keys(s.rel)) {
      const n = REL_NAMES[k] || k;
      if (s.vars.relHide && s.vars.relHide.includes(k)) continue;
      if (k === 'kaya' && !s.flags.met_kaya) continue;
      if (k === 'gron' && !s.flags.gron_teacher && s.sceneCount < 9) continue;
      const v = s.rel[k];
      const w2 = Math.abs(v) * 10;
      const style = v >= 0 ? `left:50%;width:${w2}%` : `left:${50 - w2}%;width:${w2}%`;
      const pu = avatarUrl(k);
      const av = pu ? `<img class="avatar" src="${pu}" alt="">` : '';
      html += `<div class="statrow"><span class="who">${av}${n}</span><span class="bar"><i class="${v < 0 ? 'neg' : ''}" style="${style}"></i></span></div>`;
    }
  }
  html += `<div class="menu-actions">
    <button class="primary" id="mClose">Продолжить</button>
    ${Game.map && Game.map.known(s) ? '<button class="secondary" id="mMap">🗺 Карта</button>' : ''}
    <button class="secondary" id="mHelp">Как играть</button>
    <button class="secondary" id="mRestartScene">Начать сцену заново</button>
    <button class="secondary" id="mTitle">Главное меню</button>
  </div>`;
  o.innerHTML = html;
  o.hidden = false;
  $('mClose').onclick = () => { o.hidden = true; };
  if ($('mMap')) $('mMap').onclick = () => openMap(openMenu);
  $('mHelp').onclick = () => openHelp(openMenu);
  $('mRestartScene').onclick = () => {
    const saved = loadSave();
    o.hidden = true;
    if (saved) { Game.s = saved; goto(saved.scene); }
  };
  $('mTitle').onclick = () => { o.hidden = true; titleScreen(); };
}

/* ---------- Титульный экран ---------- */

function titleScreen() {
  Game.current = null;
  showBar(false);
  setChapter('');
  setBg('title');
  const saved = loadSave();
  $('text').innerHTML = '';
  $('tapHint').hidden = true;
  const box = $('choices');
  box.innerHTML = `<div class="title">
      <h1>Пропущенный вызов</h1>
      <p class="sub">Исекай. Вторая жизнь, в которой можно ответить.</p>
      ${saved && saved.scene !== 'P1' ? '<button class="primary" id="tContinue">Продолжить</button>' : ''}
      <button class="${saved && saved.scene !== 'P1' ? 'secondary' : 'primary'}" id="tNew">Новая игра</button>
      <button class="secondary" id="tGallery">Финалы · ${endingsCount()}</button>
      <button class="secondary" id="tHelp">Как играть</button>
    </div>`;
  $('tGallery').onclick = () => openGallery();
  if ($('tContinue')) $('tContinue').onclick = () => { Game.s = loadSave(); goto(Game.s.scene); };
  $('tHelp').onclick = () => openHelp();
  $('tNew').onclick = () => {
    if (saved && saved.scene !== 'P1' && !confirm('Начать заново? Текущее прохождение будет потеряно.')) return;
    clearSave();
    Game.s = newState();
    goto('P1');
  };
}

/* ---------- Свободный ввод ---------- */
/* def.input = { label, placeholder, key, presets:[…], max } */
Game.custom.textInput = function (def) {
  const s = Game.s;
  const inp = def.input;
  $('tapHint').hidden = true;
  playQueue(def.text || [], () => {
    const box = $('choices');
    box.innerHTML = `<div class="form">
      <label for="ti">${esc(t(inp.label))}</label>
      ${(inp.presets || []).map((p, i) => `<button class="secondary" data-p="${i}">${esc(p)}</button>`).join('')}
      <input id="ti" maxlength="${inp.max || 40}" autocomplete="off" placeholder="${esc(inp.placeholder || '')}">
      <button class="primary" id="tiGo">${inp.skip ? 'Готово' : 'Готово'}</button>
      ${inp.skip ? `<button class="secondary" id="tiSkip">${esc(inp.skip)}</button>` : ''}
    </div>`;
    const input = $('ti');
    input.onclick = ev => ev.stopPropagation();
    const finish = val => {
      if (val) s.vars[inp.key] = val.slice(0, inp.max || 40);
      if (inp.fx && val) apply(inp.fx);
      goto(resolveNext(def.next));
    };
    box.querySelectorAll('[data-p]').forEach(b => {
      b.onclick = ev => { ev.stopPropagation(); finish(inp.presets[+b.dataset.p]); };
    });
    $('tiGo').onclick = ev => { ev.stopPropagation(); const v = input.value.trim(); if (v) finish(v); };
    if ($('tiSkip')) $('tiSkip').onclick = ev => { ev.stopPropagation(); finish(''); };
  });
};

/* ---------- Финалы ---------- */

const ENDINGS_KEY = 'pv_endings_v1';
const DONATE_TG = 'vladykin1992';

function endingsSeen() { try { return JSON.parse(localStorage.getItem(ENDINGS_KEY)) || {}; } catch (e) { return {}; } }
function markEnding(id, variant) {
  const seen = endingsSeen();
  const rec = seen[id] || { variants: [] };
  if (variant && !rec.variants.includes(variant)) rec.variants.push(variant);
  seen[id] = rec;
  try { localStorage.setItem(ENDINGS_KEY, JSON.stringify(seen)); } catch (e) {}
}
function endingsCount() {
  const seen = endingsSeen();
  const all = Object.keys(Game.endings);
  return `${all.filter(id => seen[id]).length} из ${all.length}`;
}

/* Строка о прошлой смерти (Сводка, раздел 6, правило 5) */
const DEATH_LINES = {
  boy: 'Иногда тебе снится мальчик с мячом. Он уже, наверное, совсем взрослый. Ты надеешься, что он смотрит по сторонам.',
  crash: 'Ты так и не [п: узнал | узнала], кто звонил тогда с незнакомого номера. Теперь ты берёшь трубку, даже если не знаешь, кто там.',
  donor: 'Где-то в другом мире пожилая женщина живёт с твоей кровью. Это единственный звонок, на который ты [п: успел | успела] ответить.',
};

function openTelegramProfile() {
  const url = `https://t.me/${DONATE_TG}`;
  const tg = window.Telegram && window.Telegram.WebApp;
  if (tg && tg.initData && tg.openTelegramLink) tg.openTelegramLink(url);
  else window.open(url, '_blank', 'noopener');
}

function thanksBlock() {
  return `<div class="thanks">
    <h3>Спасибо, что сыграли</h3>
    <p>Игра бесплатная и без рекламы. Если она вам понравилась, автора можно поблагодарить подарком за звёзды в Telegram.</p>
    <button class="primary star" id="thanksBtn">⭐ Поблагодарить звёздами</button>
    <p class="small">Откроется профиль автора @${DONATE_TG}. Подарок отправляется из меню профиля.</p>
  </div>`;
}
function bindThanks() {
  const b = $('thanksBtn');
  if (b) b.onclick = ev => { ev.stopPropagation(); openTelegramProfile(); };
}

function showEnding(def) {
  const s = Game.s;
  const id = resolveNext(def.ending);
  const e = Game.endings[id];
  const variant = def.endVariant ? resolveNext(def.endVariant) : null;
  const tail = [];
  if (e.kind !== 'death' && !e.noDeathLine && !def.noDeathLine && DEATH_LINES[s.vars.death]) tail.push({ epi: DEATH_LINES[s.vars.death] });
  playQueue(tail, () => {
    markEnding(id, variant);
    clearSave();
    showBar(false);
    setChapter(e.kind === 'death' ? 'Смерть' : 'Финал');
    if (e.img) setBg('end_' + id);
    $('text').innerHTML = '';
    $('tapHint').hidden = true;
    $('choices').innerHTML = `<div class="form ending">
      <p class="note" style="margin:0">${e.kind === 'death' ? 'Смерть' : `Финал ${e.n} из 21`}</p>
      <h2>${esc(e.name)}</h2>
      ${variant ? `<p class="variant">${esc(t(variant))}</p>` : ''}
      <p class="note" style="margin:0">Открыто финалов: ${endingsCount()}</p>
      ${thanksBlock()}
      <button class="secondary" id="endAgain">Начать заново</button>
      <button class="secondary" id="endGallery">Галерея финалов</button>
      <button class="secondary" id="endTitle">Главное меню</button>
    </div>`;
    bindThanks();
    $('endAgain').onclick = ev => { ev.stopPropagation(); Game.s = newState(); goto('P1'); };
    $('endGallery').onclick = ev => { ev.stopPropagation(); openGallery(); };
    $('endTitle').onclick = ev => { ev.stopPropagation(); titleScreen(); };
  });
}

function openGallery() {
  const seen = endingsSeen();
  const o = $('overlay');
  const card = (id, e) => {
    const open = !!seen[id];
    const img = open && e.img ? `<img src="${IMG_DIR}${e.img}.webp" alt="">` : '<div class="locked">?</div>';
    const sub = open ? (seen[id].variants.length ? seen[id].variants.map(v => esc(t(v))).join(', ') : '') : esc(e.hint || '');
    return `<div class="gcard ${open ? '' : 'off'}">${img}<b>${open ? esc(e.name) : (e.kind === 'death' ? 'Смерть' : `Финал ${e.n}`)}</b><small>${sub}</small></div>`;
  };
  const list = Object.entries(Game.endings);
  o.innerHTML = `<h2>Финалы</h2><p class="note">Открыто: ${endingsCount()}</p>
    <h3>Основные</h3><div class="gallery">${list.filter(([, e]) => e.kind !== 'death').sort((a, b) => a[1].n - b[1].n).map(([id, e]) => card(id, e)).join('')}</div>
    <h3>Смерти</h3><div class="gallery">${list.filter(([, e]) => e.kind === 'death').map(([id, e]) => card(id, e)).join('')}</div>
    ${thanksBlock()}
    <div class="menu-actions"><button class="secondary" id="gClose">Назад</button></div>`;
  o.hidden = false;
  o.scrollTop = 0;
  bindThanks();
  $('gClose').onclick = () => { o.hidden = true; };
}

/* ---------- Запуск ---------- */

Game.boot = function () {
  const tg = window.Telegram && window.Telegram.WebApp;
  if (tg && tg.initData !== undefined) {
    try {
      tg.ready();
      tg.expand();
      if (tg.disableVerticalSwipes && tg.isVersionAtLeast && tg.isVersionAtLeast('7.7')) tg.disableVerticalSwipes(); // прокрутка текста не сворачивает игру
      tg.setHeaderColor && tg.setHeaderColor('#0e1016');
      tg.setBackgroundColor && tg.setBackgroundColor('#0e1016');
    } catch (e) { /* вне Telegram */ }
  }
  $('panel').addEventListener('click', () => {
    if (!$('overlay').hidden) return;
    if (Game.queue.length || Game.onQueueEnd) nextScreen();
  });
  watchMore();
  $('menuBtn').addEventListener('click', ev => { ev.stopPropagation(); openMenu(); });
  $('statbar').addEventListener('click', ev => { ev.stopPropagation(); openMenu(); });
  titleScreen();
};

/* Экспорт для отладки */
window.Game = Game;
window.scene = scene;
window.apply = apply;
window.t = t;
