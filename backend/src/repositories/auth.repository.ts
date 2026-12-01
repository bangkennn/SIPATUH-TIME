import type { RowDataPacket } from "mysql2/promise";
import { dbPool } from "@/lib/db";
import type { RoleGroup } from "@/lib/jwt";

export interface UserRecord {
  id: number;
  nidn: string | null;
  username: string;
  fullName: string;
  email: string | null;
  passwordHash: string;
  isActive: boolean;
  tokenVersion: number;
}

export interface UserSessionState {
  id: number;
  nidn: string | null;
  username: string;
  fullName: string;
  email: string | null;
  isActive: boolean;
  tokenVersion: number;
}

interface UserRow extends RowDataPacket {
  id: number;
  nidn: string | null;
  username: string;
  full_name: string;
  email: string | null;
  password_hash: string;
  is_active: number;
  token_version: number;
}

interface UserSessionRow extends RowDataPacket {
  id: number;
  nidn: string | null;
  username: string;
  full_name: string;
  email: string | null;
  is_active: number;
  token_version: number;
}

interface RoleRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  default_route: string;
  is_primary: number;
}

export async function findUserByIdentifier(
  identifier: string
): Promise<UserRecord | null> {
  const [rows] = await dbPool.execute<UserRow[]>(
    `SELECT id, nidn, username, full_name, email, password_hash, is_active, token_version
     FROM users
     WHERE username = ? OR nidn = ?
     LIMIT 1`,
    [identifier, identifier]
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    nidn: row.nidn,
    username: row.username,
    fullName: row.full_name,
    email: row.email,
    passwordHash: row.password_hash,
    isActive: row.is_active === 1,
    tokenVersion: Number(row.token_version || 1),
  };
}

export async function findUserSessionStateById(
  userId: number
): Promise<UserSessionState | null> {
  const [rows] = await dbPool.execute<UserSessionRow[]>(
    `SELECT id, nidn, username, full_name, email, is_active, token_version
     FROM users
     WHERE id = ?
     LIMIT 1`,
    [userId]
  );

  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    nidn: row.nidn,
    username: row.username,
    fullName: row.full_name,
    email: row.email,
    isActive: row.is_active === 1,
    tokenVersion: Number(row.token_version || 1),
  };
}

export async function findActiveRolesByUserId(
  userId: number
): Promise<RoleGroup[]> {
  const [rows] = await dbPool.execute<RoleRow[]>(
    `SELECT r.id, r.code, r.name, r.default_route, ur.is_primary
     FROM user_roles ur
     INNER JOIN roles r ON r.id = ur.role_id
     WHERE ur.user_id = ? AND r.is_active = 1
     ORDER BY ur.is_primary DESC, r.id ASC`,
    [userId]
  );

  return rows.map((row) => ({
    id: row.id,
    code: row.code,
    name: row.name,
    defaultRoute:
      row.default_route &&
      row.default_route.startsWith("/") &&
      !row.default_route.startsWith("//")
        ? row.default_route
        : "/dashboard",
    isPrimary: row.is_primary === 1,
  }));
}

export async function updateLastLoginAt(userId: number): Promise<void> {
  await dbPool.execute("UPDATE users SET last_login_at = NOW() WHERE id = ?", [
    userId,
  ]);
}

export async function incrementUserTokenVersion(userId: number): Promise<void> {
  await dbPool.execute(
    "UPDATE users SET token_version = token_version + 1 WHERE id = ?",
    [userId]
  );
}
