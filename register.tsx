import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Snap } from '../types'

const snapAtom = atom(
  { plugin: 'status-rings', key: 'snap' } as const,
  { ctx: null, h5: null, d7: null, expiresAt: null, ttl: null } as Snap,
)
const tickAtom = atom({ plugin: 'status-rings', key: 'tick' } as const, 0)
const busyAtom = atom({ plugin: 'status-rings', key: 'busy' } as const, false)
const noteAtom = atom({ plugin: 'status-rings', key: 'note' } as const, '')

const RINGS = ['○', '◔', '◑', '◕', '●']
const ring = (p: number | null) =>
  p === null ? '–' : RINGS[Math.min(4, Math.round((Math.min(100, p) / 100) * 4))]
const pct = (p: number | null) => (p === null ? '–' : `${Math.round(p)}%`)
const tone = (p: number | null) =>
  p === null ? undefined : p >= 90 ? 'error' : p >= 70 ? 'warning' : 'success'

const SYSTEM = `You rewrite a user's draft prompt for an AI coding assistant into a stronger, more ambitious prompt.
Rules:
- Keep the user's intent, language and every concrete detail (names, paths, numbers). Never invent facts.
- Raise the ambition: state the ideal end result, ask for thorough, complete, high-quality work, edge cases, verification/testing, and a clear final report.
- Add structure (goal, constraints, done criteria) only where it helps. Stay concise.
- Output ONLY the rewritten prompt, no preface, no quotes, no markdown fences.`

function fromUsage(u: {
  context: { percent?: number }
  rateLimits: { kind: string; percentUsed: number }[]
  promptCache?: { expiresAt?: number; ttl: '5m' | '1h' }
}): Snap {
  const rl = (k: string) => u.rateLimits.find(r => r.kind === k)?.percentUsed ?? null
  return {
    ctx: u.context.percent ?? null,
    h5: rl('five_hour'),
    d7: rl('seven_day'),
    expiresAt: u.promptCache?.expiresAt ?? null,
    ttl: u.promptCache?.ttl ?? null,
  }
}

async function master($: any) {
  if (await read($, busyAtom)) return
  const { text } = await $.prompt.read()
  if (!text.trim()) {
    await update($, noteAtom, () => 'Scrie întâi o ciornă în căsuță.')
    return
  }
  await update($, busyAtom, () => true)
  await update($, noteAtom, () => '')
  try {
    const r = await $.model.complete({
      model: 'sonnet',
      system: SYSTEM,
      prompt: text,
      maxTokens: 4000,
    })
    if (r.isAnswered && r.text.trim()) {
      await $.prompt.fill({ text: r.text.trim(), mode: 'replace' })
    } else {
      await update($, noteAtom, () => 'Master prompt a eșuat.')
    }
  } catch {
    await update($, noteAtom, () => 'Master prompt a eșuat.')
  } finally {
    await update($, busyAtom, () => false)
  }
}

export const register: Register = (on) => {
  on('session.start', async ($, e, next) => {
    // redraw once a 20 s so the cache countdown moves
    const loop = () => {
      $.clock.after(20_000, async () => {
        await update($, tickAtom, n => n + 1)
        loop()
      })
    }
    loop()
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    await update($, snapAtom, () => fromUsage(e))
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    await read($, tickAtom)
    const s = await read($, snapAtom)
    const busy = await read($, busyAtom)
    const note = await read($, noteAtom)
    const now = await $.clock.now()
    const { Box, Text, Button } = $.ui.resolve(e)

    let cache = <Text dimColor>cache: rece</Text>
    if (s.expiresAt !== null && s.expiresAt > now) {
      const m = Math.ceil((s.expiresAt - now) / 60_000)
      cache = (
        <Text color="success">
          cache: cald {m} min ({s.ttl})
        </Text>
      )
    }

    const item = (label: string, p: number | null) => (
      <Text key={label} color={tone(p)} dimColor={p === null}>
        {ring(p)} {label} {pct(p)}
      </Text>
    )

    return (
      <Box gap="md">
        {item('context', s.ctx)}
        {item('5h', s.h5)}
        {item('7z', s.d7)}
        {cache}
        <Button
          key="master"
          label={busy ? 'Master prompt…' : 'Master prompt'}
          onPress={() => master($)}
        />
        {note ? <Text color="warning">{note}</Text> : null}
      </Box>
    )
  })
}
