// The release notes: black / white, and a link to one release opening that entry.
import { openLinkedRelease, setupTheme } from './page.js'

setupTheme(document, window)
openLinkedRelease(document, location.hash)
addEventListener('hashchange', () => openLinkedRelease(document, location.hash))
