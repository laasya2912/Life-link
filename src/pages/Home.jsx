
import { Link } from "react-router-dom";
import {
  HeartPulse,
  ShieldCheck,
  Ambulance,
  Hospital,
  Brain,
  Navigation,
  ArrowRight,
  Clock,
  Activity,
  Users,
  Radio
} from "lucide-react";

import "./Home.css";

function Home() {
  const features = [
    {
      icon: ShieldCheck,
      title: "Intelligent SOS",
      description: "Initiate emergency assistance through a connected response system."
    },
    {
      icon: Navigation,
      title: "Safe Ride",
      description: "Monitor journeys and demonstrate automatic accident alert escalation."
    },
    {
      icon: Clock,
      title: "Golden Hour Assistance",
      description: "Track incident response progress when every second matters."
    },
    {
      icon: Brain,
      title: "RAG-Powered Intelligence",
      description: "Access emergency guidance grounded in retrieved knowledge sources."
    },
    {
      icon: Hospital,
      title: "Hospital Coordination",
      description: "Match emergency requirements with suitable hospital resources."
    },
    {
      icon: Users,
      title: "Family Connectivity",
      description: "Keep authorized emergency contacts informed during incidents."
    }
  ];

  return (
    <div className="ll-home">

      {/* HERO SECTION */}
      <section className="ll-home-hero">

        <div className="ll-home-hero-content">

          <div className="ll-home-badge">
            <Activity size={16} />
            Intelligent Emergency Response
          </div>

          <h1>
            When every second
            <span> matters.</span>
          </h1>

          <p>
            LifeLink AI connects citizens, emergency responders,
            hospitals and families through an intelligent
            emergency response platform.
          </p>

          <div className="ll-home-actions">

            <Link
              to="/dashboard"
              className="ll-home-primary"
            >
              Explore Dashboard
              <ArrowRight size={19} />
            </Link>

            <a
              href="#features"
              className="ll-home-secondary"
            >
              Discover Features
            </a>

          </div>

          <div className="ll-home-trust">
            <ShieldCheck size={18} />
            Emergency response prototype
          </div>

        </div>

        {/* CONNECTED RESPONSE VISUAL */}
        <div className="ll-home-visual">

          <div className="ll-orbit ll-orbit-one"></div>
          <div className="ll-orbit ll-orbit-two"></div>
          <div className="ll-orbit ll-orbit-three"></div>

          <div className="ll-visual-center">
            <HeartPulse size={65} />
            <h2>LifeLink AI</h2>
          </div>

          <div className="ll-floating-node ll-node-citizen">
            <Users size={27} />
            <span>Citizen</span>
          </div>

          <div className="ll-floating-node ll-node-ambulance">
            <Ambulance size={27} />
            <span>Ambulance</span>
          </div>

          <div className="ll-floating-node ll-node-hospital">
            <Hospital size={27} />
            <span>Hospital</span>
          </div>

          <div className="ll-floating-node ll-node-ai">
            <Brain size={27} />
            <span>RAG Intelligence</span>
          </div>

        </div>

      </section>

      {/* FEATURES */}
      <section
        className="ll-home-features"
        id="features"
      >

        <div className="ll-section-heading">
          <span>OUR CAPABILITIES</span>
          <h2>One platform. Connected emergency care.</h2>
          <p>
            Designed to simplify emergency detection,
            coordination and response.
          </p>
        </div>

        <div className="ll-features-grid">

          {features.map((feature) => {
            const Icon = feature.icon;

            return (
              <article
                className="ll-feature-card"
                key={feature.title}
              >
                <div className="ll-feature-icon">
                  <Icon size={27} />
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </article>
            );
          })}

        </div>

      </section>

      {/* RESPONSE WORKFLOW */}
      <section className="ll-home-workflow">

        <div className="ll-section-heading">
          <span>HOW IT WORKS</span>
          <h2>From detection to response</h2>
        </div>

        <div className="ll-workflow-grid">

          {[
            { icon: Activity, text: "Incident Detection" },
            { icon: Radio, text: "Incident Validation" },
            { icon: Ambulance, text: "Responder Coordination" },
            { icon: Hospital, text: "Hospital Matching" },
            { icon: Users, text: "Family Updates" }
          ].map((step, index) => {
            const Icon = step.icon;

            return (
              <div
                className="ll-workflow-step"
                key={step.text}
              >
                <div className="ll-workflow-icon">
                  <Icon size={28} />
                </div>

                <span>Step {index + 1}</span>
                <h3>{step.text}</h3>
              </div>
            );
          })}

        </div>

      </section>

      {/* CALL TO ACTION */}
      <section className="ll-home-cta">

        <HeartPulse size={45} />

        <h2>Experience the LifeLink emergency response demo.</h2>

        <p>
          Explore how connected emergency coordination works
          through simulated incidents.
        </p>

        <Link
          to="/dashboard"
          className="ll-home-primary"
        >
          Launch Dashboard
          <ArrowRight size={19} />
        </Link>

      </section>

      {/* FOOTER */}
      <footer className="ll-home-footer">

        <div className="ll-footer-brand">
          <HeartPulse size={24} />
          LifeLink AI
        </div>

        <p>
          Intelligent Emergency Response & Golden Hour Assistance
        </p>

        <small>
          Hackathon prototype. Not a replacement for emergency services.
        </small>

      </footer>

    </div>
  );
}

export default Home;