# LockShot Screen Recorder

A lightweight Chrome extension that records a single screen or window in **1080p with audio**. Once you pick a source, the capture stays *locked* onto that selection — so you can freely switch to other windows and apps while recording keeps rolling.

## Features

- **1080p capture** at 30 fps with an 8 Mbps video bitrate.
- **Locked source** — capture is pinned to the screen/window you choose; switching focus to other windows does not interrupt it.
- **Flexible audio** — record system audio, microphone, both (mixed together), or neither.
- **Live preview** with a recording timer and the active source label.
- **In-tab recordings list** — review your clips right after recording and download any of them as `.webm`.
- **Clean, dark UI** with no external dependencies or network calls. Everything runs locally in your browser.

## How it works

The extension popup opens a dedicated **recorder tab**. Recording is handled entirely in that tab using the browser's [`getDisplayMedia`](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia) and [`MediaRecorder`](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder) APIs. When both system audio and microphone are enabled, the two streams are mixed into a single track using the Web Audio API.

## Installation (load unpacked)

1. Download or clone this repository.
2. Open Chrome (or any Chromium-based browser) and go to `chrome://extensions`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the `lockshot-extension` folder.
5. Pin the **LockShot Screen Recorder** extension to your toolbar.

> **Note:** An `icon.png` (used at 48×48 and 128×128) is referenced in the manifest. Add one to the folder, or the toolbar will show a default placeholder icon.

## Usage

1. Click the **LockShot** toolbar icon, then **Open recorder**.
2. In the recorder tab, toggle **System audio** and/or **Microphone** as needed.
3. Click **● Start recording** and pick the screen or window to capture.
4. Switch to any other window — recording continues uninterrupted.
5. Click **■ Stop** (or stop sharing) when you're done.
6. Your clip appears under **Recordings**; click **Download** to save it as a `.webm` file.

> Keep the recorder tab open while recording. Closing it stops the capture.

## Project structure

```
lockshot-extension/
├── manifest.json   # Manifest V3 configuration
├── popup.html      # Toolbar popup UI
├── popup.js        # Opens the recorder tab
├── recorder.html   # Recorder UI (preview, controls, recordings list)
└── recorder.js     # Capture, audio mixing, recording & download logic
```

## Tech stack

- Chrome Extension **Manifest V3**
- Vanilla JavaScript, HTML & CSS (no frameworks, no build step)
- Web APIs: `getDisplayMedia`, `getUserMedia`, `MediaRecorder`, Web Audio API

## Browser support

Works in Chromium-based browsers (Chrome, Edge, Brave, etc.) that support Manifest V3 and the Screen Capture API. The output format is WebM (VP9/VP8 + Opus, depending on what the browser supports).

## License

Released under the [MIT License](LICENSE).
