// Единая библиотека векторных SVG-иконок Winter Snap!
// Никаких дешёвых системных эмодзи — только аккуратная векторная графика.

const SVG_BASE = (paths, size = 18, className = '') =>
  `<svg class="ws-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

export const ICONS = {
  snowflake: `<g stroke-width="1.35"><line x1="12" y1="2.2" x2="12" y2="21.8"/><line x1="3.5" y1="7.1" x2="20.5" y2="16.9"/><line x1="20.5" y1="7.1" x2="3.5" y2="16.9"/><polygon points="12 8.7 14.85 10.35 14.85 13.65 12 15.3 9.15 13.65 9.15 10.35" stroke-width="1.15"/><polyline points="10.1 4.9 12 6.4 13.9 4.9"/><polyline points="10.1 19.1 12 17.6 13.9 19.1"/><polyline points="5.3 10.3 7.2 9.2 6.8 7.0"/><polyline points="17.2 17.0 16.8 14.8 18.7 13.7"/><polyline points="18.7 10.3 16.8 9.2 17.2 7.0"/><polyline points="6.8 17.0 7.2 14.8 5.3 13.7"/><circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none"/></g>`,
  sparkle: `<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z" fill="currentColor" stroke="none"/>`,
  star: `<polygon points="12 2.5 14.9 8.6 21.5 9.5 16.7 14.2 17.9 20.8 12 17.6 6.1 20.8 7.3 14.2 2.5 9.5 9.1 8.6 12 2.5"/>`,
  starFill: `<polygon points="12 2.5 14.9 8.6 21.5 9.5 16.7 14.2 17.9 20.8 12 17.6 6.1 20.8 7.3 14.2 2.5 9.5 9.1 8.6 12 2.5" fill="currentColor"/>`,
  bolt: `<polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" fill="currentColor" stroke="none"/>`,
  snapCrest: `<path d="M12 2.2l2.15 6.45L20.8 12l-6.65 3.35L12 21.8l-2.15-6.45L3.2 12l6.65-3.35L12 2.2z" fill="currentColor" stroke="none"/><path d="M18.6 4.4l.75 1.85 1.85.75-1.85.75-.75 1.85-.75-1.85L16 7l1.85-.75.75-1.85z" fill="currentColor" stroke="none"/><path d="M5.4 15.4l.55 1.35 1.35.55-1.35.55-.55 1.35-.55-1.35-1.35-.55 1.35-.55.55-1.35z" fill="currentColor" stroke="none"/>`,
  house: `<path d="M3 11.5L12 4l9 7.5"/><path d="M5.5 10.5V20h13v-9.5"/><path d="M10 20v-5h4v5"/>`,
  soundOn: `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/>`,
  soundOff: `<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>`,
  stop: `<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>`,
  logout: `<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>`,
  link: `<path d="M10 13a5 5 0 0 0 7.1 0l2.8-2.8a5 5 0 0 0-7.1-7.1L11.2 4.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-2.8 2.8a5 5 0 0 0 7.1 7.1l1.6-1.6"/>`,
  copy: `<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>`,
  bot: `<rect x="4" y="8" width="16" height="12" rx="3"/><line x1="12" y1="4" x2="12" y2="8"/><circle cx="12" cy="3" r="1.3" fill="currentColor"/><circle cx="9" cy="14" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r="1.4" fill="currentColor" stroke="none"/>`,
  shield: `<path d="M12 3l8 3.2v5.8c0 5-3.4 8.2-8 9.8-4.6-1.6-8-4.8-8-9.8V6.2L12 3z"/>`,
  play: `<polygon points="7 4 20 12 7 20 7 4" fill="currentColor" stroke="none"/>`,
  check: `<polyline points="20 6 9 17 4 12" stroke-width="2.4"/>`,
  cross: `<line x1="18" y1="6" x2="6" y2="18" stroke-width="2.4"/><line x1="6" y1="6" x2="18" y2="18" stroke-width="2.4"/>`,
  refresh: `<polyline points="23 4 23 10 17 10"/><path d="M20.5 15a9 9 0 1 1-2.2-9.4L23 10"/>`,
  sliders: `<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="9" cy="6" r="2" fill="#0b2019"/><circle cx="15" cy="12" r="2" fill="#0b2019"/><circle cx="11" cy="18" r="2" fill="#0b2019"/>`,
  book: `<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><line x1="9" y1="8" x2="16" y2="8"/><line x1="9" y1="12" x2="14" y2="12"/>`,
  cards: `<rect x="4" y="6" width="11" height="14" rx="2"/><path d="M9 4h9a2 2 0 0 1 2 2v11"/>`,
  image: `<rect x="3" y="4" width="18" height="16" rx="2.5"/><circle cx="8.5" cy="9.5" r="1.5" fill="currentColor" stroke="none"/><polyline points="21 15 16 10 5 20"/>`,
  type: `<polyline points="4 7 4 4 20 4 20 7"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="9" y1="20" x2="15" y2="20"/>`,
  mic: `<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="21"/>`,
  trophy: `<path d="M6 4h12v5a6 6 0 0 1-12 0V4z"/><path d="M6 6H3v2a3 3 0 0 0 3 3"/><path d="M18 6h3v2a3 3 0 0 1-3 3"/><line x1="12" y1="15" x2="12" y2="19"/><line x1="8" y1="20" x2="16" y2="20"/>`,
  lock: `<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>`,
  clock: `<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>`,
  music: `<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>`,
  pause: `<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>`,
  skipNext: `<polygon points="5 4 15 12 5 20 5 4" fill="currentColor" stroke="none"/><line x1="19" y1="5" x2="19" y2="19" stroke-width="2.2"/>`,
  message: `<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>`,
  // Изящные тематические SVG-эмблемы для карточек-заглушек (пока картинка не сгенерирована)
  emblemHero: `<circle cx="12" cy="8" r="4"/><path d="M5 20c0-3.8 3.1-6.5 7-6.5s7 2.7 7 6.5"/><path d="M9 5l3-2 3 2"/>`,
  emblemOwl: `<path d="M12 4c-3.8 0-6 2.8-6 6.8 0 4.5 2.4 8.2 6 9.2 3.6-1 6-4.7 6-9.2C18 6.8 15.8 4 12 4z"/><circle cx="9.8" cy="10" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.2" cy="10" r="1.2" fill="currentColor" stroke="none"/><polygon points="12 11.4 10.9 13 13.1 13" fill="currentColor" stroke="none"/>`,
  emblemKey: `<circle cx="8" cy="12" r="4"/><line x1="12" y1="12" x2="21" y2="12"/><line x1="17" y1="12" x2="17" y2="15.5"/><line x1="20" y1="12" x2="20" y2="14.5"/>`,
  emblemWand: `<line x1="4" y1="20" x2="17" y2="7" stroke-width="2.2"/><path d="M18 3l.6 1.9L20.5 5.5l-1.9.6L18 8l-.6-1.9-1.9-.6 1.9-.6z" fill="currentColor" stroke="none"/>`,
  emblemPine: `<polygon points="12 3 6.5 11 17.5 11"/><polygon points="12 8.5 5 17 19 17"/><line x1="12" y1="17" x2="12" y2="21"/>`,
  emblemGift: `<rect x="4" y="10" width="16" height="10" rx="1.5"/><line x1="12" y1="6" x2="12" y2="20"/><line x1="4" y1="14" x2="20" y2="14"/><path d="M12 10c-2 0-4-1.3-4-2.8S9.8 5 12 10c2.2-5 4-4.3 4-2.8S14 10 12 10z"/>`,
  emblemFlame: `<path d="M12 3c2 3.5 5.5 6 5.5 10.2A5.5 5.5 0 0 1 6.5 13.2C6.5 9.8 9 7.8 10 6c.4 1.6 1.5 2.4 2 2.4C12 6.8 11.7 5 12 3z"/>`,
  emblemLetter: `<rect x="3" y="6" width="18" height="12" rx="2"/><polyline points="3 7 12 13.5 21 7"/>`,
  emblemHat: `<path d="M4 18h16"/><path d="M7 18l5-14 5 14"/><circle cx="12" cy="4" r="1"/>`,
  emblemTrain: `<rect x="5" y="6" width="14" height="10" rx="2.5"/><line x1="5" y1="12" x2="19" y2="12"/><circle cx="8.5" cy="18.5" r="1.5"/><circle cx="15.5" cy="18.5" r="1.5"/>`,
};

