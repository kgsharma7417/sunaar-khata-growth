import { useState } from 'react'
import { Calculator as Icon, RotateCcw, Info, Sparkles } from 'lucide-react'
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
      ? t('Under one month (0–29 days)', '1 महीने से कम (0–29 दिन)')
      : months + t(months === 1 ? ' month' : ' months', ' महीने')
  const message =
    value && +value < 2000
      ? t('Minimum investment is ₹2,000.', 'कम से कम निवेश ₹2,000 है।')
      : t('Enter an amount with up to two decimal places.', 'सही रकम लिखें (2 दशमलव तक)।')
  const reset = () => {
    setAmount('10000')
    setMonths(12)
    setBy('investor')
  }
  const principalPaise = q ? paise(value) : 0
  const gainPct = q && q.rate !== null && principalPaise > 0 ? ((q.interest / principalPaise) * 100).toFixed(2).replace(/\.00$/, '') : null
  const scenarios = q
    ? [
        {
          m: 0,
          title: t('< 1 month (early exit)', '1 महीने से पहले निकासी'),
          rate: '0%',
          res: calculator({ amount: value, months: 0, by: 'investor' }),
        },
        {
          m: 6,
          title: t('6 months (mid-term exit)', '6 महीने में निकासी'),
          rate: '7% p.a.',
          res: calculator({ amount: value, months: 6, by: 'investor' }),
        },
        {
          m: 12,
          title: t('12 months (full term)', '12 महीने पूरे होने पर'),
          rate: '12% p.a.',
          res: calculator({ amount: value, months: 12, by: 'investor' }),
        },
      ]
    : []

  return (
    <>
      <div className="between sectionTitle">
        <div>
          <h1>{t('Investment calculator', 'निवेश कैलकुलेटर')}</h1>
          <p>
            {t(
              'Check how much interest you earn in 12 months versus withdrawing early.',
              'देखें कि 12 महीने रखने पर कितना ब्याज बनेगा और समय से पहले निकालने पर कितना मिलेगा।',
            )}
          </p>
        </div>
        <button className="textLink" onClick={reset}>
          <RotateCcw size={16} />
          {t('Reset', 'रीसेट')}
        </button>
      </div>
      <div className="calcGrid">
        <section className="card stack calcInputs">
          <label>
            {t('Investment amount (Min ₹2,000)', 'कितने रुपये लगाने हैं? (कम से कम ₹2,000)')}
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
            {t('Holding duration', 'कितने समय तक पैसे रखने हैं?')}
            <select value={months} onChange={(e) => setMonths(Number(e.target.value))}>
              {Array.from({ length: 13 }, (_, i) => (
                <option key={i} value={i}>
                  {i === 0
                    ? t('Under one month (0–29 days)', '1 महीने से कम (0–29 दिन)')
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
            <label>{t('Who is closing early?', 'समय से पहले हिसाब कौन बंद कर रहा है?')}</label>
            <div className="quick">
              {[
                ['investor', t('Investor', 'निवेशक (आप खुद)')],
                ['shop', 'Sunaar Khata'],
              ].map(([key, label]) => (
                <button aria-pressed={key === by} key={key} onClick={() => setBy(key)}>
                  {label}
                </button>
              ))}
            </div>
            <small className="calcHelper">
              {by === 'investor'
                ? t(
                    'Before 12 months: 0% under 1 month, 7% p.a. after 1 month.',
                    '12 महीने से पहले खुद निकालने पर: 1 महीने से कम में 0% और 1 महीने बाद 7% सालाना ब्याज।',
                  )
                : t(
                    'If Sunaar Khata closes after 1 month, full 12% p.a. applies.',
                    'अगर Sunaar Khata खुद 1 महीने बाद हिसाब बंद करे, तो पूरा 12% सालाना ब्याज मिलता है।',
                  )}
            </small>
          </div>
        </section>
        <section className="card calcResult" aria-live="polite">
          <div className="between">
            <div className="calcLabel">
              <Icon size={20} />
              {t('Estimated payout', 'अनुमानित कुल रकम')}
            </div>
            {gainPct !== null && (
              <span className="calcBadge">
                <Sparkles size={13} />
                +{gainPct}% {t('return', 'बढ़त')}
              </span>
            )}
          </div>
          {!q ? (
            <p>{message}</p>
          ) : q.rate === null ? (
            <p>
              {t(
                'The shop settlement rule for less than one month is still undecided.',
                '1 महीने से पहले दुकान द्वारा हिसाब पूरा करने का नियम अभी तय नहीं हुआ है।',
              )}
            </p>
          ) : (
            <>
              <output>{money(q.total, true)}</output>
              <div className="calcSummary">
                <div className="rateRing" style={{ '--portion': (q.interest / q.total) * 100 + '%' }}>
                  <div>
                    <b>{q.rate}%</b>
                    <small>{t('per year', 'सालाना')}</small>
                  </div>
                </div>
                <div className="resultLines">
                  <div>
                    <span>{t('Principal', 'आपकी जमा रकम')}</span>
                    <strong>{money(principalPaise, true)}</strong>
                  </div>
                  <div>
                    <span>{t('Interest', 'जुड़ने वाला ब्याज')}</span>
                    <strong className="green">+{money(q.interest, true)}</strong>
                  </div>
                </div>
              </div>
              <div className="calcFormula">
                {months === 0
                  ? t(
                      'Withdrawing before 1 month gives 0% interest — only principal returns.',
                      '1 महीने से पहले निकालने पर ब्याज 0% रहता है — सिर्फ़ जमा रकम वापस मिलती है।',
                    )
                  : t(
                      `Formula: ${money(principalPaise)} × ${q.rate}% × (${months}/12 months) = ${money(q.interest, true)}`,
                      `हिसाब: ${money(principalPaise)} × ${q.rate}% × (${months}/12 महीने) = ${money(q.interest, true)} ब्याज`,
                    )}
              </div>
            </>
          )}
        </section>
      </div>
      {q && (
        <section className="card stack calcCompareWrap">
          <div className="between">
            <strong>{t('Compare by duration (click to preview)', 'समय के हिसाब से तुलना (क्लिक करके देखें)')}</strong>
            <small>{t('Based on ', 'आधार रकम: ') + money(principalPaise)}</small>
          </div>
          <div className="calcCompare">
            {scenarios.map((s) => (
              <button
                key={s.m}
                type="button"
                className={'calcScenario' + (months === s.m && by === 'investor' ? ' active' : '')}
                onClick={() => {
                  setMonths(s.m)
                  setBy('investor')
                }}
              >
                <span className="calcScenarioTop">
                  <small>{s.title}</small>
                  <b>{s.rate}</b>
                </span>
                <strong>{money(s.res.total, true)}</strong>
                <span className="green">
                  +{money(s.res.interest, true)} {t('interest', 'ब्याज')}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      <div className="hint">
        <Info size={18} />
        {t(
          'Examples use proportional months. Real early withdrawal uses exact elapsed days (days ÷ 365). This estimate is not a guaranteed payment.',
          'यहाँ महीनों के हिसाब से अंदाज़ा दिखाया गया है। असल जल्दी निकासी में जितने दिन पैसा रहा (दिन ÷ 365) उस हिसाब से ब्याज जुड़ता है। यह गारंटी नहीं है।',
        )}
      </div>
    </>
  )
}
