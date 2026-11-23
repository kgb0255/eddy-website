// The release feed, latest.json, read the way Eddy's update check reads it (eddy/src/shared/updates.ts,
// parseManifest): a version and a safe address, or nothing. The site adds what the app does not need: a
// disk image for each kind of Mac, at a fixed name on this repository's release for that version.
// Pure: no page, no network, so it is tested on its own.

/** The repository whose releases carry the disk images. */
export const REPO = 'kgb0255/eddy-website'

/** The Macs Eddy is built for, in the order the page offers them. */
export const ARCHES = [
  { id: 'arm64', label: 'Apple Silicon' },
  { id: 'x64', label: 'Intel' }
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
  const downloads = ARCHES.map(({ id, label }) => ({
    arch: id,
    label,
    url: downloadUrl(version, id),
    ...(typeof sizes[id] === 'string' && sizes[id].trim() ? { size: sizes[id].trim() } : {})
  }))
  return {
    version,
    ...(date ? { date } : {}),
    ...(isSafeUrl(json.notes) ? { notesUrl: json.notes } : {}),
    downloads
  }
}

/** The line under the download button: which version, and when it came out. */
export function releaseLine(release) {
  return ['Version ' + release.version, release.date].filter(Boolean).join(' · ')
}
