// The home page: black / white, and the download section from latest.json, for the reader's own device.
import { loadRelease, renderDownload, setupTheme } from './page.js'
import { detectPlatform } from './release.js'

const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints)
setupTheme(document, window)
renderDownload(document, null, platform)
loadRelease().then((release) => renderDownload(document, release, platform))
