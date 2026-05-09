import { initializeApp } from 'firebase/app';
import { getDatabase, onValue, ref, set, serverTimestamp } from 'firebase/database';

export const firebaseConfig = {
  apiKey: 'AIzaSyA6fIzONckvCrbpGNCpNGOXiUL1B4F5p9k',
  authDomain: 'project-drop-3684a.firebaseapp.com',
  databaseURL: 'https://project-drop-3684a-default-rtdb.firebaseio.com',
  projectId: 'project-drop-3684a',
  storageBucket: 'project-drop-3684a.firebasestorage.app',
  messagingSenderId: '309750061847',
  appId: '1:309750061847:web:b7797348627abfe322b6bf',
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
};

const app = initializeApp(firebaseConfig);
export const database = getDatabase(app);

export function listenToPath(path, onData, onError) {
  return onValue(ref(database, path), snapshot => onData(snapshot.val()), onError);
}

export function sendPumpCommand(command) {
  return set(ref(database, paths.control), {
    command,
    commandId: Date.now(),
    requestedAt: serverTimestamp(),
    requestedBy: 'react-dashboard',
    acknowledged: false,
  });
}
