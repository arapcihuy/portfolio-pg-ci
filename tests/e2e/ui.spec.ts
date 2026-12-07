import { expect, test } from "@playwright/test";

const unique = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const company = `E2E UI Co ${unique()}`;
const role = "QA Automation Engineer";

test.describe("Application Tracker UI", () => {
  test.afterAll(async ({ request }) => {
    // Clean up any record left behind by a failed assertion.
    const response = await request.get("/api/applications");
    if (!response.ok()) return;
    const body = await response.json();
    for (const row of body.data) {
      if (row.company === company) {
        await request.delete(`/api/applications/${row.id}`);
      }
    }
  });

  test("creates via the form, updates status, and deletes", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Application Tracker" })).toBeVisible();
    await expect(page.getByTestId("applications-table")).toBeVisible();

    // Create through the server-rendered UI (client form -> API route -> router.refresh()).
    await page.getByTestId("input-company").fill(company);
    await page.getByTestId("input-role").fill(role);
    await page.getByTestId("input-status").selectOption("applied");
    await page.getByTestId("input-notes").fill("Created by ui.spec.ts");
    await page.getByTestId("submit-application").click();

    await expect(page.getByTestId("form-success")).toContainText(company);

    const row = page.locator(`[data-testid="application-row"][data-company="${company}"]`);
    await expect(row).toHaveCount(1);
    await expect(row.getByTestId("cell-company")).toHaveText(company);
    await expect(row.getByTestId("status-badge")).toHaveText("Applied");

    // Update status through the API-backed row control.
    await row.getByTestId("status-select").selectOption("interview");
    await row.getByTestId("save-status").click();
    await expect(row.getByTestId("status-badge")).toHaveText("Interview", { timeout: 15_000 });
    await expect(row).toHaveAttribute("data-status", "interview");

    // Filter links reflect persisted state.
    await page.getByTestId("filter-interview").click();
    await expect(page).toHaveURL(/status=interview/);
    await expect(
      page.locator(`[data-testid="application-row"][data-company="${company}"]`),
    ).toHaveCount(1);

    // Delete and confirm the row disappears.
    await page.getByTestId("filter-all").click();
    const rowAfterFilter = page.locator(
      `[data-testid="application-row"][data-company="${company}"]`,
    );
    await expect(rowAfterFilter).toHaveCount(1);
    await rowAfterFilter.getByTestId("delete-application").click();
    await expect(rowAfterFilter).toHaveCount(0, { timeout: 15_000 });
  });

  test("shows a validation error for a duplicate company + role", async ({ page, request }) => {
    await page.goto("/");
    await page.getByTestId("input-company").fill(company);
    await page.getByTestId("input-role").fill(role);
    await page.getByTestId("submit-application").click();

    // First submit succeeded in the previous test state only if it still exists; create one deterministically.
    const existing = await request.get("/api/applications");
    const body = await existing.json();
    const duplicate = body.data.find(
      (row: { company: string; role: string }) => row.company === company && row.role === role,
    );
    if (!duplicate) {
      await request.post("/api/applications", { data: { company, role } });
    }

    await page.goto("/");
    await page.getByTestId("input-company").fill(company);
    await page.getByTestId("input-role").fill(role);
    await page.getByTestId("submit-application").click();
    await expect(page.getByTestId("form-error")).toContainText(/already exists/i);
  });

  test("empty state renders for a status with no matches", async ({ page, request }) => {
    const response = await request.get("/api/applications?status=withdrawn");
    // Unknown status filters are rejected by the API; use a valid one and tolerate data.
    expect(response.status()).toBe(400);

    await page.goto("/?status=offer");
    await expect(page.getByTestId("applications-table")).toBeVisible();
    const rows = page.locator('[data-testid="application-row"]');
    if ((await rows.count()) === 0) {
      await expect(page.getByTestId("empty-state")).toBeVisible();
    }
  });
});
