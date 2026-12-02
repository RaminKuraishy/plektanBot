// Локальный запуск на вашем компьютере:  node monitor/cli.js
// По умолчанию DRY-RUN: ничего никуда не отправляет, состояние пишет в monitor-state.json.
import * as dotenv from "dotenv";
import { FileStorage } from "./storage.js";
import { makeTelegramNotifier } from "./notify.js";
import { getSources } from "./sources.js";
import { runOnce } from "./run.js";

dotenv.config();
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
});
console.log(JSON.stringify(report, null, 2));
