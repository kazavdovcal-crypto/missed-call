/* Путь «Торговля». Источник: Путь_Торговля.md, Сводка_и_финалы.md */

Object.assign(REL_NAMES, { meira: 'Мейра' });
Game.pathStart.trade = 'T2.1';

Object.assign(Game.bgs, {
  t_market:  { img: '89_fountain_stall', label: 'рынок у фонтана', g: '#16120c' },
  t_shop:    { img: '90_bridge_shop', label: 'лавка на Мостовой', g: '#16120c' },
  t_office:  { img: '91_trade_office', label: 'кабинет торгового дома', g: '#16120c' },
  t_infirm:  { img: '92_infirmary', label: 'лазарет Брюно', g: '#16120c' },
  t_den:     { img: '93_pike_den', label: 'притон Щуки', g: '#16120c' },
  t_veldwin: { img: '94_veld_window', label: 'витрина «Вельд и дочери»', g: '#16120c' },
  t_salon:   { img: '95_veld_salon', label: 'салон Вельд', g: '#16120c' },
  t_fire:    { img: '96_warehouse_fire', label: 'горящий склад у реки', g: '#16120c' },
  t_rain:    { img: '97_shop_rain_night', label: 'лавка ночью под дождём', g: '#16120c' },
  t_interr:  { img: '98_interrogation', label: 'допросная обители', g: '#16120c' },
  t_council: { img: '99_guild_council', label: 'зал Совета гильдий', g: '#16120c' },
  t_holycar: { img: '100_holy_city_caravans', label: 'караваны на площади Святого Града', g: '#16120c' },
  t_fishing: { img: '101_fishing_town', label: 'рыбацкий городок', g: '#16120c' },
  t_soap:    { img: '102_first_soap', label: 'первая партия мыла', g: '#16120c' },
  t_leaflet: { img: '103_leaflet', label: 'листовка', g: '#16120c' },
  t_blast:   { img: '104_workshop_blast', label: 'взрыв в мастерской', g: '#16120c' },
  t_caravans:{ img: '105_caravans', label: 'караваны', g: '#16120c' },
});

Object.assign(Game.portraits, {
  meira: '183_meira', ulrich: '184_ulrich', pike: '185_pike', veld: '186_veld',
  tobias: '187_tobias', bruno: '188_bruno', sorel: '189_sorel',
});

const TRANKS = ['Лоток', 'Лавка', 'Торговый дом', 'Совет гильдий', 'Магнат'];
const trankN = s => {
  const g = s.vars.gold || 0;
  if (s.vars.final && g >= 1000) return 4;
  if (s.flags.council_seat && g >= 500) return 3;
  if (s.flags.house_open && g >= 200) return 2;
  return g >= 50 ? 1 : 0;
};
const trank = s => TRANKS[trankN(s)];

Object.assign(Game.pathStats, {
  trank: { name: 'Торговый ранг', icon: '⚖', calc: trankN, fmt: (v, s) => trank(s) },
});

const INV = {
  soap:    { n: 'Мыло', inc: 10, susp: 1 },
  alcohol: { n: 'Крепкий спирт', inc: 10, susp: 1 },
  press:   { n: 'Печатный станок', inc: 20, susp: 2 },
  glass:   { n: 'Стекло и зеркала', inc: 25, susp: 1 },
  bills:   { n: 'Векселя и счётная контора', inc: 30, susp: 2 },
  powder:  { n: 'Порох', inc: 40, susp: 4 },
  loom:    { n: 'Ткацкий станок', inc: 35, susp: 2 },
};
const hasInv = (s, k) => (s.vars.inv || []).includes(k);

const partner = s => s.vars.partner || null;
const P = s => partner(s) === 'meira' ? 'Мейра' : 'Кая';
const isKaya = s => partner(s) === 'kaya';
const isMeira = s => partner(s) === 'meira';
const pRel = s => partner(s) ? (s.rel[partner(s)] || 0) : -9;
const relP = n => s => { const k = partner(s); if (k) s.rel[k] = Math.max(-5, Math.min(5, (s.rel[k] || 0) + n)); };
const partnerWith = s => !!partner(s) && !s.flags.kaya_left && !s.flags.kaya_dead_t && !s.flags.kaya_hidden && !s.flags.kaya_arrested;
const tAge = n => `Торговля · ${n}`;
const goldAdd = (s, d) => { s.vars.gold = Math.max(0, (s.vars.gold || 0) + d); };

function income(s) {
  const f = s.flags;
  let sum = 0;
  (s.vars.inv || []).forEach(k => {
    if (k === 'press' && f.presses_stopped) return;
    if (k === 'powder' && f.powder_destroyed) return;
    let v = INV[k].inc;
    if (f.black_market) v += 5;
    if (f.bale_partner) v -= 2;
    if (s.vars.recipe_given === k) v -= 5;
    sum += Math.max(0, v);
  });
  if (f.pike_paid) sum = Math.round(sum * 0.7);
  if (f.pike_partner) sum += 10;
  if (f.veld_ally) sum += 15;
  if (f.kaya_left || f.kaya_hidden) sum -= 10;
  if (f.tobias_partner) sum -= 5;
  if (f.school) sum -= 5;
  return Math.max(0, sum) * 3; /* сезон = полгода торговли: базовые цифры документа ×3 */
}

function invChoices() {
  const req = {
    press:  [s => s.stats.links >= 3, 'Нужны Связи 3+'],
    glass:  [s => (s.vars.gold || 0) >= 60, 'Нужно Золото 60+'],
    bills:  [s => s.stats.mind >= 5, 'Нужен Ум 5+'],
    powder: [s => s.stats.mind >= 4, 'Нужен Ум 4+'],
    loom:   [s => (s.vars.gold || 0) >= 80, 'Нужно Золото 80+'],
  };
  const out = Object.keys(req).map(k => {
    const c = {
      text: INV[k].n, if: req[k][0], hint: req[k][1], hidden: s => hasInv(s, k),
      fx: { fn: s => { s.vars.inv.push(k); s.stats.susp += INV[k].susp; } },
      out: [s => ({ note: `Новое изобретение: ${INV[k].n} · Подозрение +${INV[k].susp}` })],
    };
    if (k === 'powder') {
      c.risk = 'red';
      c.out = [s => (isKaya(s) && pRel(s) >= 3 && partnerWith(s)) ? '— Ты [н: уверен | уверена]? — тихо спрашивает Кая. — Это же… для войны.' : null, s => ({ note: `Новое изобретение: Порох · Подозрение +4` })];
      c.check = { stat: 'mind', diff: 7 };
      c.ok = { text: ['Первая щепоть чёрного порошка вспыхивает на камне с сухим треском. Ты знаешь, что держишь в руках.'] };
      c.fail = {
        fx: { wound: 'heavy', fn: s => { goldAdd(s, -40); if (isKaya(s) && partnerWith(s) && Math.random() < 0.4) s.flags.kaya_burned = true; } },
        text: [{ bg: 't_blast' }, 'Мастерская взлетает на воздух. Ты приходишь в себя на мостовой, в ушах звенит.', s => s.flags.kaya_burned ? 'Кая сидит рядом. Пол-лица у неё в ожогах. Она пытается улыбнуться.' : null, { note: 'Тяжёлая рана · Золото −40' }],
      };
    }
    return c;
  });
  return out;
}

/* ---------- Торговый сезон ---------- */

function seasonGain(s, mult, extra) {
  const inc = income(s) * mult;
  goldAdd(s, inc + (extra || 0));
  s.vars._seasonMsg = `Доход за сезон: +${inc} золотых${extra ? ` · ${extra > 0 ? '+' : ''}${extra}` : ''}`;
}
const seasonNote = s => ({ note: s.vars._seasonMsg });
const veldHit = s => { if (s.flags.veld_war) { goldAdd(s, -20); return 'Люди Вельд перебивают сделку. Ещё −20 золотых.'; } return null; };

