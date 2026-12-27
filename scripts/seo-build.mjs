// Runs after `vite build` (npm run build). Makes the site readable to search engines and AI
// answer engines that do not run JavaScript:
//   dist/about.html, home.html, ...  each public page's own title, description, canonical link,
//                                    social tags, schema and page text (Cloudflare serves
//                                    /about from about.html)
//   dist/index.html                  the same for "/" and every other address
//   dist/robots.txt, sitemap.xml, llms.txt
// The site's address comes from VITE_SITE_URL in .env.
import { readFileSync, writeFileSync } from 'node:fs';
import { loadEnv } from 'vite';
import { business, faqs, pages, privatePaths, schemaFor } from '../src/seo.js';

const env = loadEnv('production', process.cwd(), '');
const site = (env.VITE_SITE_URL || '').replace(/\/+$/, '');
if (!/^https?:\/\//.test(site)) {
  console.error('seo-build: set VITE_SITE_URL in .env (for example https://lms.example.workers.dev)');
  process.exit(1);
}

const dist = (name) => new URL(`../dist/${name}`, import.meta.url);
const template = readFileSync(dist('index.html'), 'utf8');
const esc = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const today = new Date().toISOString().slice(0, 10);

function render(page, canonicalPath) {
  const url = site + canonicalPath;
  const image = site + business.image;
  const head = [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta property="og:image:alt" content="${esc(business.name)}" />`,
    `<meta name="twitter:title" content="${esc(page.title)}" />`,
    `<meta name="twitter:description" content="${esc(page.description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<script type="application/ld+json">${JSON.stringify(schemaFor(page, site)).replace(/</g, '\\u003c')}</script>`,
  ].join('\n    ');
  const nav = pages.map((p) => `<a href="${p.path}">${esc(p.heading)}</a>`).join('');
  const body = `<div class="seo-static"><h1>${esc(page.heading)}</h1>${page.text.map((t) => `<p>${esc(t)}</p>`).join('')}${
    page.faq ? faqs.map(([q, a]) => `<h2>${esc(q)}</h2><p>${esc(a)}</p>`).join('') : ''
  }<nav>${nav}</nav></div>`;

  return template
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(page.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(page.description)}" />`)
    .replace('</head>', `    ${head}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

for (const page of pages) writeFileSync(dist(page.file), render(page, page.path));
// "/" opens the Home page, so it says the same and points search engines there.
const start = pages.find((p) => p.path === '/home');
writeFileSync(dist('index.html'), render(start, start.path));

writeFileSync(
  dist('sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${site}${p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`).join('\n')}
</urlset>
`,
);

// Search engines and AI assistants (ChatGPT, Claude, Perplexity, Gemini) may read the public pages.
writeFileSync(
  dist('robots.txt'),
  `User-agent: *
Allow: /
${privatePaths.map((p) => `Disallow: ${p}`).join('\n')}

Sitemap: ${site}/sitemap.xml
`,
);

// A plain summary for AI answer engines (https://llmstxt.org).
writeFileSync(
  dist('llms.txt'),
  `# ${business.name}

> ${business.description}

- Location: ${business.city}, ${business.countryName} (online, all of ${business.countryName})
- Languages: Sinhala and English
- Topics: ${business.topics.join(', ')}
- Email: ${business.email}
- Phone: ${business.phones.join(', ')}
- Social: ${business.sameAs.join(', ')}

## Pages

${pages.map((p) => `- [${p.heading}](${site}${p.path}): ${p.description}`).join('\n')}

## FAQ

${faqs.map(([q, a]) => `- ${q} ${a}`).join('\n')}
`,
);

console.log(`seo-build: ${pages.length} pages, sitemap.xml, robots.txt and llms.txt for ${site}`);
