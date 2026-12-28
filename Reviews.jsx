import React, { useEffect, useState } from "react";
import {
  Pause,
  Play,
  Star,
  Camera,
  Store,
  Palette,
  Scissors,
  Flower2,
  Coffee,
} from "lucide-react";

const examples = [
  [
    Camera,
    "Photographer",
    5,
    "After a shoot, I can prepare the invoice on my phone while the details are still fresh.",
  ],
  [
    Store,
    "Shop owner",
    5,
    "I check the overdue list before opening the shop. It tells me exactly who to follow up with.",
  ],
  [
    Palette,
    "Freelance designer",
    4,
    "I like having a reminder drafted for me. I can still add a personal note before I send it.",
  ],
  [
    Scissors,
    "Salon owner",
    5,
    "My clients prefer WhatsApp. It’s handy to have the amount and due date in one message.",
  ],
  [
    Flower2,
    "Florist",
    5,
    "I set a reminder three days before the balance is due on a wedding order. That’s one less date to remember.",
  ],
  [
    Coffee,
    "Café owner",
    4,
    "I export the month’s catering invoices and send the file straight to my bookkeeper.",
  ],
];

export default function Reviews() {
  const [paused, setPaused] = useState(false);
  const [first, setFirst] = useState(0);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setFirst((index) => (index + examples.length - 1) % examples.length);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [paused]);
  // Prepend the previous review and slide the existing cards one place right.
  const ordered = examples.map(
    (_, i) => examples[(first + i) % examples.length],
  );
  return (
    <section id="reviews" className="reviews" aria-labelledby="review-title">
      <div className="wrap">
        <div className="review-heading">
          <div>
            <div className="kicker">Sample reviews</div>
            <h2 id="review-title">Reviews &amp; ratings</h2>
          </div>
          <button
            type="button"
            aria-label={paused ? "Resume reviews" : "Pause reviews"}
            onClick={() => setPaused(!paused)}
          >
            {paused ? <Play /> : <Pause />}
          </button>
        </div>
        <div
          className="review-window"
          tabIndex={0}
          aria-label="Illustrative examples, not customer testimonials"
          role="group"
        >
          <div className="review-track" key={first}>
            {ordered.map(([Icon, role, stars, quote]) => (
              <figure key={role}>
                <div
                  className="review-stars"
                  role="img"
                  aria-label={stars + " out of 5 stars"}
                >
                  {[0, 1, 2, 3, 4].map((n) => (
                    <Star
                      key={n}
                      aria-hidden="true"
                      fill="currentColor"
                      color={n < stars ? "#eea111" : "#dce3ee"}
                    />
                  ))}
                </div>
                <blockquote>“{quote}”</blockquote>
                <figcaption>
                  <span>
                    <Icon aria-hidden="true" />
                  </span>
                  {role}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
