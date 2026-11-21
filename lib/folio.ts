// The scholar's folio (public/landing/about-study.webp, 1586×992): the right
// leaf of the open book turns over the spread, and the olive sprig in the
// window sways in gusts. Context-agnostic, so it runs in a Web Worker on
// transferred OffscreenCanvases (normal path) or on the main thread.
//
// Ported from the approved "scholar's folio · hover study" demo; tune there
// first. Coordinates are in source-image pixels.

export const FOLIO_SRC = "/landing/about-study.webp"
export const FOLIO_W = 1586
export const FOLIO_H = 992
// The olive window: a small canvas pinned to the painting's top-left corner.
export const OLIVE_W = 392
export const OLIVE_H = 336
export const TURN_MS = 1670

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D
type Pt = [number, number]
type Schedule = (tick: (now: number) => void) => void

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (t: number) => t * t * (3 - 2 * t)
const makeCanvas = (w: number, h: number) => new OffscreenCanvas(w, h)

// Edges traced on the painted leaf. u runs outward from the binding, v toward the reader.
const EDGES: Pt[][] = [
  [[585, 465], [565, 444], [533, 431], [495, 423], [451, 421], [411, 424], [367, 437], [325, 451], [279, 463], [239, 469], [205, 471]],
  [[759, 742], [734, 724], [695, 707], [649, 701], [605, 705], [562, 716], [518, 733], [474, 747], [425, 762], [381, 771], [340, 773]],
  [[585, 465], [607, 450], [638, 434], [671, 423], [706, 417], [743, 413], [781, 411], [813, 408], [843, 406], [872, 405], [897, 406]],
  [[759, 742], [786, 720], [820, 704], [857, 694], [892, 687], [932, 685], [968, 684], [1006, 683], [1044, 682], [1079, 677], [1106, 670]],
]
function edge(points: Pt[], u: number): Pt {
  const at = u * (points.length - 1)
  const i = Math.min(Math.floor(at), points.length - 2)
  return [mix(points[i][0], points[i + 1][0], at - i), mix(points[i][1], points[i + 1][1], at - i)]
}
function onPage(right: boolean, u: number, v: number): Pt {
  const top = edge(EDGES[right ? 2 : 0], u)
  const front = edge(EDGES[right ? 3 : 1], u)
  const bow = Math.sin(Math.PI * v)
  return [mix(top[0], front[0], v) - 3 * bow, mix(top[1], front[1], v) + 2 * bow]
}

const COLS = 40
const ROWS = 20
const TW = 512
const TH = 400

