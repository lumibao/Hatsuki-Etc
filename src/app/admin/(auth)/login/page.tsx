import { LoginClient } from "@/components/admin/login-client";
import { adminCount } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Administrator sign-in · HATSUKI",
  robots: { index: false, follow: false },
};

export default function Page() {
  const hasAdmin = adminCount() > 0;
  return <LoginClient hasAdmin={hasAdmin} />;
}
