// flows.js — сценарии бота: какие вопросы задаём по каждому калькулятору.
// Считает не бот, а формулы сайта (calcs.js); здесь только «что спросить» и «куда подставить».
// Остальные поля берут значения по умолчанию, как на сайте; тонкая настройка — по ссылке на страницу.
//
// Шаг: { id, q, kind: 'choice' | 'num', choices?: [[подпись, значение]], presets?: [...], min, max,
//        when?: (a) => bool }. Ответы лежат в a[id]; куда они идут, решает build().

const NET_OKON = [['Нет', '0'], ['1', '1'], ['2', '2'], ['3', '3']];

const n = (x) => String(x).replace('.', ',');

// Ходовые размеры, см — сверено с каталогами магазинов 13.11.2026. Первый — как по умолчанию на сайте.
// [длина, ширина]; у плитки длина — бо́льшая сторона.
const KVARCVINIL = [['122', '18.3'], ['120', '18'], ['152', '18'], ['152', '23'], ['61', '30.5'], ['60', '30'], ['91.4', '45.7']];
const LAMINAT = [['138', '19.3'], ['128.5', '19.2'], ['129.2', '19.3'], ['138', '15.6'], ['129.2', '24.6'], ['205', '24']];
const PLITKA = [['20', '20'], ['30', '30'], ['33', '33'], ['40', '40'], ['45', '45'], ['60', '30'], ['60', '60'], ['60', '20'], ['120', '20'], ['120', '60']];

