import { NextRequest, NextResponse } from "next/server";
import { ADMIN_ROLES, requireRole } from "@/lib/auth";
import { getAdminDb } from "@/lib/firebase-admin";

export async function GET(req: NextRequest) {
  try {
    await requireRole(req, ADMIN_ROLES);
  } catch (err) {
    const code = err instanceof Error && err.message === "FORBIDDEN" ? 403 : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status: code });
  }

  const snap = await getAdminDb().collection("payments").get();
  const escape = (v: unknown) => `"${String(v ?? "").replaceAll('"', '""')}"`;
  const csv = [
    ["Paid At", "Customer", "Amount (INR)", "Method", "Status", "Reference"].join(","),
    ...snap.docs.map((d) => {
      const r = d.data();
      return [r.paidAt, r.customerName, r.amountInr, r.method, r.status, r.reference]
        .map(escape)
        .join(",");
    }),
  ].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="maison-studio-revenue-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
