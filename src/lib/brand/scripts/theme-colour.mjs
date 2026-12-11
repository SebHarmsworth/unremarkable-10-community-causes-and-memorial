import { presets } from '../src/brand-presets.mjs'
import { contrastRatio } from './theme-contrast.mjs'

const surfaces = [...new Set(presets.flatMap(({ surface, canvas, raised }) => [surface, canvas, raised]))]

export function themeColour(input, role) {
  if (!/^#[0-9a-f]{6}$/i.test(input)) throw new Error('Enter six hex digits, such as #29415d.')
  const preferred = input.toLowerCase()
  const limit = role === 'brand' ? 3 : 4.5
  const channels = preferred.slice(1).match(/../g).map(channel => parseInt(channel, 16))
  for (let step = 0; step <= 100; step++) {
    const result = '#' + channels.map(channel => Math.round(channel * (1 - step / 100)).toString(16).padStart(2, '0')).join('')
    if (surfaces.every(surface => contrastRatio(result, surface) >= limit)) return result
  }
  throw new Error('This colour cannot reach sufficient contrast.')
}
