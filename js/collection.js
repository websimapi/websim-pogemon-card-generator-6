import { getAllCards, deleteCard } from './db.js';
import { loadCardToMain } from './cardGenerator.js';
import { showToast, showConfirmDialog, showImportDialog, showPalaceDialog } from './ui.js';
import { getTypeIcon, getTypeColor } from './typeUtils.js';

let isDeleteMode = false;

// Collection Setup  
export function setupCollection() {
  const collectionBtn = document.getElementById('collectionBtn');
  if (collectionBtn) {
    collectionBtn.addEventListener('click', showCollection);
  }
}

// Main collection view
export async function showCollection() {
  const viewer = document.querySelector('.collection-viewer') || createCollectionViewer();
  const grid = viewer.querySelector('.collection-grid');
  const tabsContainer = viewer.querySelector('.collection-tabs');
  
  try {
    // Get cards and setup UI
    const cards = await getAllCards();
    cards.sort((a, b) => b.timestamp - a.timestamp);
    
    // Setup type filters
    setupTypeFilters(cards, tabsContainer);
    
    // Initial display
    displayFilteredCards(cards, [], 'single');
    
    viewer.classList.remove('hidden');
  } catch (error) {
    console.error('Error loading collection:', error);
    showToast('Failed to load collection', true);
  }
}

// Helper to create mini card elements
export function createMiniCard(cardData) {
  const miniCard = document.createElement('div');
  miniCard.className = 'mini-card';
  miniCard.dataset.cardId = cardData.id;
  miniCard.cardData = cardData;
  
  const types = cardData.type.split('/');
  const primaryType = types[0].toLowerCase().trim();
  const secondaryType = types[1] ? types[1].toLowerCase().trim() : primaryType;
  const primaryColor = getTypeColor(primaryType);
  const secondaryColor = getTypeColor(secondaryType);
  
  miniCard.innerHTML = `
    <div class="mini-card-inner" style="background: linear-gradient(135deg, ${primaryColor}26, ${secondaryColor}26 70%)">
      <div class="delete-overlay">
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M19 4h-3.5l-1-1h-5l-1 1H5v2h14M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12z"/>
        </svg>
      </div>
      <div class="palace-button" title="Send to PoGePalace">
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3zm3 13v3h-2v-3h2z"/>
        </svg>
      </div>
      <h3 class="mini-card-name">${cardData.name}</h3>
      <div class="mini-card-stats">
        <div class="mini-card-type">
          ${types.map(type => `
            <div class="type-icon ${type.toLowerCase().trim()}" title="${type.trim()}">
              ${getTypeIcon(type.trim())}
            </div>
          `).join('')}
        </div>
        <span class="mini-card-stats-text">${cardData.height} | ${cardData.weight}</span>
      </div>
      <div class="mini-card-image" style="background-image: url('${cardData.imageUrl}')"></div>
      <div class="mini-card-description">${cardData.description}</div>
    </div>
  `;

  attachMiniCardHandlers(miniCard);
  
  return miniCard;
}

function attachMiniCardHandlers(miniCard) {
  miniCard.addEventListener('click', async (e) => {
    if (isDeleteMode) {
      e.stopPropagation();
      if (await showConfirmDialog(miniCard.cardData)) {
        try {
          await deleteCard(miniCard.cardData.id);
          miniCard.remove();
          showToast(`${miniCard.cardData.name} was released successfully!`);
        } catch (error) {
          console.error('Error deleting card:', error);
          showToast('Failed to release Pogemon', true);
        }
      }
      return;
    }
    
    const palaceButton = e.target.closest('.palace-button');
    if (palaceButton) {
      e.stopPropagation();
      try {
        await showPalaceDialog(miniCard.cardData);
      } catch (error) {
        console.error('Failed to send to PoGePalace:', error);
      }
      return;
    }

    loadCardToMain(miniCard.cardData);
    const viewer = document.querySelector('.collection-viewer');
    if (viewer) {
      viewer.classList.add('hidden');
    }
  });
}