scene('T_SEASON', {
  title: s => `Торговый сезон · ${trank(s)}`, bg: s => s.flags.house_open ? 't_office' : 't_shop',
  fx: { fn: s => { s.vars.seasons = (s.vars.seasons || 0) + 1; if (s.flags.in_debt) goldAdd(s, -20); } },
  text: [
    s => `Изобретения: ${(s.vars.inv || []).map(k => INV[k].n).join(', ') || 'нет'}. Ожидаемый доход: ${income(s)} золотых.`,
    s => s.flags.in_debt ? { note: 'Проценты ростовщикам: Золото −20' } : null,
    'Как вести дела в этом сезоне?',
  ],
  choices: [
    { text: 'Закрыть долг ростовщикам (100 золотых)', hidden: s => !(s.flags.in_debt && (s.vars.gold || 0) >= 100), fx: { unflag: ['in_debt'], fn: s => { goldAdd(s, -100); s.vars.seasons -= 1; } }, out: ['Ростовщик пересчитывает монеты дважды и рвёт расписку.'], next: 'T_SEASON' },
    { text: 'Осторожно: только проверенные товары', fx: { fn: s => seasonGain(s, 1) }, out: [seasonNote] },
    {
      text: 'Расширяться: новые рынки, новые города', risk: 'orange', check: { stat: 'mind', diff: 6 },
      ok: { fx: { links: 1, susp: 1, fn: s => seasonGain(s, 2) }, text: ['Твои товары появляются в трёх новых городах.', seasonNote] },
      fail: { fx: { fn: s => seasonGain(s, 1, -20) }, text: ['Вложения в новый рынок пропадают.', seasonNote, veldHit] },
    },
    {
      text: 'Большая сделка: всё в один караван', risk: 'red', check: { stat: 'mind', diff: 9 },
      ok: { fx: { links: 2, exp: 2, fn: s => seasonGain(s, 4) }, text: [{ bg: 't_caravans' }, 'Караван возвращается с юга гружёный до верха. О тебе говорят на всех рынках столицы.', seasonNote] },
      fail: { fx: { fn: s => { const g = s.vars.gold || 0; if (g < 20) s.flags.in_debt = true; s.vars.gold = Math.floor(g / 2); s.vars._seasonMsg = g < 20 ? 'Ты в долгу у ростовщиков' : `Потеряна половина золота: −${g - Math.floor(g / 2)}`; } }, text: ['Караван не возвращается. Говорят, его взяли горцы на перевале.', seasonNote, veldHit] },
    },
  ],
  next: s => s.vars.seasonNext,
});
const toSeason = nxt => s => { s.vars.seasonNext = nxt; return 'T_SEASON'; };

/* =========================================================
   АКТ 2. ЮНОСТЬ
   ========================================================= */

scene('T2.1', {
  title: tAge('14 лет'), bg: 't_market',
  fx: { fn: s => {
    s.vars.act = 2; s.vars.bar = ['gold', 'trank'];
    s.vars.gold = s.vars.father_stance === 'protector' ? 30 : 5;
    s.vars.inv = s.vars.invention ? [s.vars.invention] : [];
    s.vars.partner = (s.flags.met_kaya && !s.flags.kaya_dead && s.rel.kaya >= 2) ? 'kaya' : 'meira';
    if (s.vars.partner === 'meira') s.rel.meira = 1;
    if (s.flags.kaya_confessed) s.flags.kaya_honest = true;
  } },
  text: [
    s => `Нижний город. Ты стоишь посреди рынка с котомкой, в которой всё твоё имущество.${s.vars.gold === 30 ? ' В кошельке тридцать золотых: отец дал их без единого слова.' : ''}`,
    s => isKaya(s) ? ['Кая уже договорилась о месте у фонтана, сторговала доски на прилавок и где-то стянула полотняный навес.', '— Ну что, [н: богатенький | богатенькая], — говорит она. — Говори, чем торгуем. Ты же у нас [н: умный | умная].'] : ['С тобой Мейра Фальк, вдова суконщика. Сорок лет, строгий чепец, цепкий взгляд.', '— Я двадцать лет держала лавку с мужем. Знаю, как торговать. Не знаю чем. Это твоё дело.'],
  ],
  next: s => s.vars.inv.length ? 'T2.1s' : 'T2.1i',
});

scene('T2.1i', {
  title: tAge('14 лет'), bg: 't_market',
  text: ['С чего начать?'],
  choices: [
    { text: 'Мыло', fx: { susp: 1, fn: s => s.vars.inv.push('soap') } },
    { text: 'Крепкий спирт', fx: { susp: 1, fn: s => s.vars.inv.push('alcohol') } },
  ],
  next: 'T2.1s',
});

scene('T2.1s', {
  title: tAge('14 лет'), bg: 't_soap',
  text: [s => `Первая партия: ${INV[s.vars.inv[0]].n.toLowerCase()}. Как продавать?`],
  choices: [
    { text: 'Дёшево, для всех', fx: { links: 1 }, out: ['Через месяц тебя знает весь нижний город.'] },
    { text: 'Дорого, для знати, через знакомства Вальмеров', fx: { susp: 1, add: { gold: 20 } }, out: ['Знать платит не торгуясь. И болтает.'] },
    { text: 'Раздать первую партию в ночлежках и лазарете', fx: { resp: 2, links: 2, flags: ['bruno_friend'] }, out: [{ bg: 't_infirm' }, 'Лекарь лазарета, старик Брюно, нюхает твоё мыло и долго молчит. Потом становится твоим первым постоянным покупателем и рассказывает о «чудо-мыле» всем знакомым.'] },
  ],
  next: toSeason('T2.2'),
});

scene('T2.2', {
  title: tAge('15 лет'), bg: 't_shop',
  text: [
    'Через год у вас уже настоящая лавка: тесная комната на Мостовой улице. Дела идут, и это замечают.',
    'В лавку заходит полный человек в бархате, с цепью мастера гильдии на шее. Ульрих Бэйл.',
    '— Торговать в столице без лицензии гильдии нельзя, [н: юный | юная] Вальмер. Лицензия стоит пятьдесят золотых и вступительный взнос. И рецепт вашего товара, разумеется, для гильдейского реестра.',
    'Рецепт. Он хочет твоё изобретение.',
    s => s.newG === 'f' ? '— Впрочем, барышне лицензию выдать не могу. Закон. Найдите мужчину, который за вас поручится.' : null,
  ],
  choices: [
    { text: 'Заплатить и отдать рецепт', if: s => (s.vars.gold || 0) >= 50, hint: 'Нужно 50 золотых', fx: { flags: ['guild_member'], fn: s => { goldAdd(s, -50); s.vars.recipe_given = s.vars.inv[0]; } }, out: ['Торговля законна. Через год гильдия начинает делать твой товар сама.', { note: 'Золото −50 · доход этого товара −5 навсегда' }] },
    {
      text: 'Заплатить, но отдать ложный рецепт', if: s => (s.vars.gold || 0) >= 50, hint: 'Нужно 50 золотых', check: { stat: 'mind', diff: 6 },
      ok: { fx: { flags: ['guild_member', 'bale_fooled'], susp: 1, fn: s => goldAdd(s, -50) }, text: ['По рецепту, который получил Бэйл, ничего не выходит. Он злится и ищет почему.'] },
      fail: { fx: { flags: ['bale_enemy'] }, text: ['Бэйл замечает подлог сразу.\n\n— Вы пожалеете, [н: юный | юная] Вальмер.'] },
    },
    { text: 'Отказаться и торговать через нижний город', fx: { flags: ['black_market'] }, out: ['Без налогов гильдии доход выше. Но нижний город уже заметил новую лавку.'] },
    {
      text: 'Предложить Бэйлу долю вместо рецепта', check: { stat: 'links', diff: 7 },
      ok: { fx: { flags: ['guild_member', 'bale_partner'] }, text: ['Бэйл берёт десятую часть дохода и даёт лицензию без рецепта.'] },
      fail: { fx: { flags: ['bale_enemy'] }, text: ['— Я не делюсь с детьми.'] },
    },
  ],
  next: s => (s.newG === 'f' && (s.flags.guild_member)) ? 'T2.2t' : 'T2.3',
});

scene('T2.2t', {
  title: tAge('15 лет'), bg: 't_market',
  text: [s => `Лицензию на женщину не выдадут, значит, нужен мужчина. ${P(s)} предлагает Старого Тобиаса. Когда-то он держал лучшую лавку пряностей в городе, потом умерла жена, и он запил. Теперь сидит на ступенях у храма.`],
  choices: [
    { text: 'Платить ему кружкой в день', fx: { flags: ['tobias_puppet'] }, out: ['Дёшево. Тобиас подписывает бумаги, не читая.'] },
    { text: 'Платить честную долю и поселить над лавкой', fx: { flags: ['tobias_partner'] }, out: ['Через полгода Тобиас бросает пить. Он знает всех старых купцов города и помнит их грехи.'] },
    { text: 'Попросить Брюно из лазарета', hidden: s => !s.flags.bruno_friend, fx: { flags: ['bruno_front'] }, out: ['Брюно соглашается из благодарности. Надёжно, но он стар и болен.'] },
  ],
  next: 'T2.3',
});

