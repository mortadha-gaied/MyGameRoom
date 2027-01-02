import type { Direction, Kick } from './engine'
export const targets: Record<Direction, [number, number]> = {
  tl: [176, 337],
  tr: [824, 337],
  center: [500, 430],
  bl: [176, 501],
  br: [824, 501],
}
export const strike = 1420,
  arrival = 1930,
  duration = 3420
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (v: number) => v * v * (3 - 2 * v)
const ease = (a: number, b: number, x: number) => smooth(clamp((x - a) / (b - a)))
const joints = [
  'upper',
  'head',
  'larm',
  'lwrist',
  'rarm',
  'rwrist',
  'lthigh',
  'lshin',
  'rthigh',
  'rshin',
]
// Time, hip position, scale, whole-body roll, then the ten articulated joint angles.
// Left and right limbs are drawn in their own mirrored coordinate systems.
function sample(keys: number[][], time: number) {
  const i = keys.findIndex((row) => row[0] >= time)
  if (i < 1) return keys[i < 0 ? keys.length - 1 : i]
  const a = keys[i - 1],
    b = keys[i],
    factor = ease(a[0], b[0], time)
  return b.map((v, j) => mix(a[j], v, factor))
}
function rig(group: SVGGElement) {
  const bones = joints.map((name) => group.querySelector('[data-joint="' + name + '"]')!)
  return (pose: number[]) => {
    const [, x, y, scale, roll] = pose
    group.setAttribute(
      'transform',
      'translate(' + x + ' ' + y + ') rotate(' + roll + ') scale(' + scale + ')'
    )
    bones.forEach((node, j) => node.setAttribute('transform', 'rotate(' + pose[j + 5] + ')'))
  }
}
function run(k: Kick) {
  const side = Math.sign(targets[k.shot][0] - 500)
  return [
    [0, 304, 852, 1.42, 0, 3, 6, -13, 8, -15, 7, -6, 2, -9, 4],
    [260, 274, 868, 1.45, 0, 0, 10, -24, 16, -9, -6, 2, 8, -14, 9],
    [490, 250, 872, 1.46, 0, 7, -6, -8, -14, -25, 13, -8, 2, -7, 0],
    [650, 265, 872, 1.44, 1, 10, 2, -26, -36, 4, 45, -2, 12, 16, -51],
    [820, 298, 836, 1.42, 0, 13, -3, -45, 12, 21, -52, 2, -36, -16, 28],
    [1000, 343, 820, 1.36, 1, 10, -7, 12, -50, -56, 21, 17, 8, 14, -49],
    [1180, 392, 782, 1.29, 0, 12, -7, -60, 7, 10, -53, 2, -29, -7, 17],
    [1320, 454, 753, 1.22, 0, -9, 7, -88, 20, -36, 36, 1, 10, -21, -60],
    [strike, 477, 740, 1.18, 0, -15, 8, -76, 24, -41, 22, -10, 8, 9, -20 - side * 9],
    [1570, 491, 731, 1.16, -7, -14, 8, -48, 24, -70, -19, -10, 3, 30, 40 - side * 20],
    [1840, 499, 731, 1.14, 0, 3, -3, -34, 14, -29, 15, -14, 6, -11, 7],
    ...(k.goal
      ? [
          [2240, 476, 716, 1.15, -4, -4, 3, -96, 14, -105, -16, -7, 3, 10, -26],
          [2620, 442, 721, 1.21, -7, 3, -4, -142, -22, -130, -34, 0, -14, -25, 22],
          [2860, 422, 670, 1.26, -2, 3, -4, -162, 18, -153, 7, 3, -35, -21, -5],
          [3250, 420, 720, 1.23, 0, 0, -6, -110, -28, -114, -24, -13, 7, -10, 9],
        ]
      : [
          [2360, 485, 741, 1.14, 2, 1, -8, -104, -85, -104, -85, -10, 2, -8, 8],
          [3050, 479, 758, 1.16, -2, 4, 9, -13, 5, -11, 8, -10, 8, -10, 7],
        ]),
  ]
}
function defend(k: Kick) {
  const [tx, ty] = targets[k.dive],
    sign = Math.sign(tx - 500),
    high = ty < 400
  const angle = sign * (high ? 68 : 95)
  const air = [
    arrival,
    500 + sign * (high ? 196 : 189),
    high ? 388 : 489,
    1,
    angle,
    0,
    0,
    -191,
    0,
    -191,
    0,
    6,
    -23,
    -10,
    18,
  ]
  const middle = [arrival, 500, 460, 1, 0, 0, 0, -37, 119, -37, 119, -27, 11, -27, 11]
  const impact = sign ? air : middle
  return [
    [0, 500, 456, 1, 0, 0, 0, -40, -9, -40, -9, -21, 10, -21, 10],
    [500, 524, 462, 1, 0, 5, -4, -57, -12, -44, -12, -28, 11, -20, 15],
    [1050, 474, 462, 1, 0, -5, 4, -44, -12, -56, -10, -20, 15, -28, 11],
    [1390, 500, 470, 1, 0, 0, 0, -35, -25, -35, -25, -36, 12, -36, 12],
    [
      1560,
      500 + sign * 45,
      457,
      1,
      sign * 19,
      sign * 11,
      -sign * 12,
      -73,
      -21,
      -73,
      -21,
      -30,
      18,
      -30,
      18,
    ],
    impact,
    ...(sign
      ? [
          [2230, 500 + sign * 200, 534, 1, sign * 92, 3, 0, -138, -27, -113, -18, 14, -11, -14, 14],
          [
            2450,
            500 + sign * 212,
            524,
            1,
            sign * 73,
            -sign * 20,
            2,
            -43,
            14,
            -46,
            -19,
            22,
            -24,
            -20,
            38,
          ],
        ]
      : [[2350, ...middle.slice(1)]]),
    k.goal
      ? [3000, 500 + sign * 195, 474, 1, 0, sign * 9, -8, -13, 3, -18, 8, -35, 25, -36, 26]
      : [2920, 500 + sign * 195, 445, 1, 0, 0, -3, -128, -33, -128, -33, -16, 8, -16, 8],
    [
      3330,
      500 + sign * 195,
      456,
      1,
      0,
      0,
      3,
      k.goal ? -11 : -96,
      -37,
      k.goal ? -11 : -96,
      -37,
      -12,
      3,
      -12,
      3,
    ],
  ]
}
export function animate(frame: HTMLDivElement, k: Kick | null, shooting: boolean, still: boolean) {
  const get = (cls: string) => frame.querySelector<SVGGElement>('.pd-' + cls)!
  const field = rig(get('kicker')),
    keeper = rig(get('keeper'))
  const ball = get('ball'),
    net = get('mesh'),
    shade = get('ball-shadow'),
    fieldShadow = get('run-shadow'),
    keepShadow = get('keep-shadow')
  const trail = get('trail'),
    burst = get('burst')
  const striker = k ? run(k) : [],
    goalie = k ? defend(k) : []
  const [dx, dy] = targets[k?.shot || 'center']
  const shadow = (node: SVGElement, x: number, y: number, s: number) =>
    node.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + s + ')')
  function paint(ms: number) {
    const sway = Math.sin(ms / 480),
      step = Math.sin(ms / 360)
    const a = k
      ? sample(striker, ms)
      : [
          0,
          304,
          852 + 2 * step,
          1.42,
          0,
          3 + step,
          6 * sway,
          -13 + step * 3,
          8,
          -15 - step * 3,
          7,
          -6,
          2,
          -9,
          4,
        ]
    const b = k
      ? sample(goalie, ms)
      : [
          0,
          500 + 20 * sway,
          456 + 4 * step,
          1,
          0,
          4 * sway,
          -4 * sway,
          -40 + 6 * step,
          -9,
          -40 - 6 * step,
          -9,
          -21 - 6 * sway,
          10,
          -21 + 6 * sway,
          10,
        ]
    field(a)
    keeper(b)
    shadow(
      fieldShadow,
      a[1],
      Math.min(1021, a[2] + 100 * a[3] + (k?.goal && ms > 2450 ? Math.max(0, 720 - a[2]) : 0)),
      a[3]
    )
    shadow(keepShadow, b[1], 558, 1 + Math.abs(b[4]) / 90)
    const flight = k ? clamp((ms - strike) / (arrival - strike)) : 0
    const path = 1 - (1 - flight) ** 1.32
    const rebound = k ? clamp((ms - arrival) / 730) : 0
    const bounce = Math.abs(Math.sin(rebound * Math.PI * 2.3)) * (1 - rebound)
    const landing = k?.goal ? 538 : 689
    const bx = mix(500, dx, path) + (k?.goal ? -20 : -123) * Math.sign(dx - 500 || 1) * rebound
    const by =
      mix(857, dy, path) -
      Math.sin(Math.PI * flight) * (dy > 450 ? 35 : 81) +
      (landing - dy) * rebound ** 1.55 -
      bounce * (k?.goal ? 36 : 74)
    const size = mix(1, 0.53, path) + (k && !k.goal ? 0.28 * rebound : 0)
    shadow(shade, bx, mix(880, 552, path) + (landing - 538) * rebound, size)
    ball.setAttribute(
      'transform',
      'translate(' +
        bx +
        ' ' +
        by +
        ') scale(' +
        size +
        ') rotate(' +
        (flight * 590 + rebound * 230) +
        ')'
    )
    if (k && !still) {
      const angle = (Math.atan2(dx - 500, 857 - dy) * 180) / Math.PI
      trail.setAttribute(
        'transform',
        'translate(' + bx + ' ' + by + ') rotate(' + angle + ') scale(' + size + ')'
      )
      trail.setAttribute('opacity', String(Math.sin(Math.PI * flight)))
      const flash = clamp((ms - arrival) / 290)
      shadow(burst, dx, dy, 0.27 + flash)
      burst.setAttribute('opacity', String(Math.sin(Math.PI * flash)))
    } else {
      trail.setAttribute('opacity', '0')
      burst.setAttribute('opacity', '0')
    }
    const pull = k?.goal ? Math.sin(rebound * 14) * (1 - rebound) ** 3 : 0
    net.setAttribute(
      'transform',
      'translate(' +
        (500 + pull * (dx - 500) * 0.07) +
        ' ' +
        (416 + pull * (dy - 416) * 0.12) +
        ') scale(' +
        (1 + 0.068 * pull) +
        ') translate(-500 -416)'
    )
    const start = shooting ? 1 : 1.054
    const follow = k ? ease(1050, arrival, ms) : 0
    const cheer = k ? ease(2150, 2900, ms) : 0
    const zoom = mix(
      mix(start, 1, k ? ease(0, 550, ms) : 0) + follow * 0.12,
      k?.goal ? 1.45 : 1.85,
      cheer
    )
    const pan = -(dx - 500) * follow * 0.26 * (1 - cheer) + cheer * (500 - (k?.goal ? a[1] : b[1]))
    const up =
      (!shooting ? -12 : 0) * (1 - (k ? ease(0, 450, ms) : 0)) +
      mix(75 * follow, k?.goal ? -231 : 110, cheer)
    frame.style.transform = 'translate(' + pan / 10 + '%,' + up / 10.4 + '%) scale(' + zoom + ')'
  }
  let raf = 0,
    last = 0
  const start = performance.now()
  function tick(now: number) {
    if (now - last >= (k ? 14 : 31) || !last) {
      paint(now - start)
      last = now
    }
    if (!k || now - start < duration) raf = requestAnimationFrame(tick)
  }
  if (still) paint(k ? arrival : 0)
  else tick(start)
  return () => cancelAnimationFrame(raf)
}
