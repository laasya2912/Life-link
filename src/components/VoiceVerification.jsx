import { useCallback, useEffect, useRef, useState } from "react";
import { PhoneCall, Volume2, MapPin } from "lucide-react";
import { apiRequest } from "../services/api";
import "./VoiceVerification.css";

const prompts = {
  "en-IN": ["English", "Are you safe? Please choose I'm safe or I need help.", "I'm safe", "I need help"],
  "te-IN": ["తెలుగు", "మీరు సురక్షితంగా ఉన్నారా? మీ సమాధానాన్ని ఎంచుకోండి.", "నేను సురక్షితంగా ఉన్నాను", "నాకు సహాయం కావాలి"],
  "hi-IN": ["हिन्दी", "क्या आप सुरक्षित हैं? कृपया अपना जवाब चुनें।", "मैं सुरक्षित हूँ", "मुझे मदद चाहिए"],
};
const states = {
  countdown: "Waiting for a response",
  calling: "Voice check in progress",
  safety_reported: "Safety reported · Awaiting human review",
  urgent: "Critical scenario · Immediate review",
  no_answer: "No answer · Review needed",
  unreachable: "Phone unreachable · Review needed",
  unclear: "Unclear reply · Review needed",
  help_requested: "Help requested · Immediate review",
};

function useChecks(path, enabled = true) {
  const [data, setData] = useState(undefined);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const version = useRef(0);
  const load = useCallback(async () => {
    if (writing.current || !enabled) return;
    const current = ++version.current;
    try {
      const value = await apiRequest("/api/voice-demo/" + path);
      if (current !== version.current) return;
      setData(value && path === "mine" ? { ...value, received: Date.now() } : value);
      setError("");
    } catch (e) {
      if (current === version.current) setError("Status unavailable. " + e.message);
    }
  }, [path, enabled]);

  const idle = path === "mine" && !data;
  useEffect(() => {
    if (!enabled) return;
    load();
    const timer = setInterval(load, idle ? 15000 : 3000);
    return () => { clearInterval(timer); version.current++; };
  }, [enabled, load, idle]);

  const [failure, setFailure] = useState("");
  async function post(route, payload = null) {
    if (writing.current) return;
    writing.current = true;
    version.current++;
    setBusy(true);
    setFailure("");
    try {
      const value = await apiRequest("/api/voice-demo/" + route, "POST", payload);
      if (path === "mine") setData(value.ended ? null : { ...value, received: Date.now() });
      setError("");
    } catch (e) {
      setFailure("Action not confirmed. " + e.message);
    } finally {
      writing.current = false;
      setBusy(false);
      load();
    }
  }
  return { data, error: error || failure, busy, post, load: () => { setFailure(""); load(); } };
}

function Clock({ check }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil(check.deadline - check.now -
    Math.max(0, now - check.received) / 1000));
  return <strong className="vv-clock" role="timer">
    {[Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, "0")).join(":")}
  </strong>;
}

function VoicePrompt({ lang }) {
  const [notice, setNotice] = useState("");
  const player = useRef(null);
  const speak = useCallback(() => {
    const audio = player.current;
    if (!audio) return;
    setNotice("");
    audio.currentTime = 0;
    audio.play().catch(error => {
      if (error.name !== "AbortError") {
        setNotice("Tap Replay prompt to enable audio, or read the question and choose a button.");
      }
    });
  }, []);
  useEffect(() => {
    const audio = player.current;
    speak();
    return () => audio?.pause();
  }, [speak, lang]);
  return <div>
    <audio ref={player} src={"/voice-demo/" + lang.slice(0, 2) + ".mp3"} preload="auto" />
    <p lang={lang} className="vv-prompt">{prompts[lang][1]}</p>
    <button type="button" onClick={speak}><Volume2 size={16} /> Replay prompt</button>
    {notice && <p>{notice}</p>}
  </div>;
}

function Location({ check }) {
  return <p className="vv-location"><MapPin size={15} /> Sample GPS · {check.latitude}, {check.longitude}
    {" · "}{new Date(check.captured * 1000).toLocaleString()}</p>;
}

