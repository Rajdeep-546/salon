import { AdminPortal } from "@/components/AdminPortal";

export const metadata = {
  title: "Admin — services",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPortal initialSection="services" />;
}
