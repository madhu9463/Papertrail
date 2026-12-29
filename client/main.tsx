import { createRoot } from 'react-dom/client'
import { Layers, ListChecks, PackageSearch } from 'lucide-react'
import './styles.css'
import { Operations } from './Operations'
import { Track } from './Track'

const isTracking = location.pathname === '/track'

function App() {
  return <>
    <header className="topbar">
      <div className="shell bar">
        <a href="/" className="brand"><span className="logo"><Layers size={23} strokeWidth={2.4}/></span>PaperTrail</a>
        <nav aria-label="Main navigation">
          <a href="/" aria-current={isTracking ? undefined : 'page'}><ListChecks size={18}/>Operations</a>
          <a href="/track" aria-current={isTracking ? 'page' : undefined}><PackageSearch size={18}/>Track order</a>
        </nav>
      </div>
    </header>
    {isTracking ? <Track/> : <Operations/>}
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