export const FLOWS = {
  beton: {
    title: 'Бетон', key: 'concrete', page: 'kalkulyator-betona',
    steps: [
      { id: 'mode', kind: 'choice', q: 'Что заливаем?', choices: [['Плита или площадка', 'slab'], ['Ленточный фундамент', 'strip'], ['Столбы', 'columns']] },
      { id: 'len', kind: 'num', q: 'Длина плиты, м?', presets: ['3', '4', '6', '8'], min: 0.1, max: 200, when: (a) => a.mode === 'slab' },
      { id: 'wid', kind: 'num', q: 'Ширина плиты, м?', presets: ['3', '4', '6', '8'], min: 0.1, max: 200, when: (a) => a.mode === 'slab' },
      { id: 'thick', kind: 'num', q: 'Толщина плиты, см?', presets: ['10', '15', '20', '25'], min: 3, max: 200, when: (a) => a.mode === 'slab' },
      { id: 'hLen', kind: 'num', q: 'Длина дома по наружным стенам, м?', presets: ['6', '8', '10', '12'], min: 1, max: 200, when: (a) => a.mode === 'strip' },
      { id: 'hWid', kind: 'num', q: 'Ширина дома по наружным стенам, м?', presets: ['6', '8', '10', '12'], min: 1, max: 200, when: (a) => a.mode === 'strip' },
      { id: 'sWid', kind: 'num', q: 'Ширина ленты, см?', presets: ['30', '40', '50'], min: 10, max: 200, when: (a) => a.mode === 'strip' },
      { id: 'sDepth', kind: 'num', q: 'Глубина ленты в земле, см?', presets: ['50', '70', '100', '150'], min: 10, max: 400, when: (a) => a.mode === 'strip' },
      { id: 'sAbove', kind: 'num', q: 'Высота над землёй (цоколь), см?', presets: ['0', '20', '30', '50'], min: 0, max: 200, when: (a) => a.mode === 'strip' },
      { id: 'cSide', kind: 'num', q: 'Сечение столба — сторона квадрата, см?', presets: ['20', '30', '40'], min: 5, max: 200, when: (a) => a.mode === 'columns' },
      { id: 'cHei', kind: 'num', q: 'Высота столба, м?', presets: ['1', '1.5', '2', '3'], min: 0.1, max: 30, when: (a) => a.mode === 'columns' },
      { id: 'cCount', kind: 'num', q: 'Сколько столбов?', presets: ['4', '6', '9', '12'], min: 1, max: 500, int: true, when: (a) => a.mode === 'columns' },
      { id: 'source', kind: 'choice', q: 'Бетон мешаете сами или заказываете миксер?', choices: [['Мешаю сам', 'mix'], ['Готовый с завода', 'ready']] },
    ],
    build(a) {
      const fields = { slab: ['len', 'wid', 'thick'], strip: ['hLen', 'hWid', 'sWid', 'sDepth', 'sAbove'], columns: ['cSide', 'cHei', 'cCount'] }[a.mode];
      return { mode: a.mode, v: pick(a, fields), s: { source: a.source } };
    },
    opis(a) {
      if (a.mode === 'slab') return `Плита ${n(a.len)} × ${n(a.wid)} м, толщина ${n(a.thick)} см`;
      if (a.mode === 'strip') return `Лента под дом ${n(a.hLen)} × ${n(a.hWid)} м, ширина ${n(a.sWid)} см, глубина ${n(a.sDepth)} см`;
      return `${n(a.cCount)} шт. столбов ${n(a.cSide)} × ${n(a.cSide)} см, высота ${n(a.cHei)} м`;
    },
  },

  plitka: {
    title: 'Плитка', key: 'floor', page: 'kalkulyator-plitki',
    steps: [
      { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.3, max: 100 },
      { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['1.5', '2', '3', '4'], min: 0.3, max: 100 },
      ...razmerShagi('tile', 'Размер плитки, см?', PLITKA, 'плитки', [['20', '30', '60', '120'], ['20', '30', '60']]),
    ],
    build(a) {
      const [L, W] = razmer(a, 'tile');
      return { mode: 'rect', v: { len: a.len, wid: a.wid, tileL: L, tileW: W }, s: { material: 'tile' } };
    },
    opis: (a) => `Пол ${n(a.len)} × ${n(a.wid)} м, плитка ${razmer(a, 'tile').map(n).join(' × ')} см`,
  },

  kvarcvinil: {
    title: 'Кварцвинил', key: 'lvt', page: 'kalkulyator-kvarcvinila',
    steps: [
      { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['3', '4', '5', '6'], min: 0.3, max: 100 },
      { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.3, max: 100 },
      // Замковый тоже клеят (так надёжнее на тёплом полу и в больших комнатах) — тогда считаем клей и грунт, как у клеевого
      { id: 'type', kind: 'choice', q: 'Какой кварцвинил и как кладёте?', choices: [['Замковый, без клея', 'click'], ['Замковый, но на клей', 'clickglue'], ['Клеевой', 'glue']] },
      ...razmerShagi('plank', 'Размер планки или плитки, см?', KVARCVINIL, 'планки', [['60', '91', '122', '152'], ['18', '23', '30.5', '45.7']]),
      { id: 'perPack', kind: 'num', q: 'Сколько штук в упаковке? Написано на коробке.', presets: ['8', '10', '12', '16'], min: 1, max: 100, int: true, when: (a) => a.plank !== KVARCVINIL[0].join('x') },
    ],
    build: (a) => ({ mode: 'rect', v: { len: a.len, wid: a.wid, ...planka(a, KVARCVINIL) }, s: { type: a.type === 'click' ? 'click' : 'glue' } }),
    opis: (a) => `Пол ${n(a.len)} × ${n(a.wid)} м, кварцвинил ${{ click: 'замковый', clickglue: 'замковый на клей', glue: 'клеевой' }[a.type]}, ${razmerOpis(a, KVARCVINIL)}`,
  },

  laminat: {
    title: 'Ламинат', key: 'laminate', page: 'kalkulyator-laminata',
    steps: [
      { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['3', '4', '5', '6'], min: 0.3, max: 100 },
      { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.3, max: 100 },
      ...razmerShagi('plank', 'Размер доски, см?', LAMINAT, 'доски', [['121.8', '128.5', '138', '205'], ['15.6', '19.3', '24.4']]),
      { id: 'perPack', kind: 'num', q: 'Сколько досок в упаковке? Написано на коробке.', presets: ['6', '7', '8', '9'], min: 1, max: 100, int: true, when: (a) => a.plank !== LAMINAT[0].join('x') },
    ],
    build: (a) => ({ mode: 'rect', v: { len: a.len, wid: a.wid, ...planka(a, LAMINAT) }, s: {} }),
    opis: (a) => `Пол ${n(a.len)} × ${n(a.wid)} м, ламинат, ${razmerOpis(a, LAMINAT)}`,
  },

  oboi: {
    title: 'Обои', key: 'room', page: 'kalkulyator-oboev', finish: 'paper',
    steps: [
      { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['3', '4', '5', '6'], min: 0.5, max: 50 },
      { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.5, max: 50 },
      { id: 'hei', kind: 'num', q: 'Высота потолка, м?', presets: ['2.5', '2.7', '3'], min: 1.5, max: 6 },
      { id: 'okna', kind: 'choice', q: 'Сколько окон в комнате?', choices: NET_OKON },
      { id: 'dveri', kind: 'choice', q: 'Сколько дверей?', choices: NET_OKON.slice(0, 3) },
      { id: 'roll', kind: 'choice', q: 'Какой рулон? Ширина и длина — на этикетке.', choices: [['Метровый 1,06 × 10,05 м', '1.06x10.05'], ['Полуметровый 0,53 × 10,05 м', '0.53x10.05'],
        ['Метровый 1,06 × 25 м (под покраску)', '1.06x25'], ['Метровый 1,06 × 15 м', '1.06x15'], ['Другой', 'svoj']] },
      { id: 'rollW', kind: 'num', q: 'Ширина рулона, м?', presets: ['0.53', '0.7', '1.06'], min: 0.3, max: 3, when: (a) => a.roll === 'svoj' },
      { id: 'rollL', kind: 'num', q: 'Длина рулона, м?', presets: ['10.05', '15', '25'], min: 1, max: 100, when: (a) => a.roll === 'svoj' },
    ],
    build: (a) => ({ mode: 'room', v: { len: a.len, wid: a.wid, hei: a.hei, ...rulon(a) }, s: {}, room: komnata(a, 'paper') }),
    opis: (a) => `Комната ${n(a.len)} × ${n(a.wid)} м, потолок ${n(a.hei)} м, ${okna(a)}, рулон ${Object.values(rulon(a)).map(n).join(' × ')} м`,
  },

  kraska: {
    title: 'Краска', key: 'room', page: 'kalkulyator-kraski', finish: 'paint',
    steps: [
      { id: 'chto', kind: 'choice', q: 'Что красим?', choices: [['Стены комнаты', 'room'], ['Потолок', 'ceiling']] },
      { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['3', '4', '5', '6'], min: 0.5, max: 50 },
      { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.5, max: 50 },
      { id: 'hei', kind: 'num', q: 'Высота потолка, м?', presets: ['2.5', '2.7', '3'], min: 1.5, max: 6, when: (a) => a.chto === 'room' },
      { id: 'okna', kind: 'choice', q: 'Сколько окон в комнате?', choices: NET_OKON, when: (a) => a.chto === 'room' },
      { id: 'dveri', kind: 'choice', q: 'Сколько дверей?', choices: NET_OKON.slice(0, 3), when: (a) => a.chto === 'room' },
      { id: 'coats', kind: 'choice', q: 'Сколько слоёв?', choices: [['Один', '1'], ['Два', '2'], ['Три', '3']] },
      { id: 'can', kind: 'num', q: 'Объём банки, л?', presets: ['0.9', '2.7', '4.5', '9', '10'], min: 0.1, max: 30 },
    ],
    build(a) {
      if (a.chto === 'ceiling') return { mode: 'ceiling', v: { len: a.len, wid: a.wid, coats: a.coats, can: a.can }, s: {} };
      return { mode: 'room', v: { len: a.len, wid: a.wid, hei: a.hei, coats: a.coats, can: a.can }, s: {}, room: komnata(a, 'paint') };
    },
    opis: (a) => a.chto === 'ceiling'
      ? `Потолок ${n(a.len)} × ${n(a.wid)} м, ${n(a.coats)} ${sloj(a.coats)}`
      : `Стены комнаты ${n(a.len)} × ${n(a.wid)} м, потолок ${n(a.hei)} м, ${okna(a)}, ${n(a.coats)} ${sloj(a.coats)}`,
  },

  styazhka: {
    title: 'Стяжка', key: 'screed', page: 'kalkulyator-styazhki',
    steps: [
      { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['3', '4', '5', '6'], min: 0.3, max: 100 },
      { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.3, max: 100 },
      { id: 'mix', kind: 'choice', q: 'Из чего делаете?', choices: [['Пескобетон (готовая смесь)', 'ready'], ['Цемент и песок', 'cps'], ['Наливной пол', 'self']] },
      { id: 'thick', kind: 'num', q: 'Толщина слоя, мм?', presets: ['30', '50', '70', '80'], min: 2, max: 300, when: (a) => a.mix !== 'self' },
      { id: 'thick', kind: 'num', q: 'Толщина слоя, мм?', presets: ['5', '10', '20', '30'], min: 2, max: 300, when: (a) => a.mix === 'self' },
      { id: 'bag', kind: 'num', q: 'Мешок пескобетона, кг?', presets: ['25', '40', '50'], min: 1, max: 100, when: (a) => a.mix === 'ready' },
      { id: 'bag', kind: 'num', q: 'Мешок цемента, кг?', presets: ['25', '40', '50'], min: 1, max: 100, when: (a) => a.mix === 'cps' },
      { id: 'bag', kind: 'num', q: 'Мешок наливного пола, кг?', presets: ['20', '25'], min: 1, max: 100, when: (a) => a.mix === 'self' },
    ],
    build: (a) => ({ mode: 'rect', v: { len: a.len, wid: a.wid, thick: a.thick, [{ ready: 'readyBag', cps: 'cemBag', self: 'selfBag' }[a.mix]]: a.bag }, s: { mix: a.mix } }),
    opis: (a) => `Пол ${n(a.len)} × ${n(a.wid)} м, слой ${n(a.thick)} мм, ${{ ready: 'пескобетон', cps: 'цемент и песок', self: 'наливной пол' }[a.mix]}`,
  },

  akvarium: {
    title: 'Аквариум', key: 'aquarium', page: 'kalkulyator-akvariuma',
    steps: [
      { id: 'forma', kind: 'choice', q: 'Какой формы аквариум?', choices: [['Прямоугольный', 'rect'], ['Восьмигранный', 'oct'], ['Шестигранный', 'hex'],
        ['Угловой на 5 граней', 'corner5'], ['Угловой треугольный', 'corner3'], ['Круглый (цилиндр)', 'cyl'], ['Шар', 'ball']] },
      { id: 'len', kind: 'num', q: 'Длина аквариума, см?', presets: ['40', '50', '60', '80'], min: 5, max: 500, when: (a) => a.forma === 'rect' },
      { id: 'wid', kind: 'num', q: 'Ширина — от переднего стекла до заднего, см?', presets: ['25', '30', '35', '40'], min: 5, max: 500, when: (a) => a.forma === 'rect' },
      { id: 'face', kind: 'num', q: 'Ширина одного стекла (грани) снаружи, см?', presets: ['10', '12', '15', '20'], min: 2, max: 300, when: (a) => a.forma === 'oct' || a.forma === 'hex' },
      { id: 'backL', kind: 'num', q: 'Задняя стенка слева (вдоль стены), см?', presets: ['40', '50', '60', '70'], min: 5, max: 500, when: (a) => a.forma === 'corner5' || a.forma === 'corner3' },
      { id: 'backR', kind: 'num', q: 'Задняя стенка справа (вдоль стены), см?', presets: ['40', '50', '60', '70'], min: 5, max: 500, when: (a) => a.forma === 'corner5' || a.forma === 'corner3' },
      { id: 'sideL', kind: 'num', q: 'Короткое боковое стекло слева, см?', presets: ['15', '20', '25', '30'], min: 1, max: 500, when: (a) => a.forma === 'corner5' },
      { id: 'sideR', kind: 'num', q: 'Короткое боковое стекло справа, см?', presets: ['15', '20', '25', '30'], min: 1, max: 500, when: (a) => a.forma === 'corner5' },
      { id: 'diam', kind: 'num', q: 'Диаметр в самом широком месте, см?', presets: ['30', '40', '50', '60'], min: 5, max: 500, when: (a) => a.forma === 'cyl' },
      { id: 'diam', kind: 'num', q: 'Диаметр шара в самом широком месте, см?', presets: ['20', '25', '30', '40'], min: 5, max: 300, when: (a) => a.forma === 'ball' },
      { id: 'hei', kind: 'num', q: 'Высота аквариума, см?', presets: ['30', '35', '40', '45', '50'], min: 5, max: 300, when: (a) => a.forma !== 'ball' },
      { id: 'soil', kind: 'choice', q: 'Грунт на дне (слой 5 см)?', choices: [['Гравий', 'gravel'], ['Песок', 'sand'], ['Питательный', 'nutri'], ['Без грунта', 'none']] },
      { id: 'fish', kind: 'choice', q: 'Какие рыбки?', choices: [['Тропические (гуппи, неоны, петушки)', 'trop'], ['Золотые и вуалехвосты', 'cold']] },
    ],
    build(a) {
      const s = { soil: a.soil, fish: a.fish };
      if (a.forma === 'oct' || a.forma === 'hex') return { mode: 'regular', v: { sides: a.forma === 'oct' ? '8' : '6', face: a.face, hei: a.hei }, s };
      const fields = { rect: ['len', 'wid', 'hei'], corner5: ['backL', 'backR', 'sideL', 'sideR', 'hei'], corner3: ['backL', 'backR', 'hei'], cyl: ['diam', 'hei'], ball: ['diam'] }[a.forma];
      return { mode: a.forma, v: pick(a, fields), s };
    },
    opis(a) {
      const h = `высота ${n(a.hei)} см`;
      return {
        rect: `прямоугольный ${n(a.len)} × ${n(a.wid)} см, ${h}`,
        oct: `восьмигранный, грань ${n(a.face)} см, ${h}`,
        hex: `шестигранный, грань ${n(a.face)} см, ${h}`,
        corner5: `угловой на 5 граней: задние ${n(a.backL)} и ${n(a.backR)} см, боковые ${n(a.sideL)} и ${n(a.sideR)} см, ${h}`,
        corner3: `угловой треугольный: задние ${n(a.backL)} и ${n(a.backR)} см, ${h}`,
        cyl: `круглый, диаметр ${n(a.diam)} см, ${h}`,
        ball: `шар диаметром ${n(a.diam)} см`,
      }[a.forma];
    },
  },
};

