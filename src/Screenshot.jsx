import { useEffect, useRef, useState } from 'react'
import { ImagePlus, ZoomIn, ZoomOut } from 'lucide-react'
import { useUI } from './ui'
import { api } from './services'

const jpeg = 'data:image/jpeg;base64,'
async function prepare(file) {
  const allowedType = !file.type || ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  if (file.size > 10 * 1024 * 1024 || !allowedType) throw Error()
  const bitmap = await createImageBitmap(file)
  try {
    const { width, height } = bitmap
    if (width * height > 32000000 || Math.min(width, height) < 32) throw Error()
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d', { alpha: false })
    for (const [max, quality] of [
      [2100, 0.9],
      [1800, 0.82],
      [1500, 0.75],
      [1200, 0.68],
      [1000, 0.62],
      [850, 0.54],
      [700, 0.46],
      [560, 0.38],
    ]) {
      const scale = Math.min(1, max / Math.max(width, height))
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
      if (Math.min(canvas.height, canvas.width) < 32) throw Error()
      ctx.fillStyle = 'white'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      const url = canvas.toDataURL('image/jpeg', quality)
      if (url.startsWith(jpeg) && url.length <= 600000) return url.slice(jpeg.length)
    }
    throw Error()
  } finally {
    bitmap.close()
  }
}

export function ScreenshotInput({ image, onChange }) {
  const { t, busy } = useUI()
  const [status, setStatus] = useState('')
  const job = useRef(0)
  async function select(event) {
    const file = event.target.files?.[0]
    if (!file) return
    const n = ++job.current
    event.target.value = ''
    onChange(null)
    setStatus('working')
    try {
      const data = await prepare(file)
      if (n === job.current) {
        onChange(data)
        setStatus('')
      }
    } catch {
      if (n === job.current) {
        onChange('')
        setStatus('error')
      }
    }
  }
  return (
    <div className="proofUpload">
      <label className="proofPicker">
        <input
          type="file"
          disabled={busy || status === 'working'}
          accept="image/png,image/jpeg,image/webp"
          onChange={select}
          aria-label={t('Payment screenshot', 'भुगतान का स्क्रीनशॉट')}
        />
        {image ? <img src={jpeg + image} alt={t('Preview', 'झलक')} /> : <ImagePlus size={28} />}
        <span>
          <strong>
            {status === 'working'
              ? t('Preparing…', 'तैयार हो रहा है…')
              : image
                ? t('Change screenshot', 'स्क्रीनशॉट बदलें')
                : t('Choose screenshot', 'स्क्रीनशॉट चुनें')}
          </strong>
          <small>{image ? t('Ready to send', 'भेजने के लिए तैयार') : 'JPG, PNG, WebP · 10 MB'}</small>
        </span>
      </label>
      {status === 'error' && (
        <span role="alert" className="error">
          {t(
            'Could not read this image. Choose a clear screenshot up to 10 MB.',
            'फ़ोटो नहीं खुली। 10 MB तक का साफ़ स्क्रीनशॉट चुनें।',
          )}
        </span>
      )}
      {image && (
        <button type="button" className="textLink" disabled={busy} onClick={() => onChange('')}>
          {t('Remove', 'हटाएँ')}
        </button>
      )}
    </div>
  )
}

export function Screenshot({ payment, onReady }) {
  const { t, d, admin } = useUI()
  const [image, show] = useState('')
  const [failed, fail] = useState(false)
  const [attempt, retry] = useState(0)
  const [large, zoom] = useState(false)
  const viewer = d.profile.id
  useEffect(() => {
    let active = true
    show('')
    fail(false)
    onReady?.(false)
    api({ admin, viewer, type: 'image', id: payment.id })
      .then((result) => {
        if (!result.image) throw Error()
        if (active) show(result.image)
      })
      .catch(() => {
        if (active) fail(true)
      })
    return () => {
      active = false
    }
  }, [payment.id, viewer, admin, attempt, onReady])
  if (failed)
    return (
      <p role="alert">
        {t('Screenshot unavailable.', 'स्क्रीनशॉट नहीं खुला।')}{' '}
        <button className="textLink" type="button" onClick={() => retry((x) => x + 1)}>
          {t('Retry', 'फिर से खोलें')}
        </button>
      </p>
    )
  if (!image) return <p role="status">{t('Loading screenshot…', 'स्क्रीनशॉट खुल रहा है…')}</p>
  return (
    <button
      type="button"
      className={'proofView' + (large ? ' expanded' : '')}
      aria-expanded={large}
      onClick={() => zoom((v) => !v)}
    >
      <img
        src={jpeg + image}
        alt={t('Payment screenshot', 'भुगतान का स्क्रीनशॉट')}
        onLoad={() => onReady?.(true)}
        onError={() => {
          fail(true)
          onReady?.(false)
        }}
      />
      <span>
        {large ? <ZoomOut size={16} /> : <ZoomIn size={16} />}
        {large ? t('Show smaller', 'छोटा करें') : t('Enlarge screenshot', 'स्क्रीनशॉट बड़ा करें')}
      </span>
    </button>
  )
}
