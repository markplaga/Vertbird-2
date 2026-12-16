# Vertbird-2

[Play in your browser](https://markplaga.github.io/Vertbird-2/docs/) · [Open phone remote](https://markplaga.github.io/Vertbird-2/docs/remote.html)

An unofficial 3D tabletop helicopter simulator with a pivoting boom, two proportional controls, three cameras and a phone remote. The models are original procedural geometry. The motion and altitude scale are approximations.

## Play

Run `npm ci` and `npm start` with Node 22 or newer. Open http://localhost:8080 on a WebGL 2 capable browser. The bundled static site in `docs/` also works with GitHub Pages configured for either main / (root) or main /docs.

- Start in a hover. W/S change throttle. Around 50% holds altitude after the rotor settles. Hold D or A to tilt forward or backward. Release to coast. Both sliders support touch.
- Drag to orbit and scroll to zoom in the starting view. The camera button cycles through automatic, overhead and chase views. The music button enables synthesized motor sound.
- Pick a mission to start the timer. Fly toward the small orange ring, release pitch to slow down and lower the hook until the cargo attaches. Raise throttle and return to H. Slow down and lower the load for automatic delivery. Reset retries the current mode.

## Phone

Choose **Pair remote** on the display. Scan the QR code or open `remote.html` on the same site and enter the six digits. Keep the display tab visible. Anyone with the code can control this session. Reload the display to change the code.

The transport comes from [markplaga/vertbird](https://github.com/markplaga/vertbird/blob/main/link.js). It uses BroadcastChannel for same-browser pairing and the Rubens Tube and Boxsmith WebSocket relays for separate devices. Pairing sends controls and flight state through the relay. The remote also supports reset, camera and next mode. Use this project's remote for its telemetry.

For local Wi-Fi without outside relay services, run npm start and open the display at `http://192.168.1.42:8080/?relay=ws://192.168.1.42:8080/ws` replacing both IP addresses with the computer's LAN address. Scan that display's QR code. Use a trusted network. The relay override persists in browser storage under orbit-relay. Remove that key on both devices to restore the defaults.

## Development

Edit public/, then run `npm run build` to regenerate docs/. Run `npm test` with Chromium at /usr/bin/chromium for a Playwright check of control and mode changes through a local WebSocket relay with isolated browser contexts.

## Design references

[Mattel's brand page](https://corporate.mattel.com/brand-portfolio/vertibird) and the [VertiBird history and variant list](https://en.wikipedia.org/wiki/VertiBird) informed these choices. The latter is a secondary source with limited citations. Mission rules are new.

| Historical theme | Simulator activity |
| --- | --- |
| Original space recovery | Retrieve a capsule |
| Rescue Ship | Collect a life ring |
| Okanagan Logging | Transport bundled logs |
| Night Patrol | Recover a marked crate under aircraft lighting |
