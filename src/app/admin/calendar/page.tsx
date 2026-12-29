import { AdminPortal } from "@/components/AdminPortal";

export const metadata = {
  title: "Admin — calendar",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPortal initialSection="calendar" />;
}
