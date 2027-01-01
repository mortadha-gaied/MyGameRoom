// Deterministic low-resolution landscape and sprite generator.
import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
let seed = 24
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const r = (n) => Math.floor(rand() * n)
const rgb = (c) => (Array.isArray(c) ? c : c.match(/../g).map((s) => parseInt(s, 16)))
const mix = (a, b, t) =>
  rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * Math.max(0, Math.min(1, t))))
function paint(width, height) {
  const img = new PNG({ width, height })
  const rect = (x, y, w, h, c) => {
    const [rr, g, b] = rgb(c)
    for (let j = Math.max(0, Math.round(y)); j < Math.min(height, Math.round(y + h)); j++)
      for (let i = Math.max(0, Math.round(x)); i < Math.min(width, Math.round(x + w)); i++) {
        const off = (j * width + i) * 4
        img.data[off] = rr
        img.data[off + 1] = g
        img.data[off + 2] = b
        img.data[off + 3] = 255
      }
  }
  const save = (name) => writeFileSync('public/' + name + '.png', PNG.sync.write(img))
  return { rect, save }
}
function valley(mobile, day) {
  seed = mobile ? 875 : 292
  const W = mobile ? 242 : 720,
    H = mobile ? 480 : 428,
    water = Math.floor(H * 0.777)
  const { rect, save } = paint(W, H)
  const tone = (n, d) => (day ? d : n)
  const levels = day
    ? ['72b3fa', '97dbff', 'b8e3fb', 'ffead1', 'ffd9b1', 'a6d6fb', '528ddb']
    : ['0d0e30', '1d1b52', '423487', '9760c4', 'ff9b9f', '795ab4', '191b51']
  const stops = [0, 0.32, 0.52, 0.68, 0.775, 0.79, 1.02]
  function grad(y) {
    const j = stops.findIndex((s) => s > y / H)
    return mix(levels[j - 1], levels[j], (y / H - stops[j - 1]) / (stops[j] - stops[j - 1]))
  }
  for (let y = 0; y < H; y++) rect(0, y, W, 1, grad(y))
  for (let i = 0; i < W * 0.84; i++) {
    const x = r(W),
      y = r(H * 0.64)
    const col = mix(grad(y), tone('fdf4ff', 'ffffff'), rand() * 0.74 + 0.14)
    rect(x, y, 1, 1, col)
    if (rand() < 0.074) {
      rect(x - 1, y, 3, 1, col)
      rect(x, y - 1, 1, 3, col)
      rect(x, y, 1, 1, 'fff9ed')
    }
  }
  const moonX = Math.floor(W * (mobile ? 0.82 : 0.805)),
    moonY = Math.floor(H * (mobile ? 0.16 : 0.218))
  const rad = mobile ? 11 : 17
  for (let y = -rad * 3; y <= rad * 3; y++)
    for (let x = -rad * 3; x <= rad * 3; x++) {
      const dist = Math.hypot(x, y)
      if (dist > rad * 3) continue
      const lit = day || Math.hypot(x - rad * 0.44, y + rad * 0.36) > rad * 0.88
      const c =
        dist <= rad && lit
          ? dist > rad - 1.2
            ? 'ffdfad'
            : 'fff4ce'
          : mix(grad(moonY + y), 'ffbfad', (0.25 * (1 - dist / (rad * 3))) ** 1.35)
      rect(moonX + x, moonY + y, 1, 1, c)
    }
  for (const [x, y, len] of [
    [0.17, 0.275, 26],
    [0.74, 0.42, 16],
    [0.31, 0.112, 13],
  ]) {
    if (mobile && y > 0.27) continue
    for (let j = 0; j < len; j++) {
      rect(
        x * W + j,
        y * H - Math.floor(0.53 * j),
        1,
        1,
        mix(grad(Math.floor(y * H)), 'aca6ff', 0.86 * (1 - j / len))
      )
    }
    rect(x * W - 1, y * H, 2, 1, 'fff3f9')
  }
  // Flat-bottomed, stepped clouds with warm edges near the horizon.
  function cloud(x, y, len, h) {
    const base = tone('7958c6', 'ffffff')
    const col = mix(grad(y), base, day ? 0.56 : 0.22 + rand() * 0.35)
    const light = mix(col, tone('ff91c7', 'ffffff'), day ? 0.85 : Math.max(0.08, (y / H - 0.34) * 1.3))
    for (let j = 0; j < len;) {
      const n = 1 + r(6)
      const ht = Math.floor(
        h * Math.sin((j / len) * Math.PI) * (0.55 + 0.24 * Math.sin(j * 0.17) + 0.2 * Math.sin(j * 0.32))
      )
      rect(x + j, y - ht, n, ht, col)
      if (ht > 0) rect(x + j, y - ht, n, 1, light)
      j += n
    }
    for (let i = 0; i < 8; i++) rect(x + r(len) - 5, y + r(5), 4 + r(26), 1, i % 3 ? col : light)
  }
  for (let j = 0; j < 54; j++) {
    const y = H * (0.37 + rand() * 0.4)
    const x = r(W)
    if (y < H * 0.6 && Math.abs(x - W / 2) < W * 0.29) continue
    cloud(x - 38, Math.round(y), 24 + r(75), 4 + r(16))
  }
  // Mountain ridges. Windward rock faces catch the light from the valley.
  function ridge(points, body, bright, shade, rough) {
    const line = []
    let wobble = 0
    for (let x = 0; x < W; x++) {
      const i = points.findIndex((p) => p[0] > x / W)
      const [a, b] = points[i - 1],
        [c, d] = points[i]
      const y = H * (b + ((d - b) * (x / W - a)) / (c - a))
      wobble = wobble * 0.78 + (rand() - 0.5) * rough
      line.push(Math.round(y + wobble))
    }
    for (let x = 0; x < W; x++) {
      const y = line[x],
        rise = ((line[x + 5] ?? y) - (line[x - 5] ?? y)) * (x < W / 2 ? 1 : -1)
      rect(x, y, 1, water - y + 1, body)
      const size = Math.max(0, Math.round(rise * (1 + rand()) * 1.2))
      if (size) rect(x, y, 1, size, shade)
      if (size > 2) rect(x, y, 1, Math.ceil(size * 0.29), bright)
      if (rand() < 0.2) rect(x, y + size + r(5), 1, 2, shade)
    }
  }
  ridge(
    [
      [0, 0.55],
      [0.12, 0.633],
      [0.18, 0.57],
      [0.21, 0.626],
      [0.24, 0.607],
      [0.3, 0.693],
      [0.37, 0.64],
      [0.42, 0.7],
      [0.59, 0.7],
      [0.68, 0.619],
      [0.731, 0.661],
      [0.818, 0.526],
      [0.85, 0.58],
      [0.88, 0.555],
      [1, 0.65],
    ],
    tone('6244a6', '819dd7'),
    tone('f697c6', 'fff8f1'),
    tone('a06acc', 'c8d6ef'),
    3
  )
  ridge(
    [
      [0, 0.594],
      [0.056, 0.55],
      [0.1, 0.607],
      [0.128, 0.58],
      [0.173, 0.66],
      [0.22, 0.69],
      [0.27, 0.66],
      [0.385, 0.747],
      [0.53, 0.719],
      [0.625, 0.762],
      [0.75, 0.66],
      [0.8, 0.695],
      [0.943, 0.544],
      [1, 0.55],
    ],
    tone('413383', '607ec0'),
    tone('b77ad4', 'becfe9'),
    tone('7552ba', '91a8da'),
    3
  )
  for (let i = 0; i < 325; i++) {
    const y = water + r(H - water)
    rect(r(W), y, r(21) + 1, 1, mix(grad(y), tone('ffc1c6', 'ffefff'), rand() * 0.53))
  }
  for (let i = 0; i < 240; i++) {
    const y = water + r(H - water)
    const x = W * 0.5 + (rand() - 0.5) * (W * 0.27 - (y - water) * 0.26)
    rect(x, y, 2 + r(20), 1, mix(grad(y), tone('ffadb5', 'fff6ef'), rand() * 0.8))
  }
  function pine(x, y, h, dark, bright, edge) {
    const w = Math.max(1, Math.round(h * 0.038))
    rect(x - w / 2, y - h, w, h, dark)
    for (let k = 0; k < h * 0.84; k += Math.max(1, Math.floor(h * 0.055))) {
      const b = Math.floor(k * 0.275 * (0.5 + rand() * 0.59)) + 1
      for (let q = -b; q <= b; q++) {
        const curve = Math.floor(Math.abs(q) * 0.66)
        const yy = y - h + k + curve + r(2)
        rect(x + q, yy, 1, Math.max(1, h * 0.066 + r(2)), dark)
        if (q * edge > 0 && rand() < 0.51) rect(x + q, yy, 1, Math.max(1, h * 0.018), bright)
      }
    }
  }
  for (const side of [1, -1]) {
    const xx = (x) => (side === 1 ? x : W - 1 - x)
    for (let layer = 0; layer < 3; layer++) {
      const length = W * (0.45 - layer * 0.074 + (side === 1 ? 0 : -0.03))
      const base = water + layer * H * 0.048
      const col = [tone('312873', '5370ab'), tone('211f59', '395591'), tone('13183e', '23467a')][layer]
      const tip = [tone('51409f', '7f97cf'), tone('33277e', '5877b5'), tone('282061', '3d639a')][layer]
      for (let i = 0; i < length; i++) {
        const fraction = 1 - i / length
        const y = Math.floor(
          base - (35 + 8 * layer) * fraction + Math.cos(i * 0.042 + layer) * fraction * 6
        )
        rect(xx(i), y, 1, Math.ceil(base - y) + 1, col)
        if (r(2) === 1)
          pine(xx(i), y, Math.floor((r(18 + layer * 15) + 6) * fraction) + 1, col, tip, side)
      }
      for (let j = 0; j < 50; j++) rect(xx(r(length * 0.96)), base + r(6), r(13), 1, col)
    }
    const near = tone('0c0e29', '192e55'),
      highlight = tone('211d54', '275084')
    const len = W * (mobile ? 0.37 : 0.32)
    for (let i = 0; i < len; i++) {
      const y = Math.floor(H * (0.83 + (0.17 * i) / len + 0.012 * Math.sin(i * 0.09)) + r(3))
      rect(xx(i), y, 1, H - y, near)
      if (i < len * 0.81) {
        for (let j = 0; j < 3; j++) rect(xx(i), y - r(9), 2, 3, rand() < 0.5 ? highlight : near)
        if (r(3) === 0) rect(xx(i), y - r(12), 2, 2, tone('504495', '407ab0'))
      }
    }
    for (const [x, h] of [
      [0.21, 0.115],
      [0.16, 0.2],
      [0.117, 0.157],
      [0.082, 0.288],
      [0.039, 0.395],
      [0.006, 0.26],
    ]) {
      pine(
        xx(Math.round(x * W)),
        Math.floor(H * (0.89 + 0.29 * x)),
        Math.floor(H * (h + rand() * 0.04) * (mobile ? 0.73 : 1)),
        near,
        highlight,
        side
      )
    }
    for (let j = 0; j < 34; j++) {
      const x = r(len * 0.9),
        y = Math.floor(H * (0.81 + (0.14 * x) / len) + r(34))
      if (y > H - 1) continue
      const color = rand() > 0.45 ? tone('8a67ed', '70b4cd') : tone('e975bc', 'ff9682')
      rect(xx(x), y, 1, 3, highlight)
      rect(xx(x), y, 2, 1, color)
      if (j % 5 === 0) rect(xx(x), y - 1, 1, 1, 'faf5ac')
    }
  }
  save('valley' + (mobile ? '-mobile' : '') + (day ? '-day' : ''))
}
for (const small of [true, false]) for (const light of [true, false]) valley(small, light)
const hero = [
  '................',
  '...llll..llll...',
  '..lpppplllpppl..',
  '.lppppppppppppl.',
  '.lppkkppppppaap.',
  '.lppkkppppppaap.',
  'lpkkkkkkpppppppp',
  'ppkkkkkkppwwpppp',
  'ppppkkppppwwpppp',
  'ppppkkpppppppppp',
  'ppppppddddpppppp',
  'pppppd....dppppp',
  '.pppd......dppp.',
  '.ddd........ddd.',
]
const pal = { k: '211847', l: 'd9cdff', p: '9277ff', a: 'ffdb56', w: 'fffaff', d: '6048b0' }
for (const [name, size, ratio] of [
  ['icon-192', 192, 0.82],
  ['icon-512', 512, 0.82],
  ['apple-touch-icon', 180, 0.8],
  ['maskable', 512, 0.63],
]) {
  const { rect, save } = paint(size, size)
  rect(0, 0, size, size, '272053')
  const unit = (size * ratio) / 16
  hero.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (pal[c]) rect(size / 2 + (x - 8) * unit, size / 2 + (y - 7) * unit, unit, unit, pal[c])
    })
  )
  save(name)
}
