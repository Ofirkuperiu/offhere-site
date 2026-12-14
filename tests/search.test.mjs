import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULTS, parseSearch, toQuery, validateSearch, hasSearch } from "../js/search.js";

const P = (s) => new URLSearchParams(s);
const ok = { destination: "אתונה", checkin: "2027-03-02", checkout: "2027-03-04", adults: 2, childAges: [], minScore: 8, hotelsOnly: true };
const TODAY = "2027-01-15";

test("empty params give defaults", () => assert.deepEqual(parseSearch(P("")), DEFAULTS));
test("parses a full query", () => {
  assert.deepEqual(parseSearch(P("dest=Rome&in=2027-03-02&out=2027-03-04&ad=3&ch=4,11&score=9&hotels=0")),
    { destination: "Rome", checkin: "2027-03-02", checkout: "2027-03-04", adults: 3, childAges: [4, 11], minScore: 9, hotelsOnly: false });
});
test("ch=0 parses to [0]", () => assert.deepEqual(parseSearch(P("ch=0")).childAges, [0]));
test("garbage params fall back without throwing", () => {
  const s = parseSearch(P("ad=abc&ch=5,x&score=7&hotels=maybe"));
  assert.equal(s.adults, 2); assert.equal(s.minScore, 8); assert.equal(s.hotelsOnly, true);
  assert.equal(s.childAges[0], 5); assert.ok(Number.isNaN(s.childAges[1]));
  assert.ok(validateSearch({ ...ok, childAges: s.childAges }, TODAY).includes("נא לבחור גיל לכל ילד (0–17)"));
});
test("round-trips special characters", () => {
  const s = { ...ok, destination: 'Rome & "Vatican" #1', childAges: [0, 7] };
  assert.deepEqual(parseSearch(P(toQuery(s))), s);
});
test("toQuery omits ch without children", () => assert.ok(!toQuery(ok).includes("ch=")));
test("hasSearch", () => { assert.equal(hasSearch(P("dest=x")), true); assert.equal(hasSearch(P("ad=2")), false); });
test("valid search has no errors", () => assert.deepEqual(validateSearch(ok, TODAY), []));
test("check-in today is valid", () => assert.deepEqual(validateSearch({ ...ok, checkin: TODAY, checkout: "2027-01-16" }, TODAY), []));
test("rules", () => {
  const e = (patch) => validateSearch({ ...ok, ...patch }, TODAY);
  assert.deepEqual(e({ destination: "  " }), ["נא למלא יעד"]);
  assert.deepEqual(e({ destination: "x".repeat(101) }), ["היעד ארוך מדי"]);
  assert.deepEqual(e({ checkin: "" }), ["נא לבחור תאריכי הגעה ועזיבה"]);
  assert.deepEqual(e({ checkin: "2027-01-14", checkout: "2027-01-16" }), ["תאריך ההגעה עבר"]);
  assert.deepEqual(e({ checkout: "2027-03-02" }), ["תאריך העזיבה חייב להיות אחרי תאריך ההגעה"]);
  assert.deepEqual(e({ checkout: "2027-04-02" }), ["אפשר לחפש עד 30 לילות"]);
  assert.deepEqual(e({ checkout: "2027-04-01" }), []);
  assert.deepEqual(e({ adults: 0 }), ["מספר מבוגרים: 1 עד 8"]);
  assert.deepEqual(e({ adults: 9 }), ["מספר מבוגרים: 1 עד 8"]);
  assert.deepEqual(e({ childAges: [1,2,3,4,5,6,7] }), ["עד 6 ילדים"]);
  assert.deepEqual(e({ childAges: [18] }), ["נא לבחור גיל לכל ילד (0–17)"]);
});
test("nights across year boundary", () => assert.deepEqual(validateSearch({ ...ok, checkin: "2027-12-30", checkout: "2028-01-02" }, TODAY), []));
test("impossible calendar date is invalid", () => assert.deepEqual(validateSearch({ ...ok, checkin: "2027-02-30" }, TODAY), ["נא לבחור תאריכי הגעה ועזיבה"]));
