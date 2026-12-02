// Три площадки. URL с фильтрами (ЖК Файна Таун, без комиссии) берутся из переменных окружения,
// их вы копируете из адресной строки браузера после настройки фильтра на сайте.
// linkPattern — по каким ссылкам узнаём объявление. ВАЖНО: шаблоны написаны по общим признакам
// и ещё не проверены на живых страницах — см. monitor/README.md, шаг «Проверка на реальных страницах».
export const getSources = (env = process.env) => [
  {
    name: "OLX",
    url: env.MONITOR_URL_OLX,
    linkPattern: "/d/(uk/)?obyavlenie/|/d/uk/obyavlenie/|/obyavlenie/",
  },
  {
    name: "Realtor",
    url: env.MONITOR_URL_REALTOR,
    linkPattern: "/realty-|/uk/realty|/realty/",
  },
  {
    name: "DOM.RIA",
    url: env.MONITOR_URL_DOMRIA,
    linkPattern: "realty-.*\\d+\\.html",
  },
];
