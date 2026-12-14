/**
 * @typedef {{ destination: string, checkin: string, checkout: string,
 *   adults: number, childAges: number[], minScore: 8|9, hotelsOnly: boolean }} Search
 * Dates are YYYY-MM-DD.
 */

export const EXPEDIA_PACKAGES_URL = "https://www.expedia.com/Vacation-Packages";

/** Booking.com results for the search, sorted by "Top reviewed", filtered by score. */
export function buildBookingUrl(search) {
  const p = new URLSearchParams();
  p.append("ss", search.destination);
  p.append("checkin", search.checkin);
  p.append("checkout", search.checkout);
  p.append("group_adults", String(search.adults));
  p.append("group_children", String(search.childAges.length));
  for (const age of search.childAges) p.append("age", String(age));
  p.append("no_rooms", "1");
  p.append("order", "bayesian_review_score");
  p.append("nflt", `review_score=${search.minScore * 10}` + (search.hotelsOnly ? ";ht_id=204" : ""));
  p.append("lang", "he");
  p.append("selected_currency", "ILS");
  return `https://www.booking.com/searchresults.html?${p}`;
}

/** Wraps a destination URL in a Travelpayouts template containing {url}; null = unchanged. */
export function wrapAffiliate(url, template) {
  if (template === null) return url;
  if (!template.includes("{url}")) throw new Error("affiliate template must contain {url}");
  return template.replace("{url}", encodeURIComponent(url));
}

/** "2027-03-02" → "2.3.2027" */
export function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${Number(d)}.${Number(m)}.${y}`;
}

/** "2 מבוגרים + ילד אחד" */
export function partyText(adults, childCount) {
  const a = adults === 1 ? "מבוגר אחד" : `${adults} מבוגרים`;
  if (childCount === 0) return a;
  return `${a} + ${childCount === 1 ? "ילד אחד" : `${childCount} ילדים`}`;
}

/** "אתונה · 2.3.2027–4.3.2027 · 2 מבוגרים" */
export function summaryText(search) {
  return `${search.destination} · ${formatDate(search.checkin)}–${formatDate(search.checkout)} · ${partyText(search.adults, search.childAges.length)}`;
}

export function buildShareMessage(search, url) {
  return `המלונות עם הציונים הכי גבוהים ב-Booking:\n${summaryText(search)}\n${url}`;
}
