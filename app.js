// Рапорт о привлечении к дисциплинарной ответственности (автономная версия): форма → документ → PDF/PNG.
// Поля формы — это ровно то, что выделено жёлтым в образце; остальной текст фиксирован.
(() => {
  const D = window.VPDOC, C = window.VP_CONFIG || {};
  const $ = id => document.getElementById(id), v = id => $(id).value.trim();
  const ph = (x, p) => x ? x : { ph: p };
  const NB = "\u00A0";
  const nh = s => String(s).replace(/(\d)-(?=\p{L})/gu, "$1\u2011"); // «1-й» не разрываем на строке
  D.persist("vp_me", ["fromPos", "fromRank", "fromPos2", "fromSign"]);
  const DRAFT = ["vTime", "vDate", "chapter", "article", "tName", "tUnit", "tRank", "tStatic", "accName", "measure", "stampOn"];
  const draft = D.persist("vp_raport_draft", DRAFT);
  if (!$("fromPos2").value) $("fromPos2").value = "Военной Полиции";
  const num = D.counter("raport", $("num"));
  $("numNext").addEventListener("click", () => { num.next(); refresh(); });

  // ---------- винительный падеж для «прошу привлечь …» (подсказка, поле можно править) ----------
  const RANK_ACC = {
    "рядовой": "Рядового", "ефрейтор": "Ефрейтора", "младший сержант": "Младшего сержанта", "сержант": "Сержанта",
    "старший сержант": "Старшего сержанта", "старшина": "Старшину", "прапорщик": "Прапорщика", "старший прапорщик": "Старшего прапорщика",
    "младший лейтенант": "Младшего лейтенанта", "лейтенант": "Лейтенанта", "старший лейтенант": "Старшего лейтенанта",
    "капитан": "Капитана", "майор": "Майора", "подполковник": "Подполковника", "полковник": "Полковника",
    "генерал-майор": "Генерал-майора", "генерал-лейтенант": "Генерал-лейтенанта", "генерал-полковник": "Генерал-полковника", "генерал армии": "Генерала армии"
  };
  const acc = (w, isName) => {
    if (!w) return w;
    const l = w.toLowerCase(), cut = n => w.slice(0, -n);
    if (/(ский|цкий|ый|ой|ий)$/.test(l) && !isName) return cut(2) + "ого";
    if (/ий$/.test(l)) return cut(1) + "я";
    if (/ей$/.test(l) || /ай$/.test(l)) return cut(1) + "я";
    if (/[йь]$/.test(l)) return cut(1) + "я";
    if (/а$/.test(l)) return cut(1) + "у";
    if (/я$/.test(l)) return cut(1) + "ю";
    if (!isName && /ец$/.test(l)) return cut(2) + "ца";
    if (/[бвгджзклмнпрстфхцчшщ]$/.test(l)) return w + "а";
    return w;
  };
  function autoAcc() {
    const n = D.parseName(v("tName")), rk = v("tRank");
    if (!n && !rk) return "";
    const r = rk ? (RANK_ACC[rk.toLowerCase()] || D.cap(rk)) : "";
    const first = n ? (v("tName").trim().split(/\s+/).length >= 3 ? D.parseName(v("tName")).fi.split(" ")[1] : D.parseName(v("tName")).fi.split(" ")[1]) : "";
    return [r, n ? acc(n.surname, false) : "", n && first ? acc(first, true) : ""].filter(Boolean).join(" ");
  }
  let accAuto = $("accName").value === "" || $("accName").value === autoAcc();
  ["tName", "tRank"].forEach(id => $(id).addEventListener("input", () => {
    if (accAuto) { $("accName").value = autoAcc(); $("accName").dispatchEvent(new Event("input", { bubbles: true })); }
  }));
  $("accName").addEventListener("input", e => { if (e.isTrusted) accAuto = $("accName").value === "" || $("accName").value === autoAcc(); });

  // ---------- доказательства (добавляемый список) ----------
  function evRow(e) {
    const row = document.createElement("div"); row.className = "ev-card";
    row.innerHTML = `<span class="ev-n"></span><input data-f="desc" list="evTypes" placeholder="Видеофиксация"><input data-f="url" class="link" placeholder="ссылка (необязательно)"><button type="button" class="ev-x" title="Убрать">×</button>`;
    row.querySelector("[data-f=desc]").value = (e && e.desc) || "";
    row.querySelector("[data-f=url]").value = (e && e.url) || "";
    $("evList").appendChild(row); renum();
  }
  const renum = () => [...$("evList").children].forEach((r, i) => r.querySelector(".ev-n").textContent = (i + 1) + ")");
  const evs = () => [...$("evList").children].map(r => ({ desc: r.querySelector("[data-f=desc]").value.trim(), url: r.querySelector("[data-f=url]").value.trim(), row: r })).filter(e => e.desc || e.url);
  const saveEv = () => localStorage.setItem("vp_raport_ev", JSON.stringify(evs().map(e => ({ desc: e.desc, url: e.url }))));
  let savedEv = []; try { savedEv = JSON.parse(localStorage.getItem("vp_raport_ev") || "[]"); } catch (e) {}
  (savedEv.length ? savedEv : [{ desc: "Видеофиксация" }, { desc: "Фотофиксация" }]).forEach(evRow);
  $("evAdd").addEventListener("click", () => { evRow({}); $("evList").lastChild.querySelector("input").focus(); });
  $("evList").addEventListener("click", e => { if (!e.target.classList.contains("ev-x")) return; e.target.closest(".ev-card").remove(); if (!$("evList").children.length) evRow({}); renum(); saveEv(); refresh(); });
  $("evList").addEventListener("input", () => { saveEv(); refresh(); });

  function validate() {
    let ok = D.check(["num", "fromPos", "fromRank", "fromPos2", "fromSign", "vTime", "vDate", "chapter", "article", "tName", "tUnit", "tRank", "tStatic", "accName", "measure"]);
    const list = evs();
    if (!list.length) { const d = $("evList").querySelector("[data-f=desc]"); d.classList.add("bad"); if (ok) d.focus(); ok = false; }
    for (const e of list) {
      const u = e.row.querySelector("[data-f=url]");
      if (e.url && !D.isLink(e.url)) { u.classList.add("bad"); u.focus(); page.status("Это не похоже на ссылку — вставь адрес целиком.", "err"); return false; }
      if (!e.desc) { const d = e.row.querySelector("[data-f=desc]"); d.classList.add("bad"); if (ok) d.focus(); ok = false; }
    }
    return ok;
  }

  // ---------- документ (общий стиль, см. docs.js; порядок и текст — как в образце) ----------
  async function spec() {
    const sign = v("fromSign"), list = evs();
    const raportTo = (C.raportTo || ["Коменданту военного гарнизона", "Воинской части №12132", "Подполковнику", "Махову Максиму Николаевичу"]).slice();
    return {
      docTitle: `Рапорт № ${v("num")} о привлечении к дисциплинарной ответственности`, author: sign,
      headerBlocks: emb => emb ? [{ image: emb, width: 92, alignment: "left", margin: [0, 0, 0, 0] }] : [],
      to: raportTo.concat([["Рапорт №", ph(v("num"), "___")]]), toAlign: "right",
      title: "РАПОРТ", subtitle: "[о привлечении к дисциплинарной ответственности]",
      blocks: [
        { p: ["Я, ", ph(v("fromPos"), "должность"), " Батальона Военной Полиции, в воинском звании ", ph(v("fromRank"), "звание"), ", прошу рассмотреть следующий рапорт на привлечение к дисциплинарной ответственности:"] },
        { p: ["В ", ph(v("vTime"), "__:__"), " по Московскому времени ", ph(D.human(v("vDate")), "__.__.____"), " года, Военнослужащий ", ph(v("tName"), "Имя Фамилия"),
          " состоящий в подразделении ", ph(v("tUnit"), "подразделение"), " в звании ", ph(v("tRank"), "звание"), " с номером удостоверения ", ph(v("tStatic"), "000-000"),
          ", нарушил положение главы ", ph(v("chapter"), "___"), " статьи ", ph(v("article"), "___"), " ", nh(C.charter || "Воинского Устава 1-й мотострелковой бригады"), "."] },
        { p: ["Исходя из ситуации прошу привлечь ", ph(v("accName"), "звание Фамилия Имя"), " с номером удостоверения ", ph(v("tStatic"), "000-000"), ", к дисциплинарной ответственности в виде ", ph(v("measure"), "взыскания"), ". К рапорту прилагаю доказательства дисциплинарного проступка:"], indent: false, align: "left", margin: [0, 0, 0, 2] },
        { nlist: list.length ? list.map(e => ({ r: e.desc, links: e.url ? [{ url: e.url, alt: "" }] : [], single: true })) : [{ ph: "доказательство" }], suffix: ")", align: "left", numW: 16, margin: [0, 0, 0, 10] },
        { p: "Копию данного рапорта направляю Командиру Батальона Военной Полиции и его Заместителям на рассмотрение для решения вопроса о привлечении военнослужащего к дисциплинарной ответственности или иной ответственности." },
        { sign: {
          pos: [ph(v("fromPos"), "Должность"), ph(v("fromPos2"), "Военной Полиции"), NB, ph(v("fromRank"), "Звание")],
          right: [NB, ph(sign, "Фамилия И. О.")],
          image: sign ? await D.signImage({ name: sign.replace(/\./g, " "), stamp: $("stampOn").checked }) : null } }
      ]
    };
  }
  const page = D.wire({ preview: $("preview"), spec, validate, counter: num, base: () => "raport_vzysk_" + (v("num") || "x") });
  function refresh() { page.refresh(); }
  $("form").addEventListener("input", refresh);
  $("form").addEventListener("change", refresh);
  $("clear").addEventListener("click", () => {
    if (!confirm("Очистить данные о нарушении? Данные составителя и счётчик номеров останутся.")) return;
    draft.clear(DRAFT.filter(x => x !== "stampOn"));
    ["vTime", "vDate", "chapter", "article", "tName", "tUnit", "tRank", "tStatic", "accName", "measure"].forEach(id => { $(id).value = ""; $(id).classList.remove("bad"); });
    accAuto = true;
    $("evList").innerHTML = ""; evRow({ desc: "Видеофиксация" }); evRow({ desc: "Фотофиксация" }); saveEv();
    num.next(); page.status(""); refresh();
  });
  window.__vp = { spec, validate, num, evRow };
})();