scene('T2.3', {
  title: tAge('15 лет'), bg: 't_shop',
  route: s => s.flags.kaya_left ? 'T2.3x' : isMeira(s) ? 'T2.3m' : null,
  text: [
    'Однажды вечером в лавку заходят трое. Впереди худой человек с острым лицом и мелкими зубами. За глаза его зовут Щукой. Он держит половину нижнего города.',
    s => s.flags.black_market ? 'Твоя торговля в обход гильдии давно мозолит ему глаза.' : null,
    'Кая бледнеет. Ты впервые видишь, как она боится.',
    '— Кая, лапушка, — говорит Щука, — а я тебя искал. — Он поворачивается к тебе. — Торговать на моей улице стоит треть выручки. Ты не [н: знал | знала]? Ну так она тебе не сказала. Она многого не говорит.',
    '— Знаешь, кому она носила вести с рынка все эти годы? Белым плащам. Церкви. За медяки. Как ты думаешь, кто написал донос на твой дом перед Ночью синего огня?',
  ],
  choices: [
    { text: 'Посмотреть на Каю: «Это правда?»', next: s => s.flags.kaya_saw_invention ? 'T2.3k' : 'T2.3h' },
    { text: 'Заплатить Щуке треть', fx: { flags: ['pike_paid'] }, out: ['В нижнем городе становится спокойно. И бедно.'] },
    {
      text: 'Выставить людей Щуки', risk: 'orange', check: { stat: 'sword', diff: s => 7 - (s.flags.black_market ? 1 : 0) },
      ok: { fx: { flags: ['pike_enemy'], links: 1 }, text: ['Вы с Каей выкидываете людей Щуки из лавки. Он уходит, обещая вернуться.'] },
      fail: { fx: { flags: ['pike_enemy'], wound: 'light', fn: s => goldAdd(s, -30) }, text: ['Лавку громят.', { note: 'Золото −30' }] },
    },
    {
      text: 'Предложить сделку: продавать твой товар через его людей', check: { stat: 'links', diff: s => 7 - (s.flags.black_market ? 2 : 0) },
      ok: { fx: { flags: ['pike_partner'], fn: s => { if (hasInv(s, 'alcohol')) s.flags.pike_poison = true; } }, text: ['Щука становится твоим распространителем в нижнем городе.'] },
      fail: { fx: { flags: ['pike_enemy'] }, text: ['Щука смеётся тебе в лицо.'] },
    },
  ],
  next: toSeason('T2.4'),
});

scene('T2.3k', {
  title: tAge('15 лет'), bg: 't_shop',
  text: [
    s => s.flags.kaya_suspicious ? '— Я давно догадывал[н: ся | ась], — говоришь ты.' : null,
    'Кая молчит. Потом говорит:\n\n— Да. Мне было девять, и мне нечего было есть. Я не знала, что они придут жечь. Я думала, просто проверят. — Слёзы. — Я каждую ночь вижу этот синий огонь.',
  ],
  choices: [
    { text: 'Простить', fx: { rel: { kaya: 3 }, resp: 2, flags: ['kaya_forgiven'] } },
    { text: 'Прогнать', fx: { flags: ['kaya_left'] }, out: ['Кая уходит, не оглядываясь.'] },
    { text: 'Промолчать', fx: { rel: { kaya: -1 }, flags: ['kaya_unspoken'] } },
  ],
  next: 'T2.3p',
});
scene('T2.3h', {
  title: tAge('15 лет'), bg: 't_shop',
  fx: { rel: { kaya: 2 }, flags: ['kaya_honest'] },
  text: [s => s.flags.kaya_suspicious ? '— Я давно догадывал[н: ся | ась], — говоришь ты. Кая вскидывает голову.' : null, '— Я носила им слухи, да. Про тебя никогда. Никогда, слышишь?', 'И ты ей веришь.'],
  next: 'T2.3p',
});
scene('T2.3p', {
  title: tAge('15 лет'), bg: 't_shop',
  text: ['Щука ждёт ответа про треть выручки.'],
  choices: [
    { text: 'Заплатить', fx: { flags: ['pike_paid'] } },
    { text: 'Выставить его', risk: 'orange', check: { stat: 'sword', diff: s => 7 - (s.flags.black_market ? 1 : 0) }, ok: { fx: { flags: ['pike_enemy'], links: 1 }, text: ['Щука уходит, обещая вернуться.'] }, fail: { fx: { flags: ['pike_enemy'], wound: 'light', fn: s => goldAdd(s, -30) }, text: ['Лавку громят.', { note: 'Золото −30' }] } },
    { text: 'Предложить сделку', check: { stat: 'links', diff: s => 7 - (s.flags.black_market ? 2 : 0) }, ok: { fx: { flags: ['pike_partner'], fn: s => { if (hasInv(s, 'alcohol')) s.flags.pike_poison = true; } }, text: ['Щука становится твоим распространителем.'] }, fail: { fx: { flags: ['pike_enemy'] }, text: ['Щука смеётся.'] } },
  ],
  next: toSeason('T2.4'),
});
scene('T2.3m', {
  title: tAge('15 лет'), bg: 't_den',
  text: ['Однажды вечером Мейра не приходит в лавку. Ты находишь её у притона Щуки, худого человека с мелкими зубами, который держит половину нижнего города.', '— Её сын должен мне двести золотых, — говорит Щука. — Мальчик пока погостит у меня.'],
  choices: [
    { text: 'Заплатить и согласиться на треть выручки', fx: { flags: ['pike_paid'], fn: relP(2) }, out: ['Щука отпускает мальчишку. Мейра плачет впервые за всё время, что ты её знаешь.'] },
    { text: 'Вытащить парня силой', risk: 'orange', check: { stat: 'sword', diff: 7 }, ok: { fx: { flags: ['pike_enemy'], links: 1, fn: relP(3) }, text: ['Ты выводишь сына Мейры через задний двор.'] }, fail: { fx: { flags: ['pike_enemy'], wound: 'light', fn: s => goldAdd(s, -30) }, text: ['Парня ты вытаскиваешь, но лавку той же ночью громят.', { note: 'Золото −30' }] } },
    { text: 'Договориться: твой товар через его людей в счёт долга', check: { stat: 'links', diff: 7 }, ok: { fx: { flags: ['pike_partner'], fn: s => { relP(1)(s); if (hasInv(s, 'alcohol')) s.flags.pike_poison = true; } }, text: ['Щука отпускает мальчишку и становится твоим распространителем.'] }, fail: { fx: { flags: ['pike_enemy', 'pike_paid'] }, text: ['Щука смеётся и берёт и деньги, и треть.'] } },
  ],
  next: toSeason('T2.4'),
});
scene('T2.3x', { title: tAge('15 лет'), bg: 't_shop', fx: { flags: ['pike_paid'] }, text: ['Люди Щуки приходят за третью выручки. Ты [н: один | одна], и спорить некому.'], next: toSeason('T2.4') });

scene('T2.4', {
  title: tAge('16 лет'), bg: 't_rain',
  text: [
    'Деньги есть. Лавка работает. Ты лежишь ночью и перебираешь в голове всё, что [п: знал | знала] в прошлой жизни. Список длинный.',
    { flash: 'Мише четырнадцать. Он сидит над учебником истории и спрашивает: «А почему изобретателей не наказывают за то, что потом делают их изобретениями? Ну, например, за бомбу». Ты отвечаешь: «Потому что они не виноваты. Виноваты те, кто использует». Он подумал и сказал: «А мне кажется, они всё равно немножко виноваты».' },
  ],
  choices: invChoices().concat([{ text: 'Ничего нового. Хватит', fx: { susp: -1, resp: 1 } }]),
  next: 'T2.5',
});

scene('T2.5', {
  title: tAge('16 лет'), bg: 't_veldwin',
  text: [
    'На Королевской улице открывается торговый дом «Вельд и дочери». Вывеска из стекла, двери с бронзовыми ручками.',
    s => `В витрине стоит твой товар. Лучше упакованный и дешевле.${(s.vars.inv || []).length > 1 ? ' И второе изобретение тоже.' : ''}`,
    { bg: 't_salon' },
    'Тебя приглашают на чай. Мадам Вельд лет сорока пяти, в строгом тёмно-зелёном платье, с короткой стрижкой, какой в этом мире не носит никто. Она курит длинную тонкую трубку.',
    '— Relax, honey, — говорит она по-английски. Ты вздрагиваешь. Она смеётся и продолжает уже на местном. — Чикаго, тысяча девятьсот двадцать шестой. Я возила виски через озеро, пока меня не застрелили. Здесь я двадцать лет. А ты, судя по ассортименту, откуда-то лет на сто попозже.',
    '— Город маленький для двоих, кто знает будущее. Мы делим рынок: тебе нижний город, мне верхний. Или война. Я в войне хороша.',
    s => (isMeira(s) && partnerWith(s)) ? 'Мейра потом шепчет: «Не верь этой женщине. Она сожгла трёх конкурентов. Буквально».' : null,
  ],
  choices: [
    { text: 'Делить рынок', fx: { flags: ['veld_cartel'], susp: -1 } },
    { text: 'Война', fx: { flags: ['veld_war'] } },
    {
      text: 'Предложить союз', check: { stat: 'links', diff: 8 },
      ok: { fx: { flags: ['veld_ally'] }, text: ['— Ты мне нравишься. Ладно, партнёр. — Она выпускает дым. — Только запомни: это всё декорации, honey. Мы с тобой зрители, которых пустили на сцену.'] },
      fail: { fx: { flags: ['veld_war'] }, text: ['— Не люблю партнёров. Значит, война.'] },
    },
    { text: '«Нам нельзя так. Каждая вещь, которую мы приносим, кого-то убивает»', fx: { flags: ['veld_contempt'], resp: 1 }, out: ['Вельд смеётся до слёз.\n\n— О господи. Ты из этих.'] },
  ],
  next: toSeason('T2.6'),
});

