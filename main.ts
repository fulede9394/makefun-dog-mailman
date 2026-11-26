// The Dog Reviews the Mailman — make.fun entry
// A one-line review of the mailman, written by the dog who lives here.
// The program writes the review to $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output/entry.txt) and re-reads it to prove it landed intact.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

// The review, kept as a structured form so every clause earns its place:
// a rating, the mailman's daily offence, and the dog's closing verdict.
const REVIEW_FORM = Object.freeze({
  stars: "One star.",
  offence:
    "He rings twice, runs away, and leaves paper instead of treats.",
  verdict: "I will bark at him again tomorrow.",
});

// Gate from the competition rules: entry.txt must be UTF-8 text of
// 1 to 200 characters, not only white space.
const GATE = Object.freeze({ minChars: 1, maxChars: 200 });

// Join the form's sections into the single review line.
function assembleReview(form: typeof REVIEW_FORM): string {
  return [form.stars, form.offence, form.verdict].join(" ");
}

// Check the line against the gate before anything is written.
function audit(line: string): void {
  if (line.length < GATE.minChars || line.length > GATE.maxChars) {
    throw new Error(
      `review must be ${GATE.minChars}-${GATE.maxChars} chars, got ${line.length}`,
    );
  }
  if (line.trim().length === 0) {
    throw new Error("review must not be only whitespace");
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(line)) {
    throw new Error("review must not contain control characters");
  }
  if (line.includes("\n")) {
    throw new Error("review must be a single line");
  }
  if (!line.includes("mailman") && !line.includes("treats")) {
    throw new Error("review lost its subject");
  }
}

// sha256 receipt for the written file.
function fingerprint(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

// Where the entry goes: MAKEFUN_OUTPUT_DIR, or /output by default.
function targetDir(): string {
  return resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
}

// Write the review, then read it back and compare byte for byte.
async function fileReview(line: string): Promise<void> {
  const dir = targetDir();
  await mkdir(dir, { recursive: true });
  const path = join(dir, "entry.txt");
  await writeFile(path, line, "utf8");
  const back = await readFile(path, "utf8");
  if (back !== line) {
    throw new Error("round-trip check failed: file differs from review");
  }
  const size = Buffer.byteLength(back, "utf8");
  console.log(`entry.txt written: ${line.length} chars, ${size} bytes`);
  console.log(`sha256: ${fingerprint(back)}`);
}

async function main(): Promise<void> {
  const line = assembleReview(REVIEW_FORM);
  audit(line);
  await fileReview(line);
  console.log(line);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
