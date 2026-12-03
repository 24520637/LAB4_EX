import express from "express";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { players, findPlayer, validateForm } from "./domain.js";

mkdirSync("data", { recursive: true });
const db = new DatabaseSync(process.env.TRIBUNAL_DB || "data/tribunal.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS cases(player TEXT PRIMARY KEY, deadlineMs INTEGER, grounds TEXT, statement TEXT)",
);
for (const player of players)
  db.prepare("INSERT OR IGNORE INTO cases(player,deadlineMs) VALUES (?,?)").run(
    player,
    Date.now() + 86400000,
  );
const app = express();
app.use(express.json({ limit: "16kb" }));
app.param("id", (req, res, next, id) => {
  req.player = findPlayer(id);
  if (!req.player) return res.status(404).json({ error: "Dossier not found." });
  next();
});
const snapshot = (player) =>
  db.prepare("SELECT * FROM cases WHERE player=?").get(player);
app.get("/api/cases/:id", (req, res) =>
  res.set("Cache-Control", "no-store").json(snapshot(req.player)),
);
app.post("/api/cases/:id/appeals", (req, res) => {
  const values = req.body || {};
  const errors = validateForm(values);
  if (Object.keys(errors).length) return res.status(422).json({ errors });
  const result = db
    .prepare(
      "UPDATE cases SET grounds=?,statement=? WHERE player=? AND deadlineMs>? AND statement IS NULL",
    )
    .run(values.grounds, values.statement.trim(), req.player, Date.now());
  if (!result.changes)
    return res
      .status(409)
      .json({ error: "Filing closed or an appeal has already been received." });
  res.status(201).json(snapshot(req.player));
});
app.use(express.static("dist"));
app.get(/.*/, (_req, res) => res.sendFile("index.html", { root: resolve("dist") }));
app.listen(Number(process.env.PORT || 3002), "127.0.0.1", function () {
  console.log("Tribunal listening on " + this.address().port);
});
