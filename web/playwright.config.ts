import { defineConfig } from "@playwright/test";

// PW_CHANNEL=chrome uses the installed Google Chrome (Playwright's bundled Chromium
// does not support macOS 13 on arm64).
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:4173", channel: process.env.PW_CHANNEL || undefined },
  webServer: { command: "python3 -m http.server 4173 -d out", port: 4173, reuseExistingServer: true },
});
