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
    const shaderErrors = [];
    p.on("console", (message) => {
      if (message.text().includes("Shader Error"))
        shaderErrors.push(message.text());
    });
    await p.addInitScript(() => {
      const original = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (target, ...args) {
        if (target instanceof AudioDestinationNode) {
          const meter = this.context.createAnalyser();
          original.call(this, meter);
          window.rms = () => {
            const samples = new Float32Array(meter.fftSize);
            meter.getFloatTimeDomainData(samples);
            return Math.sqrt(
              samples.reduce((sum, v) => sum + v * v, 0) / samples.length,
            );
          };
        }
        return original.call(this, target, ...args);
      };
    });
    await p.goto("http://localhost:8092/?room=3&relay=ws://localhost:8092/ws");
    await p.waitForFunction(
      () => document.querySelector("#rpm").textContent === "0 RPM",
    );
    await p.evaluate(() => {
      const m = document.getElementById("mode");
      if (m.length !== 13) throw Error("Missing playsets");
      for (let i = 12; i >= 0; i--) {
        m.selectedIndex = i;
        m.onchange();
      }
    });
    await p.locator("#pair").click();
    await p.waitForFunction(
      () =>
        window.rms?.() > 0.01 &&
        document.querySelector("#sound").getAttribute("aria-pressed") ===
          "true",
    );
    console.log("Motor output RMS", await p.evaluate(() => window.rms()));
    let r = await b.newPage({ viewport: { width: 390, height: 840 } });
    await p.waitForFunction(() => document.querySelector("#link").href);
    await r.goto(await p.locator("#link").getAttribute("href"));
    await r.waitForSelector("text=Connected", { timeout: 30000 });
    await p.evaluate(() => {
      document.querySelector("#modal").close();
      document.querySelector("#fullscreen").click();
    });
    await p.waitForFunction(
      () =>
        document.fullscreenElement &&
        ["header", "section", "footer", "dialog"].every(
          (s) => !document.querySelector(s).getClientRects().length,
        ),
    );
    await r.waitForSelector('[data-c="restore"]');
    await r.click("#audio");
    await p.waitForFunction(
      () =>
        window.rms() < 0.0001 &&
        document.querySelector("#sound").getAttribute("aria-pressed") ===
          "false",
    );
    await r.click("#audio");
    await p.waitForFunction(() => window.rms() > 0.01);
    console.log("Remote mute and unmute passed");
    for (const [index, photo] of [
      [4, "loft"],
      [5, "park"],
      [6, "base"],
      [7, "pier"],
    ]) {
      await r.selectOption("#room", { index });
      await p.waitForFunction(
        (expected) => document.body.dataset.environment === expected,
        photo,
        { timeout: 60000 },
      );
    }
    console.log("Four new rooms loaded from fullscreen remote");
    await r.selectOption("#choose", { index: 2 });
    await p.waitForFunction(
      () => document.querySelector("#mode").selectedIndex === 2,
    );
    await r.locator("#th").fill("74");
    await p.waitForFunction(
      () => document.querySelector("#th").value === "74",
      null,
      { timeout: 30000 },
    );
    await r.click("[data-c=next]");
    await p.waitForFunction(
      () => document.querySelector("#mode").selectedIndex === 3,
    );
    await r.click("#restore");
    await p.waitForFunction(
      () =>
        !document.fullscreenElement &&
        document.querySelector("footer").getClientRects().length,
    );
    await r.click('[data-c="fullscreen"]');
    await p.waitForSelector("body.immersive", { state: "attached" });
    await p.waitForSelector("footer", { state: "hidden" });
    await r.waitForSelector('[data-c="restore"]');
    const url = await p.locator("#link").getAttribute("href");
    await r.close();
    await p.waitForSelector("body.immersive #modal[open] #qr");
    await p.waitForFunction(
      () => document.getElementById("qr").naturalWidth > 0,
    );
    const replacement = await b.newPage({
      viewport: { width: 390, height: 840 },
    });
    await replacement.goto(url);
    await replacement.waitForSelector('[data-c="restore"]');
    await p.waitForSelector("#modal", { state: "hidden" });
    if (shaderErrors.length) throw Error(shaderErrors.join("\n"));
    await replacement.click('[data-c="restore"]');
    await p.waitForSelector("footer");
    console.log(
      "Remote fullscreen entry, QR recovery, reconnection and exit passed",
    );
  } finally {
    server.kill();
    await b.close();
  }
})();
