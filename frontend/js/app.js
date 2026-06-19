// ==========================================
// GLOBALS & STATE MANAGEMENT
// ==========================================
const API_BASE = '/api';
let allEvents = [];
let allRegistrations = [];

// Navigation State
let currentActiveView = 'events-view';

// Admin Auth State
let isAdminAuthenticated = localStorage.getItem('clg_admin_auth') === 'true';

// ==========================================
// INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  // Setup SPA Navigation Tab triggers
  initNavigation();

  // Load events catalogue
  fetchEvents();

  // Set up Event Filters
  initEventFilters();

  // Set up Event Details Modal controls
  initDetailsModal();

  // Set up Registration Modal controls
  initRegistrationModal();

  // Set up Ticket Lookup controls
  initTicketLookup();

  // Set up Admin Dashboard
  initAdminDashboard();
});

// ==========================================
// TOAST NOTIFICATIONS HELPER
// ==========================================
function showToast(message, type = 'success') {
  const toast = document.getElementById('toast-notification');
  toast.className = `toast toast-${type} visible`;
  toast.innerHTML = `
    <i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i>
    <span>${message}</span>
  `;

  setTimeout(() => {
    toast.className = 'toast hidden';
  }, 3000);
}

// ==========================================
// SPA NAVIGATION SYSTEM
// ==========================================
function initNavigation() {
  const tabs = document.querySelectorAll('.nav-tab');
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetView = tab.getAttribute('data-target');
      
      // Update active nav button
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // Update active view layout
      document.querySelectorAll('.view-section').forEach(section => {
        section.classList.remove('active');
      });
      document.getElementById(targetView).classList.add('active');
      currentActiveView = targetView;

      // Special action on tab switch
      if (targetView === 'events-view') {
        fetchEvents();
      } else if (targetView === 'admin-view') {
        checkAdminSession();
      }
    });
  });
}

// ==========================================
// EVENT FILTERS & SEARCH
// ==========================================
function initEventFilters() {
  const searchInput = document.getElementById('search-input');
  const filterBtns = document.querySelectorAll('.filter-btn');

  // Search input filter
  searchInput.addEventListener('input', () => {
    applyEventFilters();
  });

  // Category filter
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      applyEventFilters();
    });
  });
}

function applyEventFilters() {
  const query = document.getElementById('search-input').value.toLowerCase().trim();
  const activeCategory = document.querySelector('.filter-btn.active').getAttribute('data-category');

  const filtered = allEvents.filter(event => {
    const matchesSearch = event.title.toLowerCase().includes(query) || 
                          event.venue.toLowerCase().includes(query) ||
                          event.description.toLowerCase().includes(query);
    const matchesCategory = activeCategory === 'All' || event.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  renderEventCards(filtered);
}

// ==========================================
// EVENT DATA FETCH & RENDERING
// ==========================================
async function fetchEvents() {
  try {
    const response = await fetch(`${API_BASE}/events`);
    if (!response.ok) throw new Error('Failed to fetch events');
    allEvents = await response.json();
    renderEventCards(allEvents);
    
    // Refresh admin tables if admin is logged in
    if (isAdminAuthenticated && currentActiveView === 'admin-view') {
      renderAdminEventsTable();
      fetchAdminStats();
    }
  } catch (err) {
    console.error(err);
    showToast('Failed to load events.', 'error');
  }
}

function renderEventCards(events) {
  const container = document.getElementById('events-grid-container');
  container.innerHTML = '';

  if (events.length === 0) {
    container.innerHTML = `
      <div class="loading-spinner">
        <i class="fa-solid fa-calendar-xmark" style="color: var(--accent-pink);"></i>
        No upcoming events match your selection.
      </div>
    `;
    return;
  }

  events.forEach(event => {
    const spotsLeft = event.capacity - event.registeredCount;
    const progressPercent = Math.min((event.registeredCount / event.capacity) * 100, 100);
    const isSoldOut = spotsLeft <= 0;

    const card = document.createElement('div');
    card.className = 'event-card glass-panel';
    card.innerHTML = `
      <div class="card-banner" style="background: ${event.bannerColor}">
        <span class="card-category ${event.category.toLowerCase()}">${event.category}</span>
        <span class="card-spots-pill ${isSoldOut ? 'spots-full' : 'spots-left'}">
          ${isSoldOut ? 'Fully Booked' : `${spotsLeft} Spots Left`}
        </span>
        <h3 class="card-title">${event.title}</h3>
      </div>
      <div class="card-content">
        <p class="card-desc">${event.description}</p>
        
        <div class="card-progress">
          <div class="progress-label">
            <span>Registration Slots</span>
            <span>${event.registeredCount} / ${event.capacity} Filled</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width: ${progressPercent}%; background: ${event.bannerColor}"></div>
          </div>
        </div>

        <div class="card-meta">
          <div class="card-meta-item">
            <i class="fa-regular fa-calendar"></i>
            <span>${formatDate(event.date)} &bull; ${event.time}</span>
          </div>
          <div class="card-meta-item">
            <i class="fa-solid fa-location-dot"></i>
            <span>${event.venue}</span>
          </div>
        </div>
      </div>
    `;

    // Click card to view details modal
    card.addEventListener('click', () => {
      openEventDetails(event);
    });

    container.appendChild(card);
  });
}

// ==========================================
// MODAL: EVENT DETAILS
// ==========================================
function initDetailsModal() {
  const modal = document.getElementById('event-details-modal');
  const closeBtn = document.getElementById('close-details-modal-btn');
  const registerTrigger = document.getElementById('register-trigger-btn');

  // Close details
  closeBtn.addEventListener('click', () => {
    modal.classList.remove('active');
  });

  // Close when clicking outside content card
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('active');
  });
}

