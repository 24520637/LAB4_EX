export const players = ["Himass", "TanVuu"];
export function findPlayer(id) {
  return players.find((name) => name.toLowerCase() === id?.toLowerCase());
}
export function validateForm({ grounds, statement }) {
  const errors = {};
  if (!["Evidence review", "Procedural review"].includes(grounds))
    errors.grounds = "Choose a ground for appeal.";
  if (
    typeof statement !== "string" ||
    statement.trim().length < 20 ||
    statement.trim().length > 2000
  )
    errors.statement = "Write between 20 and 2,000 characters.";
  return errors;
}
export function secondsLeft(deadlineMs, now) {
  return Math.max(0, Math.ceil((deadlineMs - now) / 1000));
}
