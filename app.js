const $ = (id) => document.getElementById(id);
const api = document
  .querySelector('meta[name="quran-api"]')
  .content.replace(/\/$/, "");
const surahs =
  "الفاتحة|البقرة|آل عمران|النساء|المائدة|الأنعام|الأعراف|الأنفال|التوبة|يونس|هود|يوسف|الرعد|إبراهيم|الحجر|النحل|الإسراء|الكهف|مريم|طه|الأنبياء|الحج|المؤمنون|النور|الفرقان|الشعراء|النمل|القصص|العنكبوت|الروم|لقمان|السجدة|الأحزاب|سبأ|فاطر|يس|الصافات|ص|الزمر|غافر|فصلت|الشورى|الزخرف|الدخان|الجاثية|الأحقاف|محمد|الفتح|الحجرات|ق|الذاريات|الطور|النجم|القمر|الرحمن|الواقعة|الحديد|المجادلة|الحشر|الممتحنة|الصف|الجمعة|المنافقون|التغابن|الطلاق|التحريم|الملك|القلم|الحاقة|المعارج|نوح|الجن|المزمل|المدثر|القيامة|الإنسان|المرسلات|النبأ|النازعات|عبس|التكوير|الانفطار|المطففين|الانشقاق|البروج|الطارق|الأعلى|الغاشية|الفجر|البلد|الشمس|الليل|الضحى|الشرح|التين|العلق|القدر|البينة|الزلزلة|العاديات|القارعة|التكاثر|العصر|الفيل|قريش|الماعون|الكوثر|الكافرون|النصر|المسد|الإخلاص|الفلق|الناس".split(
    "|",
  );
const number = (n) => Number(n).toLocaleString("ar-EG", { useGrouping: false });
const reference = (key) => {
  const [s, a] = key.split(":").map(Number);
  return surahs[s - 1] && a
    ? "سورة " + surahs[s - 1] + " · الآية " + number(a)
    : key;
};
const keys = (r) =>
  r.source === "quran"
    ? [r.surahNumber + ":" + r.ayahNumber]
    : r.ayahKeys || [];
const edition = (r) =>
  r.id.startsWith("muyassar:") || r.tafsirGroupId === "muyassar"
    ? "التفسير الميسر"
    : "تفسير";
const title = (r) => keys(r).map(reference).join("، ") || edition(r);
const uid = (r) => r.source + "/" + r.id;
const el = (tag, text, cls) => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (cls) n.className = cls;
  return n;
};
const button = (label, action) => {
  const n = el("button", label, "quiet");
  n.onclick = action;
  return n;
};
let query = "",
  rows = [],
  loaded = null,
  controller,
  selected,
  timer;
