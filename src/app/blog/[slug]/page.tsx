import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock } from "lucide-react";
import DownloadButton from "@/components/DownloadButton";
import TrainerCard from "@/components/TrainerCard";
import WhatsAppButton from "@/components/WhatsAppButton";
import Linkedin from "@/components/LinkedinIcon";
import { aiArtDataUrl } from "@/lib/ai-art";
import { canonicalUrl, dayNumber, fmtDate, postBySlug, posts, related } from "@/lib/blog";
import { SITE_URL, courseBySlug, profile } from "@/lib/site";

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = postBySlug((await params).slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description,
    keywords: p.tags,
    authors: [{ name: profile.name, url: profile.linkedin }],
    alternates: { canonical: canonicalUrl(p) },
    // Share image comes from ./opengraph-image.tsx (logo + photo + AI background, per post).
    openGraph: { type: "article", title: p.title, description: p.description, publishedTime: p.date, authors: [profile.name], tags: p.tags, url: canonicalUrl(p) },
    twitter: { card: "summary_large_image", title: p.title, description: p.description },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = postBySlug((await params).slug);
  if (!p) notFound();
  const course = p.course ? courseBySlug(p.course) : undefined;
  const i = posts.findIndex((x) => x.slug === p.slug);
  const newer = posts[i - 1];
  const older = posts[i + 1];
  const more = related(p);

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      datePublished: p.date,
      dateModified: p.date,
      wordCount: p.words,
      keywords: p.tags.join(", "),
      image: `${SITE_URL}/blog/${p.slug}/opengraph-image`,
      mainEntityOfPage: canonicalUrl(p),
      author: { "@type": "Person", name: profile.name, url: profile.linkedin, jobTitle: profile.title },
      publisher: { "@type": "Organization", name: "One Yoto", logo: { "@type": "ImageObject", url: `${SITE_URL}/images/oneyoto-logo.png` } },
      isPartOf: { "@type": "Blog", name: "The Agentic AI Journal", url: `${SITE_URL}/blog` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Journal", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 3, name: p.title, item: `${SITE_URL}/blog/${p.slug}` },
      ],
    },
  ];

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <header className="relative overflow-hidden text-white" style={{ backgroundImage: `url(${aiArtDataUrl(p.slug, 1600, 700)})`, backgroundSize: "cover", backgroundPosition: "center" }}>
        <div className="absolute inset-0 bg-gradient-to-r from-[#0a081e]/90 via-[#0a081e]/60 to-[#0a081e]/10" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-[1fr_auto] md:py-14">
          <div>
            <div className="flex items-center gap-3">
              <Link href="/blog" className="inline-flex items-center gap-1 text-sm font-bold text-white/85 hover:text-white">
                <ArrowLeft size={16} /> The Agentic AI Journal
              </Link>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <span className="rounded-xl bg-white px-2 py-1">
                <Image src="/images/oneyoto-logo.png" alt="One Yoto" width={40} height={38} className="h-8 w-auto" />
              </span>
              <span className="text-sm font-bold uppercase tracking-wide text-amber-300">Day {dayNumber(p)}</span>
            </div>
            <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold leading-tight sm:text-5xl">{p.title}</h1>
            <p className="mt-4 max-w-2xl text-lg text-white/85">{p.description}</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Image src={profile.photos.headshot} alt={profile.name} width={48} height={48} className="h-12 w-12 rounded-full border-2 border-white object-cover md:hidden" />
              <div className="text-sm">
                <p className="font-bold">{profile.name}</p>
                <p className="flex flex-wrap gap-3 text-white/75">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={14} /> <time dateTime={p.date}>{fmtDate(p.date)}</time>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={14} /> {p.minutes} min read
                  </span>
                </p>
              </div>
            </div>
            {p.tags.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {p.tags.map((t) => (
                  <span key={t} className="chip bg-white/15 text-white backdrop-blur">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="hidden flex-col items-center md:flex">
            <div className="rounded-full bg-gradient-to-br from-violet-600 via-pink-500 to-amber-400 p-1.5 shadow-2xl">
              <Image src={profile.photos.headshot} alt={profile.name} width={220} height={220} priority className="h-52 w-52 rounded-full object-cover" />
            </div>
            <p className="mt-3 font-bold">{profile.name}</p>
            <p className="text-sm text-white/80">Agentic AI Trainer & Consultant</p>
          </div>
        </div>
      </header>

      {p.cover && (
        <div className="mx-auto mt-8 max-w-3xl px-4">
          <div className="relative aspect-[16/9] overflow-hidden rounded-3xl shadow-lg">
            <Image src={p.cover} alt={p.title} fill sizes="(max-width: 768px) 100vw, 768px" className="object-cover" />
          </div>
        </div>
      )}

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[1fr_260px]">
        <div className="prose-blog mx-auto w-full max-w-3xl" dangerouslySetInnerHTML={{ __html: p.html }} />

        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-5">
            {p.toc.length > 1 && (
              <nav className="card p-5" aria-label="On this page">
                <p className="text-sm font-extrabold text-ink">On this page</p>
                <ul className="mt-3 space-y-2 text-sm">
                  {p.toc.map((h) => (
                    <li key={h.id} className={h.depth === 3 ? "pl-3" : ""}>
                      <a href={`#${h.id}`} className="text-slate-600 hover:text-violet-700">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            {course && (
              <div className="rounded-3xl p-5 text-white" style={{ background: `linear-gradient(135deg, ${course.colors[0]}, ${course.colors[1]})` }}>
                <p className="text-xs font-bold uppercase opacity-90">Go deeper</p>
                <p className="mt-1 font-display text-lg font-extrabold">{course.title}</p>
                <p className="mt-1 text-sm opacity-90">{course.hours} hours · {course.format}</p>
                <DownloadButton slug={course.slug} title={`${course.title} · ${course.hours}h TOC`} source="blog-sidebar" label="Get the TOC (PDF)" className="btn btn-yellow mt-4 !py-2 text-sm" />
              </div>
            )}
          </div>
        </aside>
      </div>

      <section className="mx-auto max-w-3xl px-4">
        <div className="rainbow-border p-1">
          <div className="rounded-[1.3rem] bg-white p-6 sm:p-8">
            <p className="font-display text-2xl font-extrabold text-ink">Learn this the way I teach it: by taking a working system apart.</p>
            <p className="mt-2 text-slate-700">
              {course ? `The ${course.title} programme (${course.hours} hours) covers this hands-on, with a "break it" lab in every module.` : "Every One Yoto programme starts with a working system you take apart, then rebuild."}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              {course ? (
                <DownloadButton slug={course.slug} title={`${course.title} · ${course.hours}h TOC`} source="blog-post" label="Download the course TOC" className="btn btn-primary" />
              ) : (
                <Link href="/courses" className="btn btn-primary">
                  See the courses
                </Link>
              )}
              <WhatsAppButton topic="course" course={course?.title} source="blog-post" label="Ask on WhatsApp" />
              <a href={profile.linkedin} target="_blank" rel="noopener" className="btn text-white" style={{ background: "#0A66C2" }}>
                <Linkedin /> Follow on LinkedIn
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-12">
        <TrainerCard context="this journal" />
      </section>

      {(newer || older || more.length > 0) && (
        <section className="mx-auto max-w-5xl px-4 pb-16">
          <div className="grid gap-4 sm:grid-cols-2">
            {older && (
              <Link href={`/blog/${older.slug}`} className="card p-5">
                <p className="text-xs font-bold text-slate-500">← Previous entry</p>
                <p className="mt-1 font-bold text-ink">{older.title}</p>
              </Link>
            )}
            {newer && (
              <Link href={`/blog/${newer.slug}`} className="card p-5 text-right sm:col-start-2">
                <p className="text-xs font-bold text-slate-500">Next entry →</p>
                <p className="mt-1 font-bold text-ink">{newer.title}</p>
              </Link>
            )}
          </div>
          {more.length > 0 && (
            <>
              <h2 className="mt-10 font-display text-2xl font-extrabold text-ink">More from the journal</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {more.map((m) => (
                  <Link key={m.slug} href={`/blog/${m.slug}`} className="card p-5">
                    <p className="text-xs font-bold text-pink-600">{fmtDate(m.date)}</p>
                    <p className="mt-1 font-bold text-ink">{m.title}</p>
                  </Link>
                ))}
              </div>
            </>
          )}
        </section>
      )}
    </article>
  );
}
