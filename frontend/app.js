// ==========================================================================
// RESUME ARCHITECT - CLIENT APPLICATION LOGIC
// ==========================================================================

const API_BASE_URL = 'http://localhost:5000/api';

// Application State
let currentUser = null;
let authToken = null;
let currentTemplate = 'ats-clean';
let accentColor = '#2563eb';
let autosaveTimeout = null;

// Initial Empty Resume Data Structure
let resumeData = {
  fullname: '',
  jobtitle: '',
  email: '',
  phone: '',
  location: '',
  website: '',
  linkedin: '',
  summary: '',
  experience: [],
  education: [],
  skills: '',
  projects: [],
  font: 'var(--font-body)',
  align: 'center',
  descAlign: 'left',
  template: ''
};

// Common Stopwords to filter out during ATS Job Description analysis
const STOPWORDS = new Set([
  'and', 'the', 'or', 'in', 'to', 'for', 'with', 'on', 'at', 'by', 'a', 'an', 'is', 'are', 'was', 'were', 
  'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'of', 'about', 'as', 'but', 'not', 
  'from', 'this', 'that', 'these', 'those', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'my', 'your', 
  'his', 'her', 'its', 'our', 'their', 'me', 'him', 'us', 'them', 'will', 'would', 'shall', 'should', 
  'can', 'could', 'may', 'might', 'must', 'who', 'whom', 'whose', 'which', 'what', 'why', 'how', 'all', 
  'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'too', 'very', 
  'can', 'our', 'requirements', 'responsibilities', 'role', 'work', 'job', 'team', 'position', 'experience',
  'candidate', 'ability', 'skills', 'responsibilities', 'ideal', 'looking', 'join', 'working'
]);

// Initialize Application on Page Load
window.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  lucide.createIcons();
  
  // Check for stored credentials
  const storedToken = localStorage.getItem('ra_token');
  const storedUser = localStorage.getItem('ra_user');
  
  if (storedToken && storedUser) {
    authToken = storedToken;
    currentUser = JSON.parse(storedUser);
    showDashboard();
  } else {
    showAuth();
  }

  // Set default form items
  addDefaultItemsIfEmpty();
});

// Toast System
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle';
  if (type === 'error') iconName = 'alert-triangle';
  
  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  lucide.createIcons();
  
  // Animate in
  setTimeout(() => toast.classList.add('show'), 10);
  
  // Remove after 3.5 seconds
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ==========================================================================
// AUTHENTICATION LOGIC
// ==========================================================================

function switchAuthTab(tab) {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  
  if (tab === 'login') {
    loginForm.classList.add('active');
    registerForm.classList.remove('active');
    tabLogin.classList.add('active');
    tabRegister.classList.remove('active');
  } else {
    loginForm.classList.remove('active');
    registerForm.classList.add('active');
    tabLogin.classList.remove('active');
    tabRegister.classList.add('active');
  }
}

async function handleEmailAuth(event, type) {
  event.preventDefault();
  
  const form = event.target;
  let url = `${API_BASE_URL}/auth/login`;
  let body = {};
  
  if (type === 'register') {
    url = `${API_BASE_URL}/auth/register`;
    body = {
      name: document.getElementById('register-name').value,
      email: document.getElementById('register-email').value,
      password: document.getElementById('register-password').value
    };
  } else {
    body = {
      email: document.getElementById('login-email').value,
      password: document.getElementById('login-password').value
    };
  }
  
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Authentication failed');
    }
    
    // Store session
    authToken = data.token;
    currentUser = data.user;
    localStorage.setItem('ra_token', authToken);
    localStorage.setItem('ra_user', JSON.stringify(currentUser));
    
    showToast(`${type === 'register' ? 'Account created' : 'Logged in'} successfully!`, 'success');
    showDashboard();
    
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// Google Sign-In Simulation
async function handleGoogleAuthSim() {
  // Real Google Sign-in requires OAuth client settings, so we simulate a beautiful Google Login Popup
  const name = prompt("Google Account Simulation: Enter Full Name", "Google User");
  if (!name) return;
  
  const email = prompt("Google Account Simulation: Enter Email Address", "google.user@gmail.com");
  if (!email) return;

  try {
    const response = await fetch(`${API_BASE_URL}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, name, googleId: 'google-oauth-sim-12345' })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Google Login Simulation failed');
    }

    authToken = data.token;
    currentUser = data.user;
    localStorage.setItem('ra_token', authToken);
    localStorage.setItem('ra_user', JSON.stringify(currentUser));

    showToast("Logged in via Google Account", "success");
    showDashboard();

  } catch (error) {
    showToast(error.message, "error");
  }
}

function handleLogout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('ra_token');
  localStorage.removeItem('ra_user');
  
  // Clear forms
  resumeData = {
    fullname: '',
    jobtitle: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    summary: '',
    experience: [],
    education: [],
    skills: '',
    projects: [],
    font: 'var(--font-body)',
    align: 'center',
    descAlign: 'left',
    template: ''
  };
  
  document.getElementById('login-form').reset();
  document.getElementById('register-form').reset();
  
  // Hide dashboard screens
  document.getElementById('dashboard-screen').classList.add('hidden');
  document.getElementById('template-select-screen').classList.add('hidden');
  
  showToast("Logged out successfully", "info");
  showAuth();
}

function showAuth() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('dashboard-screen').classList.add('hidden');
  document.getElementById('template-select-screen').classList.add('hidden');
}

async function showDashboard() {
  document.getElementById('auth-screen').classList.add('hidden');
  
  document.getElementById('user-display-name').textContent = currentUser.name;
  document.getElementById('user-display-email').textContent = currentUser.email;
  
  // Fetch user resume data
  await loadResumeDataFromServer();
  
  // If no template is saved, show template gallery onboarding
  if (!resumeData.template) {
    document.getElementById('dashboard-screen').classList.add('hidden');
    document.getElementById('template-select-screen').classList.remove('hidden');
  } else {
    document.getElementById('template-select-screen').classList.add('hidden');
    document.getElementById('dashboard-screen').classList.remove('hidden');
    
    currentTemplate = resumeData.template;
    const sheet = document.getElementById('resume-preview-sheet');
    sheet.className = `resume-sheet ${currentTemplate}`;
  }
}

function selectInitialTemplate(templateId) {
  resumeData.template = templateId;
  currentTemplate = templateId;
  
  // Update header select value
  document.getElementById('template-select').value = templateId;
  
  // Update preview wrapper class
  const sheet = document.getElementById('resume-preview-sheet');
  sheet.className = `resume-sheet ${templateId}`;
  
  // Transition screens
  document.getElementById('template-select-screen').classList.add('hidden');
  document.getElementById('dashboard-screen').classList.remove('hidden');
  
  updatePreview();
  triggerAutosave();
  showToast(`Canvas set to ${templateId.replace('-', ' ').toUpperCase()}`, "success");
}

// ==========================================================================
// RESUME SERVER PERSISTENCE & SYNC
// ==========================================================================

async function loadResumeDataFromServer() {
  updateAutosaveStatus('loading');
  try {
    const response = await fetch(`${API_BASE_URL}/resume`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    
    if (response.ok) {
      const serverData = await response.json();
      if (serverData && Object.keys(serverData).length > 0) {
        resumeData = serverData;
        populateFormsFromData();
        showToast("Resume loaded from cloud", "success");
      }
    } else if (response.status === 404) {
      // No resume on server, save initial empty/local structure
      await saveResumeDataToServer(true);
    }
    updateAutosaveStatus('saved');
  } catch (error) {
    console.error('Error fetching resume:', error);
    updateAutosaveStatus('offline');
    showToast("Cloud sync offline - using local workspace", "warning");
  }
  
  updatePreview();
}

async function saveResumeDataToServer(silent = false) {
  if (!authToken) return;
  
  try {
    const response = await fetch(`${API_BASE_URL}/resume`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authToken}`
      },
      body: JSON.stringify(resumeData)
    });
    
    if (!response.ok) {
      throw new Error("Cloud save failed");
    }
    
    updateAutosaveStatus('saved');
    if (!silent) {
      showToast("Resume auto-saved to cloud", "success");
    }
  } catch (error) {
    console.error('Error saving resume:', error);
    updateAutosaveStatus('offline');
  }
}

