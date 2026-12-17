import VoiceVerification from "./VoiceVerification";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity, ArrowRight, Ambulance, Brain, CheckCircle2, Clock,
  Fingerprint, HeartPulse, Hospital, MapPin, Navigation, Radio,
  ShieldCheck, Siren, Users
} from "lucide-react";
import MapView from "./MapView";
import Modal from "./Modal";
import hospitals from "../data/hospitals.json";
import responders from "../data/responders.json";
import signals from "../data/incidents.json";

function formatDuration(seconds) {
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, "0")).join(":");
}

function SafetyOverview({ incident, loading, allVictimsSafe, escalationActive, onSimulate, onReset }) {
  const [voiceActive, setVoiceActive] = useState(false);
  const [rideStart, setRideStart] = useState(null);
  const [now, setNow] = useState(Date.now);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState({ name: "", bloodGroup: "" });
  const [draft, setDraft] = useState(profile);
  const incidentStart = Date.parse(incident?.createdAt || "");
  const active = Boolean(incident && !allVictimsSafe);

  useEffect(() => {
    if (!rideStart && !active) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [rideStart, active]);

  const elapsed = Number.isFinite(incidentStart)
    ? Math.max(0, Math.floor((now - incidentStart) / 1000)) : 0;
  const currentLocation = incident?.location || signals[0].location;
  const hospitalCount = hospitals.filter(h => h.availability).length;
  const responderCount = responders.filter(r => r.status === "Available").length;
  const stateLabel = loading ? "Validating signal" : allVictimsSafe ? "Incident resolved" :
    escalationActive ? "Escalation active" : active ? "Response pending" : "Standby";
  const network = [
    { icon: Users, label: "Victim response", detail: allVictimsSafe ? "Confirmed safe" : active ? "Awaiting / received" : "Standby" },
    { icon: Radio, label: "Coordination", detail: escalationActive ? "Simulated escalation" : active ? "Signal validated" : "Standby" },
    { icon: Ambulance, label: "Responder", detail: incident?.responder ? "Matched (demo)" : "Not assigned" },
    { icon: Hospital, label: "Hospital", detail: incident?.hospital ? "Matched (demo)" : "Not assigned" },
    { icon: ShieldCheck, label: "Tracking", detail: allVictimsSafe ? "Stopped" : active ? "View incident" : "Standby" }
  ];

  return (
    <section className="ll-overview" aria-label="Personal safety command centre">
      <header className="ll-heading">
        <div>
          <p className="ll-kicker"><Activity size={15} /> Personal safety command centre</p>
          <h1>{profile.name ? `Hello, ${profile.name}.` : "Your safety dashboard"}</h1>
          <p>Emergency response, journey monitoring and safety information.</p>
        </div>
        <span className={`ll-mode ${active ? "ll-mode-active" : ""}`}><span />{voiceActive && !incident ? "Voice demo active" : stateLabel}</span>
      </header>

      <div className="ll-demo-note"><ShieldCheck size={17} /> Prototype mode — no real emergency services are contacted.</div>

      <VoiceVerification blocked={Boolean(incident) || loading} onActive={setVoiceActive} />

      {(!voiceActive || incident) && <>
      <div className="ll-hero-grid">
        <section className={`ll-hero ${active ? "ll-hero-active" : ""}`}>
          <div className="ll-hero-copy">
            <div className="ll-hero-label"><Radio size={16} /> {active ? "Emergency response mode" : "Emergency assistance"}</div>
            <h2>{active ? "Response in progress." : "Every second counts."}</h2>
            <p>{active ? "Review victim responses, matched resources and the simulated incident timeline." : "Run the existing connected emergency response workflow with a simulated incident."}</p>
            <div className="ll-actions">
              {active ? <Link className="ll-primary" to="/tracking"><Navigation size={18} /> View tracking <ArrowRight size={17} /></Link> :
                <button type="button" className="ll-primary" disabled={loading} onClick={onSimulate}><Siren size={19} /> {loading ? "Validating…" : "Activate SOS demo"}</button>}
              {incident && <button type="button" className="ll-hero-secondary" disabled={loading} onClick={onReset}>Reset demo</button>}
            </div>
          </div>
          <div className="ll-radar" aria-label={active ? "Elapsed incident time" : "SOS illustration"}>
            <div className="ll-radar-ring" /><div className="ll-radar-ring" /><div className="ll-radar-ring" />
            {active ? <div className="ll-radar-core ll-clock"><Clock size={23} /><strong>{formatDuration(elapsed)}</strong><small>Elapsed time</small></div> :
              <button className="ll-radar-core" type="button" onClick={onSimulate} disabled={loading} aria-label="Activate simulated SOS"><Siren size={27} /><strong>SOS</strong></button>}
          </div>
        </section>

        <section className="ll-panel ll-readiness">
          <h2>Response readiness</h2>
          <p>Availability from prototype data</p>
          <div className="ll-stat"><span className="ll-icon"><MapPin size={20}/></span><div><small>Location</small><strong>Simulated GPS</strong></div><span className="ll-dot"/></div>
          <div className="ll-stat"><span className="ll-icon"><Hospital size={20}/></span><div><small>Hospitals available</small><strong>{hospitalCount} of {hospitals.length}</strong></div></div>
          <div className="ll-stat"><span className="ll-icon"><Users size={20}/></span><div><small>Responders available</small><strong>{responderCount} of {responders.length}</strong></div></div>
        </section>
      </div>

      <div className="ll-main-grid">
        <section className="ll-panel ll-map-panel">
          <div className="ll-panel-heading"><div><h2>Safety network</h2><p>Sample incident location and hospitals</p></div><span className="ll-chip"><MapPin size={13}/> Demo map</span></div>
          <MapView key={`${currentLocation.latitude}-${currentLocation.longitude}`} latitude={currentLocation.latitude} longitude={currentLocation.longitude} hospitals={hospitals} recommendedHospital={incident?.hospital} locationLabel={incident ? "Simulated incident location" : "Sample location"} />
          <div className="ll-map-footer"><span><i className="ll-dot"/> Sample GPS</span><span><Hospital size={15}/> Mock hospital locations</span><Link to="/tracking">Tracking <ArrowRight size={14}/></Link></div>
        </section>
        <div className="ll-side">
          <section className="ll-passport">
            <div className="ll-passport-top"><Fingerprint size={27}/><HeartPulse size={24}/></div>
            <p>Digital medical passport</p>
            <h2>{profile.name || "Your demo profile"}</h2>
            <div>Blood group: {profile.bloodGroup || "Not set"}</div>
            <button type="button" onClick={() => {setDraft(profile);setProfileOpen(true);}}>Edit demo identity <ArrowRight size={16}/></button>
          </section>
          <section className="ll-panel ll-ride">
            <div className="ll-panel-heading"><div><h2>Safe Ride</h2><p>Journey monitoring simulation</p></div><span className="ll-icon"><Navigation size={22}/></span></div>
            <div className="ll-ride-status"><span className={rideStart ? "ll-dot" : "ll-dot ll-dot-idle"}/>{rideStart ? formatDuration(Math.max(0, Math.floor((now - rideStart) / 1000))) : "Not monitoring"}</div>
            <div className={`ll-sensor ${rideStart ? "ll-sensor-running" : ""}`} aria-hidden="true">{[14,24,18,38,62,28,44,18,30,52,20,34,16,26,40,18,54,25,36,18,32,14].map((h,i)=><i key={i} style={{height:h, animationDelay:`${i*50}ms`}} />)}</div>
            <div className="ll-ride-buttons"><button type="button" className="ll-secondary" onClick={() => {setNow(Date.now());setRideStart(rideStart ? null : Date.now());}}>{rideStart ? "End ride" : "Start Safe Ride"} <ArrowRight size={16}/></button>
            {rideStart && !active && <button type="button" className="ll-crash" disabled={loading} onClick={onSimulate}>Simulate crash</button>}</div>
          </section>
        </div>
      </div>

      <div className="ll-bottom-grid">
        <section className="ll-panel ll-ai"><div className="ll-panel-heading"><span className="ll-icon"><Brain size={24}/></span><div><h2>LifeLink Intelligence</h2><p>RAG emergency assistant</p></div></div><p className="ll-ai-notice">Assistant service not connected yet. Verified source responses will appear here after API integration.</p></section>
        <section className="ll-panel ll-activity"><div className="ll-panel-heading"><div><h2>Current activity</h2><p>Prototype incident status</p></div><Activity size={21}/></div><div className="ll-activity-row"><CheckCircle2 size={20}/><div><strong>{incident ? "Incident signal validated" : "Ready for a demo"}</strong><p>{incident ? stateLabel : "No active incident"}</p></div></div>{incident && <Link to="/incident">View incident details <ArrowRight size={15}/></Link>}</section>
      </div>

      <section className="ll-panel ll-network">
        <h2>Connected emergency response</h2>
        <div className="ll-network-flow">{network.map(({icon: Icon,label,detail},index)=><div className="ll-network-step" key={label}><span className="ll-icon"><Icon size={22}/></span><strong>{label}</strong><small>{detail}</small>{index < network.length-1 && <ArrowRight className="ll-network-arrow" size={16}/>}</div>)}</div>
      </section>

      </>}

      <Modal isOpen={profileOpen} title="Demo medical identity" onClose={() => setProfileOpen(false)}>
        <form className="ll-profile-form" onSubmit={e => {e.preventDefault();setProfile(draft);setProfileOpen(false);}}>
          <p>Use fictional details only. This preview is not a medical record and is cleared on page reload.</p>
          <label>Demo name<input maxLength={40} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="Sample citizen"/></label>
          <label>Blood group<select value={draft.bloodGroup} onChange={e=>setDraft({...draft,bloodGroup:e.target.value})}><option value="">Not set</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(g=><option key={g}>{g}</option>)}</select></label>
          <button className="ll-secondary" type="submit">Save demo identity</button>
        </form>
      </Modal>
    </section>
  );
}
export default SafetyOverview;
