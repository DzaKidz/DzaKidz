// Draws assets/stats-{light,dark}.svg from public GitHub data and assets/tools-{light,dark}.svg from TOOLS. Run: node .github/scripts/stats.mjs
import { writeFileSync } from "node:fs";

const USER = "DzaKidz";
// Edit this list to change the tools card (and the alt text in README.md).
const TOOLS = [
  ["Frontend", "screen", "#8FD3C4", ["TypeScript", "React", "Next.js", "Tailwind CSS"]],
  ["Backend", "server", "#A9C4EE", ["Node.js", "Express", "PostgreSQL", "PHP", "Python"]],
  ["Desktop", "gear", "#D3B8EC", ["Rust", "Tauri"]],
  ["Design", "brush", "#F4D675", ["Illustrator", "Photoshop", "Figma"]],
  ["Motion", "film", "#F3A988", ["After Effects", "Premiere", "DaVinci Resolve", "Blender"]],
];
const headers = { "User-Agent": "profile-stats" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

// Any failed request stops the run, so a bad response never overwrites good cards.
const get = async (url, opts = { headers }) => {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res;
};

const repos = await (await get(`https://api.github.com/users/${USER}/repos?per_page=100`)).json();
const bytes = {};
for (const repo of repos.filter((r) => !r.fork)) {
  for (const [lang, n] of Object.entries(await (await get(repo.languages_url)).json())) {
    bytes[lang] = (bytes[lang] ?? 0) + n;
  }
}
const total = Object.values(bytes).reduce((a, b) => a + b, 0);
if (!total) throw new Error("No language data");
const ranked = Object.entries(bytes).sort((a, b) => b[1] - a[1]);
const langs = ranked.slice(0, 6).map(([name, n]) => ({ name, share: n / total }));

const page = await (await get(`https://github.com/users/${USER}/contributions`, {})).text();
const contributions = page.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1];
if (!contributions) throw new Error("Contribution count not found");

const stats = [
  ["Contribs", contributions, "spark"],
  ["Repos", String(repos.length), "book"],
  ["Stars", String(repos.reduce((a, r) => a + r.stargazers_count, 0)), "star"],
  ["Languages", String(ranked.length), "code"],
];

// 5x7 pixel font, one byte per column, ASCII 32-122
const FONT =
  "0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43 007F414141 0204081020 004141417F 0402010204 4040404040 0003070800 2054547840 7F28444438 3844444428 384444287F 3854545418 00087E0902 18A4A49C78 7F08040478 00447D4000 2040403D00 7F10284400 00417F4000 7C04780478 7C08040478 3844444438 FC18242418 18242418FC 7C08040408 4854545424 04043F4424 3C4040207C 1C2040201C 3C4030403C 4428102844 4C9090907C 4464544C44"
    .split(" ");
const glyph = (ch) => {
  if (ch === " ") return [0, 0, 0];
  const cols = (FONT[ch.charCodeAt(0) - 32] ?? FONT[31]).match(/../g).map((h) => parseInt(h, 16));
  while (cols[0] === 0) cols.shift();
  while (cols.at(-1) === 0) cols.pop();
  return cols;
};
const width = (s, k = 1) => [...s].reduce((w, ch) => w + (glyph(ch).length + 1) * k, -k);
const text = (s, x, y, fill, k = 1) => {
  let d = "";
  for (const ch of s) {
    const cols = glyph(ch);
    cols.forEach((col, i) => {
      for (let j = 0; j < 8; j++) if ((col >> j) & 1) d += `M${x + i * k} ${y + j * k}h${k}v${k}h-${k}z`;
    });
    x += (cols.length + 1) * k;
  }
  return `<path fill="${fill}" d="${d}"/>`;
};
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;
const sprite = (rows, x, y, colors) =>
  rows.map((row, j) => [...row].map((c, i) => (c === "." ? "" : rect(x + i, y + j, 1, 1, colors[c]))).join("")).join("");