scene('T2.6', {
  title: tAge('17 лет'), bg: 't_fire',
  fx: { fn: s => {
    const f = s.flags;
    s.vars.arson = f.in_debt ? 'Люди ростовщиков.' : f.veld_war ? 'Люди Вельд.' : f.pike_enemy ? 'Люди Щуки.' : f.bale_enemy ? 'Наёмники гильдии Бэйла.' : (hasInv(s, 'soap') && !f.bale_partner) ? 'Разорённые мыловары старой гильдии.' : hasInv(s, 'powder') ? 'Пороховой склад, случайная искра.' : 'Опрокинутая свеча.';
  } },
  text: [
    'Ночь. Тебя будит колокол: горит твой склад у реки. Склад, где ночуют двенадцать рабочих.',
    'Ты прибегаешь, когда крыша уже горит. Изнутри кричат.',
    { flash: 'Один звонок. Второй. Третий.' },
  ],
  choices: [
    {
      text: 'Броситься внутрь', risk: 'red', check: { stat: 'sword', diff: s => 9 - (partnerWith(s) ? 1 : 0) + (hasInv(s, 'powder') && !s.flags.powder_destroyed ? 2 : 0) },
      ok: { fx: { resp: 3, links: 2, exp: 3, wound: 'light' }, text: ['Ты выводишь всех двенадцать. [н: Обгоревший | Обгоревшая], кашляя кровью, но все живы. О тебе говорит весь город.'] },
      fail: { fx: { resp: 2, regret: 2, wound: 'heavy', fn: s => { if (hasInv(s, 'powder') && Math.random() < 0.5) { s.flags.burned_hands = true; s.stats.sword = Math.max(0, s.stats.sword - 1); } } }, text: ['Ты выводишь восьмерых. Четверо гибнут.', s => s.flags.burned_hands ? { note: 'Взрыв пороха. Увечье: обожжённые руки, Меч −1 навсегда' } : null] },
    },
    {
      text: 'Организовать людей с вёдрами и выломать заднюю стену', check: { stat: 'links', diff: 7 },
      ok: { fx: { resp: 2, links: 1, fn: s => goldAdd(s, -50) }, text: ['Все живы. Склад сгорел дотла.', { note: 'Золото −50' }] },
      fail: { fx: { regret: 2 }, text: ['Спасены семеро.'] },
    },
    { text: 'Спасать товар', fx: { resp: -5, regret: 3, links: -3 }, out: ['Товар цел. Из двенадцати рабочих выживают трое. В нижнем городе этого не забудут.'] },
  ],
  after: [
    s => `Кто поджёг? ${s.vars.arson}`,
    s => s.flags.veld_war ? 'Наутро Вельд присылает тебе букет белых лилий без записки.' : null,
    s => s.flags.pike_enemy ? 'Щука на рынке громко говорит: «Огонь — штука непредсказуемая».' : null,
  ],
  next: 'T2.7',
});

function kayaMood(s) {
  const r = pRel(s);
  if (s.flags.kaya_unspoken || r <= 0) return 'told';
  if (r >= 4 || s.flags.kaya_forgiven || s.flags.kaya_honest || (s.flags.told_kaya_dreams && r >= 3)) return 'loyal';
  return 'unsure';
}

scene('T2.7', {
  title: tAge('17 лет'), bg: 't_rain',
  route: s => s.flags.kaya_left ? 'T2.7x' : null,
  fx: { fn: s => { s.vars.kmood = kayaMood(s); if (s.vars.kmood === 'told') s.stats.susp += 3; } },
  text: [
    s => `${P(s)} не приходит в лавку три дня. На четвёртый она появляется ночью, мокрая от дождя, и садится на пол у очага.`,
    s => isKaya(s)
      ? '— Они пришли ко мне. Инквизитор Сорель. Сказали, что знают, кем я была раньше. Если я не буду рассказывать им всё о тебе, меня повесят за старые дела. — Она поднимает глаза. — У меня неделя.'
      : '— Ко мне приходил инквизитор Сорель. Предлагал денег за сведения о тебе. Ровно столько, сколько нужно, чтобы выкупить сына у ростовщиков.',
    s => ({ loyal: '— Я не буду. Пусть вешают. Помоги мне исчезнуть или придумай что-нибудь.', unsure: '— Я не знаю, что делать. Решай ты.', told: '— Я уже рассказала ему кое-что. Немного. Но достаточно. Прости.' })[s.vars.kmood],
    s => s.vars.kmood === 'told' ? { note: 'Подозрение +3' } : null,
  ],
  choices: [
    {
      text: s => `Кормить Сореля ложными сведениями через ${isKaya(s) ? 'Каю' : 'Мейру'}`, check: { stat: 'mind', diff: s => 8 - (s.vars._truthOffer ? 2 : 0) },
      ok: { fx: { flags: ['sorel_fooled'], susp: -2 }, text: [s => `Сорель получает полгода лжи и уходит по ложному следу${s.flags.veld_war ? ': Церковь начинает копать под Вельд' : ''}.`] },
      fail: { fx: { flags: ['kaya_arrested'] }, text: [s => `Сорель понимает, что его водят за нос. ${P(s)} арестована.`] },
    },
    { text: s => `Спрятать ${isKaya(s) ? 'Каю' : 'Мейру'}: отправить в другой город с караваном`, fx: { flags: ['kaya_hidden'] }, out: ['Она уезжает на рассвете. Без неё в лавке тихо и тяжело.'] },
    {
      text: 'Пойти к Сорелю и подкупить его (100 золотых)', if: s => (s.vars.gold || 0) >= 100, hint: 'Нужно 100 золотых', check: { stat: 'links', diff: 7 },
      ok: { fx: { flags: ['sorel_bribed'], fn: s => goldAdd(s, -100) }, text: ['Сорель берёт деньги и закрывает дело.'] },
      fail: { fx: { susp: 3, fn: s => goldAdd(s, -100) }, text: ['Сорель берёт деньги и всё равно доносит.'] },
    },
    { text: '«Расскажи им правду. Я не хочу, чтобы тебя повесили из-за меня»', next: s => pRel(s) >= 4 ? 'T2.7y' : 'T2.7n' },
  ],
  next: toSeason('T2.8'),
});
scene('T2.7y', {
  title: tAge('17 лет'), bg: 't_rain',
  fx: { resp: 2, set: { _truthOffer: 1 }, fn: relP(2) },
  text: [s => `${P(s)} смотрит на тебя долго.\n\n— [н: Дурак | Дура]. Не расскажу.`],
  choices: [{
    text: 'Тогда будем кормить Сореля ложью', check: { stat: 'mind', diff: 6 },
    ok: { fx: { flags: ['sorel_fooled'], susp: -2 }, text: [s => `Сорель уходит по ложному следу${s.flags.veld_war ? ': на Вельд' : ''}.`] },
    fail: { fx: { flags: ['kaya_arrested'] }, text: [s => `Сорель раскусывает обман. ${P(s)} арестована.`] },
  }],
  next: toSeason('T2.8'),
});
scene('T2.7n', {
  title: tAge('17 лет'), bg: 't_rain',
  fx: { susp: 5, flags: ['kaya_left'] },
  text: [s => `${P(s)} рассказывает. Потом уходит: ей стыдно смотреть тебе в глаза.`, { note: 'Подозрение +5' }],
  next: toSeason('T2.8'),
});
scene('T2.7x', { title: tAge('17 лет'), bg: 't_rain', fx: { susp: 1 }, text: ['Инквизитор Сорель заходит в лавку, покупает кусок мыла и долго разглядывает тебя. Ничего не говорит. Уходит.'], next: toSeason('T2.8') });

scene('T2.8', {
  title: tAge('18 лет'), bg: 't_office',
  route: s => (s.vars.gold || 0) >= 200 ? null : 'T2.8i',
  custom: 'textInput',
  fx: { flags: ['house_open'], fn: s => { Game.scenes['T2.8'].input.presets = [s.flags.kaya_left ? '«Вальмер»' : isKaya(s) ? '«Вальмер и Кая»' : '«Вальмер и Фальк»', '«Звёздная река»', '«Пропущенный вызов»']; } },
  text: ['Тебе восемнадцать. Три лавки, склад, мастерская и двадцать работников. Пора открывать торговый дом.'],
  input: { label: 'Название торгового дома', placeholder: 'Своё название', key: 'house', presets: ['«Звёздная река»', '«Пропущенный вызов»'], max: 28 },
  next: 'T2.8i',
});

