import { createFileRoute } from "@tanstack/react-router";
import { LegalDocPage } from "@/components/LegalDocPage";
import { canonical } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Geo Pin Properties Kenya" },
      {
        name: "description",
        content:
          "The terms governing use of Geo Pin Properties: how we advertise land and property in Kenya, document reviews, payments and your responsibilities.",
      },
    ],
    links: [canonical("/terms")],
  }),
  component: () => <LegalDocPage type="terms" />,
});
