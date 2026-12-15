// End-to-end checks for APP2 (sprint 1). Needs a running server (BASE_URL,
// default http://localhost:3000) on a throwaway database with FILE_STORAGE=local.
// Usage: node scripts/verify.mjs
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const run = Date.now().toString(36);
const results = [];
function check(name, ok, detail = "") {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  (${detail})`}`);
}

const dir = await mkdtemp(path.join(tmpdir(), "app2-verify-"));
// A sideways (EXIF orientation 6) JPEG carrying a marker in its metadata.
const MARKER = "SECRET-GPS-MARKER-12345";
const tagged = path.join(dir, "room.jpg");
await writeFile(
  tagged,
  await sharp({ create: { width: 400, height: 300, channels: 3, background: { r: 180, g: 150, b: 120 } } })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .withExifMerge({ IFD0: { Copyright: MARKER } })
    .toBuffer(),
);
const big = path.join(dir, "big.png");
await writeFile(big, await sharp({ create: { width: 3000, height: 2000, channels: 3, background: "#336699" } }).png().toBuffer());
const notImage = path.join(dir, "notes.jpg");
await writeFile(notImage, "this is not an image");

const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const a = await browser.newContext({ baseURL: BASE });
const b = await browser.newContext({ baseURL: BASE });
const anon = await browser.newContext({ baseURL: BASE });
const pa = await a.newPage();
const pb = await b.newPage();
const pn = await anon.newPage();

async function axe(page, label) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  check(`accessibility: ${label} has 0 violations`, r.violations.length === 0, r.violations.map((v) => v.id).join(", "));
}

async function signUp(page, name, email, password) {
  await page.goto("/signup");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForLoadState("networkidle");
}
async function signIn(page, email, password) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForLoadState("networkidle");
}
async function upload(page, file, kind = "A room") {
  await page.goto("/studio");
  await page.getByLabel(kind).check();
  await page.getByLabel(/^Photo/).setInputFiles(file);
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await page.waitForLoadState("networkidle");
}

const emailA = `alex-${run}@example.com`;
const emailB = `bea-${run}@example.com`;
const pw = "correct-horse-battery";

// Home and headers
const home = await pn.goto("/");
check("home page loads", home.status() === 200 && (await pn.getByRole("heading", { level: 1 }).textContent()).includes("Redesign"));
check("security headers present", home.headers()["x-frame-options"] === "DENY" && home.headers()["x-content-type-options"] === "nosniff");
await axe(pn, "home");
const health = await pn.request.get("/api/health");
check("health check reports database up", health.ok() && (await health.json()).db === "up");

// Sign-up rules
await pn.goto("/signup");
await axe(pn, "sign-up");
await pn.goto("/login");
await axe(pn, "sign-in");
const guarded = await pn.goto("/studio");
check("signed-out visitor is sent to sign-in", new URL(pn.url()).pathname === "/login" && guarded.ok());

await signUp(pa, "Alex", emailA, pw);
check("new user lands on My photos", new URL(pa.url()).pathname === "/studio" && (await pa.getByRole("heading", { level: 1 }).textContent()) === "My photos");
await axe(pa, "My photos (empty)");
await signUp(pb, "Bea", emailA.toUpperCase(), pw);
check("same email (any case) can't sign up twice", (await pb.locator("main [role=alert]").textContent()).includes("already exists"));
await pb.goto("/signup");
await pb.getByLabel("Your name").fill("Bea");
await pb.getByLabel("Email").fill(emailB);
await pb.getByLabel(/^Password/).evaluate((el) => el.removeAttribute("minlength"));
await pb.getByLabel(/^Password/).fill("short");
await pb.getByRole("button", { name: "Create account" }).click();
await pb.waitForLoadState("networkidle");
check("short password refused by the server", (await pb.locator("main [role=alert]").textContent()).includes("10 to 72"));
await signUp(pb, "Bea", emailB, pw);

// Upload
await upload(pa, tagged);
check("upload succeeds with a privacy note", (await pa.locator("main [role=status]").textContent()).includes("Location and camera details were removed"));
const img = pa.getByRole("img", { name: /Room photo uploaded/ });
const src = await img.getAttribute("src");
const res = await pa.request.get(src);
const bytes = Buffer.from(await res.body());
check("owner can view the photo", res.status() === 200 && res.headers()["content-type"] === "image/jpeg");
check("stored photo has no metadata marker", !bytes.includes(Buffer.from(MARKER)));
const meta = await sharp(bytes).metadata();
check("stored photo is turned upright (300x400, no orientation tag)", meta.width === 300 && meta.height === 400 && !meta.orientation, `${meta.width}x${meta.height} o=${meta.orientation}`);
await axe(pa, "My photos (with a photo)");

await upload(pa, big, "Outside of a house");
const ext = pa.getByRole("img", { name: /House exterior photo uploaded/ });
const extMeta = await sharp(Buffer.from(await (await pa.request.get(await ext.getAttribute("src"))).body())).metadata();
check("house photo saved and shrunk to 2048 px max", extMeta.width === 2048 && extMeta.height === 1365, `${extMeta.width}x${extMeta.height}`);

await upload(pa, notImage);
check("non-image file is refused", (await pa.locator("main [role=alert]").textContent()).includes("isn't a photo"));

// Privacy between users
check("another user gets 404 for the photo", (await pb.request.get(src)).status() === 404);
check("signed-out visitor gets 404 for the photo", (await pn.request.get(src)).status() === 404);
check("other user's page doesn't list it", (await pb.goto("/studio")) && (await pb.getByRole("img").count()) === 0);

// Delete
await pa.goto("/studio");
await pa.getByRole("button", { name: /Delete Room photo/ }).click();
await pa.waitForLoadState("networkidle");
check("owner can delete a photo", (await pa.locator("main [role=status]").textContent()).includes("deleted") && (await pa.request.get(src)).status() === 404);

// Sign out
await pa.getByRole("button", { name: "Sign out" }).click();
await pa.waitForURL((u) => new URL(u).pathname === "/");
await pa.goto("/studio");
check("sign out ends the session", new URL(pa.url()).pathname === "/login");

// Sign in and throttling
await signIn(pa, emailA, "wrong-password-1");
check("wrong password gives a neutral message", (await pa.locator("main [role=alert]").textContent()).includes("don't match"));
await signIn(pa, `nobody-${run}@example.com`, pw);
check("unknown email gives the same message", (await pa.locator("main [role=alert]").textContent()).includes("don't match"));
await signIn(pa, emailA, pw);
check("correct password signs in", new URL(pa.url()).pathname === "/studio");
await pa.getByRole("button", { name: "Sign out" }).click();
await pa.waitForURL((u) => new URL(u).pathname === "/");
for (let i = 0; i < 5; i++) await signIn(pa, emailB, `nope-${i}-xxxxxxxx`);
await signIn(pa, emailB, pw);
check("5 wrong passwords lock that email for 15 minutes", (await pa.locator("main [role=alert]").textContent()).includes("Too many tries"));

// Forged cookie
await anon.addCookies([{ name: "app2_session", value: "eyJhbGciOiJub25lIn0.eyJzdWIiOiJ4In0.", url: BASE }]);
await pn.goto("/studio");
check("forged session cookie is ignored", new URL(pn.url()).pathname === "/login");

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
