import { renderToString } from 'react-dom/server'
import { App } from './App'
import { headFor, headHtml, indexedPaths } from './lib/head'
import { setText, type SurahText } from './lib/quran'
import { setReciters, unpack, type Packed } from './lib/reciters'
import { href, parse, ServerLocationProvider } from './lib/router'

export function prepareData(reciters: Packed[], texts: SurahText[]): void {
  setReciters(unpack(reciters))
  texts.forEach((text, i) => setText(i + 1, text))
}

export function renderPage(url: string) {
  const location = parse(url)
  return {
    lang: location.lang,
    head: headHtml(headFor(location), location.lang),
    html: renderToString(
      <ServerLocationProvider value={location}>
        <App />
      </ServerLocationProvider>,
    ),
  }
}

export { headFor, href, indexedPaths }
