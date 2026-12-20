import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkHtml from "remark-html";

const CONTENT_DIR = path.join(process.cwd(), "src/content/blog");

// Posts are sorted newest first, and posts dated in the future stay hidden
// until their day (in Brazil time). Pages that list posts set
// `export const revalidate`, so a scheduled post shows up on its date
// without a new deploy.
const SITE_TIME_ZONE = "America/Sao_Paulo";

function today(): string {
  // en-CA formats as YYYY-MM-DD, the same shape as the frontmatter dates.
  return new Intl.DateTimeFormat("en-CA", { timeZone: SITE_TIME_ZONE }).format(
    new Date(),
  );
}

export function isPublished(date: string): boolean {
  return date <= today();
}

function compareByDate(a: { date: string }, b: { date: string }): number {
  return a.date < b.date ? 1 : a.date > b.date ? -1 : 0;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  tags: string[];
  mediumUrl?: string;
  html: string;
}

export interface BlogPostMeta extends Omit<BlogPost, "html"> {}

export interface SearchIndexEntry {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  readTime: string;
  tags: string[];
  content: string;
}

function markdownToPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "")
    .replace(/^-{3,}$/gm, " ")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function markdownToHtml(content: string): Promise<string> {
  const result = await remark()
    .use(remarkGfm)
    .use(remarkHtml, { sanitize: false })
    .process(content);
  return result.toString();
}

export async function getAllPosts(): Promise<BlogPostMeta[]> {
  const files = fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith(".md"));

  const posts = files.map((file) => {
    const slug = file.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
    const { data } = matter(raw);
    return {
      slug,
      title: data.title as string,
      excerpt: data.excerpt as string,
      date: data.date as string,
      readTime: data.readTime as string,
      tags: data.tags as string[],
      mediumUrl: data.mediumUrl as string | undefined,
    };
  });

  return posts.filter((p) => isPublished(p.date)).sort(compareByDate);
}

export async function getSearchIndex(): Promise<SearchIndexEntry[]> {
  const files = fs.readdirSync(CONTENT_DIR).filter((f) => f.endsWith(".md"));

  const entries = files.map((file) => {
    const slug = file.replace(/\.md$/, "");
    const raw = fs.readFileSync(path.join(CONTENT_DIR, file), "utf8");
    const { data, content } = matter(raw);
    return {
      slug,
      title: data.title as string,
      excerpt: data.excerpt as string,
      date: data.date as string,
      readTime: data.readTime as string,
      tags: data.tags as string[],
      content: markdownToPlainText(content),
    };
  });

  return entries.filter((e) => isPublished(e.date)).sort(compareByDate);
}

export async function getPostBySlug(slug: string): Promise<BlogPost | null> {
  const filePath = path.join(CONTENT_DIR, `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = matter(raw);
  if (!isPublished(data.date as string)) return null;
  const html = await markdownToHtml(content);

  return {
    slug,
    title: data.title as string,
    excerpt: data.excerpt as string,
    date: data.date as string,
    readTime: data.readTime as string,
    tags: data.tags as string[],
    mediumUrl: data.mediumUrl as string | undefined,
    html,
  };
}
