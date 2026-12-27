const day = (n = 0, t = Date.now()) =>
  new Date(+new Date(t) + 86400000 * n).toISOString().slice(0, 10);
const uid = () => crypto.randomUUID();
const smtp = false,
  wa = false;
export { initial, state };
function initial(name, demo = false) {
  const d = {
    name,
    demo,
    customers: [],
    invoices: [],
    offsets: [-3, 0, 3, 7],
    enabled: true,
    notes: "",
  };
  if (demo) {
    const names = [
      "Orbit Studio",
      "Layers",
      "Capsule",
      "Sisyphus",
      "Quotient",
      "Circooles",
      "Catalog",
      "FocalPoint",
      "Northstar",
      "Acme Labs",
    ];
    d.customers = names.map((name, id) => ({
      id,
      name,
      email: name.toLowerCase().replace(" ", "") + "@example.com",
      phone: "+1202555010" + id,
      logo: id,
    }));
    d.invoices = [
      1250, 3400, 850, 2100, 1600, 4800, 950, 2300, 700, 1400, 2750, 3900, 650,
      3200, 1250, 2100, 800, 900, 550, 800, 950, 1100, 1700, 1900,
    ].map((amount, j) => ({
      id: 1048 - j,
      customer: j % 10,
      amount: amount * 100,
      due: day([6, -5, -4, 9, -2, 4, -8, -6, 5, -3][j] ?? -j),
      paid: ![0, 2, 3, 5, 7, 8, 12, 15].includes(j),
      description: "Design services",
      sent: day(-30),
      channels: [j % 2 ? "WhatsApp" : "Email"],
      log: [],
      done: [],
    }));
  }
  return d;
}
function schedule(d, i) {
  if (!i.sent || i.paid || !d.enabled) return [];
  return d.offsets
    .map((n) => day(n, i.due))
    .filter((date) => date > i.sent && !i.done.includes(date));
}
function state(d) {
  return {
    ...d,
    live: d.demo ? [] : [smtp && "Email", wa && "WhatsApp"].filter(Boolean),
    invoices: d.invoices.map((i) => ({ ...i, next: schedule(d, i)[0] })),
  };
}
async function deliver(id, d, i, kind, channels) {
  const c = d.customers.find((c) => c.id == i.customer);
  const vars = [
    c.name,
    d.name,
    "INV-" + i.id,
    "$" + (i.amount / 100).toFixed(2),
    i.due,
    i.description,
    d.notes || "Contact us with payment questions.",
  ];
  const message =
    "Hello " +
    c.name +
    ", " +
    kind +
    " from " +
    d.name +
    " • " +
    vars[2] +
    " • " +
    vars[3] +
    " due " +
    i.due +
    "\n" +
    i.description +
    "\n" +
    vars[6];
  const results = [];
  for (const channel of channels) {
    let status = d.demo ? "Preview" : "Draft";
    results.push({
      kind,
      channel,
      status,
      message,
      time: new Date().toISOString(),
    });
  }
  i.log.unshift(...results);
  if (kind === "Invoice") {
    const accepted = results
      .filter((r) => r.status !== "Failed")
      .map((r) => r.channel);
    if (accepted.length) {
      i.sent = day();
      i.channels = accepted;
      i.preview = results
        .filter((r) => r.status === "Preview")
        .map((r) => r.channel);
    }
  }
  return results.map((r) => r.channel + " · " + r.status).join(", ");
}
const check = (condition, message = "Check the form fields.") => {
  if (!condition) throw Error(message);
};
const email = (s) => /^[\w.+-]+@[\w.-]+\.\w+$/.test(s);
export async function update(d, b) {
  const id = "",
    a = b.action;
  let notice = "";
  if (a === "customer") {
    check(
      b.name.trim() &&
        (b.email || b.phone) &&
        (!b.email || email(b.email)) &&
        (!b.phone || /^\+[1-9]\d{7,14}$/.test(b.phone)),
      "Add a name and valid email or international phone number.",
    );
    d.customers.unshift({
      name: b.name.trim(),
      email: b.email,
      phone: b.phone,
      id: uid(),
    });
    notice = "Customer added";
  }
  if (a === "settings") {
    check(
      b.name.trim() &&
        b.offsets.length &&
        b.offsets.every((n) => Number.isInteger(n) && Math.abs(n) <= 365),
    );
    Object.assign(d, {
      name: b.name.trim(),
      notes: b.notes.trim(),
      enabled: !!b.enabled,
      offsets: [...new Set(b.offsets)].sort((a, b) => a - b),
    });
    notice = "Settings saved";
  }
  if (a === "invoice") {
    const amount = Math.round(Number(b.amount) * 100);
    check(
      d.customers.some((c) => String(c.id) === b.customer) &&
        amount > 0 &&
        amount < 1e12 &&
        day(0, b.due) === b.due &&
        b.description.trim(),
    );
    d.invoices.unshift({
      id: (d.invoices[0]?.id || 1000) + 1,
      customer: b.customer,
      amount,
      description: b.description.trim(),
      due: b.due,
      paid: false,
      log: [],
      done: [],
    });
  }
  const i = d.invoices.find((i) => i.id === b.id);
  if (a === "pay") {
    i.paid = !i.paid;
    notice = i.paid ? "Marked as paid" : "Payment reopened";
  }
  if (a === "send") {
    const c = d.customers.find((c) => c.id == i.customer);
    check(
      !i.paid &&
        Array.isArray(b.channels) &&
        b.channels.length > 0 &&
        b.channels.length <= 2 &&
        b.channels.every((x) =>
          x === "Email" ? c.email : x === "WhatsApp" && c.phone,
        ),
    );
    notice = await deliver(id, d, i, "Invoice", b.channels);
  }
  for (const i of d.invoices) {
    const dates = schedule(d, i).filter((date) => date <= day());
    if (dates.length) {
      i.done.push(...dates);
      await deliver(id, d, i, "Payment reminder", i.channels);
    }
  }
  return notice;
}
export async function demo(body) {
  const d =
    JSON.parse(sessionStorage.getItem("dueflow-sample") || "null") ||
    initial("Alex Morgan", true);
  const notice = await update(d, body);
  sessionStorage.setItem("dueflow-sample", JSON.stringify(d));
  return { ...state(d), notice };
}
