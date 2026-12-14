import { buildBookingUrl, wrapAffiliate, buildShareMessage, formatDate, partyText, EXPEDIA_PACKAGES_URL } from "./links.js";
import { DEFAULTS, parseSearch, toQuery, validateSearch, hasSearch } from "./search.js";
import { AFFILIATE_TEMPLATES } from "./config.js";
import { packageSlug, destinationPageUrl } from "./destinations.js";

const $ = (id) => document.getElementById(id);
const form = $("search");
const pad = (n) => String(n).padStart(2, "0");
const isoLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Visitor's local date, YYYY-MM-DD (not UTC). */
function todayLocal() {
  return isoLocal(new Date());
}

function nextDay(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return isoLocal(new Date(y, m - 1, d + 1));
}

function nights(a, b) {
  const t = (iso) => { const [y, m, d] = iso.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 86_400_000);
}

function renderAges(ages) {
  const n = Number($("children").value);
  const list = $("age-list");
  list.replaceChildren();
  for (let i = 0; i < n; i++) {
    const label = document.createElement("label");
    label.append(`גיל ילד ${i + 1}`);
    const sel = document.createElement("select");
    sel.dataset.age = "";
    sel.add(new Option("בחרו גיל", ""));
    for (let a = 0; a <= 17; a++) sel.add(new Option(a === 0 ? "פחות משנה" : String(a), String(a)));
    sel.value = Number.isInteger(ages[i]) && ages[i] >= 0 && ages[i] <= 17 ? String(ages[i]) : "";
    label.append(sel);
    list.append(label);
  }
  $("ages").hidden = n === 0;
}

function currentAges() {
  return [...document.querySelectorAll("[data-age]")].map((s) => (s.value === "" ? NaN : Number(s.value)));
}

function fillForm(s) {
  $("dest").value = s.destination;
  $("in").value = s.checkin;
  $("out").value = s.checkout;
  $("adults").value = String(s.adults);
  $("children").value = String(Math.min(s.childAges.length, 6));
  form.score.value = String(s.minScore);
  $("hotels").checked = s.hotelsOnly;
  renderAges(s.childAges);
  updateDateLimits();
}

function readForm() {
  return {
    destination: $("dest").value.trim(),
    checkin: $("in").value,
    checkout: $("out").value,
    adults: Number($("adults").value),
    childAges: currentAges(),
    minScore: form.score.value === "9" ? 9 : 8,
    hotelsOnly: $("hotels").checked,
  };
}

function updateDateLimits() {
  const today = todayLocal();
  $("in").min = today;
  $("out").min = nextDay($("in").value || today);
}

const FIELD_FOR = {
  "נא למלא יעד": ["dest"], "היעד ארוך מדי": ["dest"],
  "נא לבחור תאריכי הגעה ועזיבה": ["in", "out"], "תאריך ההגעה עבר": ["in"],
  "תאריך העזיבה חייב להיות אחרי תאריך ההגעה": ["out"], "אפשר לחפש עד 30 לילות": ["out"],
  "מספר מבוגרים: 1 עד 8": ["adults"], "עד 6 ילדים": ["children"],
};

function showErrors(errors, { focus }) {
  document.querySelectorAll(".invalid").forEach((el) => { el.classList.remove("invalid"); el.removeAttribute("aria-invalid"); });
  const box = $("errors");
  $("error-list").replaceChildren(...errors.map((msg) => {
    const li = document.createElement("li");
    li.textContent = msg;
    return li;
  }));
  box.hidden = errors.length === 0;
  for (const msg of errors) {
    const targets = FIELD_FOR[msg]?.map($) ?? [...document.querySelectorAll("[data-age]")].filter((s) => s.value === "");
    for (const el of targets) { el.classList.add("invalid"); el.setAttribute("aria-invalid", "true"); }
  }
  if (errors.length && focus) box.focus();
}

function showResult(s, { focus }) {
  const bookingHref = wrapAffiliate(buildBookingUrl(s), AFFILIATE_TEMPLATES.booking);
  $("open-booking").href = bookingHref;
  const slug = packageSlug(s.destination);
  $("packages-box").hidden = slug === null;
  if (slug) {
    $("open-packages").href = destinationPageUrl(slug, s);
    $("packages-note").hidden = s.childAges.length === 0;
  }
  $("open-expedia").href = wrapAffiliate(EXPEDIA_PACKAGES_URL, AFFILIATE_TEMPLATES.expedia);

  const dest = document.createElement("b");
  dest.textContent = s.destination;
  const n = nights(s.checkin, s.checkout);
  $("summary").replaceChildren(dest,
    ` · ${formatDate(s.checkin)}–${formatDate(s.checkout)} · ${n === 1 ? "לילה אחד" : `${n} לילות`} · ${partyText(s.adults, s.childAges.length)}`);
  $("chips").replaceChildren(...[`ציון ${s.minScore}+`, s.hotelsOnly ? "רק מלונות" : "כל סוגי הלינה", "מחירים בשקלים"].map((t) => {
    const li = document.createElement("li");
    li.textContent = t;
    return li;
  }));
  $("share-text").value = buildShareMessage(s, bookingHref);
  $("copy-status").textContent = "";
  $("result").hidden = false;
  if (focus) $("result-title").focus();
}

function runSearch({ focus }) {
  const s = readForm();
  const errors = validateSearch(s, todayLocal());
  showErrors(errors, { focus });
  if (errors.length) { $("result").hidden = true; return; }
  history.replaceState(null, "", `?${toQuery(s)}`);
  showResult(s, { focus });
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  runSearch({ focus: true });
});

// Any change after a search makes the result stale: hide it until the next search.
form.addEventListener("input", () => { $("result").hidden = true; });

$("in").addEventListener("change", () => {
  updateDateLimits();
  if ($("in").value && $("out").value && $("out").value <= $("in").value) $("out").value = nextDay($("in").value);
});

$("children").addEventListener("change", () => renderAges(currentAges()));

$("copy").addEventListener("click", async () => {
  const text = $("share-text");
  try {
    await navigator.clipboard.writeText(text.value);
    $("copy-status").textContent = "הועתק ✓";
  } catch {
    text.focus();
    text.select();
    $("copy-status").textContent = "סמנו והעתיקו את הטקסט";
  }
});

const params = new URLSearchParams(location.search);
if (hasSearch(params)) {
  fillForm(parseSearch(params));
  runSearch({ focus: false });
} else {
  fillForm(DEFAULTS);
}
