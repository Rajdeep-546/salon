import { AdminPortal } from "@/components/AdminPortal";

export const metadata = {
  title: "Admin — payments",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPortal initialSection="payments" />;
}
