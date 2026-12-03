import {expect,test} from "@playwright/test";

test("farmer and buyer entry points select the correct account role",async({page})=>{
  await page.goto("/");
  await expect(page.getByRole("heading",{level:1})).toHaveText("Sell your crop residue. Don't burn it.");
  await page.getByRole("link",{name:"Start selling"}).click();
  await expect(page.getByRole("button",{name:/^Farmer/})).toHaveAttribute("aria-pressed","true");
  await page.goto("/");
  await page.getByRole("link",{name:"Start buying"}).click();
  await expect(page.getByRole("button",{name:/^Buyer/})).toHaveAttribute("aria-pressed","true");
});

test("farmer calculator works and keeps the chosen language during navigation",async({page})=>{
  await page.goto("/calculator");
  await page.getByLabel("Residue available (tonnes)").fill("10");
  await page.getByLabel("Buyer offer (₹ per tonne)").fill("2000");
  await page.getByLabel("Road distance (km)").fill("30");
  await page.getByLabel("Transport (₹ per tonne per km)").fill("10");
  await expect(page.locator("output")).toHaveText("₹17,000");
  await page.getByRole("combobox",{name:"Language"}).selectOption("hi");
  await expect(page.getByRole("heading",{level:1})).toHaveText("कमाई का हिसाब");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang","hi");
});

test("certificate registry rejects incorrectly formatted input",async({page})=>{
  await page.goto("/verify");
  await page.getByLabel("Reference number").fill("wrong");
  await page.getByRole("button",{name:"Check certificate"}).click();
  await expect(page.locator("p[role=alert]")).toContainText("Enter the certificate ID");
});

test("national live endpoints return current observations when enabled",async({request,page})=>{
  test.setTimeout(65000);
  test.skip(process.env.TEST_LIVE_PROVIDERS!=="1","Requires active NASA, MapTiler and weather configuration.");
  const locations=await request.get("/api/live/places?q=Kozhikode");
  expect(locations.ok()).toBeTruthy();
  expect((await locations.json()).some((loc:{label:string})=>loc.label.includes("Kozhikode"))).toBeTruthy();
  const fires=await request.get("/api/live/hotspots");
  expect(fires.ok()).toBeTruthy();
  expect(Array.isArray((await fires.json()).observations)).toBeTruthy();
  const weather=await request.get("/api/live/weather?lat=19.99&lon=73.78");
  expect(weather.ok()).toBeTruthy();
  expect((await weather.json()).source).toBe("OpenWeather");
  await page.goto("/intelligence");
  await page.getByRole("textbox",{name:"Village, district or city"}).fill("Nashik");
  await page.getByRole("button",{name:"Find place"}).click();
  await page.getByRole("button",{name:/Nashik.*India/}).first().click();
  await expect(page.getByText(/mm rain forecast.*OpenWeather/)).toBeVisible({timeout:35000});
});

test("Login and AI assistant routes work from the calculator header",async({page,isMobile})=>{
  await page.goto("/calculator");
  if(isMobile) await page.getByRole("button",{name:"Open menu"}).click();
  await expect(page.getByRole("link",{name:"Login",exact:true})).toHaveAttribute("href","/sign-in");
  await page.getByRole("link",{name:"AI assistant",exact:true}).click();
  await expect(page).toHaveURL(/\/signin\?assistant=1$/);
  await expect(page.getByRole("heading",{name:"Welcome back"})).toBeVisible();
});
