// Print functionality
export function setupPrintButton() {
  const printBtn = document.getElementById('printBtn');
  if (!printBtn) return;
  
  printBtn.addEventListener('click', () => {
    const cards = document.querySelectorAll('.card');
    cards.forEach(prepareCardForPrint);
    
    window.print();
    
    setTimeout(() => {
      cards.forEach(resetCardFromPrint);
    }, 100);
  });
}

function prepareCardForPrint(card) {
  card.classList.add('print-section');
  const cardInner = card.querySelector('.card-inner');
  const cardFront = card.querySelector('.card-front');
  const cardBack = card.querySelector('.card-back');
  
  if (cardInner.classList.contains('flipped')) {
    cardBack.style.visibility = 'visible';
    cardFront.style.visibility = 'hidden';
  } else {
    cardFront.style.visibility = 'visible';
    cardBack.style.visibility = 'hidden';
  }
}

function resetCardFromPrint(card) {
  card.classList.remove('print-section');
  const cardFront = card.querySelector('.card-front');
  const cardBack = card.querySelector('.card-back');
  cardFront.style.visibility = '';
  cardBack.style.visibility = '';
}