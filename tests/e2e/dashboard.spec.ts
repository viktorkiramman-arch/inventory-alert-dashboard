import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("owner@stocksignal.demo");
  await page.getByLabel("Password").fill("demo-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Inventory overview" })).toBeVisible();
});

test("dashboard shows inventory health", async ({ page }) => {
  await expect(page.getByRole("heading", { name: "Inventory overview" })).toBeVisible();
  await expect(page.locator(".metric-grid").getByText("Low stock", { exact: true })).toBeVisible();
});

test("product search filters the list", async ({ page }) => {
  await page.goto("/products");
  await page.getByLabel("Search products").fill("coffee");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByText("Coffee Beans - House Blend")).toBeVisible();
});

test("product lifecycle preserves stock history", async ({ page }, testInfo) => {
  const suffix = testInfo.project.name === "mobile" ? "MOB" : "WEB";
  const runId = Date.now();
  const sku = `E2E-${suffix}-${runId}`;
  const name = `E2E Filter ${suffix} ${runId}`;

  await page.goto("/products/new");
  await page.getByLabel("Product name").fill(name);
  await page.getByLabel("SKU").fill(sku);
  await page.getByLabel("Unit of measure").selectOption({ label: "Piece (pc)" });
  await page.getByLabel("Low-stock threshold").fill("5");
  await page.getByLabel("Initial stock").fill("8");
  await page.getByRole("button", { name: "Create product" }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("8 pc")).toBeVisible();

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Product name").fill(`${name} Updated`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: `${name} Updated` })).toBeVisible();

  await page.getByRole("link", { name: "Adjust stock" }).click();
  await page.getByLabel("Movement type").selectOption("SALE_OR_USAGE");
  await page.getByLabel("Quantity").fill("4");
  await page.getByLabel("Reason").fill("E2E usage verification");
  await page.getByRole("button", { name: "Record movement" }).click();
  await expect(page.getByText("Stock movement recorded successfully.")).toBeVisible();
  await expect(page.getByText("4 pc")).toBeVisible();
  await expect(page.getByText("E2E usage verification")).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page).toHaveURL(/\/products\?archived=include/);
  const archivedRow = page.getByRole("row").filter({ hasText: `${name} Updated` });
  await expect(archivedRow).toBeVisible();
  await expect(archivedRow.getByText("Archived", { exact: true })).toBeVisible();
});

test("category creation and low-stock queue work", async ({ page }, testInfo) => {
  const suffix = `${testInfo.project.name}-${Date.now()}`;
  const categoryName = `E2E ${suffix}`;

  await page.goto("/categories");
  await page.getByLabel("Name").fill(categoryName);
  await page.getByLabel("Description").fill("Created by browser verification");
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByRole("cell", { name: categoryName, exact: true })).toBeVisible();

  await page.goto("/low-stock");
  await expect(page.getByRole("heading", { name: "Low-stock queue" })).toBeVisible();
  await expect(page.getByText("12 oz Cup Lids")).toBeVisible();
});

test("stock API is idempotent and blocks negative balances", async ({ page }) => {
  const runId = Date.now();
  await page.goto("/products/new");
  const unitId = await page.getByLabel("Unit of measure").inputValue();
  const createdResponse = await page.request.post("/api/products", {
    data: {
      name: `E2E API ${runId}`,
      sku: `E2E-API-${runId}`,
      categoryId: "",
      unitId,
      description: "",
      reorderThreshold: 2,
      initialStock: 3
    }
  });
  expect(createdResponse.status()).toBe(201);

  const productsResponse = await page.request.get(`/api/products?query=E2E-API-${runId}`);
  const product = (await productsResponse.json()).data[0];
  const idempotencyKey = crypto.randomUUID();
  const payload = {
    type: "SALE_OR_USAGE",
    quantity: 1,
    reason: "Idempotency verification",
    notes: "",
    version: product.version,
    idempotencyKey
  };
  const first = await page.request.post(`/api/products/${product.id}/movements`, { data: payload });
  const second = await page.request.post(`/api/products/${product.id}/movements`, { data: payload });
  expect(first.status()).toBe(201);
  expect(second.status()).toBe(201);
  expect((await second.json()).data.id).toBe((await first.json()).data.id);

  const current = (await (await page.request.get(`/api/products/${product.id}`)).json()).data;
  const negative = await page.request.post(`/api/products/${product.id}/movements`, {
    data: {
      ...payload,
      quantity: 99,
      version: current.version,
      idempotencyKey: crypto.randomUUID()
    }
  });
  expect(negative.status()).toBe(409);
  expect((await negative.json()).code).toBe("NEGATIVE_STOCK");
});
