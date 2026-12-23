/* Карта мира. Открывается из меню и из сцен, где нужно выбрать, куда идти.
   base: место известно с детства (сцена 1.5m). Остальные появляются, когда герой там побывал
   или когда место названо в варианте ответа (choice.place). */

const MAP_PLACES = {
  home:  { x: 160, y: 236, lx: 0, ly: 20, a: 'middle', name: 'Столица', base: true, big: true,
    short: 'Главный город Арвеля. Здесь твой дом',
    text: 'Главный город королевства Арвель. На холме стоит поместье Вальмеров, под ним шумит нижний город с рынком. Здесь же коллегия магов и торговая гильдия.' },
  runes: { x: 184, y: 212, lx: 9, ly: 4, a: 'start', name: 'Академия рун', base: true,
    short: 'Школа магов в столице, на холме над рекой',
    text: 'Академия Звёздных Рун, школа магов на холме над рекой. Берут детей с двенадцати до пятнадцати лет, если у них есть дар.' },
  holy:  { x: 276, y: 256, lx: 0, ly: 21, a: 'middle', name: 'Святой Град', base: true, big: true,
    short: 'Город Церкви. Отсюда приходят белые плащи',
    text: 'Город Церкви, собор и сотни тысяч людей. Отсюда приходят инквизиторы в белых плащах, и сюда увозят тех, у кого потемнел кристалл.' },
  korr:  { x: 166, y: 330, lx: 11, ly: 4, a: 'start', name: 'Корр', base: true, big: true,
    short: 'Город гильдий, три дня пути на юг от столицы. Там не спрашивают, кто ты',
    text: 'Город гильдий в трёх днях пути на юг от столицы. Под ним лежат подземелья, туда спускаются авантюристы. В гильдию берут любого и не спрашивают, откуда ты.' },
  step:  { x: 160, y: 154, lx: 11, ly: 4, a: 'start', name: 'Серый Шаг', base: true,
    short: 'Крепость на севере, три недели пути. Там учат мечников',
    text: 'Академия мечников на скале над Северным трактом, в трёх неделях пути от столицы. Магия там не нужна, только меч.' },
  pass:  { x: 150, y: 92, lx: 0, ly: 18, a: 'middle', name: 'Северный перевал', base: true,
    short: 'Горы на самом севере. Там идёт война с горцами',
    text: 'Дорога через горы на самом севере королевства. За неё Арвель много лет воюет с горными кланами.' },
  crater:{ x: 52, y: 238, lx: 0, ly: 27, a: 'middle', name: 'Старая столица', base: true,
    short: 'Стеклянная воронка, три дня пути на запад. Церковь считает это место проклятым',
    text: s => 'Огромная стеклянная воронка в трёх днях пути на запад. Двести лет назад столицу сжёг первый Разлом. Церковь считает это место проклятым.' + (s.vars.path === 'circle' ? ' В Обители Пепла на её краю живёт Круг Сайрена.' : '') },
  ford:  { x: 236, y: 306, lx: 9, ly: 4, a: 'start', name: 'Ольховый Брод',
    was: s => s.flags.village_saved,
    short: s => s.flags.village_saved ? 'Деревня недалеко от Корра, где живёт Тим. Ты избавил[н: | а] их от твари в шахте' : 'Деревня недалеко от Корра',
    text: s => s.flags.village_saved ? 'Деревня недалеко от Корра. Мальчик Тим позвал вас на помощь, и вы избавили жителей от твари в старой шахте. Здесь тебя помнят и не выдадут.' : 'Деревня недалеко от Корра. Мальчик Тим просил вас убить тварь в старой шахте.' },
  tooth: { x: 236, y: 362, lx: 9, ly: 4, a: 'start', name: 'Кривой Зуб',
    was: s => s.flags.exam_d,
    short: 'Скалы, где гнездятся виверны', text: 'Скалы к югу от Корра. На них гнездятся виверны, и гильдия проводит здесь экзамен на ранг D.' },
  hollow:{ x: 84, y: 296, lx: 0, ly: 17, a: 'middle', name: 'Пепельная лощина',
    short: 'Туманная лощина по дороге из Корра', text: 'Туманное место в шести днях пути от Корра. Охотники за чужедушцами ставили здесь ловушку на новичков.' },
  valley:{ x: 246, y: 80, lx: 0, ly: 18, a: 'middle', name: 'Тихая Вода',
    was: s => s.flags.knows_valley,
    short: 'Горная долина, где прячутся перерожденцы', text: 'Горная долина с террасами ячменя и маленькой школой. Здесь живут горцы и беглые перерожденцы.' },
  throat:{ x: 66, y: 112, lx: 0, ly: 18, a: 'middle', name: 'Волчья глотка',
    short: 'Узкое ущелье в горах', text: 'Узкое ущелье в северных горах. Несколько десятков человек могут держать его против целой армии.' },
  keys:  { x: 236, y: 176, lx: 9, ly: 4, a: 'start', name: 'Белые Ключи',
    short: 'Городок с обителью инквизиции', text: 'Маленький городок с обителью инквизиции. Местный священник за десять лет написал доносы на семерых.' },
  log:   { x: 84, y: 186, lx: 0, ly: 17, a: 'middle', name: 'Сухой Лог',
    short: 'Деревня, откуда родом Нэлл', text: 'Бедная деревня. Здесь мать прятала в погребе девятилетнюю Нэлл.' },
};