// The three olive twigs pivot at their forks.
const TWIGS = [
  { root: [151, 72] as Pt, strength: 0.054, delay: 0.08 },
  { root: [179, 79] as Pt, strength: 0.067, delay: 0.2 },
  { root: [95, 71] as Pt, strength: -0.045, delay: 0 },
]
// Twig, attachment point, tip, traced outline; the first shapes are fine stems
// drawn behind the overlapping blades.
type Drawing = [number, Pt, Pt, Pt[], boolean?]
const DRAWINGS: Drawing[] = [
  [0, [151, 72], [251, 96], [[151, 70], [172, 69], [194, 74], [216, 73], [228, 68], [230, 71], [218, 77], [231, 85], [251, 96], [250, 99], [229, 89], [211, 80], [191, 78], [172, 73], [151, 74]], true],
  [1, [179, 79], [239, 142], [[178, 78], [186, 87], [196, 99], [213, 108], [228, 120], [241, 139], [239, 143], [225, 123], [211, 111], [194, 103], [184, 90]], true],
  [2, [95, 71], [75, 80], [[95, 69], [96, 72], [85, 76], [74, 82], [73, 80], [83, 74]], true],
  [0, [222, 71], [305, 35], [[221, 73], [228, 66], [240, 56], [252, 49], [270, 42], [290, 37], [305, 34], [302, 42], [291, 51], [276, 61], [258, 68], [242, 72], [230, 73]]],
  [0, [244, 87], [316, 66], [[239, 86], [250, 78], [265, 71], [286, 65], [302, 64], [315, 66], [309, 70], [301, 77], [288, 84], [272, 89], [256, 90]]],
  [0, [248, 97], [338, 133], [[246, 97], [259, 101], [276, 107], [295, 111], [313, 116], [325, 124], [339, 132], [328, 133], [313, 136], [297, 134], [281, 129], [266, 120], [256, 110]]],
  [1, [208, 87], [245, 126], [[208, 85], [215, 89], [227, 94], [236, 102], [240, 113], [246, 125], [242, 127], [232, 120], [221, 113], [213, 103]]],
  [1, [239, 137], [252, 194], [[239, 136], [246, 141], [251, 150], [255, 162], [256, 174], [253, 183], [252, 195], [245, 188], [238, 180], [234, 171], [234, 155]]],
  [1, [212, 113], [194, 162], [[211, 112], [215, 118], [215, 128], [212, 140], [206, 148], [197, 158], [192, 163], [193, 148], [197, 133], [203, 121]]],
  [1, [184, 101], [172, 178], [[183, 99], [187, 107], [191, 122], [189, 137], [183, 151], [176, 167], [171, 179], [168, 162], [169, 144], [172, 128], [178, 112]]],
  [1, [168, 131], [141, 180], [[168, 130], [167, 143], [161, 156], [153, 167], [145, 175], [140, 181], [141, 164], [148, 150], [157, 139]]],
  [2, [91, 76], [24, 105], [[92, 75], [83, 82], [72, 88], [60, 97], [49, 103], [37, 105], [24, 104], [33, 95], [45, 85], [60, 80], [75, 78]]],
]

function coverage(poly: Pt[], x: number, y: number) {
  let inside = false
  let d2 = 1e4
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
    const q = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
    d2 = Math.min(d2, (x - ax - dx * q) ** 2 + (y - ay - dy * q) ** 2)
  }
  return smooth(clamp(0.5 + ((inside ? 1 : -1) * Math.sqrt(d2)) / 1.8))
}

// Asymmetric gusts separated by lulls. Sampling the same pressure at different
// delays gives the boughs and the lighter leaf tips different response times.
const GUSTS = [[0.45, 2.8, 0.86], [3.2, 1.5, 0.3], [5.7, 4.1, 1], [8.3, 1.8, 0.34], [11.5, 2.9, 0.69], [14.4, 1.8, 0.4]]
function pressure(t: number) {
  const period = 17.3
  t = ((t % period) + period) % period
  let f = 0
  for (const [start, length, strength] of GUSTS) {
    const q = (t - start) / length
    if (q >= 0 && q < 1) f += strength * (q < 0.3 ? smooth(q / 0.3) : 1 - smooth((q - 0.3) / 0.7))
  }
  return f
}

type MeshSource = { u: number; v: number; r: Pt; l: Pt }
type Vertex = { x: number; y: number; h: number; u: number; v: number; z: number; light: number }
type Layer = { twig: number; base: Pt; tip: Pt; stem: boolean; x: number; y: number; w: number; h: number; rgba: Uint8ClampedArray; axis: number }

/**
 * @param image the full painting (1586×992), as a bitmap or decoded <img>
 * @param page  canvas over the whole painting (sized by `resize`)
 * @param olive OLIVE_W×OLIVE_H canvas over the painting's top-left corner
 * @param onTurned called when a turn settles, with the resting position (0 | 1)
 */
