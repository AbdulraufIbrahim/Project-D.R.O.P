<<<<<<< HEAD
# Smart Drop X Dashboard

React + Vite dashboard aligned with the `SmartDropX` ESP32 firmware architecture.

## Firebase contract

The dashboard reads a single telemetry snapshot from `/farm` and writes commands
to `/commands`. This matches `SmartDropX/main/main.c` exactly:

```text
/farm/sensors/temperature
/farm/sensors/humidity
/farm/sensors/soil_moisture
/farm/sensors/water_level
/farm/status/{esp_state,pump_state,control_mode,tank_low,drought_critical}
/farm/last_seen
/commands/action = auto | on_pump | off_pump | status
```

The ESP32 remains the safety authority: it enforces tank dry-run protection,
automatic moisture thresholds, pulse conservation, and the pump runtime failsafe.
=======
# Smart Drop Dashboard

React + Vite dashboard for the ESP32 Smart Drop irrigation system.
>>>>>>> 49472370eaf838d30137c7ca5b0f414d05c6cc9e

## Run locally

```powershell
npm install
npm run dev
```

Open the URL Vite prints, usually `http://127.0.0.1:5173`.

## Firebase

<<<<<<< HEAD
Grant the dashboard read access to `/farm` and write access to `/commands` in
Firebase Realtime Database Rules. Do not embed the ESP32 database secret in a web
application; it is a device credential, not a browser credential.
=======
The dashboard reads `/irrigation/latest` and writes commands to `/irrigation/control`.
Publish `database.rules.json` in Firebase Realtime Database Rules before testing live data.

## ESP32 commands

The web dashboard sends:

- `auto_on`
- `pump_on`
- `pump_off`
- `auto_off`

The ESP32 sketch polls `/irrigation/control`, executes the command, and writes acknowledgement fields back to the same path.
>>>>>>> 49472370eaf838d30137c7ca5b0f414d05c6cc9e
"# Project-D.R.O.P" 
