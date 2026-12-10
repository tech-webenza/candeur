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

// Full URL of the page the form is submitted from (including any utm_* / gclid query
// string, minus the #hash). Returns "" on localhost / private hosts so dev URLs never
// reach the sheet.
export function getPageUrl() {
  if (typeof window === "undefined") return "";

  const { hostname, protocol, origin, pathname, search } = window.location;
  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]" ||
    hostname === "0.0.0.0" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname);

  if (isLocal || !/^https?:$/.test(protocol)) return "";
  return `${origin}${pathname}${search}`;
}

export function getAttribution() {
  if (typeof window === "undefined") return {};

  const params = new URLSearchParams(window.location.search);

  const attribution = Object.fromEntries(
    Object.entries(PARAM_MAP).map(([param, key]) => [key, params.get(param) || ""])
  );

  // Google Ads auto-tagging adds only gclid. Treat it as google / cpc unless
  // explicit UTM values are present in the URL.
  if (attribution.gclid) {
    attribution.utmSource = attribution.utmSource || "google";
    attribution.utmMedium = attribution.utmMedium || "cpc";
  }

  return attribution;
}
