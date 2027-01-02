/** Shared domain types for the storefront + admin dashboard. */

export const ORDER_STATUSES = [
  "pending_payment",
  "payment_verification",
  "processing",
  "completed",
  "cancelled",
  "refund_requested",
  "refunded",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; tone: "warn" | "info" | "progress" | "success" | "danger" | "neutral"; help: string; step: number }
> = {
  pending_payment: {
    label: "Pending Payment",
    tone: "warn",
    help: "Order received. Waiting for your GCash / Maya transfer and proof of payment.",
    step: 1,
  },
  payment_verification: {
    label: "Payment Verification",
    tone: "info",
    help: "Proof received. The store owner is checking the transfer manually.",
    step: 2,
  },
  processing: {
    label: "Processing",
    tone: "progress",
    help: "Payment confirmed. Robux code is being prepared and delivered.",
    step: 3,
  },
  completed: {
    label: "Completed",
    tone: "success",
    help: "Delivered and confirmed by HATSUKI. Enjoy your Robux!",
    step: 4,
  },
  cancelled: { label: "Cancelled", tone: "danger", help: "This order was cancelled. No payment was taken.", step: 0 },
  refund_requested: {
    label: "Refund Requested",
    tone: "warn",
    help: "A refund request is under review by the store owner.",
    step: 2,
  },
  refunded: { label: "Refunded", tone: "neutral", help: "Payment was returned to the customer.", step: 0 },
};

export const PAYMENT_METHODS = ["gcash", "maya"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  gcash: "GCash",
  maya: "Maya",
};

export interface Product {
  id: string;
  slug: string;
  name: string;
  robux: number;
  price: number; // centavos
  compare_price: number | null;
  description: string | null;
  badge: string | null;
  delivery_time: string | null;
  image: string | null;
  active: number;
  featured: number;
  sort_order: number;
  created_at: number;
  updated_at: number;
}

export interface OrderEvent {
  id: string;
  order_id: string;
  status: OrderStatus;
  note: string | null;
  actor: string;
  created_at: number;
}

export interface OrderRow {
  id: string;
  ref: string;
  customer_name: string;
  roblox_username: string;
  email: string;
  phone: string | null;
  product_id: string | null;
  product_name: string;
  robux: number;
  quantity: number;
  amount: number;
  payment_method: PaymentMethod;
  payment_ref: string | null;
  payer_name: string | null;
  notes: string | null;
  status: OrderStatus;
  admin_notes: string | null;
  delivered_code: string | null;
  delivered_at: number | null;
  cancelled_reason: string | null;
  refunded_amount: number | null;
  is_demo: number;
  ip: string | null;
  user_agent: string | null;
  created_at: number;
  updated_at: number;
  completed_at: number | null;
}

export interface PublicOrder {
  ref: string;
  customer_name: string;
  roblox_username: string;
  product_name: string;
  robux: number;
  quantity: number;
  amount: number;
  payment_method: PaymentMethod;
  status: OrderStatus;
  payment_ref: string | null;
  delivered_code: string | null;
  created_at: number;
  updated_at: number;
  events: { status: OrderStatus; note: string | null; created_at: number; actor: string }[];
  has_proof: boolean;
}

export interface ReviewRow {
  id: string;
  customer_name: string;
  rating: number;
  body: string;
  product_name: string | null;
  order_ref: string | null;
  verified: number;
  status: "pending" | "published" | "hidden";
  proof_file_id: string | null;
  admin_reply: string | null;
  created_at: number;
  published_at: number | null;
}

export interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  kind: string;
  pinned: number;
  published: number;
  created_at: number;
  published_at: number | null;
}

export interface MessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  body: string;
  order_ref: string | null;
  is_demo: number;
  status: string;
  reply_body: string | null;
  replied_at: number | null;
  created_at: number;
  read_at: number | null;
}

export interface BugReportRow {
  id: string;
  ref: string;
  description: string;
  page: string | null;
  device_type: string | null;
  contact: string | null;
  screenshot_file_id: string | null;
  user_agent: string | null;
  severity: string;
  status: string;
  admin_notes: string | null;
  is_demo: number;
  created_at: number;
  resolved_at: number | null;
}

export interface SiteContent {
  brand_name: string;
  tagline: string;
  hero_title: string;
  hero_subtitle: string;
  hero_badge: string;
  support_email: string;
  support_phone: string;
  facebook_url: string;
  messenger_url: string;
  gcash_name: string;
  gcash_number: string;
  maya_name: string;
  maya_number: string;
  delivery_note: string;
  payment_note: string;
  hours: string;
  announcement_bar: string;
  announcement_active: boolean;
  trust_note: string;
  refund_policy_summary: string;
  [key: string]: string | boolean;
}

export interface SiteData {
  products: Product[];
  reviews: ReviewRow[];
  announcements: AnnouncementRow[];
  content: SiteContent;
  stats: {
    ordersDelivered: number;
    robuxDelivered: number;
    reviewsCount: number;
    averageRating: number;
  };
}

export interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  verificationOrders: number;
  processingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  refundRequested: number;
  refundedOrders: number;
  grossRevenue: number;
  confirmedRevenue: number;
  todayOrders: number;
  todayRevenue: number;
  unreadMessages: number;
  openBugReports: number;
  pendingReviews: number;
  unreadNotifications: number;
  errorCount24h: number;
  customers: number;
}
