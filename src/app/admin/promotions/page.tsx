import { AdminPortal } from "@/components/AdminPortal";

export const metadata = {
  title: "Admin — promotions",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminPortal initialSection="promotions" />;
}