scene('T2.8i', {
  title: tAge('18 лет'), bg: 't_office',
  fx: { fn: s => { if (!s.flags.house_open) s.vars.house = 'лавка на Мостовой'; } },
  text: [s => s.flags.house_open ? `Торговый дом ${s.vars.house} открыт. Что дальше?` : 'На торговый дом пока не хватает денег. Лавка остаётся лавкой. Что дальше?'],
  choices: invChoices().concat([
    { text: 'Школа для подмастерьев вместо изобретения', if: s => (s.vars.gold || 0) >= 50, hint: 'Нужно 50 золотых', fx: { resp: 3, links: 2, flags: ['school'], fn: s => goldAdd(s, -50) }, out: ['Ты учишь детей нижнего города читать, считать и работать руками.'] },
    { text: 'Ничего', fx: { resp: 1 } },
  ]),
  after: [
    s => (!['press', 'powder', 'loom'].some(k => hasInv(s, k)) && s.stats.resp >= 5) ? { flash: '«А мне кажется, они всё равно немножко виноваты».' } : null,
    'Приходит письмо из дома.',
    s => ({ protector: { epi: '«Я горжусь тобой. Я знаю, как тебя называют в коллегии: торгашом. Пусть называют. Ни один из них не построил ничего своими руками».' }, torn: { epi: s.flags.mother_dead ? '«Комната твоей матери стоит как была. Приезжай, если сможешь».' : '«Твоя мать спрашивает, когда ты приедешь».' }, cold: 'Письма нет. Вместо него приходит счёт за родовой герб, которым ты, по мнению отца, «торгуешь без права».' })[s.vars.father_stance],
  ],
  next: 'T_END2',
});

scene('T_END2', { title: 'Итоги юности', bg: 't_office', custom: 'tradeSummary', next: 'T3.1' });

Game.custom.tradeSummary = function (def) {
  const s = Game.s;
  const f = s.flags;
  $('tapHint').hidden = true;
  $('text').innerHTML = '';
  const pState = !partner(s) ? 'нет' : f.kaya_left ? `${P(s)} ушла` : f.kaya_arrested ? `${P(s)} арестована` : f.kaya_hidden ? `${P(s)} в отъезде` : `${P(s)}, рядом`;
  const rivals = [f.veld_war ? 'Вельд: война' : f.veld_ally ? 'Вельд: союз' : f.veld_cartel ? 'Вельд: картель' : f.veld_contempt ? 'Вельд: презирает' : null, f.pike_enemy ? 'Щука: враг' : f.pike_partner ? 'Щука: партнёр' : f.pike_paid ? 'Щука: дань' : null, f.bale_enemy ? 'Бэйл: враг' : null].filter(Boolean).join(', ') || 'нет';
  const sp = s.stats.susp >= 7 ? 'тебя обсуждают в обители' : s.stats.susp >= 4 ? 'о тебе спрашивают' : 'тихо';
  $('choices').innerHTML = `<div class="form">
    <p class="note" style="margin:0">${esc(s.hero)} Вальмер, 18 лет · ${esc(t(s.vars.house || ''))}</p>
    <div>
      <div class="statrow"><span>Торговый ранг</span><span>${trank(s)}</span></div>
      <div class="statrow"><span>Золото</span><span>${s.vars.gold || 0}</span></div>
      <div class="statrow"><span>Изобретения</span><span>${(s.vars.inv || []).map(k => INV[k].n).join(', ') || 'нет'}</span></div>
      <div class="statrow"><span>Последствия</span><span>неизвестны</span></div>
      <div class="statrow"><span>Партнёр</span><span>${pState}</span></div>
      <div class="statrow"><span>Соперники</span><span>${rivals}</span></div>
      <div class="statrow"><span>Церковь</span><span>${sp}</span></div>
    </div>
    <button class="primary" id="goOn">Акт 3. Зрелость</button>
  </div>`;
  $('goOn').onclick = ev => { ev.stopPropagation(); goto(def.next); };
};

/* =========================================================
   АКТ 3. ЗРЕЛОСТЬ
   ========================================================= */

scene('T3.1', {
  title: tAge('19 лет'), bg: 't_office',
  fx: { fn: s => {
    s.vars.act = 3;
    const q = [];
    if (hasInv(s, 'press')) q.push('T3.1p');
    if (hasInv(s, 'loom')) q.push('T3.1l');
    if (hasInv(s, 'alcohol') && s.flags.pike_poison) q.push('T3.1a');
    if (hasInv(s, 'glass')) q.push('T3.1g');
    if (hasInv(s, 'bills')) q.push('T3.1b');
    if (hasInv(s, 'soap')) q.push('T3.1s');
    s.vars.t31q = q;
  } },
  text: ['То, что ты [н: принёс | принесла] в этот мир, начинает жить своей жизнью.', s => hasInv(s, 'powder') ? 'В один день к тебе приходят двое. Королевский интендант: армии нужен порох для войны с горцами, цена тройная. И человек в сером плаще с сухим цветком в петлице.' : null],
  next: 'T3.1n',
});
scene('T3.1n', { title: tAge('19 лет'), bg: 't_office', route: s => s.vars.t31q.shift() || 'T3.2', next: 'T3.2' });

scene('T3.1p', {
  title: 'Листовки', bg: 't_leaflet',
  text: [
    'Кто-то печатает на твоих станках листки против Церкви: про костры, про подлог, про то, что Разлом сделали церковники. Нижний город поднимается. Толпа громит обитель.',
    'Церковь отвечает. Стражники стреляют в толпу на площади Трёх Колоколов. Сорок убитых.',
    'Ты стоишь над листовкой. Внизу знак {дом}.',
  ],
  choices: [
    { text: 'Остановить станки', fx: { susp: -2, links: -2, flags: ['presses_stopped'] }, out: ['Нижний город называет тебя [н: предателем | предательницей].'] },
    { text: 'Продолжать: правда должна быть напечатана', fx: { susp: 4, resp: 1, flags: ['presses_rebel'] } },
    { text: 'Печатать другое: документы и свидетельства для суда над Церковью', if: s => s.flags.school || s.stats.mind >= 7, hint: 'Нужна школа или Ум 7+', fx: { susp: 2, flags: ['presses_truth'] } },
  ],
  next: 'T3.1n',
});
scene('T3.1l', {
  title: 'Голод', bg: 't_shop',
  text: ['Пятьсот ткачей остались без работы: твой станок делает их дневную норму за час. Однажды утром у дверей {дом} стоит толпа.'],
  choices: [
    { text: 'Нанять ткачей, даже если невыгодно (100 золотых)', fx: { resp: 2, links: 3, fn: s => goldAdd(s, -100) } },
    { text: s => s.flags.school ? 'Расширить школу для их детей (50 золотых)' : 'Открыть школу для их детей (50 золотых)', fx: { resp: 2, flags: ['school'], fn: s => goldAdd(s, -50) } },
    { text: 'Вызвать стражу', fx: { resp: -3, links: -3, flags: ['weavers_crushed'] }, out: ['Толпу разгоняют. Двое погибают.'] },
  ],
  next: 'T3.1n',
});
scene('T3.1a', {
  title: 'Слепые', bg: 't_den',
  text: ['Щука разбавляет твой спирт древесным и продаёт в притонах. Сорок человек ослепли. На бочках твоё клеймо.'],
  choices: [
    { text: 'Разоблачить Щуку', check: { stat: 'links', diff: 7 }, ok: { fx: { flags: ['pike_dead'] }, text: ['Щуку казнят на площади.'] }, fail: { fx: { susp: 3 }, text: ['Щука перекладывает вину на тебя.'] } },
    { text: 'Убить Щуку', risk: 'red', check: { stat: 'sword', diff: 9 }, ok: { fx: { flags: ['pike_dead'], regret: 1 }, text: ['Притон затихает навсегда.'] }, fail: { fx: { wound: 'heavy' }, text: ['Люди Щуки выкидывают тебя на улицу полумёртвым.'] } },
    { text: 'Молчать', fx: { resp: -3 } },
  ],
  next: 'T3.1n',
});
scene('T3.1g', {
  title: 'Зеркальные кристаллы', bg: 't_shop',
  fx: { susp: 2 },
  text: ['Церковь заказывает у тебя тысячу зеркал. Через полгода ты узнаёшь зачем: зеркальные кристаллы видят обратную ману в отражении. Их вешают у городских ворот.', s => s.flags.school ? 'Один из учеников, мальчик с тёмным кристаллом, приходит к тебе в слезах: «Меня увидели в зеркале у ворот».' : null],
  choices: [
    { text: s => s.flags.school ? 'Спрятать мальчика' : 'Прятать тех, кого увидели зеркала', fx: { resp: 2, susp: 1 } },
    { text: 'Прекратить продажу зеркал Церкви (30 золотых)', fx: { susp: 1, fn: s => goldAdd(s, -30) }, out: ['Сорель интересуется почему.'] },
    { text: 'Ничего' },
  ],
  next: 'T3.1n',
});
scene('T3.1b', { title: 'Королевский долг', bg: 't_office', fx: { flags: ['king_debtor'] }, text: ['Король занимает у {дом} триста золотых. Потом ещё пятьсот.'], next: 'T3.1n' });
scene('T3.1s', { title: 'Чистые улицы', bg: 't_infirm', fx: { resp: 1 }, text: ['В нижнем городе этим летом не было лихорадки.', s => s.flags.bruno_friend ? '— Ты [н: спас | спасла] больше людей, чем все лекари города, — говорит Брюно.' : null], next: 'T3.1n' });

