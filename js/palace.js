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

// Get type icon
function getTypeIcon(type) {
  const icons = {
    'Earth': `<svg viewBox="0 0 512 512">
      <path fill="currentColor" d="M256 32c-123.7 0-224 100.3-224 224s100.3 224 224 224 224-100.3 224-224S379.7 32 256 32zm120 80c16.8 0 32.6 3.8 46.8 10.6-16.5 14.9-36.5 28.4-59.2 39.9-2.3-7.2-4.9-14.3-7.8-21.3 7.5-9.5 14.3-19.3 20.2-29.2zM256 432c-97 0-176-79-176-176 0-40.3 13.6-77.3 36.4-107-5.6 12.6-10.4 25.7-14.4 39.3-2.8 9.5-5.2 19.2-7.2 29-6.8 33.7-8.1 68.5-3.9 102.9 4.5 37 14.7 72.7 30.2 106 19.4 41.5 45.8 79.5 78.1 112.3 7.5 7.6 15.3 14.9 23.4 21.9 10.8 9.3 22.1 18 33.9 26-40.8-32.3-71-79.4-81.6-133.6-5.8-29.4-5.3-59.3 1.2-88.4 2.1-9.5 4.9-18.9 8.3-28 12.4-33.1 32.8-63.3 59.7-88.7 5 19.8 12.6 39 22.7 57.1-35.9 28.1-58.8 71.5-58.8 120.1 0 84.8 69.2 154 154 154s154-69.2 154-154c0-84.8-69.2-154-154-154-30.3 0-58.5 8.7-82.2 23.8-3.8-7.7-7.2-15.5-10.3-23.5 27.9-17.7 60.9-27.9 96.1-27.9 97 0 176 79 176 176s-79 176-176 176z"/>
    </svg>`,
    
    'Air': `<svg viewBox="0 0 512 512">
      <path fill="currentColor" d="M256 96l-96 96v128l96 96 96-96V192l-96-96zm0 288l-64-64V192l64-64 64 64v128l-64 64zm32-160c0 17.7-14.3 32-32 32s-32-14.3-32-32 14.3-32 32-32 32 14.3 32 32z"/>
    </svg>`,
    
    'Sound': `<svg viewBox="0 0 512 512">
      <path fill="currentColor" d="M256 96l-96 96v128l96 96 96-96V192l-96-96zm0 288l-64-64V192l64-64 64 64v128l-64 64zm32-160c0 17.7-14.3 32-32 32s-32-14.3-32-32 14.3-32 32-32 32 14.3 32 32z"/>
    </svg>`,
    
    'Nature': `<svg viewBox="0 0 512 512">
      <path fill="currentColor" d="M256 96l-96 96v128l96 96 96-96V192l-96-96zm0 288l-64-64V192l64-64 64 64v128l-64 64zm32-160c0 17.7-14.3 32-32 32s-32-14.3-32-32 14.3-32 32-32 32 14.3 32 32z"/>
    </svg>`,
    
    'Fire': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M328.7 256c-18.7-18.7-49.1-18.7-67.9 0L256 388.7 149.1 281.9c-18.7-18.7-49.1-18.7-67.9 0-18.7 18.7-18.7 49.1 0 67.9l140.5 140.5c9.4 9.4 24.6 9.4 33.9 0l140.5-140.5c18.8 18.8 18.8 49.2 0 67.9-18.8 18.8-49.2 18.8-67.9 0l-140.5-140.5c-9.4-9.4-9.4-24.6 0-33.9L298.1 294.8c18.7 18.7 49.1 18.7 67.9 0 18.7-18.7 18.7-49.1 0-67.9L256 191.3 91.4 129.4c-9.4-9.4-9.4-24.6 0-33.9l140.5-140.5c9.4-9.4 24.6-9.4 33.9 0z"/></svg>`,
    
    'Water': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 96c-41.7 0-96 94.1-96 192 0 53 43 96 96 96s96-43 96-96c0-97.9-54.3-192-96-192zm0 288l-64-64V192l64-64 64 64v128l-64 64zm32-160c0 17.7-14.3 32-32 32s-32-14.3-32-32 14.3-32 32-32 32 14.3 32 32z"/></svg>`,
    
    'Grass': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 96l-96 96v128l96 96 96-96V192l-96-96zm0 288l-64-64V192l64-64 64 64v128l-64 64zm32-160c0 17.7-14.3 32-32 32s-32-14.3-32-32 14.3-32 32-32 32 14.3 32 32z"/></svg>`,
    
    'Electric': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M296 160L256 32l-40 128h-88l72 88-40 168 136-120 40-168h-80zm0 168l-40 88 72-88-32-56 32-56-72-88 40 88 32 56-32 56z"/></svg>`,
    
    'Ice': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M384 256c0 70.7-57.3 128-128 128s-128-57.3-128-128 57.3-128 128-128 128 57.3 128 128zm-224 0l96-96 96 96-96 96-96-96zm96-160l96 96-96 96-96-96 96-96z"/></svg>`,
    
    'Fighting': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 64c-88.4 0-160 71.6-160 160s71.6 160 160 160 160-71.6 160-160S344.4 64 256 64zm80 160c0 44.2-35.8 80-80 80s-80-35.8-80-80 35.8-80 80-80 80 35.8 80 80zm-160 0c0 44.2-35.8 80-80 80s-80-35.8-80-80 35.8-80 80-80 80 35.8 80 80z"/></svg>`,
    
    'Poison': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 96l-96 96v128l96 96 96-96V192l-96-96zm0 288l-64-64V192l64-64 64 64v128l-64 64zm32-160c0 17.7-14.3 32-32 32s-32-14.3-32-32 14.3-32 32-32 32 14.3 32 32z"/></svg>`,
    
    'Ground': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M384 256H128l128-224 128 224zm-256 0l128 224 128-224H128zm256-32l-128-224L128 224h256z"/></svg>`,
    
    'Flying': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 32L128 160l128 128 128-128L256 32zm0 384l-96 96 96 96 96-96L256 32zm0-256l-64 64-64 64 64 64 64-64z"/></svg>`,
    
    'Psychic': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 96c-88.4 0-160 71.6-160 160s71.6 160 160 160 160-71.6 160-160S344.4 96 256 96zm0 256c-53 0-96-43-96-96s43-96 96-96 96 43 96 96-43 96-96 96zm48-96c0 26.5-21.5 48-48 48s-48-21.5-48-48 21.5-48 48-48 48 21.5 48 48z"/></svg>`,
    
    'Bug': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 64c-88.4 0-160 71.6-160 160s71.6 160 160 160 160-71.6 160-160S344.4 64 256 64zm80 160c0 44.2-35.8 80-80 80s-80-35.8-80-80 35.8-80 80-80 80 35.8 80 80zm-160 0c0 44.2-35.8 80-80 80s-80-35.8-80-80 35.8-80 80-80 80 35.8 80 80z"/></svg>`,
    
    'Rock': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 96l-96 96v128l96 96 96-96V192l-96-96zm0 288l-64-64V192l64-64 64 64v128l-64 64zm32-160c0 17.7-14.3 32-32 32s-32-14.3-32-32 14.3-32 32-32 32 14.3 32 32z"/></svg>`,
    
    'Ghost': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 64c-88.4 0-160 71.6-160 160v128h320V224c0-88.4-71.6-160-160-160zm0 288l-64-64V192l64-64 64 64v128l-64 64zm32-160c0 17.7-14.3 32-32 32s-32-14.3-32-32 14.3-32 32-32 32 14.3 32 32z"/></svg>`,
    
    'Dragon': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 32L128 160l128 128 128-128L256 32zm0 384l-96 96 96 96 96-96L256 32zm0-256l-64 64-64 64 64 64 64-64z"/></svg>`,
    
    'Dark': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3zm3 13v3h-2v-3h2z"/></svg>`,
    
    'Steel': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 64c-88.4 0-160 71.6-160 160s71.6 160 160 160 160-71.6 160-160S344.4 64 256 64zm80 160c0 44.2-35.8 80-80 80s-80-35.8-80-80 35.8-80 80-80 80 35.8 80 80zm-160 0c0 44.2-35.8 80-80 80s-80-35.8-80-80 35.8-80 80-80 80 35.8 80 80z"/></svg>`,
    
    'Fairy': `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 96l64 64-64 64-64-64 64-64zm0 384l64-64-64-64-64 64 64 64zm0-192l64 64-64 64-64-64 64-64zm-128-64l64 64-64 64-64-64 64-64zm256 0l64 64-64 64-64-64 64-64z"/></svg>`,
    'Plant': `<svg viewBox="0 0 512 512">
      <defs>
        <linearGradient id="leafGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#4CAF50;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#388E3C;stop-opacity:1" />
        </linearGradient>
      </defs>
      <g fill="currentColor">
        <path d="M256 48c-12.2 0-24 2.4-35 6.7C258.2 76.8 280 113.7 280 156c0 57.9-47.1 105-105 105-42.3 0-79.2-21.8-101.3-59C69.4 232 67 243.8 67 256c0 104.4 84.6 189 189 189s189-84.6 189-189S360.4 48 256 48z"/>
        <path d="M175 156c0-31.8 11.8-61.2 31.5-84.7C152.3 75.3 112 118.3 112 170c0 28.9 11.7 55.1 30.6 74.1 21-17.6 32.4-43.8 32.4-72.1 0-5.4-.3-10.7-1-15.9"/>
        <path d="M280 156c0 31.8-11.8 61.2-31.5 84.7C302.7 236.7 343 193.7 343 142c0-28.9-11.7-55.1-30.6-74.1-21 17.6-32.4 43.8-32.4 72.1 0 5.4.3 10.7 1 15.9"/>
      </g>
      <circle cx="256" cy="256" r="25" fill="#81C784"/>
      <path d="M256 220c-19.9 0-36 16.1-36 36s16.1 36 36 36 36-16.1 36-36-16.1-36-36-36-36 16.1-36 36 16.1 36 36 36-16.1 36-36L256 220z" fill="#4CAF50"/>
    </svg>`,
  };
  
  return icons[type] || `<svg viewBox="0 0 512 512"><path fill="currentColor" d="M256 96c-88.4 0-160 71.6-160 160s71.6 160 160 160 160-71.6 160-160S344.4 96 256 96z"/></svg>`;
}

// Function to get type color
function getTypeColor(type) {
  const colors = {
    'air': '#B4D4E4',
    'sound': '#9B6B9E', 
    'nature': '#5A9E54',
    'fire': '#FF4422',
    'water': '#3399FF',
    'grass': '#77CC55',
    'electric': '#FFCC33',
    'ice': '#66CCFF',
    'fighting': '#BB5544',
    'poison': '#AA5599',
    'ground': '#DDBB55',
    'flying': '#8899FF',
    'psychic': '#FF5599',
    'bug': '#AABB22',
    'rock': '#BBAA66',
    'ghost': '#6666BB',
    'dragon': '#7766EE',
    'dark': '#775544',
    'steel': '#AAAABB',
    'fairy': '#EE99EE',
    'plant': '#4CAF50',
  };
  
  return colors[type] || '#999999';
}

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