import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { ADMIN_EMAIL, getAdminAuth, getAdminDb } from "./firebase-admin";
import type { SessionUser, UserRole } from "./types";

export const STAFF_ROLES: UserRole[] = [
  "super_admin",
  "manager",
  "receptionist",
  "stylist",
];

export const ADMIN_ROLES: UserRole[] = ["super_admin", "manager"];

export async function verifyRequestUser(
  req?: Request | NextRequest
): Promise<SessionUser | null> {
  if (!req) return null;
  const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    const email = (decoded.email || "").toLowerCase();
    const isAdminEmail =
      email === ADMIN_EMAIL.toLowerCase() && decoded.email_verified === true;

    const db = getAdminDb();
    const userRef = db.collection("users").doc(decoded.uid);
    const snap = await userRef.get();

    const nowIso = new Date().toISOString();
    let role: UserRole = isAdminEmail ? "super_admin" : "customer";
    let phone: string | null = null;
    let fullName = decoded.name || email.split("@")[0] || "Guest";

    if (snap.exists) {
      const data = snap.data() || {};
      if (isAdminEmail) {
        role = "super_admin";
      } else if (data.role === "customer") {
        role = "customer";
      }
      if (typeof data.phone === "string") phone = data.phone;
      if (typeof data.displayName === "string" && data.displayName.trim()) {
        fullName = data.displayName;
      }
    } else {
      await db.runTransaction(async (tx) => {
        const currentUserSnap = await tx.get(userRef);
        if (currentUserSnap.exists) return;
        const welcomeTxRef = db.collection("loyalty_transactions").doc(`welcome_${decoded.uid}`);
        const welcomeSnap = await tx.get(welcomeTxRef);
        const alreadyRewarded = welcomeSnap.exists;

        tx.set(userRef, {
          uid: decoded.uid,
          displayName: fullName,
          email: decoded.email || "",
          phone: "",
          role: isAdminEmail ? "super_admin" : "customer",
          loyaltyPoints: alreadyRewarded ? 0 : 50,
          notifyWhatsapp: true,
          notifyEmail: true,
          createdAt: nowIso,
          updatedAt: nowIso,
        });

        if (!alreadyRewarded) {
          tx.set(welcomeTxRef, {
            userId: decoded.uid,
            pointsDelta: 50,
            reason: "Welcome membership reward",
            createdAt: nowIso,
          });
          tx.set(db.collection("notifications").doc(`welcome_${decoded.uid}`), {
            userId: decoded.uid,
            channel: "in_app",
            title: "Welcome to MAISON STUDIO",
            body: "Your Google account is connected with 50 welcome loyalty points.",
            isRead: false,
            createdAt: nowIso,
          });
        }
      });
    }

    return {
      id: decoded.uid,
      email: decoded.email || "",
      fullName,
      phone,
      role,
      staffId: null,
    };
  } catch (err) {
    console.warn("verifyIdToken failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

export async function requireRole(
  req: Request | NextRequest,
  allowed: UserRole[]
): Promise<SessionUser> {
  const user = await verifyRequestUser(req);
  if (!user) throw new Error("UNAUTHORIZED");
  if (!allowed.includes(user.role)) throw new Error("FORBIDDEN");
  return user;
}

export async function logAudit(params: {
  user: SessionUser | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
}) {
  try {
    const db = getAdminDb();
    await db.collection("audit_logs").doc(crypto.randomUUID()).set({
      actorId: params.user?.id ?? null,
      actorEmail: params.user?.email ?? "anonymous",
      actorRole: params.user?.role ?? "guest",
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: params.details ?? {},
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.warn("Audit log write skipped:", err instanceof Error ? err.message : err);
  }
}

// Simple in-memory rate limiter for public mutation endpoints
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(key: string, maxRequests = 25, windowMs = 60_000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) return false;
  bucket.count += 1;
  return true;
}