// --- Калькуляторы этапов 17–24. Вопросов — минимум: остальное берёт значения по умолчанию,
// как на сайте; тонкая настройка — по ссылке в ответе. ---

FLOWS.zatirka = {
  title: 'Затирка', key: 'grout', page: 'kalkulyator-zatirki',
  steps: [
    { id: 'area', kind: 'num', q: 'Площадь облицовки, м²? Пол и стены — вместе.', presets: ['3', '5', '8', '12'], min: 0.1, max: 1000 },
    ...razmerShagi('tile', 'Размер плитки, см?', PLITKA, 'плитки', [['20', '30', '60', '120'], ['20', '30', '60']]),
    { id: 'joint', kind: 'num', q: 'Ширина шва, мм?', presets: ['1.5', '2', '3'], min: 1.5, max: 10 },
    { id: 'mix', kind: 'choice', q: 'Какая затирка?', choices: [['Цементная', 'cement'], ['Эпоксидная', 'epoxy']] },
  ],
  build(a) { const [L, W] = razmer(a, 'tile'); return { mode: 'area', v: { area: a.area, tileL: L, tileW: W, joint: a.joint }, s: { mix: a.mix } }; },
  opis: (a) => `Облицовка ${n(a.area)} м², плитка ${razmer(a, 'tile').map(n).join(' × ')} см, шов ${n(a.joint)} мм, ${{ cement: 'цементная', epoxy: 'эпоксидная' }[a.mix]}`,
};