let activeEventForRegistration = null;

function openEventDetails(event) {
  activeEventForRegistration = event;
  const modal = document.getElementById('event-details-modal');
  
  // Fill details
  document.getElementById('detail-modal-banner').style.background = event.bannerColor;
  document.getElementById('detail-modal-category').innerText = event.category;
  document.getElementById('detail-modal-category').className = `category-badge ${event.category.toLowerCase()}`;
  document.getElementById('detail-modal-title').innerText = event.title;
  document.getElementById('detail-modal-description').innerText = event.description;
  document.getElementById('detail-modal-date').innerText = formatDate(event.date);
  document.getElementById('detail-modal-time').innerText = event.time;
  document.getElementById('detail-modal-venue').innerText = event.venue;
  
  const spotsLeft = event.capacity - event.registeredCount;
  const spotsText = document.getElementById('detail-modal-spots');
  const registerBtn = document.getElementById('register-trigger-btn');

  if (spotsLeft <= 0) {
    spotsText.innerHTML = `<span class="spots-full">${event.registeredCount} / ${event.capacity} Booked (Full)</span>`;
    registerBtn.innerText = 'Registration Closed';
    registerBtn.disabled = true;
    registerBtn.className = 'btn btn-secondary btn-large btn-block';
  } else {
    spotsText.innerHTML = `<span class="spots-left">${spotsLeft} spots available</span> (${event.registeredCount} / ${event.capacity} registered)`;
    registerBtn.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> Register Team';
    registerBtn.disabled = false;
    registerBtn.className = 'btn btn-primary btn-large';
  }

  // Register trigger action
  registerBtn.onclick = () => {
    modal.classList.remove('active');
    openRegistrationModal(event);
  };

  modal.classList.add('active');
}

