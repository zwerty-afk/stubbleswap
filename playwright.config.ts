import {defineConfig,devices} from "@playwright/test";
const external=process.env.PLAYWRIGHT_BASE_URL;
export default defineConfig({
  testDir:"./tests",
  testMatch:"**/*.spec.ts",
  use:{baseURL:external ?? "http://localhost:3814",trace:"retain-on-failure"},
  ...(external?{}:{webServer:{command:"npm run dev -- --port 3814",url:"http://localhost:3814",timeout:120000,reuseExistingServer:!process.env.CI}}),
  projects:[
    {name:"desktop",use:{...devices["Desktop Chrome"],channel:process.env.PLAYWRIGHT_CHANNEL || undefined}},
    {name:"mobile",use:{...devices["Pixel 7"],channel:process.env.PLAYWRIGHT_CHANNEL || undefined}},
  ],
});
