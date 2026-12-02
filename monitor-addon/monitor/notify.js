const fmtPrice = (price, currency) =>
  price == null
    ? "ціну не знайдено"
    : `${price.toLocaleString("uk-UA")} ${currency === "UAH" ? "грн" : "$"}`;

export const formatEvent = (source, e) =>
  e.type === "new"
    ? `🆕 ${source}: нове оголошення\n${fmtPrice(e.price, e.currency)}\n${e.url}`
    : `📉 ${source}: ціна знизилась\n${fmtPrice(e.oldPrice, e.currency)} → ${fmtPrice(e.price, e.currency)}\n${e.url}`;

// Отправка только в этот чат (ваш личный/админский), НЕ в публичные каналы.
export const makeTelegramNotifier = ({ token, chatId, dryRun, log = console.log }) =>
  async text => {
    if (dryRun || !token || !chatId) {
      log(`[DRY-RUN] ${text.replace(/\n/g, " | ")}`);
      return;
    }
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
    });
    if (!res.ok) throw new Error(`Telegram ${res.status}`);
  };
