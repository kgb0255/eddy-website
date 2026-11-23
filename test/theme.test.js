// Black or white: the reader's own choice wins over the system's, the switch flips what is showing, and the
// demo is the recording made in the colours the page is in.
import { describe, expect, it } from 'vitest'
import { STORAGE_KEY, demoFor, nextTheme, readStored, themeNow, writeStored } from '../site/assets/js/theme.js'

const storage = (entries = {}) => {
  const map = new Map(Object.entries(entries))
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), map }
}

describe('themeNow', () => {
  it('follows the reader\'s choice when there is one, else the system', () => {
    expect(themeNow('light', false)).toBe('light')
    expect(themeNow('dark', true)).toBe('dark')
    expect(themeNow(null, true)).toBe('light')
    expect(themeNow(null, false)).toBe('dark')
  })
})

describe('nextTheme', () => {
  it('is the other one', () => {
    expect(nextTheme('dark')).toBe('light')
    expect(nextTheme('light')).toBe('dark')
  })
})

describe('the stored choice', () => {
  it('keeps only black or white under one key', () => {
    const s = storage()
    writeStored(s, 'light')
    expect(s.map.get(STORAGE_KEY)).toBe('light')
    expect(readStored(s)).toBe('light')
    expect(readStored(storage({ [STORAGE_KEY]: 'sepia' }))).toBeNull()
  })

  it('works without storage, as in a private window', () => {
    const broken = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('denied') } }
    expect(readStored(broken)).toBeNull()
    expect(() => writeStored(broken, 'dark')).not.toThrow()
    expect(readStored(undefined)).toBeNull()
  })
})

describe('demoFor', () => {
  it('shows the recording in the page\'s own colours', () => {
    expect(demoFor('dark')).toEqual({ src: 'assets/demo.mp4', poster: 'assets/demo-poster.jpg' })
    expect(demoFor('light')).toEqual({ src: 'assets/demo-light.mp4', poster: 'assets/demo-light-poster.jpg' })
  })
})
