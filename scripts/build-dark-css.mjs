// Builds src/styles/dark.css from the other style sheets.
//
// For every rule that sets a colour, it writes the same rule again under
// :where([data-theme='dark']) with the colours swapped:
//   light backgrounds -> dark green-black surfaces
//   light borders     -> dark borders
//   dark text         -> light text
// Bright greens, white text and dark hero sections are left as they are.
//
// :where() adds no specificity and the rules keep their original order,
// so the same rule wins in dark mode as in light mode.
// It runs before `npm run dev` and `npm run build`, so dark mode follows any CSS change.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../src/styles/', import.meta.url));
const files = ['base.css', 'dashboard.css', 'polish.css', 'responsive.css', 'site.css', 'pages.css']; // same order as main.jsx
const DARK = ":where([data-theme='dark'])";

// Colour variables are swapped by their light-mode value.
const vars = {
  '--navy': '#06220e', '--ink': '#072510', '--soft': '#2c5c3a', '--lav': '#f9fdfa',
  '--g-50': '#eefaf2', '--line': '#dcefe2',
  '--s-ink': '#0b1f12', '--s-text': '#31453a', '--s-muted': '#5f7468', '--s-mint': '#eaf8ef',
  '--s-soft': '#f5faf6', '--s-line': '#e2ede5',
};

// ---------- colour maths ----------
const named = { white: [255, 255, 255, 1], black: [0, 0, 0, 1] };
function parse(token) {
  if (named[token.toLowerCase()]) return named[token.toLowerCase()];
  let h = token.slice(1);
  if (h.length <= 4) h = [...h].map((c) => c + c).join('');
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
}
function toHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function hex(h, s, l, a) {
  const k = (n) => (n + h / 30) % 12, m = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - m * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))));
  const two = (v) => v.toString(16).padStart(2, '0');
  return '#' + two(f(0)) + two(f(8)) + two(f(4)) + (a < 1 ? two(Math.round(a * 255)) : '');
}

// kind: 'bg' | 'line' | 'text'. Returns the dark-mode colour, or null to keep it.
function swap(token, kind) {
  const [r, g, b, a] = parse(token);
  if (a < 0.5) return null; // faint tints and overlays work on both themes
  const [h, s, l] = toHsl([r, g, b]);
  if (kind === 'bg') {
    if (l >= 0.995) return hex(h, Math.min(s, 0.3), 0.095, a); // white cards
    if (l >= 0.95) return hex(h, Math.min(s, 0.3), 0.065, a); // page and inset fields
    if (l >= 0.88) return hex(h, Math.min(s, 0.35), 0.14, a); // pale chips
    if (l >= 0.75) return hex(h, Math.min(s, 0.3), 0.2, a);
    return null;
  }
  if (kind === 'line') return l >= 0.75 ? hex(h, Math.min(s, 0.3), 0.2, a) : null;
  // text
  if (l < 0.22 || (s < 0.4 && l < 0.3)) return hex(h, Math.min(s, 0.25), 0.92, a);
  if (s < 0.4 && l < 0.62) return hex(h, Math.min(s, 0.2), 0.7, a); // grey muted text
  if (l < 0.45) return hex(h, Math.max(s, 0.55), 0.6, a); // deep green accents
  return null;
}

const kindOf = (prop) => {
  if (/^(background|background-color|background-image)$/.test(prop)) return 'bg';
  if (/^(border|outline|box-shadow|column-rule)/.test(prop)) return 'line';
  if (/^(color|caret-color|-webkit-text-fill-color|text-decoration-color|fill|stroke)$/.test(prop)) return 'text';
  return null;
};
const colourRe = /#[0-9a-fA-F]{3,8}\b|\b(?:white|black)\b/g;
const varRe = new RegExp(`var\\((${Object.keys(vars).join("|")})(?:,[^)]*)?\\)`, "g");

function darkDecl(prop, value, clipText) {
  const kind = kindOf(prop);
  if (!kind || (kind === 'bg' && clipText)) return null; // gradient headings keep their colours
  const literal = value.replace(varRe, (_, name) => vars[name]);
  let changed = false;
  const out = literal.replace(colourRe, (c) => {
    const d = swap(c, kind);
    if (d) changed = true;
    return d || c;
  });
  return { text: `${prop}: ${changed ? out : value}` };
}

// ---------- tiny CSS reader ----------
function blocks(css) {
  const items = [];
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i), semi = css.indexOf(';', i);
    if (open === -1) break;
    if (semi !== -1 && semi < open && css.slice(i, semi).trim().startsWith('@')) { i = semi + 1; continue; }
    let depth = 1, j = open + 1;
    while (depth && j < css.length) { if (css[j] === '{') depth++; else if (css[j] === '}') depth--; j++; }
    items.push({ prelude: css.slice(i, open).trim(), body: css.slice(open + 1, j - 1) });
    i = j;
  }
  return items;
}
function decls(body) {
  const list = [];
  let depth = 0, start = 0;
  for (let i = 0; i <= body.length; i++) {
    const c = body[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if ((c === ';' || i === body.length) && !depth) {
      const d = body.slice(start, i).trim();
      const k = d.indexOf(':');
      if (k > 0) list.push([d.slice(0, k).trim().toLowerCase(), d.slice(k + 1).trim()]);
      start = i + 1;
    }
  }
  return list;
}
function splitSelectors(sel) {
  const parts = [];
  let depth = 0, start = 0;
  for (let i = 0; i < sel.length; i++) {
    if ('([' .includes(sel[i])) depth++;
    else if (')]'.includes(sel[i])) depth--;
    else if (sel[i] === ',' && !depth) { parts.push(sel.slice(start, i).trim()); start = i + 1; }
  }
  parts.push(sel.slice(start).trim());
  return parts;
}
const scope = (sel) =>
  splitSelectors(sel)
    .map((s) => (/^(:root|html)\b/.test(s) ? s.replace(/^(:root|html)/, `$1${DARK}`) : `${DARK} ${s}`))
    .join(',\n');

function convert(css, indent = '') {
  let out = '';
  for (const { prelude, body } of blocks(css)) {
    if (prelude.startsWith('@')) {
      if (!/^@(media|supports|container|layer)\b/.test(prelude)) continue; // keyframes, font-face
      const inner = convert(body, indent + '  ');
      if (inner) out += `${indent}${prelude} {\n${inner}${indent}}\n`;
      continue;
    }
    const list = decls(body.replace(/\/\*[\s\S]*?\*\//g, ''));
    const clipText = list.some(([p, v]) => /background-clip$/.test(p) && v === 'text');
    const kept = [];
    for (const [p, v] of list) {
      if (p.startsWith('--')) continue;
      const d = darkDecl(p, v, clipText);
      if (d) kept.push(d.text);
    }
    // Unchanged colours are written too, so a later rule still beats an earlier one as before.
    if (kept.length) out += `${indent}${scope(prelude)} {\n${kept.map((d) => `${indent}  ${d};`).join('\n')}\n${indent}}\n`;
  }
  return out;
}

let result = `/* Generated by scripts/build-dark-css.mjs - do not edit by hand.\n   Hand-made dark-mode tweaks live in theme.css. */\n\n`;
for (const f of files) {
  const css = readFileSync(dir + f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  result += `/* ---------- from ${f} ---------- */\n` + convert(css);
}
writeFileSync(dir + 'dark.css', result);
console.log(`dark.css written (${result.split('\n').length} lines)`);
