import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  HeartPulse,
  Users,
  Plus,
  Trash2,
  ArrowRight
} from "lucide-react";

import {
  registerUser,
  loginUser,
  saveSession,
  createMedicalProfile,
  logout
} from "../services/api";

import "./Auth.css";


function Register() {

  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [accountCreated, setAccountCreated] = useState(false);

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


  async function handleRegister(e) {

    e.preventDefault();

    setMessage("");

    if (name.trim().length < 2) {

      setMessage("Enter a valid full name.");
      return;

    }

    if (!/^[6-9][0-9]{9}$/.test(phone)) {

      setMessage("Enter a valid mobile number.");
      return;

    }

    if (password.length < 8) {

      setMessage(
        "Password must contain at least 8 characters."
      );
      return;

    }

    if (password !== confirmPassword) {

      setMessage("Passwords do not match.");
      return;

    }

    if (
      contacts.some(
        contact => contact.phone === phone
      )
    ) {

      setMessage(
        "Emergency contact number must be different."
      );
      return;

    }

    if (
      contacts.some(contact =>
        contact.name.trim().length < 2 ||
        !contact.relationship ||
        !/^[6-9][0-9]{9}$/.test(contact.phone)
      )
    ) {

      setMessage(
        "Enter valid emergency contact details."
      );
      return;

    }

    const contactNumbers = contacts.map(
      contact => contact.phone
    );

    if (
      new Set(contactNumbers).size !== contactNumbers.length
    ) {

      setMessage(
        "Emergency contact numbers must be unique."
      );
      return;

    }

    setLoading(true);

    let created = false;

    try {

      // 1. Register citizen

      await registerUser({

        full_name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: `+91${phone}`,
        password: password

      });

      created = true;

      setAccountCreated(true);


      // 2. Login automatically

      const data = await loginUser(
        `+91${phone}`,
        password
      );

      saveSession(data);


      // 3. Save emergency contacts

      await createMedicalProfile({

        blood_group: "Unknown",

        emergency_contacts: contacts.map(
          contact => ({
            name: contact.name.trim(),
            relationship: contact.relationship,
            phone: `+91${contact.phone}`
          })
        ),

        emergency_sharing_enabled: false

      });


      // 4. Open dashboard

      navigate("/dashboard", {
        replace: true
      });

    } catch (error) {

      if (created) {

        logout();

        setMessage(
          "Account created successfully, but profile setup failed. Please login. " +
          error.message
        );

      } else {

        setMessage(error.message);

      }

    } finally {

      setLoading(false);

    }
  }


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

        <p className="ll-auth-description">
          Demo application — use fictional details.
        </p>

        <form onSubmit={handleRegister}>

          <label>Full Name</label>

          <input
            className="ll-form-input"
            type="text"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            maxLength={100}
            required
          />

          <label>Email Address</label>

          <input
            className="ll-form-input"
            type="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Mobile Number (+91)</label>

          <input
            className="ll-form-input"
            type="tel"
            placeholder="Enter your mobile number"
            value={phone}
            onChange={(e) =>
              setPhone(
                e.target.value.replace(/\D/g, "")
              )
            }
            maxLength={10}
            pattern="[6-9][0-9]{9}"
            required
          />

          <label>Password</label>

          <input
            className="ll-form-input"
            type="password"
            placeholder="Minimum 8 characters"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            minLength={8}
            maxLength={128}
            autoComplete="new-password"
            required
          />

          <label>Confirm Password</label>

          <input
            className="ll-form-input"
            type="password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) =>
              setConfirmPassword(e.target.value)
            }
            autoComplete="new-password"
            required
          />

          <div className="ll-contact-heading">

            <Users size={23} />

            <h3>Emergency Contacts</h3>

          </div>

          <p className="ll-contact-description">
            Add a parent, friend or guardian who can
            be contacted during an emergency.
          </p>

          {contacts.map((contact, index) => (

            <div
              className="ll-contact-card"
              key={index}
            >

              <div className="ll-contact-header">

                <h4>
                  Emergency Contact {index + 1}
                </h4>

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
                minLength={2}
                maxLength={100}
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
                    e.target.value.replace(/\D/g, "")
                  )
                }
                maxLength={10}
                pattern="[6-9][0-9]{9}"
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

          {message && (

            <p
              className="ll-auth-message"
              role="alert"
              style={{ color: "#dc2626" }}
            >
              {message}
            </p>

          )}

          <button
            className="ll-auth-button"
            type="submit"
            disabled={loading || accountCreated}
          >

            {loading
              ? "Creating Account..."
              : accountCreated
                ? "Account Created"
                : "Create Account"
            }

            <ArrowRight size={19} />

          </button>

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