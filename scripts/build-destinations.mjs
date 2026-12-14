// Generates destinations/*.html from the merged Booking×Issta dataset.
//   node scripts/build-destinations.mjs [path/to/issta-with-booking-scores-YYYY-MM-DD.json]
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { buildIsstaUrl, bookingHotelUrl, sortHotels } from "../js/destinations.js";
import { formatDate } from "../js/links.js";

const DEFAULT_INPUT = join(dirname(fileURLToPath(import.meta.url)), "../../trip-agent/data/issta-with-booking-scores-2026-12-14.json");

export function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

/** Merged dataset → one entry per destination (unscored hotels dropped, best first). */
export function toDestinations(merged) {
  const bySlug = new Map();
  for (const r of merged.hotels) {
    if (num(r.booking_score) === null) continue;
    const slug = r.destination.toLowerCase();
    if (!bySlug.has(slug)) {
      const q = new URL(r.issta_search_url).searchParams;
      bySlug.set(slug, { slug, he: r.destination_he, en: r.destination, dport: q.get("dport"), code: q.get("code"), sample: sampleTrip(q), hotels: [] });
    }
    bySlug.get(slug).hotels.push({
      name: r.booking_hotel, isstaName: r.issta_hotel, score: Number(r.booking_score),
      reviews: num(r.booking_reviews), stars: num(r.stars), url: r.booking_url,
    });
  }
  for (const d of bySlug.values()) d.hotels = sortHotels(d.hotels);
  return [...bySlug.values()];
}

/** The Issta query of the dataset's search ("02/03/2027") → { checkin, checkout, adults } as ISO dates. */
function sampleTrip(q) {
  const iso = (dmy) => dmy.split("/").reverse().join("-");
  return { checkin: iso(q.get("fdate")), checkout: iso(q.get("tdate")), adults: Number(q.get("adt1")) };
}

const DRIVE = `<script nowprocket data-noptimize="1" data-cfasync="false" data-wpfc-render="false" seraph-accel-crit="1" data-no-defer="1" data-cmp-ab="2">
  (function () {
      var script = document.createElement("script");
      script.async = 1;
      script.setAttribute("data-cmp-ab","2");
      script.src = 'https://emrldtp.cc/NjE2ODI0.js?t=616824';
      document.head.appendChild(script);
  })();
</script>`;

const NAV = (current) => `<nav aria-label="ראשי"><a href="index.html"${current ? ' aria-current="page"' : ""}>יעדים</a><a href="../about.html">מי אנחנו</a><a href="../privacy.html">פרטיות</a><a href="../accessibility.html">נגישות</a></nav>`;

const FOOTER = `<footer>
  <div class="wrap">
    <span>הקישורים באתר הם קישורי שותפים. אם תזמינו דרכם נקבל עמלה, בלי תוספת מחיר עבורכם.</span>
    <span><a href="../about.html">מי אנחנו</a><a href="../privacy.html">פרטיות</a><a href="../accessibility.html">הצהרת נגישות</a></span>
  </div>
</footer>`;

function shell({ title, description, body, script }) {
  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}">
${DRIVE}
<link rel="stylesheet" href="../css/site.css">${script ? `\n<script type="module" src="../js/${script}"></script>` : ""}
</head>
<body>
${body}
${FOOTER}
</body>
</html>
`;
}

const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const dateRange = (t) => `${formatDate(t.checkin)}–${formatDate(t.checkout)}`;

function hotelRow(h) {
  const stars = h.stars ? `<span class="stars" role="img" aria-label="${h.stars} כוכבים">${"★".repeat(h.stars)}</span>` : "";
  const reviews = h.reviews === null ? "" : `<span>${thousands(h.reviews)} חוות דעת</span>`;
  const isstaName = h.isstaName && h.isstaName.toLowerCase() !== h.name.toLowerCase()
    ? `<span class="issta-name">באיסתא: ${escapeHtml(h.isstaName)}</span>` : "";
  return `<li class="hotel" data-score="${h.score.toFixed(1)}" data-reviews="${h.reviews ?? ""}" data-base="${escapeHtml(h.url)}">
  <span class="score" aria-label="ציון ${h.score.toFixed(1)}">${h.score.toFixed(1)}</span>
  <div class="info">
    <a class="name" href="${escapeHtml(bookingHotelUrl(h.url, null))}" target="_blank" rel="sponsored noopener">${escapeHtml(h.name)}</a>
    <div class="meta">${stars}${reviews}${isstaName}</div>
  </div>
</li>`;
}

export function renderDestinationPage(d, { checkedAt }) {
  const checked = formatDate(checkedAt);
  const sampleUrl = buildIsstaUrl(d, d.sample);
  const body = `<div class="hero slim">
  <div class="wrap">
    <header class="top">
      <a class="logo" href="/">Off Here ✈️</a>
      ${NAV(true)}
    </header>
  </div>
