import React, { createContext, useContext, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Navigate,
  Outlet,
  useParams,
} from "react-router-dom";
import { players, findPlayer, validateForm, secondsLeft } from "./domain.js";
import "./style.css";

const FormContext = createContext(null);
function Layout() {
  return (
    <main>
      <header>
        <strong>Fair-Play Tribunal</strong>
        <span>Esports case study</span>
      </header>
      <nav aria-label="Player dossiers">
        {players.map((name) => (
          <NavLink key={name} to={"/dossier/" + name}>
            {name}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </main>
  );
}
export function useAppealSlaTimer(deadlineMs) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [deadlineMs]);
  return secondsLeft(deadlineMs, now);
}
function InputField({ name, label, error }) {
  const { values, change, touched, mark } = useContext(FormContext);
  const props = {
    id: name,
    value: values[name],
    onChange: (e) => change(name, e.target.value),
    onBlur: () => mark(name),
    "aria-invalid": Boolean(touched[name] && error),
    "aria-describedby": touched[name] && error ? name + "-error" : undefined,
  };
  return (
    <section>
      <label htmlFor={name}>{label}</label>
      {name === "grounds" ? (
        <select {...props}>
          <option value="">Select grounds</option>
          <option>Evidence review</option>
          <option>Procedural review</option>
        </select>
      ) : (
        <textarea {...props} rows="4" />
      )}
      {touched[name] && error && <small id={name + "-error"}>{error}</small>}
    </section>
  );
}
function Filing({ record, onSaved }) {
  const left = useAppealSlaTimer(record.deadlineMs);
  const [values, setValues] = useState({ grounds: "", statement: "" });
  const [touched, setTouched] = useState({});
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const errors = validateForm(values);
  const mark = (name) =>
    setTouched((previous) => ({ ...previous, [name]: true }));
  function change(name, value) {
    mark(name);
    setValues((previous) => ({ ...previous, [name]: value }));
  }
  async function submit(event) {
    event.preventDefault();
    setTouched({ grounds: true, statement: true });
    if (busy || !left || Object.keys(errors).length) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/cases/" + record.player + "/appeals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok)
        throw Error(data.error || "Check the fields and try again.");
      onSaved(data);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <aside>
      <p className="clock">
        Filing window ·{" "}
        <time>
          {Math.floor(left / 3600)}h {Math.floor(left / 60) % 60}m {left % 60}s
        </time>
      </p>
      {record.statement ? (
        <>
          <h2>Appeal received</h2>
          <strong>{record.grounds}</strong>
          <p>{record.statement}</p>
        </>
      ) : (
        <>
          <h2>File an appeal</h2>
          <FormContext.Provider value={{ values, change, touched, mark }}>
            <form onSubmit={submit}>
              <InputField
                name="grounds"
                label="Grounds for appeal"
                error={errors.grounds}
              />
              <InputField
                name="statement"
                label="Statement (20–2,000 characters)"
                error={errors.statement}
              />
              <button disabled={busy || !left}>
                {busy
                  ? "Submitting…"
                  : left
                    ? "Submit appeal"
                    : "Filing closed"}
              </button>
              {message && <p role="alert">{message}</p>}
            </form>
          </FormContext.Provider>
        </>
      )}
    </aside>
  );
}
function Case({ player }) {
  const [record, setRecord] = useState(null),
    [failed, setFailed] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    async function load() {
      try {
        const response = await fetch("/api/cases/" + player, {
          signal: controller.signal,
        });
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!controller.signal.aborted) setRecord(data);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => controller.abort();
  }, [player, attempt]);
  return (
    <article>
      <div>
        <p className="tag">Player dossier</p>
        <h1>{player}</h1>
        <h2>
          {player === "Himass" ? "Match evidence review" : "Procedure review"}
        </h2>
        <p>
          {player === "Himass"
            ? "Review the timing of a match replay and explain what the evidence establishes."
            : "Review the notice and response sequence and identify any procedural issue."}
        </p>
        <p className="note">
          Fictional training scenario for appeal reviewers.
        </p>
      </div>
      {record ? (
        <Filing record={record} onSaved={setRecord} />
      ) : failed ? (
        <button onClick={() => retry(attempt + 1)}>Retry dossier</button>
      ) : (
        <p role="status">Loading dossier…</p>
      )}
    </article>
  );
}
function Dossier() {
  const player = findPlayer(useParams().playerID);
  return player ? <Case key={player} player={player} /> : <Missing />;
}
function Missing() {
  return (
    <section>
      <h1>Dossier not found</h1>
      <p>Select a player above to open a case.</p>
    </section>
  );
}
createRoot(document.querySelector("#root")).render(
  <BrowserRouter>
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate replace to="/dossier/Himass" />} />
        <Route path="/dossier/:playerID" element={<Dossier />} />
        <Route path="*" element={<Missing />} />
      </Route>
    </Routes>
  </BrowserRouter>,
);
