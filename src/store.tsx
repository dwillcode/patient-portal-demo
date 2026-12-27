import { createContext, useContext, useState, type ReactNode } from 'react'
import * as data from './data/patient'
import { audit, type AuditAction } from './security/audit'

type Toast = { id: number; text: string }

function usePortalState() {
  const [appointments, setAppointments] = useState(data.appointments)
  const [threads, setThreads] = useState(data.threads)
  const [refills, setRefills] = useState<Record<string, string>>({})
  const [toasts, setToasts] = useState<Toast[]>([])
  const [timeoutMin, setTimeoutMin] = useState(5)

  const log = (action: AuditAction, resource: string) => audit.record(data.patient.id, action, resource)
  const toast = (text: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, text }])
    window.setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500)
  }

  return {
    appointments, setAppointments, threads, setThreads, refills, setRefills,
    toasts, toast, log, timeoutMin, setTimeoutMin,
  }
}

type Portal = ReturnType<typeof usePortalState>
const Ctx = createContext<Portal | null>(null)

export function PortalProvider({ children }: { children: ReactNode }) {
  const value = usePortalState()
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePortal(): Portal {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePortal must be used inside PortalProvider')
  return v
}
