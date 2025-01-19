import { initDB, db } from './db.js';
import { generateCard } from './cardGenerator.js';
import { setupCollection } from './collection.js';
import { setupPrintButton } from './print.js';
import { setupPalaceFeatures } from './palace.js';
import { showToast } from './ui.js';

// Initialize app when document is ready
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // Initialize database
    await initDB();
    console.log('Database initialized successfully');

    // Setup initial card click handler
    const initialCard = document.querySelector('.card');
    if (initialCard) {
      initialCard.addEventListener('click', (e) => {
        const cardInner = e.currentTarget.querySelector('.card-inner');
        cardInner.classList.toggle('flipped');
      });
    }
    
    // Setup print functionality
    setupPrintButton();
    
    // Setup collection functionality 
    setupCollection();
    
    // Setup palace features
    setupPalaceFeatures();

    // Add generate button click handler
    document.getElementById('generateBtn').addEventListener('click', generateCard);
    
  } catch (error) {
    console.error('Failed to initialize:', error);
    showToast('Failed to initialize application. Please refresh the page.', true);
  }
});