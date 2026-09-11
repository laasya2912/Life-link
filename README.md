# LIFELINK – Intelligent Accident Emergency Response System

LIFELINK is a prototype emergency response coordination system designed to reduce delays in assistance after a road accident, especially when a victim is unconscious or unable to communicate.

Instead of relying on a single accident signal, LIFELINK validates multiple incident signals, assesses the severity using rules, identifies a suitable hospital, handles victim confirmation, escalates when there is no response, and tracks the emergency response workflow.

---

## Problem Statement

After a road accident, emergency help may be delayed because the victim may be unconscious, injured, or unable to call for help.

A single sudden-impact signal can also produce false alerts due to events such as potholes, sudden braking, or a dropped phone.

LIFELINK addresses this by combining multiple incident signals and coordinating the emergency response process from accident validation to response tracking.

---

## Solution

LIFELINK follows this emergency workflow:

Accident Signal  
↓  
Signal Validation  
↓  
Location Acquisition  
↓  
Severity Assessment  
↓  
Hospital Matching  
↓  
Victim Confirmation  
↓  
Emergency Escalation  
↓  
Response Tracking

The prototype uses simulated accident signals, simulated GPS locations, mock hospital availability, and simulated emergency dispatch.

---

## Core Features

### 1. Multi-Signal Crash Detection and Validation

LIFELINK validates multiple incoming incident signals instead of relying on a single signal.

Signals include:

- Impact Force
- Sudden Deceleration
- Sudden Stop
- Orientation Change
- Airbag Trigger

An accident is considered detected when multiple signals are confirmed.

---

### 2. Rule-Based Severity Assessment

The system evaluates the validated incident signals using a rule-based scoring system.

Severity levels:

- Critical
- Moderate
- Minor

The severity engine is rule-based and does not use AI/ML for medical diagnosis.

---

### 3. Smart Hospital Matching

LIFELINK identifies a suitable available hospital using:

- Trauma capability
- Hospital availability
- Distance from the incident location

Hospitals are represented using static JSON data for the prototype.

---

### 4. No-Response Emergency Escalation

After an incident is detected, the system allows each victim to respond independently.

Possible responses include:

- I'm Safe
- Need Help
- No Response

If a victim needs help or does not respond, the system simulates:

1. Emergency contact notification
2. Verified responder assignment
3. Emergency dispatch

---

### 5. Emergency Response Tracking

The Tracking page provides the current emergency coordination status, including:

- Victim status
- Accident location
- Matched hospital
- Verified responder
- Emergency contact
- Response timeline
- Simulated response ETA

If a victim confirms that they are safe, tracking for that victim stops while other victims can continue to be tracked independently.

---

## Stretch Features

### Interactive Accident-Location Map

The prototype includes an interactive map using Leaflet and OpenStreetMap.

Users can view the simulated GPS location associated with each victim.

### Persistent Incident State

The active incident and victim response states are stored using browser localStorage.

This allows the incident state to remain available after refreshing the page.

---

## Multi-Victim Support

LIFELINK supports multiple victims within the same incident.

Each victim can have an independent:

- Severity
- GPS location
- Hospital
- Responder
- Response status

For example:

Victim 1 → Safe → Tracking stopped

Victim 2 → No Response → Emergency escalation continues

---

## Data Source

The prototype uses:

**Static JSON + localStorage**

Static JSON is used for prototype data such as:

- Accident signals
- Hospitals
- Responders

localStorage is used for:

- Active incident state
- Victim response state
- Persistence across page refreshes

---

## Technology Stack

### Frontend

- React
- Vite
- JavaScript
- React Router
- Lucide React

### Maps

- Leaflet
- React Leaflet
- OpenStreetMap

### Data

- Static JSON
- Browser localStorage

---

## Project Structure

```text
LIFELINK
│
├── public
│
├── src
│   ├── components
│   │   ├── EscalationFlow.jsx
│   │   ├── HospitalCard.jsx
│   │   └── MapView.jsx
│   │
│   ├── data
│   │   ├── hospitals.json
│   │   ├── incidents.json
│   │   └── responders.json
│   │
│   ├── logic
│   │   ├── crashDetection.js
│   │   ├── escalation.js
│   │   ├── hospitalMatcher.js
│   │   └── severityEngine.js
│   │
│   ├── pages
│   │   ├── Dashboard.jsx
│   │   ├── Incident.jsx
│   │   └── Tracking.jsx
│   │
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
│
├── package.json
├── package-lock.json
└── README.md

---

## Team

- Yaswani Priya – Frontend/UI & Integration , deployment 
- Surya Teja – Crash Detection & Severity Logic
- Laasya – Location & Hospital Matching
- Vamsi Sukumar – Victim Confirmation, Escalation & Tracking