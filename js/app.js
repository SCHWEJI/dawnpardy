const boardEl = document.getElementById('board');
const overlay = document.getElementById('overlay');
const overlayImage = document.getElementById('overlay-image');
const overlayQ = document.getElementById('overlay-question');
const closeBtn = document.getElementById('close');

// Example board data: 4 categories x 5 values (20 cards). Two are double-special.
const categories = [
  'Work Life', 'Stories', 'Accomplishments', 'Random'
];

const values = [100,200,300,400];

// Generate cards with distinct placeholder images and optional double flag
const cards = [];
let imageIndex = 1;
// Example question banks (4 per category)
const questionBanks = {
  'Work Life': [
    'In which month and year did Dawn join the company?',
    'What was Dawn\'s first job title at the company?',
    'How many different managers has Dawn worked for? Bonus: How many did she like?',
    'What was Dawn\'s favorite "Last" / What was her saddest "Last" (aka - she will never have to do another LRP!)'
  ],
  'Stories': [
    'What\'s one phrase Dawn is famous for saying in meetings?',
    'Was there ever a time Dawn thought about retiring sooner? Did she ever think about transitioning careers?',
    'What\'s the funniest or most memorable team Dawn was part of? (Other than us of course...)',    
    'Which learning experience shaped Dawn\'s career the most?',
  ],
  'Accomplishments': [
    'What is Dawn\'s proudest accomplishment?',
    'What formal recognition or awards did Dawn receive?',
    'How many team members has Dawn mentored throughout her career?',
    'What obstacles have Dawn\'s teams overcome with her guidance?'
  ],
  'Random': [
    'If Dawn could give one piece of advice to her younger self starting at the company, what would it be?',
    'Which hobby does Dawn plan to spend more time on in retirement? (Other than baking)',
    'What\'s one word colleagues use to describe Dawn?',
    'What\'s Dawn\'s dream retirement destination?'
  ]
};

for(let c=0;c<categories.length;c++){
  for(let r=0;r<values.length;r++){
    const isDouble = (c===1 && r===2) || (c===3 && r===3) || (c==2 && r==2); // two special double cards at Stories/300 and Random/400
    const q = (questionBanks[categories[c]] && questionBanks[categories[c]][r]) || `Question for ${categories[c]} - $${values[r]}`;
    cards.push({
      category: categories[c],
      value: values[r],
      question: q,
      // prefer PNG but fall back to SVG if PNG not provided
      image: `images/boss${imageIndex}.png`,
      double: isDouble
    });
    imageIndex++;
  }
}

function buildBoard(){
  boardEl.innerHTML = '';
  // create category columns
  for(let c=0;c<categories.length;c++){
    const col = document.createElement('div');
    col.className='category';
    const h = document.createElement('h3'); h.textContent = categories[c];
    col.appendChild(h);
    const cardsWrap = document.createElement('div'); cardsWrap.className='cards';
    // push 5 cards for this category
    for(let r=0;r<values.length;r++){
      const idx = c*values.length + r;
      const data = cards[idx];
      const card = document.createElement('div');
      card.className='card';
      card.dataset.index = idx;
      if(data.double) card.classList.add('double-special');
      // front face (value) and back face (image)
      const front = document.createElement('div'); front.className='front';
      const v = document.createElement('div'); v.className='value'; v.textContent = `$${data.value}`;
      front.appendChild(v);
      const back = document.createElement('div'); back.className='back';
      const img = document.createElement('img'); img.src = data.image; img.alt = 'boss image';
      // if PNG not available, fall back to SVG version with same base name
      img.onerror = function(){ this.onerror = null; this.src = data.image.replace(/\.png$/,'') + '.svg'; };
      back.appendChild(img);
      card.appendChild(front);
      card.appendChild(back);
      card.addEventListener('click', onCardClick);
      cardsWrap.appendChild(card);
    }
    col.appendChild(cardsWrap);
    boardEl.appendChild(col);
  }
}

function onCardClick(e){
  const card = e.currentTarget;
  if(card.classList.contains('used')) return;
  const idx = Number(card.dataset.index);
  const data = cards[idx];
  // For double cards: play local spin animation on the card first,
  // then reveal the question overlay when the animation finishes.
  function reveal(){
    overlayImage.src = data.image;
    overlayImage.onerror = function(){ this.onerror = null; this.src = data.image.replace(/\.png$/,'') + '.svg'; };
    overlayQ.textContent = data.question;
    overlay.classList.remove('hidden');
    if(data.double){
      document.body.classList.add('overlay-double');
    } else {
      document.body.classList.remove('overlay-double');
    }
    card.classList.add('used');
  }

  if(data.double){
    // Create a centered popup copy of the card so it appears modal
    const popup = card.cloneNode(true);
    popup.classList.add('popup-card');
    // show the image side on the popup during the animation
    popup.classList.add('used');
    // prevent interactions during animation
    popup.style.pointerEvents = 'none';
    // ensure popup's img will also fall back to svg if png missing
    const popupImg = popup.querySelector('img');
    if(popupImg){ popupImg.onerror = function(){ this.onerror=null; this.src = (this.src||'').replace(/\.png$/,'') + '.svg'; }; }
    document.body.appendChild(popup);

    // show banner
    const banner = document.getElementById('dj-banner');
    banner.classList.remove('hidden');
    banner.classList.add('show');

    // spawn confetti pieces
    const confettiRoot = document.getElementById('confetti');
    confettiRoot.innerHTML = '';
    const colors = ['#ffd166','#06d6a0','#ef476f','#06a6ff','#8d99ae'];
    for(let i=0;i<24;i++){
      const p = document.createElement('div');
      p.className = 'confetti-piece confetti-fall';
      const left = Math.random()*100;
      const delay = Math.random()*300;
      p.style.left = `${left}%`;
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = `${delay}ms`;
      p.style.width = `${8 + Math.random()*8}px`;
      p.style.height = `${12 + Math.random()*8}px`;
      confettiRoot.appendChild(p);
    }

    // start popup animation
    requestAnimationFrame(()=> popup.classList.add('double-active'));

    const cleanupAndReveal = ()=>{
      // mark card used in board
      card.classList.add('used');
      // remove popup and confetti/banner
      if(popup && popup.parentNode) popup.parentNode.removeChild(popup);
      banner.classList.remove('show');
      banner.classList.add('hidden');
      confettiRoot.innerHTML = '';
      reveal();
    };

    // wait for popup animation end then reveal
    const onPopupAnim = (ev)=>{
      if(ev.target !== popup) return;
      popup.removeEventListener('animationend', onPopupAnim);
      // small delay so banner/confetti are visible briefly
      setTimeout(cleanupAndReveal, 300);
    };
    popup.addEventListener('animationend', onPopupAnim);
    // fallback
    setTimeout(()=>{
      if(document.body.contains(popup)){
        popup.removeEventListener('animationend', onPopupAnim);
        cleanupAndReveal();
      }
    }, 1800);
  } else {
    reveal();
  }
}

closeBtn.addEventListener('click', ()=>{ overlay.classList.add('hidden'); document.body.classList.remove('overlay-double'); });
overlay.addEventListener('click',(e)=>{ if(e.target===overlay) { overlay.classList.add('hidden'); document.body.classList.remove('overlay-double'); } });

buildBoard();
