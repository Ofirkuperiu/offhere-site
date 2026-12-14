import { buildIsstaUrl, bookingHotelUrl, matchesFilter, tripFromQuery } from "./destinations.js";
import { validateSearch } from "./search.js";
import { wrapAffiliate } from "./links.js";
import { AFFILIATE_TEMPLATES } from "./config.js";

const $ = (id) => document.getElementById(id);
const root = document.querySelector("main[data-dport]");
const dest = { dport: root.dataset.dport, code: root.dataset.code };
const hotels = [...document.querySelectorAll("#hotels .hotel")];
const issta = $("open-issta");
const HINT = $("trip-msg").textContent;

function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function updateTrip() {
  const trip = { checkin: $("in").value, checkout: $("out").value, adults: Number($("adults").value) };
  if (trip.checkin === "" && trip.checkout === "") {
    setIssta(null, HINT);
    setHotelLinks(null);
    return;
  }
  const errors = validateSearch({ destination: root.dataset.he, ...trip, childAges: [] }, todayLocal());
  if (errors.length) {
    setIssta(null, errors[0]);
    setHotelLinks(null);
    return;
  }
  setIssta(wrapAffiliate(buildIsstaUrl(dest, trip), AFFILIATE_TEMPLATES.issta), "החבילות נפתחות באיסתא בתאריכים שבחרתם.");
  setHotelLinks(trip);
}

function setIssta(href, message) {
  if (href) { issta.href = href; issta.removeAttribute("aria-disabled"); }
  else { issta.removeAttribute("href"); issta.setAttribute("aria-disabled", "true"); }
  $("trip-msg").textContent = message;
}

function setHotelLinks(trip) {
  for (const li of hotels) {
    li.querySelector("a.name").href = wrapAffiliate(bookingHotelUrl(li.dataset.base, trip), AFFILIATE_TEMPLATES.booking);
  }
}

function applyFilter() {
  const filter = { minScore: Number($("f-score").value), minReviews: Number($("f-reviews").value) };
  let shown = 0;
  for (const li of hotels) {
    const reviews = li.dataset.reviews === "" ? null : Number(li.dataset.reviews);
    const match = matchesFilter({ score: Number(li.dataset.score), reviews }, filter);
    li.hidden = !match;
    if (match) shown++;
  }
  $("count").textContent = shown === hotels.length ? `${shown} מלונות` : `מציג ${shown} מתוך ${hotels.length} מלונות`;
  $("empty").hidden = shown !== 0;
}

$("trip").addEventListener("input", updateTrip);
$("trip").addEventListener("submit", (e) => e.preventDefault());
$("f-score").addEventListener("change", applyFilter);
$("f-reviews").addEventListener("change", applyFilter);
$("in").min = todayLocal();
$("out").min = todayLocal();
const fromQuery = tripFromQuery(new URLSearchParams(location.search));
$("in").value = fromQuery.checkin;
$("out").value = fromQuery.checkout;
$("adults").value = String(fromQuery.adults);
updateTrip();
applyFilter();
