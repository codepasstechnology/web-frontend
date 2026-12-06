import { createFileRoute } from "@tanstack/react-router";
import { LegalDocPage } from "@/components/LegalDocPage";
import { canonical } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Geo Pin Properties Kenya" },
      {
        name: "description",
        content:
          "How Geo Pin Properties collects, uses and protects your personal data across our land and property marketplace in Kenya.",
      },
    ],
    links: [canonical("/privacy")],
  }),
  component: () => <LegalDocPage type="privacy" />,
});
