// Dusk river renderers for the landing "Selected work" panorama
// (public/landing/dusk-river.webp, 2100×749). Both work in normalised image
// coordinates on small canvases that are stretched over the painting:
//
//  • createLighting(w, h)(progress) — the sun sliding down to the horizon as
//    `progress` goes 0 → 1: warm haze, halo, disk clipped by the tree line,
//    its trail on the water, and the cool night wash that follows.
//  • createWind(w, h, pixels)(ambientSeconds, progress) — gusts bending the
//    cypress and reeds, clouds drifting in long passes and wind-driven ripples
//    on the water. Elapsed time gives the idle breeze; `progress` adds scene
//    time on top (SCROLL_SPAN_SECONDS across the sunset), so scrolling scrubs
//    the whole scene — forward, backward or in big jumps — consistently. Only
//    the painted regions it touches get alpha, so it can sit over the img.
//
// Ported as-is from the approved desktop demo; tune numbers there first.

export const DUSK_RIVER_SRC = "/landing/dusk-river.webp"
export const DUSK_RIVER_RATIO = 2100 / 749
// Internal canvas size used by the demo — big enough to read, cheap enough to
// run the wind every other frame.
export const CANVAS_W = 860
export const CANVAS_H = 307
export const SCROLL_SPAN_SECONDS = 28

// The sun's centre in normalised image coordinates at a given sunset progress.
export const sunAt = (progress: number) => ({ x: 0.625 + 0.152 * progress, y: 0.235 + 0.192 * progress })

const clamp = (value: number) => Math.min(1, Math.max(0, value))

export function smooth(start: number, end: number, value: number) {
  const fraction = clamp((value - start) / (end - start))
  return fraction * fraction * (3 - 2 * fraction)
}

type Points = [number, number][]

function trace(points: Points, u: number) {
  for (let i = 1; i < points.length; i += 1) {
    const [x, y] = points[i]
    if (u <= x) {
      const [previousX, previousY] = points[i - 1]
      return previousY + ((y - previousY) * (u - previousX)) / (x - previousX)
    }
  }
  return points[points.length - 1][1]
}

// The horizon is traced only along the sun's path in the original painting.
const SKYLINE: Points = [[0.56, 0.374], [0.63, 0.388], [0.69, 0.393], [0.75, 0.384], [0.83, 0.37]]
function skyline(x: number) {
  for (let index = 1; index < SKYLINE.length; index += 1) {
    const [right, height] = SKYLINE[index]
    if (x <= right) {
      const [left, priorHeight] = SKYLINE[index - 1]
      return priorHeight + (height - priorHeight) * clamp((x - left) / (right - left))
    }
  }
  return SKYLINE[SKYLINE.length - 1][1]
}

const sunXAt = (progress: number) => sunAt(progress).x

