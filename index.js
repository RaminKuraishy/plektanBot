import { Markup, Telegraf } from "telegraf";
import * as dotenv from "dotenv";
import { getAdvert } from "./components/api.js";
dotenv.config();

const USERNAME_WHITELIST = process.env.USERNAME_WHITELIST.split(",");
const ADMIN_CHAT_ID_PLEKTAN = process.env.ADMIN_CHAT_ID_PLEKTAN;
const SPECIAL_CHARS = [
  "\\",
  "*",
  "[",
  "]",
  "(",
  ")",
  "~",
  "`",
  ">",
  "<",
  "&",
  "#",
  "+",
  "-",
  "=",
  "|",
  "{",
  "}",
  ".",
  "!",
  "_",
];
let contactUserName = "managger_kingdom";

const escapeMarkdown = text => {
  SPECIAL_CHARS.forEach(char => (text = text.replaceAll(char, `\\${char}`)));
  return text;
};
const bot = new Telegraf(process.env.BOT_TOKEN);
bot.start(ctx => {
  console.log(ctx.message);
  ctx.reply(
    `Hello ${
      ctx.message.from.first_name
        ? ctx.message.from.first_name
        : "Have a nice day! "
    }`,
  );
});
bot.command("sticker", ctx => ctx.reply("Send me a sticker"));
bot.command("course", async ctx => {
  const text = "Натисніть кнопку щоб отримати квартири";
  await ctx.reply(
    text,
    Markup.inlineKeyboard([[Markup.button.callback("Get posts", "btn_1")]]),
  );
});
bot.hears("hi", ctx => ctx.reply("Hey there"));
bot.on("my_chat_member", ctx => {
  if (ctx.update.my_chat_member) {
    if (
      ["creator", "administrator", "member"].includes(
        ctx.update.my_chat_member.new_chat_member.status,
      )
    ) {
      ctx.sendMessage(
        `Hello! Added to chat ID - ${ctx.update.my_chat_member.chat.id}, Title - ${ctx.update.my_chat_member.chat.title}`,
        {
          chat_id: ADMIN_CHAT_ID_PLEKTAN,
        },
      );
    }
  }
});
bot.on("message", async ctx => {
  if (!USERNAME_WHITELIST.includes(ctx.update.message.chat.username)) {
    await ctx.reply("На жаль у вас немає доступу :(");
    return;
  }
  const advert = await getAdvert(ctx.message.text);
  JSON.stringify(advert);
  if (advert == null) {
    await ctx.reply("Обʼява не знайдена");
    return;
  }
  let {
    propertyComplex,
    housestr,
    advertInfo,
    streetId,
    roomCount,
    storey,
    price,
    storeys,
    media,
    ownerShip,
    guestsRequirements,
    legalInformation,
    areaTotal,
    pets,
    additionalPayments,
    deal,
  } = advert;
  propertyComplex = propertyComplex;

  if (!propertyComplex) {
    switch (streetId) {
      case "Йорданська вул.":
        propertyComplex = "Оболонь";
        break;
      case "Оболонський пр-т":
        propertyComplex = "Мінська";
        break;
      case "Озерна вул.":
        propertyComplex = "Героїв Дніпра";
        break;
      case "Олександра Архипенка вул.":
        propertyComplex = "Оболонь";
        break;
      case "Північна вул.":
        propertyComplex = "Героїв Дніпра";
        break;
      case "Прирічна вул.":
        propertyComplex = "Мінська";
        break;
      case "Приозерна вул.":
        propertyComplex = "Оболонь";
        break;
      case "Левка Лук'яненка вул.":
        propertyComplex = "Мінська";
        break;
      case "Богатирська вул.":
        propertyComplex = "Мінська";
        break;
      case "Гайдай Зої вул.":
        propertyComplex = "Мінська";
        break;
      case "Героїв Дніпра вул.":
        propertyComplex = "Героїв Дніпра";
        break;
      case "Володимира Івасюка пр-т":
        propertyComplex = "Мінська";
        break;
      case 'Героїв полку "Азов" вул.':
        propertyComplex = "Оболонь";
        break;
      case "Оболонська набережна вул.":
        propertyComplex = "Оболонь";
        break;
      case "Оболонська пл.":
        propertyComplex = "Оболонь";
        break;
      case "Світлицького вул.":
        propertyComplex = "Будинок 2018 Року";
        break;
      case "Білицька вул.":
        propertyComplex = "Будинок 2012 Року";
        break;
      case "Межова вул.":
        propertyComplex = "Будинок 2016 Року";
        break;
      case "Ужвій Наталії вул.":
        propertyComplex = "Будинок 2013 Року";
        break;
      case "Автозаводська вул.":
        propertyComplex = "Будинок 2006 Року";
        break;
      case "Естонська вул.":
        propertyComplex = "ЖК Coliving ONE Nivki";
        break;
      case "Правди пр-т":
        if (housestr.includes("5")) {
          propertyComplex = "Будинок 2011 Року";
        } else if (housestr.includes("31")) {
          propertyComplex = "Будинок 2008 Року";
        } else if (housestr.includes("19")) {
          propertyComplex = "Будинок 2007 Року";
        }
        break;
    }
  }

  const propertyComplexWords = [];

  for (const word of propertyComplex.split(" ")) {
    propertyComplexWords.push(word[0].toUpperCase() + word.substring(1));
  }
  propertyComplex = propertyComplexWords.join(" ").replace(/«|»/g, "");
  // let complexTag = propertyComplex.replace(/\s|ЖК|\-/g, "");
  let complexTag = propertyComplex.replace(/\s|ЖК|\-|\./g, "");

  if (propertyComplex.includes("ЖК Вул. Майорова, 6")) {
    if (housestr) {
      if (housestr.includes("7")) {
        propertyComplex = "Будинок 2010 року";
      } else if (housestr.includes("14")) {
        propertyComplex = "ЖК на Калнишевського,14";
      }
    }
  }
  if (propertyComplex.includes("Парковий Квартал")) {
    propertyComplex = "ЖК Місто Квітів";
  }

  let currPrice = `${price}`;
  if (currPrice.includes("$")) {
    currPrice = currPrice + "доларів";
  } else {
    currPrice = currPrice + "грн";
  }
  currPrice = currPrice.replace(/\$|₴|\s|/g, "");

  const residentialComplexEmojis = {
    "ЖК Яскравий": ["🌇", "🔸", process.env.CHAT_MINSKY],
    "ЖК Міністерський": ["🏙", "🔹", process.env.CHAT_MINSKY],
    "ЖК Бережанський": ["🌆", "🟠", process.env.CHAT_MINSKY],
    "ЖК Navigator": ["⛩", "🔺", process.env.CHAT_MINSKY],
    "ЖК Navigator 2": ["🗼", "🚩", process.env.CHAT_MINSKY],
    "ЖК Богатирський": ["🌆", "🟠", process.env.CHAT_MINSKY],
    "ЖК на Калнишевського,14": ["🔰", "♻️", process.env.CHAT_MINSKY],
    "Будинок 2010 року": ["🔴", "▫️", process.env.CHAT_MINSKY],
    "ЖК Вишиванка": ["⛩", "🟧", process.env.CHAT_MINSKY],
    "ЖК Італійський Квартал": ["🏘", "🇮🇹", process.env.CHAT_MINSKY],
    "ЖК Науковий": ["🏢", "🔷", process.env.CHAT_MINSKY],
    "Будинок 2006 Року": ["♻️", "🔘", process.env.CHAT_MINSKY],
    "ЖК Французький квартал 2": ["🏙", "🔺", process.env.CHAT_3],
    "ЖК Варшавський Мікрорайон": ["🏙", "🔹", process.env.CHAT_NYVKY],
    "ЖК Варшавський Плюс": ["🌃", "➕", process.env.CHAT_NYVKY],
    "ЖК Варшавський 2": ["🌃", "🔹🔷", process.env.CHAT_NYVKY],
    "ЖК Варшавський 3": ["🌃", "🔹🔷", process.env.CHAT_NYVKY],
    "ЖК Крістер Град": ["🏬", "🔸", process.env.CHAT_NYVKY],
    "ЖК Ліпінка": ["🏘", "🟢", process.env.CHAT_NYVKY],
    "ЖК Новомостицько-Замковецький": ["🌁", "▫️", process.env.CHAT_NYVKY],
    "ЖК Новомостицький": ["🏛", "⚫️", process.env.CHAT_NYVKY],
    "ЖК Паркове Місто": ["🍀", "🔸", process.env.CHAT_NYVKY],
    "ЖК Паркова Вежа": ["🎍", "🔸", process.env.CHAT_NYVKY],
    "ЖК Сирецькі Сади": ["🏠", "▫️", process.env.CHAT_NYVKY],
    "ЖК Dibrova Park": ["🏞", "✳️", process.env.CHAT_NYVKY],
    "ЖК Місто Квітів": ["🏞", "🌹", process.env.CHAT_NYVKY],
    "ЖК Файна Таун": ["🤽🏽‍♂️", "🔹", process.env.CHAT_3],
    "ЖК Gloria Park": ["🌇", "🔸", process.env.CHAT_3],
    "ЖК Наш Будинок": ["🏠", "▫️", process.env.CHAT_3],
    "ЖК San Francisco Creative House": ["🌉", "🔲", process.env.CHAT_3],
    "ЖК Нивки Парк": ["🌇", "🔸", process.env.CHAT_3],
    "ЖК Берестейський": ["🌉", "🔺", process.env.CHAT_3],
    "Будинок 2018 Року": ["♻️", "🔘", process.env.CHAT_NYVKY],
    "Будинок 2012 Року": ["♻️", "🔘", process.env.CHAT_NYVKY],
    "Будинок 2016 Року": ["♻️", "🔘", process.env.CHAT_NYVKY],
    "Будинок 2011 Року": ["♻️", "🔘", process.env.CHAT_NYVKY],
    "Будинок 2008 Року": ["♻️", "🔘", process.env.CHAT_NYVKY],
    "Будинок 2013 Року": ["♻️", "🔘", process.env.CHAT_NYVKY],
    "Будинок 2007 Року": ["♻️", "🔘", process.env.CHAT_NYVKY],
    "ЖК 7 Kvartal": ["♻️", "🔘", process.env.CHAT_NYVKY],
    "ЖК ObolonSKY": ["🏙", "🔵", process.env.CHAT_3],
    "ЖК Парус": ["⛵️", "⛴", process.env.CHAT_3],
    "ЖК Гранд": ["🕋", "✔️", process.env.CHAT_3],
    "ЖК Smart Plaza Obolon": ["🌠", "🧿", process.env.CHAT_3],
    "ЖК Obolon Residences": ["🏛", "🔘", process.env.CHAT_3],
    "ЖК Пассаж": ["🏭", "🔺", process.env.CHAT_3],
    "ЖК Obolon Tower": ["🌁", "🔳", process.env.CHAT_3],
    "ЖК Парк Стоун": ["🌠", "⚜️", process.env.CHAT_3],
    "ЖК Rybalsky": ["🗾", "🐳", process.env.CHAT_3],
    "ЖК Кристал-Оболонь": ["🌌", "🔮", process.env.CHAT_3],
    "ЖК Dock32": ["🗼", "🦮", process.env.CHAT_3],
    "ЖК Оазис": ["⛲", "💧", process.env.CHAT_3],
    "ЖК Rybalsky": ["🗾", "🐳", process.env.CHAT_3],
    "ЖК Uno City House": ["📕", "🔺", process.env.CHAT_3],
    "ЖК Вул. Героїв Полку Азов": ["🌉", "🔺", process.env.CHAT_3],
    "ЖК Львівський квартал": ["🗾", "🔺", process.env.CHAT_3],
    "ЖК Manhattan City": ["🌉", "🔵", process.env.CHAT_3],
    "ЖК Respublika": ["🎾", "🟢", process.env.CHAT_3],
    "ЖК Unit.Home": ["🌉", "🔵", process.env.CHAT_3],
    "ЖК Be The One": ["🌉", "🔵", process.env.CHAT_3],
    "ЖК Академ Парк": ["🌉", "🔵", process.env.CHAT_3],
    "ЖК Верховина": ["🌉", "🔵", process.env.CHAT_3],
    "ЖК Святобор": ["🌉", "🔵", process.env.CHAT_3],
    "ЖК Академмістечко": ["🌉", "🔵", process.env.CHAT_3],
    "ЖК Гармонія": ["🌉", "🔵", process.env.CHAT_3],
    "ЖК Coliving ONE Nivki": ["🌉", "▪️", process.env.CHAT_3],
    "ЖК Русанівська Гавань": ["7️⃣", "🔝", process.env.CHAT_3],
    "ЖК Seven": ["🌉", "▪️", process.env.CHAT_3],
    "ЖК Зарічний": ["🌉", "▪️", process.env.CHAT_3],
    "ЖК New York Concept House": ["🗽", "🟨", process.env.CHAT_3],
    "ЖК Берег Дніпра": ["🐳", "💧", process.env.CHAT_3],
    "ЖК Paradise Avenue": ["🐳", "💧", process.env.CHAT_3],
    "ЖК Нова Англія": ["🐳", "💧", process.env.CHAT_3],
    "ЖК ParkLend": ["🐳 ", "💧", process.env.CHAT_3],
    "ЖК Cosmopolitan": ["🍸", "🔺", process.env.CHAT_3],
    "ЖК Creator City,": ["🍸", "🔺", process.env.CHAT_3],
    "ЖК Poetica": ["🍸", "🔺", process.env.CHAT_3],

    Мінська: ["Ⓜ️", "💠", process.env.CHAT_MINSKY],
    Оболонь: ["Ⓜ️", "💠", process.env.CHAT_MINSKY],
    "Героїв Дніпра": ["Ⓜ️", "💠", process.env.CHAT_MINSKY],
  };
  const residentialComplexEmojisSale = {
    "ЖК Яскравий": ["🌇", "🔸", process.env.CHAT_Sale],
    "ЖК Міністерський": ["🏙", "🔹", process.env.CHAT_Sale],
    "ЖК Бережанський": ["🌆", "🟠", process.env.CHAT_Sale],
    "ЖК Navigator": ["⛩", "🔺", process.env.CHAT_Sale],
    "ЖК Navigator 2": ["🗼", "🚩", process.env.CHAT_Sale],
    "ЖК Богатирський": ["🌆", "🟠", process.env.CHAT_Sale],
    "ЖК на Калнишевського,14": ["🔰", "♻️", process.env.CHAT_Sale],
    "Будинок 2010 року": ["🔴", "▫️", process.env.CHAT_Sale],
    "ЖК Вишиванка": ["⛩", "🟧", process.env.CHAT_Sale],
    "ЖК Італійський Квартал": ["🏘", "🇮🇹", process.env.CHAT_Sale],
    "ЖК Науковий": ["🏢", "🔷", process.env.CHAT_Sale],
    "Будинок 2006 Року": ["♻️", "🔘", process.env.CHAT_Sale],
    "ЖК Французький квартал 2": ["🏙", "🔺", process.env.CHAT_Sale],
    "ЖК Варшавський Мікрорайон": ["🏙", "🔹", process.env.CHAT_Sale],
    "ЖК Варшавський Плюс": ["🌃", "➕", process.env.CHAT_Sale],
    "ЖК Варшавський 2": ["🌃", "🔹🔷", process.env.CHAT_Sale],
    "ЖК Варшавський 3": ["🌃", "🔹🔷", process.env.CHAT_Sale],
    "ЖК Крістер Град": ["🏬", "🔸", process.env.CHAT_Sale],
    "ЖК Ліпінка": ["🏘", "🟢", process.env.CHAT_Sale],
    "ЖК Новомостицько-Замковецький": ["🌁", "▫️", process.env.CHAT_Sale],
    "ЖК Новомостицький": ["🏛", "⚫️", process.env.CHAT_Sale],
    "ЖК Паркове Місто": ["🍀", "🔸", process.env.CHAT_Sale],
    "ЖК Паркова Вежа": ["🎍", "🔸", process.env.CHAT_Sale],
    "ЖК Сирецькі Сади": ["🏠", "▫️", process.env.CHAT_Sale],
    "ЖК Dibrova Park": ["🏞", "✳️", process.env.CHAT_Sale],
    "ЖК Місто Квітів": ["🏞", "🌹", process.env.CHAT_Sale],
    "ЖК Файна Таун": ["🌌", "▪️", process.env.CHAT_Sale],
    "ЖК Gloria Park": ["🌇", "🔸", process.env.CHAT_Sale],
    "ЖК Наш Будинок": ["🏠", "▫️", process.env.CHAT_Sale],
    "ЖК San Francisco Creative House": ["🌉", "🔲", process.env.CHAT_Sale],
    "ЖК Нивки Парк": ["🌇", "🔸", process.env.CHAT_Sale],
    "ЖК Берестейський": ["🌉", "🔺", process.env.CHAT_Sale],
    "Будинок 2018 Року": ["♻️", "🔘", process.env.CHAT_Sale],
    "Будинок 2012 Року": ["♻️", "🔘", process.env.CHAT_Sale],
    "Будинок 2016 Року": ["♻️", "🔘", process.env.CHAT_Sale],
    "Будинок 2011 Року": ["♻️", "🔘", process.env.CHAT_Sale],
    "Будинок 2008 Року": ["♻️", "🔘", process.env.CHAT_Sale],
    "Будинок 2013 Року": ["♻️", "🔘", process.env.CHAT_Sale],
    "Будинок 2007 Року": ["♻️", "🔘", process.env.CHAT_Sale],
    "ЖК ObolonSKY": ["🏙", "🔵", process.env.CHAT_Sale],
    "ЖК Парус": ["⛵️", "⛴", process.env.CHAT_Sale],
    "ЖК Гранд": ["🕋", "✔️", process.env.CHAT_Sale],
    "ЖК Smart Plaza Obolon": ["🌠", "🧿", process.env.CHAT_Sale],
    "ЖК Obolon Residences": ["🏛", "🔘", process.env.CHAT_Sale],
    "ЖК Пассаж": ["🏭", "🔺", process.env.CHAT_Sale],
    "ЖК Obolon Tower": ["🌁", "🔳", process.env.CHAT_Sale],
    "ЖК Парк Стоун": ["🌠", "⚜️", process.env.CHAT_Sale],
    "ЖК Rybalsky": ["🗾", "🐳", process.env.CHAT_Sale],
    "ЖК Кристал-Оболонь": ["🌌", "🔮", process.env.CHAT_Sale],
    "ЖК Dock32": ["🗼", "🦮", process.env.CHAT_Sale],
    "ЖК Оазис": ["⛲", "💧", process.env.CHAT_Sale],
    "ЖК Rybalsky": ["🗾", "🐳", process.env.CHAT_Sale],
    "ЖК Uno City House": ["📕", "🔺", process.env.CHAT_Sale],
    "ЖК Вул. Героїв Полку Азов": ["🌉", "🔺", process.env.CHAT_Sale],
    "ЖК Львівський квартал": ["🗾", "🔺", process.env.CHAT_Sale],
    "ЖК Manhattan City": ["🌉", "🔵", process.env.CHAT_Sale],
    "ЖК Respublika": ["🌉", "🔵", process.env.CHAT_Sale],
    "ЖК Be The One": ["🌉", "🔵", process.env.CHAT_Sale],
    "ЖК Академ Парк": ["🌉", "🔵", process.env.CHAT_Sale],
    "ЖК Верховина": ["🌉", "🔵", process.env.CHAT_Sale],
    "ЖК 7 Kvartal": ["♻️", "🔘", process.env.CHAT_Sale],
    "ЖК Святобор": ["🌉", "🔵", process.env.CHAT_Sale],
    "ЖК Академмістечко": ["🌉", "🔵", process.env.CHAT_Sale],
    "ЖК Гармонія": ["🌉", "🔵", process.env.CHAT_Sale],
    "ЖК Coliving ONE Nivki": ["🌉", "▪️", process.env.CHAT_Sale],
    "ЖК Русанівська Гавань": ["🌉", "▪️", process.env.CHAT_Sale],
    Мінська: ["Ⓜ️", "💠", process.env.CHAT_Sale],
    Оболонь: ["Ⓜ️", "💠", process.env.CHAT_Sale],
    "Героїв Дніпра": ["Ⓜ️", "💠", process.env.CHAT_Sale],
  };
  const complexEmoji = `${
    (residentialComplexEmojis[propertyComplex] || [null, null, null])[0] || ""
  } *${escapeMarkdown(propertyComplex)}* `;

  const draftEmojis =
    (residentialComplexEmojis[propertyComplex] || [null, null, null])[1] || "";

  complexTag = complexTag.replace("CreativeHouse", "");
  complexTag = complexTag.replace("Мікрорайон", "");

  if (complexTag.includes("Майорова")) {
    complexTag = "Калнишевського";
  }
  if (complexTag.includes("Будинок")) {
    complexTag = "НовийБудинок";
  }
  if (complexTag.includes("ГероївПолкуАзов")) {
    complexTag = "ЖКнаАзов8";
  }
  if (complexTag.includes("ПарковийКвартал")) {
    complexTag = "МістоКвітів";
  }

  const fireSticker = item => {
    if (additionalPayments.includes("по лічильниках і опалення")) {
      item = "🔥🔥🔥";
    } else if (additionalPayments.includes("плата по лічильниках")) {
      item = "🔥";
    } else {
      item = "";
    }
    return item;
  };
  const additionalInfo = item => {
    if (legalInformation) {
      if (legalInformation.includes("прописаний неповнолітній")) {
        item = "Перша здача! ";
      } else {
        item = "";
      }
      if (legalInformation.includes("в лізингу")) {
        item += "Сушильна машина! ";
      } else {
        item += "";
      }
      if (legalInformation.includes("під заставою")) {
        item += "Посудомийна машина! ";
      } else {
        item += "";
      }
      if (legalInformation.includes("накладено арешт")) {
        item += "Підігрів підлоги! ";
      } else {
        item += "";
      }
    } else {
      item = "";
    }
    return item;
  };
  const generatorInfo = item => {
    if (legalInformation) {
      if (legalInformation.includes("банківський конфіскат")) {
        item = "🔋ГЕНЕРАТОР!";
      } else {
        item = "";
      }
    } else {
      item = "";
    }
    return item;
  };
  const petsInfo = item => {
    if (pets.includes("Заборонено з тваринами")) {
      item = "🐾" + "Без тварин" + "\n";
    } else if (pets.includes("Можна з іншими тваринами")) {
      item = "🐸" + "Можна з тваринками\\!" + "\n";
    } else if (
      pets.includes("Можна з великим песиком") ||
      pets.includes("Можна з середнім песиком (до 25кг)") ||
      pets.includes("Можна з маленьким песиком (до 10кг)")
    ) {
      item = "🐶" + "Можна з собачками\\!" + "\n";
    } else if (pets.includes("Можна з котом")) {
      item = "🐱" + "Можна з котиками\\!" + "\n";
    } else {
      item = "";
    }
    return item;
  };

  const petsTag = item => {
    if (pets.includes("Заборонено з тваринами")) {
      item = "#н";
    } else if (
      pets.includes("Можна з іншими тваринами") ||
      pets.includes("Можна з великим песиком") ||
      pets.includes("Можна з середнім песиком (до 25кг)") ||
      pets.includes("Можна з маленьким песиком (до 10кг)") ||
      pets.includes("Можна з котом")
    ) {
      item = "#т";
    } else {
      item = "#п";
    }
    return item;
  };

  const changeStoreyTag = storeyTag => {
    if (storey <= 10 && storey < 11) {
      storeyTag = "#10п";
    }
    if (storey > 10 && storey < 16) {
      storeyTag = "#15п";
    }
    if (storey > 15) {
      storeyTag = "";
    }
    return storeyTag;
  };
  const legalInformationIncludes = item => {
    if (
      legalInformation.includes("прописаний неповнолітній") ||
      legalInformation.includes("під заставою") ||
      legalInformation.includes("накладено арешт") ||
      legalInformation.includes("в лізингу")
    ) {
      item = true;
    } else {
      item = false;
    }
    return item;
  };

  if (
    complexTag.includes("ФайнаТаун") ||
    complexTag.includes("Respublika") ||
    complexTag.includes("UnitHome") ||
    complexTag.includes("ManhattanCity")
  ) {
    contactUserName = "RaminKuraishy";
  } else if (
    complexTag.includes("Яскравий") ||
    complexTag.includes("Міністерський") ||
    complexTag.includes("Бережанський") ||
    complexTag.includes("Navigator") ||
    complexTag.includes("Navigator 2") ||
    complexTag.includes("Богатирський") ||
    complexTag.includes("Калнишевського") ||
    complexTag.includes("Будинок 2010 року") ||
    complexTag.includes("Італійський Квартал")
  ) {
    contactUserName = "petr_rent";
  } else {
    contactUserName = "managger_kingdom";
  }
  const draft = `
  ${complexEmoji}
${ownerShip === "кооперативна" ? "📍📍" : "📍"}__${
    streetId ? escapeMarkdown(streetId) : ""
  }${housestr ? escapeMarkdown(", " + housestr) : ""}__
  
${draftEmojis}${roomCount}\\-кімнатна квартира
${draftEmojis}Поверх: ${storey}/${storeys} ${escapeMarkdown(generatorInfo())}
${draftEmojis}Площа: ${escapeMarkdown(areaTotal.toString())}м2
${petsInfo()}\
${
  (legalInformation && legalInformationIncludes()) || advertInfo
    ? "💬" + escapeMarkdown(additionalInfo())
    : ""
}${legalInformation && legalInformationIncludes() && !advertInfo ? "\n" : ""}${
    advertInfo ? escapeMarkdown(advertInfo) + "\n" : ""
  }\
  
${currPrice.includes("доларів") ? "💵" : "💰"}Ціна: \\#${escapeMarkdown(
    currPrice,
  )}\\.${
    guestsRequirements.includes("не курящий") ? "\\(ТОРГ\\)" : ""
  }${fireSticker()}

📱_Записатися на перегляд, більше
_інформації:@${escapeMarkdown(contactUserName)}

\\#${roomCount}кімнатна \\#${
    escapeMarkdown(complexTag) || "НеЖк"
  } \\${changeStoreyTag()} \\${petsTag()}
  `;
  const mediaGroup = [];

  for (let i = 0; i < media.length; i += 1) {
    if (
      media[i] ===
        "https://re-media.plektan.com/img/prop/5b/47/5b4757fd31b8a8762e31c5205aa758f1.jpg" ||
      media[i] ===
        "https://re-media.plektan.com/img/prop/ec/e9/ece9bf60b023230a895831dd8bc5066e.jpg" ||
      media[i] ===
        "https://re-media.plektan.com/img/prop/dd/7c/dd7c1d944f6a0e2f46e370953f2f93c6.jpg" ||
      media[i] ===
        "https://re-media.plektan.com/img/prop/33/2b/332b8034d25ca8c3239c419c87389496.jpg"
    ) {
      console.warn("Problematic picture, ignoring");
      continue;
    }
    if (i === 0) {
      mediaGroup.push({
        type: "photo",
        media: media[i],
        caption: draft,
        parse_mode: "MarkdownV2",
      });
    } else {
      mediaGroup.push({
        type: "photo",
        media: media[i],
      });
    }
  }

  let chatId =
    (deal === "Продам"
      ? residentialComplexEmojisSale
      : residentialComplexEmojis)[propertyComplex]?.[2] || null;

  await ctx.replyWithMediaGroup(mediaGroup);
  if (chatId) {
    await ctx.sendMediaGroup(mediaGroup, {
      chat_id: chatId,
    });
  }
});
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
export const telegraf = bot;
export const handler = async event => {
  if (event.requestContext && event.requestContext.http) {
    if (event.requestContext.http.path === "/set-webhook") {
      const url = `https://${event.requestContext.domainName}/webhook`;
      await bot.telegram.setWebhook(url);
      return {
        statusCode: 200,
        body: JSON.stringify({ url }),
      };
    } else if (
      event.requestContext.http.path === "/webhook" &&
      event.requestContext.http.method === "POST"
    ) {
      if (event.body) {
        let body = event.body;
        if (event.isBase64Encoded) {
          body = Buffer.from(event.body, "base64");
        }
        try {
          await bot.handleUpdate(JSON.parse(body));
        } catch (e) {
          console.error(e);
        }
        return {
          statusCode: 200,
          body: JSON.stringify(true),
        };
      }
    }
  }
  return {
    statusCode: 400,
    body: JSON.stringify("invalid request"),
  };
};
