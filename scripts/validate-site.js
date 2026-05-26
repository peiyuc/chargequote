import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const htmlFiles = [];
const errors = [];
const warnings = [];

await collectHtmlFiles(root);
await validateHtmlFiles();
await validateStaticFiles();

if (warnings.length > 0) {
  console.log("Warnings:");
  for (const warning of warnings) {
    console.log(`- ${warning}`);
  }
}

if (errors.length > 0) {
  console.error("Errors:");
  for (const error of errors) {
    console.error(`- ${error}`);
  }
  process.exit(1);
}

console.log(`Validated ${htmlFiles.length} HTML pages.`);

async function collectHtmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") {
      continue;
    }

    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      await collectHtmlFiles(fullPath);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      htmlFiles.push(fullPath);
    }
  }
}

async function validateHtmlFiles() {
  for (const file of htmlFiles) {
    const html = await readFile(file, "utf8");
    const relative = path.relative(root, file);

    requireMatch(html, /<title>.+<\/title>/i, relative, "missing title");
    requireMatch(html, /<meta\s+name="description"\s+content="[^"]+"/i, relative, "missing meta description");
    requireMatch(html, /<link\s+rel="canonical"\s+href="https:\/\/[^"]+"/i, relative, "missing canonical URL");
    requireMatch(html, /<h1>.+<\/h1>/i, relative, "missing h1");

    for (const href of extractInternalHrefs(html)) {
      await validateInternalHref(href, relative);
    }

    if (html.includes("https://example.com")) {
      warnings.push(`${relative} still uses example.com; replace it with your production domain before launch`);
    }
  }
}

async function validateStaticFiles() {
  await requireFile("robots.txt");
  await requireFile("sitemap.xml");

  const sitemap = await readFile(path.join(root, "sitemap.xml"), "utf8");
  for (const file of htmlFiles) {
    const expectedPath = htmlFileToUrlPath(file);
    if (!sitemap.includes(expectedPath)) {
      errors.push(`sitemap.xml missing ${expectedPath}`);
    }
  }

  if (sitemap.includes("https://example.com")) {
    warnings.push("sitemap.xml still uses example.com; replace it with your production domain before launch");
  }
}

function requireMatch(content, pattern, file, message) {
  if (!pattern.test(content)) {
    errors.push(`${file}: ${message}`);
  }
}

function extractInternalHrefs(html) {
  const hrefs = [];
  const pattern = /href="([^"]+)"/g;
  let match;

  while ((match = pattern.exec(html)) !== null) {
    const href = match[1];
    if (href.startsWith("/") && !href.startsWith("//")) {
      hrefs.push(href);
    }
  }

  return hrefs;
}

async function validateInternalHref(href, sourceFile) {
  const cleanHref = href.split("#")[0];

  if (cleanHref === "") {
    return;
  }

  const target = cleanHref.endsWith("/")
    ? path.join(root, cleanHref, "index.html")
    : path.join(root, cleanHref);

  try {
    await stat(target);
  } catch {
    errors.push(`${sourceFile}: broken internal link ${href}`);
  }
}

async function requireFile(relativePath) {
  try {
    await stat(path.join(root, relativePath));
  } catch {
    errors.push(`missing ${relativePath}`);
  }
}

function htmlFileToUrlPath(file) {
  const relative = path.relative(root, file);

  if (relative === "index.html") {
    return "<loc>";
  }

  return `/${relative.replace(/\/index\.html$/, "/")}`;
}
