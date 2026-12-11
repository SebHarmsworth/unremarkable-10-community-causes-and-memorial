import { realpath, stat } from "node:fs/promises";
import { extname, isAbsolute, relative, resolve, sep } from "node:path";

const supported = new Set(["pdf", "doc", "docx", "odt", "txt", "rtf", "csv", "xls", "xlsx", "ods", "ppt", "pptx", "odp", "zip"]);

export async function downloadInfo(file: string) {
  if (!file.startsWith("/documents/") || /[?#]/.test(file)) {
    throw new Error(`Download must be in the Documents library: "${file}".`);
  }

  const directory = await realpath(resolve("public/documents"));
  const name = await realpath(resolve("public", `.${decodeURIComponent(file)}`));
  const localPath = relative(directory, name);
  const type = extname(name).slice(1).toLowerCase();
  if (!localPath || localPath === ".." || localPath.startsWith(`..${sep}`) || isAbsolute(localPath) || !supported.has(type)) {
    throw new Error(`Unsupported file from the Documents library: "${file}".`);
  }
  const info = await stat(name);
  if (!info.isFile()) throw new Error(`Download is not a file: "${file}".`);

  const size = info.size < 1000 ? `${info.size} B`
    : info.size < 1_000_000 ? `${(info.size / 1000).toLocaleString("en-GB", { maximumFractionDigits: 1 })} KB`
    : `${(info.size / 1_000_000).toLocaleString("en-GB", { maximumFractionDigits: 1 })} MB`;
  return `${type.toUpperCase()}, ${size}`;
}
