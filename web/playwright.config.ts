import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:4173" },
  webServer: { command: "npx serve out -l 4173", port: 4173, reuseExistingServer: true },
});
