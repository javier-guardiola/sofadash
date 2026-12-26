import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DRIVER_VERSION = "v0.1.1";
const FILE_NAME = "FakerInput_Setup_0.1.1_x64.msi";
const DOWNLOAD_URL = `https://github.com/Ryochan7/FakerInput/releases/download/${DRIVER_VERSION}/${FILE_NAME}`;
const EXPECTED_SHA256 =
  "4c0aefb7340051a91d606776243298b5cd1143ef5508bbae6800c474f9ed0840";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const driversDir = path.join(repoRoot, "src-tauri", "drivers");
const targetPath = path.join(driversDir, FILE_NAME);

function sha256File(filePath) {
  const hash = crypto.createHash("sha256");
  hash.update(fs.readFileSync(filePath));
  return hash.digest("hex").toLowerCase();
}

async function main() {
  fs.mkdirSync(driversDir, { recursive: true });

  if (fs.existsSync(targetPath)) {
    const existing = sha256File(targetPath);
    if (existing === EXPECTED_SHA256) {
      console.log(`FakerInput ${DRIVER_VERSION} already present and verified.`);
      return;
    }
    console.warn(`Cached FakerInput hash mismatch (${existing}); re-downloading...`);
    fs.unlinkSync(targetPath);
  }

  console.log(`Downloading official FakerInput ${DRIVER_VERSION} installer...`);
  const res = await fetch(DOWNLOAD_URL, { redirect: "follow" });
  if (!res.ok) {
    throw new Error(`Failed to download ${DOWNLOAD_URL}: HTTP ${res.status}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(targetPath, buf);

  const actual = sha256File(targetPath);
  if (actual !== EXPECTED_SHA256) {
    fs.unlinkSync(targetPath);
    throw new Error(
      `SHA-256 verification failed for ${FILE_NAME}: expected ${EXPECTED_SHA256}, got ${actual}`
    );
  }

  console.log(`FakerInput ${DRIVER_VERSION} downloaded and verified (${buf.length} bytes).`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
