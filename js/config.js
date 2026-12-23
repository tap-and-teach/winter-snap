// Настройки Firebase Realtime Database для Winter Snap!
// Пока поля пустые, игра автоматически работает в локальном демо-режиме
// (две вкладки браузера через BroadcastChannel ИЛИ тренировка с ботом).
// Инструкция по получению этих ключей за 5 минут — в файле README.md.

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCZzYMjbS1bDKgt9vj-OGqEdAUvjtNrnQQ',
  authDomain: 'tap-and-teach.firebaseapp.com',
  databaseURL: 'https://tap-and-teach-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'tap-and-teach',
  storageBucket: 'tap-and-teach.firebasestorage.app',
  messagingSenderId: '102647437961',
  appId: '1:102647437961:web:16ddf1ff5a50cf14d00458',
};

export function isFirebaseConfigured() {
  return Boolean(
    FIREBASE_CONFIG.apiKey &&
      FIREBASE_CONFIG.databaseURL &&
      FIREBASE_CONFIG.projectId
  );
}
