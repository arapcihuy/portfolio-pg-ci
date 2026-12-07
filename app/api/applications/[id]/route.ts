import { NextResponse } from "next/server";
import { deleteApplication, getApplication, updateApplication } from "@/lib/applications";
import { updateApplicationSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "id must be a positive integer" }, { status: 400 });
  }

  const application = await getApplication(id);
  if (!application) {
    return NextResponse.json({ error: "application not found" }, { status: 404 });
  }
  return NextResponse.json({ data: application });
}

export async function PATCH(request: Request, { params }: RouteContext) {
  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "id must be a positive integer" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON body" }, { status: 400 });
  }

  const parsed = updateApplicationSchema.safeParse(body);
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
    const application = await updateApplication(id, parsed.data);
    if (!application) {
      return NextResponse.json({ error: "application not found" }, { status: 404 });
    }
    return NextResponse.json({ data: application });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "23505"
    ) {
      return NextResponse.json(
        { error: "an application for this company and role already exists" },
        { status: 409 },
      );
    }
    console.error("[api] update application failed", error);
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return NextResponse.json({ error: "id must be a positive integer" }, { status: 400 });
  }

  const deleted = await deleteApplication(id);
  if (!deleted) {
    return NextResponse.json({ error: "application not found" }, { status: 404 });
  }
  return new NextResponse(null, { status: 204 });
}
