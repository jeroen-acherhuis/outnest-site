const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { createServer } = require("node:net");
test("public pages remain accessible and repository files are blocked", async () => {
  const net = createServer();
  await new Promise((resolve, reject) => { net.once("error", reject); net.listen(0, "127.0.0.1", resolve); });
  const port = net.address().port;
  await new Promise(resolve => net.close(resolve));
  const child = spawn(process.execPath, ["server.js"], { env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
  const url = "http://127.0.0.1:" + port;
  try {
    let ready = false;
    for (let i = 0; i < 50; i++) {
      if (child.exitCode !== null) throw new Error("server exited");
      try { if ((await fetch(url + "/health")).ok) { ready = true; break; } } catch {}
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(ready);
    for (const p of ["/", "/en/", "/de/", "/robots.txt", "/sitemap.xml", "/llms.txt"]) assert.equal((await fetch(url + p)).status, 200, p);
    for (const p of ["/.gitignore", "/.git/config", "/%2egit/config", "/server.js", "/package.json", "/railway.json", "/README.md", "/CNAME"]) assert.equal((await fetch(url + p)).status, 404, p);
  } finally { child.kill(); }
});
