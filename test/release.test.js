// The release feed, latest.json: the one file that says which version is out. Eddy's update check reads it
// (eddy/src/shared/updates.ts, parseManifest), and the download button reads it here, so both must agree on
// what a valid feed is.
import { describe, expect, it } from 'vitest'
import { ARCHES, REPO, compareVersions, downloadUrl, parseFeed, releaseLine } from '../site/assets/js/release.js'

const feed = {
  version: '0.2.0',
  url: 'https://kgb0255.github.io/eddy-website/#download',
  notes: 'https://kgb0255.github.io/eddy-website/releases.html#v0.2.0',
  date: '2026-12-01',
  size: { arm64: '142 MB', x64: '149 MB' }
}

describe('downloadUrl', () => {
  it('points at the disk image attached to that version on this repository', () => {
    expect(REPO).toBe('kgb0255/eddy-website')
    expect(downloadUrl('0.2.0', 'arm64')).toBe('https://github.com/kgb0255/eddy-website/releases/download/v0.2.0/Eddy-0.2.0-arm64.dmg')
    expect(downloadUrl('0.2.0', 'x64')).toBe('https://github.com/kgb0255/eddy-website/releases/download/v0.2.0/Eddy-0.2.0-x64.dmg')
  })

  it('knows the two Macs Eddy is built for', () => {
    expect(ARCHES.map((a) => a.id)).toEqual(['arm64', 'x64'])
    expect(ARCHES.map((a) => a.label)).toEqual(['Apple Silicon', 'Intel'])
  })
})

describe('parseFeed', () => {
  it('reads a feed Eddy would act on, with a download for each Mac', () => {
    expect(parseFeed(feed)).toEqual({
      version: '0.2.0',
      date: '2026-12-01',
      notesUrl: 'https://kgb0255.github.io/eddy-website/releases.html#v0.2.0',
      downloads: [
        { arch: 'arm64', label: 'Apple Silicon', url: downloadUrl('0.2.0', 'arm64'), size: '142 MB' },
        { arch: 'x64', label: 'Intel', url: downloadUrl('0.2.0', 'x64'), size: '149 MB' }
      ]
    })
  })

  it('takes a leading v and surrounding spaces off the version, as the app does', () => {
    expect(parseFeed({ ...feed, version: ' v0.2.0 ' })?.version).toBe('0.2.0')
  })

  it('leaves out what it cannot trust, and keeps the rest', () => {
    const r = parseFeed({ ...feed, notes: 'http://example.com/notes', date: 'soon', size: undefined })
    expect(r).not.toBeNull()
    expect(r).not.toHaveProperty('notesUrl')
    expect(r).not.toHaveProperty('date')
    expect(r?.downloads.every((d) => !('size' in d))).toBe(true)
  })

  it.each([
    ['nothing', null],
    ['not an object', 'version 0.2.0'],
    ['no version', { ...feed, version: undefined }],
    ['a version that is not one', { ...feed, version: 'latest' }],
    ['no download address', { ...feed, url: undefined }],
    ['an address that is not https', { ...feed, url: 'http://example.com/eddy.dmg' }]
  ])('refuses a feed with %s, so the page says the download is coming', (_what, value) => {
    expect(parseFeed(value)).toBeNull()
  })
})

describe('compareVersions', () => {
  it('orders versions as semantic versioning does', () => {
    const sorted = ['0.10.0', '0.2.0', '0.2.0-beta.2', '0.2.0-beta.10', '1.0.0', '0.2.1'].sort(compareVersions)
    expect(sorted).toEqual(['0.2.0-beta.2', '0.2.0-beta.10', '0.2.0', '0.2.1', '0.10.0', '1.0.0'])
  })
})

describe('releaseLine', () => {
  it('names the version and when it came out, for the line under the button', () => {
    expect(releaseLine(parseFeed(feed))).toBe('Version 0.2.0 · 2026-12-01')
    expect(releaseLine(parseFeed({ ...feed, date: undefined }))).toBe('Version 0.2.0')
  })
})
