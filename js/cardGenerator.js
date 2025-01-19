import { saveCard } from './db.js';
import { showToast } from './ui.js';
import { getTypeIcon, getTypeColor } from './typeUtils.js';

// AI API calls
export async function getPokemonDescription() {
  try {
    const response = await fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        prompt: `Generate a creative description for a completely new, unique Pogemon. The name should be original and meaningful, derived from a combination of Latin, Greek, or English root words that relate to the Pogemon's characteristics. For example:
        - "Sylphoon" (from sylph: air spirit + typhoon)
        - "Luminox" (from lumino: light + nox: night)
        - "Dendrovern" (from dendro: tree + vernal: spring)
        
        Be imaginative and original - do not reuse existing Pogemons. Include its type, height, weight, and a brief poetic description of its appearance and behavior. The description should capture the whimsical and magical nature of the Pogemon world. Each response should be different from previous ones.

        interface Response {
          name: string;
          description: string;
          type: string;
          height: string;
          weight: string;
        }

        Example response (generate something completely different):
        {
          "name": "Pyroxian",
          "description": "A mystical fire-psychic Pogemon whose crystalline body channels volcanic energies into mesmerizing displays of mental prowess. Its presence warms the mind as much as the air around it.",
          "type": "Fire/Psychic",
          "height": "1.8m",
          "weight": "45kg"
        }`,
        data: ""
      }),
    });
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching Pogemon description:', error);
    return {
      name: 'Error',
      description: 'Failed to generate Pogemon description',
      type: 'Unknown',
      height: 'Unknown',
      weight: 'Unknown'
    };
  }
}

export async function generatePokemonImage(description) {
  try {
    const response = await fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        prompt: `Generate a unique image URL for a cartoon Pogemon based on this description: "cartoon Pogemon ${description}". Each response should be different and creative. Return a URL to an image that matches the description.

        interface Response {
          imageUrl: string;
        }

        Example response (generate something different):
        {
          "imageUrl": "https://example.com/pogemon-image.jpg"
        }`,
        data: description
      }),
    });
    const data = await response.json();
    return data.imageUrl;
  } catch (error) {
    console.error('Error generating Pogemon image:', error);
    return null;
  }
}

