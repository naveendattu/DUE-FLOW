import { api } from "./worker.js";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("drizzle/0000_workspaces.sql", "utf8"));
db.exec(readFileSync("drizzle/0001_profiles.sql", "utf8"));
let token = "";
const env = {
  DB: {
    batch: async (queries) => {
      db.exec("BEGIN");
      try {
        const results = queries.map((q) => q.run());
        db.exec("COMMIT");
        return results;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
    prepare: (q) => ({
      bind: (...v) => ({
        first: () => db.prepare(q).get(...v),
        run: () => ({ meta: db.prepare(q).run(...v) }),
      }),
    }),
  },
};
const call = async (id, body = { action: "session" }) =>
  (
    await api(
      new Request("https://example.org/api", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-Dueflow-Unlock": token,
          ...(id ? { "oai-authenticated-user-id": id } : {}),
        },
        body: JSON.stringify(body),
      }),
      env,
    )
  ).json();
assert.deepEqual(await call("", { action: "register", name: "test" }), {});
assert((await call("A", { action: "register", name: "Bypass" })).error);
const base = {
  fullName: "A User",
  name: "Shop",
  phone: "+1 2025550112",
  email: "owner@example.org",
  action: "register",
};
const password = "Valid_1234";
const challenge = async () => {
  const c = await call("A", { action: "challenge" });
  assert(c.image.startsWith("data:image/svg+xml;base64,"));
  const answer = db
    .prepare("SELECT answer FROM registration_checks WHERE owner='A'")
    .get().answer;
  assert.equal(answer.length, 6);
  return { ...base, password, confirm: password, nonce: c.nonce, answer };
};
let first = await challenge(),
  second = await challenge();
assert.notEqual(first.nonce, second.nonce);
for (const weak of [
  "A1!short",
  "lowercase1!",
  "Uppercase!!",
  "NoSpecial123",
  "NoSymbol 123",
]) {
  assert.match(
    (await call("A", { ...second, password: weak, confirm: weak })).error,
    /requirements/,
  );
}
for (const invalid of [
  { fullName: " " },
  { name: "" },
  { phone: "000" },
  { email: "test" },
  { confirm: password + "x" },
  { answer: "" },
])
  assert((await call("A", { ...second, ...invalid })).error);
assert.match((await call("A", first)).error, /CAPTCHA/);
assert.match(
  (await call("A", { ...second, answer: "wrong" })).error,
  /CAPTCHA/,
);
assert.match((await call("A", second)).error, /CAPTCHA/);
const expired = await challenge();
db.exec("UPDATE registration_checks SET expires=0");
assert.match((await call("A", expired)).error, /CAPTCHA/);
const math = await call("A", { action: "challenge", accessible: true });
assert(math.question);
const result = await call("A", {
  ...base,
  password,
  confirm: password,
  nonce: math.nonce,
  answer: String(
    math.question
      .match(/\d+/g)
      .map(Number)
      .reduce((a, b) => a + b),
  ),
});
assert(result.unlock, JSON.stringify(result));
assert((await call("A")).locked);
assert((await call("A", { action: "pay", id: 1 })).locked);
token = result.unlock;
assert.equal((await call("A")).name, "Shop");
assert((await call("B")).newUser);
assert(!JSON.stringify(await call("A")).includes(password));
await call("A", { action: "lock" });
assert((await call("A")).locked);
const login = { action: "login", email: base.email, password };
assert((await call("A", { ...login, password: "wrong" })).error);
assert((await call("A", { ...login, email: "bad@example.org" })).error);
token = (await call("A", login)).unlock;
assert(token);
let d = await call("A");
console.log(
  "CAPTCHA rotation, expiration, replay, password checks and login passed",
);
assert.equal(d.name, "Shop");
assert.equal((await call("B")).name, undefined);
const act = async (action, fields = {}) => {
  d = await call("A", { revision: d.revision, action, ...fields });
  assert(!d.error, d.error);
};
await act("customer", {
  name: "Customer",
  email: "test@example.com",
  phone: "+12025550111",
});
await act("invoice", {
  customer: d.customers[0].id,
  amount: 20,
  description: "Service",
  due: new Date().toISOString().slice(0, 10),
});
await act("send", { id: 1001, channels: ["Email", "WhatsApp"] });
assert.equal(d.invoices[0].log.length, 2);
db.exec(
  "UPDATE workspaces SET data=json_set(data,'$.invoices[0].sent','2020-01-01')",
);
await act("session");
await act("session");
assert.equal(d.invoices[0].log.length, 4);
await act("pay", { id: 1001 });
assert(d.invoices[0].paid && !d.invoices[0].next);
assert.equal((await call("B")).name, undefined);
db.prepare("INSERT INTO workspaces VALUES(?,?,?)").run(
  "legacy",
  1,
  JSON.stringify({
    name: "Previous",
    customers: [],
    invoices: [],
    offsets: [],
  }),
);
assert.equal((await call("legacy")).name, "Previous");
db.exec("UPDATE workspace_unlocks SET expires=0");
assert((await call("A")).locked);
for (let i = 0; i < 5; i++)
  assert((await call("A", { ...login, password: "bad" })).error);
