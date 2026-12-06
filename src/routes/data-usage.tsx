import { createFileRoute } from "@tanstack/react-router";
import { LegalDocPage } from "@/components/LegalDocPage";
import { canonical } from "@/lib/seo";

export const Route = createFileRoute("/data-usage")({
  head: () => ({
    meta: [
      { title: "Data Usage — Geo Pin Properties Kenya" },
      {
        name: "description",
        content:
          "How Geo Pin Properties uses the data you provide across our land and property marketplace in Kenya.",
      },
    ],
    links: [canonical("/data-usage")],
  }),
  component: () => <LegalDocPage type="data-usage" />,
});
