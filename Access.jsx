import React, { useEffect, useRef, useState } from "react";
import { Check, Eye, EyeOff, RefreshCw, ShieldCheck } from "lucide-react";
import { rules, validate } from "./validation";
import "./access.css";

export function unlockHeaders() {
  return {
    "Content-Type": "application/json",
    "X-Dueflow-Unlock": sessionStorage.getItem("dueflow-unlock") || "",
  };
}
async function request(action, fields = {}) {
  const res = await fetch("/api", {
    method: "POST",
    headers: unlockHeaders(),
    body: JSON.stringify({ ...fields, action }),
  });
  const data = await res.json();
  if (data.error) throw Error(data.error);
  if (!res.ok) throw Error("Please try again.");
  return data;
}
export async function signOut() {
  try {
    await request("lock");
  } finally {
    sessionStorage.removeItem("dueflow-unlock");
    location.replace("/signout-with-chatgpt?return_to=/");
  }
}
function Secret({ label, name, signup, onChange }) {
  const [show, reveal] = useState(false);
  return (
    <label>
      {label}
      <span className="secret">
        <input
          name={name}
          required
          maxLength={128}
          autoComplete={signup ? "new-password" : "current-password"}
          type={show ? "text" : "password"}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          aria-label={(show ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => reveal(!show)}
        >
          {show ? <EyeOff /> : <Eye />}
        </button>
      </span>
    </label>
  );
}
export default function Access({ brand, user, view }) {
  const signup = user.newUser && view !== "login";
  const [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [captcha, setCaptcha] = useState(null),
    [error, err] = useState(""),
    [pending, busy] = useState(false);
  const generation = useRef(0);
  async function refresh(accessible = false) {
    const n = ++generation.current;
    setCaptcha(null);
    try {
      const result = await request("challenge", { accessible });
      if (!result.nonce) throw Error("Sign in again to continue.");
      if (n === generation.current) setCaptcha(result);
    } catch (e) {
      if (n === generation.current) {
        err(e.message);
        setCaptcha({});
      }
    }
  }
  useEffect(() => {
    if (signup) refresh();
  }, [signup]);
  async function submit(e) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (signup) {
      fields.nonce = captcha?.nonce;
      const problem = validate(fields);
      if (problem) {
        err(problem);
        return;
      }
    }
    err("");
    busy(true);
    try {
      const data = await request(signup ? "register" : "login", fields);
      if (!data.unlock) throw Error("Please reload and sign in again.");
      sessionStorage.setItem("dueflow-unlock", data.unlock);
      location.replace("/?view=app");
    } catch (e) {
      err(e.message);
      if (signup) await refresh(!!captcha?.question);
    } finally {
      busy(false);
    }
  }
  const createUrl = user.authenticated
    ? "/?view=signup"
    : "/signin-with-chatgpt?return_to=%2F%3Fview%3Dsignup";
  return (
    <div className="access-page">
      <main className={"access panel " + (signup ? "creating" : "")}>
        <a href="/" className="access-brand">
          {brand}
        </a>
        <h1>{signup ? "Create account" : "Sign in to Dueflow"}</h1>
        {!user.authenticated ? (
          <>
            <p>
              Use ChatGPT to verify your identity before opening your workspace.
            </p>
            <a
              className="primary access-cta"
              href="/signin-with-chatgpt?return_to=%2F%3Fview%3Dlogin"
              target="_top"
            >
              Continue with ChatGPT
            </a>
          </>
        ) : user.newUser && !signup ? (
          <p>You don’t have a workspace under this sign-in yet.</p>
        ) : (
          <>
            <p>
              {signup
                ? "Set up your free business workspace."
                : "Enter your Dueflow email and password to unlock your workspace."}
            </p>
            <form onSubmit={submit}>
              {signup && (
                <div className="fields">
                  <label>
                    Full name
                    <input
                      name="fullName"
                      autoComplete="name"
                      maxLength={120}
                      required
                    />
                  </label>
                  <label>
                    Business name
                    <input
                      name="name"
                      autoComplete="organization"
                      maxLength={120}
                      required
                    />
                  </label>
                </div>
              )}
              <div className="fields">
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    required
                    maxLength={254}
                    autoComplete="username"
                  />
                </label>
                {signup && (
                  <label>
                    Phone number
                    <input
                      name="phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="+1 555 123 4567"
                      required
                      maxLength={30}
                    />
                  </label>
                )}
              </div>
              <div className="fields">
                <Secret
                  name="password"
                  label="Password"
                  signup={signup}
                  onChange={setPassword}
                />
                {signup && (
                  <Secret
                    name="confirm"
                    label="Re-enter password"
                    signup
                    onChange={setConfirm}
                  />
                )}
              </div>
              {signup && (
                <>
                  <div className="password-list" aria-live="polite">
                    {rules(password).map(([label, ok]) => (
                      <span key={label} className={ok ? "met" : ""}>
                        <i aria-label={ok ? "Met" : "Required"}>
                          {ok && <Check />}
                        </i>
                        {label}
                      </span>
                    ))}
                  </div>
                  {confirm && confirm !== password && (
                    <small className="error">Passwords do not match.</small>
                  )}
                  <div className="verify">
                    <div className="verify-title">
                      <ShieldCheck /> CAPTCHA
                    </div>
                    <div className="challenge">
                      <div className="captcha-frame">
                        {!captcha ? (
                          "Loading…"
                        ) : captcha.image ? (
                          <img
                            width="204"
                            height="58"
                            src={captcha.image}
                            alt="Six-digit CAPTCHA. Choose the math question for a text alternative."
                          />
                        ) : (
                          captcha.question || "Refresh to retry"
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label="Refresh CAPTCHA"
                        disabled={!captcha || pending}
                        onClick={() => {
                          err("");
                          refresh(!!captcha.question);
                        }}
                      >
                        <RefreshCw />
                      </button>
                      <input
                        key={captcha?.nonce || "waiting"}
                        name="answer"
                        aria-label="CAPTCHA answer"
                        placeholder={
                          captcha?.question ? "Answer" : "Enter digits"
                        }
                        autoComplete="off"
                        maxLength={6}
                        inputMode="numeric"
                        required
                        disabled={!captcha?.nonce}
                      />
                    </div>
                    <button
                      type="button"
                      className="link"
                      disabled={!captcha || pending}
                      onClick={() => {
                        err("");
                        refresh(!captcha.question);
                      }}
                    >
                      {captcha?.question
                        ? "Use image CAPTCHA"
                        : "Use a math question"}
                    </button>
                  </div>
                </>
              )}
              {error && (
                <div className="error" role="alert">
                  {error}
                </div>
              )}
              <button
                className="primary"
                disabled={
                  pending ||
                  (signup &&
                    (!captcha?.nonce ||
                      rules(password).some(([, ok]) => !ok) ||
                      confirm !== password))
                }
              >
                {pending
                  ? "Please wait…"
                  : signup
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>
          </>
        )}
        {!signup && !user.locked && (
          <p className="access-foot">
            New user?{" "}
            <a target="_top" href={createUrl}>
              Create account
            </a>
          </p>
        )}
        {signup && (
          <p className="access-foot">
            Already registered? <a href="/?view=login">Sign in</a>
          </p>
        )}
        {user.authenticated && (
          <button className="link switch-user" onClick={signOut}>
            Sign out of ChatGPT on this site
          </button>
        )}
        <a className="access-demo" href="/?view=demo">
          Explore demo
        </a>
      </main>
    </div>
  );
}