export function createLighting(width: number, height: number) {
  const aspect = width / height
  const horizontal = new Float32Array(width)
  const silhouette = Float32Array.from({ length: width }, (_, x) => skyline(x / width))
  const pixels = new Uint8ClampedArray(width * height * 4)

  return (progress: number) => {
    const time = clamp(progress)
    const dusk = smooth(0.05, 1, time)
    const sunX = sunXAt(time)
    const sunY = sunAt(time).y
    const haze = 1 - 0.8 * smooth(0.66, 1, time)
    const afterglow = 1 - 0.95 * smooth(0.67, 1, time)
    const night = 0.03 + 0.26 * dusk
    for (let x = 0; x < width; x += 1) horizontal[x] = x / width - sunX

    for (let y = 0; y < height; y += 1) {
      const v = y / height
      const distanceY = v - sunY
      const water = v - 0.47
      const skyLevel = Math.exp(-((distanceY / 0.23) ** 2))
      const trailWidth = 0.011 + Math.max(0, water) * 0.15
      const ripples = 0.53 + 0.27 * Math.sin(v * 340 + time * 11) + 0.14 * Math.sin(v * 717 - time * 13)
      const trailStrength =
        water > 0 ? 0.25 * afterglow * ripples * smooth(0, 0.046, water) * (1 - smooth(0.12, 0.48, water)) : 0
      const shimmer = 0.006 * Math.sin(v * 111 + time * 8)

      for (let x = 0; x < width; x += 1) {
        const dx = horizontal[x]
        const sky = 1 - smooth(silhouette[x] - 0.002, silhouette[x] + 0.002, v)
        const angularX = dx * aspect
        const radiusSquared = angularX * angularX + distanceY * distanceY
        const disk =
          radiusSquared < 0.0009 ? (1 - smooth(0.0002, 0.00032, radiusSquared)) * sky * (0.89 - 0.18 * time) : 0

        const warmSky = 0.23 * haze * Math.exp(-((dx / 0.25) ** 2)) * skyLevel * sky
        const halo = radiusSquared < 0.079 ? 0.27 * haze * Math.exp(-radiusSquared / 0.0065) * sky : 0
        const antidisk = 1 - disk
        const reflection =
          trailStrength > 0 && Math.abs(dx) < 0.18
            ? trailStrength * Math.exp(-(((dx + shimmer) / trailWidth) ** 2))
            : 0

        const skyWeight = (warmSky + (1 - warmSky) * halo) * antidisk
        const reflectedWeight = reflection * (1 - skyWeight - disk)
        const coolWeight = night * (1 - skyWeight - disk - reflectedWeight)
        const alpha = coolWeight + skyWeight + disk + reflectedWeight
        const offset = (y * width + x) * 4
        pixels[offset] = (13 * coolWeight + 236 * skyWeight + 255 * disk + 247 * reflectedWeight) / alpha
        pixels[offset + 1] = (24 * coolWeight + 128 * skyWeight + 226 * disk + 161 * reflectedWeight) / alpha
        pixels[offset + 2] = (52 * coolWeight + 63 * skyWeight + 164 * disk + 73 * reflectedWeight) / alpha
        pixels[offset + 3] = 255 * alpha
      }
    }
    return pixels
  }
}

type Column = {
  reedTop: number
  frontTop: number
  frontRoot: number
  far: number
  near: number
  skyClearance: number
  delay: number
  tall: number
  crownBend: number
  reedBend: number
  waterEnergy: number
  aSin: number
  aCos: number
  bSin: number
  bCos: number
  cSin: number
  cCos: number
  u: number
}