assert.match((await call("A", login)).error, /15 minutes/);
console.log("Workspace isolation and invoice checks passed");
const { default: site } = await import("./dist/server/index.js");
const get = (file, headers = {}) =>
  site.fetch(new Request("https://example.org/" + file, { headers }), {});
for (const file of [
  "invoice.webp",
  "reminder.webp",
  "tracking.webp",
  "poster.webp",
  "overview.mp4",
  "overview.webm",
]) {
  const response = await get(file);
  assert.equal(response.status, 200);
  assert.deepEqual(
    Buffer.from(await response.arrayBuffer()),
    readFileSync("public/" + file),
  );
}
for (let [range, status] of [
  ["bytes=0-1", 206],
  ["bytes=-32", 206],
  ["bytes=9999999999-", 416],
]) {
  const part = await get("overview.mp4", { Range: range });
  assert.equal(part.status, status);
  assert.equal(
    (await part.arrayBuffer()).byteLength,
    status === 416 ? 0 : range.endsWith("1") ? 2 : 32,
  );
}
console.log("Media and video seeking checks passed");

for (const ext of ["webm", "mp4"]) {
  const url = "overview." + ext;
  const part = await get(url, { Range: "bytes=27-1029" });
  assert.equal(part.headers.get("content-type"), "video/" + ext);
  assert.deepEqual(
    Buffer.from(await part.arrayBuffer()),
    readFileSync("public/" + url).subarray(27, 1030),
  );
}
import { build } from "esbuild";
import { createRequire } from "node:module";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
const { outputFiles } = await build({
  entryPoints: ["Access.jsx"],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  packages: "external",
  loader: { ".css": "empty" },
});
const ui = { exports: {} };
new Function("require", "module", outputFiles[0].text)(
  createRequire(import.meta.url),
  ui,
);
const render = (user, view) =>
  renderToStaticMarkup(
    React.createElement(ui.exports.default, { brand: "Dueflow", user, view }),
  );
const signIn = render({}, "login");
assert(
  signIn.includes("Create account") && signIn.includes("Continue with ChatGPT"),
);
const signup = render({ authenticated: true, newUser: true }, "signup");
for (const field of [
  "fullName",
  "name",
  "email",
  "phone",
  "password",
  "confirm",
  "answer",
])
  assert(signup.includes('name="' + field + '"'));
assert(signup.includes("One uppercase letter") && signup.includes("CAPTCHA"));
const locked = render({ authenticated: true, locked: true }, "login");
assert(
  locked.includes('name="email"') &&
    locked.includes('name="password"') &&
    !locked.includes('name="confirm"'),
);
console.log("Sign-in and registration form rendering passed");
