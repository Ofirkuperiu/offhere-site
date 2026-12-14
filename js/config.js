// Travelpayouts link templates. `null` = plain links (program not approved yet).
// When approved: Travelpayouts → Create link → "Show full link", then replace the
// value of `u=` with {url}, e.g.
//   https://tp.media/r?campaign_id=<id>&marker=821934&p=84&trs=616824&u={url}
// `issta` is the Affiracle tracking link (pending approval); same {url} convention.
export const AFFILIATE_TEMPLATES = { booking: null, expedia: null, issta: null };
