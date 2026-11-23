// @vitest-environment jsdom
// The pages as a reader meets them: the download button with and without a release, the black / white
// switch, and a link to one release opening that entry. Each test loads the real HTML into the document.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { read } from './helpers.js'
import { loadRelease, openLinkedRelease, renderDownload, setupTheme } from '../site/assets/js/page.js'
import { parseFeed } from '../site/assets/js/release.js'
import { STORAGE_KEY } from '../site/assets/js/theme.js'

function load(name) {
  const html = read(name)
  document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>/i, '').replace(/<\/html>\s*$/i, '')
  document.documentElement.removeAttribute('data-theme')
}

const feed = {
  version: '0.2.0',
  url: 'https://kgb0255.github.io/eddy-website/#download',
  notes: 'https://kgb0255.github.io/eddy-website/releases.html#v0.2.0',
  date: '2026-12-01'
}

describe('the download button', () => {
  beforeEach(() => load('index.html'))

  it('says the download is coming while there is no release', () => {
    renderDownload(document, null)
    const button = document.getElementById('download-button')
    expect(button.getAttribute('aria-disabled')).toBe('true')
    expect(button.textContent).toContain('Download coming soon')
    expect(document.getElementById('download-other').hidden).toBe(true)
    expect(document.getElementById('download-fine').textContent).toBe('')
  })

  it('offers the Apple Silicon build first and the Intel build beside it once a release is out', () => {
    renderDownload(document, parseFeed(feed))
    const button = document.getElementById('download-button')
    expect(button.hasAttribute('aria-disabled')).toBe(false)
    expect(button.getAttribute('href')).toBe('https://github.com/kgb0255/eddy-website/releases/download/v0.2.0/Eddy-0.2.0-arm64.dmg')
    expect(button.textContent).toContain('Download for Apple Silicon')
    const other = document.getElementById('download-other')
    expect(other.hidden).toBe(false)
    expect(other.getAttribute('href')).toBe('https://github.com/kgb0255/eddy-website/releases/download/v0.2.0/Eddy-0.2.0-x64.dmg')
    expect(other.textContent).toContain('Intel')
    expect(document.getElementById('download-fine').textContent).toBe('Version 0.2.0 · 2026-12-01')
    expect(document.getElementById('version-line').textContent).toBe('Eddy 0.2.0, 2026-12-01')
  })
})

describe('loadRelease', () => {
  it('reads latest.json next to the page', async () => {
    const fetchFn = vi.fn(async () => new Response(JSON.stringify(feed), { status: 200 }))
    expect((await loadRelease(fetchFn))?.version).toBe('0.2.0')
    expect(fetchFn).toHaveBeenCalledWith('latest.json', expect.objectContaining({ cache: 'no-cache' }))
  })

  it.each([
    ['there is no feed yet', async () => new Response('Not found', { status: 404 })],
    ['the feed is not JSON', async () => new Response('<html>', { status: 200 })],
    ['the feed is not a release', async () => new Response('{"version":"soon"}', { status: 200 })],
    ['the network fails', async () => { throw new TypeError('offline') }]
  ])('gives no release when %s', async (_why, fetchFn) => {
    expect(await loadRelease(fetchFn)).toBeNull()
  })
})

describe('the black / white switch', () => {
  const win = (prefersLight, stored = {}) => {
    const listeners = []
    const map = new Map(Object.entries(stored))
    return {
      localStorage: { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) },
      matchMedia: () => ({ matches: prefersLight, addEventListener: (_e, fn) => listeners.push(fn) }),
      map,
      listeners
    }
  }

  beforeEach(() => load('index.html'))

  it('shows the demo recorded in the colours the page is in', () => {
    setupTheme(document, win(true))
    const video = document.getElementById('demo-video')
    expect(video.getAttribute('src')).toBe('assets/demo-light.mp4')
    expect(video.getAttribute('poster')).toBe('assets/demo-light-poster.jpg')
  })

  it('flips black and white, remembers it, and changes the demo with it', () => {
    const w = win(false)
    setupTheme(document, w)
    document.getElementById('theme-switch').click()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(w.map.get(STORAGE_KEY)).toBe('light')
    expect(document.getElementById('demo-video').getAttribute('src')).toBe('assets/demo-light.mp4')
    document.getElementById('theme-switch').click()
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')
  })

  it('follows the system when it changes, unless the reader chose', () => {
    const w = win(false)
    setupTheme(document, w)
    expect(w.listeners.length).toBe(1)
    w.matchMedia = () => ({ matches: true, addEventListener() {} })
    w.listeners[0]()
    expect(document.getElementById('demo-video').getAttribute('src')).toBe('assets/demo-light.mp4')
  })

  it('works on a page without the demo', () => {
    load('releases.html')
    expect(() => setupTheme(document, win(false))).not.toThrow()
    document.getElementById('theme-switch').click()
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
  })
})

describe('a link to one release', () => {
  beforeEach(() => load('releases.html'))

  it('opens that entry of the release notes', () => {
    const entry = document.getElementById('v0.1.0')
    entry.open = false
    openLinkedRelease(document, '#v0.1.0')
    expect(entry.open).toBe(true)
  })

  it('leaves the page alone for anything else', () => {
    expect(() => openLinkedRelease(document, '')).not.toThrow()
    expect(() => openLinkedRelease(document, '#top')).not.toThrow()
    expect(() => openLinkedRelease(document, '#nothing-here')).not.toThrow()
  })
})
