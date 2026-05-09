# Smart Drop Dashboard

React + Vite dashboard for the ESP32 Smart Drop irrigation system.

## Run locally

```powershell
npm install
npm run dev
```

Open the URL Vite prints, usually `http://127.0.0.1:5173`.

## Firebase

The dashboard reads `/irrigation/latest` and writes commands to `/irrigation/control`.
Publish `database.rules.json` in Firebase Realtime Database Rules before testing live data.

## ESP32 commands

The web dashboard sends:

- `auto_on`
- `pump_on`
- `pump_off`
- `auto_off`

The ESP32 sketch polls `/irrigation/control`, executes the command, and writes acknowledgement fields back to the same path.
"# Project-D.R.O.P" 
