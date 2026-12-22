// The Paratha Club sign-up uses the official CRM form embed, so submissions go
// straight into the CRM form "Join the Paratha Club" and trigger its workflow.
//
// The generated HOME_BODY (from paratha/index.tpl.html) still carries the old
// custom form, so it is swapped out once at module load: the old fields, submit
// button and fake success box are replaced by the embed, and the copy in that
// same card is updated. Everything else in the page body is untouched.
import { HOME_BODY as GENERATED_HOME_BODY } from "./content.gen";

export const CLUB_FORM_ID = "L6SMTCcfdsxOKIWMY5BY";
export const CLUB_FORM_SCRIPT = "https://links.wizpilotai.com/js/form_embed.js";

// Anchors around the old custom form plus its success box in the generated body.
const OLD_FORM_START = '<form data-hook="club"';
const OLD_FORM_END = "Text to join</a></div></div>";

const OLD_NOTE = "Free. Just your name and phone number.";
const NEW_NOTE = "Free to join — just your name, phone and email.";

const OLD_BENEFITS =
  "Members get a stamp for every direct order. The 10th paratha plate is on us, and we'll text you birthday treats and members-only codes.";
const NEW_BENEFITS =
  "Join free: 10% off your first direct order with code WELCOME10, your first stamp on us, a free chai on your 3rd order, and the 10th paratha plate free. Plus birthday treats and members-only codes by text.";

const CLUB_EMBED = `<div class="club-embed">
        <iframe src="https://links.wizpilotai.com/widget/form/${CLUB_FORM_ID}" id="inline-${CLUB_FORM_ID}" data-layout-iframe-id="inline-${CLUB_FORM_ID}" data-form-id="${CLUB_FORM_ID}" data-form-name="Join the Paratha Club" title="Join the Paratha Club" style="width:100%;border:none;border-radius:8px;min-height:640px;height:640px"></iframe>
      </div>
      <div class="club-cta">
        <p class="hint">Your QR card arrives by text right after you join. Save it to Apple or Google Wallet and show it at the counter.</p>
      </div>`;

const swapClubForm = (html: string): string => {
  const start = html.indexOf(OLD_FORM_START);
  const end = start === -1 ? -1 : html.indexOf(OLD_FORM_END, start);
  const withEmbed =
    start !== -1 && end !== -1
      ? html.slice(0, start) + CLUB_EMBED + html.slice(end + OLD_FORM_END.length)
      : html;
  return withEmbed.replace(OLD_NOTE, NEW_NOTE).replace(OLD_BENEFITS, NEW_BENEFITS);
};

export const HOME_BODY = swapClubForm(GENERATED_HOME_BODY);
