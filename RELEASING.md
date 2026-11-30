# Releasing Eddy

Releases are published from this repository: the disk images are attached to a GitHub release here, and the site's `latest.json` says which version is out. The app's source stays in the private `kgb0255/eddy`; nothing from it is copied here except the built disk images. For now this is done by hand.

## What a release is

| Piece | Where | Read by |
| --- | --- | --- |
| `Eddy-<version>-arm64.dmg`, `Eddy-<version>-x64.dmg` (every release) | A GitHub release here, tagged `v<version>` | The download section (`site/assets/js/release.js`, `downloadUrl`) |
| `Eddy-<version>-x64-setup.exe` (once there is a Windows build) | The same release | The download section, when `latest.json` has `"windows": true` (`windowsUrl`) |
| The App Store or TestFlight page (once there is an iPhone / iPad build) | Apple | The download section, when `latest.json` has `"ios": "<that address>"` (`appStoreUrl`) |
| `site/latest.json` | This repository, published by Cloudflare | The download button, and Eddy's update check once a day |
| An entry in `site/releases.html` | This repository | "Release notes", and the app's "What's new" (`releases.html#v<version>`) |

The disk images must be named exactly `Eddy-<version>-arm64.dmg` and `Eddy-<version>-x64.dmg`: the page builds their addresses from the version, and the tests hold it to that.

## Steps

1. **Build the disk images** in `kgb0255/eddy` for both Macs, at the version you are releasing. Check that each one opens.
2. **Add the release notes.** In `site/releases.html`, add a `<details class="release" id="v<version>">` above the others, in the shape of the existing entry. The tests check the id, the version shown and the order.
3. **Write the feed.** Copy `release/latest.example.json` to `site/latest.json` and set `version`, `date` and `size`; `notes` ends in `#v<version>`. Add `"windows": true` (and `"windows"` in `size`) only when the release carries the Windows installer, and `"ios"` only when Eddy is on the App Store or TestFlight; without them the page lists those devices as coming soon. `url` stays the site's download section: Eddy opens it, and the page offers the build for the reader's Mac.
4. **Run the tests**: `npm test`. With `site/latest.json` present, they also check that it is a feed the app acts on and that the release notes have its entry.
5. **Open a pull request** with steps 2 and 3, and merge it only after step 6.
6. **Publish the release** with the disk images:

   ```sh
   gh release create v<version> --repo kgb0255/eddy-website \
     --title "Eddy <version>" --notes "https://eddy.jameskwon.workers.dev/releases.html#v<version>" \
     Eddy-<version>-arm64.dmg Eddy-<version>-x64.dmg
   ```

7. **Merge the pull request.** Cloudflare publishes the new `latest.json`, the button turns into "Download for Apple Silicon", and copies of Eddy hear about the update within a day.

Publishing the release before the feed means the button never points at a disk image that is not there yet.

## While Eddy is with testers

The site is locked by Cloudflare Access: only James's Cloudflare account and the emails in the `Testers` policy get in, with a one-time code sent to them. A second Access application lets everyone fetch `/latest.json` alone, so copies of Eddy can check for updates without signing in. The repository is private, so its GitHub releases cannot be downloaded by testers; the disk images are on Google Drive instead, shared with anyone who has the link, and the download section links to them (`TESTER_DOWNLOADS` in `site/assets/js/release.js`). Those links are only in the site, behind the lock, never in `latest.json`, which anyone can fetch.

A tester release is steps 1 to 4 above, and then:

5. **Upload the disk images to Drive as new versions of the same files** (right-click the file → Manage versions → Upload new version), so the links stay the same. Uploading them as new files gives new links, and `TESTER_DOWNLOADS` must then change with them.
6. **Commit and push** the release notes and `site/latest.json` to `main`. Cloudflare publishes them, and testers' copies of Eddy hear of the new version within a day.

`npm run release` is not used while testing: it makes a GitHub release on this repository, which testers cannot download from.

Tester builds are numbered below the first public version (0.1.0, 0.1.1, 0.2.0, …, then 1.0.0), so that every tester's copy is offered the public one.

A tester opening the disk image for the first time is stopped by macOS, because Eddy is not signed: System Settings → Privacy & Security → Open Anyway. Tell them so when you send them the site's address.

## The public release

The feed's address stays the same, so testers' copies hear of the public version by themselves.

1. Make this repository public. Before that, decide what to do about the real email address on the earliest commits.
2. Take Cloudflare Access off the site, both the lock and the `/latest.json` bypass.
3. Empty `TESTER_DOWNLOADS` in `site/assets/js/release.js`: the download links go back to this repository's releases.
4. Release with steps 1 to 7 above, with `npm run release` in `kgb0255/eddy` for step 6.
