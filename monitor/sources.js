// Три площадки. URL с фильтрами (ЖК Файна Таун, без комиссии) берутся из переменных окружения.
// linkPattern — по каким ссылкам узнаём объявление (регулярное выражение).
// Если на каком-то сайте найдено 0 или не то число, запустите `node monitor/cli.js --debug`
// и пришлите вывод — шаблон подправим. Шаблон можно также задать без правки кода:
// MONITOR_PATTERN_OLX / MONITOR_PATTERN_RIELTOR / MONITOR_PATTERN_DOMRIA в .env.
export const getSources = (env = process.env) => [
  {
    name: "OLX",
    url: env.MONITOR_URL_OLX,
    linkPattern: env.MONITOR_PATTERN_OLX || "/d/(uk/)?obyavlenie/|/obyavlenie/",
  },
  {
    name: "Rieltor",
    // MONITOR_URL_REALTOR принимается для совместимости со старым названием
    url: env.MONITOR_URL_RIELTOR || env.MONITOR_URL_REALTOR,
    linkPattern: env.MONITOR_PATTERN_RIELTOR || "/(flats|houses)-(sale|rent)/.+-[a-z]?\\d+/?$",
  },
  {
    name: "DOM.RIA",
    url: env.MONITOR_URL_DOMRIA,
    linkPattern: env.MONITOR_PATTERN_DOMRIA || "realty-.*\\d+\\.html|/uk/realty-.*\\d+\\.html",
  },
];
