# WaveSling

All-ages 3D slingshot boat evolution game built with Vite, TypeScript, Three.js, and Web Audio. Capacitor is configured so the same web build can be opened in Xcode and Android Studio.

## Play

```bash
npm install
npm run dev
```

Drag the boat back on the dockside slingshot and release. Steer with touch, mouse, or WASD / arrows. Buy **Slingshot**, **Boat**, and **Income** upgrades between runs. Each Boat purchase attaches the next visible part: left pontoon, right pontoon, hydrofoil/rudder, then motor.

## Scripts

- `npm run dev` — local Vite server
- `npm run build` — typecheck and production bundle
- `npm test` — unit tests for physics, upgrades, evolution, and save
- `npm run cap:sync` — build the web app and sync it into the Capacitor iOS/Android projects

See [MOBILE_BUILD.md](./MOBILE_BUILD.md) for opening the native projects. This repository does not produce `.apk`, `.aab`, or `.ipa` files.
