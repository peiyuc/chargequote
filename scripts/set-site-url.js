import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const newUrl = process.argv[2]?.replace(/\/$/, "");

if (!newUrl || !newUrl.startsWith("https://")) {
  console.error("Usage: npm run set-site-url -- https://yourdomain.com");
  process.exit(1);
}

const root = process.cwd();
const targetFiles = [];

await collectFiles(root);

for (const file of targetFiles) {
  const content = await readFile(file, "utf8");
  const updated = content
    .replaceAll("https://example.com", newUrl)
    .replaceAll("https://seo-kohl-nu.vercel.app", newUrl);

  if (updated !== content) {
    await writeFile(file, updated);
  }
}

console.log(`Updated site URL to ${newUrl} in ${targetFiles.length} files.`);

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") {
      continue;
    }

    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      await collectFiles(fullPath);
    } else if (/\.(html|xml|txt)$/.test(entry.name)) {
      targetFiles.push(fullPath);
    }
  }
}