const K = "#1B1218";
const ICONS = {
  spark: ["....K....", "...KYK...", "...KYK...", ".KKYYYKK.", "KYYYYYYYK", ".KKYYYKK.", "...KYK...", "...KYK...", "....K...."],
  book: ["KKKKKKKK.", "KTTTTTTK.", "KTCCCCTK.", "KTTTTTTK.", "KTCCCTTK.", "KTTTTTTK.", "KTTTTTTK.", "KCCCCCCK.", "KKKKKKKK."],
  star: ["....K....", "...KYK...", "KKKKYKKKK", "KYYYYYYYK", ".KYYYYYK.", ".KYYYYYK.", ".KYYKYYK.", "KYKK.KKYK", "KK.....KK"],
  code: ["KKKKKKKKK", "KPPPPPPPK", "KDDDDDDDK", "KDCDDDDDK", "KDDCDDDDK", "KDCDCCDDK", "KDDDDDDDK", "KDDDDDDDK", "KKKKKKKKK"],
  screen: ["KKKKKKKKK", "KTTTTTTTK", "KDDDDDDDK", "KDCCDCDDK", "KDCDCCCDK", "KDDDDDDDK", "KKKKKKKKK", "...KKK...", "..KKKKK.."],
  server: ["KKKKKKKKK", "KPPPPPYPK", "KPPPPPPPK", "KKKKKKKKK", "KPPPPPYPK", "KPPPPPPPK", "KKKKKKKKK", "KPPPPPYPK", "KKKKKKKKK"],
  gear: ["...KKK...", ".KKKPKKK.", ".KPPPPPK.", "KKPKKKPKK", "KPPK.KPPK", "KKPKKKPKK", ".KPPPPPK.", ".KKKPKKK.", "...KKK..."],
  brush: [".......KK", "......KYK", ".....KYK.", "....KYK..", "..KKYK...", ".KRRK....", "KRRRK....", "KRRK.....", "KKK......"],
  film: ["KKKKKKKKK", "KCKCKCKCK", "KKKKKKKKK", "KTTTTTTTK", "KTTTYTTTK", "KTTTTTTTK", "KKKKKKKKK", "KCKCKCKCK", "KKKKKKKKK"],
  heart: [".KK.KK.", "KRWKRRK", "KRRRRRK", ".KRRRK.", "..KRK..", "...K..."],
};
const COLORS = { K, Y: "#F4CD44", T: "#E8785A", C: "#FFF4E4", P: "#C3B2EE", D: "#3A3050", R: "#E2504A", W: "#FFF1DC" };
const BARS = ["#5E9BEA", "#A98BE0", "#EF8A5C", "#F0C544", "#C9705A", "#5FBFAE"];
const THEMES = {
  light: { bg: "#FFF4E4", line: "#EBD5BC", title: "#3F8F86", shine: "#62B3A8", ink: "#1B1218", soft: "#6B5446" },
  dark: { bg: "#2A2148", line: "#3D3164", title: "#5B4A94", shine: "#8371C4", ink: "#FFF4DF", soft: "#C6BCE6" },
};

const panel = (x, y, w, h, title, c) =>
  rect(x + 1, y, w - 2, h, K) + rect(x, y + 1, w, h - 2, K) + rect(x + 1, y + 1, w - 2, h - 2, c.bg) +
  rect(x + 1, y + 1, w - 2, 13, c.title) + rect(x + 1, y + 1, w - 2, 1, c.shine) + rect(x + 1, y + 14, w - 2, 1, K) +
  text(title, x + 7, y + 4, "#FFF9F1");
