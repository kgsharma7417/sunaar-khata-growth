import { useState } from 'react'
import { Calculator as Icon, RotateCcw, Info } from 'lucide-react'
import { money, useUI } from './ui'
import { calculator, paise } from '../server/finance'

export function Calculator() {
  const { t } = useUI()
  const [amount, setAmount] = useState('10000')
  const [months, setMonths] = useState(12)
  const [by, setBy] = useState('investor')
  // The shared formula is for illustration here. Settlement amounts always come from the server.
  const clean = amount.trim().replace(/^₹\s*/, '')
  const value = /^(?:\d+|\d{1,2}(?:,\d{2})*,\d{3}|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?$/.test(clean)
    ? clean.replaceAll(',', '').replace(/\.$/, '')
    : ''
  let q = null
  try {
    q = calculator({ amount: value, months, by })
  } catch {
    /* Show input validation below */
  }
  const term =
    months === 0
      ? t('Under one month', 'एक महीने से कम')
      : months + t(months === 1 ? ' month' : ' months', ' महीने')
  const message =
    value && +value < 2000
      ? t('Minimum investment is ₹2,000.', 'न्यूनतम निवेश ₹2,000 है।')
      : t('Enter an amount with up to two decimal places.', 'दो दशमलव तक सही राशि दर्ज करें।')
  const reset = () => {
    setAmount('10000')
    setMonths(12)
    setBy('investor')
  }
  return (
    <>
      <div className="between sectionTitle">
        <h1>{t('Investment calculator', 'निवेश कैलकुलेटर')}</h1>
        <button className="textLink" onClick={reset}>
          <RotateCcw size={16} />
          {t('Reset', 'रीसेट')}
        </button>
      </div>
      <div className="calcGrid">
        <section className="card stack calcInputs">
          <label>
            {t('Investment amount', 'निवेश राशि')}
            <span className="rupeeInput">
              <span>₹</span>
              <input
                name="principal"
                inputMode="decimal"
                value={amount}
                maxLength={20}
                aria-invalid={!q}
                onChange={(e) => setAmount(e.target.value)}
              />
            </span>
          </label>
          {!q && (
            <span className="error" role="alert">
              {message}
            </span>
          )}
          <div className="quick">
            {[2000, 10000, 50000, 100000].map((n) => (
              <button key={n} aria-pressed={Number(value) === n} onClick={() => setAmount(String(n))}>
                {money(n * 100)}
              </button>
            ))}
          </div>
          <label>
            {t('Duration', 'अवधि')}
            <select value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              {Array.from({ length: 13 }, (_, i) => (
                <option key={i} value={i}>
                  {i === 0
                    ? t('Under one month', 'एक महीने से कम')
                    : i + t(i === 1 ? ' month' : ' months', ' महीने')}
                </option>
              ))}
            </select>
          </label>
          <input
            className="termRange"
            aria-label={t('Duration in months', 'अवधि महीनों में')}
            aria-valuetext={term}
            type="range"
            min="0"
            max="12"
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
          />
          <div className="byChoice">
            <label>{t('Who requests settlement?', 'निपटान का अनुरोध कौन करेगा?')}</label>
            <div className="quick">
              {[
                ['investor', t('Investor', 'निवेशक')],
                ['shop', 'Sunaar Khata'],
              ].map(([key, label]) => (
                <button aria-pressed={key === by} key={key} onClick={() => setBy(key)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className="card calcResult" aria-live="polite">
          <div className="calcLabel">
            <Icon size={20} />
            {t('Estimated payout', 'अनुमानित भुगतान')}
          </div>
          {!q ? (
            <p>{message}</p>
          ) : q.rate === null ? (
            <p>
              {t(
                'The shop settlement rule for less than one month is still undecided.',
                'एक महीने से पहले दुकान द्वारा निपटान का नियम अभी तय नहीं है।',
              )}
            </p>
          ) : (
            <>
              <output>{money(q.total, true)}</output>
              <div className="calcSummary">
                <div className="rateRing" style={{ '--portion': (q.interest / q.total) * 100 + '%' }}>
                  <div>
                    <b>{q.rate}%</b>
                    <small>{t('per year', 'प्रति वर्ष')}</small>
                  </div>
                </div>
                <div className="resultLines">
                  <div>
                    <span>{t('Principal', 'मूलधन')}</span>
                    <strong>{money(paise(value), true)}</strong>
                  </div>
                  <div>
                    <span>{t('Interest', 'ब्याज')}</span>
                    <strong className="green">{money(q.interest, true)}</strong>
                  </div>
                </div>
              </div>
              <p>
                {months === 12
                  ? t(
                      'At maturity, 12% simple interest applies for one year.',
                      'अवधि पूरी होने पर एक साल का 12% साधारण ब्याज लागू है।',
                    )
                  : months === 0
                    ? t(
                        'An investor withdrawal before one month earns no interest.',
                        'एक महीने से पहले निवेशक द्वारा निकासी पर ब्याज नहीं मिलता।',
                      )
                    : t(
                        q.rate + '% annual simple interest for ' + term + '.',
                        term + ' के लिए ' + q.rate + '% वार्षिक साधारण ब्याज।',
                      )}
              </p>
            </>
          )}
        </section>
      </div>
      <div className="hint">
        <Info size={18} />
        {t(
          'Examples use proportional months. Actual demo requests use elapsed days before maturity. This estimate is not a guaranteed payment.',
          'यह उदाहरण महीनों के अनुपात पर है। डेमो में समय से पहले निकासी की गणना दिनों से होती है। भुगतान की गारंटी नहीं है।',
        )}
      </div>
    </>
  )
}
