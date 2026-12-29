import { NextResponse } from "next/server";
import {
  getActivePromotions,
  getCategories,
  getGalleryItems,
  getPublishedReviews,
  getServices,
  getStylists,
} from "@/lib/salon-logic";

export const dynamic = "force-dynamic";

export async function GET() {
  const [categories, services, stylists, gallery, reviews, promotions] =
    await Promise.all([
      getCategories(),
      getServices(),
      getStylists(),
      getGalleryItems(),
      getPublishedReviews(),
      getActivePromotions(),
    ]);

  return NextResponse.json({
    categories,
    services,
    stylists,
    gallery,
    reviews,
    promotions,
  });
}
