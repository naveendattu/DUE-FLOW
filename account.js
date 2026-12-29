import { validate } from "./validation.js";
import { initial } from "./domain.js";
const enc = new TextEncoder();
const hex = (buffer) =>
  Array.from(new Uint8Array(buffer), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const digest = (token) =>
  crypto.subtle.digest("SHA-256", enc.encode(token)).then(hex);
async function derive(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: enc.encode(salt),
        iterations: 100000,
        hash: "SHA-512",
      },
      key,
      256,
    ),
  );
}
const number = (limit) =>
  Math.floor(
    (crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296) * limit,
  );
async function challenge(db, owner, accessible) {
  const now = Date.now(),
    nonce = crypto.randomUUID();
  const a = 11 + number(75),
    b = 2 + number(13);
  const answer = accessible
    ? String(a + b)
    : Array.from({ length: 6 }, () => String(number(10))).join("");
  const issued = await db
    .prepare(
      `INSERT INTO registration_checks VALUES(?,?,?,?,1,?)
 ON CONFLICT(owner) DO UPDATE SET nonce=excluded.nonce,answer=excluded.answer,expires=excluded.expires,
 attempts=CASE WHEN window_start<=? THEN 1 ELSE attempts+1 END,
 window_start=CASE WHEN window_start<=? THEN excluded.window_start ELSE window_start END
 WHERE window_start<=? OR attempts<30`,
    )
    .bind(
      owner,
      nonce,
      answer,
      now + 300000,
      now,
      now - 60000,
      now - 60000,
      now - 60000,
    )
    .run();
  if (!issued.meta.changes)
    return { error: "Too many challenges. Wait one minute and refresh." };
  if (accessible)
    return { nonce, question: "What is " + a + " plus " + b + "?" };
  const lines = [
    "M0 0H16",
    "M16 0V16",
    "M16 16V32",
    "M0 32H16",
    "M0 16V32",
    "M0 0V16",
    "M0 16H16",
  ];
  const segments = [
    "012345",
    "12",
    "01346",
    "01236",
    "1256",
    "02356",
    "023456",
    "012",
    "0123456",
    "012356",
  ];
  const ink = answer
    .split("")
    .map((n, i) => {
      const path = segments[+n]
        .split("")
        .map((j) => lines[j])
        .join("");
      return (
        '<path transform="translate(' +
        (13 + 32 * i + number(4)) +
        " " +
        (9 + number(8)) +
        ") rotate(" +
        (number(21) - 10) +
        ' 8 16)" d="' +
        path +
        '"/>'
      );
    })
    .join("");
  const noise = Array.from(
    { length: 7 },
    () =>
      '<path d="M0 ' +
      number(60) +
      " Q96 " +
      number(60) +
      " 204 " +
      number(60) +
      '"/>',
  ).join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="204" height="58" viewBox="0 0 204 58"><rect width="204" height="58" fill="#edf4ff"/><g fill="none" stroke="#afc7ed">' +
    noise +
    '</g><g stroke="#193f87" stroke-width="4" stroke-linecap="round" fill="none">' +
    ink +
    "</g></svg>";
  return { nonce, image: "data:image/svg+xml;base64," + btoa(svg) };
}
// Sites supplies the verified owner. The password unlocks only that owner's workspace.
export async function accountGate(db, owner, body, request, hasWorkspace) {
  const { action } = body,
    now = Date.now();
  const token = request.headers.get("X-Dueflow-Unlock") || "";
  const key = token ? await digest(token) : "";
  if (action === "lock") {
    await db
      .prepare("DELETE FROM workspace_unlocks WHERE owner=? AND digest=?")
      .bind(owner, key)
      .run();
    return { locked: true };
  }
  if (!hasWorkspace) {
    if (action === "challenge")
      return challenge(db, owner, body.accessible === true);
    if (action !== "register") return { authenticated: true, newUser: true };
    const error = validate(body);
    if (error) return { error };
    const test = await db
      .prepare(
        "DELETE FROM registration_checks WHERE owner=? AND nonce=? RETURNING answer,expires",
      )
      .bind(owner, body.nonce)
      .first();
    if (!test || test.expires <= now || body.answer.trim() !== test.answer)
      return { error: "Incorrect or expired CAPTCHA. Try the new challenge." };
    const salt = crypto.randomUUID(),
      verifier = await derive(body.password, salt);
    await db.batch([
      db
        .prepare(
          "INSERT INTO profiles(owner,full_name,email,phone,salt,verifier) VALUES(?,?,?,?,?,?)",
        )
        .bind(
          owner,
          body.fullName.trim(),
          body.email.trim().toLowerCase(),
          body.phone.trim(),
          salt,
          verifier,
        ),
      db
        .prepare("INSERT INTO workspaces(owner,revision,data) VALUES(?,1,?)")
        .bind(owner, JSON.stringify(initial(body.name.trim()))),
    ]);
  } else {
    const profile = await db
      .prepare("SELECT * FROM profiles WHERE owner=?")
      .bind(owner)
      .first();
    if (!profile) return null;
    if (
      key &&
      (await db
        .prepare(
          "SELECT 1 FROM workspace_unlocks WHERE owner=? AND digest=? AND expires>?",
        )
        .bind(owner, key, now)
        .first())
    )
      return null;
    if (action !== "login") return { authenticated: true, locked: true };
    if (profile.blocked_until > now)
      return { error: "Too many attempts. Try again in 15 minutes." };
    if (
      typeof body.password !== "string" ||
      body.password.length > 128 ||
      typeof body.email !== "string"
    )
      return { error: "Enter your email and password." };
    const supplied = await derive(body.password, profile.salt);
    let difference = 0;
    for (let i = 0; i < supplied.length; i++)
      difference |= supplied.charCodeAt(i) ^ profile.verifier.charCodeAt(i);
    if (difference !== 0 || profile.email !== body.email.trim().toLowerCase()) {
      await db
        .prepare(
          "UPDATE profiles SET failures=(failures+1)%5, blocked_until=CASE WHEN failures>=4 THEN ? ELSE blocked_until END WHERE owner=?",
        )
        .bind(now + 900000, owner)
        .run();
      return { error: "Email or password is incorrect." };
    }
    await db
      .prepare("UPDATE profiles SET failures=0,blocked_until=0 WHERE owner=?")
      .bind(owner)
      .run();
  }
  const unlock = hex(crypto.getRandomValues(new Uint8Array(32)));
  await db.batch([
    db.prepare("DELETE FROM workspace_unlocks WHERE expires<=?").bind(now),
    db
      .prepare("INSERT INTO workspace_unlocks VALUES(?,?,?)")
      .bind(await digest(unlock), owner, now + 28800000),
  ]);
  return { unlock };
}
