import { getAllPosts } from "@/lib/blog";
import { NextResponse } from "next/server";

// Re-render hourly so posts scheduled for a future date appear on their day.
export const revalidate = 3600;

const BASE_URL = "https://www.eduardo-lucas-dev.com";

export async function GET() {
  const posts = await getAllPosts();

  const items = posts
    .map(
      (post) => `
    <item>
      <title><![CDATA[${post.title}]]></title>
      <link>${BASE_URL}/blog/${post.slug}</link>
      <guid isPermaLink="true">${BASE_URL}/blog/${post.slug}</guid>
      <description><![CDATA[${post.excerpt}]]></description>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      ${post.tags.map((tag) => `<category>${tag}</category>`).join("\n      ")}
    </item>`
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Eduardo Lucas – Blog</title>
    <link>${BASE_URL}/blog</link>
    <description>Thoughts on Python engineering, data architecture, enterprise systems, and 25+ years of lessons learned the hard way.</description>
    <language>en-us</language>
    <atom:link href="${BASE_URL}/rss" rel="self" type="application/rss+xml"/>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    ${items}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
