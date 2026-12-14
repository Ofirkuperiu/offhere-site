/** @typedef {import("./links.js").Search} Search */

/** @type {Search} */
export const DEFAULTS = Object.freeze({
  destination: "", checkin: "", checkout: "", adults: 2, childAges: [], minScore: 8, hotelsOnly: true,
});

const INT = /^\d+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86_400_000;

/** Page query (dest, in, out, ad, ch, score, hotels) → Search. Never throws. */
export function parseSearch(params) {
  const get = (k) => (params.get(k) ?? "").trim();
  const ad = get("ad");
  const ch = get("ch");
  return {
    destination: get("dest"),
    checkin: get("in"),
    checkout: get("out"),
    adults: INT.test(ad) ? Number(ad) : DEFAULTS.adults,
    childAges: ch === "" ? [] : ch.split(",").map((a) => (INT.test(a.trim()) ? Number(a.trim()) : NaN)),
    minScore: get("score") === "9" ? 9 : 8,
    hotelsOnly: get("hotels") !== "0",
  };
}

/** Search → page query string, without a leading "?". */
export function toQuery(search) {
  const p = new URLSearchParams();
  p.set("dest", search.destination);
  p.set("in", search.checkin);
  p.set("out", search.checkout);
  p.set("ad", String(search.adults));
  if (search.childAges.length) p.set("ch", search.childAges.join(","));
  p.set("score", String(search.minScore));
  p.set("hotels", search.hotelsOnly ? "1" : "0");
  return p.toString();
}

export function hasSearch(params) {
  return params.has("dest");
}

function utcDay(iso) {
  if (!ISO_DATE.test(iso)) return NaN;
  const [y, m, d] = iso.split("-").map(Number);
  const t = Date.UTC(y, m - 1, d);
  return new Date(t).toISOString().slice(0, 10) === iso ? t : NaN;
}

const isIntIn = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

/** Hebrew error messages; empty array when the search is valid. `today` is the visitor's local YYYY-MM-DD. */
export function validateSearch(search, today) {
  const errors = [];
  const dest = search.destination.trim();
  if (dest === "") errors.push("נא למלא יעד");
  else if (dest.length > 100) errors.push("היעד ארוך מדי");

  const inDay = utcDay(search.checkin);
  const outDay = utcDay(search.checkout);
  if (Number.isNaN(inDay) || Number.isNaN(outDay)) errors.push("נא לבחור תאריכי הגעה ועזיבה");
  else if (search.checkin < today) errors.push("תאריך ההגעה עבר");
  else if (outDay <= inDay) errors.push("תאריך העזיבה חייב להיות אחרי תאריך ההגעה");
  else if ((outDay - inDay) / DAY_MS > 30) errors.push("אפשר לחפש עד 30 לילות");

  if (!isIntIn(search.adults, 1, 8)) errors.push("מספר מבוגרים: 1 עד 8");
  if (search.childAges.length > 6) errors.push("עד 6 ילדים");
  if (!search.childAges.every((a) => isIntIn(a, 0, 17))) errors.push("נא לבחור גיל לכל ילד (0–17)");
  return errors;
}