// Main card generation function
export async function generateCard() {
  // Remove existing card and submenu
  const existingCard = document.querySelector('.card');
  const existingSubmenu = document.querySelector('.submenu');
  if (existingCard) existingCard.remove();
  if (existingSubmenu) existingSubmenu.remove();

  // Create new card elements
  const cardContainer = document.getElementById('cardContainer');
  const card = document.createElement('div');
  card.className = 'card';
  
  // Create card inner structure with initial flipped state
  const cardInner = document.createElement('div');
  cardInner.className = 'card-inner flipped';
  
  cardInner.innerHTML = `
    <div class="card-front">
      <h2 class="pokemon-name"></h2>
      <div class="card-image-container"></div>
      <div class="stats-container">
        <div class="type-wrapper"></div>
        <p class="pokemon-stats"></p>
      </div>
      <div class="card-description">
        <p class="pokemon-description"></p>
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
  
  // Create submenu but start hidden
  const submenu = document.createElement('div');
  submenu.className = 'submenu hidden';
  
  // Create submenu content with placeholder data
  submenu.innerHTML = `
    <div class="submenu-grid">
      <div class="stat-box">
        <div class="stat-label">Name</div>
        <div class="stat-value">???</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Type</div>
        <div class="stat-value">???</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Height</div>
        <div class="stat-value">???</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Weight</div>
        <div class="stat-value">???</div>
      </div>
    </div>
    <div class="description-box">
      <div class="description-title">Description</div>
      <div class="full-description">Generate a Pogemon to see its description!</div>
    </div>
  `;
  
  cardContainer.appendChild(submenu);

  // Get Pokemon description from LLM
  const pokemonData = await getPokemonDescription();

  // Update submenu content but keep it hidden
  const statValues = submenu.querySelectorAll('.stat-value');
  statValues[0].textContent = pokemonData.name;
  statValues[1].textContent = pokemonData.type;
  statValues[2].textContent = pokemonData.height;
  statValues[3].textContent = pokemonData.weight;
  
  submenu.querySelector('.full-description').textContent = pokemonData.description;

  // Generate image based on description
  const imageUrl = await generatePokemonImage(`cartoon Pogemon ${pokemonData.description}`);
  
  // Move cardData declaration earlier
  const cardData = {
    name: pokemonData.name,
    description: pokemonData.description,
    type: pokemonData.type,
    height: pokemonData.height,
    weight: pokemonData.weight,
    imageUrl: imageUrl
  };

  // After successfully generating image, upload a backup
  if (imageUrl) {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const file = new File([blob], `${pokemonData.name}.png`, { type: 'image/png' });
      const backupImageUrl = await websim.upload(file);
      cardData.backupImageUrl = backupImageUrl;
    } catch (error) {
      console.error('Failed to create backup image:', error);
      // Continue without backup URL if upload fails
    }
  }

  // Modify the image creation and load handler
  if (imageUrl) {
    const pokemonImage = document.createElement('img');
    pokemonImage.id = `pokemon-${Date.now()}`; // Unique ID
    pokemonImage.className = 'pokemon-image hidden'; // Add hidden class initially
    pokemonImage.src = imageUrl;
    pokemonImage.alt = `cartoon Pogemon ${pokemonData.description} - ${pokemonData.name} cartoon Pogemon`;
    
    // Add load and error event listeners
    pokemonImage.addEventListener('load', async function() {
      const actualSrc = this.currentSrc || this.src;
      // Only show and save if the source isn't our text string
      if (!actualSrc.includes('cartoon Pogemon')) {
        this.classList.remove('hidden');
        // Update the cardData with the actual resolved URL
        cardData.imageUrl = actualSrc;
        await saveCard(cardData);
      }
    });
    
    pokemonImage.addEventListener('error', function() {
      this.classList.add('hidden');
    });
    
    const imageContainer = card.querySelector('.card-image-container');
    imageContainer.appendChild(pokemonImage);
  }
  
  // Create and append Pokemon info elements
  const nameElement = card.querySelector('.pokemon-name');
  nameElement.textContent = pokemonData.name;
  
  // Create stats container with new compact layout
  const statsContainer = card.querySelector('.stats-container');
  
  const types = pokemonData.type.split('/');
  const typeIcons = types.map(type => {
    const typeDiv = document.createElement('div');
    typeDiv.className = `type-icon ${type.toLowerCase().trim()}`;
    typeDiv.innerHTML = getTypeIcon(type.trim());
    typeDiv.title = type.trim();
    return typeDiv;
  });
  
  const typeWrapper = statsContainer.querySelector('.type-wrapper');
  typeIcons.forEach(icon => typeWrapper.appendChild(icon));

  // Add the gradient classes based on both types
  const primaryType = types[0].toLowerCase().trim();
  const secondaryType = types[1] ? types[1].toLowerCase().trim() : primaryType;
  const cardFront = card.querySelector('.card-front');
  
  // Remove any existing gradient classes
  cardFront.className = 'card-front';
  
  // Create custom gradient style
  const primaryColor = getTypeColor(primaryType);
  const secondaryColor = getTypeColor(secondaryType);
  cardFront.style.background = `linear-gradient(135deg, ${primaryColor}26, ${secondaryColor}26 70%)`;

  const statsElement = statsContainer.querySelector('.pokemon-stats');
  statsElement.textContent = `${pokemonData.height} | ${pokemonData.weight}`;
  
  const descElement = card.querySelector('.pokemon-description');
  descElement.textContent = pokemonData.description;
  
  cardContainer.appendChild(card);

  // Add click handler with submenu toggle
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

  // Add hover effect
  card.addEventListener('mousemove', handleHover);
  card.addEventListener('mouseleave', resetHover);

  // Show card with initial animation
  requestAnimationFrame(() => {
    card.classList.add('show');
  });
}

// Card interaction handlers
export function handleHover(e) {
  const card = e.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  
  const centerX = rect.width / 2;
  const centerY = rect.height / 2;
  
  const rotateX = (y - centerY) / 20;
  const rotateY = -(x - centerX) / 20;
  
  card.style.transform = `
    perspective(2000px) 
    rotateX(${rotateX}deg) 
    rotateY(${rotateY}deg) 
    scale3d(1.02, 1.02, 1.02)
  `;
}

export function resetHover(e) {
  const card = e.currentTarget;
  card.style.transform = 'perspective(2000px) rotateX(0) rotateY(0) scale3d(1, 1, 1)';
  card.style.transition = 'transform 0.5s ease';
  
  setTimeout(() => {
    card.style.transition = '';
  }, 500);
}