import { diffListings } from "./diff.js";
import { extractListings } from "./parse.js";
import { formatEvent } from "./notify.js";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export const fetchHtml = async url => {
  const res = await fetch(url, {
    headers: { "user-agent": UA, "accept-language": "uk,ru;q=0.9" },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
};

/**
 * Один проход по всем источникам. Ошибка одного источника не ломает остальные.
 * deps: { sources, storage, notify, fetchHtml, log }
 */
export const runOnce = async ({
  sources,
  storage,
  notify,
  fetchHtml: fetcher = fetchHtml,
  log = console.log,
}) => {
  const report = [];
  for (const src of sources) {
    try {
      if (!src.url) {
        log(`${src.name}: url не задан, пропускаю`);
        continue;
      }
      const html = await fetcher(src.url);
      const current = extractListings(html, {
        baseUrl: src.url,
        linkPattern: src.linkPattern,
      });

      // Защита: пустой результат = скорее всего сайт изменился или заблокировал.
      // Состояние не трогаем, шлём предупреждение.
      if (current.length === 0) {
        await notify(
          `⚠️ ${src.name}: не знайшла жодного оголошення. Можливо, сайт змінився або заблокував запит.`,
        );
        report.push({ source: src.name, found: 0, events: 0, warning: true });
        continue;
      }

      const stored = await storage.load(src.name);
      const baseline = stored === null;
      const { events, next } = diffListings(stored ?? {}, current, { baseline });

      for (const e of events) await notify(formatEvent(src.name, e));
      // Состояние сохраняем ПОСЛЕ успешной отправки, чтобы не потерять события.
      await storage.save(src.name, next);

      log(
        `${src.name}: знайдено ${current.length}, подій ${events.length}${baseline ? " (перший запуск, лише запам'ятала)" : ""}`,
      );
      report.push({ source: src.name, found: current.length, events: events.length, baseline });
    } catch (err) {
      log(`${src.name}: помилка ${err.message}`);
      try {
        await notify(`⚠️ ${src.name}: помилка ${err.message}`);
      } catch {
        /* не падаем из-за уведомления */
      }
      report.push({ source: src.name, error: err.message });
    }
  }
  return report;
};
