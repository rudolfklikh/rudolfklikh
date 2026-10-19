import { site } from "./site";

// Absolute URL for a path on the site; "/" is the bare origin with a trailing slash.
export const absoluteUrl = (path: string) => `${site.url}${path}`;

// Everything a crawler or a link preview wants from a page: title, description, canonical URL,
// Open Graph tags and schema.org structured data about the author.
export function pageMeta({ title, description, path }: { title: string; description: string; path: string }) {
  const url = absoluteUrl(path);
  return [
    { title },
    { name: "description", content: description },
    { name: "author", content: site.name },
    { tagName: "link", rel: "canonical", href: url },

    { property: "og:type", content: "website" },
    { property: "og:site_name", content: site.name },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: url },
    // The hero at night, with the name and the figure (public/og.png, made by npm run og).
    { property: "og:image", content: absoluteUrl("/og.png") },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:image:alt", content: `${site.name}, ${site.role}, sitting on a summit at night` },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: title },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: absoluteUrl("/og.png") },

    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Person",
        name: site.name,
        givenName: site.firstName,
        familyName: site.lastName,
        jobTitle: site.role,
        description: site.description,
        url: absoluteUrl("/"),
        email: `mailto:${site.email}`,
        sameAs: Object.values(site.links),
        alumniOf: { "@type": "CollegeOrUniversity", name: "University of Łódź" },
      },
    },
  ];
}