const mobile = matchMedia("(max-width:760px)");
function inform(msg) {
  const host = $("reader").open ? $("reader") : document.body;
  host.append($("toast"));
  $("toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 2600);
}
const storageKey = "quransearch.library.v1";
function readLibrary() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(data?.recent) && Array.isArray(data?.bookmarks))
      return data;
  } catch {}
  return { recent: [], bookmarks: [] };
}
function persist(data) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    return true;
  } catch {
    inform("تعذّر الحفظ في هذا المتصفح");
    return false;
  }
}
function saveLabel() {
  const saved = readLibrary().bookmarks.some((b) => b.id === uid(selected));
  $("save").textContent = saved ? "إزالة الفاصل" : "حفظ فاصل";
  $("save").setAttribute("aria-pressed", String(saved));
}
$("save").onclick = () => {
  const data = readLibrary(),
    id = uid(selected);
  if (data.bookmarks.some((b) => b.id === id))
    data.bookmarks = data.bookmarks.filter((b) => b.id !== id);
  else
    data.bookmarks.unshift({
      id,
      q: query,
      label: title(selected),
      excerpt: selected.text.slice(0, 120),
    });
  if (persist(data)) saveLabel();
};
function libraryList(node, items, empty, kind) {
  node.replaceChildren();
  if (!items.length) node.append(el("p", empty));
  for (const item of items) {
    const line = el("div", null, "saved-row");
    const open = button(item.label, () => {
      $("library").close();
      go(item.q);
      if (item.id) go(item.q, item.id);
    });
    if (item.excerpt) open.append(el("small", item.excerpt));
    const remove = button("حذف", () => {
      const data = readLibrary();
      data[kind] = data[kind].filter((x) =>
        kind === "recent" ? x !== item.q : x.id !== item.id,
      );
      persist(data);
      renderLibrary();
      if (selected) saveLabel();
    });
    remove.setAttribute("aria-label", "حذف " + item.label);
    line.append(open, remove);
    node.append(line);
  }
}
function renderLibrary() {
  const data = readLibrary();
  libraryList(
    $("recent"),
    data.recent.map((q) => ({ label: q, q })),
    "لا توجد عمليات بحث سابقة.",
    "recent",
  );
  libraryList(
    $("bookmarks"),
    data.bookmarks,
    "احفظ فاصلًا من شاشة القراءة.",
    "bookmarks",
  );
}
$("openLibrary").onclick = () => {
  renderLibrary();
  $("library").showModal();
};
$("library").querySelector(".close").onclick = () => $("library").close();
function go(q, id) {
  history.replaceState({ ...history.state, y: scrollY }, "");
  const url = new URL(location.href);
  url.search = "";
  if (q) url.searchParams.set("q", q);
  if (id) url.searchParams.set("read", id);
  history.pushState({ detail: !!id, y: id ? scrollY : 0 }, "", url);
  if (!id) window.scrollTo(0, 0);
  route(true);
}
function closeReader() {
  if (history.state?.detail) return history.back();
  const url = new URL(location.href);
  url.searchParams.delete("read");
  history.replaceState({}, "", url);
  route();
}
$("reader").querySelector(".close").onclick = closeReader;
$("reader").oncancel = (e) => {
  e.preventDefault();
  closeReader();
};
function hideReader() {
  if ($("reader").open) $("reader").close();
  document.body.classList.remove("reading");
  selected = null;
}
function related(r) {
  return rows.filter(
    (x) => x.source !== r.source && keys(x).some((k) => keys(r).includes(k)),
  );
}
function showReader(r) {
  selected = r;
  saveLabel();
  const verse = r.source === "quran";
  const linked = related(r);
  $("reference").textContent = title(r);
  $("passage").replaceChildren();
  if (!verse)
    for (const v of linked) $("passage").append(el("p", v.text, "verse"));
  if (!verse) $("passage").append(el("h3", edition(r)));
  $("passage").append(el("div", r.text, verse ? "verse" : "excerpt"));
  $("copy").textContent = verse ? "نسخ الآية" : "نسخ التفسير";
  $("notes").replaceChildren();
  if (verse) {
    $("notes").append(el("h3", "التفسير"));
    if (!linked.length)
      $("notes").append(el("p", "لم يرد تفسير لهذه الآية ضمن نتائج البحث."));
    for (const t of linked)
      $("notes").append(el("strong", edition(t)), el("p", t.text));
  }
  document.body.classList.add("reading");
  if (!$("reader").open) {
    if (mobile.matches) $("reader").showModal();
    else $("reader").show();
  }
  $("reader").scrollTop = 0;
  $("reader").querySelector("button").focus({ preventScroll: true });
}
function display() {
  const id = new URLSearchParams(location.search).get("read");
  $("status").textContent = rows.length
    ? number(rows.length) + " نتيجة في القرآن والتفسير"
    : "لم نجد نتائج. جرّب عبارة أقصر أو كلمات أخرى.";
  $("list").replaceChildren();
  for (const r of rows) {
    const item = el("button", null, "result");
    item.dataset.key = uid(r);
    item.setAttribute("aria-current", String(uid(r) === id));
    const isVerse = r.source === "quran";
    item.append(
      el("small", (isVerse ? "آية" : edition(r)) + "  /  " + title(r)),
    );
    const p = el("p", null, isVerse ? "verse" : "excerpt");
    const i = r.text.indexOf(query);
    if (i >= 0) {
      p.append(
        r.text.slice(0, i),
        el("mark", query),
        r.text.slice(i + query.length),
      );
    } else p.textContent = r.text;
    item.append(p);
    const t = isVerse && related(r)[0];
    if (t) item.append(el("small", edition(t)));
    item.onclick = () => go(query, uid(r));
    $("list").append(item);
  }
  const match = rows.find((r) => uid(r) === id);
  if (match) showReader(match);
  else {
    hideReader();
    if (id) $("status").append(" · تعذّر العثور على النتيجة المشار إليها");
  }
}
async function route(prompt = false) {
  const params = new URLSearchParams(location.search),
    q = (params.get("q") || "").trim(),
    old = selected;
  if (q !== query || prompt) $("q").value = q;
  query = q;
  document.body.classList.toggle("compact", !!q);
  $("examples").hidden = !!q;
  $("output").hidden = !q;
  if (q && loaded === q) {
    display();
    if (old && !selected)
      [...$("list").children]
        .find((b) => b.dataset.key === uid(old))
        ?.focus({ preventScroll: true });
    if (!selected) scrollTo(0, history.state?.y || 0);
    return;
  }
  controller?.abort();
  const req = new AbortController();
  controller = req;
  loaded = null;
  rows = [];
  hideReader();
  $("list").replaceChildren();
  if (!q) return;
  $("status").textContent = "جارٍ البحث…";
  try {
    const res = await fetch(api + "/api/search?" + new URLSearchParams({ q }), {
      signal: req.signal,
    });
    if (req.signal.aborted) return;
    if (!res.ok) throw Error();
    const data = await res.json();
    if (req.signal.aborted) return;
    if (!Array.isArray(data.results)) throw Error();
    rows = data.results;
    loaded = q;
    const library = readLibrary();
    library.recent = [q, ...library.recent.filter((x) => x !== q)].slice(0, 30);
    persist(library);
    display();
    if (!selected) scrollTo(0, history.state?.y || 0);
  } catch {
    if (!req.signal.aborted)
      $("status").replaceChildren(
        "تعذّر تحميل النتائج.",
        button("إعادة المحاولة", () => route()),
      );
  }
}
$("search").onsubmit = (e) => {
  e.preventDefault();
  const q = $("q").value.trim();
  if (q) go(q);
};
for (const [i, text] of [
  "إن مع العسر يسرا",
  "الصبر عند الشدائد",
  "بر الوالدين",
].entries()) {
  const b = el("button", null, "example");
  b.append(
    el("small", i ? "بحث بالموضوع" : "بحث بلفظ الآية"),
    el("strong", text),
    el("span", "←"),
  );
  b.onclick = () => go(text);
  document.querySelector(".examples").append(b);
}
async function clipboard(value, msg) {
  try {
    await navigator.clipboard.writeText(value);
    inform(msg);
  } catch {
    inform("تعذّر النسخ، تحقق من إذن الحافظة");
  }
}
$("copy").onclick = () =>
  clipboard(
    selected.text + " [" + title(selected) + "]",
    selected.source === "quran" ? "تم نسخ الآية" : "تم نسخ التفسير",
  );
$("share").onclick = async () => {
  if (navigator.share) {
    try {
      await navigator.share({ title: title(selected), url: location.href });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  await clipboard(location.href, "تم نسخ رابط المشاركة");
};
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && selected && !$("library").open) {
    e.preventDefault();
    closeReader();
  }
  if (
    (e.metaKey || e.ctrlKey) &&
    e.key.toLowerCase() === "k" &&
    !$("library").open
  ) {
    e.preventDefault();
    if (selected) {
      closeReader();
      setTimeout(() => $("q").focus(), 80);
    } else $("q").focus();
  }
});
window.addEventListener("popstate", () => route());
mobile.addEventListener("change", () => {
  if (selected) {
    $("reader").close();
    showReader(selected);
  }
});
history.scrollRestoration = "manual";

route();
