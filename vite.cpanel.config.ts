import fs from "node:fs";
import path from "node:path";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { TanStackRouterVite } from "@tanstack/router-plugin/vite";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

// Only the production domain is allowed to be indexed; every other deploy
// (staging, local) is fully disallowed so it never competes as duplicate content.
const PROD_ORIGIN = "https://geopinproperties.co.ke";
const SITEMAP_PATHS = [
  "/",
  "/about",
  "/pricing",
  "/contact",
  "/explore",
  "/land",
  "/rentals",
  "/agencies",
  "/blog",
  "/help",
  "/terms",
  "/privacy",
  "/cookie-policy",
  "/data-usage",
];
const DISALLOW_PATHS = [
  "/dashboard",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/manager",
  "/agency-invite",
  "/cookie-settings",
  "/loading",
];

// Pull the slugs of public, crawlable content (agencies and blog posts) from the
// API at build time so the sitemap lists real pages. A failure here only drops
// the dynamic entries — the static marketing pages are still written.
async function fetchDynamicPaths(apiUrl: string): Promise<string[]> {
  if (!apiUrl) return [];
  const paths: string[] = [];
  const collect = async (endpoint: string, prefix: string) => {
    try {
      let page = 1;
      let lastPage = 1;
      do {
        const res = await fetch(`${apiUrl}${endpoint}?page=${page}`);
        if (!res.ok) return;
        const body = (await res.json()) as {
          data?: Array<{ slug?: string }>;
          last_page?: number;
        };
        for (const item of body.data ?? []) {
          if (item.slug) paths.push(`${prefix}/${item.slug}`);
        }
        lastPage = body.last_page ?? page;
        page += 1;
      } while (page <= lastPage && page <= 50);
    } catch {
      // Network or API failure at build time — skip these entries.
    }
  };
  await collect("/agencies", "/agency");
  await collect("/blog", "/blog");
  return paths;
}

async function writeSeoFiles(root: string, siteUrl: string, apiUrl: string) {
  if (siteUrl !== PROD_ORIGIN) {
    fs.writeFileSync(path.join(root, "robots.txt"), "User-agent: *\nDisallow: /\n");
    return;
  }

  const robots = [
    "User-agent: *",
    "Allow: /",
    ...DISALLOW_PATHS.map((p) => `Disallow: ${p}`),
    "",
    `Sitemap: ${PROD_ORIGIN}/sitemap.xml`,
    "",
  ].join("\n");
  fs.writeFileSync(path.join(root, "robots.txt"), robots);

  const lastmod = new Date().toISOString().slice(0, 10);
  const allPaths = [...SITEMAP_PATHS, ...(await fetchDynamicPaths(apiUrl))];
  const urls = allPaths
    .map(
      (p) =>
        `  <url>\n    <loc>${PROD_ORIGIN}${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
    )
    .join("\n");
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  fs.writeFileSync(path.join(root, "sitemap.xml"), sitemap);
}

function cpanelPostBuild(outDir: string, siteUrl: string, apiUrl: string): Plugin {
  return {
    name: "cpanel-post-build",
    apply: "build",
    async writeBundle() {
      const root = path.resolve(outDir);

      // Rename index.cpanel.html → index.html
      const htmlSrc = path.join(root, "index.cpanel.html");
      const htmlDest = path.join(root, "index.html");
      if (fs.existsSync(htmlSrc)) fs.renameSync(htmlSrc, htmlDest);

      // Copy .htaccess (Vite skips dotfiles in publicDir on some platforms)
      const htSrc = path.resolve("public-cpanel/.htaccess");
      const htDest = path.join(root, ".htaccess");
      if (fs.existsSync(htSrc)) fs.copyFileSync(htSrc, htDest);

      await writeSeoFiles(root, siteUrl, apiUrl);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const outDir = "dist-cpanel";
  return {
    plugins: [
      TanStackRouterVite({ target: "react", autoCodeSplitting: true }),
      react(),
      tailwindcss(),
      tsconfigPaths(),
      cpanelPostBuild(outDir, env.VITE_SITE_URL ?? "", env.VITE_API_URL ?? ""),
    ],
    publicDir: "public",
    build: {
      outDir,
      emptyOutDir: true,
      rollupOptions: {
        input: "index.cpanel.html",
      },
    },
    define: {
      __VITE_API_URL__: JSON.stringify(env.VITE_API_URL ?? ""),
      "import.meta.env.VITE_CPANEL": JSON.stringify("true"),
    },
  };
});
