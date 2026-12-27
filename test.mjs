import { api } from "./worker.js";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("drizzle/0000_workspaces.sql", "utf8"));
const env = {
  DB: {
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
          ...(id ? { "oai-authenticated-user-id": id } : {}),
        },
        body: JSON.stringify(body),
      }),
      env,
    )
  ).json();
assert.deepEqual(await call("", { action: "register", name: "test" }), {});
let d = await call("A", { action: "register", name: "Shop" });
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
