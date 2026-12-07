// Reads UTM / GCLID values from the current page URL. Nothing is stored, so a URL
// without these parameters sends none.
const PARAM_MAP = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_term: "utmTerm",
  utm_content: "utmContent",
  gclid: "gclid",
};

export function getAttribution() {
  if (typeof window === "undefined") return {};

  const params = new URLSearchParams(window.location.search);

  return Object.fromEntries(
    Object.entries(PARAM_MAP).map(([param, key]) => [key, params.get(param) || ""])
  );
}
