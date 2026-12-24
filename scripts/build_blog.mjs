// Builds src/data/blog.json from content/blog/*.md (runs automatically before `next build` and `next dev`).
//
// Post file: content/blog/YYYY-MM-DD-some-slug.md
// ---
// title: "Under 65 characters, with the main keyword"
// description: "140 to 160 characters. Shown in Google results."
// date: 2026-12-19
// time: "20:30"                          # optional, IST, orders posts on the same day (default 09:00)
// tags: [agentic ai, langgraph, training]
// course: agentic-ai-developer-60hr      # optional: course slug for the CTA box
// cover: /images/srinivasan-srm-stage.jpg # optional: image under public/
// draft: false                           # optional: true hides the post
// oneyoto_in: false                      # optional: keep this post off oneyoto.in (it stays canonical here)
// ---
// Markdown body (## headings become the table of contents).
//
// Validation fails the build (exit 1) on a missing field, bad date, unknown course, missing cover
// image or duplicate slug, so a broken post never reaches the live site.

import fs from "node:fs";
import path from "node:path";
import { Marked } from "marked";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const DIR = path.join(ROOT, "content", "blog");
const OUT = path.join(ROOT, "src", "data", "blog.json");
const courses = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "data", "courses.json"), "utf8"));
const courseSlugs = new Set((courses.courses ?? courses).map((c) => c.slug));

const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);

function parseValue(raw) {
  const v = raw.trim();
  if (v.startsWith("[") && v.endsWith("]"))
    return v.slice(1, -1).split(",").map((s) => s.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
  if (v === "true" || v === "false") return v === "true";
  return v.replace(/^["']|["']$/g, "");
}

function frontmatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return null;
  const data = {};
  for (const line of m[1].split(/\r?\n/)) {
    const l = line.replace(/\s+#.*$/, "");
    const i = l.indexOf(":");
    if (i > 0) data[l.slice(0, i).trim()] = parseValue(l.slice(i + 1));
  }
  return { data, body: m[2] };
}

const slugify = (s) =>
  s.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const posts = [];
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter((f) => f.endsWith(".md")).sort() : [];

for (const file of files) {
  const parsed = frontmatter(fs.readFileSync(path.join(DIR, file), "utf8"));
  if (!parsed) {
    fail(file, "missing --- frontmatter block");
    continue;
  }
  const { data, body } = parsed;
  if (data.draft === true) continue;
  for (const k of ["title", "description", "date"]) if (!data[k]) fail(file, `missing "${k}"`);
  if (data.date && !/^\d{4}-\d{2}-\d{2}$/.test(data.date)) fail(file, `date must be YYYY-MM-DD, got "${data.date}"`);
  if (data.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(data.time)) fail(file, `time must be HH:MM (24h IST), got "${data.time}"`);
  if (data.course && !courseSlugs.has(data.course)) fail(file, `unknown course "${data.course}"`);
  if (data.cover && !fs.existsSync(path.join(ROOT, "public", data.cover))) fail(file, `cover image not found: public${data.cover}`);
  if (data.title && data.title.length > 70) console.warn(`  ! ${file}: title is ${data.title.length} chars (Google shows about 60)`);
  if (data.description && (data.description.length < 70 || data.description.length > 170))
    console.warn(`  ! ${file}: description is ${data.description.length} chars (aim for 140 to 160)`);

  const slug = data.slug || file.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
  if (!/^[a-z0-9-]+$/.test(slug)) fail(file, `slug "${slug}" must be lowercase letters, numbers and hyphens`);
  if (posts.some((p) => p.slug === slug)) fail(file, `duplicate slug "${slug}"`);

  const toc = [];
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const id = slugify(text);
        if (depth === 2 || depth === 3) toc.push({ id, text: text.replace(/<[^>]+>/g, ""), depth });
        return `<h${depth} id="${id}"><a href="#${id}">${text}</a></h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const ext = /^https?:\/\//.test(href) && !href.includes("oneyoto");
        return `<a href="${href}"${title ? ` title="${title}"` : ""}${ext ? ' target="_blank" rel="noopener"' : ""}>${text}</a>`;
      },
      image({ href, title, text }) {
        return `<figure><img src="${href}" alt="${text}" loading="lazy" />${title || text ? `<figcaption>${title || text}</figcaption>` : ""}</figure>`;
      },
    },
  });
  const html = marked.parse(body);
  const words = body.replace(/[#*_`>\-[\]()!]/g, " ").split(/\s+/).filter(Boolean).length;

  posts.push({
    slug,
    title: data.title,
    description: data.description,
    date: data.date,
    time: data.time || "09:00",
    tags: Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [],
    course: data.course || null,
    cover: data.cover || null,
    oneyotoIn: data.oneyoto_in !== false,
    minutes: Math.max(1, Math.round(words / 200)),
    words,
    toc,
    html,
  });
}

if (errors.length) {
  console.error("Blog build failed:\n  " + errors.join("\n  "));
  process.exit(1);
}
if (!posts.length) {
  console.error("Blog build failed: content/blog needs at least one published post.");
  process.exit(1);
}

posts.sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time) || a.slug.localeCompare(b.slug));
fs.writeFileSync(OUT, JSON.stringify({ posts }, null, 1));
console.log(`Blog: ${posts.length} post(s) → src/data/blog.json (latest: ${posts[0].date} ${posts[0].slug})`);
