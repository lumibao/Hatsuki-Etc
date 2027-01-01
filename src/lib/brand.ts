import type { SiteContent } from "./types";

/**
 * Brand-level defaults shared by the server (seed + fallbacks) and the demo
 * storefront (client-side). No server imports here.
 */

export const BRAND = {
  name: "HATSUKI",
  tagline: "Instant Codes",
  logo: "/brand/hatsuki-logo.png",
  logoSquare: "/brand/hatsuki-logo-square.png",
  url: "https://hatsuki.store",
};

export const DEFAULT_CONTENT: SiteContent = {
  brand_name: "HATSUKI",
  tagline: "Instant Codes",
  hero_badge: "Verified digital store · Trusted by Filipino gamers",
  hero_title: "Robux delivered in minutes — not days.",
  hero_subtitle:
    "HATSUKI is a Philippine digital gaming store built for instant Roblox Robux delivery. Pay with GCash or Maya, get a tracked order reference, and receive your code as soon as payment is verified.",
  support_email: "support@hatsuki.store",
  support_phone: "0917 000 0000",
  facebook_url: "https://facebook.com/hatsuki.store",
  messenger_url: "https://m.me/hatsuki.store",
  gcash_name: "HATSUKI STORE",
  gcash_number: "0917 000 0000",
  maya_name: "HATSUKI STORE",
  maya_number: "0917 000 0000",
  delivery_note: "Average delivery time is 1–5 minutes after payment is verified. Peak hours: 6PM–11PM PHT.",
  payment_note:
    "Every GCash and Maya transfer is verified manually before a code is released. Never send payment to a number that is not listed on this page, and never share your OTP or PIN.",
  hours: "Daily · 8:00 AM – 12:00 MN (PHT)",
  announcement_bar:
    "GCash & Maya accepted · Manual payment verification · Instant code delivery · Track every order",
  announcement_active: true,
  trust_note: "Every order gets a unique reference number and a manual payment check before delivery.",
  refund_policy_summary:
    "Undelivered or invalid codes are refunded in full to your GCash / Maya account within 24 hours of verification.",
};

export interface SeedProduct {
  slug: string;
  name: string;
  robux: number;
  price: number;
  compare: number | null;
  badge: string | null;
  featured: number;
  description: string;
}

/** Initial catalogue — editable from Admin → Products. */
export const SEED_PRODUCTS: SeedProduct[] = [
  {
    slug: "50-robux",
    name: "50 Robux",
    robux: 50,
    price: 4500,
    compare: null,
    badge: null,
    featured: 0,
    description: "Starter pack for small in-game purchases, avatar items and accessories.",
  },
  {
    slug: "100-robux",
    name: "100 Robux",
    robux: 100,
    price: 8900,
    compare: 9900,
    badge: "Popular",
    featured: 1,
    description: "The most ordered package — perfect for avatar upgrades and game passes.",
  },
  {
    slug: "175-robux",
    name: "175 Robux",
    robux: 175,
    price: 17500,
    compare: null,
    badge: null,
    featured: 0,
    description: "Balanced value for limited-time items and premium accessories.",
  },
  {
    slug: "200-robux",
    name: "200 Robux",
    robux: 200,
    price: 17900,
    compare: 19900,
    badge: "Best value",
    featured: 1,
    description: "Better rate per Robux than the 175 package. Great for regular players.",
  },
  {
    slug: "800-robux",
    name: "800 Robux",
    robux: 800,
    price: 65000,
    compare: null,
    badge: null,
    featured: 0,
    description: "For serious collectors: game passes, VIP access and premium bundles.",
  },
  {
    slug: "1000-robux",
    name: "1,000 Robux",
    robux: 1000,
    price: 76000,
    compare: null,
    badge: "Top tier",
    featured: 1,
    description: "Maximum value per peso — the package power users choose.",
  },
];

export const SEED_ANNOUNCEMENTS = [
  {
    title: "Instant delivery is live",
    body:
      "Codes are released within 1–5 minutes of payment verification from 8:00 AM to 12:00 MN. Orders placed outside those hours are processed first thing in the morning.",
    kind: "update",
    pinned: 1,
  },
  {
    title: "GCash & Maya only — no other payment channels",
    body:
      "HATSUKI accepts GCash and Maya transfers to our official numbers listed on the Payments page. We never ask for your OTP, PIN, Roblox password or 2FA code.",
    kind: "safety",
    pinned: 0,
  },
  {
    title: "Order tracking is now available",
    body:
      "Every order gets a reference number like HTK-2027-XXXXX. Use the Track Order page to check your status any time — no account needed.",
    kind: "feature",
    pinned: 0,
  },
];

