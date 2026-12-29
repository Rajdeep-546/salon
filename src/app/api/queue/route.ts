import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, logAudit, STAFF_ROLES, verifyRequestUser } from "@/lib/auth";
import { broadcastEvent } from "@/lib/events";
import { getAdminDb } from "@/lib/firebase-admin";
import { generateOpaqueToken } from "@/lib/password";
import {
  getLiveStatusSummary,
  getPublicQueueBoard,
  getSalonSettings,
  getServices,
} from "@/lib/salon-logic";
import { getNowInTimezone } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(await getPublicQueueBoard());
}

const joinQueueSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your name").max(80),
  customerPhone: z.string().trim().min(8, "Please enter a valid mobile number").max(20),
  serviceIds: z.array(z.string().min(1)).min(1, "Select at least one service"),
  preferredStylistId: z.string().optional().nullable(),
  notes: z.string().trim().max(240).optional(),
  source: z.enum(["web", "walkin"]).optional(),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!checkRateLimit(`queue:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many queue requests. Wait a minute." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = joinQueueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
  }

  const input = parsed.data;
  const session = await verifyRequestUser(req);
  const isStaffWalkin = input.source === "walkin" && session && STAFF_ROLES.includes(session.role);

  const [settings, liveStatus, services] = await Promise.all([
    getSalonSettings(),
    getLiveStatusSummary(),
    getServices(),
  ]);
  const nowInfo = getNowInTimezone(settings.timezone);

  if (liveStatus.isQueuePaused && !isStaffWalkin) {
    return NextResponse.json(
      { error: liveStatus.queuePauseReason || "Virtual queue is temporarily paused." },
      { status: 409 }
    );
  }

  const chosen = services.filter((s) => input.serviceIds.includes(s.id));
  if (chosen.length === 0) {
    return NextResponse.json({ error: "Selected services not found." }, { status: 400 });
  }

  const totalDur = chosen.reduce((s, r) => s + r.durationMin, 0);
  const totalPrice = chosen.reduce((s, r) => s + r.priceInr, 0);
  const summary = chosen.map((s) => s.name).join(" + ");
  const db = getAdminDb();

  const entry = await db.runTransaction(async (tx) => {
    const qSnap = await tx.get(
      db.collection("queue_entries").where("queueDate", "==", nowInfo.dateStr)
    );
    let maxSeq = 20;
    for (const d of qSnap.docs) {
      maxSeq = Math.max(maxSeq, Number(d.data().tokenSeq || 20));
    }
    const nextSeq = maxSeq + 1;
    const tokenNumber = `A-${String(nextSeq).padStart(3, "0")}`;
    const accessToken = generateOpaqueToken(14);
    const id = crypto.randomUUID();

    tx.set(db.collection("queue_entries").doc(id), {
      queueDate: nowInfo.dateStr,
      tokenNumber,
      tokenSeq: nextSeq,
      accessToken,
      customerUserId: session?.id || null,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      serviceIds: input.serviceIds,
      serviceSummary: summary,
      preferredStylistId:
        input.preferredStylistId && input.preferredStylistId !== "any"
          ? input.preferredStylistId
          : null,
      assignedStylistId: null,
      assignedStylistName: null,
      estimatedDurationMin: totalDur,
      quotedPriceInr: totalPrice,
      status: isStaffWalkin ? "checked_in" : "waiting",
      checkedInAt: isStaffWalkin ? nowInfo.isoNow : null,
      startedAt: null,
      manualDelayMin: 0,
      notes: input.notes || "",
      createdAt: nowInfo.isoNow,
      updatedAt: nowInfo.isoNow,
    });

    return { id, tokenNumber, accessToken };
  });

  await logAudit({
    user: session,
    action: "queue.joined",
    entityType: "queue_entry",
    entityId: entry.id,
    details: { tokenNumber: entry.tokenNumber },
  });
  broadcastEvent("queue_updated", { tokenNumber: entry.tokenNumber });
  broadcastEvent("status_updated");

  return NextResponse.json(entry, { status: 201 });
}
