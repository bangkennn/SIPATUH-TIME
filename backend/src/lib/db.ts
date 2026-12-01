import mysql, { type Pool } from "mysql2/promise";

const globalForMysql = globalThis as unknown as {
  spmiMysqlPool?: Pool;
};

function createMysqlPool(): Pool {
  const port = Number(process.env.DB_PORT || "3306");
  const connectionLimit = Number(process.env.DB_POOL_LIMIT || "10");

  return mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number.isFinite(port) ? port : 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "spmi_stmik_time",
    connectionLimit: Number.isFinite(connectionLimit) ? connectionLimit : 10,
    waitForConnections: true,
    queueLimit: 0,
    enableKeepAlive: true,
    charset: "utf8mb4",
  });
}

/**
 * Singleton MySQL 8 / MariaDB connection pool untuk database spmi_stmik_time.
 */
export const dbPool: Pool =
  globalForMysql.spmiMysqlPool ?? createMysqlPool();

if (process.env.NODE_ENV !== "production") {
  globalForMysql.spmiMysqlPool = dbPool;
}
