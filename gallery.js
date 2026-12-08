import './common.js';

const gallery = document.querySelector('#gallery');
const image = document.querySelector('#gallery-image');
const title = document.querySelector('#gallery-title');
const category = document.querySelector('#gallery-category');
const description = document.querySelector('#gallery-description');
const count = document.querySelector('#gallery-count');
const thumbnails = document.querySelector('#gallery-thumbnails');
const play = document.querySelector('#gallery-play');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let vehicles = [];
let selected = 0;
let autoplay = !reducedMotion.matches;
let timer;
let pointerInside = false;

function stopTimer() { clearInterval(timer); timer = undefined; }
function startTimer() {
  stopTimer();
  if (autoplay && !pointerInside && !gallery.contains(document.activeElement) && !document.hidden && vehicles.length > 1) timer = setInterval(() => show(selected + 1, false), 5000);
}
function show(index, announce = true) {
  if (!vehicles.length) return;
  selected = (index + vehicles.length) % vehicles.length;
  const vehicle = vehicles[selected];
  image.src = vehicle.image;
  image.alt = `Photographie illustrative : ${vehicle.name}`;
  title.textContent = vehicle.name;
  category.textContent = vehicle.category;
  description.textContent = vehicle.description;
  count.setAttribute('aria-live', announce ? 'polite' : 'off');
  count.textContent = `${String(selected + 1).padStart(2, '0')} / ${String(vehicles.length).padStart(2, '0')}`;
  thumbnails.querySelectorAll('button').forEach((button, index) => {
    button.classList.toggle('selected', index === selected);
    button.setAttribute('aria-pressed', String(index === selected));
  });
}
function updatePlay() {
  play.textContent = autoplay ? 'Mettre en pause' : 'Lancer le défilement';
  play.setAttribute('aria-pressed', String(!autoplay));
}
document.querySelector('#gallery-prev').addEventListener('click', () => { show(selected - 1); startTimer(); });
document.querySelector('#gallery-next').addEventListener('click', () => { show(selected + 1); startTimer(); });
play.addEventListener('click', () => { autoplay = !autoplay; updatePlay(); startTimer(); });
gallery.addEventListener('mouseenter', () => { pointerInside = true; stopTimer(); });
gallery.addEventListener('mouseleave', () => { pointerInside = false; startTimer(); });
gallery.addEventListener('focusin', stopTimer);
gallery.addEventListener('focusout', event => { if (!gallery.contains(event.relatedTarget)) startTimer(); });
document.addEventListener('visibilitychange', startTimer);

try {
  const response = await fetch('./vehicles.json');
  if (!response.ok) throw new Error('Catalogue indisponible');
  const catalogue = await response.json();
  // Les photos de démonstration sont illustratives : leurs légendes décrivent
  // le véhicule visible, sans prétendre représenter le modèle du catalogue.
  const photoLabels = {
    'range-rover-evoque': ['Audi sportive', 'Sportive', 'Une allure affirmée.'],
    'mercedes-classe-c': ['Mercedes coupé', 'Sportive', 'Des lignes pensées pour la route.'],
    'porsche-911': ['Coupé sportif', 'Sportive', 'Le plaisir de conduire.'],
    'bmw-x5': ['Berline BMW', 'Berline', 'Confort et caractère.'],
    'audi-a5': ['Audi Sportback', 'Berline', 'Une silhouette élégante.'],
    'mercedes-g': ['Mercedes Classe G', 'SUV', 'Une présence incomparable.']
  };
  vehicles = catalogue.filter(vehicle => photoLabels[vehicle.id]).map(vehicle => {
    const [name, category, description] = photoLabels[vehicle.id];
    return { ...vehicle, name, category, description };
  });
  if (!vehicles.length) throw new Error('Aucun véhicule');
  vehicles.forEach((vehicle, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gallery-thumb';
    button.setAttribute('aria-label', `Voir ${vehicle.name}`);
    const thumbnail = document.createElement('img');
    thumbnail.src = vehicle.image;
    thumbnail.alt = '';
    thumbnail.loading = 'lazy';
    const name = document.createElement('span');
    name.textContent = vehicle.name;
    button.append(thumbnail, name);
    button.addEventListener('click', () => { show(index); startTimer(); });
    thumbnails.append(button);
  });
  show(0, false);
  updatePlay();
  startTimer();
} catch {
  description.textContent = 'La galerie est momentanément indisponible. Réessayez plus tard.';
  play.disabled = true;
  document.querySelector('#gallery-prev').disabled = true;
  document.querySelector('#gallery-next').disabled = true;
}
