// WCAG 2.2 relative luminance and contrast ratios for opaque sRGB colours.
const TEXT_CONTRAST = 4.5
const UI_CONTRAST = 3

function rgb(value) {
  if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) {
    throw new Error('Use an opaque six-digit hex colour, such as #0f1b2b.')
  }

  return [1, 3, 5].map((start) =>
    Number.parseInt(value.slice(start, start + 2), 16),
  )
}

function luminance(value) {
  const [red, green, blue] = rgb(value).map((component) => {
    const channel = component / 255
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4
  })

  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function contrastRatio(first, second) {
  const a = luminance(first)
  const b = luminance(second)
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

function minimumContrast(colour, backgrounds) {
  return Math.min(
    ...backgrounds.map((background) => contrastRatio(colour, background)),
  )
}

function blendTowards(rgbColour, endpoint, amount) {
  const channels = rgbColour.map((channel) =>
    Math.round(channel + (endpoint - channel) * amount)
      .toString(16)
      .padStart(2, '0'),
  )

  return `#${channels.join('')}`
}

function deriveForeground(role, preferred, backgrounds, required, fail) {
  const channels = rgb(preferred)

  // Test the actual six-digit hex output at each step. A rounded ratio could
  // otherwise make a colour just below the WCAG threshold appear to pass.
  for (let step = 0; step <= 100; step++) {
    for (const endpoint of [0, 255]) {
      const colour = blendTowards(channels, endpoint, step / 100)
      if (minimumContrast(colour, backgrounds) >= required) return colour
    }
  }

  fail(`${role} cannot reach ${required}:1 across the supplied backgrounds.`)
}

export function deriveTheme(preset) {
  function fail(message) {
    throw new Error(`Theme "${preset.id}": ${message}`)
  }

  const {
    brand,
    accent,
    surface,
    canvas,
    raised,
    text: preferredText = '#0f1b2b',
    line: preferredLine = '#67707d',
  } = preset

  for (const [role, value] of Object.entries({
    brand,
    accent,
    surface,
    canvas,
    raised,
    text: preferredText,
    line: preferredLine,
  })) {
    try {
      rgb(value)
    } catch (error) {
      fail(`${role}. ${error.message}`)
    }
  }

  const backgrounds = [surface, canvas, raised]
  const fillContrast = minimumContrast(brand, backgrounds)
  if (fillContrast < UI_CONTRAST) {
    fail(
      `brand button fill measures ${fillContrast.toFixed(3)}:1 against a surface. Choose a brand colour that reaches 3:1 against all three surfaces.`,
    )
  }

  const text = deriveForeground(
    'text', preferredText, backgrounds, TEXT_CONTRAST, fail,
  )
  const buttonText = deriveForeground(
    'button text', '#ffffff', [brand], TEXT_CONTRAST, fail,
  )
  const link = deriveForeground('links', accent, backgrounds, TEXT_CONTRAST, fail)
  const focus = deriveForeground(
    'focus ring', brand, backgrounds, UI_CONTRAST, fail,
  )
  const line = deriveForeground(
    'control border', preferredLine, backgrounds, UI_CONTRAST, fail,
  )

  return {
    brand,
    accent,
    surface,
    canvas,
    raised,
    text,
    line,
    buttonText,
    link,
    focus,
    contrast: {
      text: minimumContrast(text, backgrounds),
      buttonText: contrastRatio(buttonText, brand),
      buttonFill: fillContrast,
      link: minimumContrast(link, backgrounds),
      focus: minimumContrast(focus, backgrounds),
      line: minimumContrast(line, backgrounds),
    },
  }
}
