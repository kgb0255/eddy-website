import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'

export const SITE = fileURLToPath(new URL('../site/', import.meta.url))
export const PAGES = ['index.html', 'releases.html']

/** A page of the site as a document, without running its scripts. */
export function page(name) {
  return new JSDOM(readFileSync(SITE + name, 'utf8')).window.document
}

export function exists(relative) {
  return existsSync(SITE + relative)
}

export function read(relative) {
  return readFileSync(SITE + relative, 'utf8')
}
