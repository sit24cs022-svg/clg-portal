const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');

// Middleware
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../frontend')));

// Helper: read database
function readDb() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      // Initialize with empty arrays if missing
      const initData = { events: [], registrations: [] };
      fs.writeFileSync(DB_PATH, JSON.stringify(initData, null, 2), 'utf8');
      return initData;
    }
    const data = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error reading DB:', err);
    return { events: [], registrations: [] };
  }
}

// Helper: write database
function writeDb(data) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error writing DB:', err);
    return false;
  }
}

// Helper: Generate Unique Ticket Code (e.g. CLG-EV-A1B2C)
function generateTicketCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let randomStr = '';
  for (let i = 0; i < 5; i++) {
    randomStr += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `CLG-EV-${randomStr}`;
}

// Helper: Generate Event ID
function generateEventId() {
  return 'ev-' + Math.random().toString(36).substr(2, 9);
}

// --- API ROUTES ---

// 1. GET /api/events - Get all events
app.get('/api/events', (req, res) => {
  const db = readDb();
  res.json(db.events);
});

// 2. GET /api/events/:id - Get event details
app.get('/api/events/:id', (req, res) => {
  const db = readDb();
  const event = db.events.find(e => e.id === req.params.id);
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }
  res.json(event);
});

// 3. POST /api/events - Create new event (Admin)
app.post('/api/events', (req, res) => {
  const { title, description, date, time, venue, category, capacity, bannerColor } = req.body;
  
  if (!title || !description || !date || !time || !venue || !category || !capacity) {
    return res.status(400).json({ error: 'Missing required event fields' });
  }

  const db = readDb();
  const newEvent = {
    id: generateEventId(),
    title,
    description,
    date,
    time,
    venue,
    category,
    capacity: parseInt(capacity, 10),
    registeredCount: 0,
    bannerColor: bannerColor || 'linear-gradient(135deg, #7209b7, #3f37c9)'
  };

  db.events.push(newEvent);
  if (writeDb(db)) {
    res.status(201).json(newEvent);
  } else {
    res.status(500).json({ error: 'Failed to write to database' });
  }
});

// 4. PUT /api/events/:id - Update event (Admin)
app.put('/api/events/:id', (req, res) => {
  const { title, description, date, time, venue, category, capacity, bannerColor } = req.body;
  const db = readDb();
  const index = db.events.findIndex(e => e.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const updatedEvent = {
    ...db.events[index],
    title: title || db.events[index].title,
    description: description || db.events[index].description,
    date: date || db.events[index].date,
    time: time || db.events[index].time,
    venue: venue || db.events[index].venue,
    category: category || db.events[index].category,
    capacity: capacity ? parseInt(capacity, 10) : db.events[index].capacity,
    bannerColor: bannerColor || db.events[index].bannerColor
  };

  db.events[index] = updatedEvent;
  if (writeDb(db)) {
    res.json(updatedEvent);
  } else {
    res.status(500).json({ error: 'Failed to write to database' });
  }
});

// 5. DELETE /api/events/:id - Delete event (Admin)
app.delete('/api/events/:id', (req, res) => {
  const db = readDb();
  const eventIndex = db.events.findIndex(e => e.id === req.params.id);

  if (eventIndex === -1) {
    return res.status(404).json({ error: 'Event not found' });
  }

  // Remove event
  db.events.splice(eventIndex, 1);
  
  // Remove associated registrations
  db.registrations = db.registrations.filter(r => r.eventId !== req.params.id);

  if (writeDb(db)) {
    res.json({ message: 'Event and associated registrations deleted successfully' });
  } else {
    res.status(500).json({ error: 'Failed to write to database' });
  }
});

// 6. POST /api/events/:id/register - Register team for event
app.post('/api/events/:id/register', (req, res) => {
  const { teamName, leadName, leadEmail, members } = req.body;
  const eventId = req.params.id;

  if (!teamName || !leadName || !leadEmail || !Array.isArray(members)) {
    return res.status(400).json({ error: 'Missing registration details (teamName, leadName, leadEmail, or members list)' });
  }

  const db = readDb();
  const eventIndex = db.events.findIndex(e => e.id === eventId);

  if (eventIndex === -1) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const event = db.events[eventIndex];

  // Check capacity
  if (event.registeredCount >= event.capacity) {
    return res.status(400).json({ error: 'Event is already fully booked!' });
  }

  // Ensure unique code
  let ticketCode = generateTicketCode();
  while (db.registrations.some(r => r.id === ticketCode)) {
    ticketCode = generateTicketCode();
  }

  const newRegistration = {
    id: ticketCode,
    eventId: event.id,
    eventTitle: event.title,
    teamName,
    leadName,
    leadEmail,
    members: members.filter(m => m && m.trim() !== ''),
    registeredAt: new Date().toISOString()
  };

  // Add registration and update event registration count
  db.registrations.push(newRegistration);
  db.events[eventIndex].registeredCount += 1;

  if (writeDb(db)) {
    res.status(201).json(newRegistration);
  } else {
    res.status(500).json({ error: 'Failed to process registration' });
  }
});

// 7. GET /api/registrations/:ticketCode - Look up ticket registration details
app.get('/api/registrations/:ticketCode', (req, res) => {
  const db = readDb();
  const ticketCode = req.params.ticketCode.toUpperCase().trim();
  const registration = db.registrations.find(r => r.id.toUpperCase() === ticketCode);

  if (!registration) {
    return res.status(404).json({ error: 'Ticket not found. Please verify the code.' });
  }

  res.json(registration);
});

// 8. GET /api/registrations - Get all registrations (Admin)
app.get('/api/registrations', (req, res) => {
  const db = readDb();
  res.json(db.registrations);
});

// 9. GET /api/stats - Get admin dashboard statistics
app.get('/api/stats', (req, res) => {
  const db = readDb();
  const totalEvents = db.events.length;
  const totalRegistrations = db.registrations.length;
  
  // Sum up total members + leads for participant counts
  let totalParticipants = 0;
  db.registrations.forEach(r => {
    // 1 (Lead) + number of team members
    totalParticipants += 1 + (r.members ? r.members.length : 0);
  });

  res.json({
    totalEvents,
    totalRegistrations,
    totalParticipants
  });
});

// Fallback: serve frontend index.html for any frontend routing
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running locally on http://localhost:${PORT}`);
});
