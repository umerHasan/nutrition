// Produce a self-contained browser copy from the Vite output.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync(p, "utf8");
const asset = (ext) =>
  "dist/assets/" + readdirSync("dist/assets").find((f) => f.endsWith(ext));
const inline = (path, type) =>
  "data:" + type + ";base64," + readFileSync(path).toString("base64");
const css = read(asset(".css")).replace(
  /url\(\.\/([^)]*woff2)\)/g,
  (_, f) => "url(" + inline("dist/assets/" + f, "font/woff2") + ")",
);
const logo = inline("dist/leaf.svg", "image/svg+xml");
const js = read(asset(".js"))
  .replaceAll("./leaf.svg", logo)
  .replace(/<\/script/gi, "<\\/script");
const licenses = [
  "@fontsource-variable/dm-sans",
  "@fontsource-variable/fraunces",
  "react",
  "react-dom",
  "zod",
  "scheduler",
  "lucide-react",
  "decimal.js",
]
  .map(
    (p) =>
      p +
      "\n" +
      read(
        "node_modules/" + p + (p === "decimal.js" ? "/LICENCE.md" : "/LICENSE"),
      ),
  )
  .join("\n");
const html = read("dist/index.html")
  .replace(
    /<link rel="icon"[\s\S]*?<\/head>/,
    () =>
      '<link rel="icon" href="' + logo + '"><style>' + css + "</style></head>",
  )
  .replace("</body>", () => '<script type="module">' + js + "</script></body>");
writeFileSync(
  "Nourish.html",
  html + "\n<!--\n" + licenses.replaceAll("-->", "-- >") + "\n-->",
);
