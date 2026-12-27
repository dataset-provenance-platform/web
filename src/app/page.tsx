import type { Metadata } from "next";

import { Landing } from "@/features/landing/landing";

export const metadata: Metadata = {
  title: { absolute: "Dataset Provenance and Licensing Platform" },
};

/** Without scripts, the steps of the story stand one below the other. */
const WITHOUT_SCRIPTS =
  "[data-step]{position:static!important;visibility:visible!important;padding-block:80px!important}" +
  "[data-records]{position:static!important;height:auto!important}" +
  ":has(>[data-step]),:has(>*>[data-step]){position:static!important;height:auto!important}";

export default function Page() {
  return (
    <>
      <noscript>
        <style>{WITHOUT_SCRIPTS}</style>
      </noscript>
      <Landing />
    </>
  );
}