const percent = (share) => (share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`);

const CSS = "@keyframes f{from{transform:scaleX(0)}}.fill{transform-origin:9px 0;animation:f 1.6s steps(20) both}@keyframes b{0%,70%,100%{transform:none}80%{transform:translateY(-1px)}}.beat{animation:b 2.4s steps(1) infinite}.bob{animation:b 3s steps(1) infinite}@media (prefers-reduced-motion:reduce){*{animation:none!important}}";
const save = (name, w, h, label, body) =>
  writeFileSync(`assets/${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" role="img" aria-label="${label}"><title>${label}</title><style>${CSS}</style>${body}</svg>\n`);

for (const [theme, c] of Object.entries(THEMES)) {
  const W = 300, H = 144;
  let out = panel(0, 0, W, 51, "GITHUB", c) + panel(0, 56, W, H - 56, "FAVORITE LANGUAGE", c);

  stats.forEach(([label, value, icon], i) => {
    const x = 1 + Math.round(i * 74.5);
    if (i) out += rect(x, 20, 1, 26, c.line);
    out += sprite(ICONS[icon], x + 8, 20, COLORS) + text(value, x + 22, 19, c.ink, 2) + text(label, x + 8, 37, c.soft);
  });

  const top = langs[0];
  const size = width(top.name, 2) <= 200 ? 2 : 1;
  out += text(top.name, 8, 78, c.ink, size) + `<g class="beat">${sprite(ICONS.heart, 13 + width(top.name, size), 82, COLORS)}</g>`;
  out += text(percent(top.share), 292 - width(percent(top.share), 2), 78, c.soft, 2);

  let x = 9;
  const shown = langs.reduce((a, l) => a + l.share, 0);
  out += rect(8, 98, 284, 10, K) + rect(9, 99, 282, 8, c.line) + '<g class="fill">';
  langs.forEach((l, i) => {
    const end = i === langs.length - 1 ? 291 : Math.min(291, x + Math.max(2, Math.round((l.share / shown) * 282)));
    out += rect(x, 99, end - x, 8, BARS[i]) + rect(x, 99, end - x, 2, "#FFFFFF", ' opacity=".3"');
    x = end;
  });
  out += "</g>";
  langs.forEach((l, i) => {
    const lx = 8 + (i % 3) * 97, y = 114 + Math.floor(i / 3) * 14, p = percent(l.share);
    out += rect(lx, y, 7, 7, K) + rect(lx + 1, y + 1, 5, 5, BARS[i]) + text(l.name, lx + 10, y, c.ink) + text(p, lx + 90 - width(p), y, c.soft);
  });

  const label = `Contributions in the last year: ${contributions}, ${stats.slice(1).map(([l, v]) => `${l}: ${v}`).join(", ")}. Favorite language: ${top.name}. Languages: ${langs.map((l) => `${l.name} ${percent(l.share)}`).join(", ")}.`.replaceAll("<", "under ");
  save(`stats-${theme}`, W, H, label, out);

  const rowH = 30, TH = 18 + TOOLS.length * rowH;
  let tools = panel(0, 0, W, TH, "TOOLS", c);
  TOOLS.forEach(([name, icon, color, items], i) => {
    const y = 20 + i * rowH;
    if (i) tools += rect(8, y - 4, 284, 1, c.line);
    tools += `<g class="bob" style="animation-delay:${i * 0.6}s">${sprite(ICONS[icon], 8, y, COLORS)}</g>` + text(name, 21, y + 1, c.soft);
    let cx = 8;
    for (const item of items) {
      const w = width(item) + 7;
      tools += rect(cx + 1, y + 11, w - 2, 12, K) + rect(cx, y + 12, w, 10, K) + rect(cx + 1, y + 12, w - 2, 10, color) + rect(cx + 1, y + 12, w - 2, 1, "#FFFFFF", ' opacity=".5"') + text(item, cx + 4, y + 14, K);
      cx += w + 3;
    }
    if (cx - 3 > 292) throw new Error(`${name} row is too wide by ${cx - 295}px`);
  });
  save(`tools-${theme}`, W, TH, TOOLS.map(([name, , , items]) => `${name}: ${items.join(", ")}.`).join(" "), tools);
  console.log(theme, label);
}
