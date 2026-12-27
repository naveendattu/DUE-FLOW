import { demo } from "./domain.js";
import React, { useEffect, useState as use } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Users,
  FileText,
  Bell,
  Settings,
  Download,
  Plus,
  Search,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  TriangleAlert,
  Ellipsis,
  Mail,
  X,
  Menu,
  Send,
  LogOut,
  ArrowRight,
  CalendarDays,
  Layers,
  Orbit,
  Asterisk,
  Hexagon,
  CircleDashed,
  Flower,
  Command,
  Zap,
  Sun,
  Box,
  SlidersHorizontal,
} from "lucide-react";
import "./style.css";
import Landing from "./Landing";
const view = new URLSearchParams(location.search).get("view");
const pages = {
  Dashboard: LayoutDashboard,
  Invoices: FileText,
  Customers: Users,
  Reminders: Bell,
  Settings,
};
const money = (n) =>
  (n / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: n % 100 ? 2 : 0,
  });
const date = (s) =>
  new Date(s + "T12:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
const today = (n = 0) =>
  new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const status = (i) =>
  i.paid ? "Paid" : i.due < today() ? "Overdue" : "Unpaid";
const brand = (
  <div className="brand">
    <svg width="34" height="34" viewBox="0 0 34 34">
      <path
        fill="#285df6"
        d="M1 3H18A14 14 0 0 1 18 31H1L7 20H17A3 3 0 0 0 17 14H7Z"
      />
      <path fill="#81adff" d="M1 14H15L12 20H1Z" />
    </svg>
    Dueflow
  </div>
);
function Avatar({ c }) {
  const j = c.logo,
    Icon = [
      Orbit,
      Layers,
      Asterisk,
      Hexagon,
      Flower,
      CircleDashed,
      Box,
      Command,
      Sun,
      Zap,
    ][j];
  return (
    <span
      className="avatar"
      style={{
        background:
          [
            "#6442fa",
            "#171b26",
            "#ff692d",
            "#137aee",
            "#11a482",
            "#ee4686",
            "#4b53c9",
            "#243445",
            "#ff944d",
            "#672bde",
          ][j] || "#e2ebff",
      }}
    >
      {Icon ? (
        <Icon color="white" size={19} strokeWidth={2.4} />
      ) : (
        c.name[0].toUpperCase()
      )}
    </span>
  );
}
function Chart({ j, list, demo }) {
  let path = [
    "M0 48 Q9 44 14 36 T30 32 T47 29 L58 17 Q64 11 72 18 T88 21 L110 4",
    "M0 46 L14 33 Q20 28 28 36 T44 34 L57 20 Q64 14 71 22 T86 26 L110 10",
    "M0 24 L12 15 Q18 9 25 18 L39 34 Q45 40 51 33 L63 22 Q69 16 76 25 L89 40 Q95 46 101 39 L110 32",
  ][j];
  if (!demo)
    path =
      "M0 52 " +
      Array.from(
        { length: 11 },
        (_, k) =>
          "L" +
          (k + 1) * 10 +
          " " +
          (52 -
            (46 *
              list
                .slice(0, Math.ceil(((k + 1) * list.length) / 11))
                .reduce((s, i) => s + i.amount, 0)) /
              (list.reduce((s, i) => s + i.amount, 0) || 1)),
      ).join(" ");
  return (
    <svg className="chart" viewBox="0 0 110 62">
      <defs>
        <linearGradient id={"g" + j} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".24" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " V62H0Z"} fill={"url(#g" + j + ")"} />
      <path
        d={path}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
function App() {
  const [d, set] = use(null),
    [p, page] = use("Dashboard"),
    [m, modal] = use(""),
    [q, search] = use(""),
    [f, filter] = use("All statuses"),
    [n, num] = use(0),
    [toast, say] = use(""),
    [error, err] = use(""),
    [loading, wait] = use(false),
    [nav, toggle] = use(false),
    [id, select] = use(),
    [cid, choose] = use(""),
    [register, signup] = use(view === "signup"),
    [offsets, timing] = use([]);
  function open(s) {
    err("");
    modal(s);
    toggle(false);
  }
  function go(s) {
    page(s);
    open("");
    search("");
    filter("All statuses");
    num(0);
    window.scrollTo(0, 0);
  }
  async function api(action, body = {}, after) {
    wait(true);
    err("");
    try {
      const payload = { ...body, action, revision: d?.revision };
      const data =
        view === "demo"
          ? await demo(payload)
          : await (
              await fetch("/api", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              })
            ).json();
      if (data.error) throw Error(data.error);
      set(data);
      timing(data.offsets || []);
      open("");
      if (data.notice) say(data.notice);
      after?.(data);
    } catch (e) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    api("session");
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => say(""), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);
  useEffect(() => {
    const esc = (e) => {
      if (e.key === "Escape") open("");
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const form = (fn) => (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    fn(Object.fromEntries(fd), fd);
  };
  const business = (
    <label>
      Business name
      <input name="name" required defaultValue={d?.demo ? "" : d?.name} />
    </label>
  );
  const warn = error && <p className="error">{error}</p>;
  const submit = (s) => (
    <button className="primary" disabled={loading}>
      {loading ? "Working…" : s}
    </button>
  );
  if (!d) return <center>{error || "Loading…"}</center>;
  if (!d.name)
    return (
      <main className="login panel">
        <a href="/" style={{ color: "inherit", textDecoration: "none" }}>
          {brand}
        </a>
        {d.authenticated ? (
          <>
            <h2>Create your free workspace</h2>
            <form onSubmit={form((b) => api("register", b))}>
              {business}
              <small>
                Records are saved to your signed-in account. Only add customer
                information you have permission to use.
              </small>
              {warn}
              {submit("Create workspace")}
            </form>
          </>
        ) : (
          <>
            <h2>Sign in to Dueflow</h2>
            <a
              href="/signin-with-chatgpt?return_to=%2F%3Fview%3Dapp"
              target="_top"
              className="link"
            >
              Continue with ChatGPT
            </a>
          </>
        )}
        <a className="link" href="/?view=demo">
          Explore demo
        </a>
      </main>
    );
  const customer = (i) => d.customers.find((c) => c.id == i.customer);
  const all = d.invoices,
    inv = all.find((i) => i.id === id),
    customers = p === "Customers",
    rem = p === "Reminders",
    settings = p === "Settings",
    dash = p === "Dashboard";
  const match = (s) => s.toLowerCase().includes(q.trim().toLowerCase());
  const rows = customers
    ? d.customers.filter((c) => match(c.name + c.email + c.phone))
    : all.filter(
        (i) =>
          (f === "All statuses" || status(i) === f) &&
          match("INV-" + i.id + " " + customer(i).name),
      );
  const size = 8,
    start = n * size;
  function details(i) {
    select(i.id);
    open("Invoice #INV-" + i.id);
  }
  function create(c = "") {
    choose(String(c));
    open("New invoice");
  }
  function report() {
    const csv = [
      [
        "Invoice",
        "Customer",
        "Amount USD",
        "Due date",
        "Status",
        "Channels",
        "Next reminder",
      ],
      ...rows.map((i) => [
        "INV-" + i.id,
        customer(i).name,
        (i.amount / 100).toFixed(2),
        i.due,
        status(i),
        i.channels?.join(" "),
        i.next,
      ]),
    ]
      .map((r) =>
        r
          .map(
            (v) =>
              '"' +
              String(v || "")
                .replace(/^[=+@-]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(","),
      )
      .join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "Dueflow-" + today() + ".csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 500);
  }
  const badge = (i) => (
    <span className={"badge " + status(i)}>{status(i)}</span>
  );
  const delivery = (
    <p>
      {d.demo
        ? "This demo uses sample data in this tab. No messages leave the demo."
        : "Prepare a draft, then open it below to review and send from your email or WhatsApp app. Nothing sends automatically."}
    </p>
  );
  return (
    <>
      {nav && <div className="shade" onClick={() => toggle(false)} />}
      <aside className={nav ? "show" : ""}>
        <a href="/" style={{ color: "inherit", textDecoration: "none" }}>
          {brand}
        </a>
        <nav>
          {Object.entries(pages).map(([s, I]) => (
            <button
              className={p === s ? "active" : ""}
              key={s}
              onClick={() => go(s)}
            >
              <I />
              {s}
            </button>
          ))}
        </nav>
        <div className="auto">
          <svg viewBox="0 0 170 72">
            <path
              d="M-5 51C65 78 76 19 46 34S72 88 109 38"
              stroke="#82a6ff"
              strokeDasharray="4 4"
              strokeWidth="1.6"
              fill="none"
            />
            <path
              fill="#85afff"
              d="M86 26L145 6L127 57L110 41L100 49L101 34Z"
            />
            <path fill="#3362ff" d="M101 34L145 6L110 41L100 49Z" />
            <path fill="#527eff" d="M110 41L145 6L127 57Z" />
            <path
              stroke="#82a6ff"
              strokeWidth="2"
              d="M69 10v10m-5-5h10m72 27v8m-4-4h8"
            />
          </svg>
          <b>Reminder drafts</b>
          <small>
            <i className={d.enabled ? "on" : ""} />
            {d.enabled ? "Active" : "Paused"}
          </small>
          <button className="link" onClick={() => go("Reminders")}>
            Manage schedule <ArrowRight size={15} />
          </button>
        </div>
        <button className="account" onClick={() => open("Account")}>
          <span className="avatar">
            {d.name
              .split(" ")
              .slice(0, 2)
              .map((x) => x[0])
              .join("")
              .toUpperCase()}
          </span>
          <span>
            {d.name}
            <small>{d.demo ? "Demo workspace" : "My workspace"}</small>
          </span>
          <ChevronsUpDown size={16} />
        </button>
      </aside>
      <main>
        <header>
          <button
            className="mobile"
            aria-label="Open menu"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <h1>{p}</h1>
          {!rem && !settings && (
            <div className="flex">
              {!customers && (
                <button onClick={report} aria-label="Export report">
                  <Download />
                  <span>Export</span>
                </button>
              )}
              <button
                className="primary"
                onClick={() => (customers ? open("Add customer") : create())}
              >
                <Plus />
                {customers ? "Add customer" : "New invoice"}
              </button>
            </div>
          )}
        </header>
        {!m && warn}
        {dash && (
          <div className="stats">
            {["Paid", "Unpaid", "Overdue"].map((s, j) => {
              const list = all.filter((i) => status(i) === s),
                I = [CircleCheck, Clock3, TriangleAlert][j];
              return (
                <button
                  key={s}
                  className={"panel stat " + s}
                  aria-pressed={f === s}
                  onClick={() => {
                    filter(f === s ? "All statuses" : s);
                    num(0);
                    search("");
                  }}
                >
                  <div className="flex">
                    <span className="icon">
                      <I />
                    </span>
                    {s}
                  </div>
                  <strong>
                    {money(list.reduce((a, i) => a + i.amount, 0))}
                  </strong>
                  <small>
                    {list.length} invoice{list.length !== 1 ? "s" : ""}
                  </small>
                  <Chart j={j} list={list} demo={d.demo} />
                </button>
              );
            })}
          </div>
        )}
        {settings ? (
          <section className="panel pad">
            <h2>Business details</h2>
            <form
              onSubmit={form((b) =>
                api("settings", {
                  ...b,
                  offsets: d.offsets,
                  enabled: d.enabled,
                }),
              )}
            >
              <label>
                Business name
                <input name="name" defaultValue={d.name} required />
              </label>
              <label>
                Payment instructions
                <input
                  name="notes"
                  placeholder="How should customers pay?"
                  defaultValue={d.notes}
                />
              </label>
              {submit("Save changes")}
            </form>
            <hr />
            <h2>Message delivery</h2>
            {delivery}
            <button onClick={() => open("Account")}>Account options</button>
          </section>
        ) : rem ? (
          <>
            <section className="panel pad">
              <h2>Reminder drafts</h2>
              <p>
                Dueflow prepares follow-up drafts for your selected channels
                when you open your workspace. Send them from your own apps. Mark
                an invoice paid to stop reminders.
              </p>
              <form
                onSubmit={form((b) =>
                  api("settings", {
                    name: d.name,
                    notes: d.notes,
                    enabled: !!b.enabled,
                    offsets,
                  }),
                )}
              >
                <label className="check">
                  <input
                    name="enabled"
                    type="checkbox"
                    defaultChecked={d.enabled}
                  />
                  Enable reminders
                </label>
                {offsets.map((v, k) => (
                  <div className="flex" key={k}>
                    <input
                      aria-label="Days"
                      type="number"
                      min="0"
                      max="365"
                      required
                      value={Math.abs(v)}
                      onChange={(e) =>
                        timing(
                          offsets.map((x, l) =>
                            k === l
                              ? (x < 0 ? -1 : 1) * Number(e.target.value)
                              : x,
                          ),
                        )
                      }
                    />
                    <select
                      aria-label="Timing"
                      value={v < 0 ? -1 : 1}
                      onChange={() =>
                        timing(offsets.map((x, l) => (k === l ? -x : x)))
                      }
                    >
                      <option value="-1">days before due date</option>
                      <option value="1">days after due date</option>
                    </select>
                    <button
                      type="button"
                      disabled={offsets.length === 1}
                      onClick={() => timing(offsets.filter((_, l) => k !== l))}
                    >
                      <X />
                    </button>
                  </div>
                ))}
                <small>
                  Use 0 for the due date. Drafts use UTC dates and skip the day
                  the invoice was prepared.
                </small>
                <button type="button" onClick={() => timing([...offsets, 1])}>
                  <Plus />
                  Add reminder
                </button>
                {submit("Save schedule")}
              </form>
            </section>
            <section className="panel pad">
              <h2>Reminder drafts</h2>
              {all
                .filter((i) => !i.paid && i.log[0]?.kind === "Payment reminder")
                .map((i) => (
                  <button
                    className="line"
                    key={i.id}
                    onClick={() => details(i)}
                  >
                    {customer(i).name} · INV-{i.id}
                    <small>Review draft</small>
                  </button>
                ))}
              <h2 style={{ marginTop: 24 }}>Upcoming reminders</h2>
              {!all.some((i) => i.next) && <p>No reminders scheduled.</p>}
              {all
                .filter((i) => i.next)
                .sort((a, b) => a.next.localeCompare(b.next))
                .map((i) => (
                  <button
                    key={i.id}
                    className="line"
                    onClick={() => details(i)}
                  >
                    {customer(i).name} · INV-{i.id}
                    <small>{date(i.next)}</small>
                  </button>
                ))}
            </section>
          </>
        ) : (
          <section
            className={customers ? "panel table customers" : "panel table"}
          >
            <div className="bar">
              <h2>
                {dash
                  ? "Recent invoices"
                  : customers
                    ? "All customers"
                    : "All invoices"}
              </h2>
              <div className="flex">
                <div className="search">
                  <Search />
                  <input
                    placeholder={
                      customers ? "Search customers..." : "Search invoices..."
                    }
                    value={q}
                    onChange={(e) => {
                      search(e.target.value);
                      num(0);
                    }}
                  />
                </div>
                {!customers && (
                  <div className="filter">
                    <select
                      aria-label="Status"
                      value={f}
                      onChange={(e) => {
                        filter(e.target.value);
                        num(0);
                      }}
                    >
                      {["All statuses", "Paid", "Unpaid", "Overdue"].map(
                        (x) => (
                          <option key={x}>{x}</option>
                        ),
                      )}
                    </select>
                    <ChevronDown />
                  </div>
                )}
              </div>
            </div>
            <div className="grid head">
              {(customers
                ? ["Customer", "Email", "WhatsApp", ""]
                : [
                    "Invoice",
                    "Customer",
                    "Amount",
                    "Due date",
                    "Status",
                    "Channel",
                    "",
                  ]
              ).map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
            {rows.slice(start, start + size).map((i) => {
              const c = customers ? i : customer(i);
              return (
                <button
                  key={i.id}
                  className="grid row"
                  onClick={() => (customers ? create(c.id) : details(i))}
                >
                  {!customers && <span className="number">INV-{i.id}</span>}
                  <span className="client">
                    <Avatar c={c} />
                    {c.name}
                  </span>
                  {customers ? (
                    <>
                      <span>{c.email || "—"}</span>
                      <span>{c.phone || "—"}</span>
                      <span className="link">New invoice</span>
                    </>
                  ) : (
                    <>
                      <b>{money(i.amount)}</b>
                      <span className="due">{date(i.due)}</span>
                      {badge(i)}
                      <span className="via">
                        {i.channels?.map((x) =>
                          x === "Email" ? (
                            <Mail key={x} aria-label={x} />
                          ) : (
                            <svg
                              key={x}
                              aria-label={x}
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#10b76c"
                              strokeWidth="2"
                            >
                              <path d="M4 17a10 10 0 1 1 4 4L2 22Z" />
                              <path
                                fill="#10b76c"
                                stroke="none"
                                d="M7 7q2-2 3 1l1 2-1.5 1.5q1 2 4 3l1.5-2 3 2q0 4-4 3Q6 14 7 7"
                              />
                            </svg>
                          ),
                        ) || "—"}
                      </span>
                      <Ellipsis />
                    </>
                  )}
                </button>
              );
            })}
            {!rows.length && (
              <center>
                {q || f !== "All statuses"
                  ? "No matches found."
                  : customers
                    ? "Add your first customer to get started."
                    : "Create your first invoice to get started."}
              </center>
            )}
            <footer>
              Showing {rows.length ? start + 1 : 0}–
              {Math.min(rows.length, start + size)} of {rows.length}{" "}
              {customers ? "customers" : "invoices"}
              <div className="flex">
                <button
                  aria-label="Previous page"
                  disabled={!n}
                  onClick={() => num(n - 1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Next page"
                  disabled={start + size >= rows.length}
                  onClick={() => num(n + 1)}
                >
                  <ChevronRight />
                </button>
              </div>
            </footer>
          </section>
        )}
      </main>
      {m && (
        <div
          className="shade"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) open("");
          }}
        >
          <section className="dialog panel pad" role="dialog" aria-label={m}>
            <header>
              <h2>{m}</h2>
              <button aria-label="Close" onClick={() => open("")}>
                <X />
              </button>
            </header>
            {m === "Account" ? (
              <>
                <p>
                  {d.name} ·{" "}
                  {d.demo
                    ? "Demo workspace. Create a separate account for your business."
                    : "Business workspace"}
                </p>
                <a
                  className="link"
                  target="_top"
                  href={
                    d.demo
                      ? "/signin-with-chatgpt?return_to=%2F%3Fview%3Dapp"
                      : "/signout-with-chatgpt?return_to=/"
                  }
                >
                  {d.demo ? "Continue with ChatGPT" : "Sign out"}
                </a>
              </>
            ) : m.includes("customer") ? (
              <form
                onSubmit={form((b) =>
                  api("customer", b, (data) => {
                    if (m === "New customer") create(data.customers[0].id);
                    else go("Customers");
                  }),
                )}
              >
                <label>
                  Customer name
                  <input autoFocus name="name" required />
                </label>
                <label>
                  Email
                  <input name="email" type="email" />
                </label>
                <label>
                  WhatsApp number
                  <input name="phone" type="tel" placeholder="+14155550123" />
                </label>
                <small>Provide at least one contact method.</small>
                {submit("Save customer")}
              </form>
            ) : m === "New invoice" ? (
              <form
                onSubmit={form((b) =>
                  api("invoice", b, (data) => {
                    go("Invoices");
                    details(data.invoices[0]);
                  }),
                )}
              >
                <label>
                  Customer
                  <select name="customer" required defaultValue={cid}>
                    <option value="">Select customer</option>
                    {d.customers.map((c) => (
                      <option value={c.id} key={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="link"
                  onClick={() => open("New customer")}
                >
                  <Plus />
                  Add customer
                </button>
                <label>
                  Description
                  <input
                    name="description"
                    required
                    placeholder="Product or service"
                  />
                </label>
                <label>
                  Amount (USD)
                  <input
                    name="amount"
                    type="number"
                    step=".01"
                    min=".01"
                    required
                  />
                </label>
                <label>
                  Due date
                  <input
                    name="due"
                    type="date"
                    defaultValue={today(14)}
                    required
                  />
                </label>
                {submit("Create invoice")}
              </form>
            ) : (
              inv && (
                <>
                  <div className="between">
                    <h2>{customer(inv).name}</h2>
                    {badge(inv)}
                  </div>
                  <p>{inv.description}</p>
                  <h2>{money(inv.amount)}</h2>
                  <p>
                    Due {date(inv.due)}
                    <br />
                    {inv.next
                      ? "Next draft · " + date(inv.next)
                      : inv.paid
                        ? "Reminders stopped"
                        : inv.sent
                          ? "No upcoming reminders"
                          : "No draft yet"}
                  </p>
                  {!inv.paid && (
                    <form
                      onSubmit={form((b, fd) =>
                        api(
                          "send",
                          { id, channels: fd.getAll("channel") },
                          () => details(inv),
                        ),
                      )}
                    >
                      {["Email", "WhatsApp"].map((x, k) => {
                        let contact = customer(inv)[k ? "phone" : "email"];
                        return (
                          contact && (
                            <label key={x} className="check">
                              <input
                                name="channel"
                                type="checkbox"
                                value={x}
                                defaultChecked={!k || !customer(inv).email}
                              />
                              {x} · {contact}
                            </label>
                          )
                        );
                      })}
                      {delivery}
                      {submit(d.demo ? "Preview invoice" : "Prepare invoice")}
                    </form>
                  )}
                  <button
                    className="pay"
                    disabled={loading}
                    onClick={() => api("pay", { id })}
                  >
                    <CircleCheck />
                    {inv.paid ? "Mark unpaid" : "Mark as paid"}
                  </button>
                  {!inv.paid && !d.demo && inv.log.length > 0 && (
                    <>
                      <h3>Ready to send</h3>
                      {inv.log.slice(0, inv.channels.length).map((l) => (
                        <p key={l.channel}>
                          <a
                            className="link"
                            rel="noreferrer"
                            target="_blank"
                            href={
                              l.channel === "Email"
                                ? "mailto:" +
                                  customer(inv).email +
                                  "?subject=INV-" +
                                  inv.id +
                                  "&body=" +
                                  encodeURIComponent(l.message)
                                : "https://wa.me/" +
                                  customer(inv).phone.slice(1) +
                                  "?text=" +
                                  encodeURIComponent(l.message)
                            }
                          >
                            Open {l.kind.toLowerCase()} in {l.channel}
                          </a>
                        </p>
                      ))}
                    </>
                  )}
                  {inv.log.map((l, k) => (
                    <details key={k}>
                      <summary>
                        {l.channel} · {l.kind} · {l.status}
                      </summary>
                      <p>
                        {new Date(l.time).toLocaleString()}
                        <br />
                        {l.message}
                      </p>
                    </details>
                  ))}
                </>
              )
            )}
            {warn}
          </section>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(
  view ? <App /> : <Landing brand={brand} />,
);
