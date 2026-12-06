import { defineConfig } from "@playwright/test";

const PORT = 5173;
// The Studio opens its quick demo on a visitor's first load; specs start as returning visitors.
const returningVisitor = {
  cookies: [],
  origins: [{
    origin: `http://localhost:${PORT}`,
    localStorage: [{ name: "snowflakeStudio.quickDemoSeen.v2", value: "1" }]
  }]
};

export default defineConfig({
  testDir: "./tests",
  timeout: 30000,
  expect: {
    timeout: 5000
  },
  use: {
    headless: true,
    viewport: { width: 1200, height: 900 },
    baseURL: `http://localhost:${PORT}`,
    storageState: returningVisitor
  },
  webServer: [
    {
      command: `npx vite --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}/index.html`,
      reuseExistingServer: !process.env.CI,
      timeout: 60000
    },
    {
      command: "npx vite build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort",
      url: "http://127.0.0.1:4173/collection/",
      reuseExistingServer: !process.env.CI,
      timeout: 60000
    }
  ]
});