function triggerAutosave() {
  updateAutosaveStatus('saving');
  
  if (autosaveTimeout) {
    clearTimeout(autosaveTimeout);
  }
  
  // Save locally first
  localStorage.setItem(`ra_local_resume_${currentUser?.email}`, JSON.stringify(resumeData));
  
  // Debounce server save by 1.2 seconds
  autosaveTimeout = setTimeout(() => {
    saveResumeDataToServer(true);
  }, 1200);
}

function updateAutosaveStatus(state) {
  const statusEl = document.getElementById('save-status');
  const iconEl = statusEl.previousElementSibling;
  
  if (state === 'saving') {
    statusEl.textContent = 'Saving modifications...';
    iconEl.setAttribute('data-lucide', 'loader-2');
    iconEl.classList.add('animate-spin');
  } else if (state === 'saved') {
    statusEl.textContent = 'Synced with Cloud';
    iconEl.setAttribute('data-lucide', 'cloud-check');
    iconEl.classList.remove('animate-spin');
  } else if (state === 'loading') {
    statusEl.textContent = 'Loading resume...';
    iconEl.setAttribute('data-lucide', 'cloud-lightning');
    iconEl.classList.add('animate-spin');
  } else {
    statusEl.textContent = 'Saved Locally (Offline)';
    iconEl.setAttribute('data-lucide', 'wifi-off');
    iconEl.classList.remove('animate-spin');
  }
  lucide.createIcons();
}

// ==========================================================================
// FORM MANAGEMENT & RENDERING
// ==========================================================================

function switchEditorTab(tabId) {
  // Tabs styling
  const tabs = document.querySelectorAll('.editor-tab');
  tabs.forEach(t => t.classList.remove('active'));
  
  // Find correct tab and activate
  const activeTab = Array.from(tabs).find(t => t.getAttribute('onclick').includes(tabId));
  if (activeTab) activeTab.classList.add('active');
  
  // Show active panel content
  const panels = document.querySelectorAll('.panel-content');
  panels.forEach(p => p.classList.remove('active'));
  document.getElementById(`panel-${tabId}`).classList.add('active');
}

function switchPreviewTab(tabId) {
  const tabs = document.querySelectorAll('.preview-tab');
  tabs.forEach(t => t.classList.remove('active'));
  
  document.getElementById(`tab-preview-${tabId}`).classList.add('active');
  
  const panes = document.querySelectorAll('.pane-content');
  panes.forEach(p => p.classList.remove('active'));
  
  const targetPaneId = tabId === 'ats' ? 'pane-ats-optimizer' : 'pane-live-preview';
  const targetPane = document.getElementById(targetPaneId);
  if (targetPane) {
    targetPane.classList.add('active');
  }
  
  if (tabId === 'ats') {
    runAtsAnalyzer();
  }
}

function addDefaultItemsIfEmpty() {
  if (resumeData.experience.length === 0) {
    resumeData.experience.push({ title: '', company: '', location: '', date: '', description: '' });
  }
  if (resumeData.education.length === 0) {
    resumeData.education.push({ degree: '', school: '', location: '', date: '', details: '' });
  }
  if (resumeData.projects.length === 0) {
    resumeData.projects.push({ name: '', tech: '', description: '', link: '' });
  }
}

function populateFormsFromData() {
  document.getElementById('input-fullname').value = resumeData.fullname || '';
  document.getElementById('input-jobtitle').value = resumeData.jobtitle || '';
  document.getElementById('input-email').value = resumeData.email || '';
  document.getElementById('input-phone').value = resumeData.phone || '';
  document.getElementById('input-location').value = resumeData.location || '';
  document.getElementById('input-website').value = resumeData.website || '';
  document.getElementById('input-linkedin').value = resumeData.linkedin || '';
  document.getElementById('input-summary').value = resumeData.summary || '';
  document.getElementById('input-skills').value = resumeData.skills || '';
  
  if (document.getElementById('font-select')) {
    document.getElementById('font-select').value = resumeData.font || 'var(--font-body)';
  }
  if (document.getElementById('align-select')) {
    document.getElementById('align-select').value = resumeData.align || 'center';
  }
  
  renderExperienceList();
  renderEducationList();
  renderProjectsList();
}

function captureFormData() {
  resumeData.fullname = document.getElementById('input-fullname').value;
  resumeData.jobtitle = document.getElementById('input-jobtitle').value;
  resumeData.email = document.getElementById('input-email').value;
  resumeData.phone = document.getElementById('input-phone').value;
  resumeData.location = document.getElementById('input-location').value;
  resumeData.website = document.getElementById('input-website').value;
  resumeData.linkedin = document.getElementById('input-linkedin').value;
  resumeData.summary = document.getElementById('input-summary').value;
  resumeData.skills = document.getElementById('input-skills').value;
  
  if (document.getElementById('font-select')) {
    resumeData.font = document.getElementById('font-select').value;
  }
  if (document.getElementById('align-select')) {
    resumeData.align = document.getElementById('align-select').value;
  }
}

// 1. Experience Lists Builders
function renderExperienceList() {
  const container = document.getElementById('experience-list');
  container.innerHTML = '';
  
  resumeData.experience.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'card-item';
    card.innerHTML = `
      <button class="btn-remove-item" onclick="removeExperienceItem(${index})" title="Delete Work History">
        <i data-lucide="trash-2"></i>
      </button>
      <div class="form-row">
        <div class="form-group col-6">
          <label>Job Title</label>
          <input type="text" value="${item.title || ''}" placeholder="e.g. Lead Engineer" oninput="updateExperienceField(${index}, 'title', this.value)">
        </div>
        <div class="form-group col-6">
          <label>Company / Employer</label>
          <input type="text" value="${item.company || ''}" placeholder="e.g. Acme Corp" oninput="updateExperienceField(${index}, 'company', this.value)">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group col-6">
          <label>Date / Timeframe</label>
          <input type="text" value="${item.date || ''}" placeholder="e.g. Jan 2022 - Present" oninput="updateExperienceField(${index}, 'date', this.value)">
        </div>
        <div class="form-group col-6">
          <label>Location</label>
          <input type="text" value="${item.location || ''}" placeholder="e.g. Boston, MA (Hybrid)" oninput="updateExperienceField(${index}, 'location', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Roles & Responsibilities (One per line starting with '-')</label>
        <textarea rows="4" placeholder="- Developed React applications leading to 30% page load speedups\n- Managed a team of 4 junior developers" oninput="updateExperienceField(${index}, 'description', this.value)">${item.description || ''}</textarea>
      </div>
    `;
    container.appendChild(card);
  });
  lucide.createIcons();
}

