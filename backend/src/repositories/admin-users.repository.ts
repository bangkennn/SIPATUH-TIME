import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { dbPool } from "@/lib/db";
import type { CreateUserInput, UpdateUserInput } from "@/schemas/admin.schema";

export interface UserRoleItemDto {
  id: number;
  code: string;
  name: string;
  defaultRoute: string;
  isPrimary: boolean;
}

export interface AdminUserDto {
  id: number;
  nidn: string | null;
  username: string;
  fullName: string;
  email: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  groups: UserRoleItemDto[];
}

interface AdminUserRow extends RowDataPacket {
  id: number;
  nidn: string | null;
  username: string;
  full_name: string;
  email: string | null;
  is_active: number;
  last_login_at: Date | string | null;
  created_at: Date | string;
}

interface UserRoleJoinRow extends RowDataPacket {
  user_id: number;
  role_id: number;
  code: string;
  name: string;
  default_route: string;
  is_primary: number;
}

interface RoleCodeRow extends RowDataPacket {
  id: number;
  code: string;
}

function toIsoOrNull(value: Date | string | null): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : String(value);
}

async function attachRolesToUsers(
  userRows: AdminUserRow[]
): Promise<AdminUserDto[]> {
  if (userRows.length === 0) return [];

  const userIds = userRows.map((u) => u.id);
  const placeholders = userIds.map(() => "?").join(", ");

  const [roleRows] = await dbPool.execute<UserRoleJoinRow[]>(
    `SELECT
       ur.user_id,
       r.id AS role_id,
       r.code,
       r.name,
       r.default_route,
       ur.is_primary
     FROM user_roles ur
     INNER JOIN roles r ON r.id = ur.role_id
     WHERE ur.user_id IN (${placeholders})
     ORDER BY ur.is_primary DESC, r.id ASC`,
    userIds
  );

  const rolesByUser = new Map<number, UserRoleItemDto[]>();
  for (const row of roleRows) {
    const list = rolesByUser.get(row.user_id) ?? [];
    list.push({
      id: row.role_id,
      code: row.code,
      name: row.name,
      defaultRoute: row.default_route,
      isPrimary: row.is_primary === 1,
    });
    rolesByUser.set(row.user_id, list);
  }

  return userRows.map((row) => ({
    id: row.id,
    nidn: row.nidn,
    username: row.username,
    fullName: row.full_name,
    email: row.email,
    isActive: row.is_active === 1,
    lastLoginAt: toIsoOrNull(row.last_login_at),
    createdAt: toIsoOrNull(row.created_at) ?? "",
    groups: rolesByUser.get(row.id) ?? [],
  }));
}

export async function listAdminUsers(options?: {
  status?: "active" | "inactive" | "all";
  search?: string;
}): Promise<AdminUserDto[]> {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (options?.status === "active") {
    conditions.push("u.is_active = 1");
  } else if (options?.status === "inactive") {
    conditions.push("u.is_active = 0");
  }

  if (options?.search && options.search.trim().length > 0) {
    const keyword = `%${options.search.trim()}%`;
    conditions.push(
      "(u.username LIKE ? OR u.full_name LIKE ? OR u.nidn LIKE ? OR u.email LIKE ?)"
    );
    params.push(keyword, keyword, keyword, keyword);
  }

  const whereSql =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await dbPool.execute<AdminUserRow[]>(
    `SELECT
       u.id,
       u.nidn,
       u.username,
       u.full_name,
       u.email,
       u.is_active,
       u.last_login_at,
       u.created_at
     FROM users u
     ${whereSql}
     ORDER BY u.id DESC
     LIMIT 200`,
    params
  );

  return attachRolesToUsers(rows);
}

export async function findAdminUserById(
  id: number
): Promise<AdminUserDto | null> {
  const [rows] = await dbPool.execute<AdminUserRow[]>(
    `SELECT
       u.id,
       u.nidn,
       u.username,
       u.full_name,
       u.email,
       u.is_active,
       u.last_login_at,
       u.created_at
     FROM users u
     WHERE u.id = ?
     LIMIT 1`,
    [id]
  );

  const users = await attachRolesToUsers(rows);
  return users[0] ?? null;
}