export default function VoiceVerification({ blocked, onActive }) {
  const { data: check, busy, error, post, load } = useChecks("mine");
  const [lang, setLang] = useState(() => localStorage.getItem("ll_voice_lang") || "en-IN");
  const language = Object.hasOwn(prompts, lang) ? lang : "en-IN";
  const state = check?.state;
  const pending = state === "calling" || state === "countdown";
  const respond = action => post(check.id + "/respond", { action });
  useEffect(() => { onActive(Boolean(state)); }, [state, onActive]);

  return <section className="vv-card" aria-label="Voice verification demo">
    <div className="vv-top">
      <div>
        <div className="vv-tag"><PhoneCall size={16} /> Voice verification · Simulation</div>
        <h2 aria-live="polite">{states[state] || "Single-person safety check"}</h2>
      </div>
      {check?.deadline && <Clock check={check} />}
      {(!check || pending) && <select aria-label="Prompt language" value={language}
        onChange={e => { setLang(e.target.value); localStorage.setItem("ll_voice_lang", e.target.value); }}>
        {Object.entries(prompts).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
      </select>}
    </div>
    {error && <p role="alert">{error} <button type="button" onClick={load}>Refresh</button></p>}
    {!check ? <>
      <p>{blocked ? "Finish the existing simulation first." :
        "After 3 minutes without a reply, this browser plays a voice prompt. The critical scenario goes directly to review."}</p>
      <div className="vv-actions">
        <button className="vv-primary" disabled={blocked || busy || check === undefined}
          onClick={() => post("start", { scenario: "uncertain" })}>Start 3-minute demo</button>
        <button disabled={blocked || busy || check === undefined}
          onClick={() => post("start", { scenario: "critical" })}>Test critical scenario</button>
      </div>
    </> : <>
      {state === "countdown" && <p>Keep this tab open for audio. The server timer continues if you leave.</p>}
      {state === "calling" && <VoicePrompt lang={language} />}
      {!pending && <p>Listed for the demo coordinator. No ambulance has been dispatched.</p>}
      <div className="vv-actions">
        {!["help_requested", "urgent"].includes(state) &&
          <button lang={language} className="vv-help" disabled={busy} onClick={() => respond("help")}>{prompts[language][3]}</button>}
        {pending && <button lang={language} className="vv-primary" disabled={busy} onClick={() => respond("safe")}>{prompts[language][2]}</button>}
        {state === "countdown" && <button disabled={busy} onClick={() => respond("skip")}>Skip to voice check</button>}
        {state === "calling" && <>
          <button disabled={busy} onClick={() => respond("unreachable")}>Simulate phone off</button>
          <button disabled={busy} onClick={() => respond("unclear")}>Simulate unclear reply</button>
        </>}
      </div>
      <Location check={check} />
      <button className="vv-reset" disabled={busy} onClick={() => {
        if (window.confirm("End this simulation and remove it from the demo queue?")) post(check.id + "/end-demo");
      }}>End demo</button>
    </>}
    <small>Browser audio and button replies only. Sample location. No phone calls, SMS or real dispatch.</small>
  </section>;
}

export function VoiceQueue() {
  let role;
  try { role = JSON.parse(localStorage.getItem("lifelink_user"))?.role; } catch { role = null; }
  const allowed = ["emergency_coordinator", "admin"].includes(role);
  const { data, error, busy, post } = useChecks("queue", allowed);
  return <section className="vv-card">
    <div className="vv-tag"><PhoneCall size={16} /> Voice checks · Simulation</div>
    <h2>Coordinator review</h2>
    {!allowed && <p>Sign in through LifeLink with an approved coordinator or admin account in a separate browser profile, then reopen this page.</p>}
    {error && <p role="alert">{error}</p>}
    {!error && data?.length === 0 && <p>No open voice demos.</p>}
    {data?.map(item => <article className="vv-item" key={item.id}>
      <strong>#{item.id.slice(0, 8)} · {states[item.state]}</strong>
      <Location check={item} />
      {item.state === "safety_reported" &&
        <button className="vv-primary" disabled={busy} onClick={() => {
          if (window.confirm("Have you independently verified safety for this simulated incident?")) post(item.id + "/confirm-safe");
        }}>Confirm reviewed safety</button>}
    </article>)}
  </section>;
}
