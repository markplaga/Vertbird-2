const { chromium } = require("playwright");
(async () => {
  const server = require("child_process").fork("server.cjs", [], {
    env: { ...process.env, PORT: 8092 },
  });
  let b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    let ctx = await b.newContext({ viewport: { width: 520, height: 360 } });
    let p = await ctx.newPage();
    p.on("pageerror", console.error);
    await p.goto("http://localhost:8092/?relay=ws://localhost:8092/ws");
    await p.waitForTimeout(400);
    await p.evaluate(() => {
      const m = document.getElementById("mode");
      if (m.length !== 13) throw Error("Missing playsets");
      for (let i = 12; i >= 0; i--) {
        m.selectedIndex = i;
        m.onchange();
      }
    });
    await p.evaluate(() => document.querySelector("#pair").click());
    let r = await b.newPage({ viewport: { width: 390, height: 840 } });
    await p.waitForFunction(() => document.querySelector("#link").href);
    await r.goto(await p.locator("#link").getAttribute("href"));
    await r.waitForSelector("text=Connected", { timeout: 30000 });
    await r.locator("#th").fill("74");
    await p.waitForFunction(
      () => document.querySelector("#th").value === "74",
      null,
      { timeout: 30000 },
    );
    await r.click("[data-c=next]");
    await p.waitForFunction(
      () => document.querySelector("#mode").selectedIndex === 1,
    );
    console.log("remote passed");
  } finally {
    server.kill();
    await b.close();
  }
})();
