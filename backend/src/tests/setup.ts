import { config, parse } from "dotenv";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

// Runs before every test file. Tests must only ever talk to the Neon TEST branch.
const testFile = path.resolve(process.cwd(), ".env.test");
if (!existsSync(testFile)) {
  throw new Error(
    "backend/.env.test is missing. Copy backend/.env.test.example to backend/.env.test and fill in your Neon TEST branch strings.",
  );
}

config({ path: testFile, override: true });
process.env.NODE_ENV = "test";
// Tests never talk to a real payment provider, whatever .env.test says
process.env.PAYMENT_PROVIDER = "mock";

// Safety net: refuse to run if the test database is the same one used for development
const devFile = path.resolve(process.cwd(), ".env");
if (existsSync(devFile)) {
  const dev = parse(readFileSync(devFile));
  if (dev.DATABASE_URL && dev.DATABASE_URL === process.env.DATABASE_URL) {
    throw new Error(
      "backend/.env.test uses the same DATABASE_URL as backend/.env. Point it at your Neon TEST branch.",
    );
  }
}
