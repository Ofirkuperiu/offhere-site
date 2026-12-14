import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeHtml, toDestinations, renderDestinationPage, renderIndexPage } from "../scripts/build-destinations.mjs";

const row = (o) => ({
  destination_he: "אתונה", destination: "Athens", issta_hotel: "Issta Name", booking_hotel: "Booking Name",
  booking_score: 9.1, booking_reviews: 120, stars: 4, booking_url: "https://www.booking.com/hotel/gr/x.en-gb.html",
  issta_search_url: "https://www.issta.co.il/dynamic-packages/results.aspx?fdate=02/03/2027&tdate=05/03/2027&isdomestic=false&dport=636081&rooms=1&code=ath&adt1=2",
  ...o,
});
const merged = (hotels) => ({ checked_at: "2026-12-14", hotels });

test("escapeHtml neutralises markup characters in text and attributes", () => {
  assert.equal(escapeHtml(`One&Only <b>"x"</b> it's`), "One&amp;Only &lt;b&gt;&quot;x&quot;&lt;/b&gt; it&#39;s");
});

test("toDestinations: groups by destination, drops unscored hotels, sorts best first", () => {
  const out = toDestinations(merged([
    row({ booking_hotel: "Low", booking_score: 8.1 }),
    row({ booking_hotel: "Unscored", booking_score: "", booking_reviews: "" }),
    row({ booking_hotel: "High", booking_score: 9.6, booking_reviews: 70 }),
    row({ destination_he: "פראג", destination: "Prague", booking_hotel: "P", issta_search_url: "https://www.issta.co.il/dynamic-packages/results.aspx?fdate=02/03/2027&tdate=05/03/2027&isdomestic=false&dport=602148&rooms=1&code=prg&adt1=2" }),
  ]));
  assert.deepEqual(out.map((d) => d.slug), ["athens", "prague"]);
  assert.deepEqual(out[0].hotels.map((x) => x.name), ["High", "Low"]);
  assert.deepEqual([out[0].dport, out[0].code], ["636081", "ath"]);
  assert.deepEqual([out[1].dport, out[1].code], ["602148", "prg"]);
});
test("toDestinations: numeric fields are numbers, missing stars become null", () => {
  const [d] = toDestinations(merged([row({ booking_score: "9.3", booking_reviews: "64", stars: "" })]));
  assert.deepEqual(d.hotels[0], {
    name: "Booking Name", isstaName: "Issta Name", score: 9.3, reviews: 64, stars: null,
    url: "https://www.booking.com/hotel/gr/x.en-gb.html",
  });
});

test("page escapes hotel names in text and in attributes", () => {
  const [d] = toDestinations(merged([row({ booking_hotel: `One&Only <script>alert(1)</script> "Q"`, issta_hotel: "One&Only" })]));
  const html = renderDestinationPage(d, { checkedAt: "2026-12-14" });
  assert.equal(html.includes("<script>alert(1)"), false);
  assert.ok(html.includes("One&amp;Only &lt;script&gt;alert(1)&lt;/script&gt; &quot;Q&quot;"));
});
test("page lists every hotel, best score first, with score, reviews and the Issta name when it differs", () => {
  const [d] = toDestinations(merged([
    row({ booking_hotel: "Alpha", issta_hotel: "Alpha", booking_score: 8.5, booking_reviews: 900 }),
    row({ booking_hotel: "Beta Hotel", issta_hotel: "Beta Hotel Athens", booking_score: 9.4, booking_reviews: 71 }),
  ]));
  const html = renderDestinationPage(d, { checkedAt: "2026-12-14" });
  assert.equal((html.match(/<li class="hotel"/g) ?? []).length, 2);
  assert.ok(html.indexOf("Beta Hotel") < html.indexOf("Alpha"));
  assert.ok(html.includes('data-score="9.4"') && html.includes('data-reviews="71"'));
  assert.ok(html.includes("Beta Hotel Athens"));
  assert.equal(html.includes("באיסתא: Alpha"), false);
});
test("page works without JavaScript: Issta link has the sample dates, Drive script and stylesheet path are present", () => {
  const [d] = toDestinations(merged([row({})]));
  const html = renderDestinationPage(d, { checkedAt: "2026-12-14" });
  assert.ok(html.includes("fdate=02/03/2027&amp;tdate=05/03/2027") || html.includes("fdate=02/03/2027&tdate=05/03/2027"));
  assert.ok(html.includes("emrldtp.cc/NjE2ODI0.js?t=616824"));
  assert.ok(html.includes('href="../css/site.css"'));
  assert.ok(html.includes('lang="he" dir="rtl"'));
  assert.ok(html.includes("נבדקה ב-14.12.2026") && html.includes("2.3.2027–5.3.2027"));
});
test("index page links to every destination with its hotel count", () => {
  const dests = toDestinations(merged([row({}), row({ booking_hotel: "B" }), row({ destination_he: "פראג", destination: "Prague" })]));
  const html = renderIndexPage(dests, { checkedAt: "2026-12-14" });
  assert.ok(html.includes('href="athens.html"') && html.includes('href="prague.html"'));
  assert.ok(html.includes("2 מלונות") && html.includes("מלון אחד"));
});
