import { createFileRoute } from "@tanstack/react-router";
import { LegalDocPage } from "@/components/LegalDocPage";
import { canonical } from "@/lib/seo";

export const Route = createFileRoute("/cookie-policy")({
  head: () => ({
    meta: [
      { title: "Cookie Policy — Geo Pin Properties Kenya" },
      {
        name: "description",
        content:
          "How Geo Pin Properties uses cookies and similar technologies, and how you can manage your preferences.",
      },
    ],
    links: [canonical("/cookie-policy")],
  }),
  component: () => <LegalDocPage type="cookie-policy" />,
});
