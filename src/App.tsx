import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { CabinetPage, RelicPage } from './views/Cabinet'
import { Done } from './views/Done'
import { Home } from './views/Home'
import { Learn, Learned, Lesson } from './views/Learn'
import { Play } from './views/Play'
import { Why } from './views/Why'

const VIEWS = new Map([
  ['home', Home],
  ['learn', Learn],
  ['lesson', Lesson],
  ['learned', Learned],
  ['play', Play],
  ['done', Done],
  ['cabinet', CabinetPage],
  ['relic', RelicPage],
  ['why', Why],
])
const currentView = () => VIEWS.get(location.hash.slice(1)) ?? Home

export function App() {
  const [View, setView] = useState(() => currentView())
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    const show = () => {
      flushSync(() => setView(() => currentView()))
      scrollTo(0, 0)
      main.current!.focus({ preventScroll: true })
    }
    addEventListener('hashchange', show)
    return () => removeEventListener('hashchange', show)
  }, [])

  return (
    <>
      <header>
        <a href="#home" className="logo">Daily Leet</a>
        <nav><a href="#learn">Learn</a><a href="#cabinet">Cabinet</a><a href="#why">How it works</a></nav>
      </header>
      <main ref={main} tabIndex={-1}><View /></main>
      <p id="live" className="sr" aria-live="polite" />
    </>
  )
}