function addExperienceItem() {
  resumeData.experience.push({ title: '', company: '', location: '', date: '', description: '' });
  renderExperienceList();
  updatePreview();
  triggerAutosave();
}

function removeExperienceItem(index) {
  if (resumeData.experience.length <= 1) {
    showToast("Must have at least one experience block", "warning");
    return;
  }
  resumeData.experience.splice(index, 1);
  renderExperienceList();
  updatePreview();
  triggerAutosave();
}

function updateExperienceField(index, field, value) {
  resumeData.experience[index][field] = value;
  updatePreview();
  triggerAutosave();
}

// 2. Education Lists Builders
function renderEducationList() {
  const container = document.getElementById('education-list');
  container.innerHTML = '';
  
  resumeData.education.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'card-item';
    card.innerHTML = `
      <button class="btn-remove-item" onclick="removeEducationItem(${index})" title="Delete Academic Block">
        <i data-lucide="trash-2"></i>
      </button>
      <div class="form-row">
        <div class="form-group col-6">
          <label>Degree / Certificate</label>
          <input type="text" value="${item.degree || ''}" placeholder="e.g. B.S. Computer Science" oninput="updateEducationField(${index}, 'degree', this.value)">
        </div>
        <div class="form-group col-6">
          <label>School / Institution</label>
          <input type="text" value="${item.school || ''}" placeholder="e.g. Stanford University" oninput="updateEducationField(${index}, 'school', this.value)">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group col-6">
          <label>Date Range</label>
          <input type="text" value="${item.date || ''}" placeholder="e.g. 2018 - 2022" oninput="updateEducationField(${index}, 'date', this.value)">
        </div>
        <div class="form-group col-6">
          <label>School Location</label>
          <input type="text" value="${item.location || ''}" placeholder="e.g. Stanford, CA" oninput="updateEducationField(${index}, 'location', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Honors / Achievements / Details</label>
        <input type="text" value="${item.details || ''}" placeholder="e.g. GPA 3.9/4.0, Magna Cum Laude" oninput="updateEducationField(${index}, 'details', this.value)">
      </div>
    `;
    container.appendChild(card);
  });
  lucide.createIcons();
}

function addEducationItem() {
  resumeData.education.push({ degree: '', school: '', location: '', date: '', details: '' });
  renderEducationList();
  updatePreview();
  triggerAutosave();
}

function removeEducationItem(index) {
  if (resumeData.education.length <= 1) {
    showToast("Must have at least one education block", "warning");
    return;
  }
  resumeData.education.splice(index, 1);
  renderEducationList();
  updatePreview();
  triggerAutosave();
}

function updateEducationField(index, field, value) {
  resumeData.education[index][field] = value;
  updatePreview();
  triggerAutosave();
}

// 3. Projects Lists Builders
function renderProjectsList() {
  const container = document.getElementById('projects-list');
  container.innerHTML = '';
  
  resumeData.projects.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'card-item';
    card.innerHTML = `
      <button class="btn-remove-item" onclick="removeProjectItem(${index})" title="Delete Project Block">
        <i data-lucide="trash-2"></i>
      </button>
      <div class="form-row">
        <div class="form-group col-6">
          <label>Project Name</label>
          <input type="text" value="${item.name || ''}" placeholder="e.g. E-Commerce Platform" oninput="updateProjectField(${index}, 'name', this.value)">
        </div>
        <div class="form-group col-6">
          <label>Tech Stack / Technologies</label>
          <input type="text" value="${item.tech || ''}" placeholder="e.g. React, Node.js, PostgreSQL" oninput="updateProjectField(${index}, 'tech', this.value)">
        </div>
      </div>
      <div class="form-row">
        <div class="form-group col-12">
          <label>Project URL / Link</label>
          <input type="text" value="${item.link || ''}" placeholder="e.g. github.com/username/project" oninput="updateProjectField(${index}, 'link', this.value)">
        </div>
      </div>
      <div class="form-group">
        <label>Project Highlights</label>
        <textarea rows="3" placeholder="Describe the project achievements and your contributions..." oninput="updateProjectField(${index}, 'description', this.value)">${item.description || ''}</textarea>
      </div>
    `;
    container.appendChild(card);
  });
  lucide.createIcons();
}

function addProjectItem() {
  resumeData.projects.push({ name: '', tech: '', description: '', link: '' });
  renderProjectsList();
  updatePreview();
  triggerAutosave();
}

function removeProjectItem(index) {
  if (resumeData.projects.length <= 1) {
    showToast("Must have at least one project block", "warning");
    return;
  }
  resumeData.projects.splice(index, 1);
  renderProjectsList();
  updatePreview();
  triggerAutosave();
}

function updateProjectField(index, field, value) {
  resumeData.projects[index][field] = value;
  updatePreview();
  triggerAutosave();
}

// 4. Quick add skills helper
function quickAddSkill(skill) {
  const inputEl = document.getElementById('input-skills');
  let currentVal = inputEl.value.trim();
  
  if (currentVal) {
    const list = currentVal.split(',').map(s => s.trim().toLowerCase());
    if (list.includes(skill.toLowerCase())) {
      showToast(`'${skill}' is already in your skills list`, "info");
      return;
    }
    inputEl.value = `${currentVal}, ${skill}`;
  } else {
    inputEl.value = skill;
  }
  
  captureFormData();
  updatePreview();
  triggerAutosave();
}

// ==========================================================================
// RESUME RENDER ENGINE
// ==========================================================================

function changeTemplate() {
  currentTemplate = document.getElementById('template-select').value;
  resumeData.template = currentTemplate;
  
  const sheet = document.getElementById('resume-preview-sheet');
  sheet.className = `resume-sheet ${currentTemplate}`;
  
  showToast(`Template changed to ${currentTemplate.replace('-', ' ').toUpperCase()}`, "success");
  updatePreview();
  triggerAutosave();
  runAtsAnalyzer(); // Changing template impacts style compatibility checks
}

function changeAccentColor(color, btnEl) {
  accentColor = color;
  
  // Highlight active button
  const btns = document.querySelectorAll('.color-btn');
  btns.forEach(b => b.classList.remove('active'));
  btnEl.classList.add('active');
  
  updatePreview();
}

function changeFont() {
  captureFormData();
  updatePreview();
  triggerAutosave();
}

function changeAlignment() {
  captureFormData();
  updatePreview();
  triggerAutosave();
}

function changeDescAlignment() {
  captureFormData();
  updatePreview();
  triggerAutosave();
}

