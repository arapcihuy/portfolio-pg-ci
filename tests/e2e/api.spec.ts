import { expect, test, type APIRequestContext } from "@playwright/test";

const BASE = "/api/applications";
const unique = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const createdIds: number[] = [];

async function createApplication(
  request: APIRequestContext,
  overrides: Record<string, unknown> = {},
) {
  const suffix = unique();
  const payload = {
    company: `E2E API Co ${suffix}`,
    role: "Fullstack Engineer",
    status: "applied",
    notes: "created by api.spec.ts",
    ...overrides,
  };
  const response = await request.post(BASE, { data: payload });
  const body = await response.json();
  if (response.status() === 201 && body?.data?.id) createdIds.push(body.data.id);
  return { response, body, payload };
}

test.afterEach(async ({ request }) => {
  while (createdIds.length > 0) {
    const id = createdIds.pop();
    if (id) await request.delete(`${BASE}/${id}`);
  }
});

test.describe("Application Tracker API", () => {
  test("creates, reads, updates and deletes an application", async ({ request }) => {
    const { response, body, payload } = await createApplication(request, { status: "screening" });

    expect(response.status()).toBe(201);
    expect(body.data).toMatchObject({
      company: payload.company,
      role: payload.role,
      status: "screening",
    });
    expect(body.data.id).toBeGreaterThan(0);
    expect(body.data.applied_at).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const listResponse = await request.get(BASE);
    expect(listResponse.status()).toBe(200);
    const list = await listResponse.json();
    expect(list.count).toBeGreaterThan(0);
    expect(list.data.some((row: { id: number }) => row.id === body.data.id)).toBe(true);

    const byId = await request.get(`${BASE}/${body.data.id}`);
    expect(byId.status()).toBe(200);
    expect((await byId.json()).data.company).toBe(payload.company);

    const patchResponse = await request.patch(`${BASE}/${body.data.id}`, {
      data: { status: "interview", notes: "moved to interview" },
    });
    expect(patchResponse.status()).toBe(200);
    const patched = (await patchResponse.json()).data;
    expect(patched.status).toBe("interview");
    expect(patched.notes).toBe("moved to interview");

    const deleteResponse = await request.delete(`${BASE}/${body.data.id}`);
    expect(deleteResponse.status()).toBe(204);
    createdIds.splice(createdIds.indexOf(body.data.id), 1);

    const goneResponse = await request.get(`${BASE}/${body.data.id}`);
    expect(goneResponse.status()).toBe(404);
  });

  test("filters the list by status", async ({ request }) => {
    const { body } = await createApplication(request, { status: "offer" });

    const filtered = await request.get(`${BASE}?status=offer`);
    expect(filtered.status()).toBe(200);
    const payload = await filtered.json();
    expect(payload.data.length).toBeGreaterThan(0);
    expect(payload.data.every((row: { status: string }) => row.status === "offer")).toBe(true);
    expect(payload.data.some((row: { id: number }) => row.id === body.data.id)).toBe(true);

    const invalid = await request.get(`${BASE}?status=whatever`);
    expect(invalid.status()).toBe(400);
  });

  test("rejects invalid payloads with 400 and field issues", async ({ request }) => {
    const empty = await request.post(BASE, { data: {} });
    expect(empty.status()).toBe(400);
    const emptyBody = await empty.json();
    expect(emptyBody.error).toBe("validation failed");
    expect(emptyBody.issues.length).toBeGreaterThan(0);

    const badStatus = await request.post(BASE, {
      data: { company: `E2E Bad ${unique()}`, role: "Engineer", status: "nope" },
    });
    expect(badStatus.status()).toBe(400);

    const badDate = await request.post(BASE, {
      data: { company: `E2E Bad ${unique()}`, role: "Engineer", appliedAt: "18-11-2026" },
    });
    expect(badDate.status()).toBe(400);

    const badId = await request.patch(`${BASE}/not-a-number`, { data: { status: "offer" } });
    expect(badId.status()).toBe(400);

    const missing = await request.patch(`${BASE}/999999999`, { data: { status: "offer" } });
    expect(missing.status()).toBe(404);

    const emptyPatch = await request.patch(`${BASE}/999999999`, { data: {} });
    expect(emptyPatch.status()).toBe(400);
  });
});
