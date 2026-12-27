const AMAZON_MARKETPLACES = [
  ["www.amazon.com", "United States / 美国"], ["www.amazon.ca", "Canada / 加拿大"],
  ["www.amazon.com.mx", "Mexico / 墨西哥"], ["www.amazon.com.br", "Brazil / 巴西"],
  ["www.amazon.co.uk", "United Kingdom / 英国"], ["www.amazon.de", "Germany / 德国"],
  ["www.amazon.fr", "France / 法国"], ["www.amazon.it", "Italy / 意大利"],
  ["www.amazon.es", "Spain / 西班牙"], ["www.amazon.nl", "Netherlands / 荷兰"],
  ["www.amazon.pl", "Poland / 波兰"], ["www.amazon.se", "Sweden / 瑞典"],
  ["www.amazon.com.be", "Belgium / 比利时"], ["www.amazon.ie", "Ireland / 爱尔兰"],
  ["www.amazon.com.tr", "Türkiye / 土耳其"], ["www.amazon.ae", "United Arab Emirates / 阿联酋"],
  ["www.amazon.sa", "Saudi Arabia / 沙特阿拉伯"], ["www.amazon.eg", "Egypt / 埃及"],
  ["www.amazon.co.za", "South Africa / 南非"], ["www.amazon.co.jp", "Japan / 日本"],
  ["www.amazon.in", "India / 印度"], ["www.amazon.com.au", "Australia / 澳大利亚"],
  ["www.amazon.sg", "Singapore / 新加坡"]
];

const AMAZON_MARKETPLACE_HOSTS = new Set(AMAZON_MARKETPLACES.map(([hostname]) => hostname));
// Recognizing the source and allowing an upload are separate decisions.
const SEARCH_HOSTS = new Set(["com", "co.uk", "de", "fr", "it", "es", "co.jp", "in"]
  .map(suffix => "www.amazon." + suffix));
const SEARCH_SITES = AMAZON_MARKETPLACES.filter(([host]) => SEARCH_HOSTS.has(host));

function searchCandidate(url, stored, lang) {
  return normalizeAmazonMarketplace(url) ||
    normalizeAmazonMarketplace(stored.preferredAmazonMarketplace) ||
    normalizeAmazonMarketplace(stored.lastAmazonMarketplace) || marketplaceFromLocale(lang);
}

function selectionHint(host, zh) {
  return zh ? `${host.slice(4)} 暂不支持搜图，请选择其他站点。`
    : `Image search is unavailable on ${host.slice(4)}. Choose a site for this search.`;
}

function normalizeAmazonMarketplace(value = "") {
  try {
    const hostname = value.includes("://") ? new URL(value).hostname.toLowerCase() : value.toLowerCase();
    const withWww = hostname.startsWith("www.") ? hostname : `www.${hostname}`;
    return AMAZON_MARKETPLACE_HOSTS.has(withWww) ? withWww : null;
  } catch {
    return null;
  }
}

function marketplaceFromLocale(locale = "") {
  const normalized = locale.replace("-", "_").toLowerCase();
  const exact = {
    en_au: "www.amazon.com.au", en_ca: "www.amazon.ca", en_gb: "www.amazon.co.uk",
    en_ie: "www.amazon.ie", en_in: "www.amazon.in", en_sg: "www.amazon.sg",
    en_za: "www.amazon.co.za", fr_ca: "www.amazon.ca", es_mx: "www.amazon.com.mx",
    pt_br: "www.amazon.com.br", nl_be: "www.amazon.com.be", fr_be: "www.amazon.com.be"
  };
  if (exact[normalized]) return exact[normalized];
  const language = normalized.split("_")[0];
  return ({
    ar: "www.amazon.ae", de: "www.amazon.de", es: "www.amazon.es", fr: "www.amazon.fr",
    it: "www.amazon.it", ja: "www.amazon.co.jp", nl: "www.amazon.nl", pl: "www.amazon.pl",
    pt: "www.amazon.com.br", sv: "www.amazon.se", tr: "www.amazon.com.tr",
    bn: "www.amazon.in", hi: "www.amazon.in", kn: "www.amazon.in", ml: "www.amazon.in",
    mr: "www.amazon.in", ta: "www.amazon.in", te: "www.amazon.in"
  })[language] || "www.amazon.com";
}
