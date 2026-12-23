// Расширенная база карточек Winter Snap!
// 2 набора × 3 уровня (A1, A2, B1) × 12 карточек (6 image + 6 word/phrase) = 72 карточки.
// В комбинированном режиме:
// - cardType: 'image' -> карточка-картинка (при SNAP! проверка перевода НЕ запускается)
// - cardType: 'word'  -> карточка со словом или фразой (при SNAP! запускается проверка перевода)
// Поле duel зарезервировано под Этап 2 (Тактическая дуэль).

const STYLE_PREFIX =
  'Cozy vintage Christmas storybook gouache illustration with subtle gold foil accents, warm candlelight, vertical 3:4 full-bleed edge-to-edge playing card artwork with zero outer border and zero cream margin, rich festive winter mood, clean readable central silhouette, zero text, zero letters, zero watermarks, original stylized art not copied from photos';

export const READY_CARD_IMAGES = new Set([
  // Harry Potter — A1 (6/6 готовы!)
  'hp-boy-wizard',
  'hp-owl',
  'hp-hat',
  'hp-scarf',
  'hp-broom',
  'hp-castle',
  // Home Alone — A1 (6/6 готовы!)
  'ha-clever-boy',
  'ha-cheese-pizza',
  'ha-tree',
  'ha-gift',
  'ha-house',
  'ha-sled',
  // Harry Potter — A2 (6/6 готовы!)
  'hp-girl-witch',
  'hp-redhead-friend',
  'hp-wand',
  'hp-candle',
  'hp-potion',
  'hp-frog',
  // Home Alone — A2 (6/6 готовы!)
  'ha-tall-burglar',
  'ha-short-burglar',
  'ha-paint-can',
  'ha-toy-car',
  'ha-bauble',
  'ha-pigeon-lady',
  // Harry Potter — B1 (6/6 готовы!)
  'hp-mirror',
  'hp-chess',
  'hp-stag',
  'hp-key',
  'hp-quidditch-ball',
  'hp-beard-wizard',
  // Home Alone — B1 (6/6 готовы!)
  'ha-blueprint',
  'ha-fireplace',
  'ha-alarm',
  'ha-suitcase',
  'ha-wreath',
  'ha-turtle-doves',
]);

function imgCard(id, packId, level, en, ru, kind, iconName, promptDetail) {
  return {
    id,
    packId,
    level,
    matchKey: id,
    cardType: 'image',
    en,
    ru,
    kind, // 'hero' | 'item' | 'scene'
    image: `assets/cards/${id}.jpg`,
    hasImage: READY_CARD_IMAGES.has(id),
    iconName,
    artPrompt: `${STYLE_PREFIX}: ${promptDetail}`,
    duel: null,
  };
}

function wordCard(id, packId, level, en, ru, kind, iconName, promptDetail = '') {
  return {
    id,
    packId,
    level,
    matchKey: id,
    cardType: 'word',
    en,
    ru,
    kind,
    image: `assets/cards/${id}.jpg`,
    iconName,
    artPrompt: promptDetail ? `${STYLE_PREFIX}: ${promptDetail}` : '',
    duel: null,
  };
}