scene('T3.2', {
  title: tAge('19–20 лет'), bg: 't_office',
  fx: { unflag: ['kaya_hidden'] },
  text: [
    'Сайрен сидит в твоём кабинете и разглядывает счётные книги.',
    '— Хорошо считаешь, [н: земляк | землячка], — говорит он по-русски. — Я тоже считаю. Сто сорок наших сожгли за последний год. Это я считаю.',
    s => hasInv(s, 'powder') ? '— Мне нужен твой порох. Тонна. И деньги. Порох с правильными рунами даст Разлом без эликсира.' : '— Мне нужны деньги. Много. На оружие, на дома, где прятать наших, на взятки. Ты [н: богат | богата]. Ты [н: один | одна] из нас.',
    s => s.flags.veld_ally ? 'Мадам Вельд уже сидит в кресле у окна.\n\n— Я ему дала половину, honey. Он хорошо платит. Чем ты лучше?' : null,
  ],
  choices: [
    { text: 'Отказать во всём', fx: { flags: ['sairen_refused'] }, out: ['— Твои деньги пахнут нашим пеплом.'] },
    { text: 'Дать деньги на убежища, но не на оружие (150 золотых)', if: s => (s.vars.gold || 0) >= 150, hint: 'Нужно 150 золотых', fx: { resp: 2, flags: ['sairen_shelters'], fn: s => goldAdd(s, -150) }, out: ['Сайрен долго молчит.\n\n— Ладно. Хоть так.', 'Часть денег он всё равно потратит на Разлом. Но несколько десятков детей с тёмными кристаллами действительно уходят в горы.'] },
    { text: 'Продать порох армии', hidden: s => !hasInv(s, 'powder'), fx: { susp: -2, flags: ['powder_army'], add: { gold: 300 } }, out: ['Война с горцами идёт быстрее и кровавее.'] },
    { text: 'Продать порох Сайрену', hidden: s => !hasInv(s, 'powder'), fx: { flags: ['powder_sairen'], add: { gold: 200 } } },
    { text: 'Уничтожить весь порох и рецепт (100 золотых)', hidden: s => !hasInv(s, 'powder'), fx: { resp: 2, flags: ['powder_destroyed'], fn: s => goldAdd(s, -100) }, out: ['Сайрен смотрит на тебя с чем-то похожим на уважение.'] },
  ],
  next: s => (s.flags.sairen_refused && hasInv(s, 'powder') && !s.flags.powder_destroyed) ? 'T3.2t' : toSeason('T3.3')(s),
});
scene('T3.2t', {
  title: tAge('20 лет'), bg: 't_rain',
  text: ['Ты знаешь, что Сайрен попробует забрать порох сам.'],
  choices: [{ text: 'Нанять охрану заранее', check: { stat: 'links', diff: s => 8 - (s.flags.pike_partner ? 2 : 0) }, ok: { text: ['Ночью на склад лезут люди в серых плащах и уходят ни с чем.'] }, fail: { fx: { flags: ['powder_stolen'] }, text: ['Через месяц склад пуст.'] } }],
  next: toSeason('T3.3'),
});

/* ---------- Т3.3. Дело о ереси ---------- */

const trialOn = s => s.stats.susp >= 7 || s.flags.veld_war || s.flags.kaya_arrested || s.flags.presses_rebel;
const canSell = s => s.stats.resp >= 4 && !(hasInv(s, 'powder') && !s.flags.powder_destroyed);

scene('T3.3', {
  title: tAge('20 лет'), bg: 't_interr',
  route: s => trialOn(s) ? null : 'T3.3q',
  text: [
    'Инквизитор Сорель арестовывает {дом}. Обвинение: «распространение ереси и знаний чужедушцев через товары».',
    s => s.flags.veld_war ? 'Главный свидетель обвинения Мадам Вельд. Она под присягой рассказывает, что ты чужедушец.' : null,
    s => s.flags.kaya_arrested ? `${P(s)} сидит в подвале обители. Её обещают отпустить, если ты признаешься.` : null,
    'Сорель: узкое лицо, тонкие губы, вежливый голос. Перед ним лежат твои счётные книги.\n\n— Двойная бухгалтерия, — говорит он. — Порох. Печатный станок. Мыло, которое не воняет. [н: Восемнадцатилетний юноша | Восемнадцатилетняя девушка] [н: изобрёл | изобрела] всё это [н: сам | сама]? Объясните мне как.',
  ],
  choices: [
    {
      text: '«Я [н: читал | читала] книги в библиотеке отца. Он двадцать лет собирал всё о старом мире»', check: { stat: 'mind', diff: 9 },
      ok: { fx: { flags: ['trial_escaped'] }, text: ['Сорель не может доказать обратное.'] },
      fail: { fx: { susp: 3 }, text: ['Сорель отправляет людей в библиотеку Вальмеров.'] },
      next: s => s.vars._lastFail ? 'T3.3b' : 'T3.3e',
    },
    {
      text: 'Предъявить свидетелей', check: { stat: 'links', diff: s => 12 - 2 * ['school', 'tobias_partner', 'bruno_friend', 'presses_truth'].filter(k => s.flags[k]).length + (s.flags.tobias_puppet ? 2 : 0) },
      ok: { fx: { flags: ['trial_escaped'] }, text: [s => [s.flags.school ? 'Ученики школы рассказывают, как ты [н: учил | учила] их читать.' : null, s.flags.tobias_partner ? 'Тобиас тихо напоминает Сорелю о грехах его покровителей.' : null, s.flags.bruno_friend ? 'Старый Брюно говорит, и зал слушает.' : null, s.flags.presses_truth ? 'На стол ложатся напечатанные документы о подлогах Церкви.' : null].filter(Boolean).join(' ') || 'Свидетели говорят в твою пользу.', 'Сорель закрывает книгу.'] },
      fail: { text: [s => s.flags.tobias_puppet ? 'Тобиас за кружку даёт показания против тебя.' : 'Свидетелей не слушают.'] },
      next: s => s.vars._lastFail ? 'T3.3b' : 'T3.3e',
    },
    {
      text: 'Обменять Вельд на себя', hidden: s => !((s.flags.veld_war && s.flags.sorel_fooled) || s.stats.mind >= 8) || s.flags.veld_burned, check: { stat: 'mind', diff: 9 },
      ok: { fx: { flags: ['veld_burned', 'trial_escaped'], resp: -3, regret: 2 }, text: ['Ты рассказываешь Сорелю о Вельд: её стрижка, английские словечки, её виски. Сорель улыбается.\n\n— Двое за раз. Хороший день.', 'Арестовывают Вельд. Ты [н: свободен | свободна].'] },
      fail: { fx: { flags: ['veld_chained'] }, text: ['Сорель забирает обеих. То есть обоих. Неважно.'] },
      next: s => s.vars._lastFail ? 'T_E_PYRE' : 'T3.3e',
    },
    {
      text: 'Откупиться: половина всего, что есть у {дом}', hidden: s => (s.vars.gold || 0) < 150 || s.vars._trialBribe, check: { stat: 'links', diff: s => 9 - ((s.vars.gold || 0) >= 400 ? 2 : 0) - (s.flags.sorel_bribed ? 2 : 0) },
      ok: { fx: { flags: ['trial_escaped'], set: { _trialBribe: 1 }, fn: s => { s.vars.gold = Math.floor((s.vars.gold || 0) / 2); } }, text: ['Сорель долго считает. Потом закрывает книгу.\n\n— Улик недостаточно.'] },
      fail: { fx: { set: { _trialBribe: 1 }, susp: 2, fn: s => { s.vars.gold = Math.floor((s.vars.gold || 0) / 2); } }, text: ['Сорель берёт деньги и вносит их в протокол как улику.'] },
      next: s => s.vars._lastFail ? 'T3.3b' : 'T3.3e',
    },
    { text: s => `Признаться, чтобы отпустили ${isKaya(s) ? 'Каю' : 'Мейру'}`, hidden: s => !s.flags.kaya_arrested, next: 'T3.3c' },
  ],
});
scene('T3.3b', {
  title: tAge('20 лет'), bg: 't_interr',
  text: ['Сорель ждёт.'],
  choices: [
    { text: 'Обменять Вельд на себя', hidden: s => !((s.flags.veld_war && s.flags.sorel_fooled) || s.stats.mind >= 8) || s.flags.veld_burned, check: { stat: 'mind', diff: 9 }, ok: { fx: { flags: ['veld_burned', 'trial_escaped'], resp: -3, regret: 2 }, text: ['Арестовывают Вельд. Ты [н: свободен | свободна].'] }, fail: { fx: { flags: ['veld_chained'] }, text: ['Сорель забирает обоих.'] }, next: s => s.vars._lastFail ? 'T_E_PYRE' : 'T3.3e' },
    {
      text: 'Откупиться: половина всего, что есть у {дом}', hidden: s => (s.vars.gold || 0) < 150 || s.vars._trialBribe, check: { stat: 'links', diff: s => 9 - ((s.vars.gold || 0) >= 400 ? 2 : 0) - (s.flags.sorel_bribed ? 2 : 0) },
      ok: { fx: { flags: ['trial_escaped'], set: { _trialBribe: 1 }, fn: s => { s.vars.gold = Math.floor((s.vars.gold || 0) / 2); } }, text: ['Сорель долго считает. Потом закрывает книгу.\n\n— Улик недостаточно.'] },
      fail: { fx: { set: { _trialBribe: 1 }, susp: 2, fn: s => { s.vars.gold = Math.floor((s.vars.gold || 0) / 2); } }, text: ['Сорель берёт деньги и вносит их в протокол как улику.'] },
      next: s => s.vars._lastFail ? 'T3.3b' : 'T3.3e',
    },
    { text: s => `Признаться, чтобы отпустили ${isKaya(s) ? 'Каю' : 'Мейру'}`, hidden: s => !s.flags.kaya_arrested, next: 'T3.3c' },
    { text: 'Принять приговор', next: 'T_E_PYRE' },
  ],
});
scene('T3.3c', {
  title: tAge('20 лет'), bg: 't_interr',
  fx: { unflag: ['kaya_arrested'], resp: 3 },
  text: [s => `${P(s)} выходит из обители. Тебя везут на суд.`, s => s.flags.king_debtor ? 'Король, который должен {дом} восемьсот золотых, вмешивается. Суд откладывают на неопределённый срок.' : (s.flags.veld_ally || s.flags.veld_cartel) ? 'Вельд выкупает тебя. Она сентиментальнее, чем притворяется.' : null],
  next: s => (s.flags.king_debtor || s.flags.veld_ally || s.flags.veld_cartel) ? 'T3.3e' : 'T_E_PYRE',
});
scene('T3.3e', {
  title: tAge('20 лет'), bg: 't_office',
  text: ['Ты возвращаешься в {дом}. Всё на месте, кроме твоего спокойствия.'],
  choices: [
    { text: 'Продать всё и уехать', hidden: s => !canSell(s), next: 'T_E_QUIET' },
    { text: 'Остаться' },
  ],
  next: 'T3.4',
});
scene('T3.3q', {
  title: tAge('20 лет'), bg: 't_office',
  fx: { add: { gold: 100 } },
  text: ['Спокойный год. {дом} растёт.', s => partnerWith(s) ? `${P(s)} впервые за годы говорит: «Знаешь, а мне нравится эта жизнь».` : null],
  choices: [
    { text: 'Продать всё и уехать', hidden: s => !canSell(s), next: 'T_E_QUIET' },
    { text: 'Работать дальше' },
  ],
  next: 'T3.4',
});