export function createFolio(
  image: CanvasImageSource,
  page: HTMLCanvasElement | OffscreenCanvas,
  olive: HTMLCanvasElement | OffscreenCanvas,
  schedule: Schedule,
  onTurned: (position: number) => void = () => {},
) {
  const ctx = page.getContext("2d") as Ctx2D
  const oliveCtx = olive.getContext("2d") as Ctx2D

  // ── Paper: both leaves resampled from the painting into flat textures ─────
  const source = makeCanvas(FOLIO_W, FOLIO_H).getContext("2d", { willReadFrequently: true })!
  source.drawImage(image, 0, 0, FOLIO_W, FOLIO_H)
  const data = source.getImageData(0, 0, FOLIO_W, FOLIO_H).data
  const sample = (x: number, y: number, k: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), f = x - ix, g = y - iy, j = (iy * FOLIO_W + ix) * 4 + k
    return mix(mix(data[j], data[j + 4], f), mix(data[j + FOLIO_W * 4], data[j + FOLIO_W * 4 + 4], f), g)
  }
  const tex = [false, true].map((right) => {
    const out = new Uint8ClampedArray(TW * TH * 4)
    for (let x = 0; x < TW; x++) {
      const u = x / (TW - 1), a = edge(EDGES[right ? 2 : 0], u), b = edge(EDGES[right ? 3 : 1], u)
      for (let y = 0; y < TH; y++) {
        const v = y / (TH - 1), bow = Math.sin(Math.PI * v)
        const sx = mix(a[0], b[0], v) - 3 * bow, sy = mix(a[1], b[1], v) + 2 * bow, i = (y * TW + x) * 4
        for (let k = 0; k < 3; k++) out[i + k] = sample(sx, sy, k)
        out[i + 3] = 255
      }
    }
    return out
  })
  const meshSource: MeshSource[][] = Array.from({ length: ROWS + 1 }, (_, j) =>
    Array.from({ length: COLS + 1 }, (_, i) => {
      const u = i / COLS, v = j / ROWS
      return { u, v, r: onPage(true, u, v), l: onPage(false, u, v) }
    }),
  )

  // ── Olive sprig: cut each leaf out of the painting, fill what it uncovers ──
  const originalPixels = data // the olive window is the painting's top-left corner, 1:1
  const at0 = (x: number, y: number) => (y * FOLIO_W + x) * 4
  const leafFrame = new ImageData(OLIVE_W, OLIVE_H)
  const clean = new Uint8ClampedArray(leafFrame.data.length)
  const occupied = new Float32Array(OLIVE_W * OLIVE_H)
  const layers: Layer[] = []
  for (const [twig, base, tip, outline, stem] of DRAWINGS) {
    const xs = outline.map((p) => p[0]), ys = outline.map((p) => p[1])
    const x = Math.min(...xs) - 2, y = Math.min(...ys) - 2, w = Math.max(...xs) - x + 3, h = Math.max(...ys) - y + 3
    const rgba = new Uint8ClampedArray(w * h * 4)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const at = (y + j) * OLIVE_W + x + i, dst = (j * w + i) * 4, alpha = coverage(outline, x + i, y + j)
      occupied[at] = Math.max(occupied[at], alpha)
      const srcAt = at0(x + i, y + j)
      for (let c = 0; c < 3; c++) rgba[dst + c] = originalPixels[srcAt + c] * alpha
      rgba[dst + 3] = 255 * alpha
    }
    layers.push({ twig, base, tip, stem: !!stem, x, y, w, h, rgba, axis: Math.atan2(tip[1] - base[1], tip[0] - base[0]) })
  }
  // Fill just the slivers revealed by a turning leaf with nearby background pigment.
  const directions = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)])
  const excluded = occupied.slice()
  for (let y = 4; y < OLIVE_H - 4; y++) for (let x = 4; x < OLIVE_W - 4; x++) {
    const at = y * OLIVE_W + x
    if (occupied[at] < 0.03) continue
    for (let j = -3; j <= 3; j++) excluded.fill(1, at + j * OLIVE_W - 3, at + j * OLIVE_W + 4)
  }
  for (let y = 0; y < OLIVE_H; y++) for (let x = 0; x < OLIVE_W; x++) {
    const at = y * OLIVE_W + x
    if (!occupied[at]) continue
    const sum = [0, 0, 0]
    let weights = 0
    for (const [dx, dy] of directions) {
      for (let r = 2; r < 92; r += 2) {
        const a = Math.round(x + dx * r), b = Math.round(y + dy * r)
        if (a < 0 || a >= OLIVE_W || b < 0 || b >= OLIVE_H) break
        if (excluded[b * OLIVE_W + a] > 0.001) continue
        const weight = 1 / (r * r)
        weights += weight
        const donor = at0(a, b)
        for (let c = 0; c < 3; c++) sum[c] += originalPixels[donor + c] * weight
        break
      }
    }
    const srcAt = at0(x, y)
    for (let c = 0; c < 3; c++) clean[at * 4 + c] = weights ? sum[c] / weights : originalPixels[srcAt + c]
    clean[at * 4 + 3] = 255 * occupied[at]
  }

  function paintLeaves(t: number) {
    const out = leafFrame.data
    out.set(clean)
    for (let id = 0; id < layers.length; id++) {
      const s = layers[id], branch = TWIGS[s.twig], time = t - branch.delay, wind = pressure(time)
      const rootAngle = branch.strength * (0.62 * wind + 0.38 * pressure(time - 0.27) - 0.22 * pressure(time - 0.85))
      const cs = Math.cos(rootAngle), sn = Math.sin(rootAngle), bx = s.base[0] - branch.root[0], by = s.base[1] - branch.root[1]
      const pivotX = branch.root[0] + cs * bx - sn * by, pivotY = branch.root[1] + sn * bx + cs * by
      const delayed = time - 0.14 - (id % 4) * 0.065, force = pressure(delayed)
      const response = s.stem ? 0 : (force - 0.49 * pressure(delayed - 0.42)) * (0.11 + 0.045 * (id % 3)) * Math.cos(s.axis - 0.6)
      const angle = rootAngle + response
      // Mild foreshortening when a leaf rolls about its midrib, preserving its length.
      const width = s.stem ? 1 : Math.cos(force * (0.25 + 0.1 * (id % 4)))
      const a = Math.cos(s.axis), b = Math.sin(s.axis), c = Math.cos(s.axis + angle), d = Math.sin(s.axis + angle)
      const xx = c * a + d * b * width, xy = c * b - d * a * width, yx = d * a - c * b * width, yy = d * b + c * a * width
      const corners: Pt[] = [[s.x, s.y], [s.x + s.w, s.y], [s.x, s.y + s.h], [s.x + s.w, s.y + s.h]]
      const px = corners.map(([x, y]) => pivotX + xx * (x - s.base[0]) + xy * (y - s.base[1]))
      const py = corners.map(([x, y]) => pivotY + yx * (x - s.base[0]) + yy * (y - s.base[1]))
      const left = Math.max(0, Math.floor(Math.min(...px))), right = Math.min(OLIVE_W - 1, Math.ceil(Math.max(...px)))
      const top = Math.max(0, Math.floor(Math.min(...py))), bottom = Math.min(OLIVE_H - 1, Math.ceil(Math.max(...py)))
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const dx = x - pivotX, dy = y - pivotY
          const u = s.base[0] - s.x + (yy * dx - xy * dy) / width, v = s.base[1] - s.y + (-yx * dx + xx * dy) / width
          if (u < 0 || v < 0 || u >= s.w - 1 || v >= s.h - 1) continue
          const i = Math.floor(u), j = Math.floor(v), ix = u - i, iy = v - j, k = (j * s.w + i) * 4
          const read = (ch: number) =>
            mix(mix(s.rgba[k + ch], s.rgba[k + 4 + ch], ix), mix(s.rgba[k + s.w * 4 + ch], s.rgba[k + s.w * 4 + 4 + ch], ix), iy)
          const alpha = read(3) / 255
          if (alpha < 0.002) continue
          const dst = (y * OLIVE_W + x) * 4, under = (out[dst + 3] / 255) * (1 - alpha), opacity = alpha + under
          for (let ch = 0; ch < 3; ch++) out[dst + ch] = (read(ch) + under * out[dst + ch]) / opacity
          out[dst + 3] = opacity * 255
        }
      }
    }
    oliveCtx.putImageData(leafFrame, 0, 0)
  }

  // ── Page turn ─────────────────────────────────────────────────────────────
  let scale = 1, x0 = 0, y0 = 0
  let patch: OffscreenCanvas, patchCtx: OffscreenCanvasRenderingContext2D
  let pixels: ImageData, depth: Float32Array, spread: OffscreenCanvas | null = null

  function pose(p: number): Vertex[][] {
    const envelope = Math.sin(Math.PI * p)
    return meshSource.map((row) => {
      let dx = 0, dy = 0, h = 0
      return row.map((s, i) => {
        // A gust travels diagonally inward. The free corner leads and the binding stays fixed.
        const phase = clamp(p + envelope * (0.25 * s.u + 0.105 * (s.v - 0.5) - 0.105))
        const angle = Math.PI * phase, co = Math.cos(angle), sn = Math.sin(angle)
        if (i) {
          const prev = row[i - 1], rx = s.r[0] - prev.r[0], lx = s.l[0] - prev.l[0]
          dx += co * (co >= 0 ? rx : -lx)
          dy += co >= 0 ? co * (s.r[1] - prev.r[1]) : -co * (s.l[1] - prev.l[1])
          h += (rx - lx) * 0.5 * sn * 0.87
        }
        const spine = row[0].r
        const x = spine[0] + dx + 0.07 * h, y = spine[1] + dy - 0.91 * h
        return { x: x * scale - x0, y: y * scale - y0, h: h * scale, u: s.u, v: s.v, z: h + s.v * 120, light: 1 + sn * (co > 0 ? -0.15 : 0.095) }
      })
    })
  }
  // Rasterize both sides with the painted paper texture, keeping each leaf's ink and weave.
  function triangle(a: Vertex, b: Vertex, c: Vertex, material: number, force: boolean) {
    const det = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)
    if (Math.abs(det) < 0.001) return
    const texture = tex[force ? material : 1]
    const minX = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x) - 0.5)), maxX = Math.min(patch.width - 1, Math.floor(Math.max(a.x, b.x, c.x) - 0.5))
    const minY = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y) - 0.5)), maxY = Math.min(patch.height - 1, Math.floor(Math.max(a.y, b.y, c.y) - 0.5))
    const bx = (c.y - a.y) / det, by = (a.x - c.x) / det, cx = (a.y - b.y) / det, cy = (b.x - a.x) / det
    const out = pixels.data
    for (let y = minY; y <= maxY; y++) {
      let s = bx * (minX + 0.5 - a.x) + by * (y + 0.5 - a.y), t = cx * (minX + 0.5 - a.x) + cy * (y + 0.5 - a.y)
      for (let x = minX; x <= maxX; x++, s += bx, t += cx) {
        if (s < -0.00001 || t < -0.00001 || s + t > 1.00001) continue
        const at = y * patch.width + x, z = a.z + s * (b.z - a.z) + t * (c.z - a.z)
        if (z < depth[at]) continue
        depth[at] = z
        const u = clamp(a.u + s * (b.u - a.u) + t * (c.u - a.u)), v = clamp(a.v + s * (b.v - a.v) + t * (c.v - a.v))
        const tx = u * (TW - 1), ty = v * (TH - 1)
        const ix = Math.min(TW - 2, Math.floor(tx)), iy = Math.min(TH - 2, Math.floor(ty)), f = tx - ix, g = ty - iy
        const k = (iy * TW + ix) * 4, idx = at * 4, light = a.light + s * (b.light - a.light) + t * (c.light - a.light)
        for (let ch = 0; ch < 3; ch++) {
          const q = k + ch
          out[idx + ch] = mix(mix(texture[q], texture[q + 4], f), mix(texture[q + TW * 4], texture[q + TW * 4 + 4], f), g) * light
        }
        out[idx + 3] = 255
      }
    }
  }
  function drawSheet(mesh: Vertex[][], material = 1, force = false) {
    pixels.data.fill(0)
    depth.fill(-Infinity)
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
      const a = mesh[j][i], b = mesh[j][i + 1], c = mesh[j + 1][i], d = mesh[j + 1][i + 1]
      triangle(a, b, c, material, force)
      triangle(b, d, c, material, force)
    }
    patchCtx.putImageData(pixels, 0, 0)
    return patch
  }
  function castShadow(mesh: Vertex[][], p: number) {
    const strength = Math.sin(Math.PI * p)
    if (strength < 0.005) return
    const outline = [
      ...mesh[0],
      ...mesh.slice(1).map((row) => row[COLS]),
      ...mesh[ROWS].slice(0, -1).reverse(),
      ...mesh.slice(1, -1).reverse().map((row) => row[0]),
    ]
    ctx.save()
    ctx.translate(x0, y0)
    ctx.filter = `blur(${(3 + 11 * strength) * scale}px)`
    ctx.fillStyle = `rgba(64,36,15,${0.21 + 0.08 * strength})`
    ctx.beginPath()
    outline.forEach((q, i) => {
      const x = q.x + 0.36 * q.h, y = q.y + 1.0 * q.h
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    })
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
  function render(p: number) {
    ctx.clearRect(0, 0, page.width, page.height)
    if (!p || !spread) return
    ctx.drawImage(spread, x0, y0)
    const mesh = pose(p)
    castShadow(mesh, p)
    ctx.drawImage(drawSheet(mesh), x0, y0)
  }

  // ── Timing ────────────────────────────────────────────────────────────────
  let position = 0, from = 0, to = 0, startTime = 0, turning = false
  let breezeOn = false, breezeScheduled = false, windTime = 0, lastPaint: number | null = null

  function tick(now: number) {
    if (turning) {
      if (!startTime) startTime = now
      const t = clamp((now - startTime) / TURN_MS)
      position = mix(from, to, smooth(t))
      render(position)
      if (t >= 1) {
        turning = false
        onTurned(to)
      }
    }
    if (breezeOn && (lastPaint === null || now - lastPaint >= 1000 / 30 - 1)) {
      if (lastPaint !== null) windTime += Math.min(0.12, (now - lastPaint) / 1000)
      lastPaint = now
      paintLeaves(windTime)
    }
    breezeScheduled = false
    if (turning || breezeOn) kick()
  }
  function kick() {
    if (breezeScheduled) return
    breezeScheduled = true
    schedule(tick)
  }

  paintLeaves(0)

  return {
    /** Size the page canvas to the rendered width (device px, capped). */
    resize(width: number) {
      width = Math.max(160, Math.min(1280, Math.round(width)))
      if (page.width === width && spread) return
      scale = width / FOLIO_W
      page.width = width
      page.height = Math.round(FOLIO_H * scale)
      x0 = Math.floor(188 * scale)
      y0 = Math.floor(65 * scale)
      patch = makeCanvas(Math.ceil(945 * scale), Math.ceil(725 * scale))
      patchCtx = patch.getContext("2d")!
      pixels = patchCtx.createImageData(patch.width, patch.height)
      depth = new Float32Array(patch.width * patch.height)
      spread = makeCanvas(patch.width, patch.height)
      spread.getContext("2d")!.drawImage(drawSheet(pose(0), 0, true), 0, 0)
      render(position)
    },
    /** Turn to `target` (default: the other side). Ignored mid-turn. */
    turn(target?: number, instant = false) {
      if (turning) return
      const next = target ?? (position < 0.5 ? 1 : 0)
      if (next === position) return
      from = position
      to = next
      if (instant) {
        position = to
        render(position)
        onTurned(to)
        return
      }
      turning = true
      startTime = 0
      kick()
    },
    setBreeze(on: boolean) {
      breezeOn = on
      if (!on) lastPaint = null
      else kick()
    },
  }
}
