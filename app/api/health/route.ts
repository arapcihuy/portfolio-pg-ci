import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { rows } = await pool.query<{ ok: number }>("SELECT 1 AS ok");
    return NextResponse.json({ status: "ok", db: rows[0]?.ok === 1 ? "up" : "unknown" });
  } catch (error) {
    console.error("[api] health check failed", error);
    return NextResponse.json({ status: "error", db: "down" }, { status: 503 });
  }
}