export const CARDS = [
  // =========================================================
  // HARRY POTTER — A1 (6 image + 6 word/phrase = 12)
  // =========================================================
  imgCard('hp-boy-wizard', 'harry-potter', 'A1', 'Wizard', 'Волшебник', 'hero', 'emblemHero',
    'original stylized friendly young boy wizard with round spectacles, messy dark hair, burgundy-and-gold striped wool scarf, holding a glowing wooden wand while soft snow falls'),
  imgCard('hp-owl', 'harry-potter', 'A1', 'Owl', 'Сова', 'item', 'emblemOwl',
    'fluffy snowy white owl perched on a frosty pine branch holding a sealed cream envelope with a red wax seal under falling snowflakes'),
  imgCard('hp-hat', 'harry-potter', 'A1', 'Hat', 'Шляпа', 'item', 'emblemHat',
    'charming ancient brown patched pointed wizard hat resting on a wooden stool beside glowing candles and holly berries'),
  imgCard('hp-scarf', 'harry-potter', 'A1', 'Scarf', 'Шарф', 'item', 'emblemHat',
    'cozy thick knitted burgundy and golden striped winter scarf draped gracefully over a frosty castle windowsill'),
  imgCard('hp-broom', 'harry-potter', 'A1', 'Broom', 'Метла', 'item', 'emblemWand',
    'classic handcrafted wooden flying broomstick with tidy twigs and gold ribbon floating over snow-dusted rooftops'),
  imgCard('hp-castle', 'harry-potter', 'A1', 'Castle', 'Замок', 'scene', 'emblemPine',
    'majestic winter stone castle with glowing warm amber windows and tall pointed snowy turrets above a frozen lake'),

  wordCard('hp-w-letter', 'harry-potter', 'A1', 'Magic letter', 'Волшебное письмо', 'item', 'emblemLetter'),
  wordCard('hp-w-train', 'harry-potter', 'A1', 'Red train', 'Красный поезд', 'scene', 'emblemTrain'),
  wordCard('hp-w-book', 'harry-potter', 'A1', 'Old book', 'Старая книга', 'item', 'book'),
  wordCard('hp-w-cat', 'harry-potter', 'A1', 'Ginger cat', 'Рыжий кот', 'item', 'emblemHero'),
  wordCard('hp-w-snow', 'harry-potter', 'A1', 'Winter night', 'Зимняя ночь', 'scene', 'snowflake'),
  wordCard('hp-w-happy', 'harry-potter', 'A1', 'Happy Christmas!', 'Счастливого Рождества!', 'scene', 'star'),

  // =========================================================
  // HARRY POTTER — A2 (6 image + 6 word/phrase = 12)
  // =========================================================
  imgCard('hp-girl-witch', 'harry-potter', 'A2', 'Clever Witch', 'Умная волшебница', 'hero', 'emblemHero',
    'original stylized clever young girl witch with wavy chestnut hair and burgundy knit scarf hugging two vintage leather books in a snowy courtyard'),
  imgCard('hp-redhead-friend', 'harry-potter', 'A2', 'Best Friend', 'Лучший друг', 'hero', 'emblemHero',
    'original stylized cheerful red-haired boy in a cozy homemade chunky knit Christmas sweater holding a warm mug of cocoa and grinning'),
  imgCard('hp-wand', 'harry-potter', 'A2', 'Magic Wand', 'Волшебная палочка', 'item', 'emblemWand',
    'elegant carved walnut wand resting on green velvet emitting a gentle swirl of warm golden winter sparks'),
  imgCard('hp-candle', 'harry-potter', 'A2', 'Floating Candle', 'Парящая свеча', 'scene', 'emblemFlame',
    'cluster of glowing cream beeswax candles gently floating in mid-air beneath a starry winter night ceiling'),
  imgCard('hp-potion', 'harry-potter', 'A2', 'Potion', 'Зелье', 'item', 'emblemFlame',
    'round glass apothecary bottle filled with shimmering golden swirling liquid tied with a festive twine tag'),
  imgCard('hp-frog', 'harry-potter', 'A2', 'Chocolate Frog', 'Шоколадная лягушка', 'item', 'emblemGift',
    'whimsical dark chocolate frog figurine peeking playfully out of a starry royal blue and gold foil box'),

  wordCard('hp-w-cloak', 'harry-potter', 'A2', 'Warm cloak', 'Тёплый плащ', 'item', 'emblemHat'),
  wordCard('hp-w-sweater', 'harry-potter', 'A2', 'Knitted sweater', 'Вязаный свитер', 'item', 'emblemGift'),
  wordCard('hp-w-snowball', 'harry-potter', 'A2', 'Throw a snowball', 'Бросить снежок', 'scene', 'snowflake'),
  wordCard('hp-w-feast', 'harry-potter', 'A2', 'Great feast', 'Праздничный пир', 'scene', 'emblemFlame'),
  wordCard('hp-w-aboard', 'harry-potter', 'A2', 'All aboard!', 'Все на посадку!', 'scene', 'emblemTrain'),
  wordCard('hp-w-secret', 'harry-potter', 'A2', 'Secret door', 'Тайная дверь', 'scene', 'emblemKey'),

  // =========================================================
  // HARRY POTTER — B1 (6 image + 6 word/phrase = 12)
  // =========================================================
  imgCard('hp-mirror', 'harry-potter', 'B1', 'Magic Mirror', 'Волшебное зеркало', 'item', 'star',
    'ornate towering antique gold mirror frame standing in a quiet snowy hall reflecting warm golden hearth light'),
  imgCard('hp-chess', 'harry-potter', 'B1', 'Wizard Chess', 'Волшебные шахматы', 'item', 'emblemHero',
    'detailed carved marble and bronze knight chess piece standing on a frosted wooden chessboard bathed in candlelight'),
  imgCard('hp-stag', 'harry-potter', 'B1', 'Silver Stag', 'Серебряный олень', 'scene', 'snowflake',
    'graceful translucent glowing silver-blue spirit stag standing peacefully among snowy evergreen trees at night'),
  imgCard('hp-key', 'harry-potter', 'B1', 'Winged Key', 'Крылатый ключ', 'item', 'emblemKey',
    'antique brass skeleton key with delicate shimmering dragonfly wings fluttering near warm lantern light'),
  imgCard('hp-quidditch-ball', 'harry-potter', 'B1', 'Golden Ball', 'Золотой мяч', 'item', 'star',
    'tiny gleaming engraved golden sphere with graceful feathered silver wings hovering above frosty evergreen branches'),
  imgCard('hp-beard-wizard', 'harry-potter', 'B1', 'Headmaster', 'Директор школы', 'hero', 'emblemHero',
    'original stylized kind elderly wizard with half-moon spectacles, long silver beard, midnight-blue starry robe and warm smile'),

  wordCard('hp-w-hourglass', 'harry-potter', 'B1', 'Time-turner', 'Маховик времени', 'item', 'clock'),
  wordCard('hp-w-ticket', 'harry-potter', 'B1', 'Platform ticket', 'Билет на платформу', 'item', 'emblemLetter'),
  wordCard('hp-w-cauldron', 'harry-potter', 'B1', 'Bubbling cauldron', 'Кипящий котёл', 'item', 'emblemFlame'),
  wordCard('hp-w-lantern', 'harry-potter', 'B1', 'Glowing lantern', 'Светящийся фонарь', 'item', 'emblemFlame'),
  wordCard('hp-w-passage', 'harry-potter', 'B1', 'Hidden passage', 'Скрытый проход', 'scene', 'emblemKey'),
  wordCard('hp-w-spell', 'harry-potter', 'B1', 'Cast a spell', 'Произнести заклинание', 'scene', 'emblemWand'),

  // =========================================================
  // HOME ALONE — A1 (6 image + 6 word/phrase = 12)
  // =========================================================
  imgCard('ha-clever-boy', 'home-alone', 'A1', 'Clever Boy', 'Умный мальчик', 'hero', 'emblemHero',
    'original stylized cheeky young blonde boy wearing a cozy red knitted winter beanie and green striped sweater with a bright friendly grin'),
  imgCard('ha-cheese-pizza', 'home-alone', 'A1', 'Pizza', 'Пицца', 'item', 'emblemGift',
    'delicious golden hot slice of melted cheese pizza lifting from a festive striped cardboard box on a cozy wooden table'),
  imgCard('ha-tree', 'home-alone', 'A1', 'Christmas Tree', 'Новогодняя ёлка', 'scene', 'emblemPine',
    'lush classic living-room Christmas tree glowing with warm fairy lights, glass red and gold baubles, and wrapped presents'),
  imgCard('ha-gift', 'home-alone', 'A1', 'Present', 'Подарок', 'item', 'emblemGift',
    'beautifully wrapped crimson and pine-green gift boxes tied with satin gold ribbons sitting on crisp snow'),
  imgCard('ha-house', 'home-alone', 'A1', 'Brick House', 'Кирпичный дом', 'scene', 'house',
    'classic grand suburban red-brick family home warmly lit from inside with wreaths on every window on a snowy winter night'),
  imgCard('ha-sled', 'home-alone', 'A1', 'Sled', 'Санки', 'item', 'emblemTrain',
    'vintage curved wooden snow sled with crimson runners parked on fresh sparkling snow beside pine trees'),

  wordCard('ha-w-mittens', 'home-alone', 'A1', 'Warm mittens', 'Тёплые варежки', 'item', 'emblemGift'),
  wordCard('ha-w-icecream', 'home-alone', 'A1', 'Sweet ice cream', 'Сладкое мороженое', 'item', 'star'),
  wordCard('ha-w-stocking', 'home-alone', 'A1', 'Red stocking', 'Красный носок', 'item', 'emblemGift'),
  wordCard('ha-w-star', 'home-alone', 'A1', 'Golden star', 'Золотая звезда', 'item', 'star'),
  wordCard('ha-w-home', 'home-alone', 'A1', 'Home alone!', 'Один дома!', 'scene', 'house'),
  wordCard('ha-w-cheese', 'home-alone', 'A1', 'Cheese pizza', 'Сырная пицца', 'item', 'emblemGift'),

  // =========================================================
  // HOME ALONE — A2 (6 image + 6 word/phrase = 12)
  // =========================================================
  imgCard('ha-tall-burglar', 'home-alone', 'A2', 'Tall Burglar', 'Высокий грабитель', 'hero', 'emblemHero',
    'original stylized goofy tall cartoon burglar in a dark knit beanie, winter coat, wool scarf looking hilariously surprised in snow'),
  imgCard('ha-short-burglar', 'home-alone', 'A2', 'Short Burglar', 'Низкий грабитель', 'hero', 'emblemHero',
    'original stylized grumpy short cartoon burglar in a vintage dark winter cap and long overcoat clutching a tiny flashlight in snow'),
  imgCard('ha-paint-can', 'home-alone', 'A2', 'Paint Can', 'Банка с краской', 'item', 'emblemGift',
    'metal red-and-cream paint can swinging playfully on a thick rope over a cozy wooden staircase decorated with garland'),
  imgCard('ha-toy-car', 'home-alone', 'A2', 'Toy Car', 'Игрушечная машинка', 'item', 'emblemTrain',
    'cluster of shiny colorful vintage die-cast miniature toy cars scattered playfully across a polished wooden floor'),
  imgCard('ha-bauble', 'home-alone', 'A2', 'Ornament', 'Ёлочный шар', 'item', 'star',
    'hand-painted ruby red and gold glass Christmas tree bauble reflecting warm candlelight beside frosted pine'),
  imgCard('ha-pigeon-lady', 'home-alone', 'A2', 'Kind Lady', 'Добрая дама', 'hero', 'emblemOwl',
    'original stylized gentle elderly woman in a warm dark wool coat and beret smiling in a snowy park surrounded by white doves'),

  wordCard('ha-w-iron', 'home-alone', 'A2', 'Heavy iron', 'Тяжёлый утюг', 'item', 'emblemGift'),
  wordCard('ha-w-popcorn', 'home-alone', 'A2', 'Hot popcorn', 'Горячий попкорн', 'item', 'star'),
  wordCard('ha-w-ticket', 'home-alone', 'A2', 'Plane ticket', 'Билет на самолёт', 'item', 'emblemLetter'),
  wordCard('ha-w-spider', 'home-alone', 'A2', 'Toy spider', 'Игрушечный паучок', 'item', 'snowflake'),
  wordCard('ha-w-change', 'home-alone', 'A2', 'Keep the change!', 'Сдачи не надо!', 'scene', 'star'),
  wordCard('ha-w-watch', 'home-alone', 'A2', 'Watch out!', 'Осторожно!', 'scene', 'emblemFlame'),

  // =========================================================
  // HOME ALONE — B1 (6 image + 6 word/phrase = 12)
  // =========================================================
  imgCard('ha-blueprint', 'home-alone', 'B1', 'Trap Plan', 'План ловушек', 'item', 'emblemLetter',
    'hand-drawn cozy whimsical house blueprint map on cream paper with little red crayon arrows, coiled rope, and pencil'),
  imgCard('ha-fireplace', 'home-alone', 'B1', 'Fireplace', 'Камин', 'scene', 'emblemFlame',
    'warm roaring brick fireplace adorned with evergreen garland, red velvet bows, glowing brass candlesticks, and crackling logs'),
  imgCard('ha-alarm', 'home-alone', 'B1', 'Alarm Clock', 'Будильник', 'item', 'clock',
    'retro bright red twin-bell metal alarm clock glowing under soft moonlight beside a crisp white winter pillow'),
  imgCard('ha-suitcase', 'home-alone', 'B1', 'Suitcase', 'Чемодан', 'item', 'emblemGift',
    'classic vintage dark brown leather travel suitcase covered in festive winter stickers sitting in a snowy foyer'),
  imgCard('ha-wreath', 'home-alone', 'B1', 'Door Wreath', 'Рождественский венок', 'item', 'emblemPine',
    'lush frosted evergreen pine wreath decorated with crimson velvet ribbon, cinnamon sticks, and golden berries'),
  imgCard('ha-turtle-doves', 'home-alone', 'B1', 'Twin Doves', 'Две горлицы', 'item', 'emblemOwl',
    'two delicate porcelain-white holiday turtle doves ornaments tied with tiny golden ribbons resting on emerald velvet'),

  wordCard('ha-w-flashlight', 'home-alone', 'B1', 'Bright flashlight', 'Яркий фонарик', 'item', 'emblemFlame'),
  wordCard('ha-w-shovel', 'home-alone', 'B1', 'Snow shovel', 'Лопата для снега', 'item', 'snowflake'),
  wordCard('ha-w-street', 'home-alone', 'B1', 'Quiet snowy street', 'Тихая снежная улица', 'scene', 'house'),
  wordCard('ha-w-grocery', 'home-alone', 'B1', 'Grocery bag', 'Пакет с покупками', 'item', 'emblemGift'),
  wordCard('ha-w-promise', 'home-alone', 'B1', 'Keep a promise', 'Сдержать обещание', 'scene', 'star'),
  wordCard('ha-w-oversleep', 'home-alone', 'B1', 'Oversleep the flight', 'Проспать рейс', 'scene', 'clock'),
];
