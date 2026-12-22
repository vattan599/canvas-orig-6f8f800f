// Paratha Club join page (/club): the one place ads, QR posters and the home
// page send people to join. It reuses the site's header and footer from the
// generated catering body so the chrome stays identical everywhere.
import { CAT_BODY } from "./content.gen";
import { CLUB_FORM_ID } from "./club-embed";

const ORDER_URL = "https://order.parathaland.com";

const headerEnd = CAT_BODY.indexOf("<main>");
const footerStart = CAT_BODY.indexOf('<footer class="foot">');

const HEADER = (headerEnd === -1 ? "" : CAT_BODY.slice(0, headerEnd)).replace(
  ' aria-current="page"',
  "",
);
const FOOTER = footerStart === -1 ? "" : CAT_BODY.slice(footerStart);

const STAMPS = Array.from({ length: 10 }, (_, i) =>
  i === 9
    ? '<i class="free">Free</i>'
    : `<i${i === 0 ? ' class="on"' : ""}><span>${i + 1}</span></i>`,
).join("");

const MAIN = `<main class="club-page">
<section class="club-hero" aria-labelledby="club-h">
  <div class="club-grid">
    <div class="club-copy">
      <p class="club-kicker">Paratha Club · free to join</p>
      <h1 id="club-h">Your 10th paratha plate <span class="hi">is on us.</span></h1>
      <p class="club-lead">Join in 30 seconds. Every direct order earns a stamp, and your card lives on your phone.</p>
      <ul class="club-perks">
        <li><b>10% off</b> your first direct order with WELCOME10</li>
        <li><b>First stamp free</b> the moment you join</li>
        <li><b>Free chai</b> on your 3rd order</li>
        <li><b>Free paratha plate</b> on your 10th order</li>
      </ul>
      <div class="club-card" aria-label="Stamp card: 10th plate free">${STAMPS}</div>
    </div>
    <div class="club-form" id="join">
      <h2>Join the Paratha Club</h2>
      <p class="club-form-note">Name, phone and email. That's it.</p>
      <iframe src="https://links.wizpilotai.com/widget/form/${CLUB_FORM_ID}" id="inline-${CLUB_FORM_ID}" data-layout-iframe-id="inline-${CLUB_FORM_ID}" data-form-id="${CLUB_FORM_ID}" data-form-name="Join the Paratha Club" title="Join the Paratha Club" style="width:100%;border:none;min-height:640px;height:640px"></iframe>
      <p class="club-form-foot">Your QR card arrives by text right after you join. Save it to Apple or Google Wallet and show it at the counter.</p>
    </div>
  </div>
</section>
<section class="club-how" aria-labelledby="how-h">
  <div class="wrap">
    <h2 id="how-h">How it works</h2>
    <ol class="club-steps">
      <li><b>Join</b><span>Fill in the form above. Your first stamp and your WELCOME10 code arrive by text.</span></li>
      <li><b>Order direct</b><span>Order at <a href="${ORDER_URL}">order.parathaland.com</a> or at the counter, using the same phone number, so every stamp lands on your card.</span></li>
      <li><b>Eat free</b><span>Your 3rd order brings a free chai. Your 10th order brings a free paratha plate.</span></li>
    </ol>
    <p class="club-cta"><a class="btn btn-gold" href="#join">Join free</a><a class="btn btn-line" href="${ORDER_URL}">See the menu</a></p>
  </div>
</section>
</main>
`;

export const CLUB_BODY = HEADER + MAIN + FOOTER;
