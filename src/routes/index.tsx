import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  PaymentCheckoutBlock,
  isCheckoutReturn,
  listCatalogProducts,
  type CatalogProduct,
} from "@/integrations/payments";

import homeCss from "../paratha/home.css?url";
import checkoutCss from "../paratha/checkout.css?url";
import { CONFIG, FONTS_HREF, HOME_JSONLD } from "../paratha/content.gen";
import { CLUB_FORM_SCRIPT, HOME_BODY } from "../paratha/club-embed";
import { init as initCommon } from "../paratha/common";
import { init as initOrder } from "../paratha/order";

const SITE = "https://parathaland.com";
const OG_IMAGE =
  "https://vibe.filesafe.space/1795068409232920594/assets/4d74c7ff-273e-4b5a-ab9e-40dc3b632cd2.jpg";
const TITLE = "Paratha Land | Fresh Paratha Delivery in Langley, BC";
const DESC =
  "Langley's paratha kitchen: fresh aloo, paneer, gobi & plain parathas with curd and pickle. Order online for pickup or delivery and earn rewards on every order.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "robots", content: "index,follow,max-image-preview:large" },
      { name: "geo.region", content: "CA-BC" },
      { name: "geo.placename", content: "Langley" },
      { name: "theme-color", content: "#3d0a12" },
      { property: "og:type", content: "restaurant.restaurant" },
      { property: "og:site_name", content: "Paratha Land" },
      { property: "og:title", content: "Paratha Land | Fresh Paratha Delivery in Langley, BC" },
      {
        property: "og:description",
        content:
          "Langley's paratha kitchen: fresh aloo, paneer, gobi & plain parathas with curd and pickle. Order online for pickup or delivery and earn rewards on every order.",
      },
      { property: "og:url", content: `${SITE}/` },
      { property: "og:image", content: OG_IMAGE },
      { property: "og:locale", content: "en_CA" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: OG_IMAGE },
    ],
    links: [
      { rel: "canonical", href: `${SITE}/` },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: FONTS_HREF },
      { rel: "stylesheet", href: homeCss },
      { rel: "stylesheet", href: checkoutCss },
    ],
    scripts: [{ type: "application/ld+json", children: HOME_JSONLD }],
  }),
  component: Home,
});

type CartLine = { id: string; name: string; qty: number; price: number };
type Selection = { items: { priceId: string; quantity: number }[] };

// The hosted checkout can only charge catalog products, so tax is charged as
// a line item matched to a "Tax (GST + PST)" product priced at $0.01 — its
// quantity is the tax amount in cents, making the charge equal the total the
// customer sees. The owner adds this one product in More → Payments.
const TAX_PRODUCT_NAME = "tax (gst + pst)";

/**
 * Builds a checkout selection from the cart by matching each dish name to a
 * priced product in the Payments catalog, plus the tax line. Returns null when
 * any cart item or the tax product has no matching priced product so the
 * caller can fall back to pay-at-pickup instead of charging the wrong amount.
 */
async function buildCheckoutSelection(lines: CartLine[], tax: number): Promise<Selection | null> {
  const all: CatalogProduct[] = [];
  let offset = 0;
  let total = Infinity;
  while (offset < total) {
    let page;
    try {
      page = await listCatalogProducts({ limit: 100, offset });
    } catch {
      return null;
    }
    all.push(...page.products);
    total = page.total;
    offset += page.products.length;
    if (!page.products.length) break;
  }
  const byName = new Map<string, string>();
  const priceByName = new Map<string, number>();
  for (const prod of all) {
    const price = (prod.prices || []).find((p) => p.amount > 0 && !p.sold_out);
    if (price) {
      byName.set(prod.name.toLowerCase(), price.id);
      priceByName.set(prod.name.toLowerCase(), price.amount);
    }
  }
  const items: { priceId: string; quantity: number }[] = [];
  for (const l of lines) {
    const priceId = byName.get(l.name.toLowerCase());
    if (!priceId) return null;
    items.push({ priceId, quantity: Math.max(1, Math.min(99, Math.round(l.qty))) });
  }
  if (!items.length) return null;
  // Tax line: quantity = tax in cents on a $0.01 product.
  const taxCents = Math.round(tax * 100);
  if (taxCents > 0) {
    const taxPriceId = byName.get(TAX_PRODUCT_NAME);
    const taxPrice = priceByName.get(TAX_PRODUCT_NAME) || 0;
    if (!taxPriceId || taxPrice <= 0) return null;
    const qty = Math.max(1, Math.round(taxCents / taxPrice));
    items.push({ priceId: taxPriceId, quantity: Math.min(999, qty) });
  }
  return { items };
}

