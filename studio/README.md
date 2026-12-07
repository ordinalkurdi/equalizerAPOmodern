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

## The window (FL Studio mixer layout)
* **Left:** a row of strips, one per virtual device - number, vertical name (double-click = rename), level meter, enable LED,
  **pan knob**, swap L/R, invert phase, fader, mute, mono, delay (click = set, right-click = on/off). Top bar: `+` adds a
  strip, preset selector + Save, Delete.
* **Right:** title bar with window buttons (the window is frameless), the **device selector** (output -> virtual output,
  input -> virtual input) with a delay button, the **10 effect slots**, the built-in **3-band Equalizer** (graph, 3 gain
  faders, frequency and Q knobs), the stream latency and the name of the virtual device.
* **Slots:** click the name to choose the effect, the triangle opens the built-in editor. The **round button** at the
  right of a VST slot **opens the plug-in's own panel** (a native window in the engine process); parameter changes are
  saved into the slot (`ChunkData "..."`) and therefore into that strip's `config.txt` and heard immediately.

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
* **VST plug-in panels** are implemented in the engine (`Engine/PluginPanel.cpp`, using the existing `VSTPluginInstance`)
  but have never been run on Windows. Plug-in crashes in the panel are caught (SEH) so the audio engine keeps running.
* Driver install from inside the app, renaming of the Windows endpoint without administrator rights.
* The old Qt apps (`Mixer/`, `Editor/`, `DeviceSelector/`) are still in the repo and built; they can be removed once
  Studio has the missing pieces.
