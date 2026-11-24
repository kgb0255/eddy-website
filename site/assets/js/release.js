// The release feed, latest.json, read the way Eddy's update check reads it (eddy/src/shared/updates.ts,
// parseManifest): a version and a safe address, or nothing. The site adds what the app does not need: where
// each device's build is. Every release has the Mac's two disk images; a Windows installer joins when the
// feed says `"windows": true`, and iPhone / iPad when it names the App Store page in `"ios"`. Files are on
// this repository's release for that version, at fixed names. Pure: no page, no network.

/** The repository whose releases carry the disk images. */
export const REPO = 'kgb0255/eddy-website'

/** The Macs Eddy is built for, in the order the page offers them. */
export const ARCHES = [
  { id: 'arm64', label: 'Apple Silicon' },
  { id: 'x64', label: 'Intel' }
]

/** The devices the download section lists, in its order. */
export const PLATFORMS = [
  { id: 'mac', label: 'macOS' },
  { id: 'windows', label: 'Windows' },
  { id: 'ios', label: 'iPhone and iPad' }
]

const VERSION = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/

/** A version's parts, or null when it is not one. A leading v is allowed, as in a tag. */
export function parseVersion(v) {
  const m = typeof v === 'string' ? VERSION.exec(v.trim().replace(/^v/, '')) : null
  if (!m) return null
  return { numbers: [Number(m[1]), Number(m[2]), Number(m[3])], pre: m[4] ? m[4].split('.') : [] }
}

/** Semantic versioning's order: negative when `a` is older than `b`. Something that is not a version is oldest. */
export function compareVersions(a, b) {
  const x = parseVersion(a)
  const y = parseVersion(b)
  if (!x || !y) return (x ? 1 : 0) - (y ? 1 : 0)
  for (let i = 0; i < 3; i++) if (x.numbers[i] !== y.numbers[i]) return x.numbers[i] - y.numbers[i]
  if (!x.pre.length || !y.pre.length) return (x.pre.length ? 0 : 1) - (y.pre.length ? 0 : 1)
  for (let i = 0; i < Math.max(x.pre.length, y.pre.length); i++) {
    const p = x.pre[i]
    const q = y.pre[i]
    if (p === undefined || q === undefined) return p === undefined ? -1 : 1
    if (p === q) continue
    const pn = /^\d+$/.test(p)
    const qn = /^\d+$/.test(q)
    if (pn && qn) return Number(p) - Number(q)
    if (pn !== qn) return pn ? -1 : 1
    return p < q ? -1 : 1
  }
  return 0
}

/** An address the app would open: https only (it also allows plain http on localhost, which a live feed never uses). */
export function isSafeUrl(url) {
  if (typeof url !== 'string' || url.length > 2000) return false
  try {
    return new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

/** Where the disk image for one kind of Mac is, on the release of that version. */
export function downloadUrl(version, arch) {
  return `https://github.com/${REPO}/releases/download/v${version}/Eddy-${version}-${arch}.dmg`
}

/** Where the Windows installer is, on the release of that version. */
export function windowsUrl(version) {
  return `https://github.com/${REPO}/releases/download/v${version}/Eddy-${version}-x64-setup.exe`
}

/** The App Store (or TestFlight) page for iPhone and iPad, or null: apps there are not downloaded as files. */
export function appStoreUrl(url) {
  if (!isSafeUrl(url)) return null
  return ['apps.apple.com', 'testflight.apple.com'].includes(new URL(url).hostname) ? url : null
}

/** Which device the reader is on. An iPad asking for the desktop site says Macintosh but has a touch screen. */
export function detectPlatform(userAgent = '', maxTouchPoints = 0) {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios'
  if (/Macintosh/.test(userAgent)) return maxTouchPoints > 1 ? 'ios' : 'mac'
  if (/Windows/.test(userAgent)) return 'windows'
  return 'other'
}

/**
 * What the feed says, or null when it is not a release to offer: it must name a version and a safe address,
 * as the app requires. Release notes, a date and sizes that cannot be trusted are left out.
 */
export function parseFeed(json) {
  if (!json || typeof json !== 'object') return null
  if (!parseVersion(json.version) || !isSafeUrl(json.url)) return null
  const version = json.version.trim().replace(/^v/, '')
  const date = typeof json.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(json.date) ? json.date.slice(0, 10) : ''
  const sizes = json.size && typeof json.size === 'object' ? json.size : {}
  const sized = (key) => (typeof sizes[key] === 'string' && sizes[key].trim() ? { size: sizes[key].trim() } : {})
  const store = appStoreUrl(json.ios)
  const links = {
    mac: ARCHES.map(({ id, label }) => ({ label, url: downloadUrl(version, id), ...sized(id) })),
    windows: json.windows === true ? [{ label: 'Windows', url: windowsUrl(version), ...sized('windows') }] : [],
    ios: store ? [{ label: 'App Store', url: store }] : []
  }
  return {
    version,
    ...(date ? { date } : {}),
    ...(isSafeUrl(json.notes) ? { notesUrl: json.notes } : {}),
    platforms: PLATFORMS.map(({ id, label }) => ({ id, label, available: links[id].length > 0, links: links[id] }))
  }
}

/**
 * The download button: the build for the reader's own device when there is one, else the Mac's Apple Silicon
 * build (every release has it), for a reader on another device to pass on or to see what is out.
 */
export function mainDownload(release, platformId) {
  const own = release.platforms.find((p) => p.id === platformId && p.available)
  const platform = own ?? release.platforms.find((p) => p.id === 'mac')
  const [first] = platform.links
  const label = platform.id === 'ios' ? 'Get it on the App Store' : 'Download for ' + first.label
  return { platform: platform.id, label, url: first.url }
}

/** The line under the download button: which version, and when it came out. */
export function releaseLine(release) {
  return ['Version ' + release.version, release.date].filter(Boolean).join(' · ')
}
