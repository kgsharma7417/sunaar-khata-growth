import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { check } from './finance.js'

export const imageLimit = 600000
export function validatePayload(action, length) {
  const upload = ['reportTransfer', 'round'].includes(action.type) && typeof action.image === 'string'
  check(length <= 8192 + (upload ? action.image.length : 0), 'image')
  if (upload) check(action.image.length <= imageLimit, 'image')
}

// The client flattens the image to a baseline JPEG, removing metadata.
// Reject non-image data, large dimensions, truncated headers and alternate formats.
export function imageDigest(value) {
  check(typeof value === 'string' && value.length <= imageLimit && value.length >= 128, 'image')
  const bytes = Buffer.from(value, 'base64')
  const valid = (ok) => check(ok, 'image')
  valid(
    bytes.toString('base64') === value &&
      bytes[0] === 255 &&
      bytes[1] === 216 &&
      bytes.at(-2) === 255 &&
      bytes.at(-1) === 217,
  )
  let frame = false,
    scan = false
  for (let i = 2; i + 4 < bytes.length;) {
    valid(bytes[i] === 255)
    const marker = bytes[i + 1]
    const size = bytes[i + 2] * 256 + bytes[i + 3]
    valid(size >= 2 && i + 2 + size <= bytes.length - 2)
    if (marker === 192) {
      valid(!frame && size >= 11 && bytes[i + 4] === 8)
      const height = bytes[i + 5] * 256 + bytes[i + 6]
      const width = bytes[i + 7] * 256 + bytes[i + 8]
      valid(width >= 32 && height >= 32 && width <= 2200 && height <= 2200)
      frame = true
    } else if (marker === 218) {
      valid(frame && size >= 8 && i + size + 4 < bytes.length)
      scan = true
      break
    } else valid([219, 196, 221, 224, 226, 238].includes(marker))
    i += 2 + size
  }
  valid(scan)
  return createHash('sha256').update(bytes).digest('hex')
}
