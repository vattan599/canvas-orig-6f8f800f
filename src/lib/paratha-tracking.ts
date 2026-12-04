// Paratha Land — CRM form tracking helper.
// Fire-and-forget: posts a form-submission event to the CRM tracking endpoint
// so each submission creates/updates a contact (and, for the pickup order,
// can feed an opportunity in the "Restaurant Live Orders" pipeline via a
// workflow triggered on this form).

export type StandardTrackingFieldKey = string;
export type RegisteredCustomFieldId = string;
type TrackingCustomField = { value?: unknown; label: string };
type TrackingFileField = { file?: File; label: string };
type TrackingImageDataField = { dataUrl?: string; label: string };

export const TRACKING_ENDPOINT = "https://backend.leadconnectorhq.com/external-tracking/events";
export const TRACKING_ID = "tk_5f4b87aad7074349b650fad434c3ae08";
export const LOCATION_ID = "zc3Bl5XnFjfdvCjyyZzE";
export const PROJECT_ID = "1795068409232920594";

export const getTrackingSessionId = () => {
  try {
    const sid = document.cookie.match(/(?:^|;\s*)__vibe_sid=([0-9a-f-]{36})(?:;|$)/)?.[1];
    if (sid) return sid;
  } catch {}
  return crypto.randomUUID();
};

// Custom-field IDs registered with the CRM (register_custom_field).
export const FIELD = {
  orderType: "lEGU1QCMMlwr3v5E6uy0",
  pickupPref: "p46Cnc3FkTLOpyLSF2ig",
  pickupTime: "CNhpM4JXrHQlz62a6Yh1",
  orderItems: "R9tXAWinDvr67726ZwJo",
  itemCount: "EptwzRMPSsuQV2QqgO9I",
  subtotal: "327nKq4Yv2w02iVauzuO",
  discount: "7k2IA9pGh3RVBZtjPwg5",
  gst: "x8tMRVNO6esy925V7PYQ",
  pst: "P5tCHT7sWaYY42qq0r1x",
  total: "CDqiEh7Go7yN3TZgObno",
  orderJson: "sVTc0pTP6iUNIW7eVSVK",
  coupon: "yu8P80kpwzFzYD0HVBfj",
  lastOrderSummary: "hXjHJhT101pKlpMGdE4z",
  lastOrderTotal: "rbx1GuW8iRRUBXneJbA7",
  lastOrderPaymentStatus: "Y42qqPRm86P5iCHT7sWa",
  birthdayMonth: "dthKU7FVKpfVFtrixvaR",
  smsConsent: "GZi813x0ItQYiXczGs7s",
  eventDate: "I55kJEVlQTfKoB3hHp9u",
  guests: "NHuWX14F4zvsPzFdp3Ua",
  occasion: "t9buLvdXHjAdEXpAoCCN",
  pickupOrDelivery: "SLEWHlxgtH4Iv3B3HOI2",
  dishes: "V2ItOLdglmCJvxETCM3O",
  eventType: "dZwmi9mzqCduiHlMiFx9",
  eventName: "ZBNoBnjA2QVK8cZ5JxOe",
  attendance: "MEsNuRnGWWaJwT6l7Kyz",
  startTime: "eXoX8nfKQMOacYfjl6a7",
  endTime: "yhBxdXclJDLOGmytpFfk",
  orderNumber: "9RAxiMhLdPmbkYYAUOsQ",
  kitchenItems: "D77noChGLL248pYJ48uR",
} as const;

