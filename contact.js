import { whatsappUrl } from './common.js';

const form = document.querySelector('#contact-message-form');
const status = document.querySelector('#contact-status');
const retry = document.querySelector('#contact-whatsapp-link');
form.addEventListener('submit', event => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (data.name.trim().length < 2 || data.phone.trim().length < 7 || data.message.trim().length < 2) {
    status.textContent = 'Renseignez votre nom, votre téléphone et votre message.';
    return;
  }
  const lines = ['Bonjour, je souhaite vous contacter.', `Projet : ${data.subject}`, `Nom : ${data.name.trim()}`, `Téléphone : ${data.phone.trim()}`];
  if (data.email.trim()) lines.push(`E-mail : ${data.email.trim()}`);
  lines.push(`Message : ${data.message.trim()}`);
  const url = whatsappUrl(lines.join('\n'));
  if (!url) { status.textContent = 'WhatsApp est momentanément indisponible. Réessayez plus tard.'; return; }
  retry.href = url;
  retry.hidden = false;
  const opened = window.open(url, '_blank', 'noopener,noreferrer');
  status.textContent = 'Votre message est prêt. Confirmez son envoi dans WhatsApp. Si la fenêtre ne s’ouvre pas, utilisez le lien ci-dessous.';
  // Some browsers return null for an opened tab when noopener is requested; the retry link remains available.
  if (opened) opened.opener = null;
});