</div>

<main class="wrap" data-dport="${escapeHtml(d.dport)}" data-code="${escapeHtml(d.code)}" data-he="${escapeHtml(d.he)}">
  <article class="card">
    <h1>${escapeHtml(d.he)}: מלונות בחבילת טיסה + מלון, לפי ציון Booking</h1>
    <p class="lead">המלונות שאיסתא מוכרת בחבילה מתל אביב, מסודרים לפי ציון האורחים ב-Booking. מלון שלא מצאנו לו ציון ב-Booking לא מופיע כאן.</p>

    <form id="trip" class="trip" novalidate>
      <label class="f">הגעה <input type="date" id="in"></label>
      <label class="f">עזיבה <input type="date" id="out"></label>
      <label class="f">מבוגרים
        <select id="adults"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option></select>
      </label>
      <a class="btn btn-issta" id="open-issta" target="_blank" rel="sponsored noopener" href="${escapeHtml(sampleUrl)}">חבילות באיסתא ←</a>
    </form>
    <p class="hint" id="trip-msg" role="status">בחרו תאריכים כדי לפתוח את החבילות באיסתא בתאריכים שלכם. ילדים מוסיפים באיסתא.</p>
    <p class="note">הרשימה נבדקה ב-${checked} לטיסה + מלון ל-${dateRange(d.sample)} (${d.sample.adults} מבוגרים). זו תמונת מצב: בתאריכים אחרים, ולפעמים גם בבדיקה חוזרת באותם תאריכים, חלק מהמלונות לא יופיעו באיסתא. כדי למצוא מלון באיסתא אפשר לסנן לפי שמו.</p>
  </article>

  <section class="card list" aria-labelledby="list-title">
    <h2 id="list-title">המלונות</h2>
    <div class="filters">
      <label class="f">ציון מינימלי
        <select id="f-score"><option value="8" selected>8 ומעלה</option><option value="9">9 ומעלה</option></select>
      </label>
      <label class="f">חוות דעת
        <select id="f-reviews"><option value="0">הכול</option><option value="50" selected>לפחות 50</option><option value="200">לפחות 200</option><option value="500">לפחות 500</option></select>
      </label>
      <p class="count" id="count" role="status">${d.hotels.length} מלונות</p>
    </div>
    <ol class="hotels" id="hotels">
${d.hotels.map(hotelRow).join("\n")}
    </ol>
    <p class="empty" id="empty" hidden>אין מלונות שעונים על הסינון. נסו להוריד את הציון או את מספר חוות הדעת.</p>
  </section>
</main>`;
  return shell({
    title: `${d.he}: מלונות בחבילה לפי ציון Booking | Off Here`,
    description: `${d.hotels.length} מלונות ב${d.he} שאיסתא מוכרת בחבילת טיסה + מלון, מסודרים לפי ציון האורחים ב-Booking.`,
    body, script: "destination.js",
  });
}

export function renderIndexPage(dests, { checkedAt }) {
  const count = (n) => (n === 1 ? "מלון אחד" : `${n} מלונות`);
  const body = `<div class="hero slim">
  <div class="wrap">
    <header class="top">
      <a class="logo" href="/">Off Here ✈️</a>
      ${NAV(true)}
    </header>
  </div>
</div>

<main class="wrap">
  <article class="card">
    <h1>יעדים: מלונות בחבילה לפי ציון Booking</h1>
    <p class="lead">לכל יעד: המלונות שאיסתא מוכרת בחבילת טיסה + מלון, מסודרים לפי ציון האורחים ב-Booking. הנתונים נבדקו ב-${formatDate(checkedAt)}.</p>
    <ul class="dest-grid">
${dests.map((d) => `      <li><a href="${escapeHtml(d.slug)}.html"><strong>${escapeHtml(d.he)}</strong><span>${count(d.hotels.length)}</span></a></li>`).join("\n")}
    </ul>
  </article>
</main>`;
  return shell({
    title: "יעדים: מלונות בחבילה לפי ציון Booking | Off Here",
    description: "המלונות שאיסתא מוכרת בחבילת טיסה + מלון, מסודרים לפי ציון האורחים ב-Booking.",
    body,
  });
}

function main(input) {
  const merged = JSON.parse(readFileSync(input, "utf8"));
  const dests = toDestinations(merged);
  const out = join(dirname(fileURLToPath(import.meta.url)), "../destinations");
  mkdirSync(out, { recursive: true });
  const meta = { checkedAt: merged.checked_at };
  writeFileSync(join(out, "index.html"), renderIndexPage(dests, meta));
  for (const d of dests) writeFileSync(join(out, `${d.slug}.html`), renderDestinationPage(d, meta));
  console.log(`wrote ${dests.length + 1} pages: ${dests.map((d) => `${d.slug} (${d.hotels.length})`).join(", ")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv[2] ?? DEFAULT_INPUT);
