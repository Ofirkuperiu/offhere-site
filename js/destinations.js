/** @typedef {{ checkin: string, checkout: string, adults: number }} Trip  (dates YYYY-MM-DD) */

/** Issta flight + hotel results. Format verified on issta.co.il: dd/mm/yyyy with literal slashes. */
export function buildIsstaUrl({ dport, code }, trip) {
  const ddmmyyyy = (iso) => iso.split("-").reverse().join("/");
  return "https://www.issta.co.il/dynamic-packages/results.aspx"
    + `?fdate=${ddmmyyyy(trip.checkin)}&tdate=${ddmmyyyy(trip.checkout)}&isdomestic=false`
    + `&dport=${dport}&rooms=1&code=${code}&adt1=${trip.adults}`;
}

/** A Booking hotel page in Hebrew and shekels, with the visitor's dates when known. `base` has no query. */
export function bookingHotelUrl(base, trip) {
  const p = new URLSearchParams({ lang: "he", selected_currency: "ILS" });
  if (trip) {
    p.set("checkin", trip.checkin);
    p.set("checkout", trip.checkout);
    p.set("group_adults", String(trip.adults));
  }
  return `${base}?${p}`;
}

/** @param {{score: number, reviews: number|null}} hotel */
export function matchesFilter(hotel, { minScore, minReviews }) {
  return hotel.score >= minScore && (hotel.reviews ?? 0) >= minReviews;
}

/** Best score first; more reviews break ties. Returns a new array. */
export function sortHotels(hotels) {
  return [...hotels].sort((a, b) => b.score - a.score || (b.reviews ?? 0) - (a.reviews ?? 0));
}

/** Destinations that have a package page: typed name (Hebrew or English, lower-case) → page slug. */
const PACKAGE_DESTINATIONS = new Map([
  ["אתונה", "athens"], ["athens", "athens"],
  ["רודוס", "rhodes"], ["rhodes", "rhodes"],
  ["לרנקה", "larnaca"], ["larnaca", "larnaca"],
  ["בודפשט", "budapest"], ["budapest", "budapest"],
  ["פראג", "prague"], ["prague", "prague"],
]);

/** Slug of the package page for a typed destination, or null when there is none. */
export function packageSlug(name) {
  return PACKAGE_DESTINATIONS.get(name.trim().toLowerCase()) ?? null;
}

/** Relative URL (from the site root) of a destination page, prefilled with the trip. */
export function destinationPageUrl(slug, trip) {
  return `destinations/${slug}.html?in=${trip.checkin}&out=${trip.checkout}&ad=${trip.adults}`;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const validIso = (s) => {
  if (!ISO.test(s)) return false;
  const t = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === s;
};

/** Trip from a destination page's query; anything malformed becomes "" (dates) or 2 (adults). */
export function tripFromQuery(params) {
  const ad = Number(params.get("ad"));
  return {
    checkin: validIso(params.get("in") ?? "") ? params.get("in") : "",
    checkout: validIso(params.get("out") ?? "") ? params.get("out") : "",
    adults: Number.isInteger(ad) && ad >= 1 && ad <= 8 ? ad : 2,
  };
}
