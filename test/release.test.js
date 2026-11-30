// The release feed, latest.json: the one file that says which version is out. Eddy's update check reads it
// (eddy/src/shared/updates.ts, parseManifest), and the download section reads it here, so both must agree on
// what a valid feed is. A release always has the Mac's disk images; Windows and iPhone / iPad join when the
// feed says so.
import { describe, expect, it } from 'vitest'
import {
  PLATFORMS, REPO, TESTER_DOWNLOADS, appStoreUrl, compareVersions, detectPlatform, downloadUrl, mainDownload, parseFeed, releaseFileUrl, releaseLine, windowsUrl
} from '../site/assets/js/release.js'

const feed = {
  version: '0.2.0',
  url: 'https://eddy.jameskwon.workers.dev/#download',
  notes: 'https://eddy.jameskwon.workers.dev/releases.html#v0.2.0',
  date: '2026-12-01',
  size: { arm64: '142 MB', x64: '149 MB', windows: '130 MB' }
}
const APP_STORE = 'https://apps.apple.com/app/eddy/id1234567890'
const platform = (release, id) => release.platforms.find((p) => p.id === id)

describe('where the builds are', () => {
  it('puts every file on this repository\'s release for that version', () => {
    expect(REPO).toBe('kgb0255/eddy-website')
    expect(releaseFileUrl('0.2.0', 'arm64')).toBe('https://github.com/kgb0255/eddy-website/releases/download/v0.2.0/Eddy-0.2.0-arm64.dmg')
    expect(releaseFileUrl('0.2.0', 'x64')).toBe('https://github.com/kgb0255/eddy-website/releases/download/v0.2.0/Eddy-0.2.0-x64.dmg')
    expect(windowsUrl('0.2.0', {})).toBe('https://github.com/kgb0255/eddy-website/releases/download/v0.2.0/Eddy-0.2.0-x64-setup.exe')
  })

  it('takes the testers\' copies while there are any, and the release\'s once there are none', () => {
    for (const arch of ['arm64', 'x64']) {
      if (TESTER_DOWNLOADS[arch]) expect(downloadUrl('0.2.0', arch)).toBe(TESTER_DOWNLOADS[arch])
      expect(downloadUrl('0.2.0', arch, {})).toBe(releaseFileUrl('0.2.0', arch))
    }
    if (TESTER_DOWNLOADS.windows) expect(windowsUrl('0.2.0')).toBe(TESTER_DOWNLOADS.windows)
  })

  it('keeps the testers\' copies on Google Drive, at https addresses', () => {
    for (const url of Object.values(TESTER_DOWNLOADS)) expect(new URL(url)).toMatchObject({ protocol: 'https:', hostname: 'drive.google.com' })
  })

  it('takes iPhone and iPad from the App Store only', () => {
    expect(appStoreUrl(APP_STORE)).toBe(APP_STORE)
    expect(appStoreUrl('https://testflight.apple.com/join/AbCdEf')).toBe('https://testflight.apple.com/join/AbCdEf')
    expect(appStoreUrl('https://example.com/eddy.ipa')).toBeNull()
    expect(appStoreUrl('http://apps.apple.com/app/eddy')).toBeNull()
    expect(appStoreUrl(true)).toBeNull()
  })

  it('offers the three in a fixed order', () => {
    expect(PLATFORMS.map((p) => [p.id, p.label])).toEqual([['mac', 'macOS'], ['windows', 'Windows'], ['ios', 'iPhone and iPad']])
  })
})

describe('parseFeed', () => {
  it('reads a Mac-only release: the Mac is out, Windows and iPhone / iPad are coming', () => {
    const r = parseFeed(feed)
    expect(r).toMatchObject({ version: '0.2.0', date: '2026-12-01', notesUrl: feed.notes })
    expect(platform(r, 'mac')).toEqual({
      id: 'mac', label: 'macOS', available: true,
      links: [
        { label: 'Apple Silicon', url: downloadUrl('0.2.0', 'arm64'), size: '142 MB' },
        { label: 'Intel', url: downloadUrl('0.2.0', 'x64'), size: '149 MB' }
      ]
    })
    expect(platform(r, 'windows')).toEqual({ id: 'windows', label: 'Windows', available: false, links: [] })
    expect(platform(r, 'ios')).toEqual({ id: 'ios', label: 'iPhone and iPad', available: false, links: [] })
  })

  it('adds Windows and iPhone / iPad when the feed says they are out', () => {
    const r = parseFeed({ ...feed, windows: true, ios: APP_STORE })
    expect(platform(r, 'windows')).toEqual({
      id: 'windows', label: 'Windows', available: true, links: [{ label: 'Windows', url: windowsUrl('0.2.0'), size: '130 MB' }]
    })
    expect(platform(r, 'ios')).toEqual({ id: 'ios', label: 'iPhone and iPad', available: true, links: [{ label: 'App Store', url: APP_STORE }] })
  })

  it('takes a leading v and surrounding spaces off the version, as the app does', () => {
    expect(parseFeed({ ...feed, version: ' v0.2.0 ' })?.version).toBe('0.2.0')
  })

  it('leaves out what it cannot trust, and keeps the rest', () => {
    const r = parseFeed({ ...feed, notes: 'http://example.com/notes', date: 'soon', size: undefined, windows: 'yes', ios: 'https://example.com/eddy.ipa' })
    expect(r).not.toBeNull()
    expect(r).not.toHaveProperty('notesUrl')
    expect(r).not.toHaveProperty('date')
    expect(platform(r, 'mac').links.every((l) => !('size' in l))).toBe(true)
    expect(platform(r, 'windows').available).toBe(false)
    expect(platform(r, 'ios').available).toBe(false)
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

describe('detectPlatform', () => {
  it.each([
    ['a Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_1) AppleWebKit/605.1.15 Safari/605.1.15', 0, 'mac'],
    ['an iPad that says it is a Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_1) AppleWebKit/605.1.15 Safari/605.1.15', 5, 'ios'],
    ['an iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148', 5, 'ios'],
    ['an iPad', 'Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148', 5, 'ios'],
    ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', 0, 'windows'],
    ['Linux', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0 Safari/537.36', 0, 'other'],
    ['Android', 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36', 5, 'other']
  ])('knows %s', (_what, ua, touchPoints, expected) => {
    expect(detectPlatform(ua, touchPoints)).toBe(expected)
  })
})

describe('mainDownload', () => {
  const full = parseFeed({ ...feed, windows: true, ios: APP_STORE })
  const macOnly = parseFeed(feed)

  it('offers the build for the reader\'s own device', () => {
    expect(mainDownload(full, 'mac')).toMatchObject({ platform: 'mac', label: 'Download for Apple Silicon', url: downloadUrl('0.2.0', 'arm64') })
    expect(mainDownload(full, 'windows')).toMatchObject({ platform: 'windows', label: 'Download for Windows', url: windowsUrl('0.2.0') })
    expect(mainDownload(full, 'ios')).toMatchObject({ platform: 'ios', label: 'Get it on the App Store', url: APP_STORE })
  })

  it('falls back to the Mac when the reader\'s device has no build yet, or is not one Eddy is made for', () => {
    expect(mainDownload(macOnly, 'windows').platform).toBe('mac')
    expect(mainDownload(macOnly, 'ios').platform).toBe('mac')
    expect(mainDownload(full, 'other').platform).toBe('mac')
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
