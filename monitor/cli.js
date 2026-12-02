// Локальный запуск на вашем компьютере:
//   node monitor/cli.js            — обычный проход (тестовый режим по умолчанию)
//   node monitor/cli.js --debug    — диагностика: что отвечает каждый сайт и какие ссылки на нём есть
import fs from "node:fs";
import * as dotenv from "dotenv";
import { FileStorage } from "./storage.js";
import { makeTelegramNotifier } from "./notify.js";
import { getSources } from "./sources.js";
import { runOnce } from "./run.js";
import { extractListings } from "./parse.js";

dotenv.config();

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const debug = async () => {
  fs.mkdirSync("monitor/debug", { recursive: true });
  for (const src of getSources()) {
    console.log(`\n=== ${src.name} ===`);
    if (!src.url) {
      console.log("url не задан");
      continue;
    }
    try {
      const res = await fetch(src.url, {
        headers: { "user-agent": UA, "accept-language": "uk,ru;q=0.9" },
        signal: AbortSignal.timeout(30000),
      });
      const html = await res.text();
      const file = `monitor/debug/${src.name}.html`;
      fs.writeFileSync(file, html);
      const title = (/<title[^>]*>([^<]*)/i.exec(html) || [])[1];
      console.log(`HTTP ${res.status}, ${html.length} байт, заголовок: ${title?.trim()}`);
      console.log(`HTML сохранён: ${file}`);
      const found = extractListings(html, { baseUrl: src.url, linkPattern: src.linkPattern });
      console.log(`по шаблону "${src.linkPattern}" найдено: ${found.length}`);
      found.slice(0, 5).forEach(f => console.log(`  ${f.url}  цена: ${f.price ?? "—"} ${f.currency ?? ""}`));
      // Все ссылки с цифрами в адресе — чтобы подобрать шаблон, если найдено 0
      const hrefs = [...new Set([...html.matchAll(/href="([^"#]+)"/g)].map(m => m[1]))]
        .filter(h => /\d{4,}/.test(h))
        .slice(0, 12);
      console.log("ссылки с длинными числами в адресе (образцы):");
      hrefs.forEach(h => console.log(`  ${h}`));
    } catch (e) {
      console.log(`ошибка: ${e.message}`);
    }
  }
};

if (process.argv.includes("--debug")) {
  await debug();
} else {
  const dryRun = process.env.MONITOR_DRY_RUN !== "false";
  const notify = makeTelegramNotifier({
    token: process.env.MONITOR_BOT_TOKEN,
    chatId: process.env.MONITOR_ADMIN_CHAT_ID,
    dryRun,
  });
  console.log(dryRun ? "РЕЖИМ ТЕСТУ: сообщения не отправляются" : "БОЕВОЙ РЕЖИМ");
  const report = await runOnce({
    sources: getSources(),
    storage: new FileStorage(process.env.MONITOR_STATE_FILE || "monitor-state.json"),
    notify,
    maxPages: parseInt(process.env.MONITOR_MAX_PAGES || "5", 10),
  });
  console.log(JSON.stringify(report, null, 2));
}
