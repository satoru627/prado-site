import { whatsappUrl } from './common.js';

// La compilation GitHub Pages active le mode sans serveur.
const IS_STATIC_SITE = true;
const grid = document.querySelector('#vehicle-grid');
const dialog = document.querySelector('#booking-dialog');
const form = document.querySelector('#booking-form');
const formMessage = document.querySelector('#form-message');
let vehicles = [];
let mode = 'location';
let category = 'all';
let lastFocused = null;

const price = value => new Intl.NumberFormat('fr-FR').format(value);
function renderVehicles() {
  const filtered = vehicles.filter(vehicle => vehicle.modes.includes(mode) && (category === 'all' || vehicle.category === category));
  document.querySelector('#result-count').textContent = `${filtered.length} véhicule${filtered.length === 1 ? '' : 's'}`;
  grid.innerHTML = filtered.length ? filtered.map(vehicle => `
    <article class="vehicle-card">
      <div class="vehicle-image"><img src="${vehicle.image}" alt="Photographie illustrative d'une voiture ${vehicle.category.toLowerCase()}" loading="lazy"><span class="vehicle-badge">${vehicle.badge}</span></div>
      <div class="vehicle-content"><span class="vehicle-type">${vehicle.category}</span><div class="vehicle-title-row"><h3>${vehicle.name}</h3></div><p class="vehicle-description">${vehicle.description}</p>
      <div class="vehicle-specs"><span>◈ ${vehicle.transmission}</span><span>◉ ${vehicle.fuel}</span><span>♙ ${vehicle.seats} places</span></div>
      <div class="vehicle-bottom"><div class="vehicle-price"><small>${mode === 'location' ? 'À partir de' : 'Prix indicatif'}</small><strong>${price(mode === 'location' ? vehicle.rentalPrice : vehicle.salePrice)} FCFA</strong>${mode === 'location' ? ' <span>/ jour</span>' : ''}</div><button class="card-button" data-book="${vehicle.id}">${mode === 'location' ? 'Louer' : 'Acheter'} <span aria-hidden="true">↗</span></button></div></div>
    </article>`).join('') : '<p class="empty">Aucun véhicule dans cette catégorie. Essayez un autre filtre.</p>';
}

function setMode(value) {
  mode = value;
  document.querySelectorAll('[data-mode]').forEach(button => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  document.querySelector('#quick-mode').value = mode;
  renderVehicles();
}

document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
document.querySelector('#category').addEventListener('change', event => { category = event.target.value; document.querySelector('#quick-category').value = category; renderVehicles(); });
document.querySelector('#quick-search').addEventListener('click', () => {
  category = document.querySelector('#quick-category').value;
  document.querySelector('#category').value = category;
  setMode(document.querySelector('#quick-mode').value);
  document.querySelector('#catalogue').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

grid.addEventListener('click', event => {
  const button = event.target.closest('[data-book]');
  if (!button) return;
  const vehicle = vehicles.find(item => item.id === button.dataset.book);
  if (!vehicle) return;
  lastFocused = button;
  form.reset();
  form.hidden = false;
  document.querySelector('#success-state').hidden = true;
  formMessage.textContent = '';
  form.elements.vehicleId.value = vehicle.id;
  form.elements.type.value = mode;
  document.querySelector('#booking-title').textContent = mode === 'location' ? 'Demande de location' : 'Demande d’achat';
  document.querySelector('#booking-subtitle').textContent = `${vehicle.name} · ${mode === 'location' ? 'À partir de ' + price(vehicle.rentalPrice) + ' FCFA / jour' : 'Prix indicatif : ' + price(vehicle.salePrice) + ' FCFA'}`;
  document.querySelectorAll('.rental-date').forEach(label => { label.hidden = mode !== 'location'; label.querySelector('input').required = mode === 'location'; });
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0,10);
  form.elements.startDate.min = localToday;
  form.elements.endDate.min = localToday;
  dialog.showModal();
});
function closeDialog() { dialog.close(); }
document.querySelector('.close-dialog').addEventListener('click', closeDialog);
document.querySelector('.done-button').addEventListener('click', closeDialog);
dialog.addEventListener('close', () => lastFocused?.focus());
form.elements.startDate.addEventListener('change', () => { form.elements.endDate.min = form.elements.startDate.value; });
form.addEventListener('submit', async event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (data.type === 'location' && data.endDate <= data.startDate) { formMessage.textContent = 'La date de retour doit suivre la date de départ.'; return; }
  const vehicle = vehicles.find(item => item.id === data.vehicleId);
  const lines = [`Bonjour, je souhaite faire une demande de ${data.type}.`, `Véhicule : ${vehicle?.name || ''}`, `Nom : ${data.name}`, `Téléphone : ${data.phone}`, `E-mail : ${data.email}`];
  if (data.type === 'location') lines.push(`Départ : ${data.startDate}`, `Retour : ${data.endDate}`);
  if (data.message?.trim()) lines.push(`Message : ${data.message.trim()}`);
  const url = whatsappUrl(lines.join('\n'));
  if (IS_STATIC_SITE && !url) { formMessage.textContent = 'WhatsApp est momentanément indisponible. Réessayez plus tard.'; return; }
  if (data.name.trim().length < 2 || data.phone.trim().length < 7) { formMessage.textContent = 'Vérifiez votre nom et votre numéro de téléphone.'; return; }
  const whatsappWindow = url ? window.open('about:blank', '_blank') : null;
  if (whatsappWindow) whatsappWindow.opener = null;
  const button = form.querySelector('[type="submit"]');
  button.disabled = true; formMessage.textContent = IS_STATIC_SITE ? 'Préparation du message…' : 'Enregistrement en cours…';
  try {
    if (!IS_STATIC_SITE) {
      const response = await fetch('/api/reservations', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Impossible d’enregistrer la demande.');
    }
    const retry = document.querySelector('#booking-whatsapp-link');
    retry.hidden = !url;
    if (url) retry.href = url;
    document.querySelector('#booking-success-message').textContent = url
      ? 'Votre demande est prête dans WhatsApp. Vérifiez le message, puis appuyez sur Envoyer. Si WhatsApp ne s’est pas ouvert, utilisez le bouton ci-dessous.'
      : 'Votre demande est enregistrée. WhatsApp est momentanément indisponible.';
    document.querySelector('#success-state h3').textContent = IS_STATIC_SITE ? 'Votre message est prêt.' : 'Demande enregistrée.';
    if (whatsappWindow && url) {
      try { whatsappWindow.location.replace(url); } catch { whatsappWindow.close(); }
    }
    form.hidden = true;
    document.querySelector('#success-state').hidden = false;
    document.querySelector('.done-button').focus();
  } catch (error) { whatsappWindow?.close(); formMessage.textContent = error.message || 'Connexion impossible. Réessayez.'; }
  finally { button.disabled = false; }
});

try {
  const response = await fetch('./vehicles.json');
  if (!response.ok) throw new Error('Catalogue indisponible');
  vehicles = await response.json();
  renderVehicles();
} catch { grid.innerHTML = '<p class="empty">Le catalogue ne peut pas être chargé. Vérifiez que le serveur est démarré, puis rechargez la page.</p>'; }