/* ---------- Т3.4. Совет гильдий ---------- */

scene('T3.4', {
  title: tAge('21 год'), bg: 't_council',
  route: s => ((s.vars.gold || 0) >= 500 || s.flags.king_debtor) ? null : 'T3.4x',
  fx: { flags: ['council_seat'] },
  text: [
    'Тебя приглашают в Совет гильдий: двенадцать богатейших торговцев королевства. Они решают, какие налоги платить и сколько давать Церкви и короне.',
    'В этом году Церковь просит денег на «очищение»: зеркальные кристаллы у всех ворот, новых инквизиторов. Миллион золотых.',
    s => s.flags.king_debtor ? 'Король шлёт тебе личное письмо. Он должен {дом} восемьсот золотых и намекает, что проголосует так, как скажет его кредитор.' : null,
    s => s.newG === 'f' ? 'Старейшина Совета смотрит на тебя поверх очков.\n\n— Двести лет в этом зале не сидела женщина.\n\n— И зря, — отвечаешь ты.' : null,
  ],
  choices: [
    { text: 'Голосовать за деньги Церкви', fx: { susp: -4, resp: -3 }, out: ['Через год у всех ворот висят зеркала.'] },
    {
      text: 'Голосовать против', check: { stat: 'links', diff: s => 9 - (s.flags.king_debtor ? 2 : 0) - (s.flags.bale_partner ? 1 : 0) - (s.flags.presses_truth ? 2 : 0) + (s.flags.presses_rebel ? 1 : 0) },
      ok: { fx: { flags: ['council_defied'], susp: 2 }, text: ['Совет отказывает Церкви. Впервые за сто лет.'] },
      fail: { text: ['Деньги всё равно дают. Ты под подозрением у всего Совета.'] },
    },
    {
      text: 'Предложить закон: чужедушцев судит Совет и коллегия, не одна Церковь', hidden: s => !s.flags.king_debtor, check: { stat: 'links', diff: s => 11 - (s.flags.presses_truth ? 2 : 0) - (s.flags.bale_partner ? 1 : 0) },
      ok: { fx: { flags: ['merchant_law'], fn: s => goldAdd(s, -800) }, text: ['Король, которому ты прощаешь долг, подписывает закон. Это первое законное ограничение костров за двести лет.'] },
      fail: { text: ['Король отказывается. Долг остаётся, но доверия больше нет.'] },
    },
  ],
  next: 'T3.5',
});
scene('T3.4x', { title: tAge('21 год'), bg: 't_shop', text: ['Совет гильдий собирается без тебя. Ты узнаёшь о его решениях из чужих разговоров на рынке.'], next: 'T3.5' });

/* ---------- Т3.5. День Ясного Неба ---------- */

const riftPow = s => (s.flags.powder_sairen || s.flags.powder_stolen) ? 2 : s.flags.sairen_shelters ? 0 : -3;
const partnersOk = s => isKaya(s) && partnerWith(s) && pRel(s) >= 4 && s.flags.house_open && ['merchant_law', 'council_defied', 'sairen_shelters', 'school'].some(k => s.flags[k]);

scene('T3.5', {
  title: tAge('22 года'), bg: 'a_city',
  fx: { fn: s => { s.vars.final = true; } },
  text: [
    'Ты в Святом Граде по делам Совета. Над собором темнеет небо. На площади сотни тысяч людей.',
    s => riftPow(s) > 0 ? 'Небо над собором рвётся с грохотом: в ритуальном круге горит твой порох.' : riftPow(s) === 0 ? 'Над собором растёт тёмная воронка.' : 'Над собором растёт тёмная воронка, неровная, будто Сайрену не хватило сил.',
    s => s.flags.veld_ally ? 'Вельд стоит рядом с Сайреном. Это её деньги.' : null,
    s => s.flags.powder_army ? 'Ты думаешь о горных долинах, которые сгорели в этом году. Порох был твой. Сейчас горит Святой Град. Немножко виноваты, говорил Миша.' : null,
    { flash: 'Один звонок. Второй. Третий.' },
  ],
  choices: [
    {
      text: s => `Вывезти людей: все караваны и повозки ${s.vars.house} на площадь`, hidden: s => !s.flags.house_open, check: { stat: 'links', diff: s => 9 + riftPow(s) - ((trankN(s) >= 4 || (s.vars.gold || 0) >= 800) ? 2 : 0) - (s.flags.school ? 1 : 0) },
      ok: { text: [{ bg: 't_holycar' }, 'Караваны идут к площади со всех сторон. Десятки тысяч людей уезжают до того, как небо раскрывается.'] },
      fail: { text: ['Караваны успевают вывезти лишь малую часть.'] },
      next: s => s.vars._lastFail ? (s.vars.ashT = 'merchant', 'T_E_ASH') : partnersOk(s) ? 'T_E_PARTNERS' : (s.vars.merchV = 'ark', 'T_E_MERCHANT'),
    },
    {
      text: 'Остановить Сайрена клинком', risk: 'red', check: { stat: 'sword', diff: s => 13 + riftPow(s) },
      ok: { text: ['Твой клинок рассекает ритуальный круг.'] }, fail: { text: ['Ты не успеваешь даже добежать.'] },
      next: s => s.vars._lastFail ? (s.vars.ashT = 'dead', 'T_E_ASH') : partnersOk(s) ? 'T_E_PARTNERS' : (s.vars.riftT = 'blade', 'T_E_RIFT'),
    },
    {
      text: 'Подкупить людей Сайрена, чтобы сорвали ритуал изнутри', hidden: s => !s.flags.sairen_shelters, check: { stat: 'mind', diff: s => 10 + riftPow(s) - ((s.vars.gold || 0) >= 500 ? 2 : 0) },
      ok: { text: ['Трое из круга в последний момент выходят из ритуала. Разлом схлопывается слабой вспышкой.'] }, fail: { text: ['Твои люди не приходят.'] },
      next: s => s.vars._lastFail ? (s.vars.ashT = 'merchant', 'T_E_ASH') : partnersOk(s) ? 'T_E_PARTNERS' : (s.vars.riftT = 'bought', 'T_E_RIFT'),
    },
    { text: 'Уехать', next: s => (s.flags.powder_army || (s.flags.powder_sairen && s.stats.resp < 0)) ? 'T_E_REPEAT' : (s.vars.merchV = 'far', 'T_E_MERCHANT') },
  ],
});

