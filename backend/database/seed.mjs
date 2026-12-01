import fs from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const DB_HOST = process.env.DB_HOST || "127.0.0.1";
const DB_PORT = Number(process.env.DB_PORT || "3306");
const DB_USER = process.env.DB_USER || "root";
const DB_PASSWORD = process.env.DB_PASSWORD || "";
const DB_NAME = process.env.DB_NAME || "spmi_stmik_time";

const SEED_ROLES = [
  {
    code: "ADMIN_SPMI",
    name: "Administrator SPMI",
    default_route: "/audit/admin/dashboard",
    description:
      "Pengelola utama sistem SIPATUH, master role, pengguna, dan standar mutu.",
  },
  {
    code: "AUDITOR",
    name: "Auditor Internal",
    default_route: "/audit/auditor/dashboard",
    description:
      "Pelaksana Audit Mutu Internal (AMI), penilaian temuan, dan verifikasi KTS.",
  },
  {
    code: "AUDITEE",
    name: "Auditee / Unit Kerja",
    default_route: "/audit/auditee/dashboard",
    description:
      "Pengunggah dokumen evaluasi diri, bukti mutu, dan tindak lanjut temuan AMI.",
  },
  {
    code: "PIMPINAN",
    name: "Pimpinan STMIK TIME",
    default_route: "/audit/pimpinan/dashboard",
    description:
      "Pemantau capaian mutu, ringkasan eksekutif AMI, dan rapat tinjauan manajemen.",
  },
];

const SEED_USERS = [
  {
    nidn: "0101010001",
    username: "admin.spmi",
    full_name: "Administrator SPMI",
    email: "admin.spmi@stmik-time.ac.id",
    password: process.env.SEED_DEFAULT_PASSWORD || "Simpati#2026",
    roleCode: "ADMIN_SPMI",
  },
  {
    nidn: "0102020002",
    username: "auditor01",
    full_name: "Dr. Budi Santoso (Auditor)",
    email: "auditor01@stmik-time.ac.id",
    password: process.env.SEED_DEFAULT_PASSWORD || "Simpati#2026",
    roleCode: "AUDITOR",
  },
  {
    nidn: "0103030003",
    username: "auditee01",
    full_name: "Kaprodi Teknik Informatika (Auditee)",
    email: "auditee01@stmik-time.ac.id",
    password: process.env.SEED_DEFAULT_PASSWORD || "Simpati#2026",
    roleCode: "AUDITEE",
  },
  {
    nidn: "0104040004",
    username: "pimpinan01",
    full_name: "Ketua STMIK TIME (Pimpinan)",
    email: "pimpinan01@stmik-time.ac.id",
    password: process.env.SEED_DEFAULT_PASSWORD || "Simpati#2026",
    roleCode: "PIMPINAN",
  },
];

async function runSeed() {
  const schemaPath = path.resolve(process.cwd(), "database/001_auth_schema.sql");
  const schemaSql = fs.readFileSync(schemaPath, "utf8");

  const bootstrapConn = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true,
    charset: "utf8mb4",
  });

  try {
    await bootstrapConn.query(schemaSql);
  } finally {
    await bootstrapConn.end();
  }

  const pool = mysql.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    connectionLimit: 5,
    charset: "utf8mb4",
  });

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const roleIdByCode = new Map();
    for (const role of SEED_ROLES) {
      await conn.execute(
        `INSERT INTO roles (code, name, default_route, description, is_active)
         VALUES (?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           default_route = VALUES(default_route),
           description = VALUES(description)`,
        [role.code, role.name, role.default_route, role.description]
      );

      const [rows] = await conn.execute(
        "SELECT id FROM roles WHERE code = ? LIMIT 1",
        [role.code]
      );
      roleIdByCode.set(role.code, rows[0].id);
    }

    for (const user of SEED_USERS) {
      const passwordHash = await bcrypt.hash(user.password, 10);
      await conn.execute(
        `INSERT INTO users (nidn, username, full_name, email, password_hash, is_active)
         VALUES (?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           nidn = VALUES(nidn),
           full_name = VALUES(full_name),
           email = VALUES(email)`,
        [user.nidn, user.username, user.full_name, user.email, passwordHash]
      );

      const [userRows] = await conn.execute(
        "SELECT id FROM users WHERE username = ? LIMIT 1",
        [user.username]
      );
      const userId = userRows[0].id;
      const roleId = roleIdByCode.get(user.roleCode);

      await conn.execute(
        `INSERT INTO user_roles (user_id, role_id, is_primary)
         VALUES (?, ?, 1)
         ON DUPLICATE KEY UPDATE is_primary = 1`,
        [userId, roleId]
      );
    }

    await conn.commit();
    console.log(
      `Seed berhasil: ${SEED_ROLES.length} roles & ${SEED_USERS.length} users siap di database '${DB_NAME}'.`
    );
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error("Gagal menjalankan seed database:", err.message);
  process.exit(1);
});
