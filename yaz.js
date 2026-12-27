/* yaz.js : перевод прогулки для зрителей. Сами файлы прогулки остаются русскими, здесь только словарь.
   Язык: русский для русского браузера, остальным английский; ?lang=ru или ?lang=en решает сам.
   Надписи на стенах и банках рисуются на холсте, поэтому переводятся прямо при рисовании; кнопки и подписи переводит наблюдатель за страницей. */
(() => {
  const RU = window.RU = (new URLSearchParams(location.search).get('lang') || navigator.language || 'en').startsWith('ru'), PAL = matchMedia('(pointer: coarse)').matches; window.Y = (ru, en) => RU ? ru : en;
  const N = {
    // таблички, банки и коробки
    'ТУШЁНКА': 'BEEF STEW', 'СГУЩЁНКА': 'SWEET MILK', 'КУКУРУЗА': 'SWEET CORN', 'ГОРОШЕК': 'GREEN PEAS', 'ФАСОЛЬ': 'BEANS', 'ТОМАТЫ': 'TOMATOES', 'РЫБА': 'FISH', 'КАША': 'OATMEAL',
    'БУНКЕР': 'BUNKER', 'ШЛЮЗ': 'AIRLOCK', 'Закройте первую дверь,': 'Close the first door,', 'потом открывайте вторую': 'then open the second', 'Так пыль остаётся снаружи': 'This keeps the dust outside',
    '1  Снять уличное': '1  Take off outerwear', '2  Смыть пыль': '2  Wash off dust', '3  Надеть чистое': '3  Put on clean clothes',
    'ФИЛЬТР': 'FILTER', 'ВОЗДУХ С УЛИЦЫ': 'AIR FROM OUTSIDE', 'НЕТ ТОКА? КРУТИТЕ РУЧКУ': 'NO POWER? TURN THE CRANK', 'ЧИСТЫЙ ВОЗДУХ': 'CLEAN AIR',
    'ВОДА 180 л': 'WATER 180 L', 'ЕДА НА 14 ДНЕЙ': 'FOOD FOR 14 DAYS', 'ЗАПАСНОЙ ВЫХОД': 'EMERGENCY EXIT', '14 ДНЕЙ ВНИЗУ': '14 DAYS BELOW',
    'ПО ТРЕВОГЕ': 'WHEN THE SIREN SOUNDS', 'Закрыть обе двери': 'Close both doors', 'Включить фильтр': 'Turn on the filter', 'Снять уличную одежду': 'Take off outdoor clothes', 'Слушать радио': 'Listen to the radio', 'Не выходить раньше времени': 'Do not leave too early',
    'мкЗв/ч': 'µSv/h', 'ДОЗИМЕТР': 'DOSIMETER', 'ЩИТ': 'POWER', 'АПТЕЧКА': 'FIRST AID', 'ГРЯЗНОЕ': 'DIRTY', 'ГРЕЧКА': 'BUCKWHEAT', 'РИС': 'RICE', 'МАКАРОНЫ': 'PASTA', 'СУХАРИ': 'CRACKERS', 'ФОНАРИ': 'FLASHLIGHTS', 'ИНСТРУМЕНТ': 'TOOLS', 'БАТАРЕЙКИ': 'BATTERIES', 'ОДЕЯЛА': 'BLANKETS',
    // комнаты и места
    'Гостиная': 'Living room', 'Кухня': 'Kitchen', 'Спальня 1': 'Bedroom 1', 'Спальня 2': 'Bedroom 2', 'Детская': 'Kids’ room', 'Прихожая': 'Hallway', 'Туалет': 'Toilet', 'Котельная': 'Utility room', 'Ванная': 'Bathroom', 'Коридор': 'Corridor', 'Кладовая': 'Bunker entrance', 'Терраса': 'Terrace', 'Двор': 'Backyard',
    'Лестница в бункер': 'Stairs to the bunker', 'Шлюз': 'Airlock', 'Обмывка': 'Wash-down room', 'Воздух и энергия': 'Air and power', 'Жилая комната': 'Bunker living room', 'Запасной выход': 'Escape tunnel', 'Шахта наверх': 'Escape shaft', 'Спуск': 'Way down', 'Первая дверь': 'First blast door', 'Воздух': 'Air filter', 'Люк во дворе': 'Hatch in the backyard',
    // загрузка
    'Загружаю…': 'Loading…', 'Расставляю мебель…': 'Bringing in the furniture…', 'Настраиваю свет…': 'Setting up the light…', 'Прогулка по дому: стрелки или WASD, чтобы идти, перетаскивание, чтобы смотреть': 'House walkthrough: arrows or WASD to walk, drag to look around',
    // разрез
    'Дом и бункер': 'House and bunker', 'Вход и шлюз': 'Entrance and airlock', 'Лестница': 'Stairs', 'Бункер сверху': 'Bunker from above', 'Дом сверху': 'House from above', 'Дом в разрезе': 'The house, cut open', 'Срез дома': 'Cut the house', 'Срез земли и бункера': 'Cut the ground and bunker', 'Высота среза': 'Cut height',
    'Тяните мышью, чтобы повернуть. Колесо приближает. Нажмите на комнату, чтобы войти.': 'Drag to turn, scroll to zoom. Click a room to step inside.', 'Вращать': 'Spin', 'Остановить': 'Stop', 'Подписи (L)': 'Labels (L)', 'Вернуться в дом (R)': 'Back inside (R)',
    // показ по шагам
    '◀ Назад': '◀ Back', 'Дальше ▶': 'Next ▶', 'Пауза': 'Pause', 'Дальше': 'Play', 'Ждёт меня на каждом шаге': 'Waits at every step', 'Идёт без остановок': 'Plays without stopping', 'Убрать текст (L)': 'Hide text (L)', 'Показать текст (L)': 'Show text (L)', 'Звук есть (M)': 'Sound: on (M)', 'Без звука (M)': 'Sound: off (M)',
    // стройка
    'Пустой участок': 'An empty lot', 'Обычная поляна в лесу. Здесь будет дом с бункером': 'Just a clearing in the woods. The house and its bunker go here',
    'Роем котлован': 'Digging the pit', 'Глубина больше трёх с половиной метров': 'More than 3.5 m (11 ft) deep',
    'Льём бетон': 'Pouring concrete', 'Сначала пол, потом стены. Толщина 30 сантиметров': 'Floor first, then the walls. 30 cm (12 in) thick',
    'Заносим всё для жизни': 'Moving in the essentials', 'Кровати, вода, еда и фильтр для воздуха': 'Beds, water, food and an air filter',
    'Закрываем бункер': 'Closing the bunker', 'Бетонная крыша, лестница в дом и шахта запасного выхода': 'A concrete roof, stairs to the house and an escape shaft',
    'Засыпаем землёй': 'Burying it', 'Сверху ложатся 75 сантиметров земли и трава': '75 cm (30 in) of soil, then grass',
    'Включаем свет': 'Lights on', 'Внизу уже можно жить': 'You could already live down here',
    'Фундамент дома': 'The house foundation', 'Щебень, утеплитель и бетон с тёплым полом': 'Gravel, insulation and a heated concrete slab',
    'Стены': 'Walls', 'Деревянный каркас, внутри утеплитель': 'A timber frame with insulation inside',
    'Мебель': 'Furniture', 'Гостиная, кухня, спальня и детская': 'Living room, kitchen, bedroom and kids’ room',
    'Крыша': 'Roof', 'Деревянные фермы, утеплитель и металл': 'Timber trusses, insulation and metal',
    'Снаружи обычный дом': 'From outside, just a house', 'Бункер выдают только люк и трубы': 'Only the hatch and the pipes give the bunker away',
    'А под ним бункер': 'And underneath, a bunker', 'Дом и бункер готовы': 'House and bunker are ready',
    // тревога
    'Обычный вечер': 'An ordinary evening', 'Семья дома. Бункер внизу ждёт': 'The family is home. The bunker waits below',
    'Сирена': 'The siren', 'Бросаем всё и идём вниз': 'Drop everything and go down',
    'Все вниз': 'Everyone down', 'Лестница прямо в доме, на улицу выходить не надо': 'The stairs are inside the house. No need to go out',
    'Закрываем двери': 'Closing the doors', 'Две тяжёлые двери, между ними шлюз': 'Two heavy doors with an airlock between them',
    'Вспышка': 'The flash', 'Сначала приходит свет. Звука ещё нет': 'Light comes first. No sound yet',
    'Ударная волна': 'The blast wave', 'Через несколько секунд она доходит до дома': 'It reaches the house a few seconds later',
    'Свет моргнул': 'The lights flicker', 'Бункер перешёл на свои аккумуляторы': 'The bunker switches to its own batteries',
    'Всё нужное внизу': 'Everything they need', 'Воздух через фильтр, вода и еда на 14 дней': 'Filtered air, water and food for 14 days',
    'Дома нет, люди целы': 'The house is gone. The people are safe', 'Так задуман бункер. Это показ, а не расчёт': 'That is the idea. A simulation, not an engineering study'
  };
  const net = window.NET = {}, tel = s => PAL ? s.replace(/ \([A-ZА-Я]\)$/, '') : s; // на телефоне буквы клавиш в скобках не нужны
  const per = s => { if (RU || !/[а-яё]/i.test(s)) return tel(s); const k = s.trim(); let r = N[k]; if (r === undefined) { let m; if (m = /^Скорость (.+)$/.exec(k)) r = 'Speed ' + m[1].replace(',', '.'); else if (m = /^Закончить \((.)\)$/.exec(k)) r = `Finish (${m[1]})`; else { net[k] = 1; return s; } } return tel(r); };
  if (!RU) for (const n of ['fillText', 'strokeText', 'measureText']) { const f = CanvasRenderingContext2D.prototype[n]; CanvasRenderingContext2D.prototype[n] = function (s, ...a) { s = String(s); return f.call(this, /^\d+,\d+$/.test(s) ? s.replace(',', '.') : per(s), ...a); }; }
  const uzel = n => { if (n.nodeType === 3) { if (n.parentNode?.nodeName === 'STYLE' || n.parentNode?.nodeName === 'SCRIPT') return; const t = per(n.data); if (t !== n.data) n.data = t; return; } if (n.nodeType !== 1 || n.nodeName === 'STYLE' || n.nodeName === 'SCRIPT') return; for (const a of ['title', 'aria-label']) { const v = n.getAttribute(a); if (v) { const t = per(v); if (t !== v) n.setAttribute(a, t); } } for (const c of n.childNodes) uzel(c); };
  new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') uzel(m.target); else for (const n of m.addedNodes) uzel(n); } }).observe(document.documentElement, { childList: true, characterData: true, subtree: true });
})();