function PaymentOverlay() {
  const [open, setOpen] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const onOpen = async (e: Event) => {
      const detail = (e as CustomEvent).detail as
        { lines: CartLine[]; total: number; tax: number } | undefined;
      const lines = detail?.lines || [];
      if (!lines.length) return;
      setReady(false);
      setSelection(null);
      setOpen(true);
      const sel = await buildCheckoutSelection(lines, detail?.tax || 0);
      if (cancelled) return;
      if (!sel) {
        window.dispatchEvent(new CustomEvent("pl-payment-unavailable"));
        setOpen(false);
        return;
      }
      localStorage.setItem("vibe.checkout.selection.v1", JSON.stringify(sel));
      setSelection(sel);
      setReady(true);
    };

    window.addEventListener("pl-open-checkout", onOpen as EventListener);

    // Reopen after a redirect payment return so the block can finish the payment.
    if (isCheckoutReturn()) {
      const raw = localStorage.getItem("vibe.checkout.selection.v1");
      if (raw) {
        try {
          setSelection(JSON.parse(raw) as Selection);
          setReady(true);
          setOpen(true);
        } catch {
          /* ignore malformed selection */
        }
      }
    }

    return () => {
      cancelled = true;
      window.removeEventListener("pl-open-checkout", onOpen as EventListener);
    };
  }, []);

  if (!open) return null;

  return (
    <div className="pl-checkout-overlay" role="dialog" aria-label="Pay for your order">
      <div className="pl-checkout-modal">
        <button
          type="button"
          className="pl-checkout-x"
          aria-label="Close payment"
          onClick={() => setOpen(false)}
        >
          ×
        </button>
        {ready && selection ? (
          <PaymentCheckoutBlock
            key={JSON.stringify(selection)}
            fields={{ phone: "required", address: "hidden" }}
            onSuccess={(order) => {
              window.dispatchEvent(new CustomEvent("pl-paid", { detail: order }));
              setOpen(false);
            }}
          />
        ) : (
          <p className="pl-checkout-loading">Loading secure checkout…</p>
        )}
      </div>
    </div>
  );
}

function Home() {
  useEffect(() => {
    const ac = new AbortController();
    // Deferred so React StrictMode's double-run in dev only starts the page once.
    const t = window.setTimeout(() => {
      (window as unknown as { PL: unknown }).PL = structuredClone(CONFIG);
      initCommon(ac.signal);
      initOrder(ac.signal);
      import("../paratha/scene").then((m) => {
        if (!ac.signal.aborted) m.init(ac.signal);
      });
    }, 0);
    return () => {
      window.clearTimeout(t);
      ac.abort();
    };
  }, []);

  // Load the CRM form embed script once so the Paratha Club iframe auto-resizes
  // to fit all of its fields (name, phone, email, both consents, submit).
  useEffect(() => {
    if (document.querySelector(`script[src="${CLUB_FORM_SCRIPT}"]`)) return;
    const s = document.createElement("script");
    s.src = CLUB_FORM_SCRIPT;
    s.async = true;
    document.body.appendChild(s);
  }, []);

  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: HOME_BODY }} />
      <PaymentOverlay />
    </>
  );
}
