import type { MetadataRoute } from "next";
import { SITE_URL, courses } from "@/lib/site";
import { posts } from "@/lib/blog";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/courses", "/careers", "/assistant", "/token-lab", "/consulting", "/about", "/blog"];
  return [
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.8 })),
    ...courses.map((c) => ({ url: `${SITE_URL}/courses/${c.slug}`, changeFrequency: "monthly" as const, priority: 0.9 })),
    // Posts whose original is oneyoto.in are listed in oneyoto.in's sitemap instead.
    ...posts.filter((p) => p.oneyotoIn === false).map((p) => ({ url: `${SITE_URL}/blog/${p.slug}`, lastModified: p.date, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
