import type { ResultSetHeader, RowDataPacket } from "mysql2/promise";
import { dbPool } from "@/lib/db";
import type { GroupPayloadInput } from "@/schemas/admin.schema";

export interface AdminGroupDto {
  id: number;
  code: string;
  name: string;
  defaultRoute: string;
  description: string | null;
  isActive: boolean;
  userCount: number;
  createdAt: string;
  updatedAt: string;
}

interface AdminGroupRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  default_route: string;
  description: string | null;
  is_active: number;
  user_count: number;
  created_at: Date | string;
  updated_at: Date | string;
}

function mapGroupRow(row: AdminGroupRow): AdminGroupDto {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    defaultRoute: row.default_route,
    description: row.description,
    isActive: row.is_active === 1,
    userCount: Number(row.user_count || 0),
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export async function listAdminGroups(options?: {
  search?: string;
  onlyActive?: boolean;
}): Promise<AdminGroupDto[]> {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (options?.onlyActive) {
    conditions.push("r.is_active = 1");
  }

  if (options?.search && options.search.trim().length > 0) {
    const keyword = `%${options.search.trim()}%`;
    conditions.push(
      "(r.code LIKE ? OR r.name LIKE ? OR r.default_route LIKE ?)"
    );
    params.push(keyword, keyword, keyword);
  }

  const whereSql =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [rows] = await dbPool.execute<AdminGroupRow[]>(
    `SELECT
       r.id,
       r.code,
       r.name,
       r.default_route,
       r.description,
       r.is_active,
       r.created_at,
       r.updated_at,
       COUNT(ur.user_id) AS user_count
     FROM roles r
     LEFT JOIN user_roles ur ON ur.role_id = r.id
     ${whereSql}
     GROUP BY r.id
     ORDER BY r.id ASC
     LIMIT 200`,
    params
  );

  return rows.map(mapGroupRow);
}

export async function findAdminGroupById(
  id: number
): Promise<AdminGroupDto | null> {
  const [rows] = await dbPool.execute<AdminGroupRow[]>(
    `SELECT
       r.id,
       r.code,
       r.name,
       r.default_route,
       r.description,
       r.is_active,
       r.created_at,
       r.updated_at,
       COUNT(ur.user_id) AS user_count
     FROM roles r
     LEFT JOIN user_roles ur ON ur.role_id = r.id
     WHERE r.id = ?
     GROUP BY r.id
     LIMIT 1`,
    [id]
  );

  return rows[0] ? mapGroupRow(rows[0]) : null;
}

export async function createAdminGroup(
  input: GroupPayloadInput
): Promise<AdminGroupDto> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    `INSERT INTO roles (code, name, default_route, description, is_active)
     VALUES (?, ?, ?, ?, ?)`,
    [
      input.code,
      input.name,
      input.defaultRoute,
      input.description,
      input.isActive ? 1 : 0,
    ]
  );

  const created = await findAdminGroupById(result.insertId);
  if (!created) {
    throw new Error("Gagal membaca group yang baru dibuat.");
  }
  return created;
}

export async function updateAdminGroup(
  id: number,
  input: GroupPayloadInput
): Promise<AdminGroupDto | null> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    `UPDATE roles
     SET code = ?, name = ?, default_route = ?, description = ?, is_active = ?
     WHERE id = ?`,
    [
      input.code,
      input.name,
      input.defaultRoute,
      input.description,
      input.isActive ? 1 : 0,
      id,
    ]
  );

  if (result.affectedRows === 0) return null;
  return findAdminGroupById(id);
}

export async function deleteAdminGroup(id: number): Promise<boolean> {
  const [result] = await dbPool.execute<ResultSetHeader>(
    "DELETE FROM roles WHERE id = ?",
    [id]
  );
  return result.affectedRows > 0;
}
