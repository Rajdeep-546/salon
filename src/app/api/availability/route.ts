import { NextRequest, NextResponse } from "next/server";
import {
  calculateTimeSlots,
  getBusinessHoursFromConfig,
  getSalonConfigDoc,
  getServices,
} from "@/lib/salon-logic";
import { addDaysToDate, getNowInTimezone } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const cfg = await getSalonConfigDoc();
  const nowInfo = getNowInTimezone(cfg.timezone);

  const mode = sp.get("mode");
  if (mode === "calendar") {
    const days: Array<{
      date: string;
      status: "available" | "closed" | "holiday" | "full";
      holidayLabel: string | null;
      openSlots: number;
    }> = [];
    // Sample next 21 days efficiently
    for (let i = 0; i < Math.min(21, cfg.advanceBookingDays); i++) {
      const date = addDaysToDate(nowInfo.dateStr, i);
      const bh = getBusinessHoursFromConfig(cfg, date);
      if (bh.holidayLabel) {
        days.push({ date, status: "holiday", holidayLabel: bh.holidayLabel, openSlots: 0 });
      } else if (!bh.isOpen) {
        days.push({ date, status: "closed", holidayLabel: null, openSlots: 0 });
      } else {
        days.push({ date, status: "available", holidayLabel: null, openSlots: 12 });
      }
    }
    return NextResponse.json({ today: nowInfo.dateStr, days });
  }

  const dateStr = sp.get("date") || nowInfo.dateStr;
  const stylistId = sp.get("stylistId") || "any";
  const serviceIdsParam = sp.get("serviceIds") || "";
  const serviceIds = serviceIdsParam.split(",").map((s) => s.trim()).filter(Boolean);

  const allServices = await getServices();
  const selected = allServices.filter((s) => serviceIds.includes(s.id));
  const totalDurationMin = selected.reduce((acc, s) => acc + s.durationMin, 0) || 30;
  const maxBuffer = selected.reduce((acc, s) => Math.max(acc, s.cleanupBufferMin), 5) || 10;

  let eligibleStaffIds: string[] | undefined = undefined;
  if (selected.length > 0 && stylistId === "any") {
    const sets = selected.map((s) => new Set(s.eligibleStaffIds));
    const intersection = [...sets[0]].filter((id) => sets.every((st) => st.has(id)));
    eligibleStaffIds =
      intersection.length > 0
        ? intersection
        : [...new Set(selected.flatMap((s) => s.eligibleStaffIds))];
  }

  const hours = getBusinessHoursFromConfig(cfg, dateStr);
  const slots = await calculateTimeSlots({
    dateStr,
    totalDurationMin,
    bufferMin: maxBuffer,
    stylistId,
    eligibleStaffIds,
  });

  return NextResponse.json({ date: dateStr, hours, totalDurationMin, bufferMin: maxBuffer, slots });
}
