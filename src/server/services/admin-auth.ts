import "server-only";
import { cache } from "react";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/server/db/prisma";
import { adminBootstrap, isProduction } from "@/server/env";
import { randomToken, sha256 } from "@/server/security/crypto";
import { rateLimit, retryMessage } from "@/server/security/rate-limit";
import { clientIpHash, userAgent } from "@/server/security/request";
import { audit } from "@/server/services/audit";

const COOKIE = isProduction ? "__Host-gala_admin" : "gala_admin";
const SESSION_HOURS = 12;
const BCRYPT_COST = 12;
// Compared against when the username does not exist, so both paths take the same time.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hash(randomToken(), BCRYPT_COST));

export type AdminIdentity = { id: string; username: string; sessionId: string };

export const PASSWORD_MIN_LENGTH = 10;

async function ensureBootstrapAdmin(): Promise<void> {
  if ((await prisma.adminUser.count()) > 0) return;
  const { username, password } = adminBootstrap();
  if (!password) throw new Error("Aucun administrateur : définis ADMIN_INITIAL_PASSWORD pour créer le premier compte");
  await prisma.adminUser.upsert({
    where: { username },
    update: {},
    create: { username, passwordHash: await bcrypt.hash(password, BCRYPT_COST) },
  });
}

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function login(usernameInput: string, password: string): Promise<LoginResult> {
  const ipHash = await clientIpHash();
  const username = usernameInput.trim().toLowerCase();

  const byIp = await rateLimit(`login:ip:${ipHash}`, 10, 15 * 60);
  if (!byIp.ok) return { ok: false, error: retryMessage(byIp.retryAfterSeconds) };
  const byUser = await rateLimit(`login:user:${username}`, 5, 15 * 60);
  if (!byUser.ok) return { ok: false, error: retryMessage(byUser.retryAfterSeconds) };

  await ensureBootstrapAdmin();
  const admin = await prisma.adminUser.findUnique({ where: { username } });
  const valid = await bcrypt.compare(password, admin?.passwordHash ?? (await getDummyHash()));

  if (!admin || !valid) {
    await audit(admin?.id ?? null, "admin.login_failed", { username: username.slice(0, 40) });
    return { ok: false, error: "Identifiant ou mot de passe incorrect." };
  }

  await createSession(admin.id);
  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await audit(admin.id, "admin.login");
  return { ok: true };
}

async function createSession(adminId: string): Promise<void> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3600_000);
  await prisma.adminSession.create({
    data: { adminId, tokenHash: sha256(token), expiresAt, userAgent: await userAgent() },
  });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
  await prisma.adminSession.deleteMany({ where: { expiresAt: { lt: new Date() } } });
}

/** Deduplicated per request; returns null when the visitor is not an authenticated admin. */
export const getAdmin = cache(async (): Promise<AdminIdentity | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  // Expiry is compared with the current time: always a request-time computation.
  await connection();

  const session = await prisma.adminSession.findUnique({
    where: { tokenHash: sha256(token) },
    select: { id: true, expiresAt: true, lastSeenAt: true, admin: { select: { id: true, username: true } } },
  });
  if (!session || session.expiresAt <= new Date()) return null;

  if (Date.now() - session.lastSeenAt.getTime() > 5 * 60_000) {
    await prisma.adminSession.update({ where: { id: session.id }, data: { lastSeenAt: new Date() } });
  }
  return { id: session.admin.id, username: session.admin.username, sessionId: session.id };
});

export class UnauthorizedError extends Error {
  constructor() {
    super("Session administrateur requise");
  }
}

/** Call at the top of every admin Server Action and Route Handler: the UI hiding a button proves nothing. */
export async function requireAdmin(): Promise<AdminIdentity> {
  const admin = await getAdmin();
  if (!admin) throw new UnauthorizedError();
  return admin;
}

/** For admin pages: sends visitors without a valid session to the login page. */
export async function requireAdminPage(): Promise<AdminIdentity> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function logout(): Promise<void> {
  const admin = await getAdmin();
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await prisma.adminSession.deleteMany({ where: { tokenHash: sha256(token) } });
  store.delete(COOKIE);
  if (admin) await audit(admin.id, "admin.logout");
}

/** Re-authentication before an irreversible action (vote reset). */
export async function verifyAdminPassword(admin: AdminIdentity, password: string): Promise<LoginResult> {
  const limited = await rateLimit(`reauth:${admin.id}`, 5, 15 * 60);
  if (!limited.ok) return { ok: false, error: retryMessage(limited.retryAfterSeconds) };
  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(password, user.passwordHash))) return { ok: false, error: "Mot de passe incorrect." };
  return { ok: true };
}

export async function changePassword(
  admin: AdminIdentity,
  current: string,
  next: string,
): Promise<LoginResult> {
  const limited = await rateLimit(`password:${admin.id}`, 5, 15 * 60);
  if (!limited.ok) return { ok: false, error: retryMessage(limited.retryAfterSeconds) };

  const user = await prisma.adminUser.findUniqueOrThrow({ where: { id: admin.id } });
  if (!(await bcrypt.compare(current, user.passwordHash))) {
    return { ok: false, error: "Le mot de passe actuel est incorrect." };
  }
  if (next.length < PASSWORD_MIN_LENGTH) {
    return { ok: false, error: `Le nouveau mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.` };
  }
  if (next === current) return { ok: false, error: "Le nouveau mot de passe doit être différent de l'actuel." };

  await prisma.$transaction([
    prisma.adminUser.update({
      where: { id: admin.id },
      data: { passwordHash: await bcrypt.hash(next, BCRYPT_COST), passwordChangedAt: new Date() },
    }),
    // Any other device that was logged in loses access immediately.
    prisma.adminSession.deleteMany({ where: { adminId: admin.id, id: { not: admin.sessionId } } }),
  ]);
  await audit(admin.id, "admin.password_changed");
  return { ok: true };
}
