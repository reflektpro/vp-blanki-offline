// Еженедельный отчёт (автономная версия): критерии → документ → PDF/PNG.
(() => {
  const D = window.VPDOC, C = window.VP_CONFIG || {}, P = window.PROMO;
  const $ = id => document.getElementById(id);
  const v = id => $(id).value.trim();
  const ph = (x, p) => x ? x : { ph: p };
  D.persist("vp_me", ["fromRank", "fromStatic", "fromName", "fromUnit"]);
  // Должность — список из 7 должностей таблицы окладов (по ней считается премия). Хранится отдельно от общих данных бланков,
  // чтобы не затирать свободный текст должности на других страницах; при первом открытии подставляется из него.
  const POS_ALIAS = { "комендант гарнизона": "Комендант Гарнизона", "ком. бат вп": "Ком. Бат. ВП", "ком. бат. вп": "Ком. Бат. ВП", "командир батальона вп": "Ком. Бат. ВП",
    "зам. ком. бат вп": "Зам. Ком. Бат. ВП", "зам. ком. бат. вп": "Зам. Ком. Бат. ВП", "инспектор военной комендатуры": "Инспектор Комендатуры", "инспектор комендатуры": "Инспектор Комендатуры",
    "инструктор вп": "Инструктор ВП", "инспектор вп": "Инспектор ВП", "стажёр вп": "Стажёр ВП", "стажер вп": "Стажёр ВП" };
  try { if (!JSON.parse(localStorage.getItem("vp_week_pos") || "{}").fromPos) { const old = String(JSON.parse(localStorage.getItem("vp_me") || "{}").fromPos || "").trim().toLowerCase().replace(/\s+/g, " ");
    if (POS_ALIAS[old]) localStorage.setItem("vp_week_pos", JSON.stringify({ fromPos: POS_ALIAS[old] })); } } catch (e) {}
  D.persist("vp_week_pos", ["fromPos"]);
  // в тексте документа — обычным регистром («комендант гарнизона», «инспектор комендатуры»)
  const posText = () => v("fromPos").replace(/ Гарнизона$/, " гарнизона").replace(/ Комендатуры$/, " комендатуры");
  // Адресат (блок «Кому»): по умолчанию — по должности и отметке «СС» (с сайта ГУ ВП после входа), можно выбрать вручную.
  // Ключи совпадают с сервером (REPORT_TO в vp-exam worker): gu — прежний адресат, zam_kombrig_rls, kombrig.
  const TO_TEXT = { gu: C.to || "Военному коменданту гарнизона, начальнику ГУ ВП", zam_kombrig_rls: "Заместителю командира бригады по РЛС", kombrig: "Командиру бригады" };
  const TO_KEY = "vp_week_to";
  let toSt = {}; try { toSt = JSON.parse(localStorage.getItem(TO_KEY) || "{}") || {}; } catch (e) {}
  function autoTo() {
    const p = v("fromPos"); if (p === "Ком. Бат. ВП" || p === "Комендант Гарнизона") return "kombrig";
    const me = window.VP_ECO && window.VP_ECO.me; if (me && me.senior) return "zam_kombrig_rls";
    return "gu";
  }
  function syncTo() {
    const sel = $("toSel"); if (!sel) return;
    sel.value = toSt.manual && TO_TEXT[toSt.to] ? toSt.to : autoTo();
    const auto = autoTo(), name = k => (sel.querySelector(`option[value="${k}"]`) || {}).textContent || k;
    $("toHint").innerHTML = toSt.manual && sel.value !== auto ? `Выбрано вручную. По должности — «${D.esc(name(auto))}». <button type="button" class="mini" id="toAuto">по должности</button>`
      : "По умолчанию: командир батальона и комендант гарнизона — командиру бригады, старший состав (СС) — заместителю командира бригады по РЛС, остальные — начальнику ГУ ВП. Можно выбрать вручную.";
    const b = $("toAuto"); if (b) b.onclick = () => { toSt = {}; try { localStorage.removeItem(TO_KEY); } catch (e) {} syncTo(); page.refresh(); };
  }
  const toText = () => TO_TEXT[$("toSel").value] || TO_TEXT.gu;
  $("toSel").addEventListener("change", () => { toSt = { to: $("toSel").value, manual: true }; try { localStorage.setItem(TO_KEY, JSON.stringify(toSt)); } catch (e) {} syncTo(); });
  $("fromPos").addEventListener("change", () => syncTo());
  syncTo();
  const DRAFT = ["date", "fromDate", "toDate", "result", "extra", "stampOn", "showPts"];
  const draft = D.persist("vp_week_draft", DRAFT);
  const num = D.counter("week", $("num"));
  $("numNext").addEventListener("click", () => { num.next(); page.refresh(); });
  const now = new Date();
  if (!$("date").value) $("date").value = D.iso(now);
  // отчётный период — неделя с понедельника по воскресенье
  const monday = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
  function setWeek(mon) { const sun = new Date(mon); sun.setDate(mon.getDate() + 6); $("fromDate").value = D.iso(mon); $("toDate").value = D.iso(sun);
    ["fromDate", "toDate"].forEach(id => $(id).dispatchEvent(new Event("input", { bubbles: true }))); }
  if (!$("fromDate").value || !$("toDate").value) setWeek(monday(now));
  $("wkCur").addEventListener("click", () => { setWeek(monday(new Date())); page.refresh(); weekChanged(); });
  $("wkPrev").addEventListener("click", () => { const m = monday(new Date()); m.setDate(m.getDate() - 7); setWeek(m); page.refresh(); weekChanged(); });
  function weekOfForm() { // понедельник 'YYYY-MM-DD', если период — ровно неделя пн–вс, иначе null
    const f = v("fromDate"), t = v("toDate"); if (!f || !t) return null;
    const a = new Date(f + "T12:00:00"), b = new Date(t + "T12:00:00");
    return a.getDay() === 1 && Math.round((b - a) / 86400000) === 6 ? f : null;
  }

  // Баллы еженедельного отчёта (wk) — из настроек премий сайта ГУ ВП (/api/report-config), единый источник с сервером;
  // без сети — последняя полученная копия (localStorage), до первой загрузки — значения promo-rules.js.
  const CFG_KEY = "vp_report_cfg";
  function applyWk(c) {
    if (!c || !Array.isArray(c.items)) return false; let ch = false;
    c.items.forEach(i => { if (i.group !== "main") return; const a = P.acts.find(x => x.key === i.key); if (a && (typeof i.wk === "number" || i.wk === "n") && a.wk !== i.wk) { a.wk = i.wk; ch = true; } });
    return ch;
  }
  let cachedCfg = null; try { cachedCfg = JSON.parse(localStorage.getItem(CFG_KEY) || "null"); } catch (e) {}
  applyWk(cachedCfg);
  const crit = window.VP_CRIT({ box: $("acts"), acts: P.acts, storeKey: "vp_week_crit", weekly: true, onChange: () => { paint(); page.refresh(); paintPlan(); } });
  function paint() {
    const pts = crit.total();
    $("barText").textContent = pts ? `${pts} ${window.VP_BALLOV(pts)} за неделю (только основная отчётность)` : "0 баллов (считается только основная отчётность)";
    $("barFill").style.width = pts ? "100%" : "0"; $("barFill").classList.toggle("full", pts > 0);
    $("vygNote").classList.toggle("ok", !(crit.n("vzysk") > 0 && crit.n("vygovor") > 0));
    $("result").placeholder = autoResult();
  }
  function autoResult() {
    return `выполнено мероприятий и служебных действий: ${crit.count()}.`;
  }
  // Общий результат по умолчанию — одна строка; баллы — отдельной строкой перед датой.
  const summaryLine = () => ["выполнено мероприятий и служебных действий: ", { t: String(crit.count()), b: true }, "."];
  const pointsLine = () => [{ t: "Общее количество баллов: ", b: true }, { t: String(crit.total()), b: true }];

  async function spec() {
    const n = D.parseName(v("fromName"));
    const att = { n: 0 };
    const showPts = $("showPts").checked;
    const main = crit.docList("main", att, showPts), extra = crit.docList("extra", att, showPts), gu = crit.docList("gu", att, showPts);
    const listItem = (no, label, list, none) => list.length ? { item: no, label, list } : { item: no, label, value: none };
    const rank = v("fromRank") ? D.cap(v("fromRank")) : { ph: "звание" };
    return {
      docTitle: `Еженедельный отчёт № ${v("num")}`, author: v("fromName"),
      to: [[{ t: "Кому: ", b: true }, toText()],
           [{ t: "От: ", b: true }, rank, " ", n ? n.short : { ph: "Фамилия И.О." }, ", ", ph(D.lcFirst(posText()), "должность")]],
      title: "РАПОРТ", subtitle: "О результатах служебной деятельности за отчётную неделю",
      metaLine: ["№ ", ph(v("num"), "___")],
      blocks: [
        { p: "Докладываю Вам о результатах выполнения служебных обязанностей и проведённых мероприятиях за установленный отчётный период." },
        { section: "I. ОБЩИЕ СВЕДЕНИЯ" },
        { item: 1, label: "Военнослужащий", value: [rank, " ", n ? n.fi : { ph: "Фамилия Имя" }, ", номер удостоверения ", ph(v("fromStatic"), "____")] },
        { item: 2, label: "Подразделение и должность", value: [ph(v("fromUnit"), "подразделение"), ", ", ph(D.lcFirst(posText()), "должность")] },
        { item: 3, label: "Отчётный период", value: [ph(D.human(v("fromDate")), "ДД.ММ.ГГГГ"), " — ", ph(D.human(v("toDate")), "ДД.ММ.ГГГГ")] },
        { section: "II. РЕЗУЛЬТАТЫ СЛУЖЕБНОЙ ДЕЯТЕЛЬНОСТИ" },
        listItem(4, "Основная отчётность", main, "не выполнялась."),
        listItem(5, "Дополнительная отчётность", extra, "не выполнялась."),
        listItem(6, "Работа ГУ ВП", gu, "не выполнялась."),
        { section: "III. ИТОГОВАЯ ИНФОРМАЦИЯ" },
        v("result") ? { item: 7, label: "Общий результат работы за неделю", value: v("result") } : { item: 7, label: "Общий результат работы за неделю", list: [summaryLine()], bullet: "dash" },
        { item: 8, label: "Дополнительные сведения", value: v("extra") || "отсутствуют." },
        { space: 4 },
        { p: ["На основании изложенного ", { t: "ПРОШУ", b: true }, " принять настоящий еженедельный отчёт, рассмотреть представленные результаты служебной деятельности и учесть их при оценке моей работы, выдать еженедельную премию."] },
        { sign: {
          before: [pointsLine()], date: ph(D.human(v("date")), "ДД.ММ.ГГГГ"), dateLabel: "Дата подачи", label: "Рапорт составил:", pos: posText(),
          rank, name: n ? n.short : { ph: "Фамилия И.О." },
          image: n ? await D.signImage({ name: v("fromName"), stamp: $("stampOn").checked }) : null } }
      ]
    };
  }
  function validate() {
    if (!D.check(["num", "date", "fromRank", "fromStatic", "fromName", "fromUnit", "fromPos", "fromDate", "toDate"])) return false;
    if (!crit.items().length) { page.status("Отметь, что сделано за неделю.", "err"); return false; }
    if (crit.n("vzysk") > 0 && crit.n("vygovor") > 0 && !confirm("И рапорты на взыскание, и выговоры заполнены. Выговор, выданный этим же рапортом, второй раз считать нельзя. Всё равно выгрузить?")) return false;
    return true;
  }
  const page = D.wire({ preview: $("preview"), spec, validate, counter: num, base: () => "otchet_" + (v("num") || "x") });
  $("form").addEventListener("input", () => page.refresh());
  $("form").addEventListener("change", () => page.refresh());
  $("clear").addEventListener("click", () => {
    if (!confirm("Обнулить всё, что отмечено за эту неделю?")) return;
    crit.reset(); draft.clear(["result", "extra"]); $("result").value = ""; $("extra").value = "";
    num.next(); paint(); page.refresh();
  });
  // ---------- план недели (оффлайн-версия: без отправки на сервер) ----------
  const ECO = window.VP_ECO;
  const fmt = ms => new Date(ms).toLocaleString("ru-RU", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Moscow" });
  const ST = { submitted: ["отправлен", "info"], review: ["на проверке", "warn"], approved: ["принят", "ok"], rejected: ["отклонён", "err"] };
  const LVL = { normal: ["нормальный план выполнен", "ok"], min: ["минимальный план выполнен", "warn"], none: ["минимальный план не выполнен", "err"] };
  let premCfg = cachedCfg && Array.isArray(cachedCfg.plan) ? cachedCfg : null, mine = null;
  function counts() { const c = {}; crit.items().forEach(i => { if (!i.custom) c[i.key] = (c[i.key] || 0) + i.n; }); return c; }
  function paintPlan() {
    const box = $("planBox"); if (!premCfg || !box) return;
    const c = counts();
    const lines = premCfg.plan.map(l => { const got = l.key === "points" ? crit.total() : (l.items || []).reduce((s, k) => s + (c[k] || 0), 0); return { ...l, got }; });
    const lvl = lines.every(l => l.got >= l.normal) ? "normal" : lines.every(l => l.got >= l.min) ? "min" : "none";
    box.hidden = false;
    box.innerHTML = `<div class="plan-head">План недели: <span class="tag ${LVL[lvl][1]}">${LVL[lvl][0]}</span></div>
      <table>${lines.map(l => `<tr><td>${D.esc(l.name)}</td><td class="n ${l.got >= l.normal ? "ok" : l.got >= l.min ? "warn" : "err"}">${l.got}</td><td class="n">мин ${l.min}</td><td class="n">норм ${l.normal}</td></tr>`).join("")}</table>
      <div class="norm-hint">Точный расчёт премии — у руководства после проверки отчёта.</div>`;
  }
  paintPlan();
  function weekChanged() { const w = weekOfForm(); $("wkHint").textContent = w ? "" : "период для отправки — с понедельника по воскресенье одной недели"; }
  $("fromDate").addEventListener("change", weekChanged); $("toDate").addEventListener("change", weekChanged);
  function payload() {
    return { week: weekOfForm(), position: v("fromPos"), addressee: $("toSel").value,
      header: { number: v("num"), date: v("date"), rank: v("fromRank"), name: v("fromName"), static_id: v("fromStatic"), unit: v("fromUnit"), from: v("fromDate"), to: v("toDate"), result: v("result"), extra: v("extra") },
      items: crit.items().map(i => ({ key: i.key, name: i.text, group: i.group, n: i.n, links: i.links, custom: !!i.custom, vp: i.vp, points: i.points })) };
  }
  paint();
  window.__vp = { spec, crit, validate, payload, weekOfForm, autoTo, syncTo };
})();
