/* Финалы. Источник: Сводка_и_финалы.md, раздел 5 */

(function () {
  const list = [
    ['ash', 1, 'Пепел Святого Града', '134_end_ash_holy_city', 'Любой путь'],
    ['rift', 2, 'Тот, кто погасил Разлом', '135_end_rift_closed', 'Любой путь'],
    ['repeat', 3, 'Повторение', '136_end_repetition', 'Круг, Торговля, Дом'],
    ['captain', 4, 'Капитан Серого Шага', '137_end_captain', 'Академия'],
    ['valley', 5, 'Страж долины', '138_end_valley_guard', 'Академия'],
    ['wolf', 6, 'Горный волк', '139_end_mountain_wolf', 'Академия'],
    ['nameless', 7, 'Меч без имени', '140_end_nameless_sword', 'Авантюрист, Академия'],
    ['rank_s', 8, 'Ранг S', '141_end_rank_s', 'Авантюрист'],
    ['merchant', 9, 'Купец двух миров', '142_end_two_worlds', 'Торговля'],
    ['partners', 10, 'Партнёры', '143_end_partners', 'Торговля'],
    ['head', 11, 'Глава рода', '144_end_head_of_house', 'Дом'],
    ['given', 12, 'Выданный', '145_end_given_away', 'Дом'],
    ['quencher', 13, 'Гаситель', '146_end_quencher', 'Дом, Круг'],
    ['new_circle', 14, 'Новый Круг', '147_end_new_circle', 'Пепельный круг'],
    ['door', 15, 'Дверь, которая была открыта', '148_end_open_door', 'Пепельный круг'],
    ['quiet', 16, 'Тихий дом', '149_end_quiet_home', 'Авантюрист, Дом, Торговля'],
    ['pyre', 17, 'Костёр', '150_end_pyre', 'Любой путь'],
    ['runeblade', 18, 'Мечник-рунник', '151_end_runeblade', 'Секретный: Эликсир'],
    ['magister', 19, 'Магистр в шрамах', '152_end_scarred_magister', 'Секретный: Эликсир'],
    ['echo', 20, 'Цена Отзвука', '153_end_echo_price', 'Секретный: Эликсир'],
    ['twice', 21, 'Тот, кто прожил дважды', '154_end_lived_twice', 'Секретный: Эликсир'],
  ];
  const deaths = [
    ['d_grave', 'Безымянная могила', '155_death_nameless_grave', 'Опасные задания'],
    ['d_well', 'Тьма Колодца', '156_death_well_dark', 'Колодец'],
    ['d_rebound', 'Отскок', '157_death_rebound', 'Секретный: Эликсир'],
    ['d_knew', 'Тот, кто знал слишком много', '158_death_knew_too_much', 'Секретный: Эликсир'],
  ];
  for (const [id, n, name, img, hint] of list) {
    Game.endings[id] = { n, name, img, hint, kind: 'main', noDeathLine: id === 'echo' };
    Game.bgs['end_' + id] = { img, label: name, g: '#0e1016' };
  }
  for (const [id, name, img, hint] of deaths) {
    Game.endings[id] = { name, img, hint, kind: 'death' };
    Game.bgs['end_' + id] = { img, label: name, g: '#0e1016' };
  }
})();
