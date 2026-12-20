import Link from "next/link";
import AnimatedSection from "@/components/AnimatedSection";
import BlogSearch from "@/components/BlogSearch";
import PostCard from "@/components/PostCard";
import { getAllPosts } from "@/lib/blog";
import { Calendar, Clock, ArrowRight } from "lucide-react";

// Re-render hourly so posts scheduled for a future date appear on their day.
export const revalidate = 3600;

export const metadata = {
  title: "Blog – Eduardo Lucas",
  description: "Articles on Python, Django, data architecture, and enterprise software by Eduardo Lucas.",
};

export default async function BlogPage() {
  const posts = await getAllPosts();
  const featured = posts[0];
  const rest = posts.slice(1);

  return (
    <main className="min-h-screen pt-28 pb-20">
      <div className="max-w-6xl mx-auto px-6">

        {/* Header */}
        <AnimatedSection className="mb-16 text-center">
          <span className="chip mb-4 inline-block">Writing</span>
          <h1 className="text-5xl md:text-6xl font-black tracking-tighter mb-6">
            <span className="text-ink">The</span>{" "}
            <span className="gradient-text">Blog</span>
          </h1>
          <p className="max-w-2xl mx-auto text-muted text-lg leading-relaxed">
            Thoughts on Python engineering, data architecture, enterprise systems,
            and 25+ years of lessons learned the hard way.
          </p>
        </AnimatedSection>

        <BlogSearch>
          {/* Featured post */}
          <AnimatedSection className="mb-10">
            <Link href={`/blog/${featured.slug}`} className="group block">
              <article className="glass rounded-2xl p-8 md:p-10 hover:border-accent/20 transition-all duration-300">
                <div className="flex items-center gap-3 mb-5">
                  <span className="chip">Featured</span>
                  <div className="flex items-center gap-2 text-xs text-muted2 font-mono">
                    <Calendar size={11} />
                    {new Date(featured.date).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      timeZone: "UTC",
                    })}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-muted2 font-mono">
                    <Clock size={11} />
                    {featured.readTime}
                  </div>
                </div>

                <h2 className="text-3xl md:text-4xl font-black tracking-tight text-ink mb-4 group-hover:text-accent transition-colors duration-200 leading-tight">
                  {featured.title}
                </h2>
                <p className="text-muted leading-relaxed mb-6 max-w-3xl">{featured.excerpt}</p>

                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="flex flex-wrap gap-2">
                    {featured.tags.map((tag) => (
                      <span key={tag} className="text-xs px-2.5 py-1 rounded bg-surface2 text-muted border border-white/5">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-2 text-accent text-sm font-semibold group-hover:gap-3 transition-all">
                    Read Article <ArrowRight size={15} />
                  </span>
                </div>
              </article>
            </Link>
          </AnimatedSection>

          {/* Article grid */}
          <div className="grid md:grid-cols-2 gap-6">
            {rest.map((post, i) => (
              <AnimatedSection key={post.slug} delay={i * 70}>
                <PostCard
                  slug={post.slug}
                  title={post.title}
                  excerpt={post.excerpt}
                  tags={post.tags}
                  date={post.date}
                  readTime={post.readTime}
                />
              </AnimatedSection>
            ))}
          </div>
        </BlogSearch>
      </div>
    </main>
  );
}
