import { useState, type FormEvent } from 'react'
import { ArrowRight, PackageSearch, Mail, Hash, Check, Clock, CirclePause } from 'lucide-react'
import { stages, stageNames, type Tracking } from '../shared/model'
import { api, date, message } from './api'
import { ServiceLabel, StageLabel } from './Labels'

export function Track() {
  const [result, setResult] = useState<Tracking>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    setBusy(true)
    setResult(undefined)
    setError('')
    try { setResult(await api.track(String(fields.get('reference')), String(fields.get('email')))) }
    catch (e) { setError(message(e)) }
    finally { setBusy(false) }
  }

  return <main className="track">
    <div className="tracking-card panel">
      <span className="metric-icon"><PackageSearch size={25}/></span>
      <h1>Track your order</h1>
      <p>Use the reference and email from your order confirmation.</p>
      <form onSubmit={submit} onChange={() => { setResult(undefined); setError('') }}>
        <label>Order reference<span className="field"><Hash size={17}/><input name="reference" required
          autoComplete="off" maxLength={120} placeholder="e.g. PT-1001" disabled={busy}/></span></label>
        <label>Email address<span className="field"><Mail size={17}/><input name="email" type="email" required
          autoComplete="email" maxLength={254} placeholder="you@example.com" disabled={busy}/></span></label>
        <button className="primary" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Track order'}<ArrowRight size={17}/></button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {result && <section className="tracked" aria-live="polite">
        <div className="detail-header"><strong>{result.reference}</strong><StageLabel stage={result.stage}/></div>
        <ServiceLabel service={result.service}/>
        <p>{result.message}</p>
        {result.step !== null && <ol className="progress">
          {stages.map((s, i) => <li key={s} className={i < result.step! ? 'done' : ''}>
            <span>{i < result.step! ? <Check size={15}/> : i + 1}</span>{stageNames[s]}
          </li>)}
        </ol>}
        {result.stage !== 'DELIVERED' && <div className="target">
          {result.stage === 'ON_HOLD' ? <CirclePause size={17}/> : <Clock size={17}/>}
          Service target: <strong>{date(result.dueDate)}</strong>
        </div>}
      </section>}
    </div>
  </main>
}
