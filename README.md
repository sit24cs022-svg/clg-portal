# College Event Registration Portal (clgportal)

Welcome to the **College Event Registration Portal**. This is a lightweight, responsive, and visually stunning web application for scheduling college events, registering student teams, verifying tickets, and managing registrations via an admin dashboard.

Designed with **glassmorphic dark aesthetics** and vibrant neon accents, the project is structured to run locally with a single command and has zero external database dependencies.

---

## 🚀 Quick Start Instructions

Follow these steps to run the application on your local machine:

### 1. Install Dependencies
Open your terminal, navigate to the `backend/` directory, and run:
```bash
cd backend
npm install
```

### 2. Start the Local Server
Run the startup script:
```bash
npm start
```
*Note: The server runs on **`http://localhost:5000`** by default.*

### 3. Open in Browser
Open your browser and navigate to:
👉 **[http://localhost:5000](http://localhost:5000)**

---

## 🛠️ Project Structure

The project has been divided into clean, simple backend and frontend modules:

```
clgportal/
├── backend/
│   ├── data/
│   │   └── db.json          # Simple file-based database (JSON format)
│   ├── server.js            # Express API server & static content server
│   └── package.json         # Node dependency settings
└── frontend/
    ├── index.html           # Unified frontend layout (Home, Ticket Lookup, Admin Panel)
    ├── css/
    │   └── style.css        # Premium glassmorphic stylesheets
    └── js/
        └── app.js           # Client script (SPA navigation, APIs, dynamic member forms)
```

---

## ✨ Features & Usage Tips

### 🎪 Event Catalogue (Home)
- Visual search bar to instantly filter events by title, venue, or descriptions.
- Pill badges to filter by categories: **Technical**, **Cultural**, and **Sports**.
- Dynamic seating occupancy indicators showing filled slots (e.g. `23 / 50 Filled`) with progress bars.

### 📝 Team & Student Registrations
- Open any event cards to read full details and click **Register Team**.
- Register using a Team Name, Team Lead Email, and add multiple additional members dynamically using the **Add Member** button.
- On registration, the portal decrements the availability pool and generates a unique ticket code (e.g., `CLG-EV-A1B2C`).

### 🎫 Ticket Lookup Column
- Have a ticket code? Enter the code in the **Ticket Lookup** tab.
- Instantly returns the registered team details, lead email, registered event title, and the full team roster.

### 🔐 Admin Dashboard
- Secured behind a login screen.
- **Test Credentials**:
  - Username: `admin`
  - Password: `password123`
- *Hint: These credentials are also displayed on the login card itself for easy testing.*
- **Features**:
  - Live statistics display (Total published events, registered teams, total participants).
  - Event Management: Add new events with custom title, date, time, venue, category, capacity, and custom banner gradients, or Edit and Delete existing ones.
  - Participant Roster: Search and filter through all registrations in real-time.