FLOWS.kabel = {
  title: 'Сечение кабеля', key: 'cable', page: 'kalkulyator-kabelya',
  steps: [
    { id: 'power', kind: 'num', q: 'Мощность нагрузки, кВт?', presets: ['1', '2.2', '3.5', '7'], min: 0.1, max: 20 },
    { id: 'lineLen', kind: 'num', q: 'Длина линии от щита, м?', presets: ['5', '10', '25', '50'], min: 1, max: 300 },
    { id: 'net', kind: 'choice', q: 'Какая сеть?', choices: [['220 В', 'u220'], ['380 В, три фазы', 'u380']] },
    { id: 'core', kind: 'choice', q: 'Жила?', choices: [['Медь', 'cu'], ['Алюминий', 'al']] },
    { id: 'lay', kind: 'choice', q: 'Как проложен кабель?', choices: [['В стене, трубе, штробе', 'pipe'], ['Открыто', 'open']] },
  ],
  build: (a) => ({ mode: 'pick', v: { power: a.power, lineLen: a.lineLen }, s: { net: a.net, core: a.core, lay: a.lay } }),
  opis: (a) => `Нагрузка ${n(a.power)} кВт, линия ${n(a.lineLen)} м, ${{ u220: '220 В', u380: '380 В' }[a.net]}, ${{ cu: 'медь', al: 'алюминий' }[a.core]}`,
};

FLOWS.armatura = {
  title: 'Арматура', key: 'rebar', page: 'kalkulyator-armatury',
  steps: [
    { id: 'mode', kind: 'choice', q: 'Что считаем?', choices: [['Ленточный фундамент', 'tape'], ['Плита или стяжка сеткой', 'slab'], ['Сколько весит арматура', 'conv']] },
    { id: 'len', kind: 'num', q: 'Длина ленты вся, м? Периметр и перегородки.', presets: ['24', '30', '40', '60'], min: 1, max: 1000, when: (a) => a.mode === 'tape' },
    { id: 'tapeW', kind: 'num', q: 'Ширина ленты, см?', presets: ['30', '40', '50'], min: 10, max: 200, when: (a) => a.mode === 'tape' },
    { id: 'tapeH', kind: 'num', q: 'Высота ленты, см?', presets: ['40', '60', '80'], min: 10, max: 300, when: (a) => a.mode === 'tape' },
    { id: 'dLong', kind: 'num', q: 'Продольная арматура, мм?', presets: ['10', '12', '14'], min: 6, max: 25, when: (a) => a.mode === 'tape' },
    { id: 'dTrans', kind: 'num', q: 'Перемычки, мм?', presets: ['6', '8', '10'], min: 6, max: 25, when: (a) => a.mode === 'tape' },
    { id: 'stepT', kind: 'num', q: 'Шаг перемычек, см?', presets: ['30', '40', '50'], min: 10, max: 100, when: (a) => a.mode === 'tape' },
    { id: 'belt', kind: 'choice', q: 'Сколько прутков в поясе?', choices: [['2 + 2, лёгкий дом', '2'], ['3 + 3, широкая лента', '3']], when: (a) => a.mode === 'tape' },
    { id: 'area', kind: 'num', q: 'Площадь, м²?', presets: ['25', '50', '100'], min: 1, max: 5000, when: (a) => a.mode === 'slab' },
    { id: 'dSlab', kind: 'num', q: 'Диаметр арматуры, мм?', presets: ['8', '10', '12'], min: 6, max: 25, when: (a) => a.mode === 'slab' },
    { id: 'stepS', kind: 'num', q: 'Шаг сетки, см?', presets: ['15', '20'], min: 5, max: 50, when: (a) => a.mode === 'slab' },
    { id: 'layers', kind: 'choice', q: 'Сколько сеток?', choices: [['Одна', '1'], ['Две, несущая плита', '2']], when: (a) => a.mode === 'slab' },
    { id: 'dConv', kind: 'num', q: 'Диаметр арматуры, мм?', presets: ['8', '10', '12', '14'], min: 6, max: 25, when: (a) => a.mode === 'conv' },
    { id: 'meters', kind: 'num', q: 'Сколько метров?', presets: ['50', '100', '200', '500'], min: 1, max: 100000, when: (a) => a.mode === 'conv' },
  ],
  build(a) {
    if (a.mode === 'tape') return { mode: 'tape', v: pick(a, ['len', 'tapeW', 'tapeH', 'dLong', 'dTrans', 'stepT']), s: { belt: a.belt } };
    if (a.mode === 'slab') return { mode: 'slab', v: pick(a, ['area', 'dSlab', 'stepS']), s: { layers: a.layers } };
    return { mode: 'conv', v: pick(a, ['dConv', 'meters']), s: {} };
  },
  opis: (a) => ({ tape: `Лента ${n(a.len)} м, ${n(a.tapeW)} × ${n(a.tapeH)} см, прутки ${n(a.dLong)}/${n(a.dTrans)} мм`, slab: `Площадь ${n(a.area)} м², сетка ${n(a.dSlab)} мм через ${n(a.stepS)} см`, conv: `Арматура Ø${n(a.dConv)}, ${n(a.meters)} м` }[a.mode]),
};

