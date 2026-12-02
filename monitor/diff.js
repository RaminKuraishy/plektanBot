// Чистая логика сравнения: без сети, без диска. Легко тестируется.

/**
 * @param {Record<string, {price:number|null,currency:string|null}>} previous  что видели раньше (url -> данные)
 * @param {Array<{url:string,price:number|null,currency:string|null}>} current что видим сейчас
 * @param {{baseline:boolean}} opts baseline=true: первый запуск источника, ничего не объявляем
 * @returns {{events:Array, next:Record<string,object>}}
 */
export const diffListings = (previous, current, { baseline = false } = {}) => {
  const events = [];
  const next = { ...previous };
  for (const item of current) {
    const old = previous[item.url];
    if (!old) {
      if (!baseline) events.push({ type: "new", ...item });
      next[item.url] = { price: item.price, currency: item.currency };
      continue;
    }
    const sameCurrency = !old.currency || !item.currency || old.currency === item.currency;
    if (
      sameCurrency &&
      old.price != null &&
      item.price != null &&
      item.price < old.price
    ) {
      events.push({ type: "price_drop", ...item, oldPrice: old.price });
    }
    // цену обновляем только если нашли новую, чтобы временный сбой парсера не затирал старую
    if (item.price != null) {
      next[item.url] = { price: item.price, currency: item.currency };
    }
  }
  return { events, next };
};
