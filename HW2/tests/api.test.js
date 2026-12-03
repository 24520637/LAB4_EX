import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

test("server persists appeals, rejects duplicates and enforces expiry", async () => {
  const dir = await mkdtemp(join(tmpdir(), "tribunal-"));
  const filename = join(dir, "cases.db");
  let child;
  async function start() {
    child = spawn(process.execPath, ["server.js"], {
      env: { ...process.env, PORT: "0", TRIBUNAL_DB: filename },
      stdio: ["ignore", "pipe", "inherit"],
    });
    const [chunk] = await once(child.stdout, "data");
    return "http://127.0.0.1:" + String(chunk).trim().split(" ").at(-1);
  }
  async function stop() {
    const closed = once(child, "exit");
    child.kill();
    await closed;
    child = null;
  }
  const post = (base, id, body) =>
    fetch(base + "/api/cases/" + id + "/appeals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  try {
    let base = await start();
    const body = {
      grounds: "Evidence review",
      statement: "Please review the timing of the replay.",
    };
    assert.equal((await post(base, "unknown", body)).status, 404);
    assert.equal((await post(base, "himass", {})).status, 422);
    assert.equal((await post(base, "himass", body)).status, 201);
    assert.equal((await post(base, "himass", body)).status, 409);
    await stop();
    const db = new DatabaseSync(filename);
    db.prepare("UPDATE cases SET deadlineMs=0 WHERE player=?").run("TanVuu");
    db.close();
    base = await start();
    assert.equal(
      (await (await fetch(base + "/api/cases/Himass")).json()).statement,
      body.statement,
    );
    assert.equal((await post(base, "TanVuu", body)).status, 409);
  } finally {
    if (child) await stop();
    await rm(dir, { recursive: true, force: true });
  }
});