FLOWS.nalivnoy = {
  title: 'Наливной пол', key: 'selflevel', page: 'kalkulyator-nalivnogo-pola',
  steps: [
    { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['3', '4', '5', '6'], min: 0.3, max: 100 },
    { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.3, max: 100 },
    { id: 'thick', kind: 'num', q: 'Толщина слоя, мм?', presets: ['3', '5', '10', '20'], min: 2, max: 100 },
    { id: 'pie', kind: 'choice', q: 'Как заливаете?', choices: [['Один слой по ровному полу', 'one'], ['Пирог: база + финиш по неровному', 'two']] },
  ],
  build: (a) => ({ mode: 'rect', v: { len: a.len, wid: a.wid, thick: a.thick }, s: { pie: a.pie } }),
  opis: (a) => `Пол ${n(a.len)} × ${n(a.wid)} м, слой ${n(a.thick)} мм, ${{ one: 'один слой', two: 'пирог база + финиш' }[a.pie]}`,
};

FLOWS.ventilyaciya = {
  title: 'Вентиляция', key: 'vent', page: 'kalkulyator-ventilyacii',
  steps: [
    { id: 'mode', kind: 'choice', q: 'Что считаем?', choices: [['Помещение', 'room'], ['Квартира или дом целиком', 'house'], ['Сечение воздуховода', 'duct']] },
    { id: 'len', kind: 'num', q: 'Длина, м?', presets: ['3', '4', '5', '6'], min: 0.5, max: 100, when: (a) => a.mode === 'room' },
    { id: 'wid', kind: 'num', q: 'Ширина, м?', presets: ['2', '3', '4', '5'], min: 0.5, max: 100, when: (a) => a.mode === 'room' },
    { id: 'hei', kind: 'num', q: 'Высота потолка, м?', presets: ['2.5', '2.7', '3'], min: 1.5, max: 10, when: (a) => a.mode === 'room' },
    { id: 'rtype', kind: 'choice', q: 'Какое помещение?', choices: [['Жилая комната', 'living'], ['Кухня', 'kitchen'], ['Ванная', 'bathroom'], ['Санузел', 'toilet'], ['Совмещённый санузел', 'combined'], ['Погреб', 'cellar'], ['Баня', 'banya'], ['Гараж', 'garage']], when: (a) => a.mode === 'room' },
    { id: 'liveArea', kind: 'num', q: 'Жилая площадь (комнаты без кухни и санузлов), м²?', presets: ['30', '40', '60', '80'], min: 5, max: 1000, when: (a) => a.mode === 'house' },
    { id: 'bathrooms', kind: 'choice', q: 'Сколько ванных?', choices: [['1', '1'], ['2', '2'], ['3', '3']], when: (a) => a.mode === 'house' },
    { id: 'combined', kind: 'choice', q: 'Совмещённый санузел есть?', choices: [['Нет', '0'], ['1', '1'], ['2', '2']], when: (a) => a.mode === 'house' },
    { id: 'flow', kind: 'num', q: 'Расход воздуха, м³/ч?', presets: ['50', '100', '300'], min: 10, max: 5000, when: (a) => a.mode === 'duct' },
    { id: 'speed', kind: 'choice', q: 'Какая скорость в канале?', choices: [['3 м/с — тихо', '3'], ['4 м/с — обычная', '4'], ['6 м/с — короткий прямой', '6']], when: (a) => a.mode === 'duct' },
  ],
  build(a) {
    if (a.mode === 'house') return { mode: 'house', v: { liveArea: a.liveArea, bathrooms: a.bathrooms, combined: a.combined }, s: {} };
    if (a.mode === 'duct') return { mode: 'duct', v: { flow: a.flow, speed: a.speed }, s: {} };
    return { mode: 'room', v: { len: a.len, wid: a.wid, hei: a.hei }, s: { rtype: a.rtype } };
  },
  opis: (a) => ({ room: `Помещение ${n(a.len)} × ${n(a.wid)} м, потолок ${n(a.hei)} м`, house: `Жилая площадь ${n(a.liveArea)} м², ванных ${n(a.bathrooms)}`, duct: `Расход ${n(a.flow)} м³/ч, скорость ${n(a.speed)} м/с` }[a.mode]),
};

