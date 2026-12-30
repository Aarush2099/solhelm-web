import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test("Public dossier, tour, trigger schedules and validation", async ({
  page,
  request,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(robots.headers()["content-type"]).toContain("text/plain");
  expect(
    (await robots.body()).equals(readFileSync("public/robots.txt")),
  ).toBeTruthy();
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const table = page.locator("table:visible").first();
  await expect(table).toBeVisible();
  await expect(page.locator(".baseline")).toHaveCount(2);
  await expect(page.locator(".regional tbody tr")).toHaveCount(5);
  await expect(page.locator("#europe .assetBox")).toContainText("Quebec");
  const baseline = await table.innerText();
  await page.getByRole("button", { name: /Current-heavy/ }).click();
  expect(await table.innerText()).not.toBe(baseline);
  await page.getByRole("button", { name: /Reset to/ }).click();
  expect(await table.innerText()).toBe(baseline);
  await expect(
    page.getByText("NR Non-Converged", { exact: true }),
  ).toBeVisible();
  await button("Guided Tour (60s)").click();
  for (const [i, id] of [
    "exposure",
    "mitigation",
    "europe",
    "replay",
  ].entries()) {
    if (i) await button("Next").click();
    await expect(page.locator(".stop" + i + " #" + id)).toBeInViewport();
    if (i === 2) await expect(page.locator("#europe")).toContainText("Basin");
  }
  await expect(page.locator("#utc")).toContainText("02:06");
  await expect(page.locator(".transport")).toContainText("105.75 → 59.40");
  await button("Finish").click();
  await button("Do Nothing").click();
  await button("Play").click();
  await expect(page.locator("#utc")).not.toContainText("02:06");
  await button("Pause").click();
  await button("Methodology").click();
  await expect(page.locator(".methods")).toContainText("Bridge check");
  await expect(page.locator("#europe")).toContainText("Half-space");
  await page.locator("details").first().locator("summary").click();
  await expect(page.locator("details[open] code").first()).toHaveText(
    /^[a-f0-9]{64}$/,
  );
  await button("Executive Brief").click();
  await expect(page.locator(".brief article:visible")).toHaveCount(2);
  expect(errors).toEqual([]);
});
