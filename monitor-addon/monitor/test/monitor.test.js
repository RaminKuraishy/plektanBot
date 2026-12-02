import test from "node:test";
import assert from "node:assert/strict";
import { diffListings } from "../diff.js";
import { extractListings, parsePrice } from "../parse.js";
import { runOnce } from "../run.js";

const L = (url, price, currency = "USD") => ({ url, price, currency });

test("diff: первый запуск (baseline) запоминает, но не объявляет", () => {
  const { events, next } = diffListings({}, [L("a", 100), L("b", 200)], { baseline: true });
  assert.equal(events.length, 0);
  assert.deepEqual(Object.keys(next).sort(), ["a", "b"]);
});

test("diff: новое объявление", () => {
  const { events } = diffListings({ a: { price: 100, currency: "USD" } }, [L("a", 100), L("c", 300)]);
  assert.deepEqual(events.map(e => [e.type, e.url]), [["new", "c"]]);
});

test("diff: снижение цены", () => {
  const { events, next } = diffListings({ a: { price: 100, currency: "USD" } }, [L("a", 90)]);
  assert.equal(events[0].type, "price_drop");
  assert.equal(events[0].oldPrice, 100);
  assert.equal(next.a.price, 90);
});

test("diff: рост цены и та же цена не дают событий", () => {
  const prev = { a: { price: 100, currency: "USD" } };
  assert.equal(diffListings(prev, [L("a", 110)]).events.length, 0);
  assert.equal(diffListings(prev, [L("a", 100)]).events.length, 0);
});

test("diff: цена не найдена не затирает старую и не даёт события", () => {
  const prev = { a: { price: 100, currency: "USD" } };
  const { events, next } = diffListings(prev, [L("a", null, null)]);
  assert.equal(events.length, 0);
  assert.equal(next.a.price, 100);
});

test("diff: смена валюты не считается снижением цены", () => {
  const prev = { a: { price: 100000, currency: "UAH" } };
  assert.equal(diffListings(prev, [L("a", 2500, "USD")]).events.length, 0);
});

test("diff: пропавшие объявления не удаляются из памяти (нет ложных «новых» при сбое)", () => {
  const prev = { a: { price: 1, currency: "USD" }, b: { price: 2, currency: "USD" } };
  const { next } = diffListings(prev, [L("a", 1)]);
  assert.ok(next.b);
});

test("parsePrice", () => {
  assert.deepEqual(parsePrice("Ціна 85 000 $ торг"), { price: 85000, currency: "USD" });
  assert.deepEqual(parsePrice("2 500 000 грн"), { price: 2500000, currency: "UAH" });
  assert.deepEqual(parsePrice("договірна"), { price: null, currency: null });
});

const html = `
<a href="/d/uk/obyavlenie/kv-1-IDa.html?x=1">Квартира</a><div>45 000 $</div>
<a href="/d/uk/obyavlenie/kv-1-IDa.html?x=2">дубль</a>
<a href="/d/uk/obyavlenie/kv-2-IDb.html">Квартира 2</a><div>52 500 $</div>
<a href="/about">О нас</a>`;
const opts = { baseUrl: "https://www.olx.ua/uk/list/", linkPattern: "/obyavlenie/" };

test("extractListings: ссылки, дубли, цена, чужие ссылки", () => {
  const r = extractListings(html, opts);
  assert.equal(r.length, 2);
  assert.equal(r[0].url, "https://www.olx.ua/d/uk/obyavlenie/kv-1-IDa.html");
  assert.equal(r[0].price, 45000);
  assert.equal(r[1].price, 52500);
});

const mem = () => {
  const data = {};
  return {
    data,
    load: async s => data[s] ?? null,
    save: async (s, v) => {
      data[s] = v;
    },
  };
};
const src = [{ name: "OLX", url: "https://x/", linkPattern: "/obyavlenie/" }];

test("run: первый проход тихий, второй видит новое и снижение", async () => {
  const storage = mem();
  const sent = [];
  const notify = async t => sent.push(t);
  const log = () => {};
  await runOnce({ sources: src, storage, notify, log, fetchHtml: async () => html });
  assert.equal(sent.length, 0);

  const html2 = html
    .replace("45 000 $", "41 000 $")
    .concat('<a href="/d/uk/obyavlenie/kv-3-IDc.html">3</a><div>60 000 $</div>');
  await runOnce({ sources: src, storage, notify, log, fetchHtml: async () => html2 });
  assert.equal(sent.length, 2);
  assert.ok(sent.some(t => t.includes("ціна знизилась")));
  assert.ok(sent.some(t => t.includes("нове оголошення")));
});

test("run: пустая страница не портит состояние и даёт предупреждение", async () => {
  const storage = mem();
  const sent = [];
  const notify = async t => sent.push(t);
  const log = () => {};
  await runOnce({ sources: src, storage, notify, log, fetchHtml: async () => html });
  const before = JSON.stringify(storage.data);
  await runOnce({ sources: src, storage, notify, log, fetchHtml: async () => "<html>captcha</html>" });
  assert.equal(JSON.stringify(storage.data), before);
  assert.ok(sent[0].startsWith("⚠️"));
});

test("run: ошибка одного источника не мешает другому", async () => {
  const storage = mem();
  const notify = async () => {};
  const two = [
    { name: "A", url: "https://a/", linkPattern: "/obyavlenie/" },
    { name: "B", url: "https://b/", linkPattern: "/obyavlenie/" },
  ];
  const fetchHtml = async u => {
    if (u.includes("//a/")) throw new Error("HTTP 403");
    return html;
  };
  const rep = await runOnce({ sources: two, storage, notify, fetchHtml, log: () => {} });
  assert.equal(rep[0].error, "HTTP 403");
  assert.equal(rep[1].found, 2);
});

test("run: если уведомление не ушло, состояние не сохраняется (событие не потеряется)", async () => {
  const storage = mem();
  const log = () => {};
  await runOnce({ sources: src, storage, notify: async () => {}, log, fetchHtml: async () => html });
  const before = JSON.stringify(storage.data);
  const html2 = html.replace("45 000 $", "40 000 $");
  await runOnce({
    sources: src,
    storage,
    notify: async t => {
      if (!t.startsWith("⚠️")) throw new Error("telegram down");
    },
    log,
    fetchHtml: async () => html2,
  });
  assert.equal(JSON.stringify(storage.data), before);
});
