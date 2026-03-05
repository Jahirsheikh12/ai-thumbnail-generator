import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  expect: {
    timeout: 15_000,
  },
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  webServer: [
    {
      command:
        "APP_RUNTIME_MODE=demo API_PORT=4000 WEB_ORIGIN=http://localhost:3000 API_PUBLIC_BASE_URL=http://localhost:4000 npm run dev:api",
      url: "http://localhost:4000/health",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command:
        "APP_RUNTIME_MODE=demo NEXTAUTH_URL=http://localhost:3000 NEXT_PUBLIC_API_BASE_URL=http://localhost:4000 npm run dev:web",
      url: "http://localhost:3000/login",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
