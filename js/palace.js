// Palace connection 
export const pogepalace = new WebsimSocket();

// Setup palace features
export function setupPalaceFeatures() {
  const viewer = document.querySelector('.collection-viewer');
  if (!viewer) return;
  
  const toggleBtn = viewer.querySelector('.palace-toggle-btn');
  if (!toggleBtn) return;
  
  toggleBtn.addEventListener('click', togglePalaceView);
}

// Toggle between PoGeFlex and PoGePalace views
let isPalaceView = false;
export async function togglePalaceView() {
  isPalaceView = !isPalaceView;
  updatePalaceToggleButton();
  
  const viewer = document.querySelector('.collection-viewer');
  if (viewer && !viewer.classList.contains('hidden')) {
    if (isPalaceView) {
      await showPalaceCollection();
    } else {
      await showCollection();
    }
  }
}

// Update palace toggle button icon
function updatePalaceToggleButton() {
  const toggleBtn = document.querySelector('.palace-toggle-btn');
  if (toggleBtn) {
    if (isPalaceView) {
      toggleBtn.innerHTML = `
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" title="Switch to PoGeFlex">
          <path d="M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 10l-2.5-1.5L15 12V4h5v8z"/>
        </svg>
      `;
      toggleBtn.title = 'Switch to PoGeFlex';
    } else {
      toggleBtn.innerHTML = `
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" title="Switch to PoGePalace">
          <path d="M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3zm3 13v3h-2v-3h2z"/>
        </svg>
      `;
      toggleBtn.title = 'Switch to PoGePalace';
    }
  }
}

// Show Palace collection
export async function showPalaceCollection() {
  const viewer = document.querySelector('.collection-viewer') || createCollectionViewer();
  const grid = viewer.querySelector('.collection-grid');
  const tabsContainer = viewer.querySelector('.collection-tabs');
  
  try {
    // Update header title
    viewer.querySelector('.collection-header-title h2').textContent = 'PoGePalace Collection';
    
    // Hide import/export buttons in Palace view
    viewer.querySelector('.import-btn').style.display = 'none';
    viewer.querySelector('.export-btn').style.display = 'none';
    
    // Get all Pogemon records from PoGePalace
    const pogemons = await pogepalace.collection('pogemon').getList();
    
    // Get unique types from all Pogemons
    const allTypes = new Set();
    pogemons.forEach(pokemon => {
      pokemon.pogetype.split('/').forEach(type => {
        allTypes.add(type.trim());
      });
    });
    
    // Create type tabs
    tabsContainer.innerHTML = `
      <button class="type-tab" data-type="all">
        <span>ALL</span>
      </button>
      ${Array.from(allTypes).sort().map(type => `
        <button class="type-tab" data-type="${type}">
          <div class="type-icon ${type.toLowerCase()}" title="${type.trim()}">
            ${getTypeIcon(type.trim())}
          </div>
          <span>${type}</span>
        </button>
      `).join('')}
    `;
    
    // Clear grid and show Pogemons
    grid.innerHTML = '';
    if (pogemons.length === 0) {
      grid.innerHTML = `
        <div class="no-cards-message">
          No Pogemons found in the PoGePalace
        </div>
      `;
      return;
    }
    
    pogemons.forEach(pokemon => {
      const miniCard = createPalaceMiniCard(pokemon);
      grid.appendChild(miniCard);
    });
    
    // Add tab click handlers
    const tabs = tabsContainer.querySelectorAll('.type-tab');
    tabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        const type = tab.dataset.type;
        
        // Update active state
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        // Filter cards
        const filteredPogemons = type === 'all' 
          ? pogemons
          : pogemons.filter(pokemon => pokemon.pogetype.includes(type));
          
        grid.innerHTML = '';
        if (filteredPogemons.length === 0) {
          grid.innerHTML = `
            <div class="no-cards-message">
              No Pogemons found matching the selected type
            </div>
          `;
          return;
        }
        
        filteredPogemons.forEach(pokemon => {
          const miniCard = createPalaceMiniCard(pokemon);
          grid.appendChild(miniCard);
        });
      });
    });
    
    viewer.classList.remove('hidden');
  } catch (error) {
    console.error('Error loading PoGePalace collection:', error);
    showToast('Failed to load PoGePalace collection', true);
  }
}

// Create mini card for palace Pogemon
function createPalaceMiniCard(pokemon) {
  const miniCard = document.createElement('div');
  miniCard.className = 'mini-card';
  
  const types = pokemon.pogetype.split('/');
  const primaryType = types[0].toLowerCase().trim();
  const secondaryType = types[1] ? types[1].toLowerCase().trim() : primaryType;
  const primaryColor = getTypeColor(primaryType);
  const secondaryColor = getTypeColor(secondaryType);
  
  miniCard.innerHTML = `
    <div class="mini-card-inner" style="background: linear-gradient(135deg, ${primaryColor}26, ${secondaryColor}26 70%)">
      <h3 class="mini-card-name">${pokemon.name}</h3>
      <div class="mini-card-stats">
        <div class="mini-card-type">
          ${types.map(type => `
            <div class="type-icon ${type.toLowerCase().trim()}" title="${type.trim()}">
              ${getTypeIcon(type.trim())}
            </div>
          `).join('')}
        </div>
        <span class="mini-card-stats-text">${pokemon.height} | ${pokemon.weight}</span>
      </div>
      <div class="mini-card-image" style="background-image: url('${pokemon.backupImageUrl || pokemon.imageUrl}')"></div>
      <div class="mini-card-description">${pokemon.description}</div>
      <div class="mini-card-trainer">
        <span>Caught by: ${pokemon.origin_trainer || 'Unknown'}</span>
      </div>
    </div>
  `;
  
  miniCard.addEventListener('click', () => {
    loadPalaceCardToMain(pokemon);
    const viewer = document.querySelector('.collection-viewer');
    if (viewer) {
      viewer.classList.add('hidden');
    }
  });
  
  return miniCard;
}

