import { createServer } from "node:http";
import app from "./dist/server/index.js";
const args = process.argv;
createServer(async (req, res) => {
  const r = await app.fetch(
    new Request("http://localhost" + req.url, {
      method: req.method,
      headers: { "content-type": "application/json" },
    }),
    {},
  );
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(
  Number(
    process.env.PORT ||
      (args.includes("--port") && args[args.indexOf("--port") + 1]) ||
      5173,
  ),
  "0.0.0.0",
);
