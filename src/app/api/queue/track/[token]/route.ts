import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { broadcastEvent } from "@/lib/events";
import { getAdminDb } from "@/lib/firebase-admin";
import { ensureSeeded } from "@/lib/firestore-seed";
import { getLiveStatusSummary, getSalonSettings } from "@/lib/salon-logic";
import { formatTime12h, getNowInTimezone, minutesToTime } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  await ensureSeeded();
  const { token } = await context.params;
  const db = getAdminDb();
  const [settings, live] = await Promise.all([
    getSalonSettings(),
    getLiveStatusSummary(),
  ]);
  const nowInfo = getNowInTimezone(settings.timezone);

  const qSnap = await db
    .collection("queue_entries")
    .where("accessToken", "==", token)
    .limit(1)
    .get();
  if (qSnap.empty) {
    return NextResponse.json({ error: "Queue token not found" }, { status: 404 });
  }

  const doc = qSnap.docs[0];
  const row = doc.data();
  const seq = Number(row.tokenSeq || 0);
  const status = String(row.status);

  const sameDaySnap = await db
    .collection("queue_entries")
    .where("queueDate", "==", String(row.queueDate))
    .get();

  let waitSum = 0;
  let waitingAheadCount = 0;
  for (const d of sameDaySnap.docs) {
    const a = d.data();
    const st = String(a.status);
    if (Number(a.tokenSeq || 0) >= seq) continue;
    if (!["in_service", "called", "checked_in", "waiting"].includes(st)) continue;
    const dur = Number(a.estimatedDurationMin || 30) + Number(a.manualDelayMin || 0);
    if (st === "in_service") {
      const elapsed = a.startedAt
        ? Math.max(0, (Date.now() - new Date(String(a.startedAt)).getTime()) / 60000)
        : dur * 0.4;
      waitSum += Math.max(5, dur - elapsed);
    } else {
      waitingAheadCount += 1;
      waitSum += dur;
    }
  }

  const activeStylists = Math.max(1, live.totalActiveStylists - 1);
  const estWaitMin =
    status === "in_service" || status === "called"
      ? 0
      : Math.max(0, Math.round(waitSum / activeStylists / 5) * 5);
  const estWaitMax = status === "in_service" || status === "called" ? 0 : estWaitMin + 10;
  const estServiceMin = nowInfo.minutesNow + estWaitMin;
  const leaveByMin = Math.max(nowInfo.minutesNow, estServiceMin - 10);

  const progress =
    status === "completed"
      ? 100
      : status === "in_service"
      ? 85
      : status === "called"
      ? 75
      : Math.max(15, 70 - waitingAheadCount * 15);

  return NextResponse.json({
    ticket: {
      id: doc.id,
      tokenNumber: String(row.tokenNumber),
      accessToken: String(row.accessToken),
      customerName: String(row.customerName),
      serviceSummary: String(row.serviceSummary),
      assignedStylistName: row.assignedStylistName ? String(row.assignedStylistName) : null,
      preferredStylistName: null,
      estimatedDurationMin: Number(row.estimatedDurationMin || 30),
      quotedPriceInr: Number(row.quotedPriceInr || 0),
      status,
      checkedIn: Boolean(row.checkedInAt),
      manualDelayMin: Number(row.manualDelayMin || 0),
      customersAhead: waitingAheadCount,
      estimatedWaitMin: estWaitMin,
      estimatedWaitMax: estWaitMax,
      estimatedServiceTime: formatTime12h(minutesToTime(estServiceMin)),
      leaveByTime: formatTime12h(minutesToTime(leaveByMin)),
      progressPercent: progress,
      updatedAt: nowInfo.isoNow,
    },
    salon: {
      brandName: settings.brandName,
      address: settings.address,
      phone: settings.phone,
      mapsUrl: settings.mapsUrl,
    },
    liveStatus: live,
  });
}

const patchSchema = z.object({ action: z.enum(["check_in", "leave"]) });

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Invalid action" }, { status: 400 });

  const db = getAdminDb();
  const qSnap = await db
    .collection("queue_entries")
    .where("accessToken", "==", token)
    .limit(1)
    .get();
  if (qSnap.empty) return NextResponse.json({ error: "Queue ticket not found" }, { status: 404 });

  const docRef = qSnap.docs[0].ref;
  const nowIso = new Date().toISOString();
  if (parsed.data.action === "check_in") {
    await docRef.update({ status: "checked_in", checkedInAt: nowIso, updatedAt: nowIso });
  } else {
    await docRef.update({ status: "left", updatedAt: nowIso });
  }
  broadcastEvent("queue_updated");
  broadcastEvent("status_updated");
  return NextResponse.json({ ok: true });
}
