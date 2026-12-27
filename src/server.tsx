import { renderToString } from 'react-dom/server'
import { App } from './App'
import { headFor, headHtml, indexedPaths } from './lib/head'
import { setText, type SurahText } from './lib/quran'
import { fontUrl } from './lib/pages'
import { setReciters, unpack, useReciters, type Packed } from './lib/reciters'
import { href, parse, ServerLocationProvider } from './lib/router'

export function prepareData(reciters: Packed[], texts: SurahText[]): void {
  setReciters(unpack(reciters))
  // Server rendering reads a store's initial state, so put the list there too.
  Object.assign(useReciters.getInitialState(), useReciters.getState())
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

export { fontUrl, headFor, href, indexedPaths }
