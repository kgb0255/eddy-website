import { readFileSync, existsSync } from 'node:fs'
import { join, sep } from 'node:path'
import { JSDOM } from 'jsdom'

// From the project root, where vitest runs: under jsdom, import.meta.url is not a file address.
export const SITE = join(process.cwd(), 'site') + sep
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