const BRUS = [['100', '100'], ['100', '150'], ['150', '150'], ['150', '200'], ['200', '200']];
FLOWS.brus = {
  title: 'Брус в кубе', key: 'beam', page: 'kalkulyator-brusa',
  steps: [
    { id: 'sec', kind: 'choice', q: 'Сечение бруса, мм?', choices: [...BRUS.map(([W, H]) => [`${n(W)} × ${n(H)}`, `${W}x${H}`]), ['Своё', 'svoj']] },
    { id: 'secW', kind: 'num', q: 'Ширина бруса, мм?', presets: ['100', '150', '200'], min: 50, max: 300, when: (a) => a.sec === 'svoj' },
    { id: 'secH', kind: 'num', q: 'Высота бруса, мм?', presets: ['100', '150', '200'], min: 50, max: 300, when: (a) => a.sec === 'svoj' },
    { id: 'beamL', kind: 'num', q: 'Длина бруса, м?', presets: ['3', '4', '6'], min: 1, max: 12 },
    { id: 'dir', kind: 'choice', q: 'Что узнаём?', choices: [['Сколько штук в кубе', 'c2p'], ['Сколько кубов в моих штуках', 'p2c']] },
    { id: 'pieces', kind: 'num', q: 'Сколько брусьев?', presets: ['10', '20', '50'], min: 1, max: 100000, int: true, when: (a) => a.dir === 'p2c' },
  ],
  build(a) {
    const [beamW, beamH] = a.sec === 'svoj' ? [a.secW, a.secH] : a.sec.split('x');
    const v = { beamW, beamH, beamL: a.beamL };
    if (a.dir === 'p2c') v.pieces = a.pieces;
    return { mode: 'conv', v, s: { dir: a.dir } };
  },
  opis: (a) => `Брус ${a.sec === 'svoj' ? n(a.secW) + ' × ' + n(a.secH) : a.sec.split('x').map(n).join(' × ')} мм, длина ${n(a.beamL)} м`,
};

FLOWS.uteplitel = {
  title: 'Утеплитель', key: 'insul', page: 'kalkulyator-uteplitelya',
  steps: [
    { id: 'area', kind: 'num', q: 'Площадь утепления, м²?', presets: ['20', '50', '100'], min: 1, max: 10000 },
    { id: 'sloy', kind: 'choice', q: 'Толщина слоя, мм?', choices: [['50', '50'], ['100', '100'], ['150', '150'], ['200', '200'], ['250', '250']] },
  ],
  build: (a) => ({ mode: 'area', v: { area: a.area, thick: a.sloy }, s: {} }),
  opis: (a) => `Утепление ${n(a.area)} м², слой ${n(a.sloy)} мм, плита 50 мм`,
};

const DOSKA = [['25', '100'], ['25', '150'], ['40', '100'], ['40', '150'], ['50', '100'], ['50', '150'], ['50', '200']];
FLOWS.doska = {
  title: 'Доска в кубе', key: 'board', page: 'kalkulyator-doski',
  steps: [
    { id: 'sec', kind: 'choice', q: 'Сечение доски, мм?', choices: [...DOSKA.map(([T, W]) => [`${n(T)} × ${n(W)}`, `${T}x${W}`]), ['Своё', 'svoj']] },
    { id: 'secT', kind: 'num', q: 'Толщина доски, мм?', presets: ['25', '40', '50'], min: 5, max: 100, when: (a) => a.sec === 'svoj' },
    { id: 'secW', kind: 'num', q: 'Ширина доски, мм?', presets: ['100', '150', '200'], min: 50, max: 300, when: (a) => a.sec === 'svoj' },
    { id: 'bLen', kind: 'num', q: 'Длина доски, м?', presets: ['3', '4', '6'], min: 1, max: 12 },
    { id: 'dir', kind: 'choice', q: 'Что узнаём?', choices: [['Сколько досок в кубе', 'cube'], ['Сколько кубов в моих досках', 'order']] },
    { id: 'pieces', kind: 'num', q: 'Сколько досок?', presets: ['10', '20', '50'], min: 1, max: 100000, int: true, when: (a) => a.dir === 'order' },
  ],
  build(a) {
    const [bThick, bWid] = a.sec === 'svoj' ? [a.secT, a.secW] : a.sec.split('x');
    const v = { bThick, bWid, bLen: a.bLen };
    if (a.dir === 'order') v.pieces = a.pieces;
    return { mode: a.dir, v, s: {} };
  },
  opis: (a) => `Доска ${a.sec === 'svoj' ? n(a.secT) + ' × ' + n(a.secW) : a.sec.split('x').map(n).join(' × ')} мм, длина ${n(a.bLen)} м`,
};

FLOWS.linoleum = {
  title: 'Линолеум', key: 'linoleum', page: 'kalkulyator-linoleuma',
  steps: [
    { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['3', '4', '5', '6'], min: 0.5, max: 100 },
    { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.5, max: 100 },
    { id: 'rollW2', kind: 'choice', q: 'Какой ширины рулон смотрите?', choices: [['2 м', '2'], ['2,5 м', '2.5'], ['3 м', '3'], ['3,5 м', '3.5'], ['4 м', '4'], ['5 м', '5']] },
  ],
  build: (a) => ({ mode: 'rect', v: { len: a.len, wid: a.wid, rollW2: a.rollW2 }, s: {} }),
  opis: (a) => `Комната ${n(a.len)} × ${n(a.wid)} м, рулон ${n(a.rollW2)} м`,
};

