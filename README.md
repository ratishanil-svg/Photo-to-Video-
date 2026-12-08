# Photo2Video Free — Android-friendly web app

This is a small installable web app (PWA) that runs in a modern Android browser.

## Features
- Select multiple photos from the phone
- Preview slideshow
- Choose photo duration
- Crossfade, slide, or cut transitions
- Add a local audio file as background music
- Export a 1920×1080, 30 fps WebM video

## Install on Android
1. Host this folder on an HTTPS website (for example, a static site host).
2. Open that HTTPS address in Chrome on Android.
3. Open Chrome's menu and choose **Install app** or **Add to Home screen**.
4. Launch Photo2Video from the home screen.

## Run locally for testing
A secure context is required for some browser features. From a computer with Python installed, run:
`python -m http.server 8000`
Then open `http://localhost:8000` in a browser.

## Important limitations
- This package is a PWA, not a signed APK. It can be installed from Chrome after HTTPS hosting.
- Export format is WebM, not MP4. Some Android gallery apps may not play WebM; use a trusted video converter if MP4 is required.
- Browser support for MediaRecorder, audio codecs, and 1080p capture varies by device. Recent Chrome for Android is recommended.
- Long projects require memory and battery. Try a few photos first.
- Use music you have permission to use.
- Photos and audio are processed locally in the browser; the app does not upload them.
