/* Дворовый арканоид «Алконоид» — квартира, Олимпик, Максидом, двор, бабка-ящер.
   Вход: YurecArk.mount(host, opts). Хост получает класс av-shell.
   Телефон (data-wide=0): поле тянется на сцену, логика всё ещё 360×640.
   Складной (data-wide=1): холст вписывается в 9:16, по бокам рейки оболочки.
   Своя таблица рекордов, ключ yurec-ark-hall. Помойкобол туда не пишет.
   Фазы: menu, serve, play, потом boom, dissolve, finale или salute, и over.
   Пять тычков по слову «Алконоид» дают щит водки. У Кости кнопки капсул справа сверху. */
(function (root) {
  "use strict";
  var W = 360;
  var H = 640;
  var COLS = 11;
  var GAP = 3;
  var BW = 27;
  var BH = 22;
  var OX = 16;
  var OY = 78;
  // Подгоняет ширину кирпича под 11 колонок поля. Зовётся один раз на старте модуля.
  function fitGrid() {
    var pad = 16;
    BW = Math.max(20, Math.floor((W - pad * 2 - GAP * (COLS - 1)) / COLS));
    var used = COLS * BW + (COLS - 1) * GAP;
    OX = Math.floor((W - used) / 2);
  }
  fitGrid();
  // Порядок десяти дворов. Дверь открывается только после победы над предыдущим. Зовётся отсюда.
  var CHAIN = ["flat", "olimp", "maxi", "yard", "boss", "tolik", "pharm", "fsb", "batya", "kostya"];
  var NEXT_NAME = { flat: "Олимпик", olimp: "Максидом", maxi: "Двор", yard: "Бабка-ящер", boss: "Толик", tolik: "Аптека", pharm: "Тюрьма", fsb: "Батя", batya: "Костя" };
  var QUOTES = {
    flat: [
      "Я — бля, легенда!",
      "Купола сами выросли!",
      "Квартира сыпется — значит, живём!",
      "Я — бог Шотмана!",
      "Граната — мой талисман!",
      "Совок не умрёт, пока жив Юрец.",
      "Я один в трёшке!",
      "Кастян, я инвестирую в легенду!"
    ],
    olimp: [
      "Юра, вали отсюда, придурок!",
      "Фараон Олимпика? Ты никто.",
      "Линолеум тебя уволил.",
      "Смена закрыта. Ты — тем более.",
      "Юрец, ты чё, опять в говно?",
      "Гипсокартон сам на свалку.",
      "Шваброй махал — зарплату забудь.",
      "На следующей неделе тебя не возьмут."
    ],
    maxi: [
      "Юр, ну ты даёшь...",
      "Юр, я на кассе, не ори.",
      "Юр, я продаю дрели. Ты — сказки.",
      "Иди за шваброй, а не за водкой.",
      "Ещё один звонок — и портрет в бак.",
      "Юрец, опять ты? Что на этот раз?",
      "Если это любовь — лучше инвентаризация.",
      "Юр, я овощи не продаю. И тебя тоже."
    ],
    yard: [
      "Юрец, алкаш наш любимый!",
      "Водку изъяли. Для науки.",
      "Луна близко. Шотмана ближе.",
      "НЛО — свои с Луны!",
      "Мы не похищаем. Мы дегустируем.",
      "Квартира под наблюдением. Особенно бачок.",
      "Обратный рейс: кончилась «Путинка».",
      "Паранойя — это протокол."
    ],
    boss: [
      "Юрец, алкаш, открой!",
      "В бак ссышь, водку хлещешь!",
      "Юрец, ещё раз в бак — вызову СЭС!",
      "Ящер я или нет — цветы мои!",
      "Половник — это антенна.",
      "Стена тонкая, сынок. Я всё знаю.",
      "ЖЭК меня боится. Ты — пока нет.",
      "Юрец, алкаш, заткнись!"
    ],
    tolik: [
      "О, Юрец, легенда Шотмана!",
      "Юрец, бог водки!",
      "Путинка в долг — инвестиция в легенду.",
      "Касса плачет, когда тебя нет.",
      "Очередь не резиновая, для тебя — растянем.",
      "Шпроты даром, репутация — в кредит.",
      "Жму руку, как спонсору.",
      "Путинка в рассрочку — наш нацпроект."
    ],
    pharm: [
      "Приятного дня!",
      "Без рецепта — на выход.",
      "Мужчина, вам точно это надо?",
      "Нет, спасибо, я занята.",
      "Опять он? И опять этот запах!",
      "Псих, точно псих.",
      "Лишь бы не вернулся — обои отклеятся!",
      "Спасибо, мужчина, но зачем?"
    ],
    fsb: [
      "Не сажайте, я хотел шаверму!",
      "Купола сами выросли!",
      "Менты у ног — обычный вторник.",
      "Корочка ФСБ — не проездной.",
      "Граната — мой талисман.",
      "Камера смотрит. Юрец орёт.",
      "Подписка о невыезде. И без тротила.",
      "РЕВЭЛ с нарами не спорит."
    ],
    batya: [
      "Сынок, ты дебил!",
      "Подписка о невыезде. И без тротила.",
      "Корочка не резиновая.",
      "Ещё одна граната — посажу сам.",
      "В мусарню больше не приеду такси.",
      "Я тебя родился спасать. Устал.",
      "Корочка ФСБ — не проездной на пьянки.",
      "Сынок, ФСБ увольняет. Соседи — нет."
    ],
    kostya: [
      "Юрец, ты легенда!",
      "Юр, ты опять литр водки выжрал?",
      "Не вздумай.",
      "Юра, я в офисе. Ты в баке.",
      "Юра, я икру ем. Ты — тушёнку.",
      "Ещё одно SMS про РЕВЭЛ — сменю номер.",
      "BMW знает дорогу на Шотмана.",
      "Glenfiddich 18 — тебе. Разум — себе."
    ]
  };
  // Капсулы: имя, цвет и сколько секунд живут. Ноль в dur — эффект сразу, без таймера. Зовётся отсюда.
  var CAP_META = {
    glue: { name: "КЛЕЙ", fill: "#7ec8e3", dur: 60 },
    fast: { name: "ГАЗ", fill: "#ff6b4a", dur: 0 },
    slow: { name: "ТОРМОЗ", fill: "#8b5cff", dur: 0 },
    fly: { name: "ТОРПЕДА", fill: "#c9a227", dur: 10 },
    split: { name: "ДВОЙНЯ", fill: "#e08a2c", dur: 0 },
    grow: { name: "КАБАН", fill: "#c46a3a", dur: 0 },
    shrink: { name: "КАРЛИК", fill: "#6a9a52", dur: 0 },
    life: { name: "ЖИЗНЬ", fill: "#c43b6e", dur: 0 },
    laser: { name: "ЛАЗЕР", fill: "#ff2a6a", dur: 0 },
    through: { name: "ОГОНЬ", fill: "#ff3b1f", dur: 8 },
    bomb: { name: "ГРАНАТА", fill: "#5a7a3a", dur: 0 },
    vodka: { name: "ВОДКА", fill: "#d4c48a", dur: 15 },
    triple: { name: "ТРОЙНЯ", fill: "#ff9a3a", dur: 0 },
    foil: { name: "ФОЛЬГА", fill: "#c8c8d0", dur: 6 },
    clean: { name: "ДОБИТЬ", fill: "#ffe14a", dur: 0 }
  };
  var CAP_GOOD = ["slow", "grow", "life", "laser", "through", "vodka", "foil"];
  var CAP_BAD = ["fast", "shrink", "glue", "split"];
  var CAP_KEYS = Object.keys(CAP_META);
  // Десять уровней: скорость, жизни, сетка кирпичей, кто летает сверху. Цифры сетки — прочность. Зовётся отсюда.
  var LEVELS = {
    flat: {
      id: "flat",
      label: "Квартира на Шотмана",
      sub: "Стены сыплются вместе с совком. Здесь учатся бить и ловить кубики.",
      bg: ["#2a1c14", "#5a3a28", "#c46a3a"],
      speed: 310,
      lives: 3,
      paddleW: 108,
      cap: 1.32,
      skin: "flat",
      face: "yurec",
      rows: [
        "###########",
        "22222222222",
        "##3311133##",
        "#2.22222.2#",
        "##3311133##",
        "2222...2222",
        "..1111111.."
      ]
    },
    olimp: {
      id: "olimp",
      label: "Олимпик",
      sub: "Лысый летает сверху и не стреляет. Пока он жив, смена не закрыта.",
      bg: ["#241c08", "#6a5210", "#e8c36a"],
      speed: 335,
      lives: 3,
      paddleW: 102,
      cap: 1.36,
      skin: "olimp",
      face: "lysy",
      rows: [
        "33333333333",
        ".2G2G2G2G2.",
        "22222222222",
        "G.........G",
        "333.....333",
        "2222...2222",
        ".2.2.2.2.2."
      ]
    },
    maxi: {
      id: "maxi",
      label: "Максидом",
      sub: "Светлана сверху. Богиня. Убьёшь её — поле взорвётся и уровень проигран.",
      bg: ["#2a0818", "#7a2048", "#ff7ab0"],
      speed: 355,
      lives: 3,
      paddleW: 98,
      cap: 1.4,
      skin: "maxi",
      face: "svetlana",
      rows: [
        "GG.......GG",
        "G333333333G",
        "G322222223G",
        "G3.21112.3G",
        "G322222223G",
        "G333333333G",
        "GG.2.2.2.GG"
      ]
    },
    yard: {
      id: "yard",
      label: "Двор на Шотмана",
      sub: "НЛО кидает красные гранаты раз в 3–4 секунды. Их обходят, а не ловят.",
      bg: ["#0a1020", "#243060", "#7ec8e3"],
      speed: 385,
      lives: 3,
      paddleW: 94,
      cap: 1.45,
      skin: "yard",
      face: "nlo",
      rows: [
        "GG.......GG",
        "GG.22222.GG",
        "G..33333..G",
        "G.2.....2.G",
        "G222...222G",
        "..3333333..",
        ".2.2.2.2.2."
      ]
    },
    boss: {
      id: "boss",
      label: "Бабка-ящер",
      sub: "Яйца ящера лови. Каждое мимо — минус жизнь. Панцирь отрастает.",
      bg: ["#102010", "#2a4a18", "#8fba5a"],
      speed: 410,
      lives: 0,
      paddleW: 90,
      cap: 1.5,
      skin: "boss",
      face: "zinaida",
      rows: [
        "SSS.....SSS",
        "S.........S",
        "..222.222..",
        "...3...3...",
        "S.2.....2.S",
        "..S.....S.."
      ]
    },
    tolik: {
      id: "tolik",
      label: "Толик и алкаха",
      sub: "Толик плюётся очками от 10 до 200. Сбил — водка до конца уровня.",
      bg: ["#241808", "#5a3a10", "#c9a227"],
      speed: 370,
      lives: 3,
      paddleW: 96,
      cap: 1.42,
      skin: "tolik",
      face: "tolik",
      rows: [
        "33333333333",
        "2.2.2.2.2.2",
        "22222222222",
        "...33333...",
        "2.2.2.2.2.2",
        "1111.1111.."
      ]
    },
    pharm: {
      id: "pharm",
      label: "Аптечная любовь",
      sub: "Людмила сыпет очки от 10 до 200. Сбил её — пять жизней.",
      bg: ["#201018", "#6a2040", "#ff9ac8"],
      speed: 380,
      lives: 3,
      paddleW: 96,
      cap: 1.42,
      skin: "pharm",
      face: "lyudmila",
      rows: [
        "2L2222222L2",
        "3.3.L.3.3.3",
        "L111111111L",
        "G....L....G",
        "222.L.L.222",
        "..1L111L1.."
      ]
    },
    fsb: {
      id: "fsb",
      label: "Камера ФСБ",
      sub: "Лёва, Нитка и Бамси кидают бутылки. Попала в Юрца — минус жизнь.",
      bg: ["#12141a", "#2a3040", "#8a909a"],
      speed: 395,
      lives: 3,
      paddleW: 94,
      cap: 1.45,
      skin: "fsb",
      face: "bamsi",
      rows: [
        "G.G.G.G.G.G",
        "33333333333",
        "G222222222G",
        "G.........G",
        "G222222222G",
        "333.....333"
      ]
    },
    batya: {
      id: "batya",
      label: "Батя с дробовиком",
      sub: "Дробь пачками, пауза 7–9 секунд. С порога сверху падает Карлик.",
      bg: ["#1a1208", "#4a2810", "#c46a3a"],
      speed: 405,
      lives: 0,
      paddleW: 92,
      cap: 1.48,
      skin: "batya",
      face: "batya",
      rows: [
        "GGG.....GGG",
        "..222.222..",
        "S.........S",
        "...3...3...",
        "..2.....2.."
      ]
    },
    kostya: {
      id: "kostya",
      label: "Костя против Юрца",
      sub: "Финал. Лазер уже в руке. Юрец кидает бутылки раз в 6–8 секунд.",
      bg: ["#081018", "#1a3050", "#7ec8e3"],
      speed: 360,
      lives: 0,
      paddleW: 110,
      cap: 1.35,
      skin: "kostya",
      face: "yurec",
      paddleFace: "kostya",
      invert: true,
      rows: [
        "22222222222",
        "33333333333",
        ".3.3.3.3.3.",
        "11.11111.11",
        "2222.2.2222",
        "....333....",
        ".2.2.2.2.2.",
        "3.3.3.3.3.3",
        "2222...2222"
      ]
    }
  };

  // Строка капсулы в методичке. Собирается в HTML, в кадр не входит. Зовётся отсюда.
  function pillRow(col, name, text) {
    return '<div class="av-man-pill"><i style="background:' + col + '"></i><div><b>' + name + "</b><span>" + text + "</span></div></div>";
  }
  // Строка уровня в методичке. Один раз при сборке текста. Зовётся отсюда.
  function lvlRow(n, name, text) {
    return '<div class="av-man-lvl"><b>' + n + ". " + name + "</b><span>" + text + "</span></div>";
  }
  var MANUAL_HTML =
    '<button type="button" class="av-manual-close">Закрыть</button>' +
    '<p class="av-dos">C:\\SHOTMAN> ark</p>' +
    "<h3>Методичка двора</h3>" +
    '<p class="av-lead">Как устроен Алконоид Шотмана. Дальше спойлеры. Двор предупредил.</p>' +
    '<p class="av-man-h">Как это работает</p>' +
    '<p class="av-man-p">Ты снизу — узкая ракетка с мордой Юрца. Шарик сверху. Подставь ракетку, не дай упасть. Кирпич сыплется от удара. Все кирпичи уровня — дверь скрипнула.</p>' +
    '<p class="av-man-p">Жизни — запас ракеток. На боссе новых не дают: сколько принёс, столько и воюешь. Нижнее меню на время игры снимается. Звук и вибрация — в Настройках, раздел «Мультимедиа», на всё приложение.</p>' +
    '<p class="av-man-h">Как играть</p>' +
    '<ul class="av-man-tips">' +
      "<li>Палец водит ракетку. Подача — тычок по корту.</li>" +
      "<li>Бей центром — угол спокойный. Кромкой — шарик улетает в бок, как с балкона.</li>" +
      "<li>Капсулы падают из кирпичей. Лови ракеткой. Пропустил — сам виноват.</li>" +
      "<li>Золотые кирпичи голыми руками не берутся. Лазер берёт.</li>" +
      "<li>После победы — зелёная «Следующий уровень». «Сыграть ещё раз» — тот же двор.</li>" +
      "<li>Пять тычков подряд по слову «Алконоид» сверху — щит из водки на 15 секунд.</li>" +
    "</ul>" +
    '<p class="av-man-h">Капсулы</p>' +
    pillRow("#7ec8e3", "Клей · 60 с", "Шарик липнет к ракетке. Кидай, когда готов. Высох — сам улетел.") +
    pillRow("#ff6b4a", "Газ · сейчас", "Шарик звереет. Двор орёт.") +
    pillRow("#8b5cff", "Тормоз · сейчас", "Шарик тупеет. Передышка.") +
    pillRow("#c9a227", "Торпеда · 10 с", "Ракетка летает вверх-вниз. Юрец думает, что это НЛО.") +
    pillRow("#e08a2c", "Двойня · сейчас", "Два шарика. Хаос, как помойка.") +
    pillRow("#c46a3a", "Кабан · сейчас", "Ракетка шире.") +
    pillRow("#6a9a52", "Карлик · сейчас", "Ракетка уже. Лови кромкой, плачь.") +
    pillRow("#c43b6e", "Жизнь · сейчас", "Плюс одна ракетка в запасе.") +
    pillRow("#ff3b1f", "Огонь · 8 с", "Шарик прожигает кирпичи насквозь.") +
    pillRow("#5a7a3a", "Граната · сейчас", "Сносит весь ряд, куда попала.") +
    pillRow("#d4c48a", "Водка · 15 с", "Щит: мяч не падает, дробь и яйца не берут. Стена из «Столичной».") +
    pillRow("#ff9a3a", "Тройня · сейчас", "Три шарика. Двор орёт.") +
    pillRow("#c8c8d0", "Фольга · 6 с", "Враги встают колом.") +
    pillRow("#ffe14a", "Добить · сейчас", "Падает с неба, когда осталось мало кирпичей. Лови — доест остаток. Золото не берёт.") +
    '<p class="av-man-p">Золотой слиток не ломается. Букв на нём нет: блестит и рикошетит. Палочки на обычном кирпиче — сколько ударов осталось.</p>' +
    '<p class="av-man-p">Подача: пунктир — куда полетит. Ракетка слева — бьёт влево-вверх, справа — вправо. Без рандома. Кромкой отбиваешь — угол такой же, как нарисован.</p>' +
    '<p class="av-man-p">Осталось 3 кирпича — каждые 20 секунд с неба плюшка. Два — 15 секунд. Один — 10. Двор не даёт мурыжить вечность.</p>' +
    '<p class="av-man-p">Клей и лазер парой с неба падают только если тридцать секунд не попадаешь в обычный кирпич. Золото это время не сбрасывает: можно долбить его хоть вечность. Двор пишет, что шлёт дары. За уровень так бывает не больше двух раз.</p>' +
    '<p class="av-man-h">Десять уровней · спойлеры</p>' +
    lvlRow("1", "Квартира", "Стены комнат. Шарик уже злой. Здесь учатся бить и ловить кубики.") +
    lvlRow("2", "Олимпик", "Лысый летает и не стреляет. Сбил его — пять жизней. Пока он жив, смена не закрыта.") +
    lvlRow("3", "Максидом", "Светлана толще прежнего. Водка и щит руками её берегут. Подобрал водку — богиня в стеклянном куполе, пока щит горит. Убил её — поле взрывается, уровень проигран.") +
    lvlRow("4", "Двор", "НЛО кидает красные гранаты раз в 3–4 секунды. Уворачивайся. Поймал — минус жизнь и звёздочки на 5 секунд. Мимо — ничего. Сбил тарелку — с неё водка.") +
    lvlRow("5", "Бабка-ящер", "Бей в морду. Панцирь отрастает. Яйца лови: каждое мимо — минус жизнь.") +
    lvlRow("6", "Толик", "Плюётся очками от 10 до 200. Сбил — водка до конца уровня, таймер не тикает.") +
    lvlRow("7", "Аптека", "Людмила сыпет очки от 10 до 200. Сбил её — пять жизней.") +
    lvlRow("8", "Тюрьма ФСБ", "Бамси, Лёва и Нитка со своими лицами. Бутылка пишет «в Юрца». Из кирпичей часто водка, граната и лазер.") +
    lvlRow("9", "Батя", "Залп раз в 7–9 секунд, по 2–5 дробин. С порога сверху падает Карлик, ракетка уже. Поймал дробь — минус жизнь.") +
    lvlRow("10", "Костя", "Финал, кирпичей вдвое больше. Юрец кидает бутылки раз в 6–8 секунд. В Костю — только здесь. Урок читается до старта.") +
    '<p class="av-man-foot">Методичка врёт меньше, чем Юрец. Дальше — сам.</p>';

  // Зажимает число в отрезок. Короткая, её зовут из физики шара.
  function clamp(n, a, b) { return n < a ? a : n > b ? b : n; }
  // Доля пути от a к b. Зовётся, когда ракетка и боссы пружинят обратно.
  function lerp(a, b, t) { return a + (b - a) * t; }
  // Случайный элемент. Зовётся для реплик и капсул.
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  // Целое от a до b включительно. Зовётся для залпов и пауз босса.
  function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  // Реплика этого двора. Зовётся на ударе и в финале.
  function pickQuote(id) {
    var list = QUOTES[id] || QUOTES.flat;
    return pick(list);
  }
  var YELL = [
    "Я — бля, легенда!",
    "РЕВЭЛ, кирпичи!",
    "Купола сами выросли!",
    "Это не шарик. Это снаряд!",
    "Совок не умрёт, пока я бью!",
    "Светка, я до кассы дойду!",
    "Лысый, золото не вечное!",
    "Граната — мой талисман!",
    "Я один, а двор орёт за меня!",
    "Ещё ряд — и я царь!",
    "Кастян, смотри, как ломается!",
    "Фольга на башке, огонь в шаре!",
    "Юрец не тормозит!",
    "Шотман, записывай счёт!",
    "Бабка, морда ближе!",
    "Я император автомата!",
    "Плюшка, падай сюда!",
    "Гоша, не каркай под ракетку!",
    "Ещё чуть — и Максидом мой!",
    "Шарик звереет. Я тоже!"
  ];
  // Подпись срока капсулы в методичке: секунды, заряд или «сейчас». Зовётся отсюда.
  function capDurLabel(kind) {
    var m = CAP_META[kind];
    if (!m) return "сейчас";
    if (m.dur) return m.dur + " с";
    if (kind === "laser") return "1 заряд";
    if (kind === "life") return "+1";
    if (kind === "bomb") return "ряд";
    if (kind === "clean") return "остаток";
    if (kind === "split" || kind === "triple") return "шары";
    if (kind === "grow" || kind === "shrink") return "ракетка";
    return "сейчас";
  }

  // Грузит морду и не роняет уровень, если файла нет. Зовётся при монтировании.
  function loadImg(src) {
    return new Promise(function (res) {
      if (!src) return res(null);
      var im = new Image();
      im.crossOrigin = "anonymous";
      im.onload = function () { res(im); };
      im.onerror = function () { res(null); };
      im.src = src;
    });
  }

  // Собирает меню, холст и цикл внутри host. Наружу отдаёт destroy.
  function mount(host, opts) {
    opts = opts || {};
    // Путь к морде рядом с уже известным портретом. Зовётся, когда opts не дал свой файл.
    function beside(sample, file) {
      var src = sample || opts.yurec || "characters/yurec.jpg";
      var cut = src.lastIndexOf("/");
      if (cut >= 0) return src.slice(0, cut + 1) + file;
      return file;
    }
    var faceRoot = opts.yurec || "characters/yurec.jpg";
    var FACE = {
      yurec: opts.yurec || beside(faceRoot, "yurec.jpg"),
      lysy: opts.lysy || beside(faceRoot, "lysy.jpg"),
      zinaida: opts.zinaida || beside(faceRoot, "zinaida.jpg"),
      svetlana: opts.svetlana || beside(faceRoot, "svetlana.jpg"),
      tolik: opts.tolik || beside(faceRoot, "tolik.jpg"),
      lyudmila: opts.lyudmila || beside(faceRoot, "lyudmila.jpg"),
      batya: opts.batya || beside(faceRoot, "batya.jpg"),
      kostya: opts.kostya || beside(faceRoot, "kostya.jpg"),
      leva: opts.leva || beside(faceRoot, "face-leva.jpg"),
      nitka: opts.nitka || beside(faceRoot, "face-nitka.jpg"),
      bamsi: opts.bamsi || beside(faceRoot, "face-bamsi.jpg"),
      nlo: opts.nlo || beside(faceRoot, "face-nlo.jpg")
    };
    host.innerHTML = "";
    host.classList.add("av-shell");
    try {
      document.documentElement.classList.add("av-nodock");
      document.body.classList.add("av-nodock");
    } catch (e) {}

    var head = document.createElement("div");
    head.className = "av-head";
    head.innerHTML = '<button type="button" class="av-title">Алконоид</button>';
    var pauseBtn = document.createElement("button");
    pauseBtn.type = "button";
    pauseBtn.className = "av-pause";
    pauseBtn.textContent = "Пауза";
    pauseBtn.setAttribute("aria-label", "Пауза");
    head.appendChild(pauseBtn);
    var titleTaps = 0;
    var titleTapAt = 0;
    var pendingVodka = false;
    var dirty = false;

    var wrap = document.createElement("div");
    wrap.className = "av-stage";
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", "Алконоид");
    wrap.appendChild(canvas);
    var pauseVeil = document.createElement("div");
    pauseVeil.className = "av-pause-veil";
    pauseVeil.hidden = true;
    pauseVeil.textContent = "Пауза";
    wrap.appendChild(pauseVeil);

    var hud = document.createElement("div");
    hud.className = "av-hud ark-hud";
    hud.innerHTML = '<span class="av-score av-score-z"><span class="av-lvl-row"><span class="av-lvl-q">1</span></span></span><span class="av-score av-score-y">×3</span>';

    var shotBtn = document.createElement("button");
    shotBtn.type = "button";
    shotBtn.className = "av-shot av-shot-laser";
    shotBtn.hidden = true;
    shotBtn.textContent = "ЛАЗЕР";

    // Кнопки капсул Кости. В бою рейка справа сверху, на складном — правая колонка. Зовётся отсюда.
    var kitEl = document.createElement("div");
    kitEl.className = "av-gods ark-kit";
    kitEl.hidden = true;
    var KIT = [
      { kind: "laser", name: "ЛАЗЕР" },
      { kind: "bomb", name: "ГРАНАТА" },
      { kind: "clean", name: "ДОБИТЬ" },
      { kind: "through", name: "ОГОНЬ" },
      { kind: "triple", name: "ТРОЙНЯ" },
      { kind: "grow", name: "КАБАН" },
      { kind: "life", name: "ЖИЗНЬ" },
      { kind: "glue", name: "КЛЕЙ" },
      { kind: "vodka", name: "ВОДКА" },
      { kind: "foil", name: "ФОЛЬГА" },
      { kind: "split", name: "ДВОЙНЯ" },
      { kind: "fast", name: "ГАЗ" }
    ];
    KIT.forEach(function (k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "av-god";
      b.textContent = k.name;
      b.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        unlockAudio();
        if (coachOn || phase === "boom") return;
        if (phase !== "play" && phase !== "serve") return;
        if (k.kind === "laser") { laserShots += 1; fireLaser(); paintHud(); }
        else catchCap(k.kind);
      });
      kitEl.appendChild(b);
    });

    var menu = document.createElement("div");
    menu.className = "av-menu";
    menu.innerHTML =
      '<p class="av-dos">C:\\SHOTMAN> ark</p>' +
      '<p class="av-lead">Харя Юрца — ракетка. Десять дворов: от квартиры до Кости в зеркале. Автомат 80-х, но двор подбрасывает плюшки, если осталось мало.</p>' +
      '<p class="av-sheet"></p>' +
      '<div class="av-diffs"></div>' +
      '<div class="av-help-rule" role="separator"><span>Помощь</span></div>' +
      '<button type="button" class="av-info av-learn-open">Обучение</button>' +
      '<button type="button" class="av-info">Информация</button>' +
      '<button type="button" class="av-info av-hall-open">Таблица рекордов</button>' +
      '<div class="av-help-rule" role="separator"><span>служебный вход</span></div>' +
      '<button type="button" class="av-cheat-btn">Чит-код</button>' +
      '<button type="button" class="av-reset">Сбросить прогресс</button>' +
      '<div class="av-confirm" hidden><p>Снести весь прогресс? Победы, рекорды и открытые уровни сгорят.</p><div class="av-confirm-row"><button type="button" class="av-confirm-no">Оставить</button><button type="button" class="av-confirm-yes">Снести</button></div></div>' +
      '<p class="av-cheat-msg" hidden></p>';

    var end = document.createElement("div");
    end.className = "av-end";
    end.hidden = true;

    var manual = document.createElement("div");
    manual.className = "av-manual";
    manual.hidden = true;
    manual.innerHTML = MANUAL_HTML;

    var cheatModal = document.createElement("div");
    cheatModal.className = "av-cheat-modal";
    cheatModal.hidden = true;
    cheatModal.innerHTML =
      '<form class="av-cheat-box" role="dialog" aria-modal="true" aria-labelledby="ark-cheat-title">' +
        '<p id="ark-cheat-title">Чит-код: введите слово</p>' +
        '<input class="av-cheat-in" type="text" placeholder="код" autocomplete="off" />' +
        '<p class="av-cheat-hint">Кирпичи не берутся? Можно схитрить. Гоша смотрит, но молчит.</p>' +
        '<div class="av-cheat-actions"><button type="button" class="av-cheat-cancel">Отмена</button><button type="submit" class="av-cheat-go">Открыть</button></div>' +
      "</form>";

    wrap.appendChild(menu);
    wrap.appendChild(end);
    wrap.appendChild(manual);
    var coachEl = document.createElement("div");
    coachEl.className = "av-manual av-coach ark-coach";
    coachEl.hidden = true;
    wrap.appendChild(coachEl);
    wrap.appendChild(cheatModal);
    var hallEl = document.createElement("div");
    hallEl.className = "av-manual";
    hallEl.hidden = true;
    wrap.appendChild(hallEl);
    host.appendChild(head);
    host.appendChild(hud);
    host.appendChild(wrap);
    var rail = document.createElement("div");
    rail.className = "av-rail";
    rail.appendChild(shotBtn);
    rail.appendChild(kitEl);
    host.appendChild(rail);

    var diffsEl = menu.querySelector(".av-diffs");
    var cheatBtn = menu.querySelector(".av-cheat-btn");
    var cheatForm = cheatModal.querySelector(".av-cheat-box");
    var cheatIn = cheatModal.querySelector(".av-cheat-in");
    var cheatMsg = menu.querySelector(".av-cheat-msg");
    var resetBtn = menu.querySelector(".av-reset");
    var confirmEl = menu.querySelector(".av-confirm");
    var sheetEl = menu.querySelector(".av-sheet");
    var infoBtn = menu.querySelector(".av-info:not(.av-learn-open)");
    var learnBtn = menu.querySelector(".av-learn-open");

    // Победы по уровням. Берётся, когда решается, открыта ли следующая дверь.
    function winsMap() {
      try { return JSON.parse(localStorage.getItem("yurec-ark-wins") || "{}"); } catch (e) { return {}; }
    }
    // Сводка по уровням: победы, сливы, рекорд очков и время. Зовётся отсюда.
    function statsMap() {
      try { return JSON.parse(localStorage.getItem("yurec-ark-stats") || "{}"); } catch (e) { return {}; }
    }
    // Чит «все уровни». Если флаг стоит, цепочка двери не держит. Зовётся отсюда.
    function allOn() {
      try { return localStorage.getItem("yurec-ark-all") === "1"; } catch (e) { return false; }
    }
    // Пустая строка статистики уровня. Зовётся отсюда.
    function emptyRow() { return { w: 0, l: 0, best: null }; }
    // Миллисекунды в «м:сс». Зовётся в строке рекорда.
    function fmtTime(ms) {
      if (ms == null) return "";
      var s = Math.round(ms / 1000);
      var m = Math.floor(s / 60);
      s = s % 60;
      return m + ":" + (s < 10 ? "0" : "") + s;
    }
    // Открыт ли уровень: первый всегда, дальше — только после предыдущей победы. Зовётся отсюда.
    function isOpen(id) {
      if (allOn()) return true;
      var idx = CHAIN.indexOf(id);
      if (idx <= 0) return true;
      var w = winsMap();
      return (w[CHAIN[idx - 1]] || 0) > 0;
    }
    // Чит на всю цепочку. Зовётся из верного слова ворот.
    function unlockAll() {
      try { localStorage.setItem("yurec-ark-all", "1"); } catch (e) {}
    }
    // Плашка меню: сколько дворов разбито и чей рекорд выше. Своя таблица, не чужая. Зовётся отсюда.
    function paintSheet() {
      var w = winsMap();
      var stats = statsMap();
      var n = 0, i, hi = 0, top = 0;
      var hall = hallRead();
      for (i = 0; i < CHAIN.length; i++) {
        if ((w[CHAIN[i]] || 0) > 0) n += 1;
        if (stats[CHAIN[i]] && (stats[CHAIN[i]].hi || 0) > hi) hi = stats[CHAIN[i]].hi;
      }
      if (hall.length) top = hall[0].score || 0;
      sheetEl.innerHTML = "<b>разбито " + n + " / " + CHAIN.length + "</b><span>рекорд: " + Math.max(hi, top) + "</span>";
    }
    // Экранирует имя, чтобы оно не стало вёрсткой. Зовётся перед строкой таблицы.
    function hallEsc(s) {
      return String(s == null ? "" : s).replace(/&/g, "\u0026amp;").replace(/</g, "\u0026lt;").replace(/"/g, "\u0026quot;");
    }
    // Десятка Алконоида из yurec-ark-hall. Помойкобол сюда не входит. Зовётся отсюда.
    function hallRead() {
      try {
        var list = JSON.parse(localStorage.getItem("yurec-ark-hall") || "[]");
        if (!Array.isArray(list)) return [];
        list.sort(function (a, b) { return (b.score - a.score) || ((a.at || 0) - (b.at || 0)); });
        return list.slice(0, 10);
      } catch (e) { return []; }
    }
    // Последнее имя для подписи. Общий черновик имени, таблица всё равно своя.
    function hallNick() {
      try { return localStorage.getItem("yurec-hall-name") || "Юрец"; } catch (e) { return "Юрец"; }
    }
    // Влезает ли счёт в десятку. Зовётся, прежде чем предлагать имя.
    function hallFits(points) {
      var list = hallRead();
      if (list.length < 10) return true;
      return points > (list[list.length - 1].score || 0);
    }
    // Кладёт имя и очки в свою таблицу и обрезает её до десяти.
    function hallPush(name, points, line) {
      var nick = String(name || "Юрец").replace(/^\s+|\s+$/g, "").slice(0, 16) || "Юрец";
      try { localStorage.setItem("yurec-hall-name", nick); } catch (e) {}
      var list = hallRead();
      list.push({ name: nick, score: points, line: line, at: Date.now() });
      list.sort(function (a, b) { return (b.score - a.score) || ((a.at || 0) - (b.at || 0)); });
      try { localStorage.setItem("yurec-ark-hall", JSON.stringify(list.slice(0, 10))); } catch (e2) {}
    }
    // Показывает таблицу поверх меню или финала. Зовётся отсюда.
    function openHall() {
      var list = hallRead();
      var html = '<p class="av-dos">C:\\SHOTMAN> hall</p><h3>Таблица</h3>';
      if (!list.length) html += '<p class="av-lead">Пока пусто. Разбей кирпичи — очки запишутся.</p>';
      else {
        html += '<ol class="svoya-hall">';
        var i;
        for (i = 0; i < list.length; i++) {
          html += "<li><span>" + (i + 1) + ". " + hallEsc(list[i].name) + "<br>" + hallEsc(list[i].line || "") + "</span><b>" + (list[i].score || 0) + "</b></li>";
        }
        html += "</ol>";
      }
      html += '<button type="button" class="av-menu-btn av-hall-close">Назад</button>';
      hallEl.innerHTML = html;
      hallEl.hidden = false;
      menu.hidden = true;
      end.hidden = true;
      hallEl.querySelector(".av-hall-close").onclick = function () {
        hallEl.hidden = true;
        if (phase === "menu") menu.hidden = false;
        else if (phase === "over") end.hidden = false;
      };
    }
    // Десять кнопок уровней: открыт, закрыт, лица, счёт побед.
    function paintDiffs() {
      diffsEl.innerHTML = "";
      var stats = statsMap();
      CHAIN.forEach(function (id) {
        var d = LEVELS[id];
        var open = isOpen(id);
        var b = document.createElement("button");
        b.type = "button";
        var tone = " av-diff-mid";
        if (id === "flat") tone = " av-diff-easy";
        else if (id === "olimp") tone = " av-diff-mid";
        else if (id === "maxi") tone = " av-diff-love";
        else if (id === "yard") tone = " av-diff-hard";
        else if (id === "boss") tone = " av-diff-violet";
        else if (id === "tolik") tone = " av-diff-copper";
        else if (id === "pharm") tone = " av-diff-teal";
        else if (id === "fsb") tone = " av-diff-secret";
        else if (id === "batya") tone = " av-diff-shot";
        else if (id === "kostya") tone = " av-diff-god";
        if (!open) tone += " av-diff-lock";
        b.className = "av-diff" + tone;
        b.disabled = !open;
        var row = stats[id] || emptyRow();
        var sub;
        if (!open) sub = "закрыто · сначала предыдущий";
        else if (row.w || row.l) sub = "выиграл " + row.w + " · проиграл " + row.l + (row.best != null ? " · " + fmtTime(row.best) : "");
        else sub = d.sub;
        var faceId = id === "kostya" ? "kostya" : d.face;
        b.innerHTML = '<img class="av-diff-face" alt="" src="' + (FACE[faceId] || FACE.yurec) + '" />' +
          '<span class="av-diff-txt"><b>' + d.label + "</b><span>" + sub + "</span></span>";
        if (open) b.addEventListener("click", function () { startLevel(id); });
        diffsEl.appendChild(b);
      });
      paintSheet();
    }
    paintDiffs();

    // Пять тычков по заголовку — щит водки на 15 с. В бою сразу, в меню до входа. Заход становится грязным. Зовётся отсюда.
    function tapAlkonoid() {
      var now = Date.now();
      if (now - titleTapAt > 4000) titleTaps = 0;
      titleTapAt = now;
      titleTaps += 1;
      if (titleTaps < 5) return;
      titleTaps = 0;
      unlockAudio();
      if (phase === "play" || phase === "serve") {
        catchCap("vodka");
        dirty = true;
      } else {
        pendingVodka = true;
        cheatMsg.hidden = false;
        cheatMsg.textContent = "Чит: водка на 15 секунд. Зайди в уровень — щит сам встанет.";
        say("Чит: водка. Щит 15 секунд.");
        beep(880, 0.12, 0.05);
      }
    }
    head.querySelector(".av-title").addEventListener("click", tapAlkonoid);

    infoBtn.addEventListener("click", function () {
      confirmEl.hidden = true;
      cheatMsg.hidden = true;
      cheatModal.hidden = true;
      manual.hidden = false;
      try { manual.scrollTop = 0; } catch (e) {}
    });
    // Урок уже проходили. Берётся, чтобы не открывать его на каждом уровне.
    function arkLearnDone() {
      try {
        if (localStorage.getItem("yurec-learn-done-ark") === "1") return true;
        return localStorage.getItem("yurec-ark-lesson") === "1";
      } catch (e) { return false; }
    }
    // Игрок сам выключил повтор урока. Зовётся отсюда.
    function arkLearnOff() {
      if (!arkLearnDone()) return false;
      try { return localStorage.getItem("yurec-learn-off-ark") === "1"; } catch (e) { return false; }
    }
    // Помечает урок пройденным. Зовётся отсюда.
    function arkLearnMark() {
      try { localStorage.setItem("yurec-learn-done-ark", "1"); } catch (e) {}
    }
    // Включает или выключает повтор урока. Пока урок не пройден — не трогает флаг. Зовётся отсюда.
    function arkLearnSet(off) {
      if (!arkLearnDone()) return;
      try { localStorage.setItem("yurec-learn-off-ark", off ? "1" : "0"); } catch (e) {}
    }
    // Текст экрана «обучение заново». Зовётся отсюда.
    function paintArkLearn() {
      if (infoBtn) infoBtn.hidden = !!arkLearnOff();
    }
    // Открывает экран обучения поверх меню. Зовётся отсюда.
    function openArkLearn() {
      var done = arkLearnDone();
      var off = arkLearnOff();
      coachEl.hidden = false;
      coachEl.innerHTML =
        '<p class="av-dos">C:\\SHOTMAN> урок</p><h3>Обучение</h3>' +
        '<p class="av-lead">Подсказки и «Как играть» можно выключить. Кнопка живая только после того, как урок пройден до конца хотя бы один раз.</p>' +
        (off ? '<p class="av-lead">Сейчас выключено. Инструкции не лезут.</p>' : "") +
        (done
          ? '<button type="button" class="av-menu-btn av-learn-go" id="ark-learn-go">' + (off ? "Включить обучение" : "Выключить обучение") + "</button>"
          : '<p class="av-lead">Сначала зайди в уровень и нажми «Понял, подавай». Пока урок не закрыт, выключить нельзя.</p>') +
        '<button type="button" class="av-menu-btn" id="ark-learn-back">Назад</button>';
      var go = coachEl.querySelector("#ark-learn-go");
      if (go) go.addEventListener("click", function () {
        arkLearnSet(!arkLearnOff());
        coachEl.hidden = true;
        paintArkLearn();
      });
      var back = coachEl.querySelector("#ark-learn-back");
      if (back) back.addEventListener("click", function () { coachEl.hidden = true; });
    }
    if (learnBtn) learnBtn.addEventListener("click", function () {
      confirmEl.hidden = true;
      cheatModal.hidden = true;
      manual.hidden = true;
      cheatMsg.hidden = true;
      openArkLearn();
    });
    paintArkLearn();
    menu.querySelector(".av-hall-open").addEventListener("click", function () { openHall(); });
    manual.querySelector(".av-manual-close").addEventListener("click", function () { manual.hidden = true; });
    cheatBtn.addEventListener("click", function () {
      confirmEl.hidden = true;
      manual.hidden = true;
      cheatMsg.hidden = true;
      cheatModal.hidden = false;
      cheatIn.value = "";
      try { cheatIn.focus(); } catch (e) {}
    });
    cheatModal.querySelector(".av-cheat-cancel").addEventListener("click", function () { cheatModal.hidden = true; });
    cheatForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var v = String(cheatIn.value || "").trim().toLowerCase().replace(/ё/g, "е");
      cheatMsg.hidden = false;
      if (window.YurecGate && window.YurecGate.cheat(v)) {
        unlockAll();
        paintDiffs();
        cheatModal.hidden = true;
        cheatMsg.textContent = "Все уровни открыты. Даже бабка вышла из бака.";
        cheatIn.value = "";
        try { window.dispatchEvent(new Event("yurec-matrix")); } catch (eM) {}
      } else if (window.YurecGate && window.YurecGate.life(v)) {
        lives += 2;
        cheatModal.hidden = true;
        cheatMsg.textContent = "Плюс две ракетки. Юрец не тонет.";
        cheatIn.value = "";
        paintHud();
      } else {
        var hint = cheatModal.querySelector(".av-cheat-hint");
        if (hint) hint.textContent = "Не тот код. Гоша смотрит.";
        cheatMsg.textContent = "Не тот код. Гоша смотрит.";
      }
    });
    resetBtn.addEventListener("click", function () {
      confirmEl.hidden = false;
      cheatMsg.hidden = true;
      try { confirmEl.scrollIntoView({ block: "nearest" }); } catch (e) {}
    });
    confirmEl.querySelector(".av-confirm-no").addEventListener("click", function () { confirmEl.hidden = true; });
    confirmEl.querySelector(".av-confirm-yes").addEventListener("click", function () {
      try {
        localStorage.removeItem("yurec-ark-wins");
        localStorage.removeItem("yurec-ark-stats");
        localStorage.removeItem("yurec-ark-all");
        localStorage.removeItem("yurec-ark-hall");
        localStorage.removeItem("yurec-ark-live");
      } catch (e) {}
      try { window.dispatchEvent(new Event("yurec-ark-wins")); } catch (e2) {}
      confirmEl.hidden = true;
      paintDiffs();
      cheatMsg.hidden = false;
      cheatMsg.textContent = "Прогресс снесён. Двор забыл.";
      beep(90, 0.14, 0.05);
      try { window.dispatchEvent(new Event("yurec-rain")); } catch (e) {}
    });

    var ctx = canvas.getContext("2d", { alpha: false, desynchronized: true }) || canvas.getContext("2d");
      try { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high"; } catch (e) {}
    var imgs = { yurec: null, lysy: null, zinaida: null, svetlana: null, tolik: null, lyudmila: null, batya: null, kostya: null, leva: null, nitka: null, bamsi: null, nlo: null };
    Promise.all([
      loadImg(FACE.yurec), loadImg(FACE.lysy), loadImg(FACE.zinaida), loadImg(FACE.svetlana),
      loadImg(FACE.tolik), loadImg(FACE.lyudmila), loadImg(FACE.batya), loadImg(FACE.kostya),
      loadImg(FACE.leva), loadImg(FACE.nitka), loadImg(FACE.bamsi), loadImg(FACE.nlo)
    ]).then(function (arr) {
      imgs.yurec = arr[0]; imgs.lysy = arr[1]; imgs.zinaida = arr[2]; imgs.svetlana = arr[3];
      imgs.tolik = arr[4]; imgs.lyudmila = arr[5]; imgs.batya = arr[6]; imgs.kostya = arr[7];
      imgs.leva = arr[8]; imgs.nitka = arr[9]; imgs.bamsi = arr[10]; imgs.nlo = arr[11];
    });

    var dpr = 1, lastCssW = 0, lastCssH = 0, lastDpr = 0, lastWide = -1;
    // Живое состояние уровня. phase: menu, serve, play, boom, dissolve, finale, salute, over. Зовётся отсюда.
    var raf = 0, running = true, paused = false, phase = "menu";
    var levelId = "flat", cfg = LEVELS.flat;
    var last = 0, acc = 0;
    var paddle = { x: W / 2, y: H - 62, w: 118, h: 56, fly: 0 };
    var balls = [];
    var bricks = [];
    var caps = [];
    var enemies = [];
    var lasers = [];
    var particles = [];
    var lives = 3;
    var score = 0;
    var laserShots = 0;
    var glue = false;
    var glueT = 0;
    var fireball = 0;
    var freeze = 0;
    var vodkaT = 0;
    var vodkaEver = false;
    var mercyT = 0;
    var magnet = 0;
    var facePop = 0;
    var facePopX = W / 2;
    var facePopY = H * 0.38;
    var serveStuck = true;
    var banner = "", bannerT = 0, quipT = 11;
    var matchAt = 0;
    var boss = null;
    var floaters = [];
    var coachOn = false;
    var chainHop = false;
    var helpers = [];
    var helpFlags = { lysy: false, ufo: false, batya: false };
    var rainT = 0;
    var dryT = 0;
    var skyAidN = 0;
    var giftT = 0;
    var giftLine = "";
    var ufoDropWin = false;
    var loseCause = "";
    var boomT = 0;
    var dissolveT = 0;
    var finaleT = 0;
    var saluteT = 0;
    var ufoTold = false;
    var boomQueue = [];
    var boomX = W / 2;
    var boomY = H / 2;
    var rainN = -1;
    var goldTold = false;
    var pointerX = W / 2;
    var pointerY = H - 46;
    var keys = { l: false, r: false, u: false, d: false };
    var audioCtx = null;
    var reduced = false;
    try { reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) {}

    // Подгоняет холст. Её зовут при входе и когда меняется ширина.
    // data-wide=0 — поле тянется. data-wide=1 — вписывает 9:16 и оставляет бокам рейки. Зовётся отсюда.
    function layout() {
      var rect = wrap.getBoundingClientRect();
      var cssW = Math.max(1, rect.width);
      var cssH = Math.max(1, rect.height);
      var wide = document.documentElement.getAttribute("data-wide") === "1" ? 1 : 0;
      var playW = cssW;
      var playH = cssH;
      var ox = 0;
      var oy = 0;
      if (wide && cssW > 1 && cssH > 1) {
        var scale = Math.min(cssW / W, cssH / H);
        playW = W * scale;
        playH = H * scale;
        ox = (cssW - playW) / 2;
        oy = (cssH - playH) / 2;
      }
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.left = ox + "px";
      canvas.style.top = oy + "px";
      canvas.style.right = "auto";
      canvas.style.bottom = "auto";
      canvas.style.width = playW + "px";
      canvas.style.height = playH + "px";
      ctx.setTransform(dpr * (playW / W), 0, 0, dpr * (playH / H), 0, 0);
      if (cssW === lastCssW && cssH === lastCssH && dpr === lastDpr && wide === lastWide && canvas.width) return;
      lastCssW = cssW; lastCssH = cssH; lastDpr = dpr; lastWide = wide;
      canvas.width = Math.round(playW * dpr);
      canvas.height = Math.round(playH * dpr);
      ctx.setTransform(dpr * (playW / W), 0, 0, dpr * (playH / H), 0, 0);
      fitGrid();
    }

    // Квадратный писк, если звук включён и контекст уже разбужен.
    function beep(freq, dur, gain) {
      try {
        if (!soundOn()) return;
        if (!audioCtx) return;
        if (audioCtx.state === "suspended") audioCtx.resume();
        var o = audioCtx.createOscillator();
        var g = audioCtx.createGain();
        o.type = "square";
        o.frequency.value = freq;
        g.gain.value = gain || 0.04;
        o.connect(g); g.connect(audioCtx.destination);
        o.start();
        g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + (dur || 0.08));
        o.stop(audioCtx.currentTime + (dur || 0.08) + 0.02);
      } catch (err) {}
    }
    var lastBuzz = 0;
    // Вибрация не выключена в общих настройках. Зовётся отсюда.
    function vibeOn() { try { return localStorage.getItem("yurec-vibrate") !== "0"; } catch (e) { return true; } }
    // Звук не выключен. Ключ общий с остальными играми. Зовётся отсюда.
    function soundOn() { try { return localStorage.getItem("yurec-sound") !== "0"; } catch (e) { return true; } }
    // Вибрация удара и потери жизни. Дублируется в нативный мост, если он есть. Зовётся отсюда.
    function buzz(pat, force) {
      if (!vibeOn()) return;
      var now = Date.now();
      if (!force && now - lastBuzz < 80) return;
      lastBuzz = now;
      var spec = typeof pat === "number" ? String(pat) : (pat && pat.join ? pat.join(",") : "45");
      try { if (typeof window.__avBuzz === "function") window.__avBuzz(pat); } catch (e) {}
      try { var native = window.YurecNative; if (native && typeof native.buzz === "function") native.buzz(spec); } catch (e) {}
      try { if (navigator.vibrate) navigator.vibrate(pat); } catch (e) {}
    }
    // Создаёт AudioContext по первому жесту. Пока его нет, beep молчит.
    function unlockAudio() {
      if (audioCtx) return;
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    // Реплика на поле и сколько секунд её держать.
    function say(text, hold) { banner = text; bannerT = hold == null ? 2.4 : hold; }
    // Жизни, очки и имя уровня. Зовётся после удара и капсулы.
    function paintHud() {
      var lvlN = CHAIN.indexOf(levelId) + 1;
      if (lvlN < 1) lvlN = 1;
      var cols = ["#ff4d6d", "#ff8a3d", "#ffe14a", "#5dff9a", "#7ec8ff", "#e0a6ff"];
      var hearts = "";
      var hi, n = Math.max(0, lives);
      if (!n) hearts = '<i class="ark-heart is-dead">♥</i>';
      else {
        for (hi = 0; hi < n; hi++) hearts += '<i class="ark-heart" style="color:' + cols[hi % cols.length] + '">♥</i>';
      }
      hud.querySelector(".av-score-z").innerHTML = '<span class="av-lvl-row"><span class="av-lvl-cube">' + lvlN + '</span><span class="av-live-cube">' + hearts + '</span></span>';
      hud.querySelector(".av-score-y").textContent = String(score);
      shotBtn.hidden = true;
    }
    // Осколки кирпича в точке удара. Зовётся отсюда.
    function shatter(x, y) {
      addPart(x, y, "#c8ecff", 16, 1.05);
      addPart(x, y, "#ffffff", 8, 0.65);
      var k, a, len;
      for (k = 0; k < 7; k++) {
        a = (Math.PI * 2 * k) / 7 + Math.random() * 0.35;
        len = 16 + Math.random() * 26;
        particles.push({
          x: x, y: y,
          vx: Math.cos(a) * 18,
          vy: Math.sin(a) * 8,
          t: 0, life: 0.72, col: "#e7f7ff", r: 1.2,
          crack: true,
          ex: x + Math.cos(a) * len,
          ey: y + Math.sin(a) * (8 + Math.random() * 14)
        });
      }
    }
    // Пачка искр. Зовётся из удара, салюта и взрыва.
    function addPart(x, y, col, n, life) {
      var i;
      for (i = 0; i < (n || 6); i++) {
        particles.push({
          x: x, y: y,
          vx: (Math.random() - 0.5) * (life ? 260 : 180),
          vy: (Math.random() - 0.85) * (life ? 280 : 180),
          t: 0, life: life || 0.45, col: col, r: 2 + Math.random() * (life ? 5 : 3)
        });
      }
    }
    // Новый шар. На подаче он ещё приклеен к ракетке.
    function makeBall(x, y, vx, vy) {
      return { x: x, y: y, vx: vx, vy: vy, r: 11, stuck: false, trail: [], sincePad: 0 };
    }
    // Собирает сетку уровня из строк LEVELS. Точка — пусто, цифра — прочность, G — золото. Зовётся отсюда.
    function buildBricks(rows) {
      bricks = [];
      var r, c, ch, hp, gold, ufo;
      for (r = 0; r < rows.length; r++) {
        for (c = 0; c < COLS; c++) {
          ch = rows[r].charAt(c) || ".";
          if (ch === "." || ch === " ") continue;
          gold = ch === "G";
          ufo = ch === "U";
          var shell = ch === "S";
          var life = ch === "L";
          hp = gold ? 99 : (ch === "3" ? 3 : ch === "2" ? 2 : 1);
          if (ufo) hp = 4;
          if (shell) hp = 2;
          if (life) hp = 1;
          bricks.push({
            c: c, r: r,
            x: OX + c * (BW + GAP),
            y: OY + r * (BH + GAP),
            w: BW, h: BH,
            hp: hp, max: hp, gold: gold, ufo: ufo, shell: shell, life: life, alive: true
          });
        }
      }
    }
    // Сколько обычных кирпичей ещё живы. Золото само уровень не закрывает.
    function breakableLeft() {
      var n = 0, i;
      for (i = 0; i < bricks.length; i++) if (bricks[i].alive && !bricks[i].gold) n += 1;
      return n;
    }
    // Куда полетит шар с ракетки: слева влево-вверх, справа вправо. Без случайного угла. Зовётся отсюда.
    function serveDir() {
      var dx = clamp((paddle.x - W / 2) / (W * 0.38), -1, 1);
      var maxAng = Math.PI * 0.32;
      var ang = dx * maxAng;
      return { vx: Math.sin(ang), vy: -Math.cos(ang), ang: ang };
    }
    // Шар снова липнет к ракетке, фаза serve. Зовётся после потери жизни.
    function resetServe() {
      serveStuck = true;
      balls = [makeBall(paddle.x, paddle.y - 16, 0, 0)];
      balls[0].stuck = true;
      phase = "serve";
      paintHud();
    }
    // Срывает шар с ракетки и ставит фазу play. Зовётся тычком по корту.
    function launch() {
      if (phase !== "serve" && !balls.some(function (b) { return b.stuck; })) return;
      var i, b, d = serveDir();
      var spd = cfg.speed;
      for (i = 0; i < balls.length; i++) {
        b = balls[i];
        if (!b.stuck) continue;
        b.stuck = false;
        b.sincePad = 0;
        b.vx = d.vx * spd;
        b.vy = d.vy * spd;
      }
      serveStuck = false;
      phase = "play";
      beep(520, 0.08, 0.05);
    }

    var SNAP = "yurec-ark-live";
    // Недоигранный уровень из памяти. Чужой id отбрасывается. Зовётся отсюда.
    function readSnap() {
      try {
        var s = JSON.parse(localStorage.getItem(SNAP) || "null");
        if (!s || s.v !== 1 || !LEVELS[s.id]) return null;
        return s;
      } catch (e) { return null; }
    }
    // Стирает снимок. Зовётся в финале уровня.
    function clearSnap() { try { localStorage.removeItem(SNAP); } catch (e) {} }
    // Пишет живой уровень: кирпичи, шар, боссов. Меню не пишет. Зовётся отсюда.
    function saveSnap() {
      if (phase !== "play" && phase !== "serve") return;
      var s = {
        v: 1, id: levelId, phase: phase, score: score, lives: lives,
        px: paddle.x, pw: paddle.w,
        balls: balls.map(function (b) { return { x: b.x, y: b.y, vx: b.vx, vy: b.vy, stuck: !!b.stuck }; }),
        bricks: bricks.map(function (b) {
          return { c: b.c, r: b.r, x: b.x, y: b.y, w: b.w, h: b.h, hp: b.hp, max: b.max, gold: !!b.gold, ufo: !!b.ufo, shell: !!b.shell, life: !!b.life, alive: b.alive !== false };
        }),
        boss: boss ? { x: boss.x, y: boss.y, vx: boss.vx, r: boss.r, hp: boss.hp, max: boss.max, t: boss.t || 0, kind: boss.kind, spit: boss.spit, regen: boss.regen || 0 } : null,
        floaters: floaters.map(function (f) {
          return { x: f.x, y: f.y, vx: f.vx, r: f.r, hp: f.hp, max: f.max, t: f.t || 0, kind: f.kind, spitEvery: f.spitEvery || 0, must: !!f.must, sacred: !!f.sacred, gift: f.gift || "", bottle: !!f.bottle };
        }),
        laserShots: laserShots, glue: !!glue, glueT: glueT, fireball: fireball, freeze: freeze, vodkaT: vodkaT, vodkaEver: !!vodkaEver, magnet: magnet,
        serveStuck: !!serveStuck, helpFlags: helpFlags, matchAt: matchAt, dirty: !!dirty, dryT: dryT, skyAidN: skyAidN, mercyT: mercyT
      };
      try { localStorage.setItem(SNAP, JSON.stringify(s)); } catch (e) {}
    }
    // Сводит паузу, погружение и кнопку «Пауза/Играть» с фазой serve или play. Зовётся отсюда.
    function syncPause() {
      var live = phase === "play" || phase === "serve";
      try {
        window._yurecMatch = live;
        if (window.YurecNative && window.YurecNative.setImmersive) window.YurecNative.setImmersive(live);
      } catch (e) {}
      if (!live) paused = false;
      if (pauseVeil) pauseVeil.hidden = !(paused && live) || coachOn;
      var wasWide = host.classList.contains("is-match");
      host.classList.toggle("is-match", live);
      syncSide();
      if (wasWide !== live) {
        lastCssW = -1;
        requestAnimationFrame(function () { try { layout(); } catch (eSz) {} });
      }
      if (!pauseBtn) return;
      if (coachOn) { pauseBtn.hidden = true; return; }
      if (phase === "over") { pauseBtn.hidden = true; return; }
      pauseBtn.hidden = false;
      pauseBtn.removeAttribute("hidden");
      if (live) {
        pauseBtn.textContent = "Пауза";
        pauseBtn.classList.toggle("is-on", !!paused);
      } else {
        pauseBtn.textContent = "Играть";
        pauseBtn.classList.remove("is-on");
      }
    }
    // Ставит или снимает паузу. Меню и финал не ставятся на паузу. Зовётся отсюда.
    function setPause(on) {
      paused = !!on && phase !== "menu" && phase !== "over";
      if (!paused) { last = 0; acc = 0; }
      syncPause();
      if (!paused && phase !== "menu" && phase !== "over" && !raf) raf = requestAnimationFrame(loop);
    }

    var FLO_LINES = {
      lysy: QUOTES.olimp,
      sveta: QUOTES.maxi,
      tolik: QUOTES.tolik,
      lyudmila: QUOTES.pharm,
      leva: [
        "Я не угрожаю. Я считаю.",
        "Цифры громче крика. Крик — для Юрца.",
        "Бутылка — это процент. Лови или плати.",
        "Рынок есть. Камера — тоже."
      ],
      nitka: [
        "Я не хожу. Я появляюсь.",
        "Капюшон, семечки — и меня уже нет.",
        "Бутылка тоньше обещания. Увернись.",
        "Толстые орут. Тонкие кидают."
      ],
      bamsi: [
        "Я не стучу. Я смотрю.",
        "Парковка моя. Камера тоже.",
        "Кивок — приговор. Бутылка — подпись.",
        "Уважение не орётся. Оно уворачивается."
      ]
    };
    var FLO_NAME = { lysy: "Лысый", sveta: "Светлана", tolik: "Толик", lyudmila: "Людмила", leva: "Лёва", nitka: "Нитка", bamsi: "Бамси" };
    // Летающий босс: лысый, Светка, тарелка, Толик и остальные. Параметры из уровня. Зовётся отсюда.
    function makeFloater(kind, opt) {
      opt = opt || {};
      var hp = opt.hp || 10;
      return {
        kind: kind, x: opt.x || W / 2, y: opt.y || 48, vx: opt.vx || 110, r: opt.r || 26,
        hp: hp, max: hp, t: opt.t || 0, spitEvery: opt.spit || 0,
        must: !!opt.must, sacred: !!opt.sacred, gift: opt.gift || "", bottle: !!opt.bottle, quoteI: 0
      };
    }
    // Выпускает летающих этого уровня. Зовётся из startLevel.
    function spawnFloaters(id) {
      floaters = [];
      if (id === "olimp") floaters.push(makeFloater("lysy", { hp: 8, must: true, spit: 0, vx: 140, r: 28 }));
      if (id === "maxi") floaters.push(makeFloater("sveta", { hp: 24, sacred: true, spit: 0, vx: -120, r: 28 }));
      if (id === "tolik") floaters.push(makeFloater("tolik", { hp: 8, gift: "booze", spit: 2.3, vx: 125, r: 28 }));
      if (id === "pharm") floaters.push(makeFloater("lyudmila", { hp: 8, gift: "booze", spit: 2.6, vx: -115, r: 28 }));
      if (id === "fsb") {
        floaters.push(makeFloater("leva", { hp: 8, bottle: true, spit: 5, x: 70, vx: 90, t: 0, r: 30 }));
        floaters.push(makeFloater("nitka", { hp: 8, bottle: true, spit: 5, x: 180, vx: -100, t: 1.7, r: 30 }));
        floaters.push(makeFloater("bamsi", { hp: 8, bottle: true, spit: 5, x: 290, vx: 80, t: 3.3, r: 30 }));
      }
    }
    // Сколько летающих ещё живы. Пока обязательный жив, уровень не закрыт.
    function floatersLeft() {
      var n = 0, i;
      for (i = 0; i < floaters.length; i++) if (floaters[i].hp > 0) n += 1;
      return n;
    }
    // Жив ли тот, кого нельзя оставить: лысый, Светка, тарелка. Зовётся отсюда.
    function mustLeft() {
      var i;
      for (i = 0; i < floaters.length; i++) if (floaters[i].must && floaters[i].hp > 0) return true;
      return false;
    }
    // Чистая серия сорвана потерей жизни. Зовётся отсюда.
    function noteDeath() {
      try {
        if (localStorage.getItem("yurec-ark-clean") === "run") localStorage.setItem("yurec-ark-clean", "dead");
      } catch (e) {}
    }
    // Старт чистой серии с квартиры. Прыжок «следующий уровень» серию не рвёт.
    function cleanBegin(id) {
      if (chainHop) { chainHop = false; return; }
      try {
        if (id === "flat") localStorage.setItem("yurec-ark-clean", "run");
        else localStorage.setItem("yurec-ark-clean", "");
      } catch (e) {}
    }
    // Вся цепочка без потери жизни. Пишет флаг и пингует ачивки. Зовётся отсюда.
    function cleanChampion() {
      try {
        if (localStorage.getItem("yurec-ark-clean") === "run") {
          localStorage.setItem("yurec-ark-clean", "1");
          if (typeof evaluateAchievements === "function") evaluateAchievements();
        }
      } catch (e) {}
    }
    // Текст урока этого уровня. Зовётся перед стартом, если урок ещё не закрыт.
    function coachHtml(id) {
      var d = LEVELS[id] || LEVELS.flat;
      var spec = {
        flat: "Квартира на Шотмана. Стен нет, есть кирпичи. Здесь учатся бить и ловить кубики. Босса нет. Юрец орёт сам, пока не вынесешь всю кладку.",
        olimp: "Лысый летает сверху и ничего не кидает. Не стреляет и не плюётся. Пока он жив, смена не закрыта: выбей отделы и его самого. Сбил Лысого — из него падают пять жизней.",
        maxi: "Светлана летает сверху. Это богиня Максидома, и здоровья у неё втрое больше. Водка и щит руками держат её, пока щит горит. Подобрал водку — она садится в стеклянный купол, как пилот, и сидит там, пока водка не кончилась. Шар в богиню — она кричит, что Юрец будет наказан. Убьёшь её — всё поле взрывается, и уровень проигран.",
        yard: "НЛО кидает красные гранаты раз в 3–4 секунды, не чаще. Граната в ракетку — взрыв, минус жизнь и звёздочки в глазах на 5 секунд: следующий такой удар не берёт. Пролетела мимо — ничего, жизнь цела. Уворачивайся, не лови. Сбил тарелку — из неё падает водка на обычные пятнадцать секунд.",
        boss: "Ящер плюётся яйцами в цветы Зинаиды. Яйцо надо поймать: каждое мимо она считает за оскорбление, и бак забирает жизнь. Панцирь отрастает. Бей в морду.",
        tolik: "Толик сверху плюётся очками. Каждый плевок от 10 до 200, каждый раз по-разному. Поднял ракеткой — очки в копилку. Мимо — ничего страшного. Сбил Толика — водка включается до конца уровня и больше не кончается.",
        pharm: "Людмила Ивановна сыпет бумажки с очками, тоже от 10 до 200. Пользы в них нет, только счёт выше. В кубах спрятаны жизни — копи их перед камерой. Сбил её — бумажки кончатся, и из неё выпадут пять жизней.",
        fsb: "Сверху трое, у каждого своё лицо: Лёва, Нитка и Бамси. Раз в пять секунд кто-то кидает бутылку. Попала в ракетку — минус жизнь, и плашка пишет «Бутылка в Юрца!». Уворачивайся. Пока все трое живы, из камеры не выйти. Из кирпичей здесь часто падают водка, граната и лазер.",
        batya: "Батя кроет дробью пачками, но пауза между залпами 7–9 секунд, не две. Дробь в ракетку — минус жизнь. Водка ставит щит. С самого начала сверху летит кубик «Карлик»: ракетка уже, между дробинами проще проскочить.",
        kostya: "Финал, и кирпичей здесь примерно вдвое больше. Лазер уже в руке: жми «Огонь», луч снимает у Юрца половину здоровья. Юрец кидает бутылки раз в 6–8 секунд, не чаще. Попала в Костю — минус жизнь. Уровень не тикает, пока не нажмёшь кнопку внизу этого урока."
      };
      var yard = '<div class="ark-yard"><p class="ark-yard-h">Этот двор</p><p class="ark-teach">' +
        (spec[id] || d.sub) + "</p></div>";
      var rules = '<div class="ark-rules"><p class="av-man-h">Как играть</p>' +
        '<p class="ark-teach">Снизу харя — это ракетка. Палец водит её по низу поля. На подаче шарик прилип к харе. Тычок по полю, не по морде, запускает его. Жёлтые точки показывают, куда он полетит.</p>' +
        '<p class="ark-teach">Кирпич с полосками бьётся несколько раз. Золотой слиток шаром не берётся: блестит, букв на нём нет, это промах, не разбитие. Номер уровня — в своём кубике, рядом второй кубик с цветными сердечками, это жизни. Шарик улетел вниз — минус жизнь. Ноль жизней — поле взрывается, растворяется, и только потом финал захода.</p>' +
        '<p class="ark-teach">Кубики падают из кирпичей. Хорошие: тормоза, шире харя, жизнь, лазер, огонь, водка, фольга. Плохие: газ, карлик, клей, двойня. Лазер — кнопка «Огонь». Луч прошивает всё на пути, даже золото, и снимает у босса половину здоровья. Граната, дробь и бутылка в ракетку — взрыв и минус жизнь. Если ещё жив, пять секунд звёздочки в глазах: такой удар не берёт. Шарик вниз это не закрывает.</p>' +
        '<p class="ark-teach">Если тридцать секунд шарик не попадает в обычный кирпич, с неба один раз падают клей и лазер, и двор говорит, что шлёт дары. Золото время не обнуляет. За уровень таких даров не больше двух. «Пауза» справа. Кнопка «Назад» сначала ставит паузу.</p></div>';
      return '<p class="av-dos">C:\\SHOTMAN> урок</p>' +
        "<h3>" + d.label + "</h3>" +
        yard +
        rules +
        '<p class="av-man-foot">Сначала «Этот двор», потом общие правила. Кнопка ниже: уровень не идёт, пока её не нажмёшь.</p>' +
        '<button type="button" class="av-coach-go">Понял, подавай</button>';
    }
    // Показывает урок поверх поля и не даёт шару лететь, пока игрок не нажмёт «понял».
    function openCoach(id) {
      coachOn = true;
      coachEl.innerHTML = coachHtml(id);
      coachEl.hidden = false;
      try { coachEl.scrollTop = 0; } catch (e) {}
      paused = true;
      syncPause();
      var go = coachEl.querySelector(".av-coach-go");
      if (go) go.addEventListener("click", function () {
        coachOn = false;
        coachEl.hidden = true;
        try {
          localStorage.setItem("yurec-ark-lesson", "1");
          localStorage.setItem("yurec-learn-done-ark", "1");
          if (typeof evaluateAchievements === "function") evaluateAchievements();
        } catch (e) {}
        paused = false;
        last = 0;
        matchAt = Date.now();
        if (boss) boss.t = 0;
        syncPause();
        syncKit();
        draw();
      });
    }
    var GODDESS = [
      "Я богиня Максидома! Юрец будет наказан!",
      "Не бей богиню! Юрцу это отольётся!",
      "Я богиня, а ты шарик. Юрец ответит!"
    ];
    // Роняет капсулы «жизнь» из босса. Зовётся, когда его сбили и так задумано уровнем.
    function dropLifeCaps(f, n) {
      var k;
      for (k = 0; k < n; k++) {
        caps.push({
          x: clamp(f.x - 56 + k * 28, 36, W - 36),
          y: f.y + 8 + (k % 2) * 14,
          kind: "life",
          vy: 108 + k * 10
        });
      }
    }
    // Вспышка и осколки на всё поле. Зовётся в начале взрыва Максидома.
    function boomField(x, y) {
      boomX = x;
      boomY = y;
      addPart(x, y, "#ffe14a", 30, 1.8);
      addPart(x, y, "#ff2a6a", 24, 1.6);
      addPart(x, y, "#ff9a3a", 16, 1.4);
    }
    // Класс has-side, если на рейке виден лазер или набор Кости. Зовётся отсюда.
    function syncSide() {
      var live = phase === "play" || phase === "serve";
      var show = false;
      var kids, i;
      if (live && rail) {
        kids = rail.children;
        for (i = 0; i < kids.length; i++) if (!kids[i].hidden) show = true;
      }
      var was = host.classList.contains("has-side");
      host.classList.toggle("has-side", show);
      if (was !== show) {
        lastCssW = -1;
        requestAnimationFrame(function () { try { layout(); } catch (eSz) {} });
      }
    }
    // Показывает кнопки капсул только у Кости в serve или play и не во время урока. Зовётся отсюда.
    function syncKit() {
      var live = levelId === "kostya" && !coachOn && (phase === "play" || phase === "serve");
      kitEl.hidden = !live;
      syncSide();
    }
    // Запускает гибель поля: boom, потом dissolve и finale. Повторно не вооружается. Зовётся отсюда.
    function armOutro(x, y, cause, line) {
      if (phase === "boom" || phase === "dissolve" || phase === "finale" || phase === "salute" || phase === "over") return;
      if (cause) loseCause = cause;
      phase = "boom";
      boomT = 3;
      dissolveT = 1.15;
      finaleT = 1.6;
      boomX = x;
      boomY = y;
      boomQueue = [];
      var i;
      for (i = 0; i < bricks.length; i++) if (bricks[i].alive) boomQueue.push(bricks[i]);
      balls = [];
      boomField(x, y);
      say(line, 3.2);
      beep(70, 0.22, 0.08);
      buzz([80, 40, 80], true);
      kitEl.hidden = true;
      paused = false;
      last = 0;
    }
    // Светка мертва — поле взрывается, уровень проигран. Это не обычная победа. Зовётся отсюда.
    function armSvetaBoom(x, y) {
      armOutro(x, y, "sveta", "Светлана мертва. Поле взрывается.");
    }
    // Босс добит. С тарелки падает водка, Светка взрывает поле, остальные зовут armWin. Зовётся отсюда.
    function onBossDead() {
      if (!boss || boss._dead) return;
      boss._dead = true;
      boss.hp = 0;
      if (boss.kind === "ufo") {
        caps.push({ x: clamp(boss.x, 40, W - 40), y: boss.y + 18, kind: "vodka", vy: 140 });
        if (breakableLeft() <= 0) {
          ufoDropWin = true;
          say("НЛО сбито. Лови водку — и двор закрыт.", 3.2);
          return;
        }
        say("НЛО сбито. С него водка. Добей кирпичи.", 3.2);
        return;
      }
      armWin();
    }
    // Салют победы на несколько секунд, затем finish. Шар уже снят. Зовётся отсюда.
    function armWin() {
      if (phase === "boom" || phase === "dissolve" || phase === "finale" || phase === "salute" || phase === "over") return;
      phase = "salute";
      saluteT = 3.2;
      balls = [];
      enemies = [];
      paused = false;
      last = 0;
      kitEl.hidden = true;
      say("Уровень пройден!", 3.2);
      beep(740, 0.14, 0.06);
      var k, col;
      var cols = ["#ffe14a", "#ff4d6d", "#7cff6b", "#fff", "#7ec8e3", "#ff9a3a"];
      for (k = 0; k < 6; k++) {
        col = cols[k % cols.length];
        addPart(36 + Math.random() * (W - 72), 28 + Math.random() * 200, col, 16, 1.5);
      }
    }
    // Урон летающему. Святая Светка под водкой не берётся. Ноль жизней — смерть или взрыв.
    function hurtFloater(f, dmg) {
      if (!f || f.hp <= 0) return;
      if (f.sacred && (vodkaEver || vodkaT > 0)) {
        say("Я богиня! Щит держит. Юрец всё равно будет наказан!", 2.8);
        beep(180, 0.06, 0.04);
        return;
      }
      f.hp -= dmg;
      if (f.hp < 0) f.hp = 0;
      addPart(f.x, f.y, "#ff7ab0", 8);
      var nm = FLO_NAME[f.kind] || "Босс";
      if (f.hp <= 0) {
        if (f.sacred) {
          armSvetaBoom(f.x, f.y);
          return;
        }
        if (f.kind === "tolik") {
          vodkaEver = true;
          vodkaT = Math.max(vodkaT, 1);
          say("Толик сбит. Водка до конца уровня. Щит не кончается.", 3.4);
        } else if (f.kind === "lyudmila") {
          dropLifeCaps(f, 5);
          say("Людмила сыпет пять жизней!", 3.2);
        } else if (f.kind === "lysy") {
          dropLifeCaps(f, 5);
          if (breakableLeft() <= 0) armWin();
          else say("Лысый сбит. Пять жизней. Добей отделы.", 3);
        } else if (f.bottle) {
          if (floatersLeft() <= 0) {
            say("Камера пустая. Все трое на полу.", 3);
            armWin();
          } else say(nm + " сбит. Осталось " + floatersLeft() + ".", 2.6);
        } else if (f.must) {
          if (breakableLeft() <= 0) armWin();
          else say(nm + " свалил. Добей отделы.", 2.8);
        } else if (f.gift) say(nm + " сбит. Бонусы больше не падают.", 3);
        else say(nm + " сбит.");
        beep(220, 0.1, 0.05);
        return;
      }
      if (f.sacred) {
        say(pick(GODDESS), 2.8);
        beep(160, 0.07, 0.04);
        return;
      }
      say(nm + ": ещё " + f.hp + ".", 2);
      beep(140, 0.06, 0.04);
    }
    // Двигает летающих, их плевки и регенерацию панциря. Зовётся из step.
    function stepFloaters(dt) {
      var i, f, lines;
      for (i = 0; i < floaters.length; i++) {
        f = floaters[i];
        if (f.hp <= 0) continue;
        if (f.ballCd > 0) f.ballCd -= dt;
        f.t += dt;
        if (freeze <= 0) {
          f.x += f.vx * dt;
          if (f.x < 40 || f.x > W - 40) f.vx *= -1;
          f.y = 46 + Math.sin(f.t * 1.6 + i) * 8;
        }
        if (f.spitEvery > 0 && freeze <= 0 && f.t >= f.spitEvery && (phase === "play" || phase === "serve")) {
          f.t = 0;
          if (f.bottle) {
            enemies.push({ x: f.x, y: f.y + f.r, vx: (paddle.x - f.x) * 0.35, fall: 210, r: 6, kind: "bottle", from: f.kind });
            if (bannerT < 0.35) say((FLO_NAME[f.kind] || "Босс") + " кидает бутылку!");
            beep(150, 0.06, 0.04);
          } else if (f.gift) {
            enemies.push({ x: f.x, y: f.y + f.r, vx: (Math.random() - 0.5) * 40, fall: 160, r: 16, kind: "bonus", pts: randInt(10, 200) });
          }
        }
        if (f.quoteT == null) f.quoteT = 6 + i * 2;
        f.quoteT -= dt;
        if (f.quoteT <= 0) {
          f.quoteT = 9 + Math.random() * 2;
          lines = FLO_LINES[f.kind];
          if (lines && lines.length && bannerT < 0.4) say(lines[f.quoteI++ % lines.length], 2.4);
        }
      }
    }

    // Новый заход в уровень. keep не стирает снимок и не рвёт чистую серию — так прыгают дальше.
    function startLevel(id, keep) {
      if (!keep) {
        clearSnap();
        cleanBegin(id);
        dirty = !!pendingVodka;
      }
      unlockAudio();
      levelId = id;
      cfg = Object.assign({}, LEVELS[id]);
      var pitied = false;
      try {
        var slipBag = JSON.parse(localStorage.getItem("yurec-ark-stats") || "{}") || {};
        var rowP = slipBag[id] || {};
        if ((rowP.slip || 0) >= 3 && (rowP.heat || 0) < 3) {
          pitied = true;
          cfg.speed = Math.round((cfg.speed || 320) * 0.88);
          cfg.paddleW = Math.round((cfg.paddleW || 88) * 1.12);
        }
      } catch (ePity) {}
      lives = (id === "boss" || id === "batya" || id === "kostya") ? Math.max(1, lives || 3) : (cfg.lives || 3);
      if ((id === "boss" || id === "batya" || id === "kostya") && lives < 1) lives = 3;
      score = score || 0;
      laserShots = id === "kostya" ? 1 : 0;
      glue = false;
      glueT = 0;
      fireball = 0;
      freeze = 0;
      vodkaT = (!keep && pendingVodka) ? 15 : (keep ? vodkaT : 0);
      if (!keep) pendingVodka = false;
      if (!keep) vodkaEver = false;
      mercyT = keep ? mercyT : 0;
      dryT = keep ? dryT : 0;
      skyAidN = keep ? skyAidN : 0;
      if (!keep) { giftT = 0; giftLine = ""; }
      ufoDropWin = false;
      ufoTold = false;
      loseCause = keep ? loseCause : "";
      facePop = 0;
      rainT = 0;
      rainN = -1;
      goldTold = false;
      paddle.w = cfg.paddleW || 88;
      paddle.h = 48;
      paddle.y = H - 58;
      paddle.fly = 0;
      paddle.x = W / 2;
      caps = [];
      enemies = [];
      lasers = [];
      particles = [];
      helpers = [];
      helpFlags = { lysy: false, ufo: false, batya: false };
      boss = null;
      floaters = [];
      buildBricks(cfg.rows);
      if (id === "maxi") {
        enemies.push({ x: 80, y: 300, vx: 70, r: 12, kind: "bat" });
        enemies.push({ x: 260, y: 340, vx: -80, r: 12, kind: "bat" });
      }
      if (id === "yard") {
        boss = { x: W / 2, y: 50, vx: 130, r: 28, hp: 12, max: 12, t: 0, kind: "ufo", spit: 3 + Math.random() };
      }
      if (id === "boss") {
        boss = { x: W / 2, y: 62, vx: 150, r: 36, hp: 22, max: 22, t: 0, kind: "lizard", spit: 2.0, regen: 0 };
      }
      if (id === "batya") {
        boss = { x: W / 2, y: 58, vx: 155, r: 34, hp: 26, max: 26, t: 0, kind: "batya", spit: randInt(7, 9) };
        if (!keep) caps.push({ x: W * 0.5, y: 34, kind: "shrink", vy: 115 });
      }
      if (id === "kostya") {
        boss = { x: W / 2, y: 56, vx: 110, r: 36, hp: 16, max: 16, t: 0, kind: "yurec", spit: randInt(6, 8) };
      }
      if (pitied && boss) {
        boss.max = Math.max(4, Math.round((boss.max || boss.hp) * 0.9));
        boss.hp = boss.max;
      }
      spawnFloaters(id);
      boomT = 0;
      dissolveT = 0;
      finaleT = 0;
      boomQueue = [];
      matchAt = Date.now();
      quipT = 8;
      menu.hidden = true;
      end.hidden = true;
      manual.hidden = true;
      cheatModal.hidden = true;
      hud.hidden = false;
      resetServe();
      phase = "serve";
      paused = false;
      syncPause();
      if (!keep) {
        var openLine = cfg.label;
        if (vodkaT > 0 && id === "maxi") openLine = "ВОДКА! Светлана в куполе. Щит " + Math.round(vodkaT) + " с.";
        else if (vodkaT > 0) openLine = "ВОДКА! Щит " + Math.round(vodkaT) + " с. Мяч не падает.";
        if (pitied) openLine = "Двор сжалился. Шарик чуть тише, ракетка чуть шире. " + openLine;
        say(openLine, pitied || vodkaT > 0 ? 4.6 : 2.4);
        saveSnap();
        if (!arkLearnOff()) openCoach(id);
      }
      syncKit();
      if (!raf) loop(0);
    }
    // Поднимает недоигранный уровень. Меню само не открывает. Зовётся отсюда.
    function resumeSnap(s) {
      if (!s) return;
      startLevel(s.id, true);
      score = s.score || 0;
      lives = s.lives == null ? lives : s.lives;
      paddle.x = s.px || paddle.x;
      if (s.pw) paddle.w = s.pw;
      if (s.balls && s.balls.length) {
        balls = s.balls.map(function (b) {
          var nb = makeBall(b.x, b.y, b.vx, b.vy);
          nb.stuck = !!b.stuck;
          return nb;
        });
      }
      if (s.bricks && s.bricks.length) bricks = s.bricks;
      boss = s.boss || null;
      if (s.floaters && s.floaters.length) floaters = s.floaters;
      laserShots = s.laserShots || 0;
      glue = !!s.glue; glueT = s.glueT || 0;
      fireball = s.fireball || 0; freeze = s.freeze || 0;
      vodkaT = s.vodkaT || 0; vodkaEver = !!s.vodkaEver; magnet = s.magnet || 0;
      mercyT = s.mercyT || 0;
      dryT = s.dryT || 0; skyAidN = s.skyAidN || 0;
      serveStuck = !!s.serveStuck;
      if (s.helpFlags) helpFlags = s.helpFlags;
      matchAt = s.matchAt || Date.now();
      phase = s.phase === "serve" ? "serve" : "play";
      paused = true;
      if (s.dirty) dirty = true;
      paintHud();
      syncPause();
      last = 0;
      if (!raf) raf = requestAnimationFrame(loop);
      draw();
      saveSnap();
    }

    // Плюс победа в цепочке. Грязный щит сюда не попадает — это решает finish. Зовётся отсюда.
    function saveWin() {
      try {
        var raw = JSON.parse(localStorage.getItem("yurec-ark-wins") || "{}");
        raw[levelId] = (raw[levelId] || 0) + 1;
        localStorage.setItem("yurec-ark-wins", JSON.stringify(raw));
        var st = JSON.parse(localStorage.getItem("yurec-ark-stats") || "{}");
        var row = st[levelId] || emptyRow();
        row.w = (row.w || 0) + 1;
        row.slip = 0;
        row.heat = (row.heat || 0) + 1;
        var took = Date.now() - matchAt;
        if (row.best == null || took < row.best) row.best = took;
        if (row.hi == null || score > row.hi) row.hi = score;
        st[levelId] = row;
        localStorage.setItem("yurec-ark-stats", JSON.stringify(st));
        window.dispatchEvent(new Event("yurec-ark-wins"));
      } catch (e) {}
    }
    // Плюс слив в статистике уровня. Зовётся отсюда.
    function saveLose() {
      try {
        var st = JSON.parse(localStorage.getItem("yurec-ark-stats") || "{}");
        var row = st[levelId] || emptyRow();
        row.l = (row.l || 0) + 1;
        row.slip = (row.slip || 0) + 1;
        row.heat = 0;
        if (row.hi == null || score > row.hi) row.hi = score;
        st[levelId] = row;
        localStorage.setItem("yurec-ark-stats", JSON.stringify(st));
        window.dispatchEvent(new Event("yurec-ark-wins"));
      } catch (e) {}
    }

    // Салют в момент победы. Зовётся из finish.
    function burstWin() {
      try {
        var old = document.getElementById("fw-dom");
        if (old && old.parentNode) old.parentNode.removeChild(old);
        var rootEl = document.createElement("div");
        rootEl.id = "fw-dom";
        rootEl.setAttribute("aria-hidden", "true");
        rootEl.style.cssText = "position:fixed;inset:0;z-index:120;pointer-events:none;overflow:hidden;";
        var colors = ["#e8c547", "#f4e4a1", "#ff6b4a", "#ffffff", "#c43b6e", "#8a9a4a"];
        var burst, i, a, dist, s, color, cx, cy;
        for (burst = 0; burst < 6; burst++) {
          cx = 16 + Math.random() * 68;
          cy = 14 + Math.random() * 36;
          color = colors[burst % colors.length];
          for (i = 0; i < 8; i++) {
            a = (Math.PI * 2 * i) / 8 + Math.random() * 0.2;
            dist = 4 + Math.random() * 7;
            s = document.createElement("span");
            s.className = "fw-spark";
            s.style.left = (cx + Math.cos(a) * dist) + "%";
            s.style.top = (cy + Math.sin(a) * dist * 0.55) + "%";
            s.style.background = color;
            s.style.animationDelay = burst * 140 + "ms";
            rootEl.appendChild(s);
          }
        }
        document.body.appendChild(rootEl);
        setTimeout(function () {
          if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
        }, 2800);
      } catch (e) {}
    }

    // Гасит уровень и снова показывает список дворов. Зовётся отсюда.
    function goMenu() {
      phase = "menu";
      menu.hidden = false;
      end.hidden = true;
      hud.hidden = true;
      syncPause();
      shotBtn.hidden = true;
      syncKit();
      paintDiffs();
    }

    // Фаза over. Своя таблица: победа или достойный счёт предлагают имя.
    // Финал без следующего уровня спрашивает «как тебя записать». Имя идёт в свою десятку.
    function finish(won) {
      if (phase === "over" || phase === "menu") return;
      phase = "over";
      clearSnap();
      syncPause();
      shotBtn.hidden = true;
      syncKit();
      if (won) {
        saveWin();
        if (levelId === "kostya") cleanChampion();
        burstWin();
        say("ПОБЕДА! " + pickQuote(levelId), 3);
      } else {
        saveLose();
        if (loseCause === "sveta") say("Светлана мертва. Поле взорвалось.", 3.2);
        else say("Шарик в помойку. " + pickQuote(levelId), 3);
      }
      var next = NEXT_NAME[levelId];
      var winTitle = "Кирпичи сыплются!";
      var winLead = "Уровень закрыт. " + cfg.label + ".";
      if (levelId === "boss") { winTitle = "Ящер в баке!"; winLead = "Салют. Юрец — легенда Шотмана."; }
      if (levelId === "batya") { winTitle = "Дробовик затих!"; winLead = "Батя убрал ствол. Юрец цел. Пока."; }
      if (levelId === "kostya") { winTitle = "Юрец — легенда!"; winLead = "Костя — читер. Лысый, НЛО и Батя прикрывали. Тщетно. Юрец всё равно легенда Шотмана."; }
      var loseLead = "Ракетки кончились. Совок победил на этот раз.";
      if (loseCause === "sveta") loseLead = "Богиню убили. Максидом взорвал всё поле.";
      var html = "<h3>" + (won ? winTitle : "Проиграл двор") + "</h3>";
      html += '<p class="av-lead">' + (won ? winLead : loseLead) + " Очки: " + score + ".</p>";
      if (dirty) html += '<p class="av-fair">Этот заход нечестный. Щит включали руками. На победы и рекорды это не влияет.</p>';
      var offerHall = hallFits(score) || !!won;
      if (offerHall) {
        var hallAsk = (won && !next) ? "Финал. Как тебя записать?" : "В таблицу. Как подписать?";
        html += '<form class="av-hall-ask"><p class="av-lead">' + hallAsk + '</p>' +
          '<input class="av-cheat-in av-hall-name" maxlength="16" value="' + hallEsc(hallNick()) + '" />' +
          '<button type="submit" class="av-next">Вписать</button></form>';
      }
      html += '<div class="ark-end-btns">';
      if (dirty) {
        html += '<button type="button" class="av-again">Переиграть уровень</button>';
        if (won && next) html += '<button type="button" class="av-next av-level-next">Продолжить</button>';
        else html += '<button type="button" class="av-next av-fair-go">Продолжить</button>';
      } else {
        if (won && next) html += '<button type="button" class="av-next av-level-next">Следующий уровень</button>';
        if (!won) html += '<button type="button" class="av-again">Сыграть ещё раз</button>';
      }
      html += '<button type="button" class="av-info av-hall-end">Таблица рекордов</button>';
      html += '<button type="button" class="av-menu-btn">Выйти из игры</button>';
      html += "</div>";
      end.innerHTML = html;
      end.hidden = false;
      if (won && next) {
        end.querySelector(".av-level-next").onclick = function () {
          chainHop = true;
          startLevel(CHAIN[CHAIN.indexOf(levelId) + 1]);
        };
      }
      var againBtn = end.querySelector(".av-again");
      if (againBtn) againBtn.onclick = function () { startLevel(levelId); };
      var fairGo = end.querySelector(".av-fair-go");
      if (fairGo) fairGo.onclick = function () { goMenu(); };
      end.querySelector(".av-menu-btn").onclick = function () { goMenu(); };
      var hallEnd = end.querySelector(".av-hall-end");
      if (hallEnd) hallEnd.onclick = function () { openHall(); };
      var hallForm = end.querySelector(".av-hall-ask");
      if (hallForm) {
        var pts = score;
        var line = score + " · " + (cfg.label || "") + " · " + (won ? "победа" : "слив");
        hallForm.onsubmit = function (e) {
          e.preventDefault();
          var inp = hallForm.querySelector(".av-hall-name");
          var nick = inp && inp.value;
          if (hallFits(pts)) {
            hallPush(nick, pts, line);
            hallForm.outerHTML = '<p class="av-lead">Записано. Смотри в таблице с меню.</p>';
          } else {
            var remembered = String(nick || "Юрец").replace(/^\s+|\s+$/g, "").slice(0, 16) || "Юрец";
            try { localStorage.setItem("yurec-hall-name", remembered); } catch (e2) {}
            hallForm.outerHTML = '<p class="av-lead">Имя запомнил: ' + hallEsc(remembered) + '. Для десятки очков мало.</p>';
          }
        };
      }
    }

    // Тратит заряд лазера и бьёт вверх по кирпичу или боссу.
    function fireLaser() {
      if (laserShots <= 0) return;
      if (phase !== "play" && phase !== "serve") return;
      laserShots -= 1;
      lasers.push({ x: paddle.x, y: paddle.y - 8, vy: -920, t: 0.85, id: Date.now() + Math.random() });
      beep(980, 0.1, 0.05);
      buzz(20);
      paintHud();
    }
    // Прямоугольник кнопки «лазер» над ракеткой. Зовётся отсюда.
    function laserBtnRect() {
      var bw = 136, bh = 44;
      var y = paddle.y - paddle.h - 86;
      y = clamp(y, 92, H - 170);
      return { x: clamp(paddle.x - bw / 2, 6, W - bw - 6), y: y, w: bw, h: bh };
    }
    // Есть ли заряд и идёт ли ещё serve или play.
    function laserArmed() {
      return laserShots > 0 && (phase === "play" || phase === "serve");
    }
    // Попал ли тычок в кнопку лазера. Зовётся из onDown раньше движения ракетки.
    function hitLaserBtn(x, y) {
      if (!laserArmed()) return false;
      var r = laserBtnRect();
      return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
    }
    // Игрек у ракетки: это водить её, а не отдавать подачу.
    function inPaddleZone(y) {
      return y >= paddle.y - 14;
    }

    // Ракетка взяла капсулу. Эффект сразу: клей, газ, жизнь, водка, лазер и остальные. Зовётся отсюда.
    function catchCap(kind) {
      var meta = CAP_META[kind] || {};
      var dur = meta.dur || 0;
      if (kind === "glue") { glue = true; glueT = dur || 60; say("КЛЕЙ на " + Math.round(glueT) + " с. Кидай, когда готов."); }
      else if (kind === "fast") {
        balls.forEach(function (b) { b.vx *= 1.28; b.vy *= 1.28; });
        say("ГАЗ! Шарик звереет.");
      } else if (kind === "slow") {
        balls.forEach(function (b) { b.vx *= 0.72; b.vy *= 0.72; });
        say("ТОРМОЗ. Передышка.");
      } else if (kind === "fly") { paddle.fly = dur || 10; say("ТОРПЕДА! " + Math.round(paddle.fly) + " с. Ракетка летает."); }
      else if (kind === "split") {
        if (balls[0]) {
          balls.push(makeBall(balls[0].x, balls[0].y, -balls[0].vx || -120, balls[0].vy || -200));
        }
        say("ДВОЙНЯ! Как помойка.");
      } else if (kind === "grow") { paddle.w = clamp(paddle.w + 16, 52, 120); say("КАБАН. Шире двор."); }
      else if (kind === "shrink") { paddle.w = clamp(paddle.w - 16, 52, 120); say("КАРЛИК. Лови кромкой."); }
      else if (kind === "life") { lives += 1; say("ЖИЗНЬ! Ещё ракетка."); paintHud(); }
      else if (kind === "laser") { laserShots += 1; say("ЛАЗЕР! Прицел горит. Жми ОГОНЬ над харей."); paintHud(); }
      else if (kind === "through") { fireball = dur || 8; say("ОГОНЬ! " + Math.round(fireball) + " с. Шарик жрёт кирпичи."); }
      else if (kind === "bomb") {
        var row = bricks.filter(function (br) { return br.alive && Math.abs(br.y - paddle.y) > 40; });
        var targetY = 0, counts = {};
        bricks.forEach(function (br) {
          if (!br.alive) return;
          counts[br.r] = (counts[br.r] || 0) + 1;
        });
        var best = 0, rk;
        for (rk in counts) if (counts[rk] >= best) { best = counts[rk]; targetY = Number(rk); }
        bricks.forEach(function (br) {
          if (br.alive && !br.gold && br.r === targetY) { br.hp = 1; hitBrick(br); }
        });
        say("ГРАНАТА! Ряд снёс, как стену в хрущёвке.");
      } else if (kind === "vodka") {
        vodkaT = dur || 15;
        if (levelId === "maxi") say("ВОДКА! Светлана в куполе. Щит " + Math.round(vodkaT) + " с.");
        else say("ВОДКА! Щит " + Math.round(vodkaT) + " с. Мяч не падает.");
      }
      else if (kind === "triple") {
        var src = balls[0] || makeBall(paddle.x, paddle.y - 14, 0, -cfg.speed);
        balls.push(makeBall(src.x, src.y, -180, -Math.abs(src.vy || cfg.speed)));
        balls.push(makeBall(src.x, src.y, 180, -Math.abs(src.vy || cfg.speed)));
        say("ТРОЙНЯ! Как после «Путинки».");
      } else if (kind === "foil") { freeze = Math.max(freeze, dur || 6); say("ФОЛЬГА! " + Math.round(freeze) + " с. Все встали колом."); }
      else if (kind === "clean") {
        bricks.forEach(function (br) {
          if (br.alive && !br.gold) { br.hp = 1; hitBrick(br); }
        });
        say("ДОБИЛ! Остаток сгорел.", 3.5);
      }
      beep(420, 0.1, 0.05);
      buzz(18);
    }

    // Подарок с неба, когда кирпичей осталось мало или долго нет попадания в обычный. Зовётся отсюда.
    function dropSkyAid() {
      if (skyAidN >= 2 || phase !== "play") return;
      skyAidN += 1;
      dryT = 0;
      caps.push({ x: W * 0.34, y: 30, kind: "glue", vy: 105 });
      caps.push({ x: W * 0.66, y: 30, kind: "laser", vy: 105 });
      giftLine = skyAidN >= 2 ? "Двор шлёт дары с небес. Второй и последний раз." : "Двор шлёт дары с небес.";
      giftT = 4.8;
      say(giftLine, 4.8);
    }
    // Удар по кирпичу. Золото голыми руками не берётся, лазер и огонь — да.
    function hitBrick(br, force) {
      if (!br.alive) return;
      if (br.gold && !force) {
        beep(140, 0.04, 0.03);
        if (!goldTold && giftT <= 0) {
          goldTold = true;
          say("Золотой слиток не ломается. Ищи щель. Лазер его прошивает.");
        }
        return;
      }
      dryT = 0;
      if (br.gold && force) {
        br.gold = false;
        br.hp = 1;
      }
      br.hp -= 1;
      addPart(br.x + br.w / 2, br.y + br.h / 2, cfg.bg[2], 5);
      buzz(12);
      if (br.hp <= 0) {
        var wasLife = !!br.life;
        br.alive = false;
        score += 50;
        if (wasLife) {
          lives += 1;
          say("Таблетка! Ещё жизнь. ×" + lives, 2.4);
        }
        paintHud();
        facePop = 0.38;
        facePopX = br.x + br.w / 2;
        facePopY = br.y + br.h / 2;
        if (Math.random() < 0.28) say(pickQuote(levelId), 3.6);
        beep(660, 0.07, 0.05);
        var dropChance = levelId === "fsb" ? 0.58 : 0.16;
        if (Math.random() < dropChance) {
          var drop = Math.random() < 0.62 ? pick(CAP_BAD) : pick(CAP_GOOD);
          if (cfg.skin === "tolik") drop = Math.random() < 0.45 ? "vodka" : drop;
          if (cfg.skin === "pharm") drop = Math.random() < 0.55 ? "life" : drop;
          if (cfg.skin === "fsb") {
            var roll = Math.random();
            drop = roll < 0.38 ? "vodka" : roll < 0.7 ? "bomb" : roll < 0.94 ? "laser" : drop;
          }
          caps.push({
            x: br.x + br.w / 2,
            y: br.y + br.h,
            kind: drop,
            vy: 140
          });
        }
        if (levelId === "fsb") {
          if (floatersLeft() <= 0) armWin();
        } else if (levelId !== "boss" && levelId !== "yard" && levelId !== "batya" && levelId !== "kostya" && breakableLeft() <= 0) {
          if (mustLeft()) say("Лысый ещё летает. Добей его.", 2.6);
          else armWin();
        }
        if (levelId === "yard" && boss && boss.hp <= 0 && breakableLeft() <= 0) {
          var vodkaFly = false, vfi;
          for (vfi = 0; vfi < caps.length; vfi++) if (caps[vfi].kind === "vodka") vodkaFly = true;
          if (vodkaFly) ufoDropWin = true;
          else if (!ufoDropWin) armWin();
        }
      } else beep(300, 0.05, 0.04);
    }

    // Отскок от ракетки. Кромка уводит шар вбок, центр бьёт ровнее. Клей снова липит.
    function bouncePaddle(b) {
      b.sincePad = 0;
      var dx = (b.x - paddle.x) / (paddle.w * 0.5);
      dx = clamp(dx, -1, 1);
      var spd = Math.max(cfg.speed * 0.95, Math.hypot(b.vx, b.vy) || cfg.speed);
      var cap = cfg.cap || 1.42;
      spd = Math.min(spd * 1.02, cfg.speed * cap);
      var maxAng = Math.PI * 0.32;
      var ang = dx * maxAng;
      b.vx = Math.sin(ang) * spd;
      b.vy = -Math.cos(ang) * spd;
      if (glue && glueT > 0) {
        b.stuck = true;
        b.vx = 0; b.vy = 0;
        phase = "serve";
        serveStuck = true;
      }
      beep(180, 0.05, 0.04);
      buzz(8);
    }

    // Кадр физики: шар, кирпичи, боссы, капсулы, взрыв и салют. Паузу не крутит. Зовётся отсюда.
    function step(dt) {
      if (phase === "over" || phase === "menu") return;
      if (phase === "boom") {
        boomT -= dt;
        var burst = 0;
        var room = Math.max(0.25, boomT);
        var per = Math.max(2, Math.ceil((boomQueue.length || 1) * dt / room));
        var brk;
        while (boomQueue.length && burst < per) {
          brk = boomQueue.pop();
          burst += 1;
          if (!brk || !brk.alive) continue;
          brk.alive = false;
          addPart(brk.x + brk.w / 2, brk.y + brk.h / 2, brickColor(brk), 8, 1.35);
          addPart(brk.x + brk.w / 2, brk.y + brk.h / 2, "#ffe14a", 3, 1.1);
        }
        if (boomT > 0.05) {
          addPart(boomX + (Math.random() - 0.5) * 200, boomY + (Math.random() - 0.5) * 90, Math.random() < 0.5 ? "#ff4d6d" : "#ffe14a", 4, 1.25);
        }
        var pi, pp;
        for (pi = particles.length - 1; pi >= 0; pi--) {
          pp = particles[pi];
          pp.t += dt;
          pp.x += pp.vx * dt;
          pp.y += pp.vy * dt;
          pp.vy += 180 * dt;
          if (pp.t > (pp.life || 0.45)) particles.splice(pi, 1);
        }
        if (boomT <= 0) {
          phase = "dissolve";
          dissolveT = 1.15;
          return;
        }
        return;
      }
      if (phase === "dissolve") {
        dissolveT -= dt;
        var di, dp;
        for (di = particles.length - 1; di >= 0; di--) {
          dp = particles[di];
          dp.t += dt;
          dp.x += dp.vx * dt;
          dp.y += dp.vy * dt;
          dp.vy += 140 * dt;
          if (dp.t > (dp.life || 0.45)) particles.splice(di, 1);
        }
        if (dissolveT <= 0) {
          phase = "finale";
          finaleT = 1.6;
        }
        return;
      }
      if (phase === "finale") {
        finaleT -= dt;
        if (finaleT <= 0) finish(false);
        return;
      }
      if (phase === "salute") {
        saluteT -= dt;
        if (Math.random() < 0.55) {
          var scols = ["#ffe14a", "#ff4d6d", "#7cff6b", "#fff", "#7ec8e3", "#ff9a3a"];
          addPart(24 + Math.random() * (W - 48), 20 + Math.random() * (H * 0.5), scols[Math.floor(Math.random() * scols.length)], 5, 1.15);
        }
        var si2, sp2;
        for (si2 = particles.length - 1; si2 >= 0; si2--) {
          sp2 = particles[si2];
          sp2.t += dt;
          sp2.x += sp2.vx * dt;
          sp2.y += sp2.vy * dt;
          sp2.vy += 90 * dt;
          if (sp2.t > (sp2.life || 0.45)) particles.splice(si2, 1);
        }
        if (saluteT <= 0) finish(true);
        return;
      }
      if (bannerT > 0) bannerT -= dt;
      if (phase === "play" || phase === "serve") {
        quipT -= dt;
        if (quipT <= 0) {
          quipT = 10 + Math.random() * 5;
          if (bannerT < 0.35) say(pick(YELL), 2.1);
        }
      }
      if (paddle.fly > 0) paddle.fly = Math.max(0, paddle.fly - dt);
      if (fireball > 0) fireball = Math.max(0, fireball - dt);
      if (freeze > 0) freeze = Math.max(0, freeze - dt);
      if (vodkaT > 0 && !vodkaEver) vodkaT = Math.max(0, vodkaT - dt);
      if (mercyT > 0) mercyT = Math.max(0, mercyT - dt);
      if (facePop > 0) facePop = Math.max(0, facePop - dt);
      if (glueT > 0) {
        glueT -= dt;
        if (glueT <= 0) {
          glueT = 0;
          glue = false;
          say("Клей высох.");
          if (phase === "serve" && balls.some(function (b) { return b.stuck; })) launch();
        }
      }

      var leftN = breakableLeft();
      var rainEvery = 0;
      if (phase === "play" && leftN > 0 && leftN <= 3 && levelId !== "boss" && levelId !== "batya" && levelId !== "kostya") {
        rainEvery = leftN === 1 ? 10 : leftN === 2 ? 15 : 20;
      }
      if (rainEvery) {
        if (rainN !== leftN) { rainN = leftN; rainT = 0; }
        rainT += dt;
        if (rainT >= rainEvery) {
          rainT = 0;
          var dropKind = "clean";
          if (leftN === 1) dropKind = Math.random() < 0.6 ? "clean" : pick(CAP_GOOD);
          else dropKind = Math.random() < 0.4 ? "clean" : pick(CAP_GOOD);
          caps.push({ x: 36 + Math.random() * (W - 72), y: 48, kind: dropKind, vy: 105 });
          say("С неба: " + ((CAP_META[dropKind] && CAP_META[dropKind].name) || dropKind) + ". Осталось " + leftN + ".", 3.5);
        }
      } else {
        rainT = 0;
        rainN = -1;
      }

      var wantX = pointerX;
      if (keys.l) wantX -= 420 * dt * 8;
      if (keys.r) wantX += 420 * dt * 8;
      paddle.x = clamp(lerp(paddle.x, wantX, 1 - Math.exp(-16 * dt)), paddle.w * 0.5, W - paddle.w * 0.5);
      if (paddle.fly > 0) {
        var wantY = pointerY;
        if (keys.u) wantY -= 280 * dt * 8;
        if (keys.d) wantY += 280 * dt * 8;
        paddle.y = clamp(lerp(paddle.y, wantY, 1 - Math.exp(-12 * dt)), 220, H - 28);
      } else {
        paddle.y = lerp(paddle.y, H - 58, 1 - Math.exp(-10 * dt));
      }

      var i, b, e, cap, L, br, j, nx, ny, h;
      for (i = enemies.length - 1; i >= 0; i--) {
        e = enemies[i];
        if (e.kind === "bonus") {
          e.x += (e.vx || 0) * dt;
          e.y += (e.fall || 160) * dt;
          if (Math.abs(e.x - paddle.x) < paddle.w * 0.5 + e.r && e.y > paddle.y - 8 && e.y < paddle.y + paddle.h) {
            enemies.splice(i, 1);
            score += e.pts || 80;
            paintHud();
            say("В копилку +" + (e.pts || 80) + "!");
            beep(520, 0.06, 0.04);
            continue;
          }
          if (e.y > H + 10) enemies.splice(i, 1);
          continue;
        }
        if (e.kind === "egg" || e.kind === "shot" || e.kind === "bottle" || e.kind === "grenade") {
          e.x += (e.vx || 0) * dt;
          e.y += (e.fall || 210) * dt;
          var hitPad = Math.abs(e.x - paddle.x) < paddle.w * 0.5 + e.r && e.y > paddle.y - 8 && e.y < paddle.y + paddle.h;
          if (e.kind === "shot" || e.kind === "bottle" || e.kind === "grenade") {
            if (hitPad) {
              enemies.splice(i, 1);
              if (e.cheat) {
                addPart(paddle.x, paddle.y - 8, "#e8c36a", 10);
                say("ЧИТЕР! Против Кости нет приёма.");
                beep(520, 0.09, 0.05);
                continue;
              }
              if (vodkaT > 0) {
                beep(240, 0.05, 0.04);
                say(e.kind === "grenade" ? "ЩИТ! Граната в водку." : (e.kind === "bottle" ? "ЩИТ! Бутылка в водку." : "ЩИТ! Дробь в водку."));
                continue;
              }
              if (mercyT > 0) {
                addPart(paddle.x, paddle.y - 6, "#fff6c0", 6, 0.35);
                beep(320, 0.04, 0.03);
                if (bannerT < 0.35) say("Звёздочки держат. Ещё " + Math.ceil(mercyT) + " с.");
                continue;
              }
              noteDeath();
              lives -= 1;
              paintHud();
              buzz([90, 40, 110, 40, 90], true);
              addPart(paddle.x, paddle.y, "#ffe14a", 18, 0.75);
              addPart(paddle.x, paddle.y, "#ff2a2a", 14, 0.7);
              addPart(paddle.x, paddle.y - 4, "#fff6c0", 12, 0.55);
              var wound = e.kind === "grenade" ? "Граната в харю" : (e.kind === "bottle" ? (levelId === "kostya" ? "Бутылка в Костю" : "Бутылка в Юрца") : (e.from === "lysy" ? "Лысый вмазал" : "Дробь"));
              if (lives <= 0) {
                armOutro(paddle.x, paddle.y, "", wound + "! Всё. Поле взрывается.");
                return;
              }
              mercyT = 5;
              say(wound + "! ×" + lives + ". Звёздочки 5 с. Передышка.");
              continue;
            }
            if (e.y > H + 8) { enemies.splice(i, 1); continue; }
            continue;
          }
          if (hitPad) {
            enemies.splice(i, 1);
            beep(320, 0.05, 0.04);
            continue;
          }
          if (e.y > H - 6) {
            var missX = e.x;
            enemies.splice(i, 1);
            if (vodkaT > 0) {
              beep(180, 0.04, 0.03);
              continue;
            }
            shatter(missX, H - 12);
            noteDeath();
            lives -= 1;
            paintHud();
            buzz([70, 40, 90], true);
            say("Яйцо в помойку. −жизнь. ×" + lives);
            if (lives <= 0) { armOutro(missX, paddle.y, "", "Яйцо в помойку. Поле взрывается."); return; }
            continue;
          }
          continue;
        }
        if (freeze > 0) continue;
        e.x += e.vx * dt;
        if (e.x < 20 || e.x > W - 20) e.vx *= -1;
        e.y += Math.sin((last || 0) * 0.004 + i) * 12 * dt;
      }
      if (boss && boss.hp > 0) {
        boss.t += dt;
        if (freeze <= 0) {
          boss.x += boss.vx * dt;
          if (boss.x < 46 || boss.x > W - 46) boss.vx *= -1;
        }
        var spitEvery = boss.spit || 2.2;
        if (boss.t > spitEvery) {
          boss.t = 0;
          if (boss.kind === "batya") {
            var nShot = randInt(2, 5);
            var k, t, spread = 36 + nShot * 18;
            for (k = 0; k < nShot; k++) {
              t = nShot === 1 ? 0 : (k / (nShot - 1) - 0.5) * 2;
              enemies.push({ x: boss.x, y: boss.y + boss.r, vx: t * spread, fall: 300 + Math.random() * 70, r: 5, kind: "shot" });
            }
            boss.spit = randInt(7, 9);
            say("БАБАХ! Дробь ×" + nShot + "!");
            beep(90, 0.12, 0.06);
            buzz(30, true);
          } else if (boss.kind === "yurec") {
            var nBot = randInt(1, 3);
            var kb;
            for (kb = 0; kb < nBot; kb++) {
              var aim = (paddle.x - boss.x) * 0.55 + (kb - (nBot - 1) / 2) * 46;
              enemies.push({ x: boss.x + (kb - (nBot - 1) / 2) * 8, y: boss.y + boss.r, vx: aim, fall: 220 + Math.random() * 70, r: 6, kind: "bottle" });
            }
            boss.spit = randInt(6, 8);
            say(nBot > 1 ? "Юрец швыряет бутылки!" : "Юрец швыряет бутылку!");
            beep(140, 0.09, 0.05);
            buzz(18, true);
          } else if (boss.kind === "ufo") {
            enemies.push({ x: boss.x, y: boss.y + boss.r, vx: (Math.random() - 0.5) * 70, fall: 230 + Math.random() * 50, r: 8, kind: "grenade" });
            boss.spit = 3 + Math.random();
            if (!ufoTold) {
              ufoTold = true;
              say("НЛО кидает гранату! Увернись!", 2.8);
            }
          } else {
            enemies.push({ x: boss.x, y: boss.y + boss.r, vx: 0, fall: 200 + Math.random() * 80, r: 9, kind: "egg" });
            say("Ящер плюётся!");
          }
        }
        if (boss.kind === "lizard") {
          boss.regen = (boss.regen || 0) + dt;
          if (boss.regen > 9) {
            boss.regen = 0;
            bricks.forEach(function (br) {
              if (br.shell && !br.alive) {
                br.alive = true;
                br.hp = br.max || 2;
              }
            });
            say("Панцирь отрос!");
          }
        }
      }

      if (levelId === "kostya" && phase === "play" && boss && boss.hp > 0) {
        var fightT = (Date.now() - matchAt) / 1000;
        if (!helpFlags.lysy && fightT >= 30) {
          helpFlags.lysy = true;
          helpers.push({ kind: "lysy", x: boss.x - 52, y: boss.y + 10, vx: -90, r: 20, t: 0, spit: 0, ghost: 0 });
          say("Лысый хер на подмогу Юрцу!", 3.2);
          beep(180, 0.1, 0.05);
        }
        if (!helpFlags.ufo && fightT >= 60) {
          helpFlags.ufo = true;
          helpers.push({ kind: "ufo", x: boss.x + 52, y: boss.y - 6, vx: 100, r: 22, t: 0, spit: 0, ghost: 0 });
          say("НЛО с Зинаидой! Тарелка над Юрцом!", 3.2);
          beep(260, 0.1, 0.05);
        }
        if (!helpFlags.batya && boss.hp <= Math.max(4, Math.ceil(boss.max * 0.28))) {
          helpFlags.batya = true;
          helpers.push({ kind: "batya", x: boss.x, y: boss.y + 18, vx: 70, r: 22, t: 0, spit: 0, ghost: 0 });
          say("Батя с дробовиком! Сын, держись!", 3.4);
          beep(90, 0.14, 0.06);
          buzz(40, true);
        }
      }
      var hi;
      for (hi = 0; hi < helpers.length; hi++) {
        h = helpers[hi];
        h.t += dt;
        if (h.ghost > 0) h.ghost -= dt;
        if (freeze <= 0) {
          h.x += h.vx * dt;
          var orbitL = boss && boss.hp > 0 ? Math.max(28, boss.x - 86) : 40;
          var orbitR = boss && boss.hp > 0 ? Math.min(W - 28, boss.x + 86) : W - 40;
          if (h.x < orbitL || h.x > orbitR || h.x < 28 || h.x > W - 28) h.vx *= -1;
          h.x = clamp(h.x, 28, W - 28);
          var hy = (boss && boss.hp > 0 ? boss.y : 56) + (h.kind === "ufo" ? -10 : 14);
          h.y = hy + Math.sin(h.t * 2.2 + hi) * 8;
        }
        h.spit += dt;
        var hEvery = h.kind === "batya" ? 2.6 : h.kind === "ufo" ? 3.1 : 2.7;
        if (h.spit > hEvery && (phase === "play" || phase === "serve")) {
          h.spit = 0;
          if (h.kind === "batya") {
            var hn = randInt(2, 5);
            var hk, ht, hspread = 34 + hn * 16;
            for (hk = 0; hk < hn; hk++) {
              ht = hn === 1 ? 0 : (hk / (hn - 1) - 0.5) * 2;
              enemies.push({ x: h.x, y: h.y + h.r, vx: ht * hspread + (paddle.x - h.x) * 0.15, fall: 280 + Math.random() * 60, r: 5, kind: "shot", cheat: true });
            }
            say("Батя кроет Костю! Дробь ×" + hn + " — и мимо, читер.");
            beep(90, 0.1, 0.05);
          } else if (h.kind === "ufo") {
            enemies.push({ x: h.x, y: h.y + h.r, vx: (paddle.x - h.x) * 0.2, fall: 190 + Math.random() * 70, r: 9, kind: "egg" });
            say("Зинаида сыпет с тарелки!");
          } else {
            enemies.push({ x: h.x, y: h.y + h.r, vx: (paddle.x - h.x) * 0.6, fall: 250 + Math.random() * 50, r: 6, kind: "shot", from: "lysy" });
            say("Лысый хер швыряет пропуск!");
            beep(160, 0.07, 0.04);
          }
        }
      }

      stepFloaters(dt);

      for (i = lasers.length - 1; i >= 0; i--) {
        L = lasers[i];
        var yFrom = L.y;
        L.y += L.vy * dt;
        L.t -= dt;
        var yTo = L.y;
        var yLo = Math.min(yFrom, yTo);
        var yHi = Math.max(yFrom, yTo);
        if (!L.hit) L.hit = {};
        for (j = 0; j < bricks.length; j++) {
          br = bricks[j];
          if (!br.alive) continue;
          if (L.hit["b" + j]) continue;
          if (L.x > br.x && L.x < br.x + br.w && yLo < br.y + br.h && yHi > br.y) {
            L.hit["b" + j] = 1;
            hitBrick(br, !!br.gold);
          }
        }
        if (boss && boss.hp > 0 && !L.hit.boss) {
          var by = Math.max(yLo, Math.min(yHi, boss.y));
          if (Math.hypot(L.x - boss.x, by - boss.y) < boss.r + 2) {
            L.hit.boss = 1;
            boss.hp -= Math.max(1, Math.ceil((boss.max || boss.hp) / 2));
            if (boss.hp < 0) boss.hp = 0;
            addPart(boss.x, boss.y, boss.kind === "ufo" ? "#9b6bff" : "#6a9a52", 10);
            say((boss.kind === "ufo" ? "В тарелку! " : boss.kind === "batya" ? "В батю! " : boss.kind === "yurec" ? "В Юрца! " : "В ящера! ") + boss.hp);
            if (boss.hp <= 0) onBossDead();
          }
        }
        var fi, fl, fy;
        for (fi = 0; fi < floaters.length; fi++) {
          fl = floaters[fi];
          if (!fl || fl.hp <= 0 || L.hit["f" + fi]) continue;
          fy = Math.max(yLo, Math.min(yHi, fl.y));
          if (Math.hypot(L.x - fl.x, fy - fl.y) < fl.r + 2) {
            L.hit["f" + fi] = 1;
            hurtFloater(fl, Math.max(1, Math.ceil((fl.max || fl.hp) / 2)));
          }
        }
        if (L.y < 8 || L.t <= 0) lasers.splice(i, 1);
      }

      for (i = caps.length - 1; i >= 0; i--) {
        cap = caps[i];
        cap.y += cap.vy * dt;
        if (cap.y > H + 10) { caps.splice(i, 1); continue; }
        if (Math.abs(cap.x - paddle.x) < paddle.w * 0.5 + 22 && cap.y > paddle.y - 18 && cap.y < paddle.y + paddle.h + 10) {
          catchCap(cap.kind);
          caps.splice(i, 1);
        }
      }

      for (i = balls.length - 1; i >= 0; i--) {
        b = balls[i];
        if (b.stuck) {
          b.x = paddle.x;
          b.y = paddle.y - 18;
          continue;
        }
        var steps = (Math.abs(b.vx) + Math.abs(b.vy) > 480) ? 2 : 1;
        var sdt = dt / steps, s;
        var fell = false;
        for (s = 0; s < steps; s++) {
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;
          if (b.x < 12) {
            b.x = 12; b.vx = Math.abs(b.vx);
            beep(200, 0.04, 0.03);
          }
          if (b.x > W - 12) {
            b.x = W - 12; b.vx = -Math.abs(b.vx);
            beep(200, 0.04, 0.03);
          }
          if (b.y < 10) { b.y = 10; b.vy = Math.abs(b.vy); beep(200, 0.04, 0.03); }
          if (vodkaT > 0 && b.vy > 0 && b.y + b.r >= H - 22) {
            b.y = H - 22 - b.r;
            b.vy = -Math.abs(b.vy);
            beep(180, 0.05, 0.04);
          }
          if (b.y > H + 16) {
            if (vodkaT > 0) {
              b.y = H - 24 - b.r;
              b.vy = -Math.abs(b.vy);
            } else { fell = true; break; }
          }
          if (b.vy > 0 && b.y + b.r >= paddle.y && b.y < paddle.y + paddle.h && Math.abs(b.x - paddle.x) < paddle.w * 0.5 + b.r) {
            b.y = paddle.y - b.r - 0.5;
            bouncePaddle(b);
          }
          for (j = 0; j < bricks.length; j++) {
            br = bricks[j];
            if (!br.alive) continue;
            if (b.x + b.r < br.x || b.x - b.r > br.x + br.w || b.y + b.r < br.y || b.y - b.r > br.y + br.h) continue;
            if (fireball > 0 && !br.gold) {
              hitBrick(br);
              continue;
            }
            nx = b.x - (br.x + br.w / 2);
            ny = b.y - (br.y + br.h / 2);
            if (Math.abs(nx) * br.h > Math.abs(ny) * br.w) b.vx *= -1;
            else b.vy *= -1;
            b.x += Math.sign(b.vx) * 1.2;
            b.y += Math.sign(b.vy) * 1.2;
            hitBrick(br);
            break;
          }
        }
        var spdNow = Math.hypot(b.vx, b.vy) || cfg.speed;
        var floor = cfg.speed * 0.88;
        if (spdNow < floor) {
          b.vx *= floor / spdNow;
          b.vy *= floor / spdNow;
          spdNow = floor;
        }
        if (Math.abs(b.vy) < spdNow * 0.38) {
          b.vy = (b.vy < 0 ? -1 : 1) * spdNow * 0.38;
        }
        if (fell) {
          balls.splice(i, 1);
          if (balls.length === 0) {
            noteDeath();
            lives -= 1;
            paintHud();
            buzz([30, 40, 30], true);
            if (lives <= 0) { armOutro(b.x, H - 30, "", "Шарик в помойку. Поле взрывается."); return; }
            say("Ракетка сгорела. Осталось ×" + lives);
            resetServe();
          }
          continue;
        }
        if (!b.stuck) b.sincePad = (b.sincePad || 0) + dt;
        if (!b.stuck && b.sincePad >= 20) {
          addPart(b.x, b.y, "#ff6b4a", 16);
          beep(140, 0.12, 0.05);
          balls.splice(i, 1);
          if (balls.length === 0) {
            say("Шарик застрял. Вернул на харю. Жизнь цела.");
            resetServe();
          }
          continue;
        }
        for (j = 0; j < enemies.length; j++) {
          e = enemies[j];
          if (e.kind === "bonus" || e.kind === "shot" || e.kind === "grenade" || e.kind === "bottle") continue;
          if (Math.hypot(b.x - e.x, b.y - e.y) < b.r + e.r) {
            var ang = Math.atan2(b.y - e.y, b.x - e.x);
            var spd = Math.hypot(b.vx, b.vy) || cfg.speed;
            b.vx = Math.cos(ang) * spd;
            b.vy = Math.sin(ang) * spd;
            beep(90, 0.06, 0.04);
          }
        }
        for (j = 0; j < helpers.length; j++) {
          h = helpers[j];
          if (Math.hypot(b.x - h.x, b.y - h.y) < b.r + h.r + 4) {
            if (h.kind === "batya") {
              if (h.ghost <= 0) {
                h.ghost = 0.8;
                addPart(h.x, h.y, "#e8c36a", 8);
                say("Батя грудью! Костя читер — летит навылет.");
                beep(70, 0.06, 0.04);
              }
            } else {
              var ha = Math.atan2(b.y - h.y, b.x - h.x);
              var hs = Math.hypot(b.vx, b.vy) || cfg.speed;
              b.vx = Math.cos(ha) * hs;
              b.vy = Math.sin(ha) * hs;
              addPart(h.x, h.y, h.kind === "ufo" ? "#9b6bff" : "#c46a3a", 6);
              if (h.ghost <= 0) {
                h.ghost = 1.1;
                say(h.kind === "lysy" ? "Лысый отбил!" : "НЛО перехватило!");
              }
              beep(120, 0.06, 0.04);
            }
          }
        }
        if (boss && boss.hp > 0 && Math.hypot(b.x - boss.x, b.y - boss.y) < b.r + boss.r) {
          var ba = Math.atan2(b.y - boss.y, b.x - boss.x);
          var bs = Math.hypot(b.vx, b.vy) || cfg.speed;
          b.vx = Math.cos(ba) * bs;
          b.vy = Math.sin(ba) * bs;
          boss.hp -= 1;
          addPart(boss.x, boss.y, boss.kind === "ufo" ? "#9b6bff" : "#8fba5a", 8);
          say((boss.kind === "ufo" ? "В тарелку! " : boss.kind === "batya" ? "В батю! " : boss.kind === "yurec" ? "В Юрца! " : "В морду ящеру! ") + boss.hp);
          beep(110, 0.08, 0.05);
          buzz(25, true);
          if (boss.hp <= 0) onBossDead();
        }
        var fi2, fl2;
        for (fi2 = 0; fi2 < floaters.length; fi2++) {
          fl2 = floaters[fi2];
          if (!fl2 || fl2.hp <= 0) continue;
          if (Math.hypot(b.x - fl2.x, b.y - fl2.y) < b.r + fl2.r) {
            var fa = Math.atan2(b.y - fl2.y, b.x - fl2.x);
            var fspd = Math.hypot(b.vx, b.vy) || cfg.speed;
            b.vx = Math.cos(fa) * fspd;
            b.vy = Math.sin(fa) * fspd;
            if ((fl2.ballCd || 0) <= 0) {
              fl2.ballCd = 0.42;
              hurtFloater(fl2, 1);
            }
          }
        }
      }

      for (i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];
        p.t += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 220 * dt;
        if (p.t > (p.life || 0.45)) particles.splice(i, 1);
      }
      if (ufoDropWin && phase !== "over") {
        var vodkaLeft = false, ui;
        for (ui = 0; ui < caps.length; ui++) if (caps[ui].kind === "vodka") vodkaLeft = true;
        if (!vodkaLeft) armWin();
      }
      if (giftT > 0) giftT = Math.max(0, giftT - dt);
      if (phase === "play" && skyAidN < 2) {
        dryT += dt;
        if (dryT >= 30) dropSkyAid();
      }
    }

    var CANDY = ["#ff4d6d", "#ff9f1c", "#ffe14a", "#2ec4b6", "#4d7cff", "#b388ff", "#ff7ab0", "#7cff6b"];
    // Цвет кирпича по прочности и золоту. Зовётся из отрисовки.
    function brickColor(br) {
      if (br.gold) return "#ffd24a";
      if (br.life) return "#7cff6b";
      if (br.shell) return br.hp >= 2 ? "#3a6a22" : "#8fba5a";
      if (br.ufo) return "#9b6bff";
      var skin = cfg.skin || levelId;
      if (skin === "flat") return CANDY[(br.r + br.c) % CANDY.length];
      if (skin === "olimp") return br.max >= 3 ? "#c46a28" : br.max >= 2 ? "#ff9f1c" : "#ffe14a";
      if (skin === "maxi") return br.max >= 2 ? "#ff4d8d" : "#ff9ac8";
      if (skin === "yard") return br.max >= 2 ? "#4d7cff" : "#7ec8ff";
      if (skin === "tolik") return br.max >= 2 ? "#6a9a22" : "#c9a227";
      if (skin === "pharm") return br.max >= 2 ? "#ff7ab0" : "#e8f0ff";
      if (skin === "fsb") return br.max >= 2 ? "#5a6068" : "#8a909a";
      if (skin === "batya") return br.max >= 2 ? "#8a4a18" : "#c46a3a";
      if (skin === "kostya") return CANDY[(br.r + br.c + 3) % CANDY.length];
      return br.max >= 2 ? "#6a9a52" : "#b8f06a";
    }
    // Скруглённый прямоугольник на холсте. Зовётся для кирпичей и кнопки.
    function rr(x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
      else {
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }
    }
    // Кусок морды в прямоугольник кирпича или босса. Зовётся отсюда.
    function drawFaceClip(img, cx, cy, rw, rh, sx, sy, sw, sh) {
      if (!img) return;
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
      ctx.clip();
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;
      ctx.drawImage(img, iw * sx, ih * sy, iw * sw, ih * sh, cx - rw, cy - rh, rw * 2, rh * 2);
      ctx.restore();
    }
    // Круглая морда. Зовётся для ракетки и летающих.
    function drawAvatar(img, cx, cy, r, crop) {
      var c = crop || [0.12, 0.04, 0.76, 0.62];
      drawFaceClip(img, cx, cy, r, r * 1.05, c[0], c[1], c[2], c[3]);
    }

    // Фон двора: градиент уровня и лёгкий шум. В кадр шара не лезет.
    function drawScene() {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#4a1020");
      g.addColorStop(0.35, cfg.bg[1] || "#6a1830");
      g.addColorStop(1, "#1a0810");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      var i, j;
      ctx.save();
      ctx.globalAlpha = 0.55;
      for (i = -1; i < 7; i++) {
        for (j = -1; j < 9; j++) {
          var mx = (i * 92 + (j % 2) * 46) - 20;
          var my = j * 78 - 10;
          ctx.fillStyle = (i + j) % 2 ? "#7a1c32" : "#5a1428";
          ctx.beginPath();
          ctx.ellipse(mx + 46, my + 40, 40, 28, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(232,195,106,0.28)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(mx + 46, my + 40, 22, 14, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
      if (imgs.yurec || imgs.lysy || imgs.svetlana || imgs.zinaida) {
        var bgImg = imgs[cfg.face || "yurec"] || imgs.yurec;
        if (bgImg) {
          ctx.save();
          ctx.globalAlpha = 0.2;
          drawFaceClip(bgImg, W / 2, H * 0.42, 96, 112, 0.12, 0.04, 0.76, 0.7);
          ctx.restore();
        }
      }
      ctx.strokeStyle = "rgba(80,220,255,0.45)";
      ctx.lineWidth = 4;
      ctx.strokeRect(5, 5, W - 10, H - 10);
      ctx.strokeStyle = "rgba(255,80,160,0.25)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10, 10, W - 20, H - 20);
    }

    // Кирпич: морда, золото, палочки оставшихся ударов. Зовётся отсюда.
    function drawBrickFace(br) {
      var col = brickColor(br);
      ctx.save();
      ctx.shadowColor = col;
      ctx.shadowBlur = 8;
      rr(br.x, br.y, br.w, br.h, 5);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
      var hi = ctx.createLinearGradient(br.x, br.y, br.x, br.y + br.h);
      hi.addColorStop(0, "rgba(255,255,255,0.55)");
      hi.addColorStop(0.45, "rgba(255,255,255,0.08)");
      hi.addColorStop(1, "rgba(0,0,0,0.25)");
      rr(br.x, br.y, br.w, br.h, 5);
      ctx.fillStyle = hi;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      rr(br.x + 0.5, br.y + 0.5, br.w - 1, br.h - 1, 5);
      ctx.stroke();
      if (br.gold) {
        var gx = br.x + 3, gy = br.y + 3, gw = br.w - 6, gh = br.h - 6;
        var ing = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
        ing.addColorStop(0, "#fff6c0");
        ing.addColorStop(0.28, "#ffe14a");
        ing.addColorStop(0.62, "#e0a018");
        ing.addColorStop(1, "#7a4e08");
        ctx.fillStyle = ing;
        ctx.beginPath();
        ctx.moveTo(gx + gw * 0.14, gy);
        ctx.lineTo(gx + gw * 0.86, gy);
        ctx.lineTo(gx + gw, gy + gh);
        ctx.lineTo(gx, gy + gh);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.62)";
        ctx.fillRect(gx + gw * 0.22, gy + 2, Math.max(3, gw * 0.16), Math.max(2, gh * 0.32));
        ctx.strokeStyle = "#fff6c0";
        ctx.lineWidth = 2;
        rr(br.x + 1, br.y + 1, br.w - 2, br.h - 2, 4);
        ctx.stroke();
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin((last || 0) * 0.007 + br.c + br.r));
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(br.x + br.w * 0.72, br.y + br.h * 0.38, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (br.life) {
        ctx.fillStyle = "#143018";
        ctx.font = "800 11px Manrope, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+", br.x + br.w / 2, br.y + br.h / 2);
        ctx.textBaseline = "alphabetic";
      } else if (br.max > 1) {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        var t, tw = 4;
        var total = br.max;
        var start = br.x + (br.w - (total * tw + (total - 1) * 2)) / 2;
        for (t = 0; t < total; t++) {
          ctx.fillStyle = t < br.hp ? "rgba(255,255,255,0.9)" : "rgba(0,0,0,0.35)";
          ctx.fillRect(start + t * (tw + 2), br.y + br.h - 5, tw, 3);
        }
      }
      if (br.ufo && imgs.zinaida) {
        drawFaceClip(imgs.zinaida, br.x + br.w / 2, br.y + br.h / 2, br.w * 0.42, br.h * 0.46, 0.15, 0.08, 0.7, 0.7);
      }
      var skin = cfg.skin || levelId;
      if (skin === "maxi" && br.c === 5 && imgs.svetlana) {
        drawFaceClip(imgs.svetlana, br.x + br.w / 2, br.y + br.h / 2, br.w * 0.4, br.h * 0.46, 0.15, 0.08, 0.7, 0.7);
      }
      if (skin === "olimp" && br.c % 4 === 1 && imgs.lysy) {
        drawFaceClip(imgs.lysy, br.x + br.w / 2, br.y + br.h / 2, br.w * 0.38, br.h * 0.44, 0.15, 0.08, 0.7, 0.7);
      }
    }

    // Пунктир подачи. Только в фазе serve. Зовётся отсюда.
    function drawAim() {
      var d = serveDir();
      var x = paddle.x;
      var y = paddle.y - 18;
      var vx = d.vx * cfg.speed;
      var vy = d.vy * cfg.speed;
      var i, sp = 1 / 50, br, j, hit = false;
      ctx.save();
      for (i = 0; i < 70 && !hit; i++) {
        x += vx * sp;
        y += vy * sp;
        if (x < 12) { x = 12; vx = Math.abs(vx); }
        if (x > W - 12) { x = W - 12; vx = -Math.abs(vx); }
        if (y < 10) { y = 10; vy = Math.abs(vy); }
        for (j = 0; j < bricks.length; j++) {
          br = bricks[j];
          if (!br.alive) continue;
          if (x > br.x && x < br.x + br.w && y > br.y && y < br.y + br.h) { hit = true; break; }
        }
        if (i % 3 === 0) {
          ctx.globalAlpha = 0.2 + (i / 70) * 0.45;
          ctx.fillStyle = "#ffe14a";
          ctx.beginPath();
          ctx.arc(x, y, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = "rgba(255,225,74,0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(paddle.x, paddle.y - 8);
      ctx.lineTo(paddle.x + d.vx * 36, paddle.y - 8 + d.vy * 36);
      ctx.stroke();
      ctx.restore();
    }

    // Ракетка с мордой. В полёте «торпеды» её ещё и поднимает.
    function drawPaddle() {
      var x = paddle.x - paddle.w / 2, y = paddle.y, w = paddle.w, h = paddle.h;
      var cx = paddle.x, cy = y + h * 0.48;
      ctx.save();
      ctx.shadowColor = "#4df";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#1a2840";
      rr(x - 8, y + h * 0.35, 16, h * 0.45, 6);
      ctx.fill();
      rr(x + w - 8, y + h * 0.35, 16, h * 0.45, 6);
      ctx.fill();
      ctx.restore();
      var flame = 6 + Math.sin((last || 0) * 0.02) * 3;
      ctx.fillStyle = "#ff9f1c";
      ctx.beginPath();
      ctx.moveTo(x - 2, y + h * 0.4);
      ctx.lineTo(x - 10 - flame, y + h * 0.55);
      ctx.lineTo(x - 2, y + h * 0.72);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + w + 2, y + h * 0.4);
      ctx.lineTo(x + w + 10 + flame, y + h * 0.55);
      ctx.lineTo(x + w + 2, y + h * 0.72);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = "#ff7ab0";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#c46a3a";
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.5, h * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawFaceClip(imgs[cfg.paddleFace || "yurec"] || imgs.yurec, cx, cy, w * 0.5, h * 0.52, 0.12, 0.04, 0.76, 0.62);
      if (cfg.skin === "fsb") {
        ctx.fillStyle = "#c8c8d0";
        ctx.beginPath();
        ctx.moveTo(cx, cy - h * 0.62);
        ctx.lineTo(cx - 14, cy - h * 0.28);
        ctx.lineTo(cx + 14, cy - h * 0.28);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(180,240,255,0.9)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy, w * 0.5, h * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (paddle.fly > 0) {
        ctx.fillStyle = "rgba(80,220,255,0.75)";
        ctx.fillRect(x + 16, y + h, w - 32, 5);
      }
    }

    // Кнопка лазера и прицел, если заряд ещё есть.
    function drawLaserHud() {
      if (!laserArmed()) return;
      ctx.save();
      ctx.strokeStyle = "rgba(255,42,106,0.28)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(paddle.x, paddle.y - 6);
      ctx.lineTo(paddle.x, 14);
      ctx.stroke();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = "rgba(255,90,150,0.95)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(paddle.x, paddle.y - 6);
      ctx.lineTo(paddle.x, 14);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ff2a6a";
      ctx.beginPath();
      ctx.arc(paddle.x, 16, 4, 0, Math.PI * 2);
      ctx.fill();
      var r = laserBtnRect();
      ctx.shadowColor = "rgba(255,42,106,0.55)";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#ff2a6a";
      rr(r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.5;
      rr(r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "800 13px Manrope, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(laserShots > 1 ? ("ОГОНЬ ×" + laserShots) : "ОГОНЬ", r.x + r.w / 2, r.y + r.h / 2 + 1);
      ctx.restore();
    }

    // Кадр целиком. Логику не двигает: её уже сделал step.
    function draw() {
      drawScene();

      var i, br, e, cap, L, p, b, meta, h;
      for (i = 0; i < bricks.length; i++) {
        br = bricks[i];
        if (!br.alive) continue;
        drawBrickFace(br);
      }
      for (i = 0; i < enemies.length; i++) {
        e = enemies[i];
        if (e.kind === "ufo") {
          ctx.fillStyle = "#c8b0ff";
          ctx.beginPath(); ctx.ellipse(e.x, e.y, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.ellipse(e.x, e.y - 6, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
          if (imgs.zinaida) {
            ctx.save();
            ctx.beginPath(); ctx.arc(e.x, e.y - 6, 6, 0, Math.PI * 2); ctx.clip();
            ctx.drawImage(imgs.zinaida, e.x - 8, e.y - 14, 16, 16);
            ctx.restore();
          }
        } else if (e.kind === "shot") {
          ctx.fillStyle = e.cheat ? "#ffe14a" : "#e8c36a";
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff6c0";
          ctx.beginPath(); ctx.arc(e.x - 1, e.y - 1, 2, 0, Math.PI * 2); ctx.fill();
        } else if (e.kind === "bottle") {
          ctx.fillStyle = "#6a9a22";
          ctx.fillRect(e.x - 4, e.y - 7, 8, 14);
          ctx.fillStyle = "#c9a227";
          ctx.fillRect(e.x - 2, e.y - 12, 4, 6);
          ctx.fillStyle = "rgba(255,255,255,0.35)";
          ctx.fillRect(e.x - 2, e.y - 4, 3, 6);
        } else if (e.kind === "bonus") {
          var blabel = "+" + (e.pts || 0);
          ctx.font = "800 12px Manrope, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          var bw = Math.max(36, ctx.measureText(blabel).width + 12);
          ctx.fillStyle = "#e8c36a";
          rr(e.x - bw / 2, e.y - 11, bw, 22, 7);
          ctx.fill();
          ctx.fillStyle = "#111";
          ctx.fillText(blabel, e.x, e.y + 1);
          ctx.textBaseline = "alphabetic";
        } else if (e.kind === "grenade") {
          ctx.fillStyle = "#ff2a2a";
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#5a0000";
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(e.x - e.r + 2, e.y); ctx.lineTo(e.x + e.r - 2, e.y); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(e.x, e.y - e.r + 2); ctx.lineTo(e.x, e.y + e.r - 2); ctx.stroke();
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.arc(e.x - 2, e.y - 2, 2, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = e.kind === "egg" ? "#8fba5a" : "#ff7ab0";
          ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (boss && boss.hp > 0) {
        if (boss.kind === "ufo") {
          ctx.fillStyle = "#c8b0ff";
          ctx.beginPath(); ctx.ellipse(boss.x, boss.y, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.ellipse(boss.x, boss.y - 11, 18, 13, 0, 0, Math.PI * 2); ctx.fill();
          if (imgs.nlo || imgs.zinaida) {
            var uimg = imgs.nlo || imgs.zinaida;
            var ucrop = uimg === imgs.nlo ? [0.22, 0.12, 0.56, 0.52] : [0.12, 0.04, 0.76, 0.62];
            drawAvatar(uimg, boss.x, boss.y - 11, 13, ucrop);
          }
        } else {
          var bcol = boss.kind === "batya" ? "#c46a3a" : boss.kind === "yurec" ? "#c43b6e" : "#6a9a52";
          var bimg = boss.kind === "batya" ? imgs.batya : boss.kind === "yurec" ? imgs.yurec : imgs.zinaida;
          ctx.fillStyle = bcol;
          ctx.beginPath(); ctx.ellipse(boss.x, boss.y, boss.r * 1.15, boss.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
          if (bimg) drawAvatar(bimg, boss.x, boss.y, boss.r * 0.9);
        }
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(W / 2 - 70, 12, 140, 8);
        ctx.fillStyle = boss.kind === "ufo" ? "#9b6bff" : boss.kind === "batya" ? "#e8c36a" : boss.kind === "yurec" ? "#7ec8e3" : "#c43b6e";
        ctx.fillRect(W / 2 - 70, 12, 140 * (boss.hp / boss.max), 8);
      }
      var floImg = { lysy: imgs.lysy, sveta: imgs.svetlana, tolik: imgs.tolik, lyudmila: imgs.lyudmila, leva: imgs.leva, nitka: imgs.nitka, bamsi: imgs.bamsi };
      var ff, fimg;
      for (i = 0; i < floaters.length; i++) {
        ff = floaters[i];
        if (!ff || ff.hp <= 0) continue;
        fimg = floImg[ff.kind];
        ctx.save();
        if (ff.sacred && (vodkaT > 0 || vodkaEver)) {
          ctx.fillStyle = "#e8c36a";
          ctx.beginPath();
          ctx.ellipse(ff.x, ff.y + 8, ff.r * 1.2, ff.r * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#fff6c0";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = "rgba(220,245,255,0.92)";
          ctx.beginPath();
          ctx.ellipse(ff.x, ff.y - 6, ff.r * 0.78, ff.r * 0.58, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(120,210,255,0.95)";
          ctx.lineWidth = 2;
          ctx.stroke();
          if (fimg) drawAvatar(fimg, ff.x, ff.y - 6, ff.r * 0.48);
        } else {
          ctx.fillStyle = ff.sacred ? "#e8c36a" : ff.bottle ? "#8a909a" : "#c46a3a";
          ctx.beginPath(); ctx.ellipse(ff.x, ff.y, ff.r * 1.12, ff.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
          if (ff.sacred) {
            ctx.strokeStyle = "#fff6c0";
            ctx.lineWidth = 2;
            ctx.stroke();
          }
          if (fimg) drawAvatar(fimg, ff.x, ff.y, ff.r * 0.86);
          else {
            ctx.fillStyle = "#111";
            ctx.font = "800 16px Manrope, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText((FLO_NAME[ff.kind] || "?").slice(0, 1), ff.x, ff.y + 1);
            ctx.textBaseline = "alphabetic";
          }
        }
        ctx.restore();
        ctx.fillStyle = "#fff6c0";
        ctx.font = "800 10px Manrope, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        ctx.fillText(FLO_NAME[ff.kind] || "", ff.x, ff.y - ff.r * 0.82);
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(ff.x - 16, ff.y + ff.r * 0.55, 32, 4);
        ctx.fillStyle = ff.sacred ? "#e8c36a" : "#ff6b4a";
        ctx.fillRect(ff.x - 16, ff.y + ff.r * 0.55, 32 * (ff.hp / (ff.max || 1)), 4);
      }
      for (i = 0; i < helpers.length; i++) {
        h = helpers[i];
        ctx.save();
        if (h.kind === "batya") ctx.globalAlpha = 0.55 + 0.35 * Math.abs(Math.sin(h.t * 6));
        if (h.kind === "ufo") {
          ctx.fillStyle = "#c8b0ff";
          ctx.beginPath(); ctx.ellipse(h.x, h.y, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.ellipse(h.x, h.y - 6, 11, 7, 0, 0, Math.PI * 2); ctx.fill();
          if (imgs.zinaida) drawAvatar(imgs.zinaida, h.x, h.y - 6, 7);
        } else {
          var hcol = h.kind === "batya" ? "#c46a3a" : "#c46a28";
          var himg = h.kind === "batya" ? imgs.batya : imgs.lysy;
          ctx.fillStyle = hcol;
          ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r * 1.1, h.r * 0.7, 0, 0, Math.PI * 2); ctx.fill();
          if (himg) drawAvatar(himg, h.x, h.y, h.r * 0.82);
        }
        ctx.restore();
      }
      for (i = 0; i < caps.length; i++) {
        cap = caps[i];
        meta = CAP_META[cap.kind] || CAP_META.glue;
        ctx.fillStyle = meta.fill;
        ctx.fillRect(cap.x - 28, cap.y - 16, 56, 32);
        ctx.strokeStyle = "rgba(0,0,0,0.7)";
        ctx.lineWidth = 2;
        ctx.strokeRect(cap.x - 28, cap.y - 16, 56, 32);
        var name = meta.name || "?";
        var sub = capDurLabel(cap.kind);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        var nameSize = 11;
        ctx.font = "800 " + nameSize + "px Manrope, sans-serif";
        while (nameSize > 8 && ctx.measureText(name).width > 50) {
          nameSize -= 1;
          ctx.font = "800 " + nameSize + "px Manrope, sans-serif";
        }
        ctx.fillStyle = "#111";
        ctx.fillText(name, cap.x, cap.y - 6);
        var subSize = 9;
        ctx.font = "800 " + subSize + "px Manrope, sans-serif";
        while (subSize > 7 && ctx.measureText(sub).width > 50) {
          subSize -= 1;
          ctx.font = "800 " + subSize + "px Manrope, sans-serif";
        }
        ctx.fillText(sub, cap.x, cap.y + 8);
        ctx.textBaseline = "alphabetic";
      }
      for (i = 0; i < lasers.length; i++) {
        L = lasers[i];
        ctx.strokeStyle = "#ff2a6a";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(L.x, L.y - 36); ctx.stroke();
      }
      for (i = 0; i < particles.length; i++) {
        p = particles[i];
        ctx.globalAlpha = Math.max(0, 1 - p.t / (p.life || 0.45));
        if (p.crack) {
          ctx.strokeStyle = p.col || "#e7f7ff";
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.ex || p.x + 14, p.ey || p.y + 6);
          ctx.stroke();
          continue;
        }
        ctx.fillStyle = p.col;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (phase === "serve") drawAim();
      drawPaddle();
      if (mercyT > 0) {
        var spin = (last || 0) * 0.006;
        var si, sa, sx, sy;
        var scx = paddle.x;
        var scy = paddle.y + paddle.h * 0.28;
        ctx.save();
        for (si = 0; si < 7; si++) {
          sa = spin + si * (Math.PI * 2 / 7);
          sx = scx + Math.cos(sa) * 34;
          sy = scy + Math.sin(sa) * 16;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(sa);
          ctx.fillStyle = si % 2 ? "#fff" : "#ffe14a";
          ctx.beginPath();
          ctx.moveTo(0, -8);
          ctx.lineTo(2.4, -2.4);
          ctx.lineTo(8, 0);
          ctx.lineTo(2.4, 2.4);
          ctx.lineTo(0, 8);
          ctx.lineTo(-2.4, 2.4);
          ctx.lineTo(-8, 0);
          ctx.lineTo(-2.4, -2.4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      drawLaserHud();
      if (vodkaT > 0) {
        var pulse = 0.28 + 0.12 * Math.sin((last || 0) * 0.01);
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.strokeStyle = "#ffe14a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(paddle.x, paddle.y, paddle.w * 0.62, paddle.h * 0.72, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(232,195,106,0.22)";
        ctx.fill();
        ctx.globalAlpha = 0.88;
        ctx.fillStyle = "#e8c36a";
        ctx.fillRect(8, H - 20, W - 16, 14);
        ctx.fillStyle = "#111";
        ctx.font = "800 11px Manrope, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(vodkaEver ? "водка до конца" : ("щит " + Math.ceil(vodkaT) + "с"), W / 2, H - 9);
        ctx.restore();
      }
      var fxY = 36;
      ctx.font = "800 11px Manrope, sans-serif";
      ctx.textAlign = "left";
      if (glueT > 0) {
        ctx.fillStyle = "rgba(126,200,227,0.95)";
        ctx.fillText("клей " + Math.ceil(glueT) + "с", 12, fxY);
        fxY += 13;
      }
      if (fireball > 0) {
        ctx.fillStyle = "rgba(255,80,40,0.95)";
        ctx.fillText("огонь " + Math.ceil(fireball) + "с", 12, fxY);
        fxY += 13;
      }
      if (vodkaT > 0) {
        ctx.fillStyle = "rgba(232,195,106,0.95)";
        ctx.fillText(vodkaEver ? "водка до конца" : ("водка " + Math.ceil(vodkaT) + "с"), 12, fxY);
        fxY += 13;
      }
      if (mercyT > 0) {
        ctx.fillStyle = "rgba(255,246,192,0.95)";
        ctx.fillText("звёзды " + Math.ceil(mercyT) + "с", 12, fxY);
        fxY += 13;
      }
      if (freeze > 0) {
        ctx.fillStyle = "rgba(200,200,208,0.95)";
        ctx.fillText("фольга " + Math.ceil(freeze) + "с", 12, fxY);
        fxY += 13;
      }
      if (paddle.fly > 0) {
        ctx.fillStyle = "rgba(201,162,39,0.95)";
        ctx.fillText("торпеда " + Math.ceil(paddle.fly) + "с", 12, fxY);
      }
      if (facePop > 0 && imgs.yurec) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, facePop * 3);
        var sc = 18 + (0.38 - facePop) * 70;
        drawFaceClip(imgs.yurec, facePopX, facePopY, sc, sc * 1.15, 0.12, 0.04, 0.76, 0.7);
        ctx.restore();
      }
      for (i = 0; i < balls.length; i++) {
        b = balls[i];
        if (!b.trail) b.trail = [];
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > 10) b.trail.shift();
        var ti;
        for (ti = 0; ti < b.trail.length; ti++) {
          ctx.globalAlpha = (ti + 1) / b.trail.length * 0.4;
          ctx.fillStyle = fireball > 0 ? "#ff6b4a" : "#7ef";
          ctx.beginPath(); ctx.arc(b.trail[ti].x, b.trail[ti].y, b.r * (0.4 + ti * 0.05), 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.shadowColor = fireball > 0 ? "#ff3b1f" : "#7ef";
        ctx.shadowBlur = 16;
        var rad = ctx.createRadialGradient(b.x - 3, b.y - 3, 2, b.x, b.y, b.r + 2);
        rad.addColorStop(0, "#fff");
        rad.addColorStop(0.35, fireball > 0 ? "#ff9a3a" : "#7efcff");
        rad.addColorStop(1, fireball > 0 ? "#c43010" : "#2a6aff");
        ctx.fillStyle = rad;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (imgs.yurec) drawFaceClip(imgs.yurec, b.x, b.y, b.r * 0.72, b.r * 0.82, 0.14, 0.06, 0.7, 0.6);
      }
      var plate = (giftT > 0 && giftLine) ? giftLine : ((bannerT > 0 && banner) ? banner : "");
      if (plate && !coachOn) {
        var packed = bannerLines(plate, W - 44);
        var boxH = packed.lines.length > 1 ? 64 : 46;
        var boxY = H * 0.36;
        ctx.fillStyle = "rgba(0,0,0,0.78)";
        ctx.fillRect(10, boxY, W - 20, boxH);
        ctx.fillStyle = "#f4e4a1";
        ctx.font = "800 " + packed.size + "px Manrope, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        var ly0 = boxY + (packed.lines.length > 1 ? 20 : boxH / 2);
        var bi;
        for (bi = 0; bi < packed.lines.length; bi++) ctx.fillText(packed.lines[bi], W / 2, ly0 + bi * (packed.size + 6));
        ctx.textBaseline = "alphabetic";
      }
      if (phase === "salute") {
        ctx.save();
        ctx.fillStyle = "rgba(8,6,10,0.22)";
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = "#ffe14a";
        ctx.font = "900 26px Manrope, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("УРОВЕНЬ ПРОЙДЕН", W / 2, H * 0.4);
        ctx.font = "700 15px Manrope, sans-serif";
        ctx.fillStyle = "#f4e4a1";
        ctx.fillText("двор закрыт", W / 2, H * 0.4 + 34);
        ctx.restore();
      }
      if (phase === "dissolve") {
        var fade = 1 - Math.max(0, dissolveT) / 1.15;
        ctx.fillStyle = "rgba(8,6,8," + Math.min(1, Math.max(0, fade)).toFixed(3) + ")";
        ctx.fillRect(0, 0, W, H);
      }
      if (phase === "finale") {
        ctx.fillStyle = "#07060a";
        ctx.fillRect(0, 0, W, H);
        var grow = 1 - Math.max(0, finaleT) / 1.6;
        var sca = 0.35 + Math.min(1, grow * 1.35) * 0.85;
        ctx.save();
        ctx.translate(W / 2, H * 0.46);
        ctx.scale(sca, sca);
        ctx.fillStyle = "#ffe14a";
        ctx.font = "900 54px Manrope, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("ФИНИШ", 0, 0);
        ctx.font = "700 18px Manrope, sans-serif";
        ctx.fillStyle = "#f4e4a1";
        ctx.fillText("двор закрыл заход", 0, 48);
        ctx.restore();
      }
    }

    // Режет реплику по ширине поля, чтобы она не уезжала за край. Зовётся отсюда.
    function bannerLines(text, maxW) {
      var words = String(text || "").trim().split(/\s+/);
      var size = 15;
      // Ширина строки этим шрифтом. Внутренняя проверка bannerLines. Зовётся отсюда.
      function widthOf(sz, t) {
        ctx.font = "800 " + sz + "px Manrope, sans-serif";
        return ctx.measureText(t).width;
      }
      while (size >= 12) {
        var lines = [""];
        var i, trial, ok = true;
        for (i = 0; i < words.length; i++) {
          trial = lines[lines.length - 1] ? (lines[lines.length - 1] + " " + words[i]) : words[i];
          if (widthOf(size, trial) <= maxW) lines[lines.length - 1] = trial;
          else if (lines.length < 2 && lines[0]) lines.push(words[i]);
          else { ok = false; break; }
        }
        if (ok) {
          var wide = false;
          for (i = 0; i < lines.length; i++) if (widthOf(size, lines[i]) > maxW) wide = true;
          if (!wide) return { size: size, lines: lines.filter(Boolean) };
        }
        size -= 1;
      }
      var mid = Math.max(1, Math.ceil(words.length / 2));
      return { size: 12, lines: [words.slice(0, mid).join(" "), words.slice(mid).join(" ")].filter(Boolean) };
    }

    // Кадр анимации. Копит время в фиксированный шаг. На паузе только рисует. Зовётся отсюда.
    function loop(ts) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      if (paused) {
        last = 0;
        acc = 0;
        return;
      }
      if (phase === "menu") { layout(); return; }
      if (!last) last = ts;
      var dt = Math.min(0.032, (ts - last) / 1000);
      last = ts;
      acc += dt;
      while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; }
      layout();
      draw();
    }

    // Икс пальца в логике поля 360. Зовётся отсюда.
    function eventX(e) {
      var rect = canvas.getBoundingClientRect();
      return clamp((e.clientX - rect.left) * (W / rect.width), 0, W);
    }
    // Игрек пальца в логике поля 640. Зовётся отсюда.
    function eventY(e) {
      var rect = canvas.getBoundingClientRect();
      return clamp((e.clientY - rect.top) * (H / rect.height), 0, H);
    }
    // Касание: лазер, подача или захват ракетки. Первое касание будит звук. Зовётся отсюда.
    function onDown(e) {
      if (paused) return;
      unlockAudio();
      if (e.cancelable) e.preventDefault();
      pointerX = eventX(e);
      pointerY = eventY(e);
      if (hitLaserBtn(pointerX, pointerY)) {
        fireLaser();
        return;
      }
      if (phase === "serve" && !inPaddleZone(pointerY)) launch();
    }
    // Ведёт ракетку за пальцем, пока жест не отпущен.
    function onMove(e) {
      if (e.cancelable) e.preventDefault();
      pointerX = eventX(e);
      pointerY = eventY(e);
    }
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    if (pauseBtn) pauseBtn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (phase === "menu") {
        var snap = readSnap();
        if (snap) resumeSnap(snap);
        else startLevel(levelId || "flat");
        return;
      }
      if (phase === "play" || phase === "serve") {
        setPause(!paused);
        if (paused) saveSnap();
      }
    });
    canvas.style.touchAction = "none";
    shotBtn.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      unlockAudio();
      fireLaser();
    });
    // Стрелки и пробел. Пробел на подаче пускает шар. Зовётся отсюда.
    function onKey(e, down) {
      if (e.code === "ArrowLeft" || e.code === "KeyA") keys.l = down;
      if (e.code === "ArrowRight" || e.code === "KeyD") keys.r = down;
      if (e.code === "ArrowUp" || e.code === "KeyW") keys.u = down;
      if (e.code === "ArrowDown" || e.code === "KeyS") keys.d = down;
      if (down && (e.code === "Space" || e.code === "Enter")) {
        if (phase === "serve") { e.preventDefault(); launch(); }
        else if (laserShots > 0) { e.preventDefault(); fireLaser(); }
      }
    }
    // keydown в onKey. Вешается на окно на время уровня. Зовётся отсюда.
    function kd(e) { onKey(e, true); }
    // keyup в onKey. Снимается в destroy. Зовётся отсюда.
    function ku(e) { onKey(e, false); }
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    hud.hidden = true;
    layout();
    var ro = null;
    try {
      ro = new ResizeObserver(function () { try { layout(); } catch (eRo) {} });
      ro.observe(host);
    } catch (err) {
      window.addEventListener("resize", layout);
    }
    raf = requestAnimationFrame(loop);

    // «Назад» оболочки. Сначала пауза, второй раз меню. true — событие съедено. Зовётся отсюда.
    function gameBack() {
      if (cheatModal && !cheatModal.hidden) { cheatModal.hidden = true; return true; }
      if (hallEl && !hallEl.hidden) { hallEl.hidden = true; return true; }
      if (manual && !manual.hidden) { manual.hidden = true; return true; }
      if (phase === "over") { goMenu(); return true; }
      if ((phase === "play" || phase === "serve") && !paused) { setPause(true); saveSnap(); return true; }
      if (phase === "play" || phase === "serve") { saveSnap(); goMenu(); return true; }
      return false;
    }
    window.__yurecPlayBack = gameBack;
    window.__arkSave = saveSnap;
    var saveTimer = window.setInterval(function () {
      if (running && (phase === "play" || phase === "serve")) saveSnap();
    }, 2000);
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) saveSnap();
    });
    var bootSnap = readSnap();
    if (bootSnap) resumeSnap(bootSnap);
    else syncPause();

    // Снимает цикл, снимок и классы оболочки. Зовётся, когда экран закрывают снаружи.
    function destroy() {
      running = false;
      try {
        window._yurecMatch = false;
        if (window.YurecNative && window.YurecNative.setImmersive) window.YurecNative.setImmersive(false);
      } catch (eImm) {}
      saveSnap();
      if (saveTimer) window.clearInterval(saveTimer);
      if (window.__arkSave === saveSnap) window.__arkSave = null;
      if (window.__yurecPlayBack === gameBack) window.__yurecPlayBack = null;
      if (raf) cancelAnimationFrame(raf);
      if (ro) try { ro.disconnect(); } catch (eRo) {}
      window.removeEventListener("resize", layout);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      try {
        document.documentElement.classList.remove("av-nodock");
        document.body.classList.remove("av-nodock");
      } catch (e) {}
      try { host.innerHTML = ""; } catch (e) {}
    }
    return { destroy: destroy };
  }

  root.YurecArk = { mount: mount };
})(typeof window !== "undefined" ? window : this);
