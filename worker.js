import { initial, state, update } from "./domain.js";
const json = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function api(request, env) {
  if (
    request.method !== "POST" ||
    !request.headers.get("content-type")?.startsWith("application/json") ||
    (request.headers.has("origin") &&
      request.headers.get("origin") !== new URL(request.url).origin)
  )
    return json({ error: "Invalid request" }, 403);
  const owner = request.headers.get("oai-authenticated-user-id");
  if (!owner) return json({});
  try {
    const raw = await request.text();
    if (raw.length > 16000)
      return json({ error: "Please shorten your entries." }, 413);
    const body = JSON.parse(raw);
    const db = env.DB;
    const row = await db
      .prepare("SELECT revision,data FROM workspaces WHERE owner=?")
      .bind(owner)
      .first();
    if (!row) {
      if (body.action !== "register") return json({ authenticated: true });
      if (
        typeof body.name !== "string" ||
        !body.name.trim() ||
        body.name.length > 120
      )
        return json(
          { error: "Enter your business name (up to 120 characters)." },
          400,
        );
      const d = initial(body.name.trim());
      await db
        .prepare("INSERT INTO workspaces(owner,revision,data) VALUES(?,1,?)")
        .bind(owner, JSON.stringify(d))
        .run();
      return json({ ...state(d), revision: 1 });
    }
    const d = JSON.parse(row.data);
    if (
      !["session", "register"].includes(body.action) &&
      body.revision !== row.revision
    )
      return json(
        { error: "This workspace changed. Reload and try again." },
        409,
      );
    let notice;
    try {
      notice = await update(d, body);
    } catch {
      return json(
        { error: "Check the contact details and required fields." },
        400,
      );
    }
    const data = JSON.stringify(d);
    if (data !== row.data) {
      if (new TextEncoder().encode(data).length > 1600000)
        return json(
          { error: "Workspace storage is full. Export your records." },
          413,
        );
      const result = await db
        .prepare(
          "UPDATE workspaces SET data=?,revision=revision+1 WHERE owner=? AND revision=?",
        )
        .bind(data, owner, row.revision)
        .run();
      if (!result.meta.changes)
        return json({ error: "Reload to see the latest changes." }, 409);
      row.revision++;
    }
    return json({ ...state(d), notice, revision: row.revision });
  } catch {
    return json({ error: "Workspace unavailable. Please retry." }, 503);
  }
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api") return api(request, env);
    const asset = Object.hasOwn(ASSETS, path) ? ASSETS[path] : null;
    if (!asset) return new Response("Not found", { status: 404 });
    const encoded = asset[1];
    const length =
      (encoded.length / 4) * 3 -
      (encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0);
    const headers = {
      "Content-Type": asset[0],
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Referrer-Policy": "no-referrer",
      "X-Content-Type-Options": "nosniff",
    };
    let start = 0,
      end = length - 1,
      status = 200;
    if (asset[0].startsWith("video/")) {
      headers["Accept-Ranges"] = "bytes";
      const match = /^bytes=(\d*)-(\d*)$/.exec(
        request.headers.get("Range") || "",
      );
      if (match && (match[1] || match[2])) {
        start = match[1]
          ? Number(match[1])
          : Math.max(0, length - Number(match[2]));
        if (match[1] && match[2]) end = Math.min(end, Number(match[2]));
        if (start > end)
          return new Response(null, {
            status: 416,
            headers: { "Content-Range": "bytes */" + length },
          });
        status = 206;
        headers["Content-Range"] = "bytes " + start + "-" + end + "/" + length;
      }
    }
    headers["Content-Length"] = String(end - start + 1);
    if (request.method === "HEAD")
      return new Response(null, { status, headers });
    // Decode only the complete base64 groups intersecting a requested byte range.
    const firstGroup = Math.floor(start / 3);
    const chunk = encoded.slice(4 * firstGroup, 4 * Math.ceil((end + 1) / 3));
    let bytes;
    if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(chunk);
    else {
      const binary = atob(chunk);
      bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    }
    const offset = start - firstGroup * 3;
    return new Response(bytes.subarray(offset, offset + end - start + 1), {
      status,
      headers,
    });
  },
};
