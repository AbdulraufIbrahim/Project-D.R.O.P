import { initializeApp } from 'firebase/app';
<<<<<<< HEAD
import { getDatabase, onValue, ref, serverTimestamp, set } from 'firebase/database';

// This mirrors SmartDropX/main/main.c. Keep browser configuration public; do
// not put the device's Firebase secret in this application.
=======
import { getDatabase, onValue, ref, set, serverTimestamp } from 'firebase/database';

>>>>>>> 49472370eaf838d30137c7ca5b0f414d05c6cc9e
export const firebaseConfig = {
  apiKey: 'AIzaSyA6fIzONckvCrbpGNCpNGOXiUL1B4F5p9k',
  authDomain: 'project-drop-3684a.firebaseapp.com',
  databaseURL: 'https://project-drop-3684a-default-rtdb.firebaseio.com',
  projectId: 'project-drop-3684a',
  storageBucket: 'project-drop-3684a.firebasestorage.app',
  messagingSenderId: '309750061847',
  appId: '1:309750061847:web:b7797348627abfe322b6bf',
<<<<<<< HEAD
};

export const paths = {
  farm: '/farm',
  commands: '/commands',
=======
  measurementId: 'G-CKRLS022G0',
};

export const paths = {
  latest: '/irrigation/latest',
  control: '/irrigation/control',
};

export const fieldNames = {
  temperature: 'temperatureC',
  humidity: 'humidity',
  soilMoisture: 'soilMoisturePercent',
  pumpOn: 'pumpOn',
  autoIrrigation: 'autoIrrigation',
  waterLevelPct: 'waterLevelPercent',
>>>>>>> 49472370eaf838d30137c7ca5b0f414d05c6cc9e
};

const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);

export function listenToPath(path, onData, onError) {
  return onValue(ref(database, path), snapshot => onData(snapshot.val()), onError);
}

<<<<<<< HEAD
// The ESP32 polls /commands every two seconds and resets action to "none"
// after executing it. Firmware consumes only commands.action.
export function sendFarmCommand(action) {
  return set(ref(database, paths.commands), {
    action,
    requestedAt: serverTimestamp(),
    requestedBy: 'web-dashboard',
=======
export function sendPumpCommand(command) {
  return set(ref(database, paths.control), {
    command,
    commandId: Date.now(),
    requestedAt: serverTimestamp(),
    requestedBy: 'react-dashboard',
    acknowledged: false,
>>>>>>> 49472370eaf838d30137c7ca5b0f414d05c6cc9e
  });
}
