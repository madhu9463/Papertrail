import { FileCheck2, Fingerprint, Stamp } from 'lucide-react'
import { services, stageNames, type Stage, type Service, type Status } from '../shared/model'

const icons = { POLICE_CERT: FileCheck2, APOSTILLE: Stamp, FINGERPRINT: Fingerprint }
export function ServiceLabel({ service }: { service: Service }) {
  const Icon = icons[service]
  return <span className="service"><Icon size={17}/>{services[service].name}</span>
}

export function StageLabel({ stage }: { stage: Stage }) {
  return <span className="stage" data-stage={stage}>{stageNames[stage]}</span>
}

export function StatusLabel({ status }: { status: Status }) {
  return <span className="status" data-status={status}>{status}</span>
}
