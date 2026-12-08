// Script to migrate UserRole enum from old values to ADMIN/USER
// and create the Session table if it doesn't exist

const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    console.log("Step 1: Update existing user roles to ADMIN/USER...");
    // Convert old role values → USER (except ADMIN stays ADMIN)
    await client.query(`
      ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'USER';
    `);
    // Commit to make the new enum value visible
    await client.query("COMMIT");
    await client.query("BEGIN");

    await client.query(`
      UPDATE "User" SET role = 'USER'
      WHERE role IN ('STRATEGIST', 'MANAGER', 'DESIGNER', 'COPYWRITER');
    `);
    console.log("  → Rows updated");

    console.log("Step 2: Create Session table if not exists...");
    await client.query(`
      CREATE TABLE IF NOT EXISTS "Session" (
        "id"        TEXT        NOT NULL PRIMARY KEY,
        "userId"    INTEGER     NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
        "token"     TEXT        NOT NULL UNIQUE,
        "expiresAt" TIMESTAMPTZ NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS "Session_userId_idx" ON "Session"("userId");`);
    await client.query(`CREATE INDEX IF NOT EXISTS "Session_token_idx"  ON "Session"("token");`);
    console.log("  → Session table ready");

    await client.query("COMMIT");
    console.log("Done!");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Migration failed:", err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();

