import { chromium } from "playwright";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { once } from "node:events";
const baseURL = "http://localhost:3100";
const env = {
  ...process.env,
  SITE_URL: baseURL,
  MONGODB_URI:
    "mongodb://127.0.0.1:27017/somdat_test_" + randomUUID().replaceAll("-", ""),
  RESEND_API_KEY: "",
  CLOUDINARY_URL: "",
};
const admin = {
  ADMIN_EMAIL: "test@example.invalid",
  ADMIN_PASSWORD: randomUUID(),
};
const run = (args, vars) =>
  execFileSync("node_modules/.bin/tsx", ["scripts/setup.ts", ...args], {
    env: { ...env, ...vars },
  });
run([]);
run([]);
run(["--admin"], admin);
await mongoose.connect(env.MONGODB_URI);
const proc = spawn(
  "node",
  ["node_modules/next/dist/bin/next", "start", "-p", "3100", "-H", "127.0.0.1"],
  { env, stdio: "inherit" },
);
let browser;
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  });
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 1440, height: 900 },
  });
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => console.error(e.message));
  page.on("response", async (r) => {
    if (r.url().includes("/api/") && r.status() >= 400)
      console.log(r.url(), r.status(), await r.text().catch(() => ""));
  });
  const req = page.request;
  const post = (name, data) =>
    req.post("/api/" + name, { data, headers: { Origin: baseURL } });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const fill = (name, v) => page.locator('[name="' + name + '"]').fill(v);
  const shot = async (name) => {
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: "/tmp/" + name + ".png" });
    assert.ok(
      await page.evaluate(() => document.body.scrollWidth <= innerWidth),
    );
  };
  for (let i = 0; i < 50; i++) {
    if (
      await fetch(baseURL + "/api/products")
        .then((r) => r.ok)
        .catch(() => false)
    )
      break;
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.equal((await req.get("/api/enquiries")).status(), 401);
  assert.equal((await post("quote", {})).status(), 400);
  assert.equal((await post("products", {})).status(), 401);
  assert.equal((await req.post("/api/login", { data: {} })).status(), 403);
  assert.equal((await (await req.get("/api/products")).json()).total, 0);
  assert.equal((await req.get("/products/jack-a5e")).status(), 404);
  await page.goto("/admin");
  await fill("email", admin.ADMIN_EMAIL);
  await fill("password", admin.ADMIN_PASSWORD);
  await click("Sign in");
  await page.getByText("Recent enquiries").waitFor();
  assert.equal(await page.locator(".panel h2").first().innerText(), "7");
  console.log(
    "Auth, seed repeatability, draft exclusion and validation passed",
  );
  for (const section of ["brands", "categories"]) {
    const res = await post(section, {
      data: { slug: "sample", name: "Sample", published: true },
    });
    assert.ok(res.ok(), await res.text());
  }
  await click("products");
  await click("Add new");
  await fill("name", "Sample machine");
  await fill("slug", "sample-machine");
  for (const k of ["brand", "category"])
    await page.locator("select[name=" + k + "]").selectOption("sample");
  await fill("model", "TEST-001");
  await fill("summary", "Test product for browser verification");
  await click("Save");
  await page
    .getByText("Sample machine", { exact: true })
    .waitFor()
    .catch(async (e) => {
      console.log(await page.locator("main").innerText());
      throw e;
    });
  const productRow = () =>
    page.locator("tr").filter({ hasText: "Sample machine" });
  await productRow().getByText("Edit").click();
  await fill("type", "Test type");
  await fill("specifications", "Test key: Sample value");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles("public/machine.webp");
  await page.getByText(/Configure Cloudinary/).waitFor();
  await click("Save");
  await productRow().waitFor();
  const products = mongoose.connection.collection("products");
  const image = "https://res.cloudinary.com/fixture/image/upload/sample.webp";
  await products.updateOne(
    { slug: "sample-machine" },
    { $set: { images: [image] } },
  );
  await page.route("**/_next/image**", async (route) =>
    route.fulfill({ path: "public/machine.webp", contentType: "image/webp" }),
  );
  await click("overview");
  await page.getByText("Recent enquiries").waitFor();
  await click("products");
  await productRow().getByText("Edit").click();
  await page.locator("[name=published]").check();
  await click("Save");
  await productRow().getByText("Published").waitFor();
  console.log(
    "Product creation, editing, missing upload config and publication passed with test image fixture",
  );
  await page.goto("/products");
  await fill("q", "TEST-001");
  await page.locator("[name=category]").selectOption("sample");
  await click("Search");
  await page.waitForURL(/q=TEST/);
  await shot("catalog");
  await page.getByText("View Details").click();
  await page.getByText("Sample value").waitFor();
  await shot("detail");
  await page.locator("main").getByText("Request a Quote").click();
  await page.waitForLoadState("networkidle");
  assert.equal(
    await page.inputValue("[name=product]"),
    "Sample machine (TEST-001)",
  );
  await fill("name", "Test Buyer");
  await fill("city", "Delhi");
  await fill("mobile", "+91 90000 00000");
  await fill("message", "Sample message");
  await page.locator("[name=consent]").check();
  const submitted = page.waitForRequest((r) => r.url().endsWith("/api/quote"));
  await click("Send Enquiry");
  await page
    .getByText("Enquiry received")
    .waitFor()
    .catch(async (e) => {
      console.log(await page.locator("main").innerText());
      throw e;
    });
  const duplicate = await post("quote", (await submitted).postDataJSON());
  assert.ok(duplicate.ok());
  assert.equal(
    await mongoose.connection.collection("enquiries").countDocuments(),
    1,
  );
  await page.goto("/admin");
  await page.getByText("Test Buyer").waitFor();
  await shot("dashboard");
  await click("enquiries");
  await page.getByText("Export CSV").waitFor();
  await click("Review");
  await page.locator("[name=status]").selectOption("Contacted");
  await fill("notes", "Internal only");
  await click("Save");
  await page.locator("td").getByText("Contacted").waitFor();
  assert.match(
    await (await req.get("/api/enquiries?csv=1")).text(),
    /Internal only/,
  );
  await click("Sign out");
  await page.waitForSelector("[name=password]");
  assert.equal((await req.get("/api/enquiries")).status(), 401);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await click("Navigation");
  await page.locator("nav").getByText("Contact Us").click();
  await page.waitForURL("**/contact");
  await shot("mobile-contact");
  console.log(
    "Search, filter, detail, quotation, admin status, export, logout and mobile navigation passed",
  );
} finally {
  await browser?.close();
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
