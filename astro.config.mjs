// @ts-check
import { defineConfig } from "astro/config";
import checkPublish from "./scripts/check-publish.mjs";

// GitHub Pages: the deploy workflow sets SITE_URL and BASE_PATH from the repository's Pages settings.
// A user or organisation site (name.github.io) or a custom domain has BASE_PATH "/";
// a project site (name.github.io/repo) has BASE_PATH "/repo".
const base = process.env.BASE_PATH || "/";

export default defineConfig({
  site: process.env.SITE_URL || "http://localhost:4321",
  base,
  trailingSlash: "always",
  output: "static",
  integrations: [checkPublish()],
});
