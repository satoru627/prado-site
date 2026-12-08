import { WHATSAPP_NUMBER } from './config.js';

export function whatsappUrl(message = '') {
  const number = WHATSAPP_NUMBER.replace(/[\s()+.-]/g, '');
  if (!/^[1-9]\d{7,14}$/.test(number)) return null;
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

const menu = document.querySelector('.mobile-menu');
menu?.addEventListener('click', event => {
  if (event.target.closest('a')) menu.removeAttribute('open');
});

const whatsapp = document.querySelector('[data-whatsapp]');
if (whatsapp) {
  const url = whatsappUrl('Bonjour, je souhaite obtenir des renseignements sur vos véhicules.');
  if (url) {
    whatsapp.href = url;
    whatsapp.target = '_blank';
    whatsapp.rel = 'noopener noreferrer';
  } else {
    whatsapp.href = './contact.html';
    whatsapp.setAttribute('aria-label', 'Nous contacter ; WhatsApp est momentanément indisponible');
  }
}
