import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/home/HomePage";
import { canonical, homeJsonLd } from "@/lib/seo";

const FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500;600&family=Caveat:wght@500;700&display=swap";

const DESCRIPTION =
  "Explore plotted land parcels, properties and rentals across Kenya on one GIS-powered map. See boundaries, check documents and connect with the right seller.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Geo Pin Properties — Home" },
      { name: "description", content: DESCRIPTION },
      { property: "og:description", content: DESCRIPTION },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: FONTS_URL },
      canonical("/"),
    ],
    scripts: [homeJsonLd()],
  }),
  component: HomePage,
});