/* Где герой: по фону сцены. Фоны, которые встречаются в разных местах, не указаны */
const MAP_BG = {};
Object.entries({
  home: 'birth nursery hall library yard market roof workshop fire dawn square forge window windows ancestors v_nursery d_tower d_study d_gate d_ball d_ancestors d_garden d_fbed d_guest d_fire d_court d_notes t_market t_shop t_office t_infirm t_den t_veldwin t_salon t_fire t_rain t_council t_soap t_leaflet t_blast',
  runes: 'u_lecture u_practice u_dorm u_dungeon u_wall',
  holy: 'a_city a_rift s_guard k_roof k_rune k_steps d_cathrune t_holycar',
  korr: 'a_guild a_yard a_sewers a_flooded a_depths a_crack a_mirror a_bowl a_shepherd a_elixir o_tavern o_square',
  step: 's_gate s_yard s_barracks s_armory s_well',
  pass: 's_blizzard s_tower s_tent s_shrine',
  crater: 'k_crater k_abbey k_lemm k_morning k_altar',
  ford: 'a_ford', tooth: 'a_cliffs', hollow: 'a_hollow', valley: 's_valley s_vfire', throat: 's_throat',
  keys: 'k_springs', log: 'k_hollow',
}).forEach(([k, list]) => list.split(' ').forEach(b => { MAP_BG[b] = k; }));

const mapVal = (v, s) => t(typeof v === 'function' ? v(s) : v);

Game.map = {
  /* Карта есть после сцены 1.5m; в старых сохранениях открыта всем, кто уже прошёл это место */
  known: s => !!s && !!s.hero && (s.flags.map_known || !/^(P|1\.[1-5](m|$))/.test(s.scene || 'P')),
  see(s, k) { (s.vars.seen = s.vars.seen || {})[k] = 1; },
  onBg(key) {
    const s = Game.s, k = MAP_BG[key];
    if (!s || !k) return;
    s.vars.loc = k;
    Game.map.see(s, k);
  },
  about(c, s) {
    if (c.place) { Game.map.see(s, c.place); return mapVal(MAP_PLACES[c.place].short, s); }
    return c.about ? mapVal(c.about, s) : null;
  },
};

function mapSvg(s, sel) {
  const seen = s.vars.seen || {};
  const peaks = [[28, 92], [52, 84], [96, 78], [118, 96], [182, 82], [206, 70], [214, 98], [276, 76], [300, 92], [316, 74]]
    .map(([x, y]) => `<path d="M${x - 11} ${y + 9}L${x} ${y - 9}L${x + 11} ${y + 9}M${x - 3} ${y - 4}L${x} ${y + 1}L${x + 4} ${y - 3}"/>`).join('');
  const waste = [[96, 350], [116, 366], [134, 354], [104, 380], [146, 378], [196, 384], [72, 362]]
    .map(([x, y]) => `<path d="M${x - 6} ${y}l4 -5l3 7l4 -6"/>`).join('');
  let pts = '';
  for (const [k, p] of Object.entries(MAP_PLACES)) {
    if (!p.base && !seen[k] && !(p.was && p.was(s))) continue;
    const here = s.vars.loc === k;
    const r = p.big ? 5.5 : 4;
    pts += `<g class="mp${here ? ' here' : ''}${sel === k ? ' sel' : ''}" data-k="${k}">
      <circle class="hit" cx="${p.x}" cy="${p.y}" r="19"/>
      ${here ? `<circle class="ring" cx="${p.x}" cy="${p.y}" r="${r + 5}"/>` : ''}
      ${k === 'crater' ? `<ellipse class="pit" cx="${p.x}" cy="${p.y}" rx="15" ry="9"/>` : ''}
      <circle class="dot" cx="${p.x}" cy="${p.y}" r="${r}"/>
      <text x="${p.x + p.lx}" y="${p.y + p.ly}" text-anchor="${p.a}">${p.name}</text></g>`;
  }
  return `<svg class="map" viewBox="0 0 340 424" role="img" aria-label="Карта королевства Арвель">
    <rect x="1" y="1" width="338" height="422" rx="12" class="land"/>
    <path class="sea" d="M1 13Q1 1 13 1H327Q339 1 339 13V38Q300 52 262 40T178 46T92 38T1 48Z"/>
    <path class="sea" d="M1 408Q60 392 118 402T226 398T339 406V411Q339 423 327 423H13Q1 423 1 411Z"/>
    <path class="river" d="M206 104Q196 150 210 184T176 248T206 300T200 398"/>
    <g class="peaks">${peaks}</g><g class="waste">${waste}</g>
    <path class="roads" d="M160 236L160 154L150 92M160 236L166 330M160 236L52 238M160 236L276 256"/>
    <text class="area" x="170" y="25" text-anchor="middle">Северное море</text>
    <text class="area" x="170" y="416" text-anchor="middle">Южное море</text>
    <text class="area" x="92" y="338" text-anchor="middle">Разломные пустоши</text>
    ${pts}</svg>`;
}

function openMap(back) {
  const s = Game.s;
  const o = $('overlay');
  const show = sel => {
    const p = MAP_PLACES[sel];
    o.innerHTML = `<h2>Карта</h2>${mapSvg(s, sel)}
      <div class="mapinfo"><b>${p.name}</b>${s.vars.loc === sel ? '<small>ты здесь</small>' : ''}<p>${esc(mapVal(p.text, s))}</p></div>
      <p class="maptip">Нажми на место, чтобы узнать о нём. Новые места появятся, когда ты там побываешь.</p>
      <div class="menu-actions" style="margin-top:12px"><button class="primary" id="mapBack">Назад</button></div>`;
    o.querySelectorAll('.mp').forEach(g => { g.onclick = () => show(g.dataset.k); });
    $('mapBack').onclick = ev => { ev.stopPropagation(); if (back) back(); else o.hidden = true; };
  };
  o.hidden = false;
  o.scrollTop = 0;
  show(MAP_PLACES[s.vars.loc] ? s.vars.loc : 'home');
}