export const postTrackingEvent = (
  trackingPayload: Record<string, unknown> & {
    formData: Record<StandardTrackingFieldKey, unknown>;
    formLabels: Record<StandardTrackingFieldKey, string>;
  },
  options: {
    customFields?: Record<RegisteredCustomFieldId, TrackingCustomField>;
    fileFields?: Record<RegisteredCustomFieldId, TrackingFileField>;
    imageDataFields?: Record<RegisteredCustomFieldId, TrackingImageDataField>;
  } = {},
): Promise<boolean> => {
  const { customFields = {}, fileFields = {}, imageDataFields = {} } = options;
  const eventPayload = {
    ...trackingPayload,
    formData: { ...trackingPayload.formData },
    formLabels: { ...trackingPayload.formLabels },
  };
  const body = new FormData();

  for (const [key, field] of Object.entries(customFields)) {
    if (field.value === undefined) continue;
    eventPayload.formData[key] = field.value;
    eventPayload.formLabels[key] = field.label;
  }

  for (const [key, field] of Object.entries(imageDataFields)) {
    const dataUrl = field.dataUrl;
    if (!dataUrl) continue;
    if (!dataUrl.startsWith("data:image/")) {
      throw new Error("Image data field must be a data:image/* base64 string");
    }
    eventPayload.formData[key] = dataUrl;
    eventPayload.formLabels[key] = field.label;
  }

  for (const [key, field] of Object.entries(fileFields)) {
    const file = field.file;
    if (!file) continue;
    if (file.size > 50 * 1024 * 1024) {
      throw new Error("File must be 50 MB or smaller");
    }
    eventPayload.formData[key] = {
      filename: file.name,
      size: file.size,
      type: file.type || "application/octet-stream",
    };
    eventPayload.formLabels[key] = field.label;
    body.append(key, file, file.name);
  }

  for (const key of Object.keys(eventPayload.formData)) {
    eventPayload.formLabels[key] ||= key;
  }

  body.append("event", JSON.stringify(eventPayload));

  return fetch(TRACKING_ENDPOINT, {
    method: "POST",
    headers: { version: "2021-07-28" },
    body,
  })
    .then((r) => r.ok)
    .catch(() => false);
};

// Build a base payload common to every form, then add form-specific data.
const basePayload = (formId: string, formName: string) => ({
  type: "external_form_submission" as const,
  timestamp: Date.now(),
  formId,
  formData: {} as Record<string, unknown>,
  formLabels: {} as Record<string, string>,
  url: typeof window !== "undefined" ? window.location.href : "",
  title: typeof document !== "undefined" ? document.title : "",
  path: typeof window !== "undefined" ? window.location.pathname : "",
  trackingId: TRACKING_ID,
  locationId: LOCATION_ID,
  projectId: PROJECT_ID,
  sessionId: getTrackingSessionId(),
  properties: {
    deviceType:
      typeof navigator !== "undefined" && /Mobile|Android|iPhone/i.test(navigator.userAgent)
        ? "mobile"
        : "desktop",
    source: "ai_studio",
    projectId: PROJECT_ID,
    formName,
  },
});

// Split a "First Last" name into first/last for the CRM.
export const splitName = (full: string): { first_name: string; last_name: string } => {
  const parts = (full || "").trim().split(/\s+/);
  if (parts.length === 1) return { first_name: parts[0] || "", last_name: "" };
  return { first_name: parts[0] || "", last_name: parts.slice(1).join(" ") };
};

const str = (v: unknown): string => (v == null ? "" : String(v));

