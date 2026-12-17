import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  HeartPulse,
  Users,
  Plus,
  Trash2,
  ArrowRight
} from "lucide-react";

import "./Auth.css";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  const [contacts, setContacts] = useState([
    {
      name: "",
      relationship: "",
      phone: ""
    }
  ]);

  const addContact = () => {
    setContacts([
      ...contacts,
      {
        name: "",
        relationship: "",
        phone: ""
      }
    ]);
  };

  const removeContact = (index) => {
    setContacts(
      contacts.filter((_, i) => i !== index)
    );
  };

  const updateContact = (index, field, value) => {
    setContacts(
      contacts.map((contact, i) =>
        i === index
          ? { ...contact, [field]: value }
          : contact
      )
    );
  };

  const handleRegister = (e) => {
    const handleRegister = (e) => {
  e.preventDefault();

  if (contacts.some(contact => contact.phone === phone)) {
    setMessage("Emergency contact number must be different.");
    return;
  }

  localStorage.setItem(
    "lifelink_user",
    JSON.stringify({
      name: name.trim(),
      phone,
      emergencyContacts: contacts
    })
  );

  navigate("/dashboard", { replace: true });
};
  };

  return (
    <div className="ll-auth-page">

      <div className="ll-auth-card ll-register-card">

        <div className="ll-auth-logo">
          <HeartPulse size={42} />
          <h1>LifeLink AI</h1>
        </div>

        <h2>Create your account</h2>

        <p className="ll-auth-description">
          Set up your personal safety profile.
        </p>

        <form onSubmit={handleRegister}>

          <label>Full Name</label>

          <input
            className="ll-form-input"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          <label>Mobile Number</label>

          <input
            className="ll-form-input"
            type="tel"
            placeholder="Enter your mobile number"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={10}
            pattern="[0-9]{10}"
            required
          />

          <div className="ll-contact-heading">

            <Users size={23} />

            <h3>Emergency Contacts</h3>

          </div>

          <p className="ll-contact-description">
            Add a parent, friend or guardian who can be
            contacted during an emergency.
          </p>

          {contacts.map((contact, index) => (

            <div
              className="ll-contact-card"
              key={index}
            >

              <div className="ll-contact-header">

                <h4>Emergency Contact {index + 1}</h4>

                {index > 0 && (

                  <button
                    type="button"
                    className="ll-remove-contact"
                    onClick={() => removeContact(index)}
                    aria-label="Remove emergency contact"
                  >
                    <Trash2 size={18} />
                  </button>

                )}

              </div>

              <label>Contact Name</label>

              <input
                className="ll-form-input"
                type="text"
                placeholder="Enter contact name"
                value={contact.name}
                onChange={(e) =>
                  updateContact(
                    index,
                    "name",
                    e.target.value
                  )
                }
                required
              />

              <label>Relationship</label>

              <select
                className="ll-form-input"
                value={contact.relationship}
                onChange={(e) =>
                  updateContact(
                    index,
                    "relationship",
                    e.target.value
                  )
                }
                required
              >

                <option value="">
                  Select Relationship
                </option>

                <option>Father</option>
                <option>Mother</option>
                <option>Sibling</option>
                <option>Friend</option>
                <option>Guardian</option>
                <option>Other</option>

              </select>

              <label>Contact Mobile Number</label>

              <input
                className="ll-form-input"
                type="tel"
                placeholder="Enter mobile number"
                value={contact.phone}
                onChange={(e) =>
                  updateContact(
                    index,
                    "phone",
                    e.target.value
                  )
                }
                maxLength={10}
                pattern="[0-9]{10}"
                required
              />

            </div>

          ))}

          <button
            type="button"
            className="ll-add-contact"
            onClick={addContact}
          >

            <Plus size={19} />

            Add Another Emergency Contact

          </button>

          <button
            className="ll-auth-button"
            type="submit"
          >

            Create Account

            <ArrowRight size={19} />

          </button>

          {message && (
            <p className="ll-auth-message" role="status">
              {message}
            </p>
          )}

        </form>

        <div className="ll-auth-footer">

          Already registered?

          <Link to="/login">
            Login
          </Link>

        </div>

      </div>

    </div>
  );
}

export default Register;