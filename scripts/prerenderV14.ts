import fs from "fs";
import path from "path";
import type { Plugin } from "vite";

// Writes the V14 markup and styles into the homepage HTML at build/dev time so
// crawlers and no-JS clients receive the full content; the app then re-mounts it.
const SITE = "https://traibox.com/";
const FONTS = "https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..600&family=JetBrains+Mono:wght@400;500&family=Unbounded:wght@500..800&display=swap";
const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

export function faqFrom(markup: string) {
  const sec = markup.slice(markup.indexOf('id="faq"'));
  const body = sec.slice(0, sec.indexOf("</section>"));
  return [...body.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)].map(([, q, a]) => ({
    "@type": "Question", name: strip(q), acceptedAnswer: { "@type": "Answer", text: strip(a) },
  }));
}

export function structuredData(markup: string) {
  const org = { "@type": "Organization", "@id": SITE + "#org", name: "TRAIBOX", alternateName: "Trade Intelligence Box", url: SITE, logo: SITE + "web-app-manifest-512x512.png", slogan: "Make trade flow. Everywhere.", address: { "@type": "PostalAddress", addressLocality: "Lisbon", addressCountry: "PT" } };
  return {
    "@context": "https://schema.org",
    "@graph": [
      org,
      { "@type": "WebSite", "@id": SITE + "#site", url: SITE, name: "TRAIBOX", publisher: { "@id": SITE + "#org" } },
      { "@type": "WebPage", "@id": SITE + "#page", url: SITE, name: "TRAIBOX — The Agentic Trade Engine", isPartOf: { "@id": SITE + "#site" }, about: { "@id": SITE + "#app" } },
      { "@type": "SoftwareApplication", "@id": SITE + "#app", name: "TRAIBOX", applicationCategory: "BusinessApplication", operatingSystem: "Web", description: "Agentic trade engine for B2B transaction readiness and execution: transaction intelligence, readiness, orchestration, network coordination, finance coordination, compliance and reusable trade knowledge, with human control over consequential actions.", audience: { "@type": "BusinessAudience", name: "Businesses buying and selling goods and services" }, publisher: { "@id": SITE + "#org" } },
      { "@type": "FAQPage", "@id": SITE + "#faq", mainEntity: faqFrom(markup) },
    ],
  };
}

export default function prerenderV14(): Plugin {
  const dir = path.resolve(__dirname, "../src/components/v14");
  return {
    name: "prerender-v14",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        if (path.resolve(ctx.filename) !== path.resolve(__dirname, "../index.html")) return html;
        const markup = fs.readFileSync(path.join(dir, "v14-content.html"), "utf8");
        const css = fs.readFileSync(path.join(dir, "v14.css.txt"), "utf8");
        const ld = JSON.stringify(structuredData(markup)).replace(/</g, "\\u003c");
        return html
          .replace("</head>", `<link rel="stylesheet" href="${FONTS}" />\n<style data-v14-ssr>${css}</style>\n<script type="application/ld+json">${ld}</script>\n</head>`)
          .replace('<div id="root"></div>', `<div id="root"><div class="v14-site">${markup}</div></div>`);
      },
    },
  };
}
