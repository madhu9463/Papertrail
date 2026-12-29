import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, CirclePause, X, History, CheckCircle2, Play } from 'lucide-react'
import { stages, stageNames, type Detail, type Action } from '../shared/model'
import { api, date, message } from './api'
import { ServiceLabel, StageLabel, StatusLabel } from './Labels'

export function OrderDialog({ reference, close, refresh }: {
  reference: string; close: () => void; refresh: () => Promise<void>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [detail, setDetail] = useState<Detail>()
  const [employee, setEmployee] = useState('')
  const [reason, setReason] = useState('')
  const [holding, setHolding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    api.detail(reference).then(setDetail).catch(e => setError(message(e)))
    return () => node.close()
  }, [reference])

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!detail || busy) return
    const { order } = detail
    const action: Action = holding ? 'hold' : order.stage === 'ON_HOLD' ? 'resume' : 'advance'
    setBusy(true)
    setError('')
    setSuccess('')
    try {
      await api.change(reference, { action, employee, version: order.version, ...(holding ? { reason } : {}) })
      setHolding(false)
      setReason('')
      setSuccess('Order updated.')
      await refresh()
      setDetail(await api.detail(reference))
    } catch (e) { setError(message(e)) }
    finally { setBusy(false) }
  }
  const order = detail?.order
  const next = order && order.stage !== 'ON_HOLD' && order.stage !== 'DELIVERED'
    ? stages[stages.indexOf(order.stage) + 1] : null
  return <dialog ref={dialog} aria-labelledby="title" onCancel={e => { e.preventDefault(); if (!busy) close() }}
    onClick={e => { if (e.target === dialog.current && !busy) close() }}>
    <div className="dialog-body">
      <div className="dialog-head"><h2 id="title">{reference}</h2>
        <button className="icon" onClick={close} disabled={busy} aria-label="Close order"><X size={20}/></button>
      </div>
      {order && detail ? <>
        <div className="detail-header">
          <div><h3>{order.customerName}</h3><p>{order.email || 'No email on file'}</p></div>
          <StatusLabel status={order.status}/>
        </div>
        <dl>
          <dt>Service</dt><dd><ServiceLabel service={order.service}/></dd>
          <dt>Stage</dt><dd><StageLabel stage={order.stage}/></dd>
          <dt>Received</dt><dd>{date(order.receivedAt)}</dd>
          <dt>In stage since</dt><dd>{order.stageSince ? date(order.stageSince) : 'Unknown'}</dd>
          <dt>Due date</dt><dd>{date(order.dueDate)}</dd>
          <dt>Needed by</dt><dd>{order.neededBy ? date(order.neededBy) : 'Not specified'}</dd>
        </dl>
        {order.stage === 'ON_HOLD' && <div className="hold-note">
          <strong>Hold reason</strong><p>{order.holdReason || 'No reason recorded.'}</p>
          <p>{order.heldFrom ? 'Resume at ' + stageNames[order.heldFrom] : 'Previous stage unknown. Check the original record before resuming.'}</p>
        </div>}
        {order.stage !== 'DELIVERED' && (order.stage !== 'ON_HOLD' || order.heldFrom) &&
          <form onSubmit={submit}>
            <label>Your name<input required autoComplete="name" maxLength={120} value={employee} onChange={e => setEmployee(e.target.value)} placeholder="Employee name"/></label>
            {holding && <label>Hold reason<textarea required maxLength={500} value={reason} onChange={e => setReason(e.target.value)} placeholder="What needs to be resolved?"/></label>}
            <div className="actions">
              <button className="primary" type="submit" disabled={busy || !employee.trim() || (holding && !reason.trim())}>
                {holding ? <><CirclePause size={16}/>Confirm hold</> : next ? <>Move to {stageNames[next]}<ArrowRight size={16}/></> : <><Play size={16}/>Resume order</>}
              </button>
              {next && <button type="button" className="secondary" disabled={busy} onClick={() => { setHolding(!holding); setError(''); setSuccess('') }}>
                {holding ? 'Cancel' : 'Put on hold'}
              </button>}
            </div>
          </form>}
        {success && <p className="success" role="status"><CheckCircle2 size={16}/>{success}</p>}
        <section className="history">
          <h3><History size={18}/>Order history</h3>
          {!detail.history.length && <p>No changes recorded yet.</p>}
          {detail.history.map(h => <article key={h.id}>
            <b>{stageNames[h.fromStage]} → {stageNames[h.toStage]}</b>
            <p>{h.employee} · {new Date(h.changedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
            {h.reason && <p>{h.reason}</p>}
          </article>)}
        </section>
      </> : !error && <p>Loading order…</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  </dialog>
}
