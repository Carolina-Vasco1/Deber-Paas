// ========================================
// CONFIGURATION
// ========================================

// ⚠️ IMPORTANT: Replace this URL with the URL of your backend deployed on Render
// Example: 'https://poke-explorer-backend.onrender.com'
const API_URL = 'https://deber-paas.onrender.com'; // Change in production

// ========================================
// APPLICATION STATE
// ========================================

let currentUser = null;
let token = null;
let allPokemon = []; // Store all pokemon
let isLoadingAll = false;

// ========================================
// UTILITY FUNCTIONS
// ========================================

// Get token from localStorage
function getToken() {
  return localStorage.getItem('token');
}

// Save token to localStorage
function setToken(newToken) {
  localStorage.setItem('token', newToken);
  token = newToken;
}

// Save user to localStorage
function setUser(user) {
  localStorage.setItem('user', JSON.stringify(user));
  currentUser = user;
}

// Get user from localStorage
function getUser() {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
}

// Clear session
function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  token = null;
  currentUser = null;
}

// Check if session is active
function isAuthenticated() {
  const storedToken = getToken();
  const storedUser = getUser();
  
  if (storedToken && storedUser) {
    token = storedToken;
    currentUser = storedUser;
    return true;
  }
  return false;
}

// Show alert
function showAlert(message, type = 'error') {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type}`;
  alertDiv.textContent = message;
  
  const container = document.querySelector('.login-container') || document.querySelector('.container');
  if (container) {
    container.insertBefore(alertDiv, container.firstChild);
    setTimeout(() => alertDiv.remove(), 5000);
  }
}

// ========================================
// HTTP REQUESTS
// ========================================

// Generic fetch function
async function apiFetch(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  // Add token if it exists
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Error in request');
    }

    return data;
  } catch (error) {
    console.error('Error in apiFetch:', error);
    throw error;
  }
}

// ========================================
// VIEWS (TEMPLATES)
// ========================================

function LoginView() {
  return `
    <div class="login-container">
      <h1>⚡ Poké-Explorer</h1>
      <p class="subtitle">Discover the Pokémon world</p>
      
      <form id="loginForm">
        <div class="form-group">
          <label for="username">Username</label>
          <input 
            type="text" 
            id="username" 
            name="username" 
            placeholder="Enter your username"
            required 
            autocomplete="username"
          >
        </div>
        
        <div class="form-group">
          <label for="password">Password</label>
          <input 
            type="password" 
            id="password" 
            name="password" 
            placeholder="Enter your password"
            required
            autocomplete="current-password"
          >
        </div>
        
        <button type="submit" class="btn btn-primary">Log In</button>
        <button type="button" id="registerBtn" class="btn btn-secondary">
          Create New Account
        </button>
      </form>
    </div>
  `;
}

function DashboardView() {
  const username = currentUser?.username || 'User';
  
  return `
    <div class="dashboard">
      <div class="dashboard-header">
        <h1>⚡ Poké-Explorer</h1>
        <div class="user-info">
          <span class="username">👤 ${username}</span>
          <button id="logoutBtn" class="btn-logout">Log Out</button>
        </div>
      </div>
      
      <div class="container">
        <div class="search-container">
          <input 
            type="text" 
            id="searchInput" 
            class="search-input" 
            placeholder="Search Pokémon by name or ID..."
          >
          <button id="searchBtn" class="btn-search">🔍 Search</button>
          <button id="showAllBtn" class="btn-show-all">📋 Show All</button>
        </div>
        
        <div id="pokemonGrid" class="pokemon-grid">
          <div class="loading">Loading Pokémon...</div>
        </div>
      </div>
    </div>
  `;
}

// ========================================
// RENDERING
// ========================================

function render(view) {
  const app = document.getElementById('app');
  app.innerHTML = view;
  attachEventListeners();
}

// ========================================
// EVENT LISTENERS
// ========================================

function attachEventListeners() {
  // Login Form
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  // Register Button
  const registerBtn = document.getElementById('registerBtn');
  if (registerBtn) {
    registerBtn.addEventListener('click', handleRegister);
  }

  // Search
  const searchBtn = document.getElementById('searchBtn');
  if (searchBtn) {
    searchBtn.addEventListener('click', handleSearch);
  }

  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        handleSearch();
      }
    });
  }

  // Logout
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }

  // Show All Button
  const showAllBtn = document.getElementById('showAllBtn');
  if (showAllBtn) {
    showAllBtn.addEventListener('click', handleShowAll);
  }

  // Load all pokemon when dashboard loads
  const pokemonGrid = document.getElementById('pokemonGrid');
  if (pokemonGrid && !isLoadingAll && allPokemon.length === 0) {
    loadAllPokemon();
  }
}

// ========================================
// HANDLERS
// ========================================

async function handleLogin(e) {
  e.preventDefault();
  
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  if (!username || !password) {
    showAlert('Please complete all fields');
    return;
  }

  try {
    const data = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    setToken(data.token);
    setUser({ id: data._id, username: data.username });
    
    window.location.hash = '#/dashboard';
  } catch (error) {
    showAlert(error.message || 'Error logging in');
  }
}

async function handleRegister() {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;

  if (!username || !password) {
    showAlert('Please complete all fields');
    return;
  }

  if (password.length < 6) {
    showAlert('Password must be at least 6 characters long');
    return;
  }

  try {
    const data = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    showAlert('Account created successfully. Logging in...', 'success');
    
    setTimeout(() => {
      setToken(data.token);
      setUser({ id: data._id, username: data.username });
      window.location.hash = '#/dashboard';
    }, 1500);
  } catch (error) {
    showAlert(error.message || 'Error creating account');
  }
}

async function handleSearch() {
  const searchInput = document.getElementById('searchInput');
  const term = searchInput.value.trim().toLowerCase();

  if (!term) {
    // If empty, show all pokemon
    if (allPokemon.length > 0) {
      renderPokemonGrid(allPokemon);
    } else {
      loadAllPokemon();
    }
    return;
  }

  const gridContainer = document.getElementById('pokemonGrid');
  gridContainer.innerHTML = '<div class="loading">Searching for Pokémon</div>';

  try {
    const data = await apiFetch('/api/search', {
      method: 'POST',
      body: JSON.stringify({ term }),
    });

    renderPokemonGrid([data]);
    searchInput.value = '';
  } catch (error) {
    gridContainer.innerHTML = `
      <div class="empty-state">
        <h2>❌ Not Found</h2>
        <p>${error.message || 'Pokemon not found. Try another name or ID.'}</p>
      </div>
    `;
  }
}

function handleShowAll() {
  const searchInput = document.getElementById('searchInput');
  searchInput.value = '';
  
  if (allPokemon.length > 0) {
    renderPokemonGrid(allPokemon);
  } else {
    loadAllPokemon();
  }
}

async function loadAllPokemon() {
  if (isLoadingAll) return;
  
  isLoadingAll = true;
  const gridContainer = document.getElementById('pokemonGrid');
  gridContainer.innerHTML = '<div class="loading">Loading all Pokémon (151)</div>';

  try {
    // Load first 151 pokemon (original generation)
    const promises = [];
    for (let i = 1; i <= 151; i++) {
      promises.push(
        apiFetch('/api/search', {
          method: 'POST',
          body: JSON.stringify({ term: i.toString() }),
        })
      );
    }

    allPokemon = await Promise.all(promises);
    renderPokemonGrid(allPokemon);
  } catch (error) {
    gridContainer.innerHTML = `
      <div class="empty-state">
        <h2>❌ Error</h2>
        <p>Could not load Pokémon. Please try again.</p>
      </div>
    `;
  } finally {
    isLoadingAll = false;
  }
}

function handleLogout() {
  clearSession();
  window.location.hash = '#/login';
}

// ========================================
// POKÉMON RENDERING
// ========================================

function renderPokemonGrid(pokemonList) {
  const gridContainer = document.getElementById('pokemonGrid');
  
  if (!pokemonList || pokemonList.length === 0) {
    gridContainer.innerHTML = `
      <div class="empty-state">
        <h2>No results</h2>
        <p>Try searching for another Pokémon</p>
      </div>
    `;
    return;
  }

  const cardsHTML = pokemonList.map(pokemon => {
    const types = pokemon.types
      .map(t => `<span class="pokemon-type type-${t.type.name}">${t.type.name}</span>`)
      .join('');

    const imageUrl = pokemon.sprites?.other?.['official-artwork']?.front_default || 
                     pokemon.sprites?.front_default || 
                     'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/0.png';

    return `
      <div class="pokemon-card">
        <div class="pokemon-image">
          <img src="${imageUrl}" alt="${pokemon.name}">
        </div>
        <h2 class="pokemon-name">${pokemon.name}</h2>
        <p class="pokemon-id">#${String(pokemon.id).padStart(3, '0')}</p>
        <div class="pokemon-types">${types}</div>
      </div>
    `;
  }).join('');

  gridContainer.innerHTML = cardsHTML;
}

// ========================================
// ROUTER
// ========================================

function router() {
  const hash = window.location.hash || '#/login';

  // Authentication guard
  if (!isAuthenticated() && hash !== '#/login') {
    window.location.hash = '#/login';
    return;
  }

  if (isAuthenticated() && hash === '#/login') {
    window.location.hash = '#/dashboard';
    return;
  }

  // Render view based on route
  switch (hash) {
    case '#/login':
      render(LoginView());
      break;
    case '#/dashboard':
      render(DashboardView());
      break;
    default:
      window.location.hash = '#/login';
  }
}

// ========================================
// INITIALIZATION
// ========================================

window.addEventListener('hashchange', router);
window.addEventListener('load', router);