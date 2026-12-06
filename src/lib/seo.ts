import type { BlogPost } from "@/lib/api";
import type { AgencyProfile } from "@/lib/agency";

// Canonical URLs always point at the production domain so that, even if the
// staging copy is crawled, search engines credit the main site.
const CANONICAL_ORIGIN = "https://geopinproperties.co.ke";

export function canonical(path: string) {
  return { rel: "canonical" as const, href: `${CANONICAL_ORIGIN}${path}` };
}

export const NOINDEX = { name: "robots", content: "noindex, nofollow" };

export function homeJsonLd() {
  return {
    type: "application/ld+json",
    children: JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${CANONICAL_ORIGIN}/#organization`,
          name: "Geo Pin Properties",
          url: CANONICAL_ORIGIN,
          logo: `${CANONICAL_ORIGIN}/icon-512.png`,
        },
        {
          "@type": "WebSite",
          "@id": `${CANONICAL_ORIGIN}/#website`,
          name: "Geo Pin Properties",
          url: CANONICAL_ORIGIN,
          publisher: { "@id": `${CANONICAL_ORIGIN}/#organization` },
          potentialAction: {
            "@type": "SearchAction",
            target: `${CANONICAL_ORIGIN}/explore?q={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
      ],
    }),
  };
}

export function articleJsonLd(post: BlogPost) {
  return {
    type: "application/ld+json",
    children: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      mainEntityOfPage: `${CANONICAL_ORIGIN}/blog/${post.slug}`,
      headline: post.title,
      description: post.excerpt,
      ...(post.cover_url ? { image: post.cover_url } : {}),
      ...(post.published_at ? { datePublished: post.published_at } : {}),
      ...(post.author?.name ? { author: { "@type": "Person", name: post.author.name } } : {}),
      publisher: {
        "@type": "Organization",
        name: "Geo Pin Properties",
        logo: { "@type": "ImageObject", url: `${CANONICAL_ORIGIN}/icon-512.png` },
      },
    }),
  };
}

export function agencyJsonLd(agency: AgencyProfile) {
  const hasGeo = agency.latitude != null && agency.longitude != null;
  return {
    type: "application/ld+json",
    children: JSON.stringify({
      "@context": "https://schema.org",
      "@type": "RealEstateAgent",
      name: agency.name,
      url: `${CANONICAL_ORIGIN}/agency/${agency.slug}`,
      ...(agency.logoUrl ? { image: agency.logoUrl, logo: agency.logoUrl } : {}),
      ...(agency.tagline ? { description: agency.tagline } : {}),
      ...(agency.phone ? { telephone: agency.phone } : {}),
      ...(agency.address || agency.areas.length
        ? {
            address: {
              "@type": "PostalAddress",
              addressCountry: "KE",
              ...(agency.address ? { streetAddress: agency.address } : {}),
              ...(agency.areas[0] ? { addressRegion: agency.areas[0] } : {}),
            },
          }
        : {}),
      ...(hasGeo
        ? {
            geo: {
              "@type": "GeoCoordinates",
              latitude: agency.latitude,
              longitude: agency.longitude,
            },
          }
        : {}),
      ...(agency.areas.length ? { areaServed: agency.areas } : {}),
      ...(agency.rating != null && agency.reviews
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: agency.rating,
              reviewCount: agency.reviews,
            },
          }
        : {}),
    }),
  };
}
