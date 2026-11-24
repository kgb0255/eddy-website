// What the pages do once loaded, written against a document and a window passed in, so the tests can hand
// in a page of their own. The logic lives in release.js and theme.js; this file only reads and writes the page.
import { PLATFORMS, mainDownload, parseFeed, releaseLine } from './release.js'
import { demoFor, nextTheme, readStored, themeNow, writeStored } from './theme.js'

/** The release on offer, from latest.json beside the page, or null: no feed yet, or one that is not a release. */
export async function loadRelease(fetchFn = fetch) {
  try {
    const res = await fetchFn('latest.json', { cache: 'no-cache' })
    if (!res.ok) return null
    return parseFeed(await res.json())
  } catch {
    return null
  }
}

/**
 * The download section. Without a release: "Download coming soon", and every device listed as coming. With
 * one: the build for the reader's device as the button (the Mac's Apple Silicon build when theirs has none
 * yet), the Intel build under it on a Mac, the version, and each device with its builds or "Coming soon".
 */
export function renderDownload(doc, release, platformId = 'mac') {
  const button = doc.getElementById('download-button')
  const label = doc.getElementById('download-label')
  const other = doc.getElementById('download-other')
  const fine = doc.getElementById('download-fine')
  if (!button || !label || !other || !fine) return
  renderPlatforms(doc, release ? release.platforms : PLATFORMS.map((p) => ({ ...p, available: false, links: [] })))
  if (!release) {
    button.setAttribute('href', '#')
    button.setAttribute('aria-disabled', 'true')
    label.textContent = 'Download coming soon'
    other.hidden = true
    fine.textContent = ''
    return
  }
  const main = mainDownload(release, platformId)
  button.setAttribute('href', main.url)
  button.removeAttribute('aria-disabled')
  label.textContent = main.label
  const intel = main.platform === 'mac' ? release.platforms.find((p) => p.id === 'mac').links[1] : null
  other.hidden = !intel
  if (intel) {
    other.setAttribute('href', intel.url)
    other.textContent = 'or for an ' + intel.label + ' Mac'
  }
  fine.textContent = releaseLine(release)
  const line = doc.getElementById('version-line')
  if (line) line.textContent = 'Eddy ' + release.version + (release.date ? ', ' + release.date : '')
}

/** One row per device: its name, then its builds as links, or "Coming soon". */
function renderPlatforms(doc, platforms) {
  const list = doc.getElementById('platforms')
  if (!list) return
  list.replaceChildren(
    ...platforms.map((p) => {
      const li = doc.createElement('li')
      const name = doc.createElement('span')
      name.className = 'platform-name'
      name.textContent = p.label
      li.append(name)
      if (!p.available) {
        const soon = doc.createElement('span')
        soon.className = 'platform-soon'
        soon.textContent = 'Coming soon'
        li.append(soon)
      }
      for (const link of p.links) {
        const a = doc.createElement('a')
        a.href = link.url
        a.textContent = p.id === 'windows' ? 'Download' : link.label
        if (link.size) a.title = link.size
        li.append(a)
      }
      return li
    })
  )
}

/** The black / white switch, and the demo in the page's colours. The first paint is the inline script's job. */
export function setupTheme(doc, win) {
  const root = doc.documentElement
  const system = () => win.matchMedia('(prefers-color-scheme: light)').matches
  const current = () => themeNow(root.getAttribute('data-theme') ?? readStored(win.localStorage), system())
  const showDemo = () => {
    const video = doc.getElementById('demo-video')
    if (!video) return
    const { src, poster } = demoFor(current())
    if (video.getAttribute('src') === src) return
    video.setAttribute('poster', poster)
    video.setAttribute('src', src)
    const playing = video.play?.()
    playing?.catch?.(() => {})
  }
  showDemo()
  win.matchMedia('(prefers-color-scheme: light)').addEventListener('change', showDemo)
  doc.getElementById('theme-switch')?.addEventListener('click', () => {
    const next = nextTheme(current())
    root.setAttribute('data-theme', next)
    writeStored(win.localStorage, next)
    showDemo()
  })
}

/** A link to one release (the app's "What's new" is #v1.2.3) opens that entry of the notes. */
export function openLinkedRelease(doc, hash) {
  const entry = hash.length > 1 ? doc.getElementById(hash.slice(1)) : null
  if (!entry || entry.tagName !== 'DETAILS') return
  entry.open = true
  entry.scrollIntoView?.()
}
