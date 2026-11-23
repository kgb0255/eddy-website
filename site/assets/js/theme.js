// Black or white, as in Eddy itself. Pure: the page passes in what it knows (the stored choice, whether the
// system prefers light) and applies what comes back.

/** Where the reader's choice is remembered. The pages' first inline script reads the same key before drawing. */
export const STORAGE_KEY = 'eddy-site-theme'

const THEMES = ['dark', 'light']

/** What is showing: the reader's choice when they made one, else what the system prefers. */
export function themeNow(stored, prefersLight) {
  return THEMES.includes(stored) ? stored : prefersLight ? 'light' : 'dark'
}

/** What the switch turns it into. */
export function nextTheme(theme) {
  return theme === 'light' ? 'dark' : 'light'
}

/** The remembered choice, or null. Storage can be missing or refuse (a private window); that is no choice. */
export function readStored(storage) {
  try {
    const t = storage?.getItem(STORAGE_KEY)
    return THEMES.includes(t) ? t : null
  } catch {
    return null
  }
}

export function writeStored(storage, theme) {
  try {
    storage?.setItem(STORAGE_KEY, theme)
  } catch {
    /* not remembered: the page still switches */
  }
}

/** The demo recorded in that theme's colours. */
export function demoFor(theme) {
  const name = theme === 'light' ? 'demo-light' : 'demo'
  return { src: `assets/${name}.mp4`, poster: `assets/${name}-poster.jpg` }
}
