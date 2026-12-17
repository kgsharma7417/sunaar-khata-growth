import { useState, useEffect } from 'react'
import { ScanLine } from 'lucide-react'
import { useUI, Row } from './ui'

async function scan(file) {
  if (file.size > 10 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw Error()
  const bitmap = await createImageBitmap(file)
  try {
    if (bitmap.width * bitmap.height > 32000000) throw Error()
    const { default: decode } = await import('jsqr')
    const canvas = document.createElement('canvas')
    const scale = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height))
    const width = (canvas.width = Math.round(bitmap.width * scale))
    const height = (canvas.height = Math.round(bitmap.height * scale))
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)
    const qr = decode(ctx.getImageData(0, 0, width, height).data, width, height)
    // Read a static UPI address locally. Never open a scanned link or use its amount.
    const url = new URL(qr.data.trim())
    const params = url.searchParams
    const upi = params.get('pa')
    const name = params.get('pn')?.trim() || ''
    if (
      url.protocol !== 'upi:' ||
      url.host !== 'pay' ||
      url.username ||
      url.password ||
      !['', '/'].includes(url.pathname) ||
      params.has('am') ||
      params.has('tr') ||
      params.getAll('pa').length !== 1 ||
      params.getAll('pn').length > 1 ||
      !/^[a-z0-9._-]{2,100}@[a-z0-9]{2,64}$/i.test(upi) ||
      name.length > 60 ||
      /[\p{Cc}\u202a-\u202e\u2066-\u2069]/u.test(name)
    )
      throw Error()
    return { upi, name }
  } finally {
    bitmap.close()
  }
}

export default function UpiSetup({ manual, consent, onReady }) {
  const { t, busy } = useUI()
  const [mode, setMode] = useState('qr')
  const [info, setInfo] = useState(null)
  const [status, report] = useState('')
  async function choose(e) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setInfo(null)
    report('reading')
    try {
      setInfo(await scan(file))
      report('')
    } catch {
      report('failed')
    }
  }
  useEffect(() => onReady(mode === 'manual' || !!info), [mode, info, onReady])
  const locked = busy || status === 'reading'
  return (
    <>
      <h3>{t('Receive payments', 'पैसे किस खाते में आएँगे?')}</h3>
      <div className="actions">
        <button
          type="button"
          className={'btn ' + (mode === 'qr' ? 'chosen' : '')}
          aria-pressed={mode === 'qr'}
          disabled={locked}
          onClick={() => setMode('qr')}
        >
          {t('UPI QR', 'UPI QR')}
        </button>
        <button
          type="button"
          className={'btn ' + (mode === 'manual' ? 'chosen' : '')}
          aria-pressed={mode === 'manual'}
          disabled={locked}
          onClick={() => setMode('manual')}
        >
          {t('Enter bank / UPI details', 'बैंक या UPI खुद भरें')}
        </button>
      </div>
      {mode === 'manual' ? (
        manual
      ) : (
        <>
          <label className="proofPicker">
            <input
              type="file"
              disabled={locked}
              accept="image/jpeg,image/png,image/webp"
              aria-label={t('Business UPI QR screenshot', 'कारोबार का UPI QR स्क्रीनशॉट')}
              onChange={choose}
            />
            <ScanLine size={28} />
            <span>
              <strong>
                {locked
                  ? '…'
                  : info
                    ? t('Change QR', 'QR बदलें')
                    : t('Choose UPI QR screenshot', 'UPI QR का स्क्रीनशॉट चुनें')}
              </strong>
              <small>JPG, PNG, WebP · 10 MB</small>
            </span>
          </label>
          {status === 'failed' && (
            <p role="alert" className="error">
              {t(
                'Could not read a reusable UPI QR. Try a clearer image or enter details manually.',
                'UPI QR नहीं पढ़ पाए। साफ़ फ़ोटो चुनें या जानकारी खुद भरें।',
              )}
            </p>
          )}
          {info ? (
            <>
              <Row label="UPI ID">{info.upi}</Row>
              <input type="hidden" name="upi" value={info.upi} />
              <label>
                {t('Account holder', 'खाते में दर्ज नाम')}
                <input required name="payee" key={info.upi} maxLength={60} defaultValue={info.name} />
              </label>
              <p>
                {t(
                  'Check the name and UPI ID in your bank app before confirming.',
                  'पुष्टि से पहले अपने बैंक ऐप में नाम और UPI ID मिला लें।',
                )}
              </p>
            </>
          ) : (
            <small>
              {t(
                'Use the shop’s reusable QR without a fixed amount. The image stays on this device.',
                'दुकान का बिना तय रकम वाला QR चुनें। फ़ोटो इसी डिवाइस पर रहेगी।',
              )}
            </small>
          )}
        </>
      )}
      {(mode === 'manual' || info) && <div key={mode}>{consent}</div>}
    </>
  )
}
