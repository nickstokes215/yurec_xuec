/* «Юртрис» — ламповый тетрис двора. Стакан 10×20, семь героев, пять скоростей.
   Вход: YurecYt.mount(host). Хост получает av-shell, стакан и узкую рейку .yt-side.
   Телефон (data-wide=0): сцена на весь экран, стакан тянется в оставшуюся ширину.
   Складной (data-wide=1): оболочка держит поле 9:16 и боковые рейки, этот файл только
   заполняет отданный холст. Фазы: menu, play, win, over. Пауза — флаг, не отдельная фаза.
   Финал со счётом больше нуля предлагает имя в свою десятку. Цикл зовётся, пока жив матч. */
(function (root) {
  "use strict";

  var COLS = 10;
  var ROWS = 20;
  var BASE_DROP = 780;
  var FACTOR = 1.3;
  var SCORES_KEY = "yurec-yt-scores";
  var PRIZES_KEY = "yurec-yt-prizes";
  var TUT_KEY = "yurec-yt-seen-tut";
  var COACH_KEY = "yurec-yt-coach";
  var CLEARS_KEY = "yurec-yt-clears";
  var ROWS_KEY = "yurec-yt-rows";
  var SNAP_KEY = "yurec-yt-snap";
  var LINE_SCORES = [0, 100, 300, 500, 900];

  // Десять уровней: цель по очкам, скорость падения и с какого момента снизу лезет мусор. Зовётся отсюда.
  var LEVELS = [
    { level: 1, title: "Утро на Шотмана", target: 1200, junk: 0, startJunk: 0 },
    { level: 2, title: "Ларёк и линолеум", target: 3200, junk: 0, startJunk: 0 },
    { level: 3, title: "Вечерний Шотман", target: 6500, junk: 0, startJunk: 0 },
    { level: 4, title: "Радуга и диск", target: 11500, junk: 0, startJunk: 0 },
    { level: 5, title: "Трон Императора", target: 18500, junk: 0, startJunk: 0 },
    { level: 6, title: "Ночная помойка", target: 26000, junk: 11, startJunk: 0 },
    { level: 7, title: "Киоск до утра", target: 34000, junk: 9, startJunk: 1 },
    { level: 8, title: "Бабка не спит", target: 44000, junk: 7, startJunk: 2 },
    { level: 9, title: "Смена Лысого", target: 56000, junk: 6, startJunk: 3 },
    { level: 10, title: "Император не отпускает", target: 72000, junk: 5, startJunk: 4 }
  ];
  LEVELS.forEach(function (lv, i) {
    var raw = Math.round(BASE_DROP / Math.pow(FACTOR, i));
    lv.drop = i >= 6 ? Math.max(170, raw) : raw;
    if (i === 0) lv.speed = "обычная";
    else if (lv.drop === 170 && raw < 170) lv.speed = "потолок";
    else lv.speed = "+" + Math.round((BASE_DROP / lv.drop - 1) * 100) + "%";
  });

  // Семь фигур двора и их повороты. Мусор — отдельный id, его здесь нет. Зовётся отсюда.
  var PIECES = [
    { id: "yurec", name: "Юрец", badge: "ЮР", accent: "#e2a83e", dark: "#7c4d12", light: "#ffe08a", lore: "Длинная балка императора. Затыкает любую щель в линолеуме.",
      rots: [[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],[[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],[[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],[[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]]] },
    { id: "svetka", name: "Светлана", badge: "СВ", accent: "#d96b94", dark: "#782848", light: "#ffc2d9", lore: "Квадрат с портрета. Стоит намертво, как трубка дискового телефона.",
      rots: [[[1,1],[1,1]],[[1,1],[1,1]],[[1,1],[1,1]],[[1,1],[1,1]]] },
    { id: "zinaida", name: "Зинаида", badge: "ЗИ", accent: "#c85a32", dark: "#69240e", light: "#ffad8c", lore: "Тётя Зина с половником. Т-шка юркает в узкий проём между стенами.",
      rots: [[[0,1,0],[1,1,1],[0,0,0]],[[0,1,0],[0,1,1],[0,1,0]],[[0,0,0],[1,1,1],[0,1,0]],[[0,1,0],[1,1,0],[0,1,0]]] },
    { id: "tolik", name: "Толик", badge: "ТО", accent: "#4f9d69", dark: "#215232", light: "#9be7b5", lore: "Ступенька из ларька. Левая, как долг за «Путинку».",
      rots: [[[1,1,0],[0,1,1],[0,0,0]],[[0,0,1],[0,1,1],[0,1,0]],[[0,0,0],[1,1,0],[0,1,1]],[[0,1,0],[1,1,0],[1,0,0]]] },
    { id: "kostya", name: "Костя", badge: "КО", accent: "#4a89dc", dark: "#1f4478", light: "#9ec5f8", lore: "Зеркальная ступенька Кастяна. Вправо, и сразу байка про «Олимпик».",
      rots: [[[0,1,1],[1,1,0],[0,0,0]],[[0,1,0],[0,1,1],[0,0,1]],[[0,0,0],[0,1,1],[1,1,0]],[[1,0,0],[1,1,0],[0,1,0]]] },
    { id: "lysyi", name: "Лысый", badge: "ЛЫ", accent: "#9b72cf", dark: "#4c3170", light: "#d5beff", lore: "Г-шка с рулоном линолеума. Давит углом, как смена в строймаге.",
      rots: [[[0,0,1],[1,1,1],[0,0,0]],[[0,1,0],[0,1,0],[0,1,1]],[[0,0,0],[1,1,1],[1,0,0]],[[1,1,0],[0,1,0],[0,1,0]]] },
    { id: "gosha", name: "Гоша", badge: "ГО", accent: "#39a6a3", dark: "#175250", light: "#8ce6e3", lore: "Обратная Г-шка. Каркает и садится в другой угол, как НЛО на бак.",
      rots: [[[1,0,0],[1,1,1],[0,0,0]],[[0,1,1],[0,1,0],[0,1,0]],[[0,0,0],[1,1,1],[0,0,1]],[[0,1,0],[0,1,0],[1,1,0]]] }
  ];

  // Призы за ряды, комбо и уровни. Картинка открывается, когда условие уже случилось. Зовётся отсюда.
  var PRIZES = [
    { id: "first-line", img: "yt-prize-line.jpg", title: "Порядок в трёшке", desc: "Первый полный ряд. Линолеум лёг ровно, Юрец орёт, что так и задумал." },
    { id: "yurtris-quad", img: "yt-prize-quad.jpg", title: "Четыре этажа", desc: "Четыре ряда одним падением. Это и есть Юртрис, не спорь с двором." },
    { id: "level-3", img: "yt-prize-kiosk.jpg", title: "Свой в киоске", desc: "Третий уровень, вечерний Шотман. В ларьке уже кивают." },
    { id: "level-4", img: "yt-prize-disc.jpg", title: "Диск «Радуги»", desc: "Четвёртый уровень. Диск крутится, двор уже не спит." },
    { id: "combo-streak", img: "yt-prize-combo.jpg", title: "Холодная голова", desc: "Три уборки подряд, без пустой постановки. Редкость для этого двора." },
    { id: "hall-of-fame", img: "yt-prize-hall.jpg", title: "Легенда двора", desc: "Пять тысяч очков за одну партию. Корона кривая, но своя." },
    { id: "champion-5", img: "yt-prize-ladle.jpg", title: "Золотой половник", desc: "Пятый уровень снят. Зинаида это не признает, половник признает." },
    { id: "night-shift", img: "yt-prize-night.jpg", title: "Ночная смена", desc: "Шестой уровень: снизу полез мусор. Помойка не спит." },
    { id: "level-7", img: "yt-prize-dawn.jpg", title: "Киоск до утра", desc: "Седьмой уровень. Газета кончилась, мел нет." },
    { id: "level-8", img: "yt-prize-granny.jpg", title: "Бабка не спит", desc: "Восьмой уровень. Мусор снизу, половник сверху." },
    { id: "level-9", img: "yt-prize-pass.jpg", title: "Смена Лысого", desc: "Девятый уровень. Пропуск не спросили, стакан спросили." },
    { id: "champion-10", img: "yt-prize-emperor.jpg", title: "Императорский стакан", desc: "Десятый уровень пройден. Стакан пустой, корона бумажная, двор помнит." },
    { id: "ten-k", img: "yt-prize-ten.jpg", title: "Десять тысяч", desc: "Десять тысяч за одну партию. Калькулятор кивает, корона кривая." }
  ];
  var BARKS = [
    "Жизнь без шавермы — пустая хрень. Жизнь без ряда — тоже.",
    "Шаверму в лаваш, фигуру в щель. Ложись ровно, лох.",
    "Это не моё. Дед с войны принёс эту ступеньку.",
    "Я бог Шотмана, а вы тараканы в моём стакане.",
    "Я царь линолеума. Скидку ставлю сам, рядом, в щель.",
    "Граната — мой талисман. Четыре ряда — мой залп.",
    "Не сажайте меня, я просто хотел следующий квадрат.",
    "Я легенда. Калькулятор кивает, Гоша каркает сбоку.",
    "Бери лаваш и вали. Фигуру оставь, она ещё падает.",
    "Кастян, я не бухаю. Я инвестирую в буфер.",
    "Светка, ряд собрался. Трубку можно не брать.",
    "Гоша, каркай тише. Я замедлил двор на полминуты.",
    "Менты у ног, мусор снизу. Обычный вторник на Шотмана.",
    "Купола сами выросли. Я только крутил квадрат.",
    "Толик, «Путинку» в щель не лей. Поверни ступеньку.",
    "Зинаида, половник — это Т. Я так в рассказе и орал.",
    "Лысый, рулон не влезает. Это угол, не скидка.",
    "НЛО село на бак. Я посадил фигуру в другой угол."
  ];

  // Описание фигуры по id. Мусор возвращает серую заглушку, чужой id — Юрца. Зовётся отсюда.
  function pieceBy(id) {
    if (id === "garbage") return { id: "garbage", name: "", badge: "", accent: "#5c564c", dark: "#2a2824", light: "#8a8478" };
    var i;
    for (i = 0; i < PIECES.length; i++) if (PIECES[i].id === id) return PIECES[i];
    return PIECES[0];
  }
  // Читает JSON из localStorage. Битый ключ отдаёт запасное значение.
  function readJson(key, fb) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fb;
      var v = JSON.parse(raw);
      return v == null ? fb : v;
    } catch (e) { return fb; }
  }
  // Пишет JSON. Ошибку хранилища глотает, игру не роняет. Зовётся отсюда.
  function writeJson(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
  }
  // Урок уже видели. Берётся, чтобы не открывать его на каждом заходе.
  function ytLearnDone() {
    try { if (localStorage.getItem("yurec-learn-done-yt") === "1") return true; } catch (e) {}
    return !!readJson(TUT_KEY, false);
  }
  // Игрок сам выключил повтор урока. Зовётся отсюда.
  function ytLearnOff() {
    if (!ytLearnDone()) return false;
    try { return localStorage.getItem("yurec-learn-off-yt") === "1"; } catch (e) { return false; }
  }
  // Помечает урок пройденным. Зовётся отсюда.
  function ytLearnMark() {
    try { localStorage.setItem("yurec-learn-done-yt", "1"); } catch (e) {}
  }
  // Включает или выключает повтор урока. Пока урок не пройден — не трогает флаг. Зовётся отсюда.
  function ytLearnSet(off) {
    if (!ytLearnDone()) return;
    try { localStorage.setItem("yurec-learn-off-yt", off ? "1" : "0"); } catch (e) {}
  }
  // Звук не выключен. Ключ общий с остальными играми. Зовётся отсюда.
  function soundOn() {
    try { return localStorage.getItem("yurec-sound") !== "0"; } catch (e) { return true; }
  }
  // Экранирует строку для HTML. Зовётся, когда имя и реплика идут в вёрстку.
  function esc(s) {
    var amp = "&" + "amp;";
    var lt = "&" + "lt;";
    var quot = "&" + "quot;";
    return String(s == null ? "" : s).replace(/&/g, amp).replace(/</g, lt).replace(/"/g, quot);
  }

  // Собирает меню, стакан и цикл внутри host. Наружу отдаёт destroy.
  function mount(host) {
    host.innerHTML = "";
    host.classList.add("av-shell");
    try {
      document.documentElement.classList.add("av-nodock");
      document.body.classList.add("av-nodock");
    } catch (e) {}

    var audio = null;
    // Короткий тон фигуры, ряда и проигрыша. Молчит, если звук выключен. Зовётся отсюда.
    function beep(freq, ms, type, gain, delay) {
      if (!soundOn()) return;
      try {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return;
        if (!audio) audio = new AC();
        if (audio.state === "suspended") audio.resume();
        var t0 = audio.currentTime + (delay || 0) / 1000;
        var o = audio.createOscillator();
        var g = audio.createGain();
        o.type = type || "square";
        o.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(gain || 0.05, t0);
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + ms / 1000);
        o.connect(g); g.connect(audio.destination);
        o.start(t0); o.stop(t0 + ms / 1000 + 0.02);
      } catch (e) {}
    }

    var head = document.createElement("div");
    head.className = "av-head yt-head";
    head.innerHTML = '<button type="button" class="av-title">Юртрис</button>';
    var pauseBtn = document.createElement("button");
    pauseBtn.type = "button";
    pauseBtn.className = "av-pause";
    pauseBtn.textContent = "Играть";
    head.appendChild(pauseBtn);

    var hud = document.createElement("div");
    hud.className = "av-hud";
    hud.hidden = true;
    hud.innerHTML = '<span class="av-score av-score-y"><i>счёт</i><b id="yt-score">0</b></span><span class="av-score av-score-z"><i>цель</i><b id="yt-goal">1200</b></span>';
    var bark = document.createElement("p");
    bark.className = "yt-bark";
    bark.id = "yt-bark";
    bark.hidden = true;

    var wrap = document.createElement("div");
    wrap.className = "av-stage";
    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-label", "Юртрис");
    var side = document.createElement("aside");
    side.className = "yt-side";
    side.hidden = true;
    side.innerHTML =
      '<div class="yt-next"><b>ДАЛЬШЕ</b><span id="yt-next-meta"></span><div id="yt-next-cells"></div></div>' +
      '<div class="yt-side-keys">' +
        '<button type="button" class="yt-hold" data-yt="hold">БУФЕР</button>' +
        '<button type="button" data-yt="left" aria-label="Влево"><svg viewBox="0 0 24 24"><path d="M19 12H6M12 6l-6 6 6 6"/></svg></button>' +
        '<button type="button" data-yt="right" aria-label="Вправо"><svg viewBox="0 0 24 24"><path d="M5 12h13M12 6l6 6-6 6"/></svg></button>' +
        '<button type="button" data-yt="rot" aria-label="Поворот"><svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M20 4.5V10h-5.5"/></svg></button>' +
        '<button type="button" data-yt="soft" aria-label="На клетку"><svg viewBox="0 0 24 24"><path d="M12 5v13M7 13l5 5 5-5"/></svg></button>' +
        '<button type="button" data-yt="hard" aria-label="В пол"><svg viewBox="0 0 24 24"><path d="M7 4l5 5 5-5M7 11l5 5 5-5M6 21h12"/></svg></button>' +
      "</div>";
    var split = document.createElement("div");
    split.className = "yt-split";
    split.appendChild(canvas);
    split.appendChild(side);
    wrap.appendChild(split);
    var veil = document.createElement("div");
    veil.className = "av-pause-veil yt-veil";
    veil.hidden = true;
    veil.textContent = "Пауза";
    wrap.appendChild(veil);
    var coach = document.createElement("div");
    coach.className = "yt-coach";
    coach.hidden = true;
    wrap.appendChild(coach);

    var menu = document.createElement("div");
    menu.className = "av-menu yt-menu";
    var end = document.createElement("div");
    end.className = "av-end";
    end.hidden = true;
    var sheet = document.createElement("div");
    sheet.className = "av-manual";
    sheet.hidden = true;

    wrap.appendChild(menu);
    wrap.appendChild(end);
    wrap.appendChild(sheet);
    var cheatModal = document.createElement("div");
    cheatModal.className = "av-cheat-modal";
    cheatModal.hidden = true;
    cheatModal.innerHTML =
      '<form class="av-cheat-box" role="dialog" aria-modal="true">' +
        "<p>Чит-код: введите слово</p>" +
        '<input class="av-cheat-in" type="text" placeholder="код" autocomplete="off" />' +
        '<p class="av-cheat-hint">Стакан не сдаётся? Можно схитрить. Гоша смотрит, но молчит.</p>' +
        '<div class="av-cheat-actions"><button type="button" class="av-cheat-cancel">Отмена</button><button type="submit" class="av-cheat-go">Открыть</button></div>' +
      "</form>";
    wrap.appendChild(cheatModal);
    host.appendChild(head);
    host.appendChild(hud);
    host.appendChild(bark);
    host.appendChild(wrap);

    var ctx = canvas.getContext("2d");
    var board = emptyBoard();
    var bag = [];
    var active = null;
    var nextId = null;
    var holdId = null;
    var slowUntil = 0;
    var score = 0;
    var lines = 0;
    var combo = 0;
    var maxCombo = 0;
    var quads = 0;
    var levelIndex = 0;
    // Живое состояние партии: фаза, очки, мешок фигур, удержание и пауза. Зовётся отсюда.
    var phase = "menu";
    var paused = false;
    var dropAcc = 0;
    var lastT = 0;
    var raf = 0;
    var running = true;
    var particles = [];
    var coachStep = readJson(COACH_KEY, 0) || 0;
    var committed = false;
    var pointer = null;
    var sinceGarbage = 0;
    var holdTimer = 0;
    var barkI = Math.floor(Math.random() * BARKS.length);
    var barkAcc = 0;
    var barkWait = 17000;
    // Говорит оболочке, что идёт партия: погружение и флаг матча. Меню это снимает.
    function markMatch(on) {
      try {
        root._yurecMatch = !!on;
        if (root.YurecNative && root.YurecNative.setImmersive) root.YurecNative.setImmersive(!!on);
      } catch (e) {}
    }

    // Пустой стакан 10×20. Зовётся в начале уровня и при сбросе.
    function emptyBoard() {
      var b = [], r, c;
      for (r = 0; r < ROWS; r++) {
        b[r] = [];
        for (c = 0; c < COLS; c++) b[r][c] = null;
      }
      return b;
    }
    // Текущий уровень из LEVELS. Если индекс уехал — берётся первый.
    function level() { return LEVELS[levelIndex] || LEVELS[0]; }
    // Какие уровни уже сданы. Берётся для замков в меню.
    function clears() { return readJson(CLEARS_KEY, {}); }
    // Открыт ли уровень: первый всегда, дальше — только после предыдущей сдачи. Зовётся отсюда.
    function isOpen(n) {
      if (n <= 1) return true;
      var c = clears();
      return !!(c[n - 1] || c[String(n - 1)]);
    }
    // Лучшие строки уровней из памяти. Зовётся при перерисовке меню.
    function levelRows() {
      var raw = readJson(ROWS_KEY, {});
      return raw && typeof raw === "object" ? raw : {};
    }
    // Кнопка одного уровня: открыт, закрыт, его лучший счёт.
    function levelRow(n) {
      var row = levelRows()[String(n)] || {};
      return { w: row.w || 0, l: row.l || 0, best: row.best || 0 };
    }
    // Запоминает исход уровня: очки и победа. Зовётся из finish.
    function noteLevel(won, points) {
      var rows = levelRows();
      var key = String(level().level);
      var row = rows[key] || { w: 0, l: 0, best: 0 };
      if (won) row.w = (row.w || 0) + 1;
      else row.l = (row.l || 0) + 1;
      if (points > (row.best || 0)) row.best = points;
      rows[key] = row;
      writeJson(ROWS_KEY, rows);
    }
    // Короткая подпись уровня в списке меню. Зовётся отсюда.
    function rowLine(n) {
      var row = levelRow(n);
      return "выиграл " + row.w + " · проиграл " + row.l + " · рекорд " + (row.best ? row.best : "нет");
    }
    // Отмечает уровень сданным и открывает следующий. Зовётся только при победе.
    function markClear(n) {
      var c = clears();
      c[String(n)] = 1;
      writeJson(CLEARS_KEY, c);
      try { root.dispatchEvent(new Event("yurec-yt")); } catch (e) {}
    }
    // Какие призы уже открыты. Зовётся отсюда.
    function prizes() {
      var p = readJson(PRIZES_KEY, []);
      return Array.isArray(p) ? p : [];
    }
    // Открывает один приз и пингует ачивки, если он ещё не был открыт.
    function unlock(id) {
      var p = prizes();
      if (p.indexOf(id) >= 0) return;
      p.push(id);
      writeJson(PRIZES_KEY, p);
      beep(880, 120, "sine", 0.06);
      beep(1174, 140, "sine", 0.05, 90);
    }
    // Чит: все уровни и все призы. Зовётся из верного слова ворот.
    function unlockAll() {
      var c = {}, i, ids = [];
      for (i = 1; i <= LEVELS.length; i++) c[String(i)] = 1;
      writeJson(CLEARS_KEY, c);
      for (i = 0; i < PRIZES.length; i++) ids.push(PRIZES[i].id);
      writeJson(PRIZES_KEY, ids);
      try { root.dispatchEvent(new Event("yurec-yt")); } catch (e) {}
      try { root.dispatchEvent(new Event("yurec-fireworks")); } catch (e2) {}
    }
    // Реплика Юрца под стаканом. Сама не чаще, чем позволяет пауза между фразами. Зовётся отсюда.
    function sayBark(force) {
      var live = phase === "play" && !paused && coachStep >= 4;
      bark.hidden = !live;
      if (!live) return;
      if (!force && bark.textContent) return;
      barkI = (barkI + 1) % BARKS.length;
      bark.textContent = BARKS[barkI];
      barkAcc = 0;
      barkWait = 15000 + Math.random() * 5000;
    }
    // Следующая фигура из мешка. Мешок пуст — перемешивает всех семерых заново. Зовётся отсюда.
    function pull() {
      if (!bag.length) {
        bag = PIECES.map(function (p) { return p.id; });
        var i, j, t;
        for (i = bag.length - 1; i > 0; i--) {
          j = Math.floor(Math.random() * (i + 1));
          t = bag[i]; bag[i] = bag[j]; bag[j] = t;
        }
      }
      return bag.pop();
    }
    // Клетки фигуры в этом повороте. Зовётся из столкновения и отрисовки.
    function matrix(id, rot) {
      var def = pieceBy(id);
      var i = ((rot % def.rots.length) + def.rots.length) % def.rots.length;
      return def.rots[i];
    }
    // Упирается ли фигура в стену, пол или занятую клетку. Зовётся отсюда.
    function hits(id, rot, col, row) {
      var mat = matrix(id, rot), r, c, br, bc;
      for (r = 0; r < mat.length; r++) for (c = 0; c < mat[r].length; c++) {
        if (!mat[r][c]) continue;
        bc = col + c; br = row + r;
        if (bc < 0 || bc >= COLS || br >= ROWS) return true;
        if (br >= 0 && board[br][bc]) return true;
      }
      return false;
    }
    // Ставит следующую фигуру сверху. Если ей нет места — стакан закрыт. Зовётся отсюда.
    function spawn() {
      if (!nextId) nextId = pull();
      var id = nextId;
      nextId = pull();
      var mat = matrix(id, 0);
      var col = Math.floor((COLS - mat[0].length) / 2);
      var row = 0;
      var r, seen = false;
      for (r = 0; r < mat.length; r++) {
        if (mat[r].some(function (v) { return v; })) { seen = true; break; }
      }
      if (seen) row = -r;
      if (hits(id, 0, col, row)) {
        finish(false, "Стакан забит до потолка. Смена окончена.");
        return false;
      }
      active = { id: id, rot: 0, col: col, row: row };
      dropAcc = 0;
      paintNext();
      return true;
    }
    // Превью следующей фигуры на рейке. Зовётся отсюда.
    function paintNext() {
      var meta = document.getElementById("yt-next-meta");
      var box = document.getElementById("yt-next-cells");
      if (meta) meta.textContent = slowLabel(performance.now()) || (level().level + " · " + level().speed);
      if (!box) return;
      box.innerHTML = nextId ? miniHtml(nextId, 18) : "";
    }
    // Сколько ещё висит замедление. Пусто — подпись не нужна.
    function slowLabel(now) {
      if (!slowUntil || now >= slowUntil) return "";
      return "медленно " + Math.ceil((slowUntil - now) / 1000);
    }
    // Крошечная сетка фигуры для рейки и удержания. Зовётся отсюда.
    function miniHtml(id, px) {
      var nm = matrix(id, 0);
      var def = pieceBy(id);
      var minR = 99, maxR = -1, minC = 99, maxC = -1, r, c;
      for (r = 0; r < nm.length; r++) for (c = 0; c < nm[r].length; c++) if (nm[r][c]) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
      if (maxR < 0) return "";
      var html = '<div class="yt-mini" style="grid-template-columns:repeat(' + (maxC - minC + 1) + "," + px + 'px)">';
      for (r = minR; r <= maxR; r++) for (c = minC; c <= maxC; c++) {
        html += '<i style="width:' + px + "px;height:" + px + "px" +
          (nm[r][c] ? ";background:" + def.accent + ";box-shadow:inset 0 1px 0 " + def.light : "") + '"></i>';
      }
      return html + "</div>";
    }
    // Рисует удержанную фигуру. Пустое удержание тоже надо показать. Зовётся отсюда.
    function paintHold() {
      var btn = side.querySelector(".yt-hold");
      if (!btn) return;
      if (!holdId) {
        btn.classList.remove("is-full");
        btn.innerHTML = "БУФЕР";
        return;
      }
      btn.classList.add("is-full");
      btn.innerHTML = miniHtml(holdId, 8) + "<span>в буфере</span>";
    }
    // Меняет текущую фигуру с удержанной. Второй раз подряд в той же постановке не даёт.
    function takeHold() {
      if (phase !== "play" || paused) return;
      if (!holdId) {
        if (!active) return;
        holdId = active.id;
        active = null;
        spawn();
        paintHold();
        beep(220, 50, "square", 0.04);
        saveSnap();
        return;
      }
      nextId = holdId;
      holdId = null;
      paintNext();
      paintHold();
      beep(330, 50, "square", 0.04);
      saveSnap();
    }
    // Ряд, куда фигура ляжет при жёстком сбросе. Зовётся каждый кадр призрака.
    function ghostRow() {
      if (!active) return 0;
      var r = active.row;
      while (!hits(active.id, active.rot, active.col, r + 1)) r += 1;
      return r;
    }
    // Текст шага обучения. Прячется, когда пауза или партия не идёт.
    function sayCoach() {
      if (ytLearnOff() || coachStep >= 4 || phase !== "play") { coach.hidden = true; return; }
      var linesC = [
        "Веди пальцем влево и вправо — фигура едет по стакану.",
        "Короткий тап по стакану или кнопка ↻ — поворот.",
        "Справа столбик стрелок. Одинарная вниз роняет на клетку, двойная ставит сразу.",
        "Собери полный ряд. До цели уровня — и двор засчитает победу."
      ];
      coach.hidden = false;
      coach.textContent = linesC[coachStep] || "";
    }
    // Закрывает шаг обучения, если игрок только что сделал нужное действие. Зовётся отсюда.
    function bumpCoach(n) {
      if (coachStep !== n) return;
      coachStep = n + 1;
      writeJson(COACH_KEY, coachStep);
      sayCoach();
    }
    // Очки и цель уровня в шапке. Зовётся отсюда.
    function paintHud() {
      var s = document.getElementById("yt-score");
      var g = document.getElementById("yt-goal");
      if (s) s.textContent = String(score);
      if (g) g.textContent = String(level().target);
    }
    // Прячет меню, рейку и паузу под фазу. Зовётся после каждого заметного перехода.
    function syncChrome() {
      var live = phase === "play";
      markMatch(live);
      hud.hidden = !live && phase !== "over" && phase !== "win";
      sayBark(false);
      var showSide = live && !paused;
      side.hidden = !showSide;
      if (phase === "over" || phase === "win") {
        pauseBtn.hidden = true;
      } else {
        pauseBtn.hidden = false;
        pauseBtn.classList.remove("yt-off");
        if (live) {
          pauseBtn.textContent = "Пауза";
          pauseBtn.classList.toggle("is-on", !!paused);
        } else {
          pauseBtn.textContent = "Играть";
          pauseBtn.classList.remove("is-on");
        }
      }
      veil.hidden = !(live && paused);
      if (!(live && !paused)) coach.hidden = true;
      else sayCoach();
    }
    // Лучший счёт десятки. Берётся для плашки меню.
    function bestScore() {
      var list = hallRead();
      return list.length ? (list[0].score || 0) : 0;
    }
    // Своя десятка Юртриса. Чужая таблица сюда не входит. Зовётся отсюда.
    function hallRead() {
      var list = readJson(SCORES_KEY, []);
      if (!Array.isArray(list)) return [];
      list.sort(function (a, b) { return (b.score - a.score) || ((a.at || 0) - (b.at || 0)); });
      return list.slice(0, 10);
    }
    // Кладёт имя и очки в десятку. Пустое имя не пишет.
    function hallPush(name, points) {
      var nick = String(name || "").replace(/^\s+|\s+$/g, "").slice(0, 16);
      if (!nick) return false;
      var list = hallRead();
      list.push({ name: nick, score: points, at: Date.now() });
      list.sort(function (a, b) { return (b.score - a.score) || ((a.at || 0) - (b.at || 0)); });
      writeJson(SCORES_KEY, list.slice(0, 10));
      try { root.dispatchEvent(new Event("yurec-yt")); } catch (e2) {}
      return true;
    }
    // Дата и время записи рекорда. Зовётся в финале и в таблице.
    function stamp(at) {
      var d = new Date(at || Date.now());
      if (isNaN(d.getTime())) return "";
      // Дописывает ноль к числу меньше десяти. Внутренняя для stamp. Зовётся отсюда.
      function z(n) { return n < 10 ? "0" + n : String(n); }
      return z(d.getDate()) + "." + z(d.getMonth() + 1) + "." + d.getFullYear() + ", " + z(d.getHours()) + ":" + z(d.getMinutes());
    }
    // Сколько уровней уже сдано. Зовётся в меню.
    function clearedCount() {
      var c = clears(), n = 0, i;
      for (i = 1; i <= LEVELS.length; i++) if (c[i] || c[String(i)]) n += 1;
      return n;
    }
    var YT_TONE = ["av-diff-easy", "av-diff-mid", "av-diff-hard", "av-diff-love", "av-diff-secret", "av-diff-copper", "av-diff-teal", "av-diff-violet", "av-diff-shot", "av-diff-god"];
    // Список уровней, помощь и плашка рекорда. Зовётся при входе и после читов.
    function paintMenu() {
      var html = '<p class="av-dos">C:\\SHOTMAN> yt</p>' +
        '<h3>Юртрис</h3>' +
        '<p class="av-lead">Ламповый тетрис двора. Десять уровней, цель по очкам. «Играть» продолжает оборванную партию.</p>' +
        '<p class="av-sheet"><b>пройдено: ' + clearedCount() + " / " + LEVELS.length + '</b><span>рекорд: ' + bestScore() + '</span></p>';
      html += '<div class="av-diffs" id="yt-diffs"></div>' +
        '<div class="av-help-rule" role="separator"><span>Помощь</span></div>' +
        '<button type="button" class="av-info yt-help av-learn-open" id="yt-learn">Обучение</button>' +
        '<button type="button" class="av-info yt-help yt-help-about" id="yt-about"' + (ytLearnOff() ? " hidden" : "") + '>Как играть</button>' +
        '<button type="button" class="av-info yt-help yt-help-hall" id="yt-hall">Таблица рекордов</button>' +
        '<button type="button" class="av-info yt-help yt-help-prizes" id="yt-prizes">Призы</button>' +
        '<div class="av-help-rule" role="separator"><span>Разработка</span></div>' +
        '<button type="button" class="av-cheat-btn" id="yt-cheat">Чит-код</button>' +
        '<button type="button" class="av-reset" id="yt-wipe">Сбросить Юртрис</button>' +
        '<div class="av-confirm" id="yt-confirm" hidden><p>Снести рекорды, призы и открытые уровни? Двор это не шутка.</p><div class="av-confirm-row"><button type="button" class="av-confirm-no" id="yt-wipe-no">Оставить</button><button type="button" class="av-confirm-yes" id="yt-wipe-yes">Снести</button></div></div>' +
        '<p class="av-cheat-msg" id="yt-cheat-msg" hidden></p>';
      menu.innerHTML = html;
      menu.hidden = false;
      end.hidden = true;
      var box = menu.querySelector("#yt-diffs");
      LEVELS.forEach(function (lv) {
        var open = isOpen(lv.level);
        var done = !!(clears()[lv.level] || clears()[String(lv.level)]);
        var b = document.createElement("button");
        b.type = "button";
        var tone = YT_TONE[(lv.level - 1) % YT_TONE.length];
        b.className = "av-diff " + tone + (open ? "" : " av-diff-lock");
        b.disabled = !open;
        var sub = !open ? "закрыто · сначала предыдущий"
          : (done ? "пройден · " : "открыт · ") + lv.speed + " · цель " + lv.target + (lv.junk ? " · мусор" : "");
        b.innerHTML = '<span class="av-diff-txt"><b>' + lv.level + ". " + lv.title + "</b><span>" + sub + '</span><span class="yt-row-stat">' + rowLine(lv.level) + "</span></span>";
        if (open) b.addEventListener("click", function () { startLevel(lv.level, false); });
        box.appendChild(b);
      });
      menu.querySelector("#yt-about").onclick = function () { openAbout(); };
      var ytLearnBtn = menu.querySelector("#yt-learn");
      if (ytLearnBtn) ytLearnBtn.onclick = function () { openLearn(); };
      menu.querySelector("#yt-hall").onclick = function () { openHall(); };
      menu.querySelector("#yt-prizes").onclick = function () { openPrizes(); };
      menu.querySelector("#yt-cheat").onclick = function () {
        var box = menu.querySelector("#yt-confirm");
        if (box) box.hidden = true;
        cheatModal.hidden = false;
        var inp = cheatModal.querySelector(".av-cheat-in");
        var hint = cheatModal.querySelector(".av-cheat-hint");
        if (hint) hint.textContent = "Стакан не сдаётся? Можно схитрить. Гоша смотрит, но молчит.";
        if (inp) { inp.value = ""; try { inp.focus(); } catch (e) {} }
      };
      menu.querySelector("#yt-wipe").onclick = function () {
        var box = menu.querySelector("#yt-confirm");
        if (box) box.hidden = false;
      };
      menu.querySelector("#yt-wipe-no").onclick = function () {
        var box = menu.querySelector("#yt-confirm");
        if (box) box.hidden = true;
      };
      menu.querySelector("#yt-wipe-yes").onclick = function () { wipeAll(); };
    }
    // Сносит очки, призы, уроки и снимок. Зовётся из подтверждённого сброса.
    function wipeAll() {
      try {
        localStorage.removeItem(SCORES_KEY);
        localStorage.removeItem(PRIZES_KEY);
        localStorage.removeItem(CLEARS_KEY);
        localStorage.removeItem(ROWS_KEY);
        localStorage.removeItem(SNAP_KEY);
        localStorage.removeItem(COACH_KEY);
      } catch (e) {}
      coachStep = 0;
      try { root.dispatchEvent(new Event("yurec-yt")); } catch (e2) {}
      try { root.dispatchEvent(new Event("yurec-rain")); } catch (e3) {}
      paintMenu();
      var msg = menu.querySelector("#yt-cheat-msg");
      if (msg) { msg.hidden = false; msg.textContent = "Рекорды снесены. Над двором дождь."; }
    }
    // Экран «как играть». Зовётся с кнопки и при первом заходе.
    function openAbout() {
      sheet.hidden = false;
      menu.hidden = true;
      sheet.innerHTML =
        '<p class="av-dos">C:\\SHOTMAN> help</p><h3>Как играть</h3>' +
        '<p class="av-lead">Стакан как в тетрисе: десять клеток в ширину, двадцать в высоту. Семь фигур, у каждой свой цвет: Юрец, Светлана, Зинаида, Толик, Костя, Лысый и Гоша. Букв на клетках нет. Следующая фигура видна сверху, без имени.</p>' +
        '<p class="av-lead">Справа столбик. Сверху маленькая кнопка «Буфер»: забирает летящую фигуру. Потом на ней написано «в буфере». Второй тап подменяет следующую фигуру сохранённой, и карман снова пустой.</p>' +
        '<p class="av-lead">Ниже стрелки, каждая на своём уровне: влево, вправо, поворот, на клетку, сразу в пол. Слов нет, только значки. Одинарная вниз даёт одно очко за клетку. Двойная ставит сразу и даёт два очка за клетку падения.</p>' +
        '<p class="av-lead">Полный ряд исчезает. Один ряд — 100, два — 300, три — 500, четыре — 900. Сумма множится на номер уровня. Четыре ряда разом — Юртрис, и двор на тридцать секунд замедляется до самой тихой скорости.</p>' +
        '<p class="av-lead">Первые пять дворов только быстрее, каждый на 30%. С шестого скорость упирается в потолок, зато снизу лезет серый мусор с одной дыркой. Дырку можно закрыть, если не зевать. Уровень взят, когда счёт дотянул до цели.</p>' +
        '<p class="av-lead">Проигрыш не пишет имя сам. Впиши своё и нажми «Записать рекорд»: в таблицу лягут имя, дата, время и очки.</p>' +
        '<button type="button" class="av-menu-btn" id="yt-back">Назад</button>';
      sheet.querySelector("#yt-back").onclick = closeSheet;
      try { localStorage.setItem(TUT_KEY, "1"); } catch (e) {}
      ytLearnMark();
    }
    // Экран «обучение заново»: включить или выключить повтор подсказок. Зовётся отсюда.
    function openLearn() {
      var done = ytLearnDone();
      var off = ytLearnOff();
      sheet.hidden = false;
      menu.hidden = true;
      sheet.innerHTML =
        '<p class="av-dos">C:\\SHOTMAN> урок</p><h3>Обучение</h3>' +
        '<p class="av-lead">Подсказки и «Как играть» можно выключить. Кнопка живая только после того, как урок пройден до конца хотя бы один раз.</p>' +
        (off ? '<p class="av-lead">Сейчас выключено. Инструкции не лезут.</p>' : "") +
        (done
          ? '<button type="button" class="av-menu-btn av-learn-go" id="yt-learn-go">' + (off ? "Включить обучение" : "Выключить обучение") + "</button>"
          : '<p class="av-lead">Сначала открой «Как играть» и дочитай. Пока урок не закрыт, выключить нельзя.</p><button type="button" class="av-menu-btn" id="yt-learn-lesson">Открыть урок</button>') +
        '<button type="button" class="av-menu-btn" id="yt-learn-back">Назад</button>';
      var go = sheet.querySelector("#yt-learn-go");
      if (go) go.onclick = function () { ytLearnSet(!ytLearnOff()); closeSheet(); paintMenu(); };
      var les = sheet.querySelector("#yt-learn-lesson");
      if (les) les.onclick = function () { openAbout(); };
      sheet.querySelector("#yt-learn-back").onclick = function () { closeSheet(); paintMenu(); };
    }
    // Таблица рекордов поверх меню или финала. Зовётся отсюда.
    function openHall() {
      var list = hallRead();
      var html = '<p class="av-dos">C:\\SHOTMAN> hall</p><h3>Таблица</h3>';
      if (!list.length) html += '<p class="av-lead">Пока пусто. Набери очки — двор запишет.</p>';
      else {
        html += '<ol class="svoya-hall">';
        var i;
        for (i = 0; i < list.length; i++) {
          html += "<li><span>" + (i + 1) + ". " + esc(list[i].name) + "<br>" + esc(list[i].at ? stamp(list[i].at) : (list[i].line || "")) + "</span><b>" + (list[i].score || 0) + "</b></li>";
        }
        html += "</ol>";
      }
      html += '<button type="button" class="av-menu-btn" id="yt-back">Назад</button>';
      sheet.innerHTML = html;
      sheet.hidden = false;
      menu.hidden = true;
      end.hidden = true;
      sheet.querySelector("#yt-back").onclick = closeSheet;
    }
    // Список призов: открытые с картинкой, закрытые без спойлера. Зовётся отсюда.
    function openPrizes() {
      var got = prizes();
      var html = '<p class="av-dos">C:\\SHOTMAN> prizes</p><h3>Призы</h3>';
      var i, on, p;
      for (i = 0; i < PRIZES.length; i++) {
        p = PRIZES[i];
        on = got.indexOf(p.id) >= 0;
        html += '<article class="yt-prize' + (on ? "" : " is-off") + '">';
        if (on) {
          html += '<button type="button" class="yt-zoom" data-open="1" data-src="game/' + esc(p.img) + '" data-title="' + esc(p.title) + '" data-desc="' + esc(p.desc) + '">' +
            '<img src="game/' + esc(p.img) + '" alt="" /></button>';
        } else {
          html += '<button type="button" class="yt-zoom is-locked" data-open="0" data-title="' + esc(p.title) + '" data-desc="' + esc(p.desc) + '">' +
            '<span class="yt-lock">закрыт</span></button>';
        }
        html += "<div><b>" + esc(p.title) + "</b><span>" + (on ? "открыт · жми, двор расскажет" : "ещё нет · картинка спрятана") + "</span></div></article>";
      }
      html += '<button type="button" class="av-menu-btn" id="yt-back">Назад</button>';
      sheet.innerHTML = html;
      sheet.hidden = false;
      menu.hidden = true;
      var cards = sheet.querySelectorAll(".yt-prize");
      var pi;
      for (pi = 0; pi < cards.length; pi++) {
        cards[pi].onclick = function () {
          var btn = this.querySelector(".yt-zoom");
          if (!btn) return;
          openPrizePic(btn.getAttribute("data-src"), btn.getAttribute("data-title"), btn.getAttribute("data-desc"), btn.getAttribute("data-open"));
        };
      }
      sheet.querySelector("#yt-back").onclick = closeSheet;
    }
    // Крупная карточка одного приза. Закрытый приз картинку не отдаёт.
    function openPrizePic(src, title, desc, open) {
      var oldBox = document.getElementById("yt-light");
      if (oldBox && oldBox.parentNode) oldBox.parentNode.removeChild(oldBox);
      var box = document.createElement("div");
      box.id = "yt-light";
      box.className = "yt-lightbox";
      var pic = open === "1" && src
        ? '<img src="' + src + '" alt="" />'
        : '<p class="yt-lock-note">Приз ещё не взят. Картинку двор не показывает.</p>';
      box.innerHTML = pic + '<b>' + esc(title || "") + '</b><p class="yt-tale">' + esc(desc || "") + '</p><button type="button">Закрыть</button>';
      box.addEventListener("click", function (e) {
        if (e.target === box || (e.target && e.target.tagName === "BUTTON")) {
          if (box.parentNode) box.parentNode.removeChild(box);
        }
      });
      document.body.appendChild(box);
    }
    // Прячет верхний лист и возвращает то, что было под ним. Зовётся отсюда.
    function closeSheet() {
      sheet.hidden = true;
      if (phase === "menu") menu.hidden = false;
      else if (phase === "over" || phase === "win") end.hidden = false;
    }
    // Стирает недоигранную партию. Зовётся в финале.
    function clearSnap() {
      try { localStorage.removeItem(SNAP_KEY); } catch (e) {}
    }
    // Пишет живую партию: стакан, фигуру, очки. Меню не пишет. Зовётся отсюда.
    function saveSnap() {
      if (phase !== "play" || !active) return;
      writeJson(SNAP_KEY, {
        v: 1,
        levelIndex: levelIndex,
        board: board,
        active: active,
        nextId: nextId,
        holdId: holdId,
        slowLeft: slowUntil > performance.now() ? Math.round(slowUntil - performance.now()) : 0,
        bag: bag,
        score: score,
        lines: lines,
        combo: combo,
        maxCombo: maxCombo,
        quads: quads,
        sinceGarbage: sinceGarbage
      });
    }
    // Поднимает недоигранную партию. Если снимок битый — остаётся меню.
    function resumeSnap() {
      var s = readJson(SNAP_KEY, null);
      if (!s || !s.board || !s.active) { startLevel(1, false); return; }
      board = s.board;
      active = s.active;
      nextId = s.nextId;
      holdId = s.holdId || null;
      slowUntil = s.slowLeft ? performance.now() + s.slowLeft : 0;
      bag = s.bag || [];
      score = s.score || 0;
      lines = s.lines || 0;
      combo = s.combo || 0;
      maxCombo = s.maxCombo || 0;
      quads = s.quads || 0;
      sinceGarbage = s.sinceGarbage || 0;
      levelIndex = s.levelIndex || 0;
      committed = false;
      particles = [];
      phase = "play";
      paused = true;
      menu.hidden = true;
      end.hidden = true;
      sheet.hidden = true;
      lastT = performance.now();
      paintHud();
      paintHold();
      syncChrome();
      draw();
    }
    // Новый заход в уровень n. keepSnap не стирает снимок, его зовёт подъём партии.
    function startLevel(n, keepSnap) {
      if (!keepSnap) clearSnap();
      levelIndex = Math.max(0, Math.min(LEVELS.length - 1, n - 1));
      board = emptyBoard();
      bag = [];
      nextId = pull();
      holdId = null;
      slowUntil = 0;
      score = 0;
      lines = 0;
      combo = 0;
      maxCombo = 0;
      quads = 0;
      sinceGarbage = 0;
      committed = false;
      particles = [];
      phase = "play";
      paused = false;
      menu.hidden = true;
      end.hidden = true;
      sheet.hidden = true;
      lastT = performance.now();
      dropAcc = 0;
      if (level().startJunk) addGarbage(level().startJunk, true);
      bark.hidden = false;
      bark.textContent = "Уровень " + level().level + ". " + rowLine(level().level) + ".";
      barkAcc = 0;
      barkWait = 17000;
      spawn();
      paintHold();
      paintHud();
      syncChrome();
      if (!raf) raf = requestAnimationFrame(loop);
    }
    // Победа или потолок. Со счётом больше нуля предлагает имя в свою таблицу.
    // Призы за уровень и пороги очков открываются здесь же. Зовётся только из финала.
    function finish(won, text) {
      if (phase === "over" || phase === "win") return;
      phase = won ? "win" : "over";
      paused = false;
      active = null;
      clearSnap();
      noteLevel(!!won, score);
      if (won) {
        markClear(level().level);
        beep(392, 90, "triangle", 0.05);
        beep(523, 90, "triangle", 0.05, 80);
        beep(659, 110, "triangle", 0.05, 160);
        if (level().level >= 3) unlock("level-3");
        if (level().level >= 4) unlock("level-4");
        if (level().level >= 5) unlock("champion-5");
        if (level().level >= 6) unlock("night-shift");
        if (level().level >= 7) unlock("level-7");
        if (level().level >= 8) unlock("level-8");
        if (level().level >= 9) unlock("level-9");
        if (level().level >= 10) unlock("champion-10");
      } else {
        beep(311, 140, "sawtooth", 0.04);
        beep(233, 160, "sawtooth", 0.035, 110);
      }
      if (score >= 5000) unlock("hall-of-fame");
      if (score >= 10000) unlock("ten-k");
      var next = won && level().level < LEVELS.length ? level().level + 1 : 0;
      var askName = score > 0;
      end.innerHTML =
        '<p class="av-dos">C:\\SHOTMAN> ' + (won ? "win" : "over") + "</p><h3>" +
        (won ? "Уровень взят" : "Стакан закрыт") + "</h3>" +
        '<p class="av-lead">' + esc(text || "") + " Счёт " + score + " из " + level().target + ". Уровень «" + esc(level().title) + "».</p>" +
        '<p class="av-sheet"><b>очки: ' + score + "</b><span>" + esc(stamp(Date.now())) + "</span></p>" +
        (askName
          ? '<label class="yt-nick"><span>Имя в таблицу. Дата и очки запишутся сами.</span><input id="yt-nick" maxlength="16" autocomplete="off" placeholder="как тебя записать" /></label>' +
            '<button type="button" class="av-next" id="yt-save">Записать рекорд</button>'
          : "") +
        (!won ? '<button type="button" class="av-again" id="yt-again">Сыграть ещё раз</button>' : "") +
        (next ? '<button type="button" class="av-next" id="yt-next">Следующий уровень</button>' : "") +
        '<button type="button" class="av-info yt-help yt-help-hall" id="yt-end-hall">Таблица рекордов</button>' +
        '<button type="button" class="av-menu-btn" id="yt-menu">В меню</button>';
      end.hidden = false;
      menu.hidden = true;
      syncChrome();
      var saved = false;
      var saveBtn = end.querySelector("#yt-save");
      if (saveBtn) saveBtn.onclick = function () {
        if (saved) return;
        var field = end.querySelector("#yt-nick");
        var nick = field ? field.value : "";
        if (!hallPush(nick, score)) {
          if (field) field.focus();
          return;
        }
        saved = true;
        saveBtn.textContent = "Записано · " + stamp(Date.now());
        saveBtn.disabled = true;
      };
      var again = end.querySelector("#yt-again");
      if (again) again.onclick = function () { startLevel(level().level, false); };
      var nxt = end.querySelector("#yt-next");
      if (nxt) nxt.onclick = function () { startLevel(next, false); };
      end.querySelector("#yt-end-hall").onclick = function () { end.hidden = true; openHall(); };
      end.querySelector("#yt-menu").onclick = goMenu;
      draw();
    }
    // Уходит в меню. Живую партию перед этим пишет в снимок. Зовётся отсюда.
    function goMenu() {
      if (phase === "play") saveSnap();
      phase = "menu";
      paused = false;
      end.hidden = true;
      sheet.hidden = true;
      syncChrome();
      paintMenu();
      draw();
    }
    // Сдвиг фигуры на клетку, если там пусто. Зовётся со стрелок и кнопок рейки.
    function shift(dx) {
      if (phase !== "play" || paused || !active) return;
      if (!hits(active.id, active.rot, active.col + dx, active.row)) {
        active.col += dx;
        beep(220, 30, "square", 0.03);
        bumpCoach(0);
      }
    }
    // Поворот с пинками вбок, если вплотную к стене. Зовётся по кнопке и стрелке вверх.
    function rotate() {
      if (phase !== "play" || paused || !active) return;
      var def = pieceBy(active.id);
      var next = (active.rot + 1) % def.rots.length;
      var kicks = [0, -1, 1, -2, 2], i;
      for (i = 0; i < kicks.length; i++) {
        if (!hits(active.id, next, active.col + kicks[i], active.row)) {
          active.rot = next;
          active.col += kicks[i];
          beep(340, 45, "triangle", 0.04);
          bumpCoach(1);
          return;
        }
      }
    }
    // Мягкий сброс на одну клетку и одно очко. Если ниже занято — постановка. Зовётся отсюда.
    function soft() {
      if (phase !== "play" || paused || !active) return;
      if (!hits(active.id, active.rot, active.col, active.row + 1)) {
        active.row += 1;
        score += 1;
        dropAcc = 0;
        bumpCoach(2);
        paintHud();
      } else lock();
    }
    // Роняет фигуру до призрака и сразу ставит. Очки за пролёт удваиваются.
    function hard() {
      if (phase !== "play" || paused || !active) return;
      var n = 0;
      while (!hits(active.id, active.rot, active.col, active.row + 1)) {
        active.row += 1;
        n += 1;
      }
      score += n * 2;
      bumpCoach(2);
      lock();
    }
    // Поднимает мусор снизу с дыркой. Если верх уже занят — поражение. Зовётся отсюда.
    function addGarbage(n, silent) {
      var k, hole, row, c, guard;
      for (k = 0; k < n; k++) {
        if (board[0].some(function (cell) { return !!cell; })) {
          if (!silent) finish(false, "Мусор дошёл до потолка.");
          return false;
        }
        hole = Math.floor(Math.random() * COLS);
        row = [];
        for (c = 0; c < COLS; c++) row.push(c === hole ? null : "garbage");
        board.shift();
        board.push(row);
      }
      if (active) {
        guard = 0;
        while (active && hits(active.id, active.rot, active.col, active.row) && guard < 8) {
          active.row -= 1;
          guard += 1;
        }
        if (active && hits(active.id, active.rot, active.col, active.row)) {
          finish(false, "Мусор закрыл фигуру.");
          return false;
        }
      }
      return phase === "play";
    }
    // Искры снятого ряда. Зовётся из lock.
    function burst(row, id) {
      var def = pieceBy(id), c, k;
      for (c = 0; c < COLS; c++) for (k = 0; k < 3; k++) {
        particles.push({
          x: 0, y: 0, col: c, row: row,
          vx: (Math.random() - 0.5) * 90,
          vy: -30 - Math.random() * 70,
          life: 0.35 + Math.random() * 0.2,
          color: k % 2 ? def.light : def.accent
        });
      }
    }
    // Ставит фигуру, снимает полные ряды, начисляет очки и спавнит следующую. Зовётся, когда ниже занято.
    // Четыре ряда — Юртрис. Серия пустых постановок сбрасывает комбо. Зовётся отсюда.
    function lock() {
      if (!active) return;
      var id = active.id, rot = active.rot, col = active.col, row = active.row;
      var mat = matrix(id, rot);
      var r, c, br, bc, topped = false;
      for (r = 0; r < mat.length; r++) for (c = 0; c < mat[r].length; c++) {
        if (!mat[r][c]) continue;
        br = row + r; bc = col + c;
        if (br < 0) topped = true;
        else if (br < ROWS && bc >= 0 && bc < COLS) board[br][bc] = id;
      }
      beep(140, 60, "triangle", 0.05);
      var full = [], rr;
      for (rr = 0; rr < ROWS; rr++) {
        if (board[rr].every(function (cell) { return !!cell; })) full.push(rr);
      }
      if (full.length) {
        combo += 1;
        if (combo > maxCombo) maxCombo = combo;
        full.forEach(function (rowAt) { burst(rowAt, id); });
        var keep = [];
        var blank;
        for (rr = 0; rr < ROWS; rr++) if (full.indexOf(rr) < 0) keep.push(board[rr]);
        while (keep.length < ROWS) {
          blank = [];
          for (c = 0; c < COLS; c++) blank.push(null);
          keep.unshift(blank);
        }
        board = keep;
        var cleared = full.length;
        lines += cleared;
        var base = LINE_SCORES[cleared] || cleared * 200;
        var bonus = combo > 1 ? (combo - 1) * 50 * level().level : 0;
        var gained = base * level().level + bonus;
        score += gained;
        if (cleared >= 4) {
          quads += 1;
          unlock("yurtris-quad");
          slowUntil = performance.now() + 30000;
          bark.hidden = false;
          bark.textContent = "Четыре ряда. Тридцать секунд тишины, как утро на Шотмана.";
          barkAcc = 0;
          [523, 659, 784, 1046].forEach(function (f, i) { beep(f, 100, "square", 0.05, i * 70); });
        } else {
          for (var i = 0; i < cleared; i++) beep(440 + i * 90, 70, "square", 0.04, i * 50);
        }
        unlock("first-line");
        if (combo >= 3) unlock("combo-streak");
        bumpCoach(3);
        if (cleared < 4) sayBark(true);
      } else combo = 0;
      if (score >= 5000) unlock("hall-of-fame");
      if (score >= 10000) unlock("ten-k");
      paintHud();
      if (score >= level().target) {
        finish(true, "Цель взята. Двор кивает.");
        return;
      }
      if (topped && !full.length) {
        finish(false, "Верхняя кромка закрыта.");
        return;
      }
      if (!full.length && level().junk) {
        sinceGarbage += 1;
        if (sinceGarbage >= level().junk) {
          sinceGarbage = 0;
          if (!addGarbage(1, false)) return;
        }
      }
      spawn();
    }
    // Подгоняет буфер холста под отданный прямоугольник. Сам 9:16 не вычисляет: это оболочка. Зовётся отсюда.
    function layout() {
      var w = canvas.clientWidth || wrap.clientWidth || 320;
      var h = canvas.clientHeight || wrap.clientHeight || 480;
      var dpr = Math.min(2, root.devicePixelRatio || 1);
      canvas.width = Math.max(2, Math.floor(w * dpr));
      canvas.height = Math.max(2, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { w: w, h: h };
    }
    // Скруглённый контур клетки. Зовётся из drawBlock.
    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    // Одна клетка фигуры. Призрак — только контур, живая — заливка героя. Зовётся отсюда.
    function drawBlock(x, y, size, id, ghost) {
      var def = pieceBy(id);
      var pad = Math.max(1, size * 0.08);
      if (ghost) {
        ctx.strokeStyle = def.accent;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 2;
        roundRect(x + pad, y + pad, size - pad * 2, size - pad * 2, 4);
        ctx.stroke();
        ctx.globalAlpha = 1;
        return;
      }
      var g = ctx.createLinearGradient(x, y, x, y + size);
      g.addColorStop(0, def.light);
      g.addColorStop(0.45, def.accent);
      g.addColorStop(1, def.dark);
      roundRect(x + pad, y + pad, size - pad * 2, size - pad * 2, 5);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.35)";
      ctx.stroke();
    }
    // Ставит кнопки рейки напротив стакана, а не поверх шапки. Зовётся отсюда.
    function placeKeys(oy, wellH) {
      var keys = side.querySelector(".yt-side-keys");
      var next = side.querySelector(".yt-next");
      if (!keys) return;
      var kh = keys.offsetHeight || 0;
      if (!kh) return;
      var minTop = (next ? next.offsetHeight : 0) + 6;
      var top = oy + (wellH - kh) / 2 - 18;
      if (top < minTop) top = minTop;
      var maxTop = side.clientHeight - kh - 2;
      if (maxTop < minTop) maxTop = minTop;
      if (top > maxTop) top = maxTop;
      keys.style.top = Math.round(top) + "px";
    }
    // Спокойный стакан, когда партии нет: меню и пауза не крутят фигуры. Зовётся отсюда.
    function drawIdle(w, h) {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1a140c");
      g.addColorStop(1, "#0c0d10");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      var cell = Math.floor(Math.min((w - 28) / COLS, (h - 28) / ROWS));
      if (cell < 8) cell = 8;
      var ox = Math.floor((w - cell * COLS) / 2);
      var oy = Math.floor((h - cell * ROWS) / 2);
      ctx.fillStyle = "#16140f";
      roundRect(ox - 6, oy - 6, cell * COLS + 12, cell * ROWS + 12, 10);
      ctx.fill();
      ctx.strokeStyle = "rgba(201,162,39,.45)";
      ctx.lineWidth = 2;
      ctx.stroke();
      var r, c;
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
        ctx.fillStyle = (r + c) % 2 ? "rgba(255,255,255,.025)" : "rgba(0,0,0,.2)";
        ctx.fillRect(ox + c * cell, oy + r * cell, cell - 1, cell - 1);
      }
      ctx.fillStyle = "rgba(0,0,0,.16)";
      for (r = 0; r < h; r += 3) ctx.fillRect(0, r, w, 1);
    }
    // Кадр стакана: поле, призрак, фигура, искры. Логику падения не двигает. Зовётся отсюда.
    function draw() {
      var box = layout();
      var w = box.w, h = box.h;
      if (phase !== "play" || paused) {
        drawIdle(w, h);
        return;
      }
      ctx.fillStyle = "#07080c";
      ctx.fillRect(0, 0, w, h);
      var cell = Math.floor(Math.min((w - 8) / COLS, (h - 8) / ROWS));
      if (cell < 8) cell = 8;
      var ox = Math.floor((w - cell * COLS) / 2);
      var oy = Math.floor((h - cell * ROWS) / 2);
      placeKeys(oy, cell * ROWS);
      ctx.fillStyle = "#12140f";
      roundRect(ox - 6, oy - 6, cell * COLS + 12, cell * ROWS + 12, 10);
      ctx.fill();
      ctx.strokeStyle = "#c9a227";
      ctx.lineWidth = 2;
      ctx.stroke();
      var r, c;
      for (r = 0; r < ROWS; r++) for (c = 0; c < COLS; c++) {
        ctx.fillStyle = (r + c) % 2 ? "rgba(255,255,255,.03)" : "rgba(0,0,0,.15)";
        ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
        if (board[r] && board[r][c]) drawBlock(ox + c * cell, oy + r * cell, cell, board[r][c], false);
      }
      if (active && phase === "play") {
        var gr = ghostRow();
        var mat = matrix(active.id, active.rot);
        for (r = 0; r < mat.length; r++) for (c = 0; c < mat[r].length; c++) if (mat[r][c]) {
          var br = gr + r;
          if (br >= 0) drawBlock(ox + (active.col + c) * cell, oy + br * cell, cell, active.id, true);
        }
        for (r = 0; r < mat.length; r++) for (c = 0; c < mat[r].length; c++) if (mat[r][c]) {
          br = active.row + r;
          if (br >= 0) drawBlock(ox + (active.col + c) * cell, oy + br * cell, cell, active.id, false);
        }
      }
      var i, p;
      for (i = particles.length - 1; i >= 0; i--) {
        p = particles[i];
        p.life -= 0.016;
        p.vy += 180 * 0.016;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.life * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(ox + p.col * cell + p.vx * (0.4 - p.life), oy + p.row * cell + (0.4 - p.life) * p.vy, 4, 4);
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = "rgba(0,0,0,.12)";
      for (r = 0; r < h; r += 3) ctx.fillRect(0, r, w, 1);
    }
    // Кадр анимации. Копит время падения по скорости уровня. На паузе только рисует. Зовётся отсюда.
    function loop(t) {
      if (!running) return;
      raf = requestAnimationFrame(loop);
      var dt = Math.min(48, t - (lastT || t));
      lastT = t;
      if (phase === "play" && !paused && active) {
        barkAcc += dt;
        if (barkAcc > barkWait) sayBark(true);
        dropAcc += dt;
        var step = (slowUntil && t < slowUntil) ? BASE_DROP : level().drop;
        var metaSlow = document.getElementById("yt-next-meta");
        if (metaSlow) {
          var slowText = slowLabel(t) || (level().level + " · " + level().speed);
          if (metaSlow.textContent !== slowText) metaSlow.textContent = slowText;
        }
        while (dropAcc >= step && phase === "play" && active) {
          dropAcc -= step;
          if (!hits(active.id, active.rot, active.col, active.row + 1)) active.row += 1;
          else { lock(); break; }
        }
      }
      if (phase === "play" || phase === "over" || phase === "win" || particles.length) draw();
    }
    // Ставит или снимает паузу в живой партии. Меню и финал не трогает. Зовётся отсюда.
    function setPause(on) {
      if (phase !== "play") return;
      paused = !!on;
      if (!paused) lastT = performance.now();
      syncChrome();
      saveSnap();
    }
    pauseBtn.addEventListener("click", function () {
      if (phase === "menu") {
        var snap = readJson(SNAP_KEY, null);
        if (snap && snap.board && snap.active) resumeSnap();
        else {
          var pick = 1, i, done;
          var map = clears();
          for (i = 0; i < LEVELS.length; i++) {
            done = !!(map[LEVELS[i].level] || map[String(LEVELS[i].level)]);
            if (isOpen(LEVELS[i].level) && !done) { pick = LEVELS[i].level; break; }
          }
          startLevel(pick, false);
        }
        return;
      }
      if (phase === "play") setPause(!paused);
    });
    // Повтор кнопки, пока палец держит. Зовётся для сдвига и мягкого сброса.
    function bindHold(btn, fn, slow) {
      // Снимает повтор кнопки. Зовётся, когда палец отпущен.
      function stop() {
        if (holdTimer) { clearInterval(holdTimer); holdTimer = 0; }
      }
      btn.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        if (phase !== "play") return;
        fn();
        stop();
        holdTimer = setInterval(fn, slow ? 70 : 110);
      });
      btn.addEventListener("pointerup", stop);
      btn.addEventListener("pointercancel", stop);
      btn.addEventListener("pointerleave", stop);
    }
    var keyBtns = side.querySelectorAll("button");
    var ki;
    for (ki = 0; ki < keyBtns.length; ki++) {
      (function (btn) {
        var kind = btn.getAttribute("data-yt");
        if (kind === "left") bindHold(btn, function () { shift(-1); draw(); });
        else if (kind === "right") bindHold(btn, function () { shift(1); draw(); });
        else if (kind === "soft") bindHold(btn, function () { soft(); draw(); }, true);
        else if (kind === "rot") btn.addEventListener("click", function () { rotate(); draw(); });
        else if (kind === "hard") btn.addEventListener("click", function () { hard(); draw(); });
        else if (kind === "hold") btn.addEventListener("click", function () { takeHold(); draw(); });
      })(keyBtns[ki]);
    }
    canvas.addEventListener("pointerdown", function (e) {
      if (phase !== "play" || paused) return;
      pointer = { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, moved: false };
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!pointer || phase !== "play" || paused) return;
      var cellGuess = 28;
      var dx = e.clientX - pointer.x;
      var dy = e.clientY - pointer.y;
      if (Math.abs(e.clientX - pointer.ox) + Math.abs(e.clientY - pointer.oy) > 14) pointer.moved = true;
      while (dx <= -cellGuess) { shift(-1); pointer.x -= cellGuess; dx += cellGuess; }
      while (dx >= cellGuess) { shift(1); pointer.x += cellGuess; dx -= cellGuess; }
      while (dy >= cellGuess) { soft(); pointer.y += cellGuess; dy -= cellGuess; }
      draw();
    });
    // Отпускание пальца на рейке. Гасит повтор, чтобы фигура не ехала сама. Зовётся отсюда.
    function endPointer(e) {
      if (!pointer) return;
      var moved = pointer.moved;
      pointer = null;
      if (!moved && phase === "play" && !paused) { rotate(); draw(); }
    }
    canvas.addEventListener("pointerup", endPointer);
    canvas.addEventListener("pointercancel", function () { pointer = null; });
    // Клавиатура: стрелки, поворот, удержание, пауза. В меню почти молчит. Зовётся отсюда.
    function onKey(e) {
      if (phase !== "play") return;
      var k = e.key;
      if (k === "ArrowLeft") { shift(-1); e.preventDefault(); }
      else if (k === "ArrowRight") { shift(1); e.preventDefault(); }
      else if (k === "ArrowDown") { soft(); e.preventDefault(); }
      else if (k === "ArrowUp" || k === "x" || k === "X") { rotate(); e.preventDefault(); }
      else if (k === " " || k === "Spacebar") { hard(); e.preventDefault(); }
      else if (k === "p" || k === "P" || k === "Escape") { setPause(!paused); e.preventDefault(); }
      draw();
    }
    root.addEventListener("keydown", onKey);
    // Уход в фон ставит паузу живой партии, чтобы фигура не упала вслепую. Зовётся отсюда.
    function onVis() {
      if (document.hidden && phase === "play" && !paused) setPause(true);
    }
    document.addEventListener("visibilitychange", onVis);
    // Перерисовка после поворота экрана, если это не меню. Зовётся отсюда.
    function onResize() { if (phase !== "menu") draw(); }
    root.addEventListener("resize", onResize);

    // «Назад» оболочки. Сначала закрывает лист, потом пауза, потом меню. Зовётся отсюда.
    function gameBack() {
      if (cheatModal && !cheatModal.hidden) { cheatModal.hidden = true; return true; }
      if (sheet && !sheet.hidden) { closeSheet(); return true; }
      if (phase === "over" || phase === "win") { goMenu(); return true; }
      if (phase === "play" && !paused) { setPause(true); return true; }
      if (phase === "play" && paused) { goMenu(); return true; }
      return false;
    }
    root.__yurecPlayBack = gameBack;
    root.__ytSave = saveSnap;
    cheatModal.querySelector(".av-cheat-cancel").addEventListener("click", function () {
      cheatModal.hidden = true;
    });
    cheatModal.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var inp = cheatModal.querySelector(".av-cheat-in");
      var hint = cheatModal.querySelector(".av-cheat-hint");
      var v = String(inp && inp.value || "").replace(/^\s+|\s+$/g, "").toLowerCase().replace(/ё/g, "е");
      if (root.YurecGate && root.YurecGate.cheat(v)) {
        unlockAll();
        cheatModal.hidden = true;
        if (inp) inp.value = "";
        try { root.dispatchEvent(new Event("yurec-matrix")); } catch (eM) {}
        paintMenu();
        var msg = menu.querySelector("#yt-cheat-msg");
        if (msg) {
          msg.hidden = false;
          msg.textContent = "Все уровни и призы открыты. Двор думает, что ты дошёл до конца.";
        }
      } else if (hint) {
        hint.textContent = "Не тот код. Гоша смотрит.";
      }
    });

    paintMenu();
    markMatch(false);
    if (!ytLearnOff() && !readJson(TUT_KEY, false)) openAbout();
    raf = requestAnimationFrame(loop);

    // destroy снимает цикл, звук и хуки оболочки. Живую партию перед уходом пишет в снимок. Зовётся отсюда.
    return {
      destroy: function () {
        running = false;
        markMatch(false);
        if (phase === "play") saveSnap();
        if (raf) cancelAnimationFrame(raf);
        if (holdTimer) clearInterval(holdTimer);
        if (root.__yurecPlayBack === gameBack) root.__yurecPlayBack = null;
        if (root.__ytSave === saveSnap) root.__ytSave = null;
        root.removeEventListener("keydown", onKey);
        root.removeEventListener("resize", onResize);
        document.removeEventListener("visibilitychange", onVis);
        try { if (audio) audio.close(); } catch (e) {}
      }
    };
  }

  root.YurecYt = { mount: mount };
})(window);
