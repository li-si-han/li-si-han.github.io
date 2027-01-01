// No tensor runtime required. Layout is NHWC, then [in, out] in the dense layer.
export const unpack = str => Uint8Array.from(atob(str), c => c.charCodeAt(0))

function decode({weights, scale, bias, shape}) {
  const bytes = new Int8Array(unpack(weights).buffer)
  if (shape[0] * shape[1] !== bytes.length || shape[1] !== bias.length) {
    throw new Error('Invalid weight dimensions')
  }
  return {w: Float32Array.from(bytes, n => n * scale), b: new Float32Array(bias)}
}

// A valid convolution followed by ReLU and non-overlapping 2x2 max pooling.
// Compute directly into the pooled tensor to avoid allocating the larger one.
function convPool(src, size, channels, k, {w, b}) {
  const side = (size - k + 1) / 2, depth = b.length
  const out = new Float32Array(side * side * depth)
  const sums = new Float32Array(depth)
  for (let y = 0; y < side * 2; ++y) {
    for (let x = 0; x < side * 2; ++x) {
      sums.set(b)
      let i = 0
      for (let dy = 0; dy < k; ++dy) {
        const start = ((y + dy) * size + x) * channels
        for (let p = start; p < start + k * channels; ++p) {
          const s = src[p]
          if (s !== 0) for (let j = 0; j < depth; ++j) sums[j] += s * w[i + j]
          i += depth
        }
      }
      const base = ((y >> 1) * side + (x >> 1)) * depth
      for (let j = 0; j < depth; ++j) {
        if (sums[j] > out[base + j]) out[base + j] = sums[j]
      }
    }
  }
  return out
}

export function network(params) {
  const [c1, c2, head] = params.map(decode)
  return input => {
    if (input.length !== 784) throw new Error('Expected a 28 × 28 digit')
    const a = convPool(input, 28, 1, 3, c1)
    const b = convPool(a, 13, 8, 4, c2)
    const logits = head.b.slice()
    for (let i = 0; i < b.length; ++i) {
      for (let j = 0; j < 10; ++j) logits[j] += b[i] * head.w[10 * i + j]
    }
    const max = Math.max(...logits)
    const odds = logits.map(v => Math.exp(v - max))
    const total = odds.reduce((s, v) => s + v, 0)
    const probability = odds.map(v => v / total)
    const rank = Array.from(logits.keys()).sort((i, j) => logits[j] - logits[i])
    return {a, b, logits, probability, rank}
  }
}
