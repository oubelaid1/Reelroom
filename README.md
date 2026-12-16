# Reelroom — Personal iPhone Streaming PWA

A no-account, no-backend personal cinema prototype. It searches Internet Archive, then screens results for (1) an item-level open-licence/public-domain declaration and (2) an MP4 file whose archive metadata identifies MPEG-4/H.264. It stores watchlist, history, and progress locally in the browser.

## Important legal and content limitations

- Internet Archive says rights vary by item and uploader-provided rights data may be inaccurate. The app's metadata screening is not legal certification. Review the rights statement and original record for every film before watching or sharing.
- Public-domain status can differ by country. This app does not independently establish Moroccan copyright status.
- The current catalogue adapter intentionally accepts only MP4 files marked MPEG-4/H.264. WebM, Ogg, HLS, subtitle discovery, TV episodes, and other sources are not yet integrated.
- Plex is linked as an external provider. Its protected streams are not extracted or embedded.
- The app does not host, download, or permanently cache film files.
- A valid item in the catalogue is not a guarantee that the remote server will always stream it. Playback failures should be reported against the Internet Archive source record.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build:

```bash
npm run build
npm run preview
```

The production output is `dist/`.

## Deploy free

Deploy the `dist/` directory to a static HTTPS host such as Cloudflare Pages or GitHub Pages. No backend or API key is required. Internet Archive's public search and metadata APIs are called directly from the browser; availability and CORS policy are controlled by Internet Archive.

## Install on iPhone

1. Open the deployed HTTPS address in Safari.
2. Tap Share.
3. Choose **Add to Home Screen**.
4. Keep **Open as Web App** enabled if shown, then tap Add.

## Current implementation status

- [x] Original dark mobile-first interface
- [x] Internet Archive search integration
- [x] Item metadata and compatible MP4 screening
- [x] Source record links and rights disclaimer
- [x] Local watchlist and viewing history
- [x] Local playback progress
- [x] HTML video playback with iOS inline/full-screen controls where supported
- [x] External Plex link
- [ ] Independently verified rights for each title
- [ ] Tested playback on a physical iPhone in Morocco
- [ ] Subtitle and audio-track discovery/selection
- [ ] Quality selector / adaptive HLS
- [ ] AirPlay validation on a physical Apple TV
- [ ] Broader verified Creative Commons and public-domain provider catalogue
- [ ] Automated browser/device test suite

## Notes

The app is a functional first build, not a completed or certified streaming service. It has no fabricated seed titles: the catalogue is populated only from live search results that pass the current metadata/file checks. Local browser storage is device/browser-specific and can be cleared by iOS storage management.
