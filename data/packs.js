// Реестр наборов карточек Winter Snap!
// Вместо системных эмодзи используем векторные SVG-иконки из js/icons.js (поле iconName).

export const PACKS = [
  {
    id: 'harry-potter',
    title: 'Гарри Поттер',
    shortTitle: 'Hogwarts',
    description: 'Зимний замок, совы, шарфы, заклинания и герои',
    themeColor: '#7f1d1d',
    accentColor: '#e9c46a',
    iconName: 'bolt',
    access: 'free', // 'free' | 'paid'
    isLocked: false,
  },
  {
    id: 'home-alone',
    title: 'Один дома',
    shortTitle: 'Home Alone',
    description: 'Праздничный дом, пицца, фразы и зимние приключения',
    themeColor: '#1d4e3e',
    accentColor: '#f4a261',
    iconName: 'house',
    access: 'free', // 'free' | 'paid'
    isLocked: false,
  },
  // Задел под будущие оригинальные платные наборы:
  // {
  //   id: 'nutcracker',
  //   title: 'Щелкунчик',
  //   shortTitle: 'Nutcracker',
  //   description: 'Классическая рождественская сказка и зимний бал',
  //   themeColor: '#3b2459',
  //   accentColor: '#f2d085',
  //   iconName: 'star',
  //   access: 'paid',
  //   isLocked: true,
  // },
];

export function getUnlockedPacks() {
  return PACKS.filter((pack) => !pack.isLocked);
}