export function icon(name, size = 18, className = '') {
  const path = ICONS[name] || ICONS.snowflake;
  return SVG_BASE(path, size, className);
}

export function cardEmblemName(card) {
  if (!card) return 'snowflake';
  if (card.kind === 'hero') return 'emblemHero';
  const id = (card.id || '').toLowerCase();
  if (id.includes('owl') || id.includes('dove')) return 'emblemOwl';
  if (id.includes('key') || id.includes('lock')) return 'emblemKey';
  if (id.includes('wand') || id.includes('spell') || id.includes('magic')) return 'emblemWand';
  if (id.includes('tree') || id.includes('wreath')) return 'emblemPine';
  if (id.includes('gift') || id.includes('bag') || id.includes('frog')) return 'emblemGift';
  if (id.includes('fire') || id.includes('candle') || id.includes('lantern')) return 'emblemFlame';
  if (id.includes('letter') || id.includes('ticket') || id.includes('plan')) return 'emblemLetter';
  if (id.includes('hat') || id.includes('scarf') || id.includes('cloak')) return 'emblemHat';
  if (id.includes('train') || id.includes('sled') || id.includes('car')) return 'emblemTrain';
  if (id.includes('star') || id.includes('ball')) return 'star';
  return card.packId === 'harry-potter' ? 'emblemWand' : 'emblemPine';
}
