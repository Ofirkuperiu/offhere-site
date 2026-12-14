import { test } from "node:test";
import assert from "node:assert/strict";
import { buildIsstaUrl, bookingHotelUrl, matchesFilter, sortHotels } from "../js/destinations.js";

const athens = { dport: "636081", code: "ath" };

test("Issta URL matches the format verified on issta.co.il (dd/mm/yyyy, literal slashes)", () => {
  assert.equal(
    buildIsstaUrl(athens, { checkin: "2027-03-02", checkout: "2027-03-05", adults: 2 }),
    "https://www.issta.co.il/dynamic-packages/results.aspx?fdate=02/03/2027&tdate=05/03/2027&isdomestic=false&dport=636081&rooms=1&code=ath&adt1=2",
  );
});
test("Issta URL carries the adults count", () => {
  assert.match(buildIsstaUrl(athens, { checkin: "2027-12-01", checkout: "2027-12-09", adults: 4 }), /&adt1=4$/);
});

test("Booking hotel URL always asks for Hebrew and shekels", () => {
  const u = new URL(bookingHotelUrl("https://www.booking.com/hotel/gr/not.en-gb.html", null));
  assert.equal(u.origin + u.pathname, "https://www.booking.com/hotel/gr/not.en-gb.html");
  assert.equal(u.searchParams.get("lang"), "he");
  assert.equal(u.searchParams.get("selected_currency"), "ILS");
  assert.equal(u.searchParams.has("checkin"), false);
});
test("Booking hotel URL adds the visitor's dates and adults", () => {
  const u = new URL(bookingHotelUrl("https://www.booking.com/hotel/gr/not.en-gb.html", { checkin: "2027-03-02", checkout: "2027-03-05", adults: 3 }));
  assert.equal(u.searchParams.get("checkin"), "2027-03-02");
  assert.equal(u.searchParams.get("checkout"), "2027-03-05");
  assert.equal(u.searchParams.get("group_adults"), "3");
});

const h = (score, reviews) => ({ score, reviews });
test("filter keeps hotels at or above both thresholds (boundaries inclusive)", () => {
  const f = { minScore: 8, minReviews: 50 };
  assert.equal(matchesFilter(h(8, 50), f), true);
  assert.equal(matchesFilter(h(7.9, 500), f), false);
  assert.equal(matchesFilter(h(9.6, 49), f), false);
});
test("a missing review count never passes a review threshold", () => {
  assert.equal(matchesFilter({ score: 9.5, reviews: null }, { minScore: 8, minReviews: 50 }), false);
  assert.equal(matchesFilter({ score: 9.5, reviews: null }, { minScore: 8, minReviews: 0 }), true);
});
test("sort: higher score first, then more reviews, without mutating the input", () => {
  const input = [h(9.1, 10), h(9.6, 5), h(9.1, 400), h(8.2, 9000)];
  const out = sortHotels(input);
  assert.deepEqual(out.map((x) => [x.score, x.reviews]), [[9.6, 5], [9.1, 400], [9.1, 10], [8.2, 9000]]);
  assert.deepEqual(input.map((x) => x.score), [9.1, 9.6, 9.1, 8.2]);
});
