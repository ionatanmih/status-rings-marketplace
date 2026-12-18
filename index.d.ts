export type Snap = {
  ctx: number | null
  h5: number | null
  d7: number | null
  expiresAt: number | null
  ttl: '5m' | '1h' | null
}

declare module 'claude-code' {
  interface PluginState {
    'status-rings': { snap: Snap; tick: number; busy: boolean; note: string }
  }
}