// Collection viewer creation and setup
function createCollectionViewer() {
  const viewer = document.createElement('div');
  viewer.className = 'collection-viewer hidden';
  viewer.innerHTML = `
    <div class="collection-header">
      <div class="collection-header-title">
        <h2>Your PoGeFlex Collection</h2>
        <button class="import-btn" title="Import Collection">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z" transform="rotate(180, 12, 12)"/>
          </svg>
        </button>
        <button class="export-btn" title="Export Collection">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>
          </svg>
        </button>
        <button class="palace-toggle-btn" title="Switch to PoGePalace">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3zm3 13v3h-2v-3h2z"/>
          </svg>
        </button>
        <input type="file" class="hidden-file-input" accept=".json">
      </div>
      <div class="collection-header-buttons">
        <button class="delete-mode-toggle" title="Toggle Delete Mode">
          <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 4h-3.5l-1-1h-5l-1 1H5v2h14M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12z"/>
          </svg>
        </button>
        <button class="close-collection">×</button>
      </div>
    </div>
    <div class="collection-tabs">
      <button class="type-tab active" data-type="all">
        <span>ALL</span>
      </button>
    </div>
    <div class="collection-grid"></div>
  `;
  
  setupViewerControls(viewer);
  
  return viewer;
}

// Helper functions for collection management
function setupTypeFilters(cards, tabsContainer) {
  const allTypes = new Set();
  cards.forEach(card => {
    card.type.split('/').forEach(type => {
      allTypes.add(type.trim());
    });
  });
  
  tabsContainer.innerHTML = `
    <button class="type-tab" data-type="all">
      <span>ALL</span>
    </button>
    ${Array.from(allTypes).sort().map(type => `
      <button class="type-tab" data-type="${type}">
        <div class="type-icon ${type.toLowerCase()}" title="${type}">${getTypeIcon(type)}</div>
        <span>${type}</span>
      </button>
    `).join('')}
  `;

  let selectedTypes = new Set();
  let filterMode = 'single'; // 'single', 'or', 'and'
  
  const tabs = tabsContainer.querySelectorAll('.type-tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      const type = tab.dataset.type;
      
      if (e.ctrlKey || e.metaKey) {
        if (filterMode !== 'and') {
          selectedTypes.clear();
          filterMode = 'and';
        }
        
        if (selectedTypes.has(type)) {
          selectedTypes.delete(type);
        } else if (selectedTypes.size < 2) {
          selectedTypes.add(type);
        }
        
      } else if (e.shiftKey) {
        filterMode = 'or';
        if (selectedTypes.has(type)) {
          selectedTypes.delete(type);
        } else {
          selectedTypes.add(type);
        }
        
      } else {
        filterMode = 'single';
        selectedTypes.clear();
        selectedTypes.add(type);
      }

      tabs.forEach(t => {
        t.classList.remove('selected-single', 'selected-or', 'selected-and');
        if (selectedTypes.has(t.dataset.type)) {
          t.classList.add(`selected-${filterMode}`);
        }
      });
      
      displayFilteredCards(cards, Array.from(selectedTypes), filterMode);
    });
  });
}

function displayFilteredCards(cards, selectedTypes, filterMode) {
  const grid = document.querySelector('.collection-grid');
  grid.innerHTML = '';
  
  let filteredCards;
  
  if (selectedTypes.length === 0 || (selectedTypes.length === 1 && selectedTypes[0] === 'all')) {
    filteredCards = cards;
  } else if (filterMode === 'and') {
    filteredCards = cards.filter(card => 
      selectedTypes.every(type => card.type.includes(type))
    );
  } else { 
    filteredCards = cards.filter(card => 
      selectedTypes.some(type => card.type.includes(type))
    );
  }
  
  if (filteredCards.length === 0) {
    grid.innerHTML = `
      <div class="no-cards-message">
        No Pogemons found matching the selected filters
      </div>
    `;
    return;
  }
  
  filteredCards.forEach(card => {
    const miniCard = createMiniCard(card);
    grid.appendChild(miniCard);
  });
}

function setupViewerControls(viewer) {
  const importBtn = viewer.querySelector('.import-btn');
  const exportBtn = viewer.querySelector('.export-btn');
  const deleteModeToggle = viewer.querySelector('.delete-mode-toggle');
  const closeCollection = viewer.querySelector('.close-collection');
  
  importBtn.addEventListener('click', async () => {
    const result = await showImportDialog(cards.length);
    if (result) {
      // Handle import logic based on result
    }
  });
  
  exportBtn.addEventListener('click', () => {
    // Handle export logic
  });
  
  deleteModeToggle.addEventListener('click', () => {
    isDeleteMode = !isDeleteMode;
  });
  
  closeCollection.addEventListener('click', () => {
    viewer.classList.add('hidden');
  });
}