import { NextResponse } from "next/server";
import { z } from "zod";
import { createApplication, listApplications } from "@/lib/applications";
import { STATUSES, type Status } from "@/lib/types";
import { createApplicationSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status");

  if (statusParam && !STATUSES.includes(statusParam as Status)) {
    return NextResponse.json(
      { error: "invalid status filter", allowed: STATUSES },
      { status: 400 },
    );
  }

  const applications = await listApplications((statusParam as Status) ?? undefined);
  return NextResponse.json({ data: applications, count: applications.length });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const parsed = createApplicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation failed",
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const application = await createApplication(parsed.data);
    return NextResponse.json({ data: application }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "validation failed" }, { status: 400 });
    }
    if (isUniqueViolation(error)) {
      return NextResponse.json(
        { error: "an application for this company and role already exists" },
        { status: 409 },
      );
    }
    console.error("[api] create application failed", error);
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "23505"
  );
}
