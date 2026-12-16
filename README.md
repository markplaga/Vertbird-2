# Vertbird-2

[Play in your browser](https://markplaga.github.io/Vertbird-2/docs/) · [Open phone remote](https://markplaga.github.io/Vertbird-2/docs/remote.html)

An unofficial 3D tabletop helicopter simulator with a pivoting boom, two proportional controls, three cameras and a phone remote. The models are original procedural geometry. The motion and altitude scale are approximations.

## Play

Run `npm ci` and `npm start` with Node 22 or newer. Open http://localhost:8080 on a WebGL 2 capable browser. The bundled static site in `docs/` also works with GitHub Pages configured for either main / (root) or main /docs.

- Tap **Start with sound** or **Pair remote** on the simulator to start the motor on the pad. W/S change throttle. Raise power a little above 50% to lift off. Around 50% holds altitude after the rotor settles. Hold D or A to tilt forward or backward. Release to coast. Both sliders support touch.
- Drag to orbit and scroll to zoom in the starting view. The camera button cycles through automatic, overhead and chase views. The speaker button mutes or restores motor sound. Audio plays on the simulator device.
- Each of the 12 missions starts with three orange pickup rings. Choose any orange ring and line up the hook just behind the cabin with the top of the handle. Slow down, lower the open hook to the crossbar and lift away. If the hook folds, climb a little and try again. Climb above the destination, line up with the green ring and gently lower the load. If the hook catches a deck edge, climb before moving forward. Each delivery stays in its own spot. The timer stops after the third delivery. Free flight has no objectives.
- Try [Paramedic Rescue](https://markplaga.github.io/Vertbird-2/docs/?set=7&room=6) to ferry supplies from three boats to the hospital roof. The overhead camera helps align the hook. The phone shows the same instructions and delivery count during fullscreen flight.

| Mission | Cargo | Destination |
| --- | --- | --- |
| Capsule recovery | Capsules and an astronaut | Recovery ship |
| Rescue ship | Life rings and a survivor | Rescue ship |
| Okanagan logging | Log bundles | Sawmill |
| Night patrol | Beacons | Light station |
| Air police | Patrol cars | Police garage |
| Polar adventure | Sleds | Polar camp |
| Paramedic rescue | Medical kits | Hospital roof |
| Airborne rescue | Stretchers | Field clinic after climbing to 22 cm |
| Urban patrol | Radios | Radio station |
| Lunar expedition | Samples | Lunar lab after climbing to 28 cm |
| Orbital salvage | Satellites | Space dock after climbing to 18 cm |
| Desert rally | Fuel drums | Pit lane |

## Pickup handles

The [seated astronaut](https://i.ebayimg.com/images/g/ca0AAeSwLdhq0SUw/s-l1600.jpg) and the [patrol car](https://i.ebayimg.com/images/g/18oAAeSwt9VorI8Z/s-l1600.jpg) inspired the hand-held wire hoops and rear-mounted car arches. The other fittings are adaptations for the simulator, including lifting straps around the logs and a hoop across the stretcher rails. Each load hangs from the top of its handle. A small alignment tolerance helps the hook catch as it passes the crossbar.

## Motor and startup

The first local interaction unlocks browser audio. Reset replays the spin-up with the throttle preset to 50%. Try holding 20–25% power to see low-speed vibration, then advance the throttle. The motor whine, blade pulses, air noise and rattle are synthesized from rotor speed. The rocking follows rotor phase. It peaks near 432 RPM and fades by 864 RPM. The frequencies and amplitude are estimates based on the reported behavior. No YouTube audio is embedded.

## Places to fly

Switch the environment on either the simulator or the paired phone, including during fullscreen flight. This keeps the same mission and aircraft state. The three Poly Haven settings below use 360° photographs for the background, reflections and ambient lighting. The room, floor and four-legged table share a single 3D coordinate system. The chase camera moves through this space, so nearby edges naturally pass faster than distant walls. Scroll out in the starting view to see the legs and floor. Use [Studio](https://markplaga.github.io/Vertbird-2/docs/?room=3) for the original plain surface.

| Setting | Panorama and tabletop from [Poly Haven](https://polyhaven.com/license) under CC0 |
| --- | --- |
| [Living room](https://markplaga.github.io/Vertbird-2/docs/?room=0) | [Lythwood Lounge](https://polyhaven.com/a/lythwood_lounge) and [Wood Table 001](https://polyhaven.com/a/wood_table_001) |
| [Aircraft workshop](https://markplaga.github.io/Vertbird-2/docs/?room=1) | [Aircraft Workshop 01](https://polyhaven.com/a/aircraft_workshop_01) and [Metal Plate](https://polyhaven.com/a/metal_plate) |
| [Back garden](https://markplaga.github.io/Vertbird-2/docs/?room=2) | [Suburban Garden](https://polyhaven.com/a/suburban_garden) and [Weathered Planks](https://polyhaven.com/a/weathered_planks) |

Four more settings use original AI-generated panoramas and the tabletop textures credited above. The people are part of the static backdrop. You control the 3D helicopter in the foreground.

- [Manhattan apartment](https://markplaga.github.io/Vertbird-2/docs/?room=4)
- [Park spectators](https://markplaga.github.io/Vertbird-2/docs/?room=5)
- [Air Force base](https://markplaga.github.io/Vertbird-2/docs/?room=6)
- [Sunset boardwalk](https://markplaga.github.io/Vertbird-2/docs/?room=7)

## Boom flex

The helicopter banks with the local slope at the end of the boom. The rotor shaft stays perpendicular to that end even as the pitch lever tilts the nose forward or back. The simulation uses the upward and inward components of thrust to calculate torque around the hinge. The hinged hook folds toward the tail on a forward landing and toward the nose in reverse. The skids set the landing height even with cargo. Touch down gently and the hook can stay engaged while the surface takes the weight. Lift again to keep the load, or continue lowering to slide it off the hook. A fast pass or hard descent can knock it loose. Recover a dropped load at its orange ring and continue the mission. The impact thresholds and slide distance are gameplay estimates. The curved black profile is estimated from a [replacement hook photo](https://i.ebayimg.com/images/g/yuEAAeSwmW5n1IMm/s-l1600.jpg). At the upper stop, reduce power below half to start descending.

Compare the arm at 50%, 70% and full power. With the helicopter hovering unloaded the arm is nearly straight. As lift rises the arm bows, its end-to-end reach contracts, and the aircraft moves inward. Reducing power lets it spring back with damped motion. The drive line and collars follow the same arc. The separate flat controller cable exits the front center of the housing.

The [Air Police photo](https://i.ebayimg.com/images/g/CxIAAeSw71ZrIHKv/s-l1600.jpg) and [Night Patrol photo](https://i.ebayimg.com/images/g/EkQAAeSwSg5q2NOa/s-l1600.jpg) show a slight bow at rest. The [original set photo](https://i.ebayimg.com/images/g/dCMAAeSwmaVrIIJe/s-l1600.jpg) shows the control lead separately. These stills cannot establish the magnitude or cause of flex during powered flight. The response uses the player's report of high-power bending. The model conserves arm length and estimates deflection from excess rotor lift, payload, pitch, arm length and centrifugal tension. At full power without cargo or orbital motion, the 60 cm arm bows about 7.9 cm away from the straight line between its ends. This value is an estimate for gameplay.

## Phone

Choose **Pair remote** on the display. Scan the QR code or open `remote.html` on the same site and enter the six digits. Keep the display tab visible. Anyone with the code can control this session. Reload the display to change the code.

Drag the left orange grip up for more power or down for less. Push the right grip up to fly forward or down to reverse. Pitch springs to center when released. Both grips work simultaneously. The green dot tracks the helicopter around its orbit.

Choose the boom length first, pair the phone and press **Enter fullscreen** on the remote. The simulator hides its controls and closes the pairing window. If the browser toolbar remains visible, tap the simulator canvas once to request native fullscreen. The four-corner button on the simulator also enters fullscreen directly. Use **Exit fullscreen** on the remote, Escape, or a double tap on the simulator to return. On browsers without native fullscreen support, browser chrome can remain visible. If the simulator stops hearing from the phone for three seconds, it shows the same QR code, even in fullscreen. The prompt closes automatically when a remote reconnects.

The transport comes from [markplaga/vertbird](https://github.com/markplaga/vertbird/blob/main/link.js). It uses BroadcastChannel for same-browser pairing and the Rubens Tube and Boxsmith WebSocket relays for separate devices. Pairing sends controls and flight state through the relay. The remote also supports playset selection, reset, camera, sound and exiting fullscreen. Use this project's remote for its telemetry.

For local Wi-Fi without outside relay services, run npm start and open the display at `http://192.168.1.42:8080/?relay=ws://192.168.1.42:8080/ws` replacing both IP addresses with the computer's LAN address. Scan that display's QR code. Use a trusted network. The relay override persists in browser storage under orbit-relay. Remove that key on both devices to restore the defaults.

## Development

Edit public/, then run `npm run build` to regenerate docs/. Run `npm test` with Chromium at /usr/bin/chromium for a Playwright check of control and mode changes through a local WebSocket relay with isolated browser contexts.

## Design references

[Mattel's brand page](https://corporate.mattel.com/brand-portfolio/vertibird) and the [VertiBird history and variant list](https://en.wikipedia.org/wiki/VertiBird) informed these choices. The latter is a secondary source with limited citations. Mission rules are new.

### Scale and controls

The default **60 cm (23.6 inch)** dimension is a working estimate from turret pivot to aircraft attachment with the arm level. I found no manufacturer drawing or ruler photo establishing the exact length. The [earlier simulator](https://github.com/markplaga/vertbird) uses 53.34 cm. Compare it using the Boom selector, which offers 50–70 cm. Changing length reloads the scene, so select it before pairing a phone.

- In this [Air Police parts photograph](https://i.ebayimg.com/images/g/1SEAAOSw4bBl~vWI/s-l500.jpg) ([listing](https://www.ebay.com/itm/155485532547)), the loose arm and fittings span roughly 350–370 pixels. A long battery bay appears about 80 pixels across. Assuming two [61.5 mm D cells](https://en.wikipedia.org/wiki/D_battery) end to end plus contact space, a 12.3–13.5 cm bay suggests roughly 54–62 cm. Perspective, hidden joints and the exact battery layout introduce further uncertainty.
- This [assembled set](https://i.ebayimg.com/images/g/dCMAAeSwmaVrIIJe/s-l500.jpg) shows the pivot-to-hub span around 3.5 housing lengths. The [collector photos](https://www.stuffwelove.co.uk/vertibird.htm) show the curved control cable and sloped console. These are different editions. The model uses approximate dimensions of 16 × 18 cm for the base, 10 × 12 cm for the console, 19 cm for the aircraft body and 21 cm for the rotor diameter. The scene scale is 7.5 cm per unit. Scenery and mission props are illustrative.
- Drag either orange grip vertically. Shift-drag for fine changes. The left grip sets power and stays in position. The right controls direction and returns to center. Keyboard throttle moves in half-point steps. The motor lags the lever. Thrust varies with squared speed, and pitching trades lift for forward travel. At rest, try 50% unloaded and about 52% loaded. Motor response, 42° travel limit, friction, payload mass and RPM are tunable estimates.
- Scenery is decorative. Fly to the orange marker, slow below 7 cm, then lift away with the load. A moving marker needs to be intercepted away from the home pad. Meet any height requirement and lower the load over the green delivery ring. The hook engages and releases automatically.

### Playsets

These are original interpretations of historical themes, including three original futuristic and desert alternatives for licensed sets. They share a recovery mechanic. Select a playset from the menu or use the links below.

| Playset | Objective |
| --- | --- |
| [Capsule recovery](https://markplaga.github.io/Vertbird-2/docs/?set=1) | Recover a capsule offshore near the launch site |
| [Rescue ship](https://markplaga.github.io/Vertbird-2/docs/?set=2) | Intercept the drifting life ring |
| [Okanagan logging](https://markplaga.github.io/Vertbird-2/docs/?set=3) | Move three bundles from different locations |
| [Night patrol](https://markplaga.github.io/Vertbird-2/docs/?set=4) | Find two moving beacons |
| [Air police](https://markplaga.github.io/Vertbird-2/docs/?set=5) | Match the patrol car's speed |
| [Polar adventure](https://markplaga.github.io/Vertbird-2/docs/?set=6) | Catch a sled drifting in reverse |
| [Paramedic rescue](https://markplaga.github.io/Vertbird-2/docs/?set=7) | Collect two medical kits |
| [Airborne rescue](https://markplaga.github.io/Vertbird-2/docs/?set=8) | Lift the stretcher to 22 cm |
| [Urban patrol](https://markplaga.github.io/Vertbird-2/docs/?set=9) | Retrieve two moving radios |
| [Lunar expedition](https://markplaga.github.io/Vertbird-2/docs/?set=10) | Raise the sample to 28 cm |
| [Orbital salvage](https://markplaga.github.io/Vertbird-2/docs/?set=11) | Intercept the satellite and lift to 18 cm |
| [Desert rally](https://markplaga.github.io/Vertbird-2/docs/?set=12) | Recover a moving fuel drum |
