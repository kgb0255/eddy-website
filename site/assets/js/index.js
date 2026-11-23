// The home page: black / white, and the download button from latest.json.
import { loadRelease, renderDownload, setupTheme } from './page.js'

setupTheme(document, window)
renderDownload(document, null)
loadRelease().then((release) => renderDownload(document, release))
