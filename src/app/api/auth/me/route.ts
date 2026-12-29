import { NextRequest, NextResponse } from "next/server";
import { verifyRequestUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await verifyRequestUser(req);
  return NextResponse.json({ user });
}
