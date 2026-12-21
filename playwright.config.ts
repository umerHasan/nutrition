import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  workers: 1,
  webServer: {
    command: "npm exec vite -- preview --port 4174 --strictPort",
    url: "http://localhost:4174",
  },
  use: {
    baseURL: "http://localhost:4174",
    launchOptions: { executablePath: process.env.CHROME },
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    {
      name: "phone",
      use: {
        viewport: { width: 360, height: 780 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
});
