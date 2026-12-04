// Разбор HTML страницы поиска: ссылки на объявления + цена рядом со ссылкой.
// Без внешних зависимостей. Шаблоны ссылок задаются в sources.js.

// число: либо группы по 3 цифры через пробел (85 000), либо просто 3+ цифр (600, 85000)
const PRICE_RE = /(\d{1,3}(?:[   ]\d{3})+|\d{3,})\s*(\$|грн|₴|USD|usd)/;

export const parsePrice = text => {
  const m = PRICE_RE.exec(text);
  if (!m) return { price: null, currency: null };
  const digits = m[1].replace(/\D/g, "");
  if (!digits) return { price: null, currency: null };
  return {
    price: parseInt(digits, 10),
    currency: m[2] === "грн" || m[2] === "₴" ? "UAH" : "USD",
  };
};

export const extractListings = (html, { baseUrl, linkPattern }) => {
  const re = new RegExp(linkPattern);
  const seen = new Map();
  const hrefRe = /href="([^"#]+)"/g;
  const hits = [];
  let m;
  while ((m = hrefRe.exec(html)) !== null) {
    const href = m[1].replace(/&amp;/g, "&");
    if (!re.test(href)) continue;
    let url;
    try {
      url = new URL(href, baseUrl);
    } catch {
      continue;
    }
    url.search = "";
    hits.push({ key: url.toString(), end: hrefRe.lastIndex });
  }
  hits.forEach((h, i) => {
    if (seen.has(h.key)) return;
    // цена ищется только между этой ссылкой и следующей ссылкой на объявление
    // (повторные ссылки на то же объявление — картинка, заголовок — границей не считаются)
    const next = hits.slice(i + 1).find(x => x.key !== h.key);
    const stop = Math.min(h.end + 2500, next ? next.end : Infinity);
    const chunk = html.slice(h.end, stop).replace(/<[^>]+>/g, " | ");
    seen.set(h.key, { url: h.key, ...parsePrice(chunk) });
  });
  return [...seen.values()];
};
