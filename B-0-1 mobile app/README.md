# B-0-1

An Expo and React Native app for controlling a rover through an ESP32 endpoint.

## Run locally

```bash
npm install
npx expo start
```

Connect the phone to the ESP32 access point (`B-ROVER-0`), then tap **Connect to B-0-1**
in the app. The controller checks `http://192.168.4.1/check-connection`.

While a direction control is held, the app posts `plain=forward`, `plain=backward`,
`plain=left`, or `plain=right` as `application/x-www-form-urlencoded` to `/api/data`
every 200 ms. This matches the ESPAsyncWebServer handler's `hasArg("plain")` and
`arg("plain")` calls. Releasing a direction control sends `plain=stop` immediately.
The ESP32 firmware's one-second command timeout remains the backup stop mechanism if
the connection drops. Command responses are JSON.

After a successful connection check, the app immediately calls `/switch-to-manual` and
only shows the rover as online once the firmware confirms manual mode. The mode selector
calls `/switch-to-manual` or `/switch-to-automatic` and updates the selected mode only
after the rover confirms the change. The movement controls and the Stop button are
disabled in automatic mode.

While online and idle, the app polls `/check-connection` every 2 seconds and goes
offline after two consecutive missed replies. Polling pauses while a direction is held
or a mode change is in progress.

The iOS local-network permission is in `app.json`. Android allows cleartext traffic
only to the ESP32's `192.168.4.1` address through a config plugin. Rebuild the native
app after changing network settings.

App routes live in `src/app/`, UI components in `src/components/`, and the rover's HTTP
calls in `src/lib/rover-api.ts`. Screens use NativeWind utility classes for styling; the
colour tokens are defined once in `src/constants/palette.js`.

The app icon, Android adaptive icon layers, splash image, and favicon in `assets/images/`
are all rendered from `assets/images/icon.svg`. Rebuild the native app after changing them.