// ---- Pickup order ----
export const trackOrder = (data: Record<string, unknown>) => {
  const { first_name, last_name } = splitName(str(data["name"]));
  const pickup = str(data["pickup"]);
  const payload = basePayload("paratha-land-pickup-order", "Pickup Order");
  return postTrackingEvent(
    {
      ...payload,
      properties: { ...payload.properties, tag: "website-order" },
      formData: {
        first_name,
        last_name,
        phone: str(data["phone"]),
        email: str(data["email"]),
        calendar_notes: str(data["notes"]),
      },
      formLabels: {
        first_name: "Name",
        last_name: "Name",
        phone: "Mobile number",
        email: "Email",
        calendar_notes: "Order notes",
      },
    },
    {
      customFields: {
        [FIELD.orderType]: { value: "Pickup", label: "Order type" },
        [FIELD.pickupPref]: {
          value: pickup === "later" ? "Later today" : "As soon as possible",
          label: "Pickup preference",
        },
        [FIELD.pickupTime]: { value: str(data["pickup_time"]), label: "Pickup time" },
        [FIELD.orderItems]: { value: str(data["items"]), label: "Order items" },
        [FIELD.itemCount]: { value: str(data["item_count"]), label: "Item count" },
        [FIELD.subtotal]: { value: str(data["subtotal"]), label: "Subtotal" },
        [FIELD.coupon]: { value: str(data["coupon"]), label: "Coupon code" },
        [FIELD.discount]: { value: str(data["discount"]), label: "Discount" },
        [FIELD.gst]: { value: str(data["gst"]), label: "GST (5%)" },
        [FIELD.pst]: { value: str(data["pst"]), label: "PST (7%)" },
        [FIELD.total]: { value: str(data["total"]), label: "Total" },
        [FIELD.orderJson]: { value: str(data["order_json"]), label: "Order JSON" },
        [FIELD.orderNumber]: { value: str(data["order_number"]), label: "Order number" },
        [FIELD.kitchenItems]: { value: str(data["kitchen_items"]), label: "Kitchen items" },
        [FIELD.lastOrderSummary]: {
          value: str(data["last_order_summary"]),
          label: "Last order summary",
        },
        [FIELD.lastOrderTotal]: {
          value: str(data["last_order_total"]),
          label: "Last order total",
        },
        [FIELD.lastOrderPaymentStatus]: {
          value: str(data["last_order_payment_status"]),
          label: "Last order payment status",
        },
        [FIELD.smsConsent]: {
          value: str(data["sms_consent"]) === "yes" ? "Yes" : "",
          label: "SMS consent",
        },
      },
    },
  );
};

// ---- Payment status follow-up ----
// Sent when an online payment succeeds. Sends ONLY the customer's contact
// details (name, phone, optional email), the original order number (so it
// ties back to the order), and the payment status — never blank order fields
// that would overwrite the order saved by the first submission.
export const trackPaymentStatus = (data: Record<string, unknown>) => {
  const { first_name, last_name } = splitName(str(data["name"]));
  const payload = basePayload("paratha-land-pickup-order", "Pickup Order");
  return postTrackingEvent(
    {
      ...payload,
      properties: { ...payload.properties, tag: "website-order" },
      formData: {
        first_name,
        last_name,
        phone: str(data["phone"]),
        email: str(data["email"]),
      },
      formLabels: {
        first_name: "Name",
        last_name: "Name",
        phone: "Mobile number",
        email: "Email",
      },
    },
    {
      customFields: {
        [FIELD.orderNumber]: { value: str(data["order_number"]), label: "Order number" },
        [FIELD.lastOrderPaymentStatus]: {
          value: str(data["payment_status"]),
          label: "Last order payment status",
        },
      },
    },
  );
};

// ---- Paratha Club sign-up ----
export const trackClub = (data: Record<string, unknown>) => {
  const { first_name, last_name } = splitName(str(data["name"]));
  const payload = basePayload("paratha-land-club-signup", "Paratha Club Sign-up");
  return postTrackingEvent(
    {
      ...payload,
      formData: { first_name, last_name, phone: str(data["phone"]) },
      formLabels: { first_name: "Name", last_name: "Name", phone: "Mobile number" },
    },
    {
      customFields: {
        [FIELD.birthdayMonth]: { value: str(data["birthday_month"]), label: "Birthday month" },
        [FIELD.smsConsent]: {
          value: str(data["sms_consent"]) === "yes" ? "Yes" : "",
          label: "SMS consent",
        },
      },
    },
  );
};

// ---- Catering request ----
export const trackCatering = (data: Record<string, unknown>) => {
  const { first_name, last_name } = splitName(str(data["name"]));
  const payload = basePayload("paratha-land-catering-request", "Catering Request");
  return postTrackingEvent(
    {
      ...payload,
      formData: {
        first_name,
        last_name,
        phone: str(data["phone"]),
        email: str(data["email"]),
        address: str(data["location"]),
        calendar_notes: str(data["notes"]),
      },
      formLabels: {
        first_name: "Name",
        last_name: "Name",
        phone: "Phone",
        email: "Email",
        address: "Event city or address",
        calendar_notes: "Anything else?",
      },
    },
    {
      customFields: {
        [FIELD.eventDate]: { value: str(data["event_date"]), label: "Event date" },
        [FIELD.guests]: { value: str(data["guests"]), label: "Number of guests" },
        [FIELD.occasion]: { value: str(data["occasion"]), label: "Occasion" },
        [FIELD.pickupOrDelivery]: {
          value: str(data["pickup_or_delivery"]),
          label: "Pickup or delivery",
        },
        [FIELD.dishes]: { value: str(data["dishes"]), label: "Dishes requested" },
      },
    },
  );
};