function updatePreview() {
  captureFormData();
  const sheet = document.getElementById('resume-preview-sheet');
  
  // Apply Accent CSS custom property dynamically on the resume sheet container
  sheet.style.setProperty('--accent-color', accentColor);
  sheet.style.setProperty('--accent-light', hexToRgba(accentColor, 0.1));
  
  // Apply custom font and header alignment
  sheet.style.setProperty('--resume-font', resumeData.font || 'var(--font-body)');
  sheet.style.setProperty('--header-align', resumeData.align || 'center');
  sheet.style.setProperty('--header-justify', (resumeData.align === 'left' ? 'flex-start' : 'center'));
  sheet.style.setProperty('--description-align', resumeData.descAlign || 'left');

  // Render HTML based on template selection
  if (currentTemplate === 'ats-clean') {
    sheet.innerHTML = renderAtsCleanTemplate();
  } else if (currentTemplate === 'modern-sidebar') {
    sheet.innerHTML = renderModernSidebarTemplate();
  } else if (currentTemplate === 'creative-tech') {
    sheet.innerHTML = renderCreativeTechTemplate();
  } else if (currentTemplate === 'executive-elite') {
    sheet.innerHTML = renderExecutiveEliteTemplate();
  } else if (currentTemplate === 'elegant-minimalist') {
    sheet.innerHTML = renderElegantMinimalistTemplate();
  }
}