const METALL_PROFILES = [
  ['Труба круглая', 'pipeR'], ['Труба профильная', 'pipeP'], ['Лист', 'sheet'], ['Круг / арматура А1', 'round'],
  ['Квадрат', 'square'], ['Шестигранник', 'hex'], ['Уголок', 'angle'], ['Швеллер', 'channel'], ['Двутавр', 'ibeam'],
];
FLOWS.metall = {
  title: 'Вес металла', key: 'metal', page: 'kalkulyator-vesa-metalla',
  steps: [
    { id: 'profile', kind: 'choice', q: 'Какой прокат?', choices: METALL_PROFILES },
    { id: 'pD', kind: 'num', q: 'Диаметр трубы, мм?', presets: ['32', '57', '89', '108'], min: 5, max: 1500, when: (a) => a.profile === 'pipeR' },
    { id: 'pA', kind: 'num', q: 'Сторона А, мм?', presets: ['40', '60', '80', '100'], min: 5, max: 500, when: (a) => a.profile === 'pipeP' },
    { id: 'pB', kind: 'num', q: 'Сторона Б, мм?', presets: ['20', '40', '60', '80'], min: 5, max: 500, when: (a) => a.profile === 'pipeP' },
    { id: 'wall', kind: 'num', q: 'Толщина стенки, мм?', presets: ['2', '3.5', '4', '5'], min: 0.5, max: 100, when: (a) => a.profile === 'pipeR' || a.profile === 'pipeP' },
    { id: 'thick', kind: 'num', q: 'Толщина листа, мм?', presets: ['0.5', '1', '2', '4'], min: 0.1, max: 100, when: (a) => a.profile === 'sheet' },
    { id: 'dD', kind: 'num', q: 'Диаметр, мм?', presets: ['8', '10', '12', '20'], min: 1, max: 500, when: (a) => a.profile === 'round' },
    { id: 'sqA', kind: 'num', q: 'Сторона квадрата, мм?', presets: ['10', '14', '20', '40'], min: 1, max: 500, when: (a) => a.profile === 'square' },
    { id: 'hexS', kind: 'num', q: 'Ключ шестигранника, мм?', presets: ['14', '17', '19', '22'], min: 3, max: 200, when: (a) => a.profile === 'hex' },
    { id: 'anA', kind: 'num', q: 'Полка уголка, мм?', presets: ['40', '50', '63', '75'], min: 10, max: 300, when: (a) => a.profile === 'angle' },
    { id: 'anT', kind: 'num', q: 'Толщина полки, мм?', presets: ['4', '5', '6'], min: 1, max: 50, when: (a) => a.profile === 'angle' },
    { id: 'numCh', kind: 'num', q: 'Номер швеллера (высота в см)?', presets: ['8', '10', '12', '16'], min: 5, max: 30, when: (a) => a.profile === 'channel' },
    { id: 'numIb', kind: 'num', q: 'Номер двутавра (высота в см)?', presets: ['12', '16', '20', '24'], min: 10, max: 30, when: (a) => a.profile === 'ibeam' },
    { id: 'lenM', kind: 'num', q: 'Длина на штуку, м?', presets: ['3', '6', '12'], min: 0.05, max: 1000 },
    { id: 'countM', kind: 'num', q: 'Сколько штук?', presets: ['1', '2', '10', '50'], min: 1, max: 100000, int: true },
  ],
  build(a) {
    const dims = { pipeR: ['pD', 'wall'], pipeP: ['pA', 'pB', 'wall'], sheet: ['thick'], round: ['dD'], square: ['sqA'], hex: ['hexS'], angle: ['anA', 'anT'], channel: ['numCh'], ibeam: ['numIb'] }[a.profile];
    return { mode: 'len', v: { ...pick(a, dims), lenM: a.lenM, countM: a.countM }, s: { profile: a.profile } };
  },
  opis: (a) => `Прокат: ${METALL_PROFILES.find(([, id]) => id === a.profile)[0].toLowerCase()}, ${n(a.countM)} шт по ${n(a.lenM)} м`,
};

FLOWS.armstrong = {
  title: 'Потолок Армстронг', key: 'armstrong', page: 'kalkulyator-armstronga',
  steps: [
    { id: 'len', kind: 'num', q: 'Длина комнаты, м?', presets: ['3', '4', '5', '6'], min: 0.5, max: 100 },
    { id: 'wid', kind: 'num', q: 'Ширина комнаты, м?', presets: ['2', '3', '4', '5'], min: 0.5, max: 100 },
    { id: 'waste', kind: 'choice', q: 'Запас на подрезку?', choices: [['5% — ровная комната', '5'], ['7% — обычно так', '7'], ['10% — ниши и выступы', '10']] },
  ],
  build: (a) => ({ mode: 'rect', v: { len: a.len, wid: a.wid, waste: a.waste }, s: {} }),
  opis: (a) => `Потолок ${n(a.len)} × ${n(a.wid)} м, запас ${n(a.waste)}%`,
};

FLOWS.rastvor = {
  title: 'Раствор', key: 'mortar', page: 'kalkulyator-rastvora',
  steps: [
    { id: 'len', kind: 'num', q: 'Длина площадки, м?', presets: ['4', '6', '8', '10'], min: 0.1, max: 1000 },
    { id: 'wid', kind: 'num', q: 'Ширина, м?', presets: ['2', '3', '4', '5'], min: 0.1, max: 1000 },
    { id: 'thick', kind: 'num', q: 'Толщина слоя, см?', presets: ['2', '3', '5', '8'], min: 0.5, max: 50 },
    { id: 'mark', kind: 'choice', q: 'Какая марка нужна?', choices: [['М50 — черновая штукатурка', 'm50'], ['М75 — штукатурка, кладка', 'm75'], ['М100 — стяжка', 'm100'], ['М150 — ответственная стяжка', 'm150']] },
  ],
  build: (a) => ({ mode: 'rect', v: { len: a.len, wid: a.wid, thick: a.thick }, s: { mark: a.mark } }),
  opis: (a) => `Площадка ${n(a.len)} × ${n(a.wid)} м, слой ${n(a.thick)} см, марка ${a.mark.toUpperCase()}`,
};

