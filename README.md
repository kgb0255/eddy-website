# eddy-website

The website for [Eddy](https://github.com/kgb0255/eddy), the app for reading PDFs and asking about them in trees, and the place Eddy's releases are published.

It is two static pages with no build step: what is in `site/` is what is served.

```
site/
  index.html          the home page and the download button
  releases.html       release notes, one folded entry per version
  latest.json         the release feed; absent until the first release
  assets/
    site.css          one stylesheet for both pages
    js/release.js     reading the feed, the disk images' addresses (pure)
    js/theme.js       black or white, and the demo in the page's colours (pure)
    js/page.js        what the pages do with those, against a document passed in
    js/index.js       the home page's entry
    js/releases.js    the release notes' entry
release/
  latest.example.json the feed to copy for a release
test/                 vitest; page tests run in jsdom
```

## Working on it

```sh
npm install
npm test            # once
npm run test:watch  # while editing
npm run serve       # http://localhost:8080
```

The pages' scripts are ES modules, so open them through `npm run serve`, not as files.

Changes are test first: a failing test that says what the page should do, then the change that makes it pass. Logic goes in the pure modules (`release.js`, `theme.js`), tested in Node. What touches the page goes in `page.js` and is tested against the real HTML in jsdom. `test/pages.test.js` keeps both pages whole: every link and anchor resolves, the basics a browser and a screen reader need are there, and the top bar matches. Each page has one inline script, which paints the stored theme before the page is drawn; everything else is in its module.

## How the download works

The download section reads `latest.json` beside the page. With no feed, or one that is not a release, it says "Download coming soon" and lists every device as coming. With a release, the button is the build for the reader's own device (`detectPlatform`): the Apple Silicon disk image on a Mac, with the Intel one under it; the Windows installer on Windows; the App Store on an iPhone or iPad. When their device has no build yet it is the Mac's. Under it, each of macOS, Windows and iPhone / iPad has its builds or "Coming soon". Files are attached to that version's release here (`releases/download/v<version>/Eddy-<version>-<arch>.dmg`, `…-x64-setup.exe`); iPhone and iPad come from the App Store page the feed names. Eddy's update check reads the same file, by the same rules (`eddy/src/shared/updates.ts`, `parseManifest`); `test/release.test.js` holds the site to them.

## Publishing

Cloudflare publishes `site/` on every push to `main`, at https://eddy-website.jameskwon.workers.dev/. The site is a Worker that serves static files; `wrangler.jsonc` names the folder, and its `name` must stay the same as the Worker's name in Cloudflare. There is no build step.

The site is behind Cloudflare Access for now: a visitor signs in before anything of it is served, and only approved people get through. Who is approved is set in Cloudflare, under Zero Trust → Access → Applications.

`.github/workflows/ci.yml` runs the tests on pull requests and on pushes to `main`. Cloudflare publishes whatever is pushed, tests passing or not; to make a failing test stop a deployment, set the Worker's build command to `npm ci && npm test` in its build settings.

This repository is private for now. Two things follow for the first release, both in RELEASING.md: the feed has to be let through the lock, and the disk images need an address the public can reach.

Releasing is in [RELEASING.md](RELEASING.md).