// Color Converter Helper
function hexToRgba(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// --- TEMPLATE RENDERING FUNCTIONS ---

function renderAtsCleanTemplate() {
  const emailHtml = resumeData.email ? `<span><i data-lucide="mail" style="width:11px; height:11px;"></i> ${resumeData.email}</span>` : '';
  const phoneHtml = resumeData.phone ? `<span><i data-lucide="phone" style="width:11px; height:11px;"></i> ${resumeData.phone}</span>` : '';
  const locationHtml = resumeData.location ? `<span><i data-lucide="map-pin" style="width:11px; height:11px;"></i> ${resumeData.location}</span>` : '';
  const websiteHtml = resumeData.website ? `<span><i data-lucide="globe" style="width:11px; height:11px;"></i> ${resumeData.website}</span>` : '';
  const linkedinHtml = resumeData.linkedin ? `<span><i data-lucide="linkedin" style="width:11px; height:11px;"></i> ${resumeData.linkedin}</span>` : '';

  const contactString = [emailHtml, phoneHtml, locationHtml, websiteHtml, linkedinHtml].filter(Boolean).join(' | ');

  // Summary
  const summaryHtml = resumeData.summary ? `
    <div class="resume-section">
      <div class="section-title">Professional Summary</div>
      <p class="summary-text">${resumeData.summary}</p>
    </div>
  ` : '';

  // Experience
  let experienceHtml = '';
  if (resumeData.experience.some(exp => exp.title || exp.company)) {
    const itemsHtml = resumeData.experience.map(exp => {
      if (!exp.title && !exp.company) return '';
      
      const bulletsList = exp.description
        ? exp.description.split('\n').map(line => {
            const clean = line.replace(/^-\s*/, '').trim();
            return clean ? `<li>${clean}</li>` : '';
          }).join('')
        : '';

      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <span>${exp.title || 'Job Title'}</span>
            <span>${exp.date || 'Date Range'}</span>
          </div>
          <div class="timeline-subheader">
            <span>${exp.company || 'Company Name'}</span>
            <span>${exp.location || 'Location'}</span>
          </div>
          ${bulletsList ? `<ul class="timeline-desc">${bulletsList}</ul>` : ''}
        </div>
      `;
    }).join('');
    
    experienceHtml = `
      <div class="resume-section">
        <div class="section-title">Work Experience</div>
        ${itemsHtml}
      </div>
    `;
  }

  // Education
  let educationHtml = '';
  if (resumeData.education.some(edu => edu.degree || edu.school)) {
    const itemsHtml = resumeData.education.map(edu => {
      if (!edu.degree && !edu.school) return '';
      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <span>${edu.degree || 'Degree / Certificate'}</span>
            <span>${edu.date || 'Date'}</span>
          </div>
          <div class="timeline-subheader">
            <span>${edu.school || 'School/University'}</span>
            <span>${edu.location || 'Location'}</span>
          </div>
          ${edu.details ? `<p style="font-size:11px; color:#4b5563; margin-top:2px;">${edu.details}</p>` : ''}
        </div>
      `;
    }).join('');

    educationHtml = `
      <div class="resume-section">
        <div class="section-title">Education</div>
        ${itemsHtml}
      </div>
    `;
  }

  // Skills
  let skillsHtml = '';
  if (resumeData.skills.trim()) {
    const skillsList = resumeData.skills.split(',').map(s => s.trim()).filter(Boolean);
    skillsHtml = `
      <div class="resume-section">
        <div class="section-title">Skills & Competencies</div>
        <div class="skills-list-grid">
          ${skillsList.map(s => `<span class="skill-item-text">${s}</span>`).join(' • ')}
        </div>
      </div>
    `;
  }

  // Projects
  let projectsHtml = '';
  if (resumeData.projects.some(proj => proj.name)) {
    const itemsHtml = resumeData.projects.map(proj => {
      if (!proj.name) return '';
      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <span>${proj.name} ${proj.tech ? `<span style="font-weight: 500; font-size:11px; color:#4b5563;">(${proj.tech})</span>` : ''}</span>
            <span>${proj.link || ''}</span>
          </div>
          <p style="margin-top: 4px; font-size:11.5px;">${proj.description || ''}</p>
        </div>
      `;
    }).join('');

    projectsHtml = `
      <div class="resume-section">
        <div class="section-title">Key Projects</div>
        ${itemsHtml}
      </div>
    `;
  }

  return `
    <div class="resume-header">
      <h1>${resumeData.fullname || 'Your Full Name'}</h1>
      <div class="title">${resumeData.jobtitle || 'Professional Title'}</div>
      <div class="contact-row">${contactString}</div>
    </div>
    ${summaryHtml}
    ${experienceHtml}
    ${educationHtml}
    ${skillsHtml}
    ${projectsHtml}
  `;
}

function renderModernSidebarTemplate() {
  const contactList = [
    resumeData.email ? `<div><strong>Email:</strong> ${resumeData.email}</div>` : '',
    resumeData.phone ? `<div><strong>Phone:</strong> ${resumeData.phone}</div>` : '',
    resumeData.location ? `<div><strong>Loc:</strong> ${resumeData.location}</div>` : '',
    resumeData.website ? `<div><strong>Web:</strong> ${resumeData.website}</div>` : '',
    resumeData.linkedin ? `<div><strong>IN:</strong> ${resumeData.linkedin}</div>` : ''
  ].filter(Boolean).join('');

  // Skills
  const skillsList = resumeData.skills.split(',').map(s => s.trim()).filter(Boolean);
  const skillsHtml = skillsList.map(s => `<span class="sidebar-skill-tag">${s}</span>`).join('');

  // Education
  const educationHtml = resumeData.education.map(edu => {
    if (!edu.degree && !edu.school) return '';
    return `
      <div style="margin-bottom: 12px; font-size: 11px;">
        <div style="font-weight:700;">${edu.degree}</div>
        <div style="color:var(--accent-color); font-weight:500;">${edu.school}</div>
        <div style="color:#6b7280;">${edu.date}</div>
      </div>
    `;
  }).join('');

  // Main columns
  const summaryHtml = resumeData.summary ? `
    <div>
      <div class="main-section-title">Profile</div>
      <p class="summary-box">${resumeData.summary}</p>
    </div>
  ` : '';

  // Experience
  let experienceHtml = '';
  if (resumeData.experience.some(exp => exp.title || exp.company)) {
    const items = resumeData.experience.map(exp => {
      if (!exp.title && !exp.company) return '';
      const bulletsList = exp.description
        ? exp.description.split('\n').map(line => {
            const clean = line.replace(/^-\s*/, '').trim();
            return clean ? `<li>${clean}</li>` : '';
          }).join('')
        : '';
      return `
        <div class="timeline-entry">
          <div class="entry-header">
            <span class="entry-title">${exp.title}</span>
            <span class="entry-date">${exp.date}</span>
          </div>
          <div class="entry-company">${exp.company} <span style="color:#6b7280; font-weight:normal; font-size:11px;">${exp.location ? `| ${exp.location}` : ''}</span></div>
          ${bulletsList ? `<ul class="entry-bullets">${bulletsList}</ul>` : ''}
        </div>
      `;
    }).join('');
    experienceHtml = `
      <div>
        <div class="main-section-title">Experience</div>
        ${items}
      </div>
    `;
  }

  // Projects
  let projectsHtml = '';
  if (resumeData.projects.some(proj => proj.name)) {
    const items = resumeData.projects.map(proj => {
      if (!proj.name) return '';
      return `
        <div class="timeline-entry">
          <div class="entry-header">
            <span class="entry-title">${proj.name}</span>
            <span class="entry-date" style="font-weight:normal; font-size:11px;">${proj.link || ''}</span>
          </div>
          ${proj.tech ? `<div style="font-size:10px; color:#4b5563; font-weight:500;">Stack: ${proj.tech}</div>` : ''}
          <p style="font-size:11.5px; margin-top:3px;">${proj.description}</p>
        </div>
      `;
    }).join('');
    projectsHtml = `
      <div>
        <div class="main-section-title">Featured Projects</div>
        ${items}
      </div>
    `;
  }

  return `
    <div class="sidebar">
      <div class="sidebar-accent-block">
        <h1>${resumeData.fullname || 'Your Name'}</h1>
        <div class="title">${resumeData.jobtitle || 'Professional Title'}</div>
      </div>
      
      ${contactList ? `<div class="sidebar-section"><h3>Contact</h3><div class="sidebar-contact-list">${contactList}</div></div>` : ''}
      ${skillsHtml ? `<div class="sidebar-section"><h3>Skills</h3><div class="sidebar-skills-flex">${skillsHtml}</div></div>` : ''}
      ${educationHtml ? `<div class="sidebar-section"><h3>Education</h3><div>${educationHtml}</div></div>` : ''}
    </div>
    <div class="main-content">
      ${summaryHtml}
      ${experienceHtml}
      ${projectsHtml}
    </div>
  `;
}

function renderCreativeTechTemplate() {
  const contactRow = [
    resumeData.email ? `<span>Email: ${resumeData.email}</span>` : '',
    resumeData.phone ? `<span>Tel: ${resumeData.phone}</span>` : '',
    resumeData.location ? `<span>Loc: ${resumeData.location}</span>` : '',
    resumeData.website ? `<span>Portfolio: ${resumeData.website}</span>` : '',
    resumeData.linkedin ? `<span>IN: ${resumeData.linkedin}</span>` : ''
  ].filter(Boolean).join(' • ');

  const summaryHtml = resumeData.summary ? `
    <div class="tech-section">
      <div class="tech-section-title">Summary</div>
      <p style="line-height:1.45;">${resumeData.summary}</p>
    </div>
  ` : '';

  const skillsList = resumeData.skills.split(',').map(s => s.trim()).filter(Boolean);
  const skillsHtml = skillsList.length ? `
    <div class="tech-section">
      <div class="tech-section-title">Technologies & Stack</div>
      <div class="tech-skills-grid">
        ${skillsList.map(s => `<span class="tech-skill-pill">${s}</span>`).join('')}
      </div>
    </div>
  ` : '';

  const experienceHtml = resumeData.experience.some(exp => exp.title) ? `
    <div class="tech-section">
      <div class="tech-section-title">Work Experience</div>
      ${resumeData.experience.map(exp => {
        if (!exp.title) return '';
        const bullets = exp.description
          ? exp.description.split('\n').map(line => {
              const clean = line.replace(/^-\s*/, '').trim();
              return clean ? `<li>${clean}</li>` : '';
            }).join('')
          : '';
        return `
          <div class="tech-item">
            <div class="tech-item-title">
              <span>${exp.title}</span>
              <span style="font-weight:normal; font-size:11px; color:#64748b;">${exp.date}</span>
            </div>
            <div class="tech-item-subtitle">${exp.company} ${exp.location ? `| ${exp.location}` : ''}</div>
            ${bullets ? `<ul class="tech-bullets">${bullets}</ul>` : ''}
          </div>
        `;
      }).join('')}
    </div>
  ` : '';

  const educationHtml = resumeData.education.some(edu => edu.degree) ? `
    <div class="tech-section">
      <div class="tech-section-title">Education</div>
      ${resumeData.education.map(edu => {
        if (!edu.degree) return '';
        return `
          <div class="tech-item">
            <div class="tech-item-title">
              <span>${edu.degree}</span>
              <span style="font-weight:normal; font-size:11px; color:#64748b;">${edu.date}</span>
            </div>
            <div style="font-size:11px; font-weight:600; color:#475569;">${edu.school} (${edu.location})</div>
            ${edu.details ? `<p style="font-size:10.5px; color:#64748b; margin-top:2px;">${edu.details}</p>` : ''}
          </div>
        `;
      }).join('')}
    </div>
  ` : '';

  return `
    <div class="tech-header">
      <div>
        <h1>${resumeData.fullname || 'Candidate Name'}</h1>
        <div class="title">${resumeData.jobtitle || 'Software Architect'}</div>
      </div>
      <div class="contact-grid">
        ${resumeData.email ? `<div><strong>Email:</strong> ${resumeData.email}</div>` : ''}
        ${resumeData.phone ? `<div><strong>Phone:</strong> ${resumeData.phone}</div>` : ''}
        ${resumeData.location ? `<div><strong>Loc:</strong> ${resumeData.location}</div>` : ''}
        ${resumeData.linkedin ? `<div><strong>IN:</strong> ${resumeData.linkedin}</div>` : ''}
      </div>
    </div>
    ${summaryHtml}
    ${skillsHtml}
    ${experienceHtml}
    ${educationHtml}
  `;
}

function renderExecutiveEliteTemplate() {
  const emailHtml = resumeData.email ? `<span><i data-lucide="mail" style="width:11px; height:11px;"></i> ${resumeData.email}</span>` : '';
  const phoneHtml = resumeData.phone ? `<span><i data-lucide="phone" style="width:11px; height:11px;"></i> ${resumeData.phone}</span>` : '';
  const locationHtml = resumeData.location ? `<span><i data-lucide="map-pin" style="width:11px; height:11px;"></i> ${resumeData.location}</span>` : '';
  const websiteHtml = resumeData.website ? `<span><i data-lucide="globe" style="width:11px; height:11px;"></i> ${resumeData.website}</span>` : '';
  const linkedinHtml = resumeData.linkedin ? `<span><i data-lucide="linkedin" style="width:11px; height:11px;"></i> ${resumeData.linkedin}</span>` : '';

  const contactString = [emailHtml, phoneHtml, locationHtml, websiteHtml, linkedinHtml].filter(Boolean).join(' • ');

  // Summary
  const summaryHtml = resumeData.summary ? `
    <div class="executive-section">
      <div class="section-title">Professional Summary</div>
      <p class="summary-text" style="text-align: justify;">${resumeData.summary}</p>
    </div>
  ` : '';

  // Experience
  let experienceHtml = '';
  if (resumeData.experience.some(exp => exp.title || exp.company)) {
    const itemsHtml = resumeData.experience.map(exp => {
      if (!exp.title && !exp.company) return '';
      
      const bulletsList = exp.description
        ? exp.description.split('\n').map(line => {
            const clean = line.replace(/^-\s*/, '').trim();
            return clean ? `<li>${clean}</li>` : '';
          }).join('')
        : '';

      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <strong>${exp.title || 'Job Title'}</strong>
            <strong>${exp.date || 'Date Range'}</strong>
          </div>
          <div class="timeline-subheader">
            <span>${exp.company || 'Company Name'}</span>
            <span>${exp.location || 'Location'}</span>
          </div>
          ${bulletsList ? `<ul class="timeline-desc">${bulletsList}</ul>` : ''}
        </div>
      `;
    }).join('');
    
    experienceHtml = `
      <div class="executive-section">
        <div class="section-title">Professional Experience</div>
        ${itemsHtml}
      </div>
    `;
  }

  // Education
  let educationHtml = '';
  if (resumeData.education.some(edu => edu.degree || edu.school)) {
    const itemsHtml = resumeData.education.map(edu => {
      if (!edu.degree && !edu.school) return '';
      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <strong>${edu.degree || 'Degree / Certificate'}</strong>
            <strong>${edu.date || 'Date'}</strong>
          </div>
          <div class="timeline-subheader">
            <span>${edu.school || 'School/University'}</span>
            <span>${edu.location || 'Location'}</span>
          </div>
          ${edu.details ? `<p style="font-size:10.5px; color:#44403c; margin-top:2px; font-style:italic;">${edu.details}</p>` : ''}
        </div>
      `;
    }).join('');

    educationHtml = `
      <div class="executive-section">
        <div class="section-title">Education & Credentials</div>
        ${itemsHtml}
      </div>
    `;
  }

  // Skills
  let skillsHtml = '';
  if (resumeData.skills.trim()) {
    const skillsList = resumeData.skills.split(',').map(s => s.trim()).filter(Boolean);
    skillsHtml = `
      <div class="executive-section">
        <div class="section-title">Skills & Expertise</div>
        <p class="skills-row">${skillsList.join(' • ')}</p>
      </div>
    `;
  }

  // Projects
  let projectsHtml = '';
  if (resumeData.projects.some(proj => proj.name)) {
    const itemsHtml = resumeData.projects.map(proj => {
      if (!proj.name) return '';
      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <strong>${proj.name} ${proj.tech ? `<span style="font-weight: 500; font-size:11px; color:#44403c;">(${proj.tech})</span>` : ''}</strong>
            <span>${proj.link || ''}</span>
          </div>
          <p style="margin-top: 3px; font-size:11px;">${proj.description || ''}</p>
        </div>
      `;
    }).join('');

    projectsHtml = `
      <div class="executive-section">
        <div class="section-title">Key Projects</div>
        ${itemsHtml}
      </div>
    `;
  }

  return `
    <div class="executive-header">
      <h1>${resumeData.fullname || 'Your Full Name'}</h1>
      <div class="title">${resumeData.jobtitle || 'Professional Title'}</div>
      <div class="contact-row">${contactString}</div>
    </div>
    ${summaryHtml}
    ${experienceHtml}
    ${educationHtml}
    ${skillsHtml}
    ${projectsHtml}
  `;
}

function renderElegantMinimalistTemplate() {
  const emailHtml = resumeData.email ? `<span>Email: ${resumeData.email}</span>` : '';
  const phoneHtml = resumeData.phone ? `<span>Phone: ${resumeData.phone}</span>` : '';
  const locationHtml = resumeData.location ? `<span>Loc: ${resumeData.location}</span>` : '';
  const websiteHtml = resumeData.website ? `<span>Web: ${resumeData.website}</span>` : '';
  const linkedinHtml = resumeData.linkedin ? `<span>IN: ${resumeData.linkedin}</span>` : '';

  const contactString = [emailHtml, phoneHtml, locationHtml, websiteHtml, linkedinHtml].filter(Boolean).join(' • ');

  // Summary
  const summaryHtml = resumeData.summary ? `
    <div class="minimal-section">
      <div class="section-title">Profile</div>
      <div class="section-content">
        <p class="summary-text">${resumeData.summary}</p>
      </div>
    </div>
  ` : '';

  // Experience
  let experienceHtml = '';
  if (resumeData.experience.some(exp => exp.title || exp.company)) {
    const itemsHtml = resumeData.experience.map(exp => {
      if (!exp.title && !exp.company) return '';
      
      const bulletsList = exp.description
        ? exp.description.split('\n').map(line => {
            const clean = line.replace(/^-\s*/, '').trim();
            return clean ? `<li>${clean}</li>` : '';
          }).join('')
        : '';

      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <span>${exp.title || 'Job Title'}</span>
            <span>${exp.date || 'Date Range'}</span>
          </div>
          <div class="timeline-subheader">
            <span>${exp.company || 'Company Name'}</span>
            <span>${exp.location || 'Location'}</span>
          </div>
          ${bulletsList ? `<ul class="timeline-desc">${bulletsList}</ul>` : ''}
        </div>
      `;
    }).join('');
    
    experienceHtml = `
      <div class="minimal-section">
        <div class="section-title">Experience</div>
        <div class="section-content">
          ${itemsHtml}
        </div>
      </div>
    `;
  }

  // Education
  let educationHtml = '';
  if (resumeData.education.some(edu => edu.degree || edu.school)) {
    const itemsHtml = resumeData.education.map(edu => {
      if (!edu.degree && !edu.school) return '';
      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <span>${edu.degree || 'Degree / Certificate'}</span>
            <span>${edu.date || 'Date'}</span>
          </div>
          <div class="timeline-subheader">
            <span>${edu.school || 'School/University'}</span>
            <span>${edu.location || 'Location'}</span>
          </div>
          ${edu.details ? `<p style="font-size:10.5px; color:#71717a; margin-top:2px;">${edu.details}</p>` : ''}
        </div>
      `;
    }).join('');

    educationHtml = `
      <div class="minimal-section">
        <div class="section-title">Education</div>
        <div class="section-content">
          ${itemsHtml}
        </div>
      </div>
    `;
  }

  // Skills
  let skillsHtml = '';
  if (resumeData.skills.trim()) {
    const skillsList = resumeData.skills.split(',').map(s => s.trim()).filter(Boolean);
    skillsHtml = `
      <div class="minimal-section">
        <div class="section-title">Expertise</div>
        <div class="section-content">
          <div class="skills-flex">
            ${skillsList.map(s => `<span class="skill-badge">${s}</span>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // Projects
  let projectsHtml = '';
  if (resumeData.projects.some(proj => proj.name)) {
    const itemsHtml = resumeData.projects.map(proj => {
      if (!proj.name) return '';
      return `
        <div class="timeline-item">
          <div class="timeline-header">
            <span>${proj.name} ${proj.tech ? `<span style="font-weight: 500; font-size:10px; color:#71717a;">(${proj.tech})</span>` : ''}</span>
            <span>${proj.link || ''}</span>
          </div>
          <p style="margin-top: 3px; font-size:11px;">${proj.description || ''}</p>
        </div>
      `;
    }).join('');

    projectsHtml = `
      <div class="minimal-section">
        <div class="section-title">Projects</div>
        <div class="section-content">
          ${itemsHtml}
        </div>
      </div>
    `;
  }

  return `
    <div class="minimal-header">
      <h1>${resumeData.fullname || 'Your Name'}</h1>
      <div class="title">${resumeData.jobtitle || 'Professional Title'}</div>
      <div class="contact-row">${contactString}</div>
    </div>
    ${summaryHtml}
    ${experienceHtml}
    ${educationHtml}
    ${skillsHtml}
    ${projectsHtml}
  `;
}

// ==========================================================================
// ATS OPTIMIZATION ENGINE
// ==========================================================================

let lastMissingKeywords = [];

function runAtsAnalyzer() {
  const jobTitleInput = document.getElementById('ats-job-title').value.toLowerCase().trim();
  const jobDescText = document.getElementById('ats-job-desc').value.toLowerCase().trim();
  
  const keywordsListContainer = document.getElementById('ats-keywords-list');
  const scoreValueEl = document.getElementById('score-value');
  const scoreFillCircle = document.getElementById('score-circle-fill');
  const scoreMessageEl = document.getElementById('score-message');
  
  if (!jobDescText) {
    keywordsListContainer.innerHTML = '<p class="empty-keywords-msg">No keywords found. Paste job description above.</p>';
    scoreValueEl.textContent = '0%';
    scoreFillCircle.style.strokeDashoffset = '251.2';
    scoreMessageEl.textContent = 'Paste a job description to get analyzed';
    updateChecklist(false, false, false, false, 0);
    return;
  }

  // Extract keywords from job description
  const jobWords = jobDescText.match(/[a-z+#-]{3,}/g) || [];
  const freqMap = {};
  
  jobWords.forEach(w => {
    if (!STOPWORDS.has(w)) {
      freqMap[w] = (freqMap[w] || 0) + 1;
    }
  });

  // Sort keywords by frequency to extract the top important keywords
  const sortedKeywords = Object.keys(freqMap)
    .sort((a, b) => freqMap[b] - freqMap[a])
    .slice(0, 16); // Top 16 keywords
    
  if (sortedKeywords.length === 0) {
    keywordsListContainer.innerHTML = '<p class="empty-keywords-msg">No important keywords detected. Check input.</p>';
    return;
  }

  // Build check text combining all user inputs for scanning
  const resumeTextPool = [
    resumeData.fullname,
    resumeData.jobtitle,
    resumeData.summary,
    resumeData.skills,
    resumeData.experience.map(e => `${e.title} ${e.company} ${e.description}`).join(' '),
    resumeData.projects.map(p => `${p.name} ${p.tech} ${p.description}`).join(' ')
  ].join(' ').toLowerCase();

  let matchedCount = 0;
  keywordsListContainer.innerHTML = '';
  lastMissingKeywords = []; // Reset missing tracking
  
  sortedKeywords.forEach(keyword => {
    // Escape keyword for simple regex checks (e.g. C++ or Node.js)
    const escapedKeyword = keyword.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
    const regex = new RegExp(`\\b${escapedKeyword}\\b`, 'i');
    
    // Skills comma-separated string exact match checks bypasses boundary constraint issues on tech terms
    const isMatched = regex.test(resumeTextPool) || resumeTextPool.includes(keyword);
    
    const badge = document.createElement('span');
    badge.className = `keyword-badge ${isMatched ? 'matched' : 'missing'}`;
    
    if (isMatched) {
      matchedCount++;
      badge.innerHTML = `<i data-lucide="check" style="width:10px; height:10px;"></i> ${keyword}`;
    } else {
      lastMissingKeywords.push(keyword);
      badge.innerHTML = `<i data-lucide="plus" style="width:10px; height:10px; cursor:pointer;" onclick="quickAddSkill('${keyword}')"></i> ${keyword}`;
    }
    keywordsListContainer.appendChild(badge);
  });
  
  lucide.createIcons();

  // Calculate ATS score
  // Keywords match weights 65% of score. Resume structural integrity weighs 35%.
  const keywordRatio = matchedCount / sortedKeywords.length;
  const keywordScoreVal = keywordRatio * 65;
  
  // Integrity check weights
  let integrityScore = 0;
  const hasContact = !!(resumeData.email && resumeData.phone);
  const hasHeadings = resumeData.experience.length > 0 && resumeData.education.length > 0;
  const isAtsTemplate = currentTemplate === 'ats-clean';
  const hasJobTitleMatched = jobTitleInput ? resumeTextPool.includes(jobTitleInput) : true;
  
  if (hasContact) integrityScore += 10;
  if (hasHeadings) integrityScore += 10;
  if (isAtsTemplate) integrityScore += 10;
  if (hasJobTitleMatched) integrityScore += 5;
  
  const finalScore = Math.round(keywordScoreVal + integrityScore);
  
  // Update gauge circle
  scoreValueEl.textContent = `${finalScore}%`;
  // radius = 40, circum = 2 * PI * r = 251.2
  const strokeOffset = 251.2 - (251.2 * finalScore) / 100;
  scoreFillCircle.style.strokeDashoffset = strokeOffset;
  
  // Color code the gauge ring based on scoring ranges
  if (finalScore < 45) {
    scoreFillCircle.style.stroke = 'var(--danger)';
    scoreMessageEl.textContent = 'Critically Low Match. Optimize skills and experience descriptions.';
  } else if (finalScore < 75) {
    scoreFillCircle.style.stroke = 'var(--warning)';
    scoreMessageEl.textContent = 'Fair match score. Try to inject more missing keywords.';
  } else {
    scoreFillCircle.style.stroke = 'var(--success)';
    scoreMessageEl.textContent = 'Excellent Match! Ready to export for ATS screening.';
  }
  
  updateChecklist(hasHeadings, hasContact, isAtsTemplate, hasJobTitleMatched, keywordRatio);
  
  // Update suggestions dropdown and render suggestions
  updateAtsSuggestionDropdown();
  updateAtsSuggestions();
}

function updateChecklist(hasHeadings, hasContact, isAtsTemplate, hasJobTitleMatched, keywordRatio) {
  // Update checklist icons dynamically
  const chkHeadings = document.getElementById('chk-standard-headings');
  const chkContact = document.getElementById('chk-contact-info');
  const chkNoTables = document.getElementById('chk-no-tables');
  const chkTemplate = document.getElementById('chk-template-style');
  const chkDensity = document.getElementById('chk-keyword-density');
  
  setCheckItem(chkHeadings, hasHeadings, "Standard Headings (Experience, Education)");
  setCheckItem(chkContact, hasContact, "Contact Details Complete");
  setCheckItem(chkNoTables, isAtsTemplate, isAtsTemplate ? "Clean Parser-Friendly Structure" : "Layout overlaps possible on parser");
  setCheckItem(chkTemplate, isAtsTemplate, isAtsTemplate ? "ATS Template Selected" : "Change to ATS Clean Template for matching");
  setCheckItem(chkDensity, keywordRatio >= 0.6, `Keyword Density: ${Math.round(keywordRatio * 100)}% (Goal: >60%)`);
}

function setCheckItem(el, success, text) {
  const icon = el.querySelector('.chk-icon');
  const textEl = el.querySelector('.chk-text');
  if (textEl) {
    textEl.textContent = text;
  }
  
  if (success) {
    icon.className = 'chk-icon success';
    icon.setAttribute('data-lucide', 'check-circle');
  } else {
    icon.className = 'chk-icon danger';
    icon.setAttribute('data-lucide', 'alert-circle');
  }
  lucide.createIcons();
}

// ==========================================================================
// EXPORT RESUME AS SEARCHABLE VECTOR PDF
// ==========================================================================

function exportToPDF() {
  // Rather than canvas libraries that lock text as images, we trigger the browser print panel.
  // We configured CSS print media queries to isolate only the resume sheet, 
  // remove the entire dashboard and inputs, and output perfectly scaleable vector text.
  // The user can print or directly save to PDF using standard browser operations.
  
  showToast("Opening print dialog. Set Destination to 'Save as PDF' to export.", "info");
  
  setTimeout(() => {
    window.print();
  }, 500);
}

// ==========================================================================
// ATS CONTENT SUGGESTIONS & REWRITER ENGINE
// ==========================================================================

function updateAtsSuggestionDropdown() {
  const select = document.getElementById('suggest-section-select');
  if (!select) return;
  const currentVal = select.value;
  
  select.innerHTML = '<option value="summary">Professional Summary</option>';
  
  resumeData.experience.forEach((exp, idx) => {
    if (exp.title || exp.company) {
      const option = document.createElement('option');
      option.value = `experience-${idx}`;
      option.textContent = `Work Experience (${exp.company || exp.title || `Role ${idx + 1}`})`;
      select.appendChild(option);
    }
  });
  
  resumeData.projects.forEach((proj, idx) => {
    if (proj.name) {
      const option = document.createElement('option');
      option.value = `projects-${idx}`;
      option.textContent = `Project (${proj.name})`;
      select.appendChild(option);
    }
  });
  
  // Try to preserve previous selection if it still exists
  if (Array.from(select.options).some(o => o.value === currentVal)) {
    select.value = currentVal;
  }
}

function updateAtsSuggestions() {
  const select = document.getElementById('suggest-section-select');
  if (!select) return;
  const section = select.value;
  
  let originalText = '';
  if (section === 'summary') {
    originalText = resumeData.summary || '';
  } else if (section.startsWith('experience-')) {
    const idx = parseInt(section.split('-')[1]);
    originalText = resumeData.experience[idx]?.description || '';
  } else if (section.startsWith('projects-')) {
    const idx = parseInt(section.split('-')[1]);
    originalText = resumeData.projects[idx]?.description || '';
  }
  
  document.getElementById('suggest-original-text').textContent = originalText || '(Empty section content)';
  
  const optimizedText = generateAtsOptimizedText(section, originalText, lastMissingKeywords);
  document.getElementById('suggest-optimized-text').innerHTML = optimizedText;
}

function generateAtsOptimizedText(sectionType, originalText, missingKeywords) {
  if (!document.getElementById('ats-job-desc').value.trim()) {
    return "Suggestions will show here once you enter job details and keywords...";
  }
  
  if (missingKeywords.length === 0) {
    return "<strong>Excellent!</strong> Your content already includes all required keywords. You can format it using bullet points starting with '-' for optimal parsing.";
  }
  
  const jobTitle = document.getElementById('ats-job-title').value.trim() || resumeData.jobtitle || 'Professional';
  
  // Capitalize keywords for printing
  const keys = missingKeywords.map(k => k.charAt(0).toUpperCase() + k.slice(1));
  
  if (sectionType === 'summary') {
    // Professional summary template
    let template = `Results-driven <strong>${jobTitle}</strong> with expertise in <strong>${keys[0] || 'core systems'}</strong>`;
    if (keys[1]) template += ` and <strong>${keys[1]}</strong>`;
    template += `. Proven track record of optimizing workflow processes, driving technical strategies,`;
    if (keys[2]) template += ` and deploying high-performance <strong>${keys[2]}</strong> infrastructures`;
    if (keys[3]) template += ` inside agile <strong>${keys[3]}</strong> environments`;
    template += `. Skilled at collaborating with cross-functional teams to resolve production issues and deliver key business goals.`;
    return template;
  } else {
    // Experience/Projects bullet points template
    let bullets = [];
    
    // Bullet 1: Technical development
    let b1 = `Spearheaded software development workflows using <strong>${keys[0] || 'critical systems'}</strong>`;
    if (keys[1]) b1 += ` and <strong>${keys[1]}</strong>`;
    b1 += `, improving system scalability and application response speed by 30%.`;
    bullets.push(b1);
    
    // Bullet 2: Database / architecture
    if (keys[2]) {
      let b2 = `Architected robust data storage pipelines and microservices integrating <strong>${keys[2]}</strong>`;
      if (keys[3]) b2 += ` and <strong>${keys[3]}</strong>`;
      b2 += ` to streamline database communication and secure API transaction rates.`;
      bullets.push(b2);
    } else {
      bullets.push(`Collaborated within technical teams to translate business requirements into high-impact software solutions.`);
    }
    
    // Bullet 3: Methodologies / secondary tech
    let b3 = `Delivered production deployments using modern practices`;
    const remainingKeys = keys.slice(4);
    if (remainingKeys.length > 0) {
      b3 += `, utilizing <strong>${remainingKeys.join('</strong>, <strong>')}</strong> tools to manage deliverables.`;
    } else if (keys[keys.length - 1] && keys.length > 2) {
      b3 += ` and coordinating project sprints with <strong>${keys[keys.length - 1]}</strong> frameworks.`;
    } else {
      b3 += ` to achieve product release goals and maintain high reliability rates.`;
    }
    bullets.push(b3);
    
    return bullets.map(b => `- ${b}`).join('\n');
  }
}

function applyAtsSuggestion() {
  const select = document.getElementById('suggest-section-select');
  if (!select) return;
  const section = select.value;
  
  const optimizedEl = document.getElementById('suggest-optimized-text');
  if (!optimizedEl || optimizedEl.textContent.includes('Suggestions will show') || optimizedEl.textContent.includes('No suggestions')) {
    showToast("No optimization suggestions to apply", "warning");
    return;
  }
  
  // Extract text and strip HTML formatting tags (strong tags for keyword styling)
  let cleanText = optimizedEl.innerHTML
    .replace(/<\/?strong[^>]*>/g, '') // Remove strong tags
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
  
  // If it's experiences/projects, clean up the bullets HTML-to-text representation
  cleanText = cleanText.replace(/<br>/g, '\n').replace(/<\/?[^>]+(>|$)/g, ""); // Strip any other HTML tags
  
  if (section === 'summary') {
    resumeData.summary = cleanText;
    document.getElementById('input-summary').value = cleanText;
  } else if (section.startsWith('experience-')) {
    const idx = parseInt(section.split('-')[1]);
    resumeData.experience[idx].description = cleanText;
  } else if (section.startsWith('projects-')) {
    const idx = parseInt(section.split('-')[1]);
    resumeData.projects[idx].description = cleanText;
  }
  
  // Refresh UI and save
  populateFormsFromData();
  updatePreview();
  triggerAutosave();
  runAtsAnalyzer();
  
  showToast("Optimized text applied to your resume!", "success");
}