FLOWS.profnastil = {
  title: 'Профнастил', key: 'profnastil', page: 'kalkulyator-profnastila',
  steps: [
    { id: 'len', kind: 'num', q: 'Длина стены или забора, м?', presets: ['4', '6', '10', '20'], min: 0.5, max: 1000 },
    { id: 'hei', kind: 'num', q: 'Высота, м?', presets: ['1.5', '2', '2.5', '3'], min: 0.5, max: 20 },
    { id: 'brand', kind: 'choice', q: 'Какой профлист?', choices: [['С8 — забор', 'c8'], ['С20 — забор и фасад', 'c20'], ['С21 — фасад', 'c21'], ['НС35 — гараж, ангар', 'ns35']] },
    { id: 'sheetL', kind: 'num', q: 'Длина листа вдоль высоты, м?', presets: ['2', '2.5', '3'], min: 0.5, max: 12 },
  ],
  build: (a) => ({ mode: 'wall', v: { len: a.len, hei: a.hei, sheetL: a.sheetL }, s: { brand: a.brand } }),
  opis: (a) => `Стена ${n(a.len)} × ${n(a.hei)} м, профлист ${a.brand.toUpperCase()}, лист ${n(a.sheetL)} м`,
};

FLOWS.cement = {
  title: 'Цемент', key: 'cement', page: 'kalkulyator-cementa',
  steps: [
    { id: 'mode', kind: 'choice', q: 'Что узнаём?', choices: [['Сколько мешков нужно', 'need'], ['Сколько кубов из мешков', 'have']] },
    { id: 'vol', kind: 'num', q: 'Сколько кубометров замешиваете?', presets: ['0.5', '1', '2', '5'], min: 0.05, max: 1000, when: (a) => a.mode === 'need' },
    { id: 'bags', kind: 'num', q: 'Сколько мешков по 50 кг есть?', presets: ['5', '10', '20', '50'], min: 1, max: 100000, int: true, when: (a) => a.mode === 'have' },
    { id: 'mark', kind: 'choice', q: 'На что замешиваем?', choices: [['М100 — стяжка, отмостка', 'm100'], ['М150 — дорожки', 'm150'], ['М200 — полы, лестницы', 'm200'], ['М250 — столбы', 'm250'], ['М300 — фундамент', 'm300']] },
  ],
  build(a) {
    return a.mode === 'have'
      ? { mode: 'have', v: { bags: a.bags }, s: { mark: a.mark } }
      : { mode: 'need', v: { vol: a.vol }, s: { mark: a.mark } };
  },
  opis: (a) => `Цемент на бетон ${a.mark.toUpperCase()}, ${{ need: 'объём ' + n(a.vol) + ' м³', have: n(a.bags) + ' мешков по 50 кг' }[a.mode]}`,
};

// Порядок кнопок в меню
export const MENU = ['beton', 'styazhka', 'plitka', 'kvarcvinil', 'laminat', 'oboi', 'kraska', 'akvarium',
  'zatirka', 'kabel', 'armatura', 'nalivnoy', 'ventilyaciya', 'brus', 'uteplitel', 'doska', 'linoleum',
  'metall', 'armstrong', 'rastvor', 'profnastil', 'cement'];

// Вопрос «какой размер» кнопками из списка + «Свой размер» → длина и ширина числом.
function razmerShagi(id, q, spisok, chego, [dliny, shiriny]) {
  const svoj = (a) => a[id] === 'svoj';
  return [
    { id, kind: 'choice', q, choices: [...spisok.map(([L, W]) => [`${n(L)}×${n(W)}`, `${L}x${W}`]), ['Свой размер', 'svoj']] },
    { id: id + 'L', kind: 'num', q: `Длина ${chego}, см?`, presets: dliny, min: 5, max: 300, when: svoj },
    { id: id + 'W', kind: 'num', q: `Ширина ${chego}, см?`, presets: shiriny, min: 5, max: 200, when: svoj },
  ];
}
const razmer = (a, id) => (a[id] === 'svoj' ? [a[id + 'L'], a[id + 'W']] : a[id].split('x'));
function planka(a, spisok) {
  if (a.plank === spisok[0].join('x')) return {};                       // обычный — всё как на сайте
  const [plankL, plankW] = razmer(a, 'plank');
  return { plankL, plankW, perPack: a.perPack };
}
const razmerOpis = (a, spisok) => `${razmer(a, 'plank').map(n).join(' × ')} см` + (a.plank === spisok[0].join('x') ? '' : `, ${n(a.perPack)} шт. в упаковке`);
const rulon = (a) => (a.roll === 'svoj' ? { rollW: a.rollW, rollL: a.rollL } : { rollW: a.roll.split('x')[0], rollL: a.roll.split('x')[1] });
function pick(a, ids) { const o = {}; for (const k of ids) o[k] = a[k]; return o; }
const sloj = (n) => (n === '1' ? 'слой' : 'слоя');
function okna(a) {
  const o = Number(a.okna), d = Number(a.dveri);
  const ch = [];
  ch.push(o ? `${o} ${o === 1 ? 'окно' : 'окна'}` : 'без окон');
  ch.push(d ? `${d} ${d === 1 ? 'дверь' : 'двери'}` : 'без дверей');
  return ch.join(', ');
}

// Комната для calc-room.js: окна и двери типовых размеров (как кнопки «+ окно», «+ дверь» на сайте),
// раскладываем по стенам по кругу, чтобы на одной стене не громоздились.
function komnata(a, finish) {
  const openings = [];
  let stena = 0;
  for (let i = 0; i < Number(a.okna || 0); i++) openings.push({ kind: 'window', w: 1.4, h: 1.4, y: 0.9, x: 0.5, wall: (stena++) % 4 });
  for (let i = 0; i < Number(a.dveri || 0); i++) openings.push({ kind: 'door', w: 0.9, h: 2.1, y: 0, x: 0.3, wall: (stena++) % 4 });
  return { walls: [], openings, defaultFinish: finish };
}
