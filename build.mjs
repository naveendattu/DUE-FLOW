import { build } from "esbuild";
import { mkdirSync, readFileSync, readdirSync, cpSync } from "node:fs";
import { extname } from "node:path";
mkdirSync("dist/server", { recursive: true });
cpSync(".openai", "dist/.openai", { recursive: true });
cpSync("drizzle", "dist/drizzle", { recursive: true });
const assets = {};
const add = (name, buf) => {
  assets[name === "index.html" ? "/" : "/" + name] = [
    {
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript",
      ".css": "text/css",
      ".woff2": "font/woff2",
      ".webp": "image/webp",
      ".mp4": "video/mp4",
      ".webm": "video/webm",
    }[extname(name)],
    Buffer.from(buf).toString("base64"),
  ];
};
for (const name of readdirSync("public").filter(
  (n) => !["cloud.webp", "sky.webp"].includes(n),
))
  add(name, readFileSync("public/" + name));
const r = await build({
  entryPoints: ["app.jsx"],
  bundle: true,
  minify: true,
  loader: { ".woff2": "file" },
  outfile: "app.js",
  write: false,
});
for (const f of r.outputFiles) add(f.path.split("/").pop(), f.contents);
await build({
  entryPoints: ["worker.js"],
  bundle: true,
  format: "esm",
  platform: "browser",
  define: { ASSETS: JSON.stringify(assets) },
  outfile: "dist/server/index.js",
});
