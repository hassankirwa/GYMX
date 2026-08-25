import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { pool } from "@workspace/db";

const COOKIE_NAME = "gymx_session";
const SESSION_DAYS = 14;
export type Admin = { id: number; email: string; name: string; role: string };
export type AuthedRequest = Request & { admin?: Admin };

export function hashPassword(password: string, salt = randomBytes(16).toString("hex")): string {
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expected] = stored.split(":");
  if (!salt || !expected) return false;
  const actual = scryptSync(password, salt, 64);
  const expectedBuffer = Buffer.from(expected, "hex");
  return expectedBuffer.length === actual.length && timingSafeEqual(actual, expectedBuffer);
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function readToken(req: Request): string | null {
  const cookies = req.headers.cookie?.split(";").map((item) => item.trim()) ?? [];
  const entry = cookies.find((item) => item.startsWith(`${COOKIE_NAME}=`));
  return entry ? decodeURIComponent(entry.slice(COOKIE_NAME.length + 1)) : null;
}

export async function createSession(admin: Admin, res: Response): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000);
  await pool.query("INSERT INTO gym_admin_sessions (token_hash, admin_id, expires_at) VALUES ($1, $2, $3)", [hashToken(token), admin.id, expiresAt]);
  res.cookie(COOKIE_NAME, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: SESSION_DAYS * 86400000, path: "/" });
}

export async function clearSession(req: Request, res: Response): Promise<void> {
  const token = readToken(req);
  if (token) await pool.query("DELETE FROM gym_admin_sessions WHERE token_hash = $1", [hashToken(token)]);
  res.clearCookie(COOKIE_NAME, { httpOnly: true, sameSite: "lax", path: "/" });
}

export async function getCurrentAdmin(req: Request): Promise<Admin | null> {
  const token = readToken(req);
  if (!token) return null;
  const result = await pool.query(
    "SELECT u.id, u.email, u.name, u.role FROM gym_admin_sessions s JOIN gym_admin_users u ON u.id = s.admin_id WHERE s.token_hash = $1 AND s.expires_at > NOW()",
    [hashToken(token)],
  );
  return result.rows[0] ?? null;
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const admin = await getCurrentAdmin(req);
  if (!admin) {
    res.status(401).json({ error: "Please sign in to continue." });
    return;
  }
  (req as AuthedRequest).admin = admin;
  next();
}

export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const admin = (req as AuthedRequest).admin;
    if (!admin || !roles.includes(admin.role)) {
      res.status(403).json({ error: "Your role does not have permission for that action." });
      return;
    }
    next();
  };
}