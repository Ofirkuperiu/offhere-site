import { test } from "node:test";
import assert from "node:assert/strict";
import { buildBookingUrl, wrapAffiliate, formatDate, buildShareMessage, EXPEDIA_PACKAGES_URL } from "../js/links.js";

const base = { destination: "אתונה", checkin: "2027-03-02", checkout: "2027-03-04", adults: 2, childAges: [], minScore: 8, hotelsOnly: true };

test("builds the verified Booking URL", () => {
  assert.equal(buildBookingUrl(base),
    "https://www.booking.com/searchresults.html?ss=%D7%90%D7%AA%D7%95%D7%A0%D7%94&checkin=2027-03-02&checkout=2027-03-04&group_adults=2&group_children=0&no_rooms=1&order=bayesian_review_score&nflt=review_score%3D80%3Bht_id%3D204&lang=he&selected_currency=ILS");
});
test("9+ without hotels-only", () => {
  const u = new URL(buildBookingUrl({ ...base, minScore: 9, hotelsOnly: false }));
  assert.equal(u.searchParams.get("nflt"), "review_score=90");
});
test("one age param per child, in order", () => {
  const u = new URL(buildBookingUrl({ ...base, childAges: [11, 5] }));
  assert.equal(u.searchParams.get("group_children"), "2");
  assert.deepEqual(u.searchParams.getAll("age"), ["11", "5"]);
});
test("infant age 0 is kept", () => {
  const u = new URL(buildBookingUrl({ ...base, childAges: [0] }));
  assert.deepEqual(u.searchParams.getAll("age"), ["0"]);
});
test("encodes special characters in destination", () => {
  const u = new URL(buildBookingUrl({ ...base, destination: 'Rome & "Vatican" #1' }));
  assert.equal(u.searchParams.get("ss"), 'Rome & "Vatican" #1');
  assert.equal(u.hash, "");
});
test("wrapAffiliate: null template returns url unchanged", () => {
  assert.equal(wrapAffiliate("https://a.b/?x=1", null), "https://a.b/?x=1");
});
test("wrapAffiliate: substitutes encoded url", () => {
  assert.equal(wrapAffiliate("https://a.b/?x=1&y=2", "https://tp.media/r?p=84&u={url}"),
    "https://tp.media/r?p=84&u=https%3A%2F%2Fa.b%2F%3Fx%3D1%26y%3D2");
});
test("wrapAffiliate: template without {url} throws", () => {
  assert.throws(() => wrapAffiliate("https://a.b/", "https://tp.media/r?p=84"), /\{url\}/);
});
test("formatDate", () => {
  assert.equal(formatDate("2027-03-02"), "2.3.2027");
  assert.equal(formatDate("2027-12-31"), "31.12.2027");
});
test("share message, adults only", () => {
  assert.equal(buildShareMessage(base, "https://x"),
    "המלונות עם הציונים הכי גבוהים ב-Booking:\nאתונה · 2.3.2027–4.3.2027 · 2 מבוגרים\nhttps://x");
});
test("share message, with children", () => {
  assert.equal(buildShareMessage({ ...base, adults: 1, childAges: [4] }, "https://x"),
    "המלונות עם הציונים הכי גבוהים ב-Booking:\nאתונה · 2.3.2027–4.3.2027 · מבוגר אחד + ילד אחד\nhttps://x");
  assert.match(buildShareMessage({ ...base, childAges: [4, 6] }, "u"), /2 מבוגרים \+ 2 ילדים/);
});
test("expedia packages url", () => {
  assert.equal(EXPEDIA_PACKAGES_URL, "https://www.expedia.com/Vacation-Packages");
});
