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
     --title "Eddy <version>" --notes "https://eddy-website.jameskwon.workers.dev/releases.html#v<version>" \
     Eddy-<version>-arm64.dmg Eddy-<version>-x64.dmg
   ```

7. **Merge the pull request.** Cloudflare publishes the new `latest.json`, the button turns into "Download for Apple Silicon", and copies of Eddy hear about the update within a day.

Publishing the release before the feed means the button never points at a disk image that is not there yet.

## The first release only

Eddy checks for updates only when its build names the feed. Before the first release, set `UPDATE_FEED` in `kgb0255/eddy`'s `src/shared/updates.ts` to `https://eddy-website.jameskwon.workers.dev/latest.json`, so the disk images you release carry it.

Two more things have to be settled before that release, because of how the site is hosted now:

- **Let the feed through the lock.** The site is behind Cloudflare Access, which answers anyone not signed in with a redirect to its sign-in page. Eddy's update check carries no credentials and refuses redirects, so `latest.json` has to be exempt from the lock, or no copy of Eddy will hear of an update.
- **Decide where the disk images live.** The download section points at this repository's GitHub releases (`downloadUrl` in `site/assets/js/release.js`). The repository is private, and a private repository's release files cannot be downloaded by anyone outside it. Either the repository is public again by then, or the images go somewhere the public can reach and `downloadUrl`, `windowsUrl` and step 6 change with them.
