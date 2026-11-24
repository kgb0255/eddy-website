// What every page of the site must hold together: links that lead somewhere, the basics a browser and a
// screen reader need, and one top bar shared by both pages.
import { describe, expect, it } from 'vitest'
import { PAGES, exists, page } from './helpers.js'
import { STORAGE_KEY } from '../site/assets/js/theme.js'

const isExternal = (url) => /^(https?:|mailto:)/.test(url)

describe.each(PAGES)('%s', (name) => {
  const doc = page(name)

  it('has a language, a title, a description, a viewport and an icon', () => {
    expect(doc.documentElement.lang).toBe('en')
    expect(doc.title.trim()).not.toBe('')
    expect(doc.querySelector('meta[name="description"]')?.content.trim()).not.toBe('')
    expect(doc.querySelector('meta[name="viewport"]')).not.toBeNull()
    expect(doc.querySelector('link[rel="icon"]')).not.toBeNull()
  })

  it('links only to files that exist', () => {
    const urls = [...doc.querySelectorAll('[href], [src], [poster]')]
      .flatMap((el) => ['href', 'src', 'poster'].map((a) => el.getAttribute(a)))
      .filter((u) => u && !u.startsWith('#') && !isExternal(u))
      .map((u) => u.split('#')[0])
    expect(urls.length).toBeGreaterThan(0)
    for (const url of urls) expect(exists(url), url).toBe(true)
  })

  it('points every in-page or cross-page anchor at an id that exists', () => {
    for (const a of doc.querySelectorAll('a[href*="#"]')) {
      const [file, id] = a.getAttribute('href').split('#')
      if (!id || isExternal(file)) continue
      const target = file ? page(file) : doc
      expect(target.getElementById(id), a.getAttribute('href')).not.toBeNull()
    }
  })

  it('keeps code in modules: one inline script that paints the stored theme first, then the page module', () => {
    const scripts = [...doc.querySelectorAll('script')]
    const inline = scripts.filter((s) => !s.src)
    expect(inline.length).toBe(1)
    expect(inline[0].textContent).toContain(`'${STORAGE_KEY}'`)
    expect(scripts.filter((s) => s.type === 'module' && s.getAttribute('src')?.startsWith('assets/js/')).length).toBe(1)
  })

  it('calls Eddy an app, not a Mac app: it is not only for the Mac', () => {
    const text = doc.body.textContent + ' ' + doc.title + ' ' + (doc.querySelector('meta[name="description"]')?.content ?? '')
    expect(text).not.toMatch(/\bMac app\b/i)
  })

  it('gives every image a text alternative and every button a name', () => {
    for (const img of doc.querySelectorAll('img')) expect(img.hasAttribute('alt'), img.outerHTML).toBe(true)
    for (const b of doc.querySelectorAll('button')) {
      expect((b.getAttribute('aria-label') ?? b.textContent).trim(), b.outerHTML).not.toBe('')
    }
  })
})

describe('the site as a whole', () => {
  it('shows the same top bar on every page', () => {
    const links = (name) => [...page(name).querySelectorAll('header.bar nav a')].map((a) => a.textContent.trim())
    const [first, ...rest] = PAGES.map(links)
    expect(first.length).toBeGreaterThan(0)
    for (const other of rest) expect(other).toEqual(first)
  })

  it('links the release notes from the home page', () => {
    expect(page('index.html').querySelector('a[href="releases.html"]')).not.toBeNull()
  })
})
