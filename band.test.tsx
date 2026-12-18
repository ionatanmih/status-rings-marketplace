import { expect, test } from 'claude-code/testing'

const BAND = {
  plugin: 'status-rings',
  component: 'AbovePrompt',
  requestId: 'status-rings',
  props: { hasSurvey: false },
} as const

test('before any response: dashes and cold cache', async ($, on) => {
  on('clock.now', () => ({ value: 1_000_000 }))
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await ui.find({ type: 'Text', text: /5h –/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /rece/ })).toBeTruthy()
  await ui.unmount()
})

test('after a measure: rings, warm cache with minutes', async ($, on) => {
  on('clock.now', () => ({ value: 1_000_000 }))
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.measure({
    context: { window: 200000, tokens: 100000, percent: 50 },
    rateLimits: [
      { kind: 'five_hour', percentUsed: 80 },
      { kind: 'seven_day', percentUsed: 10 },
    ],
    promptCache: { isWarm: true, expiresAt: 1_000_000 + 4 * 60_000, ttl: '5m' },
    changed: ['context'],
  })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /context 50%/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /5h 80%/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /cald 4 min/ })).toBeTruthy()
  await ui.unmount()
})

test('Master prompt rewrites the draft with Sonnet and puts it back', async ($, on) => {
  on('clock.now', () => ({ value: 1_000_000 }))
  on('prompt.read', () => ({ value: { text: 'fa un site', cursor: 10 } }))
  let asked = ''
  let filled = ''
  on('model.complete', (_, e) => {
    asked = e.model
    return { value: { isAnswered: true, text: 'PROMPT MAI PUTERNIC', usage: {} } }
  })
  on('prompt.fill', (_, e) => {
    filled = e.text
    return { isFilled: true, text: e.text, cursor: 0 }
  })
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await ui.press({ key: 'master' })
  expect(asked).toBe('sonnet')
  expect(filled).toBe('PROMPT MAI PUTERNIC')
  await ui.unmount()
})
