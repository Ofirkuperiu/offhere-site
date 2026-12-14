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
