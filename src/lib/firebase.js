import { initializeApp } from 'firebase/app';
import { getDatabase, onValue, ref, serverTimestamp, set } from 'firebase/database';

// This mirrors SmartDropX/main/main.c. Keep browser configuration public; do
// not put the device's Firebase secret in this application.
export const firebaseConfig = {
  apiKey: 'AIzaSyA6fIzONckvCrbpGNCpNGOXiUL1B4F5p9k',
  authDomain: 'project-drop-3684a.firebaseapp.com',
  databaseURL: 'https://project-drop-3684a-default-rtdb.firebaseio.com',
  projectId: 'project-drop-3684a',
  storageBucket: 'project-drop-3684a.firebasestorage.app',
  messagingSenderId: '309750061847',
  appId: '1:309750061847:web:b7797348627abfe322b6bf',
};

export const paths = {
  farm: '/farm',
  commands: '/commands',
};

const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);

export function listenToPath(path, onData, onError) {
  return onValue(ref(database, path), snapshot => onData(snapshot.val()), onError);
}

// The ESP32 polls /commands every two seconds and resets action to "none"
// after executing it. Firmware consumes only commands.action.
export function sendFarmCommand(action) {
  return set(ref(database, paths.commands), {
    action,
    requestedAt: serverTimestamp(),
    requestedBy: 'web-dashboard',
  });
}
