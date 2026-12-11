import { build, transform } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
const dir = new URL("./site/", import.meta.url);
const read = (name) => readFile(new URL(name, dir), "utf8");
const classic = await Promise.all(
  ["script.js", "portfolio.js", "glass.js", "cinema.js"].map(read),
);
const core = await build({
  entryPoints: ["src/main.js"],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  target: "es2020",
  legalComments: "eof",
});
const legacy = await transform(classic.join("\n"), {
  minify: true,
  target: "es2020",
  format: "iife",
});
const output = new URL("./dist/", import.meta.url);
await rm(output, { recursive: true, force: true });
await mkdir(output);
await cp(new URL("index.html", dir), new URL("index.html", output));
await cp(new URL("assets/", dir), new URL("assets/", output), { recursive: true });
await writeFile(
  new URL("experience.min.js", output),
  legacy.code + "\n" + core.outputFiles[0].text,
);
const styles = await Promise.all(
  ["style.css", "portfolio.css", "glass.css", "cinema.css", "crane.css", "v2.css"].map(read),
);
const css = await transform(styles.join("\n"), { loader: "css", minify: true });
await writeFile(new URL("experience.min.css", output), css.code);
console.log("Production assets built in dist/");
