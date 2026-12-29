import { AdminPortal } from "@/components/AdminPortal";

export const metadata = {
  title: "Admin — audit-logs",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPortal initialSection="audit-logs" />;
}
