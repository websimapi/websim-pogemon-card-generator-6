import { initDB, db } from './db.js';
import { generateCard } from './cardGenerator.js';
import { setupCollection } from './collection.js';
import { setupPrintButton } from './print.js';

// Initialize app when document is ready
document.addEventListener('DOMContentLoaded', async () => {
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

  // Add generate button click handler
  document.getElementById('generateBtn').addEventListener('click', generateCard);
});