export const SAMPLE_REVIEWS = [
  {
    name: "Mika R.",
    rating: 5,
    body:
      "Ordered 800 Robux at 9PM and the code arrived in about 3 minutes. Payment verification was quick and the reference number made tracking easy.",
    product: "800 Robux",
  },
  {
    name: "Jayson T.",
    rating: 5,
    body:
      "Legit store. Sent my GCash proof, got verified, code delivered in 2 minutes. Will order again for my little brother's account.",
    product: "200 Robux",
  },
  {
    name: "Alyanna C.",
    rating: 4,
    body:
      "Took around 10 minutes because it was peak hours, but the owner replied on Messenger and kept me updated. Code worked perfectly.",
    product: "100 Robux",
  },
  {
    name: "Kier V.",
    rating: 5,
    body: "Third order na, consistent pa rin. Cheaper than buying in-app and mas mabilis ang delivery. Salamat HATSUKI!",
    product: "1,000 Robux",
  },
];

export const FAQ_ITEMS: { q: string; a: string; category: string }[] = [
  {
    category: "Ordering",
    q: "How do I order Robux from HATSUKI?",
    a: "Choose a Robux package, fill in your Roblox username and contact details, then submit the order. You will get a reference number (for example HTK-2027-K3D9X) plus the GCash/Maya payment details. Send the exact amount, then upload your receipt or payment reference on the order page.",
  },
  {
    category: "Ordering",
    q: "Do I need to give my Roblox password?",
    a: "Never. We only need your Roblox username. Robux is delivered through a code or a game pass method that never requires your password, OTP or 2FA code. Anyone asking for those is not us.",
  },
  {
    category: "Delivery",
    q: "How fast is delivery?",
    a: "Most orders are delivered in 1–5 minutes after the store owner verifies your payment. During peak hours (6PM–11PM PHT) or high volume, verification can take up to 30 minutes. Your order page always shows the live status.",
  },
  {
    category: "Delivery",
    q: "What if I ordered while the store is closed?",
    a: "Your order stays in Pending Payment until you send the payment. Once paid it moves to Payment Verification, and the owner processes it as soon as the store reopens. Nothing is lost and the price you paid is locked in.",
  },
  {
    category: "Payment",
    q: "Which payment methods do you accept?",
    a: "GCash and Maya only. The official account name and number are shown on the Payments page and on your order page. We do not accept crypto, bank transfers or gift cards.",
  },
  {
    category: "Payment",
    q: "How does payment verification work?",
    a: "Payments are verified manually by the store owner. After you upload your receipt or enter the GCash/Maya reference number, your order moves to Payment Verification. The owner matches your transfer against the order amount, then moves it to Processing and delivers the code. No order is ever marked completed automatically.",
  },
  {
    category: "Payment",
    q: "I sent the wrong amount — what happens?",
    a: "Message support with your order reference. Short payments are either topped up or refunded, and overpayments are refunded for the difference. Refunds are processed through GCash/Maya within 24 hours of confirmation.",
  },
  {
    category: "Safety",
    q: "Is HATSUKI legit?",
    a: "Every order is tracked with a reference number, every payment is verified manually by the owner, and every completed transaction can be reviewed publicly. You can also check our announcements page for store updates and policy changes.",
  },
  {
    category: "Safety",
    q: "What are 'verified transaction proofs'?",
    a: "When a customer reviews an order that exists in our system and is marked completed, the review is flagged as a verified purchase. Screenshots of transaction proofs are uploaded by the store owner and never contain full account numbers.",
  },
  {
    category: "Support",
    q: "How do I contact support?",
    a: "Use the Contact page, reply through Messenger, or open an order and add a note. You can also tap 'Report a Problem' on any page to send a bug report with a screenshot — it goes straight to the owner's dashboard.",
  },
  {
    category: "Support",
    q: "Can I get a refund?",
    a: "Yes — if the code is not delivered or the code is invalid, you get a full refund to your GCash/Maya account within 24 hours of verification. Refund requests are reviewed individually and tracked on your order page.",
  },
  {
    category: "Account",
    q: "Do I need an account to order?",
    a: "No account needed. Orders are tied to your email address and the reference number we generate, so you can always track your purchase with just the reference.",
  },
];

export const ORDER_STEPS = [
  {
    title: "Pick your Robux package",
    body: "Browse the catalogue and tap Order Now on the package you want. Prices are fixed and shown up front in Philippine pesos.",
  },
  {
    title: "Send your details",
    body: "Enter your Roblox username, email and mobile number, then choose GCash or Maya. You immediately receive a reference number.",
  },
  {
    title: "Pay and upload proof",
    body: "Transfer the exact amount to the official GCash/Maya number, then upload a screenshot of the receipt or enter the reference number.",
  },
  {
    title: "Get your code",
    body: "The owner verifies your payment manually, moves the order to Processing, and delivers your Robux code. Track every step with your reference.",
  },
];
