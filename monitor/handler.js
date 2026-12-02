// AWS Lambda: запускается по расписанию (EventBridge), отдельный сервис от основного бота.
import { DynamoStorage } from "./storage.js";
import { makeTelegramNotifier } from "./notify.js";
import { getSources } from "./sources.js";
import { runOnce } from "./run.js";

export const handler = async () => {
  // Аварийный выключатель: MONITOR_ENABLED=false в настройках — и монитор ничего не делает.
  if (process.env.MONITOR_ENABLED === "false") {
    return { skipped: true };
  }
  const dryRun = process.env.MONITOR_DRY_RUN !== "false"; // по умолчанию тестовый режим
  const notify = makeTelegramNotifier({
    token: process.env.MONITOR_BOT_TOKEN,
    chatId: process.env.MONITOR_ADMIN_CHAT_ID,
    dryRun,
  });
  const report = await runOnce({
    sources: getSources(),
    storage: new DynamoStorage(process.env.MONITOR_TABLE),
    notify,
    maxPages: parseInt(process.env.MONITOR_MAX_PAGES || "5", 10),
  });
  return { dryRun, report };
};
