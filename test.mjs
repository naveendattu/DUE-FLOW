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
