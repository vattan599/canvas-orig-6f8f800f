import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";

import cateringCss from "../paratha/catering.css?url";
import clubCss from "../paratha/club.css?url";
import { CONFIG, FONTS_HREF } from "../paratha/content.gen";
import { CLUB_FORM_SCRIPT } from "../paratha/club-embed";
import { CLUB_BODY } from "../paratha/club-page";
import { init as initCommon } from "../paratha/common";

const SITE = "https://parathaland.com";
const OG_IMAGE =
  "https://vibe.filesafe.space/1795068409232920594/assets/4d74c7ff-273e-4b5a-ab9e-40dc3b632cd2.jpg";
const TITLE = "Join the Paratha Club | 10th Paratha Plate Free | Paratha Land Langley";
const DESC =
  "Join Paratha Land's free rewards club in Langley: 10% off your first direct order, a free chai on your 3rd order and a free paratha plate on your 10th.";

export const Route = createFileRoute("/club")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { name: "theme-color", content: "#2a060c" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Paratha Land" },
      { property: "og:title", content: "Your 10th paratha plate is on us | Paratha Club" },
      { property: "og:description", content: DESC },
      { property: "og:url", content: `${SITE}/club` },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:locale", content: "en_CA" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/club` },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: FONTS_HREF },
      { rel: "stylesheet", href: cateringCss },
      { rel: "stylesheet", href: clubCss },
    ],
  }),
  component: Club,
});

function Club() {
  useEffect(() => {
    const ac = new AbortController();
    const t = window.setTimeout(() => {
      (window as unknown as { PL: unknown }).PL = structuredClone(CONFIG);
      initCommon(ac.signal);
    }, 0);
    return () => {
      window.clearTimeout(t);
      ac.abort();
    };
  }, []);

  // The CRM form embed script sizes the iframe to the form and carries ad
  // attribution (UTM, fbclid) from this page into the submission.
  useEffect(() => {
    if (document.querySelector(`script[src="${CLUB_FORM_SCRIPT}"]`)) return;
    const s = document.createElement("script");
    s.src = CLUB_FORM_SCRIPT;
    s.async = true;
    document.body.appendChild(s);
  }, []);

  return <div dangerouslySetInnerHTML={{ __html: CLUB_BODY }} />;
}