/* =========================================================
   ФИНАЛЫ ПУТИ ТОРГОВЛИ
   ========================================================= */

const kayaFate = s => !partner(s) ? null : s.flags.kaya_left ? `${P(s)} давно ушла.` : s.flags.kaya_arrested ? `${P(s)} так и не вышла из обители.` : `${P(s)} осталась в столице.`;
const merchV = s => (s.vars.merchV === 'far' && (s.vars.gold || 0) >= 1000 && !partnerWith(s) && s.stats.resp < 3) ? 'lonely' : s.vars.merchV;

scene('T_E_MERCHANT', {
  title: 'Финал', bg: s => merchV(s) === 'ark' ? 't_holycar' : 't_office',
  ending: 'merchant', endVariant: s => ({ ark: 'Ковчег', far: 'Дальний берег', lonely: 'Одинокий магнат' })[merchV(s)],
  text: [
    s => ({
      ark: `Твоё имя знает каждый, кто выжил. Через год ${s.vars.house} самый богатый дом королевства, но ты тратишь всё на восстановление города.${partnerWith(s) ? ` ${P(s)} называет это «самой дурацкой сделкой в истории» и подписывает каждый чек.` : ''}`,
      far: `Ты [н: уехал | уехала] на юг, за море, с деньгами. У тебя дворец, слуги, всё. Близких нет. ${kayaFate(s) || ''}`,
      lonely: 'Ты богаче короля. Ты сидишь в пустом доме и пересчитываешь цифры.',
    })[merchV(s)],
    s => s.flags.powder_army ? 'В горных долинах, где шла война твоим порохом, до сих пор ничего не растёт.' : null,
    { bg: 'end_merchant' },
    s => ({ flash: `Ты стоишь в своём кабинете, на столе счётные книги. Ты вспоминаешь, как в прошлой жизни [п: сидел | сидела] над квартальным отчётом, а в кармане вибрировал телефон. Ты тогда [п: думал | думала]: «Перезвоню, когда закончу». ${merchV(s) === 'ark' ? 'Сегодня ты [н: закрыл | закрыла] книги на середине страницы и [н: пошёл | пошла] на площадь.' : 'Ты до сих пор не [н: закончил | закончила].'}` }),
  ],
});

scene('T_E_PARTNERS', {
  title: 'Финал', bg: 't_office',
  ending: 'partners',
  text: [
    s => `${s.vars.house} тратит половину дохода на то, чего не видно: убежища, выкуп детей с тёмными кристаллами, школы. Кая ведёт дела в нижнем городе. Ты в верхнем. Каждый вечер вы сидите на крыше старой часовни, как в детстве.`,
    s => s.flags.kaya_burned ? 'Шрамы от ожогов у Каи так и не сошли. Она говорит, что с ними торговаться легче.' : null,
    { bg: 'end_partners' },
    s => ({ flash: s.flags.told_kaya_dreams ? 'Кая спрашивает тебя на крыше: «Ты так и не [н: рассказал | рассказала] мне до конца про брата». И ты рассказываешь. Всё. Она слушает до рассвета, а потом говорит: «Он бы тобой гордился. Наверное. Немножко».' : 'Кая спрашивает тебя на крыше: «Ты когда-нибудь расскажешь мне, кто был тот брат из твоих снов?» И ты рассказываешь. Всё. Она слушает до рассвета, а потом говорит: «Он бы тобой гордился. Наверное. Немножко».' }),
  ],
});

scene('T_E_RIFT', {
  title: 'Финал', bg: 'a_city',
  ending: 'rift', endVariant: s => s.vars.riftT === 'bought' ? 'Купленная тишина' : 'Купец',
  text: [
    s => s.vars.riftT === 'bought' ? 'Ты [н: купил | купила] тишину над Святым Градом. Никто не знает, сколько она стоила.' : 'Ты, [н: торговец | торговка] мылом, [н: остановил | остановила] Разлом. Об этом знают немногие.',
    { bg: 'end_rift' },
    { flash: 'Площадь пустеет. Люди расходятся по домам и не знают, что было над ними. Ты сидишь на ступенях собора, и руки у тебя дрожат. Ты вспоминаешь, как однажды Миша позвонил тебе среди дня, просто так, рассказать, что видел радугу. Ты [п: был | была] на совещании и [п: сбросил | сбросила]. [п: Перезвонил | Перезвонила] вечером. Он уже не помнил про радугу. Сейчас над Святым Градом после грозы стоит радуга. Ты смотришь на неё, пока она не гаснет.' },
  ],
});

scene('T_E_ASH', {
  title: 'Финал', bg: 'a_rift',
  ending: s => (s.flags.powder_sairen && s.stats.resp < 0) ? 'repeat' : 'ash',
  endVariant: s => (s.flags.powder_sairen && s.stats.resp < 0) ? 'Торговля' : 'Купец',
  text: [
    s => s.vars.ashT === 'dead' ? 'Ты падаешь на площади, не добежав до круга.' : 'Ты стоишь на холме за городом среди тех, кого [н: успел | успела] вывезти.',
    s => (s.flags.powder_sairen || s.flags.powder_stolen) ? 'Небо над собором рвётся. В нём горит твой порох.' : 'Небо над собором раскрывается, словно рана.',
    { bg: 'end_ash' },
    'Церковь пала. Чужедушцев больше не жгут. На месте Святого Града стеклянная воронка.',
    { flash: 'Тебе десять, Мише четыре. Вы стоите на балконе, и где-то за домами горит склад: зарево на полнеба, сирены. Миша держит тебя за руку и спрашивает: «А там люди?» Ты говоришь: «Нет, там никого нет». Ты не знаешь, правда ли это. Сейчас над Святым Градом стоит зарево, и некому сказать, что там никого нет.' },
  ],
});

scene('T_E_REPEAT', {
  title: 'Финал', bg: 'a_rift',
  ending: 'repeat', endVariant: 'Торговля',
  text: [
    'Учебники этого мира напишут о тебе через сто лет. Не как о купце. Как о человеке, который принёс в этот мир порох.',
    'Горные долины, Святой Град, войны, которые начались после. Ты доживаешь до старости в богатстве и знаешь всё это.',
    { bg: 'end_repeat' },
    s => repeatFlash(s),
  ],
});

scene('T_E_PYRE', {
  title: 'Финал', bg: 'end_pyre',
  ending: 'pyre', endVariant: 'Торговля',
  text: [
    'Площадь Трёх Колоколов. Белые плащи, факел.',
    s => s.flags.veld_chained ? 'Вельд стоит рядом, в таких же цепях, и говорит по-английски: «Well, honey. At least the show was good».' : null,
    s => (partner(s) && !s.flags.kaya_arrested && !s.flags.kaya_left) ? `${P(s)} стоит в толпе.` : null,
    { flash: 'Огонь у ног. Странно, но страшно не так, как ты [н: думал | думала]. Ты вспоминаешь, как Миша в детстве боялся темноты и ты [п: оставлял | оставляла] ему свет в коридоре. Интересно, ему тогда, в ту ночь, было страшно? Он звонил, потому что было страшно? Ты так и не узнаешь. Но тебе кажется, что сейчас ты [п: понял | поняла] его лучше, чем за все пятнадцать лет после.' },
  ],
});

scene('T_E_QUIET', {
  title: 'Финал', bg: 't_fishing',
  ending: 'quiet', endVariant: 'Лавка у моря',
  text: [
    'Маленькая лавка мыла и стекла в рыбацком городке на юге.',
    s => partnerWith(s) ? (isKaya(s) ? 'Кая учит местных детей воровать яблоки. Ты делаешь вид, что не замечаешь.' : 'Мейра ведёт книги и ворчит на рыбаков, которые торгуются за каждый медяк.') : null,
    'Ты не узнаешь, что стало со Святым Градом, до самой осени.',
    { bg: 'end_quiet' },
    { flash: 'Вечер, тихо, где-то лает собака. Ты вспоминаешь самое обычное: Миша, лет тринадцати, сидит на кухне и ест хлопья прямо из коробки, а ты ругаешься. Ничего особенного. Никаких звонков, никаких похорон. Просто кухня. Ты вдруг понимаешь, что из всей прошлой жизни скучаешь именно по этому. По дням, когда ничего не происходило и вы оба были живы. Сейчас у тебя таких дней сколько угодно. Ты решаешь, что этого достаточно.' },
    s => s.vars.call_reaction === 'watched' ? { flash: 'Впервые за много лет ты засыпаешь, не думая о телефоне.' } : null,
  ],
});
