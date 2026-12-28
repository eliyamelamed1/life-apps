import { home, useHome } from './home'

export function SyncNote() {
  useHome()
  const t = home.status === 'live' ? 'Synced ' + new Date(home.syncedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    : home.status === 'problem' ? 'Sync problem' : home.status === 'connecting' ? 'Syncing…' : 'Demo data'
  return <span>{t}</span>
}

export function SyncBanner() {
  useHome()
  if (home.status !== 'problem') return null
  return <div className="syncbar" role="status">Can't reach Notion right now, so ticks and new tasks aren't saved there.</div>
}
