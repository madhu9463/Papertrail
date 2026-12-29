import { useEffect, useState } from 'react'
import { ArrowRight, CircleAlert, Clock3, CirclePause, CircleCheck, Search, ChevronDown,
  ChevronRight, ListFilter, X, Layers, ListOrdered, LayoutList, CalendarDays } from 'lucide-react'
import { stages, stageNames, statuses, services, type Dashboard, type Row } from '../shared/model'
import { date, api, message } from './api'
import { ServiceLabel, StageLabel, StatusLabel } from './Labels'
import { OrderDialog } from './OrderDialog'

const cards = [
  { label: 'All orders', icon: Layers, match: (_o: Row) => true },
  { label: 'Late', icon: CircleAlert, match: (o: Row) => o.status === 'Late' },
  { label: 'At risk', icon: Clock3, match: (o: Row) => o.status === 'At risk' },
  { label: 'On hold', icon: CirclePause, match: (o: Row) => o.stage === 'ON_HOLD' },
  { label: 'Delivered', icon: CircleCheck, match: (o: Row) => o.stage === 'DELIVERED' }
]

function OrderTable({ rows, open }: { rows: Row[]; open: (reference: string) => void }) {
  return <table className="orders">
    <thead><tr>
      <th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Service</th>
      <th scope="col">Stage</th><th scope="col">Due date</th><th scope="col">Status</th><th aria-label="Open order"/>
    </tr></thead>
    <tbody>{rows.map(o => <tr key={o.reference} onClick={() => open(o.reference)}>
      <td data-label="Order"><button className="ref" onClick={e => { e.stopPropagation(); open(o.reference) }}>{o.reference}</button></td>
      <td data-label="Customer" className="customer">{o.customerName}</td>
      <td data-label="Service"><ServiceLabel service={o.service}/></td>
      <td data-label="Stage"><StageLabel stage={o.stage}/></td>
      <td data-label="Due date" className="due">{date(o.dueDate)}</td>
      <td data-label="Status"><StatusLabel status={o.status}/></td>
      <td className="arrow"><ChevronRight size={17}/></td>
    </tr>)}</tbody>
  </table>
}

function Priority({ data, open }: { data: Dashboard; open: (ref: string) => void }) {
  const held = data.orders.filter(o => o.stage === 'ON_HOLD')
  return <>
    <div className="panel">
      <div className="panel-head"><h2>Top 10 orders</h2><span>{data.priority.length} recommended</span></div>
      <p className="queue-note">Only orders staff can advance are ranked. Delivered orders are complete.
        {held.length > 0 && ' Review held orders separately below.'}</p>
      {data.priority.length === 0 ? <p className="empty">No orders ready to advance.</p> :
        <ol className="recommendations">{data.priority.map(({ order: o, reasons, score }, i) =>
          <li key={o.reference}><button onClick={() => open(o.reference)}>
            <span className="rank">{i + 1}</span>
            <span className="who"><strong>{o.reference}</strong><span>{o.customerName}</span></span>
            <span className="why"><b>{reasons.join(' · ')}</b><span>Due {date(o.dueDate)}{o.neededBy && ' · Needed by ' + date(o.neededBy)}</span></span>
            <span className="score">{score} pts</span><ChevronRight size={18}/>
          </button></li>)}</ol>}
    </div>
    {held.length > 0 && <section className="panel held">
      <div className="panel-head"><h2>On hold for review</h2><span>{held.length} orders</span></div>
      <OrderTable rows={held} open={open}/>
    </section>}
  </>
}

export function Operations() {
  const [data, setData] = useState<Dashboard>()
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [stage, setStage] = useState('')
  const [status, setStatus] = useState('')
  const [selected, select] = useState('')
  const [priority, showPriority] = useState(false)
  const refresh = () => api.dashboard().then(result => {
    setData(result)
    setError('')
  }).catch(e => setError(message(e)))
  useEffect(() => { void refresh() }, [])

  function clear() { setSearch(''); setStage(''); setStatus('') }
  function filter(label: string) {
    clear()
    if (label === 'On hold') setStage('ON_HOLD')
    else if (label === 'Delivered') setStage('DELIVERED')
    else if (label !== 'All orders') setStatus(label)
  }

  if (!data) return <main className="shell"><p role="status">{error || 'Loading orders…'}</p>
    {error && <button className="primary" onClick={refresh}>Try again</button>}</main>
  const keyword = search.trim().toLowerCase()
  const rows = data.orders.filter(o =>
    (!stage || o.stage === stage) && (!status || o.status === status) &&
    [o.reference, o.customerName, services[o.service].name].some(s => s.toLowerCase().includes(keyword)))
  const active = keyword || (stage && status) ? '' : status || (stage ? stageNames[stage as keyof typeof stageNames] : 'All orders')

  return <main className="shell">
    <div className="page-head">
      <div>
        <h1>{priority ? 'Priority queue' : 'Orders'}</h1>
        <div className="date"><CalendarDays size={16}/>{date(data.today, true)}
          {data.demo && <span className="demo">Demo data</span>}
        </div>
      </div>
      <button className="primary" onClick={() => showPriority(!priority)}>
        {priority ? <><LayoutList size={18}/>All orders</> : <><ListOrdered size={19}/>Priority queue<ArrowRight size={16}/></>}
      </button>
    </div>
    {error && <p className="error" role="alert">{error} <button onClick={refresh}>Refresh</button></p>}
    {priority ? <Priority data={data} open={select}/> : <>
      <div className="summary">
        {cards.map(({ label, icon: Icon, match }) => <button key={label} aria-pressed={active === label}
          data-label={label} onClick={() => filter(label)}>
          <span className="metric-icon"><Icon size={21}/></span>
          <span><span className="metric-label">{label}</span><strong>{data.orders.filter(match).length}</strong></span>
        </button>)}
      </div>
      <section className="panel">
        <div className="controls">
          <label className="search"><Search size={18}/>
            <input type="search" placeholder="Search orders, customers or services" aria-label="Search orders, customers or services" value={search} onChange={e => setSearch(e.target.value)}/>
          </label>
          <div className="filters">
            <label><ListFilter size={16}/><select aria-label="Filter by stage" value={stage} onChange={e => setStage(e.target.value)}>
              <option value="">All stages</option>
              {[...stages, 'ON_HOLD' as const].map(s => <option key={s} value={s}>{stageNames[s]}</option>)}
            </select><ChevronDown size={15}/></label>
            <label><select aria-label="Filter by status" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {statuses.map(s => <option key={s}>{s}</option>)}
            </select><ChevronDown size={15}/></label>
          </div>
          {(stage || status || search) && <button className="clear" onClick={clear}><X size={15}/>Clear</button>}
        </div>
        {rows.length ? <OrderTable rows={rows} open={select}/> : <p className="empty">No matching orders.</p>}
        <footer aria-live="polite">{rows.length} of {data.orders.length} orders</footer>
      </section>
    </>}
    {selected && <OrderDialog reference={selected} close={() => select('')} refresh={refresh}/>}
  </main>
}
