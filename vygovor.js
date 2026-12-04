// Приказ о привлечении к дисциплинарной ответственности (автономная версия).
// Поля формы — это ровно то, что выделено жёлтым в образце; остальной текст фиксирован.
(() => {
  const D = window.VPDOC, C = window.VP_CONFIG || {};
  const $ = id => document.getElementById(id), v = id => $(id).value.trim();
  const ph = (x, p) => x ? x : { ph: p };
  const NB = "\u00A0";
  const nh = s => String(s).replace(/(\d)-(?=\p{L})/gu, "$1\u2011"); // «1-й» не разрываем на строке
  D.persist("vp_me_prikaz", ["fromPos", "fromRank", "fromSign"]);
  const DRAFT = ["date", "vDate", "vTime", "tRank", "tStatic", "tName", "duty", "stampOn"];
  const draft = D.persist("vp_prikaz_draft", DRAFT);
  if (!$("date").value) $("date").value = D.iso(new Date());
  const num = D.counter("prikaz_dv", $("num"));
  $("numNext").addEventListener("click", () => { num.next(); refresh(); });

  // ---------- нарушенные положения Устава (добавляемый список: глава + пункты) ----------
  function normRow(n) {
    const row = document.createElement("div"); row.className = "norm-card";
    row.innerHTML = `<label class="plab">Глава (заголовок)<input data-f="head" placeholder="ГЛАВА X. Запреты для военнослужащих"></label>
      <label class="plab">Пункты (каждый с новой строки)<textarea data-f="pts" rows="2" placeholder="x.x.x. Запрещается …"></textarea></label><button type="button" class="ev-x" title="Убрать главу">×</button>`;
    row.querySelector("[data-f=head]").value = (n && n.head) || "";
    row.querySelector("[data-f=pts]").value = (n && n.pts) || "";
    $("normList").appendChild(row);
  }
  const norms = () => [...$("normList").children].map(r => ({ row: r, head: r.querySelector("[data-f=head]").value.trim(), pts: r.querySelector("[data-f=pts]").value.split(/\n/).map(s => s.trim()).filter(Boolean) })).filter(n => n.head || n.pts.length);
  const saveNorms = () => localStorage.setItem("vp_prikaz_norms", JSON.stringify([...$("normList").children].map(r => ({ head: r.querySelector("[data-f=head]").value, pts: r.querySelector("[data-f=pts]").value }))));
  let saved = []; try { saved = JSON.parse(localStorage.getItem("vp_prikaz_norms") || "[]"); } catch (e) {}
  (saved.length ? saved : [{}]).forEach(normRow);
  $("normAdd").addEventListener("click", () => { normRow({}); saveNorms(); $("normList").lastChild.querySelector("input").focus(); });
  $("normList").addEventListener("click", e => { if (!e.target.classList.contains("ev-x")) return; e.target.closest(".norm-card").remove(); if (!$("normList").children.length) normRow({}); saveNorms(); refresh(); });
  $("normList").addEventListener("input", () => { saveNorms(); refresh(); });

  const longDate = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ""); return m ? `«${m[3]}» ${D.MONTHS[+m[2] - 1]} ${m[1]} г.` : ""; };

  function validate() {
    let ok = D.check(["num", "date", "vDate", "vTime", "tRank", "tStatic", "tName", "duty", "fromPos", "fromRank", "fromSign"]);
    const list = norms();
    if (!list.length) { const d = $("normList").querySelector("input"); d.classList.add("bad"); if (ok) d.focus(); ok = false; }
    for (const n of list) {
      const h = n.row.querySelector("[data-f=head]"), p = n.row.querySelector("[data-f=pts]");
      if (!n.head) { h.classList.add("bad"); if (ok) h.focus(); ok = false; }
      if (!n.pts.length) { p.classList.add("bad"); if (ok) p.focus(); ok = false; }
    }
    return ok;
  }

  // ---------- документ (общий стиль, см. docs.js; порядок и текст — как в образце) ----------
  async function spec() {
    const sign = v("fromSign"), list = norms();
    const who = [v("tRank"), v("tName"), v("tStatic")].filter(Boolean).join(" ");
    const normBlocks = list.length ? list.map(n => {
      const r = [n.head]; n.pts.forEach(p => { r.push("\n"); r.push(p); });
      return { p: r, indent: false, align: "left", margin: [20, 0, 0, 9] };
    }) : [{ p: [{ ph: "ГЛАВА X. ______" }], indent: false, align: "left", margin: [20, 0, 0, 9] }];
    return {
      docTitle: `Приказ №ДВ - ${v("num")} о привлечении к дисциплинарной ответственности`, author: sign,
      headerBlocks: emb => [
        { text: C.ministry || "МИНИСТЕРСТВО ОБОРОНЫ РОССИЙСКОЙ ФЕДЕРАЦИИ", fontSize: 14, alignment: "left" },
        { text: C.unitFull || "Военная Полиция Общевойсковой бригады Московской области Войсковая часть № 12132", fontSize: 8.5, bold: true, alignment: "left", margin: [0, 1, 0, 6] }
      ].concat(emb ? [{ image: emb, width: 92, alignment: "left" }] : []),
      title: "ПРИКАЗ", titleMargin: [0, 6, 0, 2],
      subtitle: "о привлечении к дисциплинарной ответственности", subtitleOpt: { bold: false, italics: true, fontSize: 11 },
      placeDate: [ph(longDate(v("date")), "«__» ________ 20__ г."), ["№ДВ - ", ph(v("num"), "___")]],
      blocks: [
        { formula: "Установил:", align: "center", size: 13.5, margin: [0, 8, 0, 6] },
        { p: ["Что ", ph(D.human(v("vDate")), "__.__.____"), " года, в ", ph(v("vTime"), "__:__"), " по Московскому времени, Военнослужащий ", ph(who, "звание Имя Фамилия 000-000"),
          " нарушил положения ", nh(C.charterFull || "Воинского Устава 1-й мотострелковой бригады Московской области"), ". А именно:"] }
      ].concat(normBlocks, [
        { p: "В связи с этим:", margin: [0, 0, 0, 2] },
        { formula: "ПРИКАЗЫВАЮ:", align: "center", size: 13.5, margin: [0, 2, 0, 5] },
        { nlist: [
          ["Привлечь военнослужащего ", ph(v("tName"), "Имя Фамилия"), " с номером удостоверения ", ph(v("tStatic"), "000-000"), " к дисциплинарной ответственности в виде выговора с занесением в личное дело."],
          ["Назначить отработку взыскания в виде: ", ph(v("duty"), "Отработка")],
          "Приказ вступает в силу с момента его подписания.",
          "Контроль за настоящим приказом оставляю за собой."
        ], suffix: ".", indent: 35, numW: 16, margin: [0, 0, 0, 6] },
        { sign: {
          pos: [ph(v("fromPos"), "Должность"), NB, ph(v("fromRank"), "Звание")],
          right: [NB, ph(sign, "Фамилия И. О.")],
          image: sign ? await D.signImage({ name: sign.replace(/\./g, " "), stamp: $("stampOn").checked }) : null } }
      ])
    };
  }
  const page = D.wire({ preview: $("preview"), spec, validate, counter: num, base: () => "prikaz_DV-" + (v("num") || "x") });
  function refresh() { page.refresh(); }
  $("form").addEventListener("input", refresh);
  $("form").addEventListener("change", refresh);
  $("clear").addEventListener("click", () => {
    draft.clear(["vDate", "vTime", "tRank", "tStatic", "tName", "duty"]);
    ["vDate", "vTime", "tRank", "tStatic", "tName", "duty"].forEach(id => { $(id).value = ""; $(id).classList.remove("bad"); });
    $("normList").innerHTML = ""; normRow({}); saveNorms();
    num.next(); page.status(""); refresh();
  });
  window.__vp = { spec, validate, num, normRow };
})();
