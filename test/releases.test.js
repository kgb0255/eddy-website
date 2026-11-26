// The release notes and the feed must agree: every entry is one version, newest first, and the feed (when a
// release is out) names a version that has an entry, which is where the app's "What's new" opens.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { page } from './helpers.js'
import { compareVersions, parseFeed, parseVersion } from '../site/assets/js/release.js'

const SITE_URL = 'https://eddy-website.jameskwon.workers.dev/'
const releases = page('releases.html')
const entries = [...releases.querySelectorAll('details.release')]

/** What a feed must say for this site: valid for the app, and pointing at this site's own pages. */
function checkFeed(json) {
  const release = parseFeed(json)
  expect(release, 'the app would ignore this feed').not.toBeNull()
  expect(json.url).toBe(SITE_URL + '#download')
  expect(json.notes).toBe(`${SITE_URL}releases.html#v${release.version}`)
  expect(releases.getElementById('v' + release.version), `releases.html has no entry for ${release.version}`).not.toBeNull()
}

describe('releases.html', () => {
  it('has at least one release', () => {
    expect(entries.length).toBeGreaterThan(0)
  })

  it('gives each entry the id of its version, and shows that version', () => {
    for (const e of entries) {
      expect(e.id).toMatch(/^v/)
      expect(parseVersion(e.id), e.id).not.toBeNull()
      expect(e.querySelector('summary .ver')?.textContent.trim()).toBe(e.id.slice(1))
    }
  })

  it('lists the newest first', () => {
    const versions = entries.map((e) => e.id)
    expect(versions).toEqual([...versions].sort((a, b) => compareVersions(b, a)))
  })
})

describe('latest.json', () => {
  const live = fileURLToPath(new URL('../site/latest.json', import.meta.url))
  const example = fileURLToPath(new URL('../release/latest.example.json', import.meta.url))

  it.skipIf(!existsSync(live))('is a feed the app acts on, for a version the notes describe', () => {
    checkFeed(JSON.parse(readFileSync(live, 'utf8')))
  })

  it('has a working example to copy for a release', () => {
    const json = JSON.parse(readFileSync(example, 'utf8'))
    expect(parseFeed(json)).not.toBeNull()
    expect(json.url).toBe(SITE_URL + '#download')
    expect(json.notes).toMatch(new RegExp(`^${SITE_URL}releases\\.html#v`))
  })
})