export function createWind(width: number, height: number, image: Uint8ClampedArray) {
  const result = new Uint8ClampedArray(width * height * 4)
  const regions = new Uint8Array(width * height)
  const amplitudes = new Float32Array(width * height)
  const flex = new Float32Array(width * height)
  const scale = width / 820
  // Keep fine linen detail attached to the canvas. Only the underlying pigment travels.
  const pigment = new Float32Array(image.length)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4
      const left = x === 0 ? i : i - 4
      const right = x === width - 1 ? i : i + 4
      const up = y === 0 ? i : i - width * 4
      const down = y === height - 1 ? i : i + width * 4
      for (let c = 0; c < 3; c += 1) {
        pigment[i + c] = (4 * image[i + c] + image[left + c] + image[right + c] + image[up + c] + image[down + c]) / 8
      }
    }
  }

  // Trace the irregular waterline so waves fade before reaching rocks or reed roots.
  const farEdge: Points = [[0, 0.705], [0.05, 0.681], [0.1, 0.654], [0.16, 0.607], [0.2, 0.58],
    [0.25, 0.475], [0.45, 0.469], [0.72, 0.469], [0.78, 0.498], [0.89, 0.526], [1, 0.536]]
  const nearEdge: Points = [[0, 0.716], [0.045, 0.801], [0.1, 0.867], [0.15, 0.938], [0.18, 1.07],
    [0.74, 1.07], [0.82, 0.943], [0.89, 0.842], [0.96, 0.769], [1, 0.741]]

  // The two edges on each bank follow the blade tips and the planted stems.
  const leftTips: Points = [[0.066, 0.391], [0.116, 0.369], [0.17, 0.404], [0.211, 0.431], [0.247, 0.469]]
  const rightTips: Points = [[0.762, 0.476], [0.808, 0.439], [0.869, 0.429], [0.946, 0.396], [1, 0.384]]
  const frontLeftTips: Points = [[0, 0.728], [0.019, 0.729], [0.043, 0.751], [0.054, 0.81]]
  const frontLeftRoots: Points = [[0, 0.97], [0.019, 0.905], [0.043, 0.838], [0.054, 0.817]]
  const frontRightTips: Points = [[0.797, 0.946], [0.842, 0.878], [0.888, 0.824], [0.944, 0.795], [1, 0.735]]
  const frontRightRoots: Points = [[0.797, 0.988], [0.842, 0.963], [0.888, 0.925], [0.944, 0.963], [1, 1.015]]

  // Filter the same pressure signal through damped springs. Slender reeds react
  // promptly; tall stems and heavier crowns take longer to come back upright.
  const period = 36
  const samplesPerSecond = 60
  const length = period * samplesPerSecond
  // Gusts arrive with a short leading edge, hold, then decay downwind.
  // Leave a little residual breeze between fronts.
  const gust = (t: number, start: number, rise: number, hold: number, fall: number) =>
    smooth(start, start + rise, t) * (1 - smooth(start + rise + hold, start + rise + hold + fall, t))
  const pressure = Float32Array.from({ length }, (_, i) => {
    const t = i / samplesPerSecond
    const front =
      gust(t, 0.3, 1.25, 0.85, 2.1) + 0.54 * gust(t, 3.7, 0.85, 0.55, 1.8) +
      0.83 * gust(t, 10.8, 1.9, 1.25, 3.7) + 1.06 * gust(t, 20.3, 1.7, 1.2, 3.3) +
      0.74 * gust(t, 27.8, 1.2, 0.8, 2.7)
    const phase = (2 * Math.PI * t) / period
    const eddy = 0.12 * Math.sin(17 * phase) + 0.075 * Math.sin(29 * phase + 1.9)
    return 0.12 + 0.11 * Math.sin(5 * phase) + front * (1 + eddy)
  })
  function bendHistory(frequency: number, damping: number) {
    const values = new Float32Array(length)
    let angle = 0
    let velocity = 0
    for (let step = 0; step < 2 * length; step += 1) {
      const i = step % length
      const acceleration = frequency ** 2 * (pressure[i] - angle) - 2 * damping * frequency * velocity
      velocity += acceleration / samplesPerSecond
      angle += velocity / samplesPerSecond
      values[i] = angle
    }
    return values
  }
  const crown = bendHistory(2.16, 0.61)
  const tallReeds = bendHistory(3.45, 0.52)
  const shortReeds = bendHistory(6.1, 0.66)
  const waterEnergy = new Float32Array(length)
  let energy = 0
  for (let step = 0; step < length * 2; step += 1) {
    const i = step % length
    const target = pressure[i] ** 2
    const responseTime = target > energy ? 0.68 : 1.9
    energy += (target - energy) / (responseTime * samplesPerSecond)
    waterEnergy[i] = energy
  }
  function sampleBend(history: Float32Array, time: number) {
    const phase = (((time % period) + period) % period) * samplesPerSecond
    const whole = Math.floor(phase)
    const fraction = phase - whole
    return history[whole % length] * (1 - fraction) + history[(whole + 1) % length] * fraction
  }

  // Cache the cross-river phase variation. Smooth bends prevent ruler-straight crests.
  const columns: Column[] = Array.from({ length: width }, (_, x) => {
    const u = x / width
    const a = u * 21 + 1.55 * Math.sin(u * 10.3)
    const b = -u * 34 + 2.7 * Math.sin(u * 7.4 + 1.6)
    const c = u * 72 + 3.2 * Math.sin(u * 17.6)
    return {
      reedTop: u < 0.5 ? trace(leftTips, u) : trace(rightTips, u),
      frontTop: u < 0.5 ? trace(frontLeftTips, u) : trace(frontRightTips, u),
      frontRoot: u < 0.5 ? trace(frontLeftRoots, u) : trace(frontRightRoots, u),
      far: trace(farEdge, u),
      near: trace(nearEdge, u),
      // Cloud drift eases off over the cypress and the right-hand edge.
      skyClearance: smooth(0.118, 0.4, u) * (1 - 0.76 * smooth(0.89, 1, u)),
      delay: 3.1 * u + 0.1 * Math.sin(u * 23),
      tall: 0.5 + 0.35 * Math.sin(u * 88) + 0.15 * Math.sin(u * 163),
      crownBend: 0,
      reedBend: 0,
      waterEnergy: 0,
      aSin: Math.sin(a), aCos: Math.cos(a),
      bSin: Math.sin(b), bCos: Math.cos(b),
      cSin: Math.sin(c), cCos: Math.cos(c),
      u,
    }
  })
  const band = (value: number, start: number, end: number, edge: number) =>
    smooth(start, start + edge, value) * (1 - smooth(end - edge, end, value))

  for (let y = 0; y < height; y += 1) {
    const v = y / height
    for (let x = 0; x < width; x += 1) {
      const u = x / width
      const index = y * width + x
      const treeEdge = 0.117 - 0.042 * smooth(0.28, 0.62, v)
      const col = columns[x]
      const tree = (1 - smooth(treeEdge - 0.012, treeEdge + 0.005, u)) * (1 - smooth(0.35, 0.53, v)) * smooth(-0.013, 0.01, u)
      const front = v > 0.7
      const top = front ? col.frontTop : col.reedTop
      const root = front ? col.frontRoot : col.far - 0.014
      const reedWidth = front
        ? 1 - smooth(0.028, 0.055, u) + smooth(0.792, 0.838, u)
        : band(u, 0.066, 0.25, 0.018) + smooth(0.758, 0.797, u)
      const besideTreeBase = !front && u < 0.105 ? 1 - smooth(0.595, 0.635, v) : 1
      // Keep the foreground cypress out of the bending reed layer behind it.
      const canopyClearance = front ? 1 : smooth(treeEdge - 0.002, treeEdge + 0.06, u)
      const reeds = reedWidth * canopyClearance * besideTreeBase * smooth(top - 0.015, top + 0.012, v) * (1 - smooth(root - 0.024, root, v))
      const stemHeight = clamp((root - v) / Math.max(0.025, root - top))
      const cloud = smooth(treeEdge - 0.01, treeEdge + 0.029, u) * (1 - smooth(0.292, 0.365, v)) * band(u, 0.07, 1.024, 0.051)
      const water = band(v, col.far, col.near, 0.036)
      let region = 0
      let strength = 0
      const weights: [number, number][] = [[1, tree], [2, reeds], [3, cloud], [4, water]]
      for (const [kind, weight] of weights) {
        if (weight > strength) {
          region = kind
          strength = weight
        }
      }
      regions[index] = region
      amplitudes[index] = strength
      if (region === 1) flex[index] = Math.max(0, 1 - v / 0.54) ** 1.28
      if (region === 2) flex[index] = stemHeight
    }
  }

  return (ambientSeconds: number, progress = 0) => {
    const seconds = ambientSeconds + SCROLL_SPAN_SECONDS * clamp(progress)
    const cloudPeriod = 100
    const cloudAge = ((seconds % cloudPeriod) + cloudPeriod) % cloudPeriod
    const nextCloud = smooth(82, cloudPeriod, cloudAge)
    const sunX = sunXAt(progress)
    const sunlight = 1 - smooth(0.64, 0.96, progress)
    for (const col of columns) {
      const arrival = seconds - col.delay
      col.crownBend = sampleBend(crown, arrival - 0.27 * col.tall)
      col.reedBend = (1 - col.tall) * sampleBend(shortReeds, arrival) + col.tall * sampleBend(tallReeds, arrival - 0.21)
      col.waterEnergy = sampleBend(waterEnergy, arrival - 0.33)
    }
    for (let y = 0; y < height; y += 1) {
      const v = y / height
      // Two advected samples overlap at the end of each long cloud pass.
      const cloudSpeed = 1.88 - 0.68 * v
      const cloudX = cloudAge * cloudSpeed
      const depth = clamp((v - 0.452) / 0.55)
      // Perspective compresses wavelength and displacement toward the opposite bank.
      const surface = Math.log1p(depth * 5.4)
      const a = surface * 31 - seconds * 1.55
      const b = surface * 49 - seconds * 2.16
      const c = surface * 78 - seconds * 2.83
      const aSin = Math.sin(a), aCos = Math.cos(a)
      const bSin = Math.sin(b), bCos = Math.cos(b)
      const cSin = Math.sin(c), cCos = Math.cos(c)
      const trailWidth = 0.01 + 0.067 * depth
      const trailStrength = sunlight * (1 - smooth(0.42, 0.97, depth))
      const packet = 0.78 + 0.22 * Math.sin(surface * 4.7 - seconds * 0.36)
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x
        const offset = index * 4
        const strength = amplitudes[index]
        if (strength < 0.009) continue
        const col = columns[x]
        let dx = 0
        let dy = 0
        let glint = 0
        switch (regions[index]) {
          case 1:
            dx = 12.0 * col.crownBend * flex[index] * (0.89 + 0.11 * col.bCos)
            dy = 0.011 * dx * dx
            glint = 2.2 * col.crownBend * flex[index] * col.cCos
            break
          case 2: {
            const h = flex[index]
            const bladeLength = (v > 0.7 ? col.frontRoot - col.frontTop : col.far - 0.014 - col.reedTop) * height / scale
            // Circular arc with zero rotation at the root. Its horizontal reach
            // and vertical shortening both follow from the same bend angle.
            const angle = col.reedBend * (0.82 + 0.22 * col.tall) * h
            const squared = angle * angle
            dx = bladeLength * h * angle * (0.5 - squared / 24 + (squared * squared) / 720)
            dy = bladeLength * h * squared * (1 / 6 - squared / 120)
            glint = 4 * angle * col.bCos
            break
          }
          case 3:
            dx = cloudX * col.skyClearance
            dy = 0.048 * dx
            break
          case 4: {
            const swell = aSin * col.aCos + aCos * col.aSin
            const chop = bSin * col.bCos + bCos * col.bSin
            const ripple = cSin * col.cCos + cCos * col.cSin
            // Short waves build where the gust has been blowing. The sheltered
            // upstream bank has less fetch and develops less chop.
            const roughness = col.waterEnergy * (0.55 + 0.45 * col.u) * packet
            const slope = 0.49 * swell + (0.34 + 0.18 * roughness) * chop + (0.17 + 0.26 * roughness) * ripple
            const travel = (0.15 + 0.85 * depth) * packet
            dx = travel * (0.56 * swell - 0.41 * chop)
            dy = travel * (2.1 * swell + (0.9 + 1.15 * roughness) * chop + (0.35 + 0.7 * roughness) * ripple)
            const trailDistance = (col.u - sunX + 0.008 * chop) / trailWidth
            const reflectedSun = Math.abs(trailDistance) < 3 ? trailStrength * Math.exp(-trailDistance * trailDistance) : 0
            const warmPigment = clamp((pigment[offset] - pigment[offset + 2] - 8) / 65)
            const crest = Math.max(0, (slope - 0.24) / 0.76)
            glint = (3.5 + 3.2 * roughness) * slope - 3.2 * roughness + (22 * warmPigment + 54 * reflectedSun) * crest * crest
            break
          }
        }

        const distance = strength * scale
        const sx = Math.max(0, Math.min(width - 1.001, x - dx * distance))
        const sy = Math.max(0, Math.min(height - 1.001, y - dy * distance))
        const ix = Math.floor(sx)
        const iy = Math.floor(sy)
        const fx = sx - ix
        const fy = sy - iy
        const top = (iy * width + ix) * 4
        const bottom = top + width * 4
        let nextTop = 0
        let nextFx = 0
        let nextFy = 0
        const cloudBlend = regions[index] === 3 ? nextCloud : 0
        if (cloudBlend > 0) {
          const nextDx = (cloudAge - cloudPeriod) * (1.88 - 0.68 * v) * col.skyClearance
          const nextX = Math.max(0, Math.min(width - 1.001, x - nextDx * distance))
          const nextY = Math.max(0, Math.min(height - 1.001, y - 0.048 * nextDx * distance))
          nextTop = (Math.floor(nextY) * width + Math.floor(nextX)) * 4
          nextFx = nextX - Math.floor(nextX)
          nextFy = nextY - Math.floor(nextY)
        }
        for (let channel = 0; channel < 3; channel += 1) {
          const row1 = pigment[top + channel] * (1 - fx) + pigment[top + 4 + channel] * fx
          const row2 = pigment[bottom + channel] * (1 - fx) + pigment[bottom + 4 + channel] * fx
          const grain = image[offset + channel] - pigment[offset + channel]
          const tint = channel === 0 ? 1 : channel === 1 ? 0.8 : 0.55
          let paint = row1 * (1 - fy) + row2 * fy
          if (cloudBlend > 0) {
            const i = nextTop + channel
            const j = i + width * 4
            const topColor = pigment[i] + (pigment[i + 4] - pigment[i]) * nextFx
            const bottomColor = pigment[j] + (pigment[j + 4] - pigment[j]) * nextFx
            paint += (topColor + (bottomColor - topColor) * nextFy - paint) * cloudBlend
          }
          result[offset + channel] = grain + paint + glint * tint
        }
        result[offset + 3] = strength * 255
      }
    }
    return result
  }
}
