import { NextResponse } from "next/server";
import { getLiveStatusSummary, getSalonConfigDoc } from "@/lib/salon-logic";

export const dynamic = "force-dynamic";

export async function GET() {
  const [status, cfg] = await Promise.all([
    getLiveStatusSummary(),
    getSalonConfigDoc(),
  ]);
  return NextResponse.json({
    status,
    settings: cfg,
    hours: cfg.businessHours,
    holidays: cfg.holidays,
    faqs: cfg.faqs,
  });
}