// Load palace Pogemon to main view
function loadPalaceCardToMain(pokemonData) {
  const cardContainer = document.getElementById('cardContainer');
  
  // Remove existing card and submenu
  const existingCard = document.querySelector('.card');
  const existingSubmenu = document.querySelector('.submenu');
  if (existingCard) existingCard.remove();
  if (existingSubmenu) existingSubmenu.remove();

  // Create new card
  const card = document.createElement('div');
  card.className = 'card show';
  
  const cardInner = document.createElement('div');
  cardInner.className = 'card-inner flipped';
  
  // Get type colors for gradient
  const types = pokemonData.pogetype.split('/');
  const primaryType = types[0].toLowerCase().trim();
  const secondaryType = types[1] ? types[1].toLowerCase().trim() : primaryType;
  const primaryColor = getTypeColor(primaryType);
  const secondaryColor = getTypeColor(secondaryType);
  
  cardInner.innerHTML = `
    <div class="card-front" style="background: linear-gradient(135deg, ${primaryColor}26, ${secondaryColor}26 70%)">
      <h2 class="pokemon-name">${pokemonData.name}</h2>
      <div class="card-image-container">
        <img class="pokemon-image" src="${pokemonData.backupImageUrl || pokemonData.imageUrl}" alt="${pokemonData.description}">
      </div>
      <div class="stats-container">
        <div class="type-wrapper">
          ${types.map(type => `
            <div class="type-icon ${type.toLowerCase().trim()}" title="${type.trim()}">
              ${getTypeIcon(type.trim())}
            </div>
          `).join('')}
        </div>
        <p class="pokemon-stats">${pokemonData.height} | ${pokemonData.weight}</p>
      </div>
      <div class="card-description">
        <p class="pokemon-description">${pokemonData.description}</p>
      </div>
    </div>
    <div class="card-back">
      <div class="card-back-design">
        <svg class="card-back-logo" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" stroke-width="2"/>
          <circle cx="50" cy="50" r="20" fill="currentColor"/>
          <line x1="50" y1="5" x2="50" y2="95" stroke="currentColor" stroke-width="2"/>
        </svg>
        <div class="card-back-pattern"></div>
      </div>
    </div>
  `;
  
  card.appendChild(cardInner);
  cardContainer.appendChild(card);

  // Create submenu
  const submenu = document.createElement('div');
  submenu.className = 'submenu hidden';
  
  submenu.innerHTML = `
    <div class="submenu-grid">
      <div class="stat-box">
        <div class="stat-label">Name</div>
        <div class="stat-value">${pokemonData.name}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Type</div>
        <div class="stat-value">${pokemonData.pogetype}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Height</div>
        <div class="stat-value">${pokemonData.height}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Weight</div>
        <div class="stat-value">${pokemonData.weight}</div>
      </div>
    </div>
    <div class="description-box">
      <div class="description-title">Description</div>
      <div class="full-description">${pokemonData.description}</div>
    </div>
  `;
  
  cardContainer.appendChild(submenu);
  
  // Add hover effect
  card.addEventListener('mousemove', handleHover);
  card.addEventListener('mouseleave', resetHover);
  
  // Add click handler with submenu toggle and auto-flip after mounting
  card.addEventListener('click', (e) => {
    const cardInner = e.currentTarget.querySelector('.card-inner');
    cardInner.classList.toggle('flipped');
    
    // Show/hide submenu based on card flip state
    if (!cardInner.classList.contains('flipped')) {
      setTimeout(() => {
        submenu.classList.remove('hidden');
      }, 400); // Half the flip animation duration
    } else {
      submenu.classList.add('hidden');
    }
  });

  // Auto flip the card after a short delay
  setTimeout(() => {
    const cardInner = card.querySelector('.card-inner');
    cardInner.classList.remove('flipped');
    setTimeout(() => {
      submenu.classList.remove('hidden');
    }, 400);
  }, 100);
}

// Send card to palace
export async function sendToPoGePalace(cardData) {
  try {
    // Upload image backup
    const response = await fetch(cardData.imageUrl);
    const blob = await response.blob();
    const file = new File([blob], `${cardData.name}.png`, { type: 'image/png' });
    const backupImageUrl = await websim.upload(file);
    
    // Create palace record
    const pogeRecord = await pogepalace.collection('pogemon').create({
      name: cardData.name,
      description: cardData.description,
      pogetype: cardData.type,
      height: cardData.height,
      weight: cardData.weight,
      imageUrl: cardData.imageUrl,
      backupImageUrl: backupImageUrl,
      origin_trainer: pogepalace.party.client.username
    });
    
    return pogeRecord;
  } catch (error) {
    console.error('Error sending to PoGePalace:', error);
    throw error;
  }
}

import { getTypeIcon, getTypeColor } from './typeUtils.js';

// Handle hover effect
function handleHover(e) {
  const card = e.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  const centerX = rect.width / 2;
  const centerY = rect.height / 2;
  
  const rotateX = (y - centerY) / 20; // Reduced intensity
  const rotateY = -(x - centerX) / 20; // Reduced intensity
  
  card.style.transform = `
    perspective(2000px) 
    rotateX(${rotateX}deg) 
    rotateY(${rotateY}deg) 
    scale3d(1.02, 1.02, 1.02)
  `;
}

// Reset hover effect
function resetHover(e) {
  const card = e.currentTarget;
  card.style.transform = 'perspective(2000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
  card.style.transition = 'transform 0.5s ease';
  
  // Remove transition after it's complete
  setTimeout(() => {
    card.style.transition = '';
  }, 500);
}