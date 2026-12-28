import Reviews from "./Reviews";
import Overview from "./Overview";
import React, { useState, useEffect } from "react";
import {
  ArrowRight,
  Play,
  Plus,
  Check,
  Clock3,
  Mail,
  Bell,
  Menu,
  X,
} from "lucide-react";
import "./landing.css";

const services = [
  [
    "Send invoices",
    "Add a customer, enter the amount and due date, then send the invoice by email or WhatsApp.",
  ],
  [
    "Plan reminders",
    "Choose when to follow up before or after the due date. Mark the invoice paid to stop reminders.",
  ],
  [
    "Track payments",
    "See paid, unpaid and overdue invoices at a glance. Filter by customer or status and export a CSV report.",
  ],
];
const questions = [
  [
    "Is Dueflow free?",
    "Yes. Try the demo without signing in or continue with ChatGPT to save your own workspace. No payment card is required.",
  ],
  [
    "Can I try Dueflow without an account?",
    "Yes. Open the live demo to explore sample invoices, create a customer and preview messages without contacting anyone.",
  ],
  [
    "How do email and WhatsApp delivery work?",
    "Dueflow prepares messages for you. When you open your workspace, due reminders appear as drafts. You review and send each message in your email or WhatsApp app. There is no background delivery.",
  ],
  [
    "Can I change the reminder schedule?",
    "Yes. In Reminders, set the number of days before or after the due date, use zero for the due date itself, or pause all reminders.",
  ],
  [
    "Does Dueflow take payments?",
    "Dueflow tracks payments you receive separately. Add your payment instructions in Settings, then mark an invoice paid when the money arrives.",
  ],
];
const steps = [
  [
    "Send the invoice",
    "Choose email or WhatsApp and set a due date for your customer.",
    "Invoice sent",
    "May 1",
    "Email",
    Mail,
  ],
  [
    "Schedule a follow-up",
    "Choose a reminder three days before payment is due. If the invoice is still open, review the draft and send it from your app.",
    "Reminder sent",
    "May 12",
    "3 days before due date",
    Bell,
  ],
  [
    "Record the payment",
    "When you receive the money, mark the invoice paid. Dueflow stops the remaining reminders.",
    "Paid",
    "May 14",
    "Reminders stopped",
    Check,
  ],
];
function Walkthrough() {
  const [step, choose] = useState(0);
  const [, , label, day, caption, Icon] = steps[step];
  return (
    <section className="walk" id="how">
      <div className="wrap duo reveal">
        <div>
          <div className="kicker">How it works</div>
          <h2>Follow one invoice</h2>
          {steps.map(([title, text], i) => (
            <button key={i} aria-pressed={step === i} onClick={() => choose(i)}>
              <span>{i + 1}</span>
              <div>
                {title}
                {step === i && <p>{text}</p>}
              </div>
            </button>
          ))}
        </div>
        <div className="example">
          <div className="paper">
            <div className="pair">
              Orbit Studio <span>INV-1048</span>
            </div>
            <strong>$1,250.00</strong>
            <div className="flex">
              <Clock3 />
              Due May 15
            </div>
            <div className="timeline">
              {steps.map((_, i) => (
                <span key={i} className={i <= step ? "done" : ""} />
              ))}
            </div>
            <div className="event" key={step} aria-live="polite">
              <span>
                <Icon />
              </span>
              <div>
                {label}
                <small>{caption}</small>
              </div>
              <time>{day}</time>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
export default function Landing({ brand }) {
  const [menu, show] = useState(false);
  const [account, setAccount] = useState(false);
  useEffect(() => {
    document.title = "Dueflow • Payment follow-ups for small businesses";
    fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "session" }),
    })
      .then((r) => r.json())
      .then((d) => setAccount(!!d.name || !!d.authenticated))
      .catch(() => {});
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("seen");
            observer.unobserve(entry.target);
          }
        }),
      { threshold: 0.1 },
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  const start = (
    <a
      className="cta"
      target="_top"
      href={
        account
          ? "?view=app"
          : "/signin-with-chatgpt?return_to=%2F%3Fview%3Dapp"
      }
    >
      {account ? "Dashboard" : "Start free"}
    </a>
  );
  return (
    <div
      className="home"
      id="top"
      onKeyDown={(e) => {
        if (e.key === "Escape") show(false);
      }}
    >
      <div className="mast wrap">
        <a href="#top" aria-label="Dueflow home">
          {brand}
        </a>
        <div
          className={"anchors " + (menu ? "unfold" : "")}
          onClick={() => show(false)}
        >
          <a href="#services">Services</a>
          <a href="#how">How it works</a>
          <a href="#faq">FAQ</a>
        </div>
        <div className="actions">
          {!account && (
            <a
              target="_top"
              href="/signin-with-chatgpt?return_to=%2F%3Fview%3Dapp"
            >
              Sign in
            </a>
          )}
          {start}
          <button
            aria-label="Toggle navigation"
            aria-expanded={menu}
            onClick={() => show(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <section className="sky">
        <Overview />
        <div className="wrap intro">
          <h1>
            Get paid without
            <br />
            <em>
              the chase.
              <svg viewBox="0 0 300 18" aria-hidden="true">
                <path
                  d="M3 15 Q133 -9 297 10 Q301 13 294 14 Q165 5 3 18Z"
                  fill="currentColor"
                />
              </svg>
            </em>
          </h1>
          <p>
            Dueflow helps small businesses send invoices, plan payment
            reminders, and track who’s paid — all in one place.
          </p>
          <div className="actions">
            {start}
            {!account && (
              <a className="try" href="?view=demo">
                <Play fill="currentColor" />
                Try live demo
              </a>
            )}
          </div>
        </div>
      </section>
      <section className="wrap services" id="services">
        <div className="kicker">Our services</div>
        <h2>From invoice to payment</h2>
        <div className="offers">
          {services.map(([title, text], i) => (
            <article
              className="reveal"
              key={i}
              style={{ "--delay": i * 100 + "ms" }}
            >
              <div className="art">
                <img
                  loading="lazy"
                  src={["/invoice.webp", "/reminder.webp", "/tracking.webp"][i]}
                  alt={
                    [
                      "Dueflow invoice for Orbit Studio showing the amount and due date",
                      "Phone showing reminders before, on and after the due date",
                      "Tablet showing paid, unpaid and overdue invoice totals",
                    ][i]
                  }
                />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <Walkthrough />
      <section id="faq" className="wrap faq reveal">
        <h2>Frequently asked questions</h2>
        {questions.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <Reviews />
      <div className="wrap bottom">
        <a href="#top">{brand}</a>
        {start}
      </div>
    </div>
  );
}