// ==========================================
// MODAL: EVENT REGISTRATION
// ==========================================
function initRegistrationModal() {
  const modal = document.getElementById('registration-modal');
  const closeBtn = document.getElementById('close-reg-modal-btn');
  const addMemberBtn = document.getElementById('add-member-btn');
  const membersList = document.getElementById('team-members-list');
  const form = document.getElementById('event-registration-form');
  const successDoneBtn = document.getElementById('close-success-btn');
  const copyBtn = document.getElementById('copy-ticket-btn');

  // Add dynamic team member input
  addMemberBtn.addEventListener('click', () => {
    const row = document.createElement('div');
    row.className = 'member-input-row';
    row.innerHTML = `
      <input type="text" placeholder="Enter member name" required>
      <button type="button" class="btn btn-secondary btn-sm remove-member-btn" title="Remove Member">
        <i class="fa-solid fa-trash"></i>
      </button>
    `;

    // Remove row button
    row.querySelector('.remove-member-btn').addEventListener('click', () => {
      row.remove();
    });

    membersList.appendChild(row);
  });

  // Handle Form Submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const eventId = document.getElementById('reg-event-id').value;
    const teamName = document.getElementById('reg-team-name').value.trim();
    const leadName = document.getElementById('reg-lead-name').value.trim();
    const leadEmail = document.getElementById('reg-lead-email').value.trim();
    
    // Extract dynamic member names
    const memberInputs = membersList.querySelectorAll('.member-input-row input');
    const members = [];
    memberInputs.forEach(input => {
      if (input.value.trim() !== '') {
        members.push(input.value.trim());
      }
    });

    try {
      const response = await fetch(`${API_BASE}/events/${eventId}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamName, leadName, leadEmail, members })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Registration failed');
      }

      // Show Success view
      form.classList.add('hidden');
      document.getElementById('registration-success-screen').classList.remove('hidden');
      document.getElementById('success-ticket-code').innerText = result.id;
      
      // Update copy button behavior
      copyBtn.onclick = () => {
        copyTicketToClipboard(result.id);
      };

      showToast('Registration submitted successfully!');
      fetchEvents(); // reload catalogue to update progress bars
    } catch (err) {
      console.error(err);
      showToast(err.message, 'error');
    }
  });

  // Close triggers
  const closeModal = () => {
    modal.classList.remove('active');
    // reset form for next use
    setTimeout(() => {
      form.reset();
      membersList.innerHTML = '';
      form.classList.remove('hidden');
      document.getElementById('registration-success-screen').classList.add('hidden');
    }, 400);
  };

  closeBtn.addEventListener('click', closeModal);
  successDoneBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}

function openRegistrationModal(event) {
  const modal = document.getElementById('registration-modal');
  document.getElementById('reg-event-id').value = event.id;
  document.getElementById('reg-event-title').innerText = event.title;
  
  modal.classList.add('active');
}

function copyTicketToClipboard(code) {
  navigator.clipboard.writeText(code).then(() => {
    showToast('Ticket code copied to clipboard!');
  }).catch(err => {
    console.error('Copy failed:', err);
    // fallback alert
    showToast('Failed to copy. Code: ' + code);
  });
}

// ==========================================
// TICKET LOOKUP FUNCTIONALITY
// ==========================================
function initTicketLookup() {
  const searchBtn = document.getElementById('ticket-search-btn');
  const searchInput = document.getElementById('ticket-search-input');
  const errorMsg = document.getElementById('ticket-search-error');
  const resultContainer = document.getElementById('ticket-result-container');

  const executeSearch = async () => {
    const ticketCode = searchInput.value.trim().toUpperCase();
    if (!ticketCode) {
      errorMsg.innerText = 'Please enter a ticket code.';
      errorMsg.classList.remove('hidden');
      resultContainer.classList.add('hidden');
      return;
    }

    try {
      errorMsg.classList.add('hidden');
      const response = await fetch(`${API_BASE}/registrations/${ticketCode}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Ticket not found');
      }

      // Display ticket details
      resultContainer.innerHTML = `
        <div class="ticket-card">
          <div class="ticket-header">
            <div class="ticket-logo">
              <i class="fa-solid fa-graduation-cap text-accent"></i>
              <span>CAMPUS PASS</span>
            </div>
            <span class="ticket-status-badge">Verified Roster</span>
          </div>
          <div class="ticket-body">
            <h3 class="ticket-event-title">${data.eventTitle}</h3>
            
            <div class="ticket-details-grid">
              <div class="ticket-detail-item">
                <label>Team Name</label>
                <span>${data.teamName}</span>
              </div>
              <div class="ticket-detail-item">
                <label>Team Lead</label>
                <span>${data.leadName || extractNameFromEmail(data.leadEmail)}</span>
              </div>
            </div>

            <div class="ticket-members-list">
              <label>Registered Roster</label>
              <ul>
                <li><i class="fa-solid fa-circle-check"></i> <strong>${data.leadName || extractNameFromEmail(data.leadEmail)}</strong> (Lead - ${data.leadEmail})</li>
                ${data.members.map(member => `<li><i class="fa-solid fa-user-check"></i> ${member}</li>`).join('')}
              </ul>
            </div>
          </div>
          <div class="ticket-footer">
            <span class="ticket-code-label">SCAN OR PRESENT AT VENUE</span>
            <span class="ticket-unique-code">${data.id}</span>
          </div>
        </div>
      `;
      resultContainer.classList.remove('hidden');
    } catch (err) {
      errorMsg.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${err.message}`;
      errorMsg.classList.remove('hidden');
      resultContainer.classList.add('hidden');
    }
  };

  searchBtn.addEventListener('click', executeSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') executeSearch();
  });
}

// ==========================================
// ADMIN DASHBOARD
// ==========================================
function initAdminDashboard() {
  const loginForm = document.getElementById('admin-login-form');
  const logoutBtn = document.getElementById('admin-logout-btn');
  const createEventBtn = document.getElementById('create-event-btn');
  const editorModal = document.getElementById('event-editor-modal');
  const closeEditorBtn = document.getElementById('close-editor-modal-btn');
  const editorForm = document.getElementById('event-editor-form');

  // Login Form
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const user = document.getElementById('admin-username').value.trim();
    const pass = document.getElementById('admin-password').value.trim();

    if (user === 'admin' && pass === 'password123') {
      isAdminAuthenticated = true;
      localStorage.setItem('clg_admin_auth', 'true');
      checkAdminSession();
      showToast('Logged in as administrator.');
      loginForm.reset();
    } else {
      showToast('Invalid credentials. Check the hint!', 'error');
    }
  });

  // Logout Button
  logoutBtn.addEventListener('click', () => {
    isAdminAuthenticated = false;
    localStorage.setItem('clg_admin_auth', 'false');
    checkAdminSession();
    showToast('Administrator logged out.');
  });

  // Create Event Form Trigger
  createEventBtn.addEventListener('click', () => {
    openEventEditor();
  });

  // Close Editor Modal
  closeEditorBtn.addEventListener('click', () => {
    editorModal.classList.remove('active');
  });

  // Save Event submit
  editorForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const eventId = document.getElementById('editor-event-id').value;
    const eventData = {
      title: document.getElementById('editor-title').value.trim(),
      description: document.getElementById('editor-description').value.trim(),
      date: document.getElementById('editor-date').value,
      time: document.getElementById('editor-time').value.trim(),
      venue: document.getElementById('editor-venue').value.trim(),
      category: document.getElementById('editor-category').value,
      capacity: parseInt(document.getElementById('editor-capacity').value, 10),
      bannerColor: document.getElementById('editor-banner').value
    };

    const isEdit = eventId !== '';
    const url = isEdit ? `${API_BASE}/events/${eventId}` : `${API_BASE}/events`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(eventData)
      });

      if (!response.ok) throw new Error('Failed to save event');

      showToast(isEdit ? 'Event details updated!' : 'Event published successfully!');
      editorModal.classList.remove('active');
      fetchEvents(); // refreshes listings & admin layout
    } catch (err) {
      console.error(err);
      showToast('Error saving event details.', 'error');
    }
  });

  // Setup Admin dashboard internal tabs
  const dashTabs = document.querySelectorAll('.dash-tab');
  dashTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      dashTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      const targetDash = tab.getAttribute('data-dash');
      document.querySelectorAll('.dash-section').forEach(sec => {
        sec.classList.remove('active');
      });
      document.getElementById(targetDash).classList.add('active');

      if (targetDash === 'registrations-management') {
        fetchRegistrations();
      }
    });
  });

  // Participant Roster Search
  const rosterSearchInput = document.getElementById('roster-search-input');
  rosterSearchInput.addEventListener('input', () => {
    filterRosterTable();
  });
}

function checkAdminSession() {
  const loginCard = document.getElementById('admin-login-card');
  const dashboardPanel = document.getElementById('admin-dashboard-panel');

  if (isAdminAuthenticated) {
    loginCard.classList.add('hidden');
    dashboardPanel.classList.remove('hidden');
    
    // Default show Event Management tab
    document.querySelectorAll('.dash-tab')[0].click();
    
    fetchEvents();
  } else {
    loginCard.classList.remove('hidden');
    dashboardPanel.classList.add('hidden');
  }
}

// Fetch Admin Stats
async function fetchAdminStats() {
  try {
    const res = await fetch(`${API_BASE}/stats`);
    const stats = await res.json();
    
    document.getElementById('metric-total-events').innerText = stats.totalEvents;
    document.getElementById('metric-total-teams').innerText = stats.totalRegistrations;
    document.getElementById('metric-total-participants').innerText = stats.totalParticipants;
  } catch (err) {
    console.error('Error loading stats:', err);
  }
}

// Fetch Registrations list
async function fetchRegistrations() {
  try {
    const res = await fetch(`${API_BASE}/registrations`);
    allRegistrations = await res.json();
    renderRegistrationsTable(allRegistrations);
  } catch (err) {
    console.error(err);
    showToast('Failed to load participant list.', 'error');
  }
}

// Render Admin Events Manager Table
function renderAdminEventsTable() {
  const tbody = document.getElementById('admin-events-table-body');
  tbody.innerHTML = '';

  if (allEvents.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No campus events listed. Click "Create Event" to start.</td></tr>`;
    return;
  }

  allEvents.forEach(event => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>
        <span class="table-event-title">${event.title}</span>
        <p class="table-event-desc">${event.description}</p>
      </td>
      <td><span class="badge badge-${event.category.toLowerCase()}">${event.category}</span></td>
      <td><strong>${formatDate(event.date)}</strong><br><small>${event.time}</small></td>
      <td>${event.venue}</td>
      <td>
        <div class="table-capacity">
          <strong>${event.registeredCount} / ${event.capacity}</strong>
          <span style="font-size: 0.8rem; color: var(--text-muted);">(${event.capacity - event.registeredCount} left)</span>
        </div>
      </td>
      <td>
        <div class="actions-cell">
          <button class="btn btn-secondary btn-sm edit-btn" title="Edit Event"><i class="fa-solid fa-pencil"></i></button>
          <button class="btn btn-danger btn-sm delete-btn" title="Delete Event"><i class="fa-solid fa-trash-can"></i></button>
        </div>
      </td>
    `;

    // Action handlers
    tr.querySelector('.edit-btn').addEventListener('click', () => {
      openEventEditor(event);
    });

    tr.querySelector('.delete-btn').addEventListener('click', () => {
      deleteEvent(event.id);
    });

    tbody.appendChild(tr);
  });
}

// Render Registrations Table
function renderRegistrationsTable(registrations) {
  const tbody = document.getElementById('admin-registrations-table-body');
  tbody.innerHTML = '';

  if (registrations.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No teams registered yet.</td></tr>`;
    return;
  }

  registrations.forEach(reg => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><code class="ticket-unique-code" style="font-size: 0.95rem; letter-spacing: 0;">${reg.id}</code></td>
      <td><strong>${reg.eventTitle}</strong></td>
      <td>${reg.teamName}</td>
      <td><strong>${reg.leadName || extractNameFromEmail(reg.leadEmail)}</strong><br><small>${reg.leadEmail}</small></td>
      <td>
        <ul style="padding-left: 14px; font-size: 0.85rem; color: var(--text-muted);">
          <li><strong>${reg.leadName || extractNameFromEmail(reg.leadEmail)}</strong> (Lead)</li>
          ${reg.members && reg.members.length > 0 ? reg.members.map(m => `<li>${m}</li>`).join('') : ''}
        </ul>
      </td>
      <td><small>${new Date(reg.registeredAt).toLocaleString()}</small></td>
    `;
    tbody.appendChild(tr);
  });
}

// Roster Table Filtering
function filterRosterTable() {
  const query = document.getElementById('roster-search-input').value.toLowerCase().trim();
  
  const filtered = allRegistrations.filter(reg => {
    return reg.id.toLowerCase().includes(query) ||
           reg.teamName.toLowerCase().includes(query) ||
           reg.leadEmail.toLowerCase().includes(query) ||
           reg.eventTitle.toLowerCase().includes(query) ||
           (reg.members && reg.members.some(m => m.toLowerCase().includes(query)));
  });

  renderRegistrationsTable(filtered);
}

// Open Editor Modal (Creates or Edits)
function openEventEditor(event = null) {
  const modal = document.getElementById('event-editor-modal');
  const form = document.getElementById('event-editor-form');
  const submitBtn = document.getElementById('editor-submit-btn');
  const titleHeader = document.getElementById('editor-modal-title');

  form.reset();

  if (event) {
    // Edit mode
    titleHeader.innerText = 'Edit Event Details';
    submitBtn.innerText = 'Update Event Details';
    document.getElementById('editor-event-id').value = event.id;
    document.getElementById('editor-title').value = event.title;
    document.getElementById('editor-description').value = event.description;
    document.getElementById('editor-date').value = event.date;
    document.getElementById('editor-time').value = event.time;
    document.getElementById('editor-venue').value = event.venue;
    document.getElementById('editor-category').value = event.category;
    document.getElementById('editor-capacity').value = event.capacity;
    document.getElementById('editor-banner').value = event.bannerColor;
  } else {
    // Create mode
    titleHeader.innerText = 'Create Campus Event';
    submitBtn.innerText = 'Publish Event';
    document.getElementById('editor-event-id').value = '';
  }

  modal.classList.add('active');
}

// Delete Event Confirm
async function deleteEvent(id) {
  if (confirm('Are you sure you want to delete this event? This will permanently delete all team registrations associated with it.')) {
    try {
      const response = await fetch(`${API_BASE}/events/${id}`, { method: 'DELETE' });
      const result = await response.json();

      if (!response.ok) throw new Error(result.error || 'Failed to delete event');

      showToast('Event deleted successfully!');
      fetchEvents();
    } catch (err) {
      console.error(err);
      showToast('Error deleting event.', 'error');
    }
  }
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================
function formatDate(dateString) {
  const options = { year: 'numeric', month: 'short', day: 'numeric' };
  const d = new Date(dateString);
  return d.toLocaleDateString('en-US', options);
}

function extractNameFromEmail(email) {
  if (!email) return 'Participant';
  const namePart = email.split('@')[0];
  // capitalize first letters
  return namePart.replace(/[._-]/g, ' ')
                 .replace(/\b\w/g, c => c.toUpperCase());
}
