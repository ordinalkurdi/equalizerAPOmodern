# Equalizer APO Studio (Electron)

One application, everything built in: virtual devices as mixer strips, 10 effect slots per strip with built-in
editors (parametric EQ with response graph, 31-band graphic EQ, preamp, delay, convolution, VST plug-in, channel mix,
custom lines), presets, meters. No Device Selector, no separate Editor. The original devices are never touched.

![UI](../docs/studio-ui.png)

## How it works
    Electron UI (React)  <-- IPC -->  main process  <-- stdin/stdout lines -->  eapo-engine.exe (C++)
                                                                                 |-- WASAPI loopback on the virtual device (EapoVad driver)
                                                                                 |-- FilterEngine (Equalizer APO filters) with that strip's config.txt
                                                                                 `-- WASAPI render on the real device

* `src/shared`    data model, `config.txt` writer (`configWriter.ts`), filter response maths for the graphs (`dsp.ts`)
* `src/main`      window, persistence (`store.ts`), strip <-> driver endpoint assignment (`controller.ts`),
                  engines: `NativeEngine` (talks to eapo-engine.exe) and `MockEngine` (fake devices, for development)
* `src/renderer`  the React UI
* `../Engine/EngineHost.cpp`  the native engine; protocol described at the top of that file
* The engine runs in its own process, so a crashing VST plug-in can not take the UI down.

Each strip writes `<data dir>/devices/<id>/config.txt` (Preamp = fader, then one line per slot). The engine's
FilterEngine watches that file and reloads on every change, so edits are heard immediately.
Data dir: `%APPDATA%\Equalizer APO Studio\data` (`studio.json`, `presets\`, `devices\`).

## Develop (any OS, no driver needed)
    cd studio
    npm install
    npm run dev -- --mock --demo     # fake devices + sample strips
    npm test                         # unit tests (config writer, DSP, engine protocol, controller, store)
    npm run typecheck

Command line options of the app: `--mock` (fake engine), `--demo` (sample strips if the data dir is empty),
`--data-dir=<dir>`, `--screenshot=<file.png>` (render, save, quit), `--eval=<js>` (run JS before the screenshot).

## Build the installer
CI does it: the `studio` job in `.github/workflows/build.yml` downloads the x64 build (which contains
`eapo-engine.exe`), runs tests + typecheck and `electron-builder` (NSIS, x64) -> artifact `EqualizerAPO-Studio-x64`.
Locally (Windows): copy `eapo-engine.exe` + `libfftw3*.dll` + `sndfile.dll` into `studio/engine-bin/`, then `npm run dist`.
The virtual audio driver is packaged separately (see `driver/README.txt`).

## Not done yet
* **Virtual inputs (microphones):** the UI offers them, the engine rejects them until the driver has cable pairs.
* **VST3 plug-in GUIs:** plug-ins are loaded through the config line; their own windows are not shown yet
  (plan: the engine opens them in a native window).
* Driver install from inside the app, renaming of the Windows endpoint without administrator rights.
* The old Qt apps (`Mixer/`, `Editor/`, `DeviceSelector/`) are still in the repo and built; they can be removed once
  Studio has the missing pieces.
