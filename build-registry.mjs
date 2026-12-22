// Writes the files the site serves: library.json for the page, r/*.json for `npx shadcn add`.
import { readFileSync, writeFileSync } from "node:fs";
import { names, styles, takes } from "./src/library.js";
const sounds = Object.fromEntries(Object.keys(styles).map((s) => [s, Object.fromEntries(names.map((n) => [n, takes(n, s)]))]));
writeFileSync("public/library.json", JSON.stringify({ styles, sounds }));
const file = (f) => ({ path: `remotion/${f}`, type: "registry:component", target: `components/video-sound/${f}`, content: readFileSync(`remotion/${f}`, "utf8") });
const base = { $schema: "https://ui.shadcn.com/schema/registry-item.json", type: "registry:component", dependencies: ["remotion", "@remotion/media", "video-sound-effects"] };
const items = [
  { ...base, name: "sfx", title: "Sfx", description: "A Remotion sound that lands on a moment, in one style for the whole video.", files: [file("sfx.tsx")] },
  { ...base, name: "shots", title: "Video shots with sound", description: "Remotion shots with sound built in: typed title, pop list, button press, count up, logo sting, slide in.", files: [file("sfx.tsx"), file("shots.tsx")] },
];
for (const i of items) writeFileSync(`public/r/${i.name}.json`, JSON.stringify(i, null, 1));
// The index of the registry, without file contents, as the shadcn directory asks.
writeFileSync("public/r/registry.json", JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "video-sound-effects", homepage: "https://anvolworks.com", items: items.map(({ $schema, files, ...i }) => ({ ...i, files: files.map(({ content, ...f }) => f) })) }, null, 1));
