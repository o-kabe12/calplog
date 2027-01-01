// The demo session is compiled only into a disposable, loopback-only build.
import { readFileSync, cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
if (
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw new Error("Use pnpm test:records");
mkdirSync(".next", { recursive: true });
const dir = mkdtempSync(resolve(".next/record-test-"));
try {
  for (const file of ["src", "public", "tsconfig.json", "package.json", "postcss.config.mjs"])
    cpSync(file, dir + "/" + file, { recursive: true });
  // Keep the app's logout and synchronization logic. Stub only the Google session.
  const provider = dir + "/src/features/auth/AuthProvider.tsx";
  cpSync("tests/records/fixture.tsx", dir + "/src/features/auth/fixture.tsx");
  writeFileSync(
    provider,
    readFileSync(provider, "utf8")
      .replace('from "firebase/auth"', 'from "./fixture"')
      .replace(
        "import { getClientAuth, getClientDb }",
        'import { getClientAuth } from "./fixture";import { getClientDb }',
      ),
  );
  writeFileSync(
    dir + "/next.config.mjs",
    "export default {turbopack:{root:" + JSON.stringify(process.cwd()) + "}}",
  );
  const env = { ...process.env, NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-calplog", RECORD_APP: dir };
  execFileSync("pnpm", ["exec", "next", "build", dir], { env, stdio: "inherit" });
  execFileSync("pnpm", ["exec", "playwright", "test", "tests/records", "--project=mobile"], {
    env,
    stdio: "inherit",
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