export async function findValidRoleCodesByIds(
  groupIds: number[]
): Promise<RoleCodeRow[]> {
  const uniqueIds = Array.from(new Set(groupIds));
  if (uniqueIds.length === 0) return [];
  const placeholders = uniqueIds.map(() => "?").join(", ");
  const [rows] = await dbPool.execute<RoleCodeRow[]>(
    `SELECT id, code FROM roles WHERE id IN (${placeholders})`,
    uniqueIds
  );
  return rows;
}

export async function createAdminUser(
  input: CreateUserInput,
  passwordHash: string
): Promise<AdminUserDto> {
  const uniqueGroupIds = Array.from(new Set(input.groupIds));
  const primaryId =
    input.primaryGroupId && uniqueGroupIds.includes(input.primaryGroupId)
      ? input.primaryGroupId
      : uniqueGroupIds[0];

  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();

    const [insertResult] = await conn.execute<ResultSetHeader>(
      `INSERT INTO users (nidn, username, full_name, email, password_hash, is_active)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        input.nidn,
        input.username,
        input.fullName,
        input.email,
        passwordHash,
        input.isActive ? 1 : 0,
      ]
    );

    const newUserId = insertResult.insertId;

    for (const roleId of uniqueGroupIds) {
      await conn.execute(
        `INSERT INTO user_roles (user_id, role_id, is_primary)
         VALUES (?, ?, ?)`,
        [newUserId, roleId, roleId === primaryId ? 1 : 0]
      );
    }

    await conn.commit();
    const created = await findAdminUserById(newUserId);
    if (!created) {
      throw new Error("Gagal membaca akun yang baru dibuat.");
    }
    return created;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateAdminUser(
  id: number,
  input: UpdateUserInput,
  options?: { bumpTokenVersion?: boolean }
): Promise<AdminUserDto | null> {
  const uniqueGroupIds = Array.from(new Set(input.groupIds));
  const primaryId =
    input.primaryGroupId && uniqueGroupIds.includes(input.primaryGroupId)
      ? input.primaryGroupId
      : uniqueGroupIds[0];
  const shouldBumpVersion = options?.bumpTokenVersion !== false;

  const conn = await dbPool.getConnection();
  try {
    await conn.beginTransaction();

    const updateSql = shouldBumpVersion
      ? `UPDATE users
         SET nidn = ?, username = ?, full_name = ?, email = ?, is_active = ?, token_version = token_version + 1
         WHERE id = ?`
      : `UPDATE users
         SET nidn = ?, username = ?, full_name = ?, email = ?, is_active = ?
         WHERE id = ?`;

    const [updateResult] = await conn.execute<ResultSetHeader>(updateSql, [
      input.nidn,
      input.username,
      input.fullName,
      input.email,
      input.isActive ? 1 : 0,
      id,
    ]);

    if (updateResult.affectedRows === 0) {
      await conn.rollback();
      return null;
    }

    await conn.execute("DELETE FROM user_roles WHERE user_id = ?", [id]);

    for (const roleId of uniqueGroupIds) {
      await conn.execute(
        `INSERT INTO user_roles (user_id, role_id, is_primary)
         VALUES (?, ?, ?)`,
        [id, roleId, roleId === primaryId ? 1 : 0]
      );
    }

    await conn.commit();
    return findAdminUserById(id);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateAdminUserPassword(
  id: number,
  passwordHash: string
): Promise<boolean> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    "UPDATE users SET password_hash = ?, token_version = token_version + 1 WHERE id = ?",
    [passwordHash, id]
  );
  return result.affectedRows > 0;
}

export async function deleteAdminUser(id: number): Promise<boolean> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    "DELETE FROM users WHERE id = ?",
    [id]
  );
  return result.affectedRows > 0;
}