// ---- Food truck booking ----
export const trackTruck = (data: Record<string, unknown>) => {
  const { first_name, last_name } = splitName(str(data["name"]));
  const payload = basePayload("paratha-land-food-truck-booking", "Food Truck Booking");
  return postTrackingEvent(
    {
      ...payload,
      formData: {
        first_name,
        last_name,
        phone: str(data["phone"]),
        email: str(data["email"]),
        organization: str(data["organization"]),
        address: str(data["location"]),
        calendar_notes: str(data["notes"]),
      },
      formLabels: {
        first_name: "Name",
        last_name: "Name",
        phone: "Phone",
        email: "Email",
        organization: "Organization",
        address: "Event address",
        calendar_notes: "Site details",
      },
    },
    {
      customFields: {
        [FIELD.eventName]: { value: str(data["event_name"]), label: "Event name" },
        [FIELD.eventDate]: { value: str(data["event_date"]), label: "Event date" },
        [FIELD.attendance]: { value: str(data["attendance"]), label: "Expected attendance" },
        [FIELD.eventType]: { value: str(data["event_type"]), label: "Event type" },
        [FIELD.startTime]: { value: str(data["start_time"]), label: "Service start time" },
        [FIELD.endTime]: { value: str(data["end_time"]), label: "Service end time" },
      },
    },
  );
};

// ---- Cart started ----
// Fired once per page session, ~5 seconds after the cart has items, the name
// is filled, the phone is valid, and SMS consent is ticked — so it fires
// right after the last qualifying interaction and does NOT depend on the tab
// staying open (unlike a 30-minute idle timer). Skipped if the order was
// already placed. No submission is sent without SMS consent.
export const trackCartStarted = (data: Record<string, unknown>) => {
  const { first_name, last_name } = splitName(str(data["name"]));
  const payload = basePayload("cart-started", "Cart Started");
  return postTrackingEvent(
    {
      ...payload,
      properties: { ...payload.properties, tag: "cart-started" },
      formData: {
        first_name,
        last_name,
        phone: str(data["phone"]),
        calendar_notes: str(data["summary"]),
      },
      formLabels: {
        first_name: "Name",
        last_name: "Name",
        phone: "Mobile number",
        calendar_notes: "Cart summary",
      },
    },
    {
      customFields: {
        [FIELD.orderItems]: { value: str(data["items"]), label: "Cart items" },
        [FIELD.total]: { value: str(data["total"]), label: "Cart total" },
        [FIELD.smsConsent]: {
          value: str(data["sms_consent"]) === "yes" ? "Yes" : "",
          label: "SMS consent",
        },
      },
    },
  );
};

// ---- Abandoned cart (legacy, retained for compatibility) ----
// Fired once, 30 minutes after the last cart change, when the customer has a
// valid mobile number and a non-empty cart but has not placed the order. The
// site cancels the timer when the order is placed.
export const trackAbandonedCart = (data: Record<string, unknown>) => {
  const { first_name, last_name } = splitName(str(data["name"]));
  const payload = basePayload("cart-abandoned", "Cart Abandoned");
  return postTrackingEvent(
    {
      ...payload,
      properties: { ...payload.properties, tag: "cart-abandoned" },
      formData: {
        first_name,
        last_name,
        phone: str(data["phone"]),
        calendar_notes: str(data["summary"]),
      },
      formLabels: {
        first_name: "Name",
        last_name: "Name",
        phone: "Mobile number",
        calendar_notes: "Cart summary",
      },
    },
    {
      customFields: {
        [FIELD.orderItems]: { value: str(data["items"]), label: "Cart items" },
        [FIELD.total]: { value: str(data["total"]), label: "Cart total" },
        [FIELD.smsConsent]: {
          value: str(data["sms_consent"]) === "yes" ? "Yes" : "",
          label: "SMS consent",
        },
      },
    },
  );
};
