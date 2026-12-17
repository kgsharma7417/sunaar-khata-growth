import { useState } from 'react'
import {
  ArrowRight,
  Plus,
  Download,
  ArrowUpRight,
  Info,
  UserRound,
  Users,
  Clock3,
  CircleCheck,
  Wallet,
  ArrowDownToLine,
  ReceiptText,
  ChevronDown,
  Landmark,
  ShieldAlert,
} from 'lucide-react'
import { InvestmentTable, RoundCard } from './Dashboard'
import { PaymentDetails } from './PaymentDetails'
import { useUI, Tag, Row, Empty, money, date } from './ui'
import { STATES, ageFromDob, month } from '../server/finance'
import Activity from './Activity'
import { api } from './services'
import Admin, { Investors, BusinessAccount, SearchBox, matches, ReviewActions, PaymentActions } from './Admin'

import { Calculator } from './Calculator'
export { Calculator }
function Profile() {
  const {
    d: { profile: p, payments, requests, date: today },
    t,
    run,
    busy,
  } = useUI()
  const [nominee, select] = useState(!!p.nominee)
  const [fullName, setFullName] = useState(p.name)
  const [phone, setPhone] = useState(p.phone || '')
  const [state, setState] = useState(p.state || '')
  const [city, setCity] = useState(p.city || '')
  const [dob, setDob] = useState(p.dob || '')
  const [upi, setUpi] = useState(p.upi || '')
  const [bankName, setBankName] = useState(p.bank?.bankName || '')
  const [account, setAccount] = useState(p.bank?.account || '')
  const [repeatAccount, setRepeatAccount] = useState(p.bank?.account || '')
  const [ifsc, setIfsc] = useState(p.bank?.ifsc || '')
  const [nomineeName, setNomineeName] = useState(p.nominee?.name || '')
  const [mobile, setMobile] = useState(p.nominee?.mobile || '')
  const [relationship, setRelationship] = useState(p.nominee?.relationship || '')

  const hasActiveLock =
    payments.some((pay) => ['Reserved', 'Pending'].includes(pay.status)) ||
    requests.some((req) => req.status !== 'Completed')
  const computedAge = dob ? ageFromDob(dob, today) : null
  const underAge = computedAge !== null && (computedAge < 18 || computedAge > 120)
  const badUpi = !!upi.trim() && !/^[a-z0-9._-]{2,100}@[a-z0-9]{2,64}$/i.test(upi.trim())
  const bankAny = !!(bankName.trim() || account || ifsc)
  const badAccount = !!account && !/^\d{6,22}$/.test(account)
  const accountMismatch = !!account && account !== repeatAccount
  const badIfsc = !!ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)
  const bankIncomplete = bankAny && (!account || !ifsc || account !== repeatAccount || badAccount || badIfsc)
  const sensitiveChanged =
    fullName.trim() !== p.name ||
    dob !== (p.dob || '') ||
    upi.trim().toLowerCase() !== (p.upi || '') ||
    bankName.trim() !== (p.bank?.bankName || '') ||
    account !== (p.bank?.account || '') ||
    ifsc !== (p.bank?.ifsc || '')
  const isDirty =
    sensitiveChanged ||
    phone !== (p.phone || '') ||
    state !== (p.state || '') ||
    city.trim() !== (p.city || '') ||
    nominee !== !!p.nominee ||
    (nominee &&
      (nomineeName.trim() !== (p.nominee?.name || '') ||
        mobile !== (p.nominee?.mobile || '') ||
        relationship.trim() !== (p.nominee?.relationship || '')))
  const invalid = underAge || badUpi || bankIncomplete
  const maxDob = month(today, -216)

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (!isDirty || invalid) return
        run({ type: 'profile', ...Object.fromEntries(new FormData(e.currentTarget)) })
      }}
    >
      <div className="between sectionTitle">
        <div>
          <h1>{t('Account details', 'मेरे खाते की जानकारी')}</h1>
          <p>
            {t(
              'Save your personal details and bank / UPI once to pre-fill investments and payouts.',
              'अपनी व्यक्तिगत और बैंक / UPI की जानकारी एक बार सेव करें, ताकि निवेश करते समय बार-बार भरनी न पड़े।',
            )}
          </p>
        </div>
      </div>
      <div className="cards profiles">
        <section className="card stack">
          <div className="cardTitle">
            <span>
              <UserRound />
            </span>
            <div>
              <h2>{t('Personal information', 'व्यक्तिगत जानकारी')}</h2>
              <small>
                {t('Investor ID', 'निवेशक आईडी')} · {p.id}
              </small>
            </div>
          </div>
          <label>
            {t('Full name (as on bank account)', 'पूरा नाम (बैंक खाते के अनुसार)')}
            <input
              name="name"
              required
              maxLength="60"
              readOnly={hasActiveLock}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </label>
          <div className="profileSubgrid">
            <label>
              {t('Mobile number', 'मोबाइल नंबर')}
              <input
                name="phone"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                placeholder="9876543210"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              />
            </label>
            <label>
              <span className="between">
                <span>{t('Date of birth', 'जन्म की तारीख')}</span>
                {computedAge !== null && computedAge >= 0 && computedAge <= 120 && (
                  <small className={'ageBadge ' + (underAge ? 'bad' : '')}>
                    {t('Age', 'उम्र')}: {computedAge} {t('yrs', 'साल')}
                  </small>
                )}
              </span>
              <input
                type="date"
                name="dob"
                min="1900-01-01"
                max={maxDob}
                readOnly={hasActiveLock}
                value={dob}
                aria-invalid={underAge}
                onChange={(e) => setDob(e.target.value)}
              />
              {underAge && (
                <small className="error">
                  {t('Minimum age is 18 years.', 'उम्र कम से कम 18 साल होनी चाहिए।')}
                </small>
              )}
            </label>
            <label>
              {t('State', 'राज्य')}
              <select name="state" value={state} onChange={(e) => setState(e.target.value)}>
                <option value="">{t('Select state / UT', 'अपना राज्य चुनें')}</option>
                {STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t('City / District', 'शहर / ज़िला')}
              <input
                name="city"
                maxLength="60"
                placeholder={t('Optional', 'जरूरी नहीं')}
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </label>
          </div>
          {p.email && <Row label={t('Email', 'ईमेल')}>{p.email}</Row>}
          <Row label={t('Admin review', 'एडमिन की जाँच')}>
            <Tag value={p.verified ? 'Completed' : 'Pending'} />
          </Row>
          {hasActiveLock && (
            <small>
              {t(
                'Name, DOB, and bank/UPI details are locked while a payment or withdrawal is active.',
                'जब तक कोई पेमेंट या निकासी चल रही है, तब तक नाम, जन्म की तारीख और बैंक/UPI बदला नहीं जा सकता।',
              )}
            </small>
          )}
          {!hasActiveLock && sensitiveChanged && (
            <p className="notice">
              {t(
                'Saving changes to name, DOB, or bank/UPI will reset Admin review to Pending until verified.',
                'नाम, जन्म की तारीख या बैंक/UPI बदलने पर एडमिन जाँच फिर से पेंडिंग (Pending) हो जाएगी।',
              )}
            </p>
          )}
          <p>
            {t(
              'Changing your name or payout details requires another admin review. Never share passwords or an OTP.',
              'नाम या बैंक जानकारी बदलने पर एडमिन दोबारा जाँच करेंगे। पासवर्ड या OTP किसी को न बताएँ।',
            )}
          </p>
        </section>

        <section className="card stack">
          <div className="between cardTitleHead">
            <div className="cardTitle">
              <span>
                <Landmark />
              </span>
              <div>
                <h2>{t('Bank & UPI details', 'बैंक और UPI की जानकारी')}</h2>
                <small>{t('Auto-fills your transfers & payouts', 'निवेश और पैसे निकालने में अपने आप भरेगा')}</small>
              </div>
            </div>
            {(p.upi || p.bank) && <Tag value="Active" />}
          </div>
          <label>
            UPI ID
            <input
              name="upi"
              maxLength={165}
              placeholder="name@bank"
              autoCapitalize="none"
              autoComplete="off"
              readOnly={hasActiveLock}
              value={upi}
              aria-invalid={badUpi}
              onChange={(e) => setUpi(e.target.value)}
            />
            {badUpi && (
              <small className="error">
                {t('Enter a valid UPI ID such as name@bank.', 'सही UPI ID लिखें, जैसे name@bank')}
              </small>
            )}
          </label>
          <div className="proofChoice">{t('and / or bank account', 'और / या बैंक खाता')}</div>
          <label>
            {t('Bank name', 'बैंक का नाम')}
            <input
              name="bankName"
              maxLength={60}
              placeholder={t('e.g. State Bank of India', 'जैसे State Bank of India')}
              readOnly={hasActiveLock}
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
          </label>
          <div className="profileSubgrid">
            <label>
              {t('Bank account number', 'बैंक खाता नंबर')}
              <input
                name="account"
                inputMode="numeric"
                maxLength={22}
                autoComplete="off"
                placeholder="6–22 digits"
                readOnly={hasActiveLock}
                required={bankAny}
                value={account}
                aria-invalid={badAccount}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '')
                  setAccount(val)
                  if (val !== p.bank?.account && repeatAccount === p.bank?.account) {
                    setRepeatAccount('')
                  }
                }}
              />
              {badAccount && (
                <small className="error">
                  {t('Enter 6–22 digits.', '6 से 22 अंक भरें।')}
                </small>
              )}
            </label>
            <label>
              {t('Confirm account number', 'खाता नंबर दोहराएँ')}
              <input
                name="repeatAccount"
                inputMode="numeric"
                maxLength={22}
                autoComplete="off"
                readOnly={hasActiveLock}
                required={!!account && account !== (p.bank?.account || '')}
                value={repeatAccount}
                aria-invalid={accountMismatch}
                onChange={(e) => setRepeatAccount(e.target.value.replace(/\D/g, ''))}
              />
              {accountMismatch && (
                <small className="error">
                  {t('Account numbers do not match.', 'खाता नंबर मेल नहीं खाते।')}
                </small>
              )}
            </label>
          </div>
          <label>
            IFSC
            <input
              name="ifsc"
              maxLength={11}
              placeholder="SBIN0001234"
              readOnly={hasActiveLock}
              required={bankAny}
              value={ifsc}
              aria-invalid={badIfsc}
              onChange={(e) => setIfsc(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            />
            {badIfsc && (
              <small className="error">
                {t('Enter an 11-character IFSC (e.g. SBIN0001234).', '11 अक्षरों का सही IFSC भरें।')}
              </small>
            )}
          </label>
          <p>
            {t(
              'Stored privately for pre-filling transfers and verifying withdrawals to your own account.',
              'यह जानकारी गोपनीय रहती है। निवेश करते समय यह अपने आप भरेगी और पैसे इसी खाते में वापस जाँचे जाएँगे।',
            )}
          </p>
        </section>

        <section className="card stack profileFull">
          <div className="cardTitle">
            <span>
              <Users />
            </span>
            <div>
              <h2>{t('Nominee', 'नॉमिनी')}</h2>
              <small>{t('Optional', 'ज़रूरी नहीं (ऑप्शनल)')}</small>
            </div>
          </div>
          {!nominee && (
            <p>
              {t(
                'Name a person for a future claim. Verification of documents and succession rules would apply.',
                'परिवार के किसी व्यक्ति का नाम जोड़ें। आगे चलकर दावे के समय कागज़ात और कानूनी नियमों की जाँच लागू होगी।',
              )}
            </p>
          )}
          <label>
            <input type="checkbox" checked={nominee} onChange={(e) => select(e.target.checked)} />
            {t('Add nominee details', 'नॉमिनी की जानकारी जोड़ें')}
          </label>
          {nominee && (
            <div className="nomineeGrid">
              <label>
                {t('Nominee name', 'नॉमिनी का नाम')}
                <input
                  name="nominee"
                  required
                  maxLength="60"
                  value={nomineeName}
                  onChange={(e) => setNomineeName(e.target.value)}
                />
              </label>
              <label>
                {t('Mobile number', 'मोबाइल नंबर')}
                <input
                  name="mobile"
                  required
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  placeholder="9876543210"
                  inputMode="numeric"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                />
                <small>{t('10-digit mobile number (starts with 6–9)', '10 अंकों का मोबाइल नंबर (6–9 से शुरू)')}</small>
              </label>
              <label>
                {t('Relationship', 'रिश्ता')}
                <input
                  name="relationship"
                  required
                  maxLength="60"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                />
              </label>
            </div>
          )}
        </section>
      </div>
      <button disabled={busy || !isDirty || invalid} className="btn primary">
        {t('Save profile', 'सेव करें')}
      </button>
    </form>
  )
}
function Payments() {
  const [status, filter] = useState('')
  const [q, search] = useState('')
  const { d, t, admin, tr, open } = useUI()
  const results = d.payments.filter(
    (p) =>
      (!status || p.status === status) &&
      matches(
        {
          ...p,
          name: d.users?.find((u) => u.id === p.owner)?.name,
          label: tr(p.status),
          methodLabel: tr(p.method),
        },
        q,
      ),
  )
  return (
    <section className="card">
      <div className="between adminTools">
        <h2>
          {admin ? t('Payment reviews', 'भुगतान की जाँच') : t('My investment requests', 'मेरी निवेश रिक्वेस्ट')}
        </h2>
        {!!d.payments.length && (
          <>
            <SearchBox
              value={q}
              onChange={search}
              label={t('Search name, bank or reference', 'नाम, बैंक या नंबर खोजें')}
            />
            <select aria-label="Payment status" value={status} onChange={(e) => filter(e.target.value)}>
              <option value="">{t('All payments', 'सभी भुगतान')}</option>
              {['Reserved', 'Pending', 'Confirmed', 'Rejected', 'Cancelled'].map((v) => (
                <option value={v} key={v}>
                  {tr(v)}
                </option>
              ))}
            </select>
            {(status || q) && (
              <button
                type="button"
                className="textLink"
                onClick={() => {
                  filter('')
                  search('')
                }}
              >
                {t('Clear filters', 'फ़िल्टर हटाएँ')}
              </button>
            )}
          </>
        )}
      </div>
      {!d.payments.length ? (
        <div className="blankState">
          <ReceiptText size={26} />
          <span>
            {admin
              ? t('No payments submitted yet.', 'अभी तक कोई भुगतान दर्ज नहीं है।')
              : t('No investment requests yet.', 'आपने अभी तक निवेश की कोई रिक्वेस्ट नहीं भेजी है।')}
          </span>
        </div>
      ) : (
        !results.length && <Empty />
      )}
      {results.map((p) => (
        <div className="between record paymentRecord" key={p.id}>
          <PaymentDetails payment={p} summary />
          <div className="actions">
            <Tag value={p.status} />
            <button className="btn" onClick={() => open('paymentDetails', p)}>
              {t('View details', 'जानकारी देखें')}
            </button>
            {p.status === 'Reserved' && (
              <>
                {!admin && (
                  <button className="btn primary" onClick={() => open('reportTransfer', p)}>
                    {t('Continue payment', 'भुगतान की जानकारी दें')}
                  </button>
                )}
                <button className="btn" onClick={() => open(admin ? 'releaseHold' : 'release', p)}>
                  {t('Cancel reservation', 'आरक्षण रद्द करें')}
                </button>
              </>
            )}
            {p.investment && (
              <button
                className="btn"
                onClick={() =>
                  open(
                    'receipt',
                    d.events.find((e) => e.ref === p.ref),
                  )
                }
              >
                {t('View receipt', 'रसीद देखें')}
              </button>
            )}
            {admin && p.status === 'Pending' && <PaymentActions p={p} />}
          </div>
        </div>
      ))}
    </section>
  )
}
function Withdrawals() {
  const [q, search] = useState('')
  const [status, filter] = useState('all')
  const { d, t, tr, open, admin, hi } = useUI()

  const labels = {
    Full: t('Full withdrawal', 'पूरे पैसे निकालना'),
    Settlement: t('Shop settlement', 'दुकान से हिसाब पूरा'),
    Principal: t('Principal renewal', 'जमा रकम दोबारा निवेश'),
    Total: t('Full renewal', 'ब्याज सहित दोबारा निवेश'),
  }
  const results = d.requests.filter(
    (w) =>
      (status === 'all' || (status === 'completed') === (w.status === 'Completed')) &&
      (matches({ ...w, name: d.users?.find((u) => u.id === w.owner)?.name }, q) ||
        labels[w.kind].toLowerCase().includes(q.trim().toLowerCase()) ||
        tr(w.status).includes(q)),
  )
  const summary = [
    [Clock3, t('In progress', 'प्रोसेस में'), d.summary.pending],
    [CircleCheck, t('Completed', 'पूरे हुए'), d.requests.length - d.summary.pending],
    [Wallet, t('Total paid out', 'कुल मिले पैसे'), money(d.summary.cashPaid, true)],
  ]
  return (
    <>
      <div className="between sectionTitle">
        <div>
          <h1>{t('Withdrawals & renewals', 'पैसे निकालना और दोबारा निवेश')}</h1>
          <p>
            {t(
              admin
                ? 'Review requests, start a shop settlement or retry a failed payout.'
                : 'Select one investment for a full withdrawal. Interest stops on the request date.',
              admin
                ? 'निकासी की रिक्वेस्ट जाँचें, दुकान से हिसाब पूरा करें या फ़ेल हुए पेमेंट दोबारा करें।'
                : 'पैसे निकालने के लिए कोई एक निवेश चुनें। रिक्वेस्ट भेजने के दिन से ब्याज रुक जाता है।',
            )}
          </p>
        </div>
        {admin ? (
          <button className="btn primary" onClick={() => open('choose')}>
            <Plus size={17} />
            {t('Shop settlement', 'दुकान से हिसाब')}
          </button>
        ) : (
          <button className="btn primary" onClick={() => open('choose')}>
            <Plus size={17} />
            {t('New request', 'नई रिक्वेस्ट')}
          </button>
        )}
      </div>
      <div className="withdrawSummary">
        {summary.map(([Icon, title, number]) => (
          <section className="card cardTitle" key={title}>
            <span>
              <Icon />
            </span>
            <div>
              <small>{title}</small>
              <b>{number}</b>
            </div>
          </section>
        ))}
      </div>
      <section className="card history">
        <div className="between adminTools">
          <h2>{t('Request history', 'अनुरोध इतिहास')}</h2>
          <SearchBox value={q} onChange={search} label={t('Search requests', 'अनुरोध खोजें')} />
          {(q || status !== 'all') && (
            <button
              type="button"
              className="textLink"
              onClick={() => {
                search('')
                filter('all')
              }}
            >
              {t('Clear filters', 'फ़िल्टर हटाएँ')}
            </button>
          )}
        </div>
        <div className="historyTabs">
          {[
            ['all', t('All', 'सभी')],
            ['pending', t('In progress', 'प्रक्रिया में')],
            ['completed', t('Completed', 'पूरे हुए')],
          ].map(([key, label]) => (
            <button key={key} aria-pressed={status === key} onClick={() => filter(key)}>
              {label}
            </button>
          ))}
        </div>
        {!results.length && <p className="empty">{t('No matching requests', 'कोई अनुरोध नहीं मिला')}</p>}
        {results.map((w) => (
          <div className="withdrawEntry" key={w.id}>
            <details>
              <summary>
                <div className="cardTitle">
                  <span>
                    <ArrowDownToLine size={20} />
                  </span>
                  <div>
                    <b>{labels[w.kind]}</b>
                    <small>
                      {w.id} · {date(w.date, hi)}
                      {admin && <> · {w.owner}</>}
                    </small>
                  </div>
                </div>
                <div className="withdrawAmount">
                  <b>{money(w.total, true)}</b>
                  <small>{w.renewal ? t('Total value', 'कुल मूल्य') : tr(w.method)}</small>
                </div>
                <Tag value={w.status} />
                <ChevronDown size={18} />
              </summary>
              <div className="withdrawDetail">
                <Row label={t('Investment ID', 'निवेश आईडी')}>{w.investment}</Row>
                {admin && <Row label={t('Investor', 'निवेशक')}>{w.owner}</Row>}
                <Row label={t('Principal', 'जमा रकम')}>
                  {money(d.items.find((i) => i.id === w.investment)?.amount, true)}
                </Row>
                <Row label={t('Interest', 'ब्याज') + ' · ' + w.rate + '%'}>{money(w.interest, true)}</Row>
                <Row label={t('Payout', 'वापस मिलने वाली रकम')}>
                  {money(w.cash, true)} · {tr(w.method)}
                </Row>
                {!!w.renewal && (
                  <Row label={t('Renewal', 'दोबारा निवेश')}>
                    {money(w.renewal, true)} · {w.round}
                  </Row>
                )}
                {w.completed && <Row label={t('Completed on', 'पूरा हुआ')}>{date(w.completed, hi)}</Row>}
                {w.ref && <Row label={t('Reference', 'रेफ़रेंस / UTR')}>{w.ref}</Row>}
                {w.renewed && <Row label={t('Renewed as', 'नया निवेश आईडी')}>{w.renewed}</Row>}
                <ol className="timeline">
                  {w.timeline.map((step, k) => (
                    <li key={k} className={step.status === 'Failed' ? 'failed' : ''}>
                      <b>{tr(step.status)}</b>
                      <small>
                        {date(step.date, hi)} {step.round}
                      </small>
                    </li>
                  ))}
                </ol>
                {d.events
                  .filter((e) => e.request === w.id)
                  .map((e) => (
                    <button key={e.id} className="textLink" onClick={() => open('receipt', e)}>
                      {e.type === 'Renewal'
                        ? t('Renewal receipt', 'दोबारा निवेश की रसीद')
                        : t('View receipt', 'रसीद देखें')}
                      <ArrowRight size={16} />
                    </button>
                  ))}
              </div>
            </details>
            {w.needsRound && (
              <div className="notice between">
                <span>
                  {admin
                    ? t(
                        'Waiting for the investor to select an eligible round.',
                        'निवेशक को पात्र राउंड चुनना होगा।',
                      )
                    : t('The chosen round is unavailable.', 'चुना गया राउंड उपलब्ध नहीं है।')}
                </span>
                {!admin && (
                  <button className="btn" onClick={() => open('reroute', w)}>
                    {t('Change round', 'राउंड बदलें')}
                  </button>
                )}
              </div>
            )}
            {admin && <ReviewActions w={w} />}
          </div>
        ))}
      </section>
      <div className="hint">
        <Info size={18} />
        {t(
          'Estimated processing time is 2–7 days. The choice of calendar or working days is still under review.',
          'पैसे वापस आने में लगभग 2–7 दिन लगते हैं। यह दिन सामान्य दिन होंगे या बैंक के काम के दिन, इस पर फ़ैसला बाकी है।',
        )}
      </div>
    </>
  )
}
function Illustration() {
  const { t } = useUI()
  const [result, show] = useState(null)
  const fields = [
    ['capital', t('Total principal', 'कुल जमा रकम'), 0],
    ['deployed', t('Capital deployed', 'व्यापार में लगा पैसा'), 0],
    ['expenses', t('Operating costs', 'दुकान का खर्च'), 0],
    ['losses', t('Losses', 'नुकसान'), 0],
  ]
  return (
    <form
      className="card stack"
      onChange={() => show(null)}
      onSubmit={async (e) => {
        e.preventDefault()
        try {
          show(
            await api({
              type: 'illustration',
              admin: true,
              ...Object.fromEntries(new FormData(e.currentTarget)),
            }),
          )
        } catch {
          show(false)
        }
      }}
    >
      <h2>{t('One-year profit and loss example', '1 साल के फ़ायदे और नुकसान का उदाहरण')}</h2>
      <div className="stats">
        {fields.map(([key, label, initial]) => (
          <label key={key}>
            {label} (₹)
            <input type="number" step=".01" min="0" name={key} required defaultValue={initial} />
          </label>
        ))}
      </div>
      <button className="btn primary">{t('Calculate example', 'हिसाब देखें')}</button>
      {result === false && (
        <p className="error">
          {t(
            'Check amounts. Deployed capital cannot exceed total principal.',
            'रकम जाँचें। व्यापार में लगा पैसा कुल जमा रकम से ज़्यादा नहीं हो सकता।',
          )}
        </p>
      )}
      {result && (
        <div>
          <Row label={t('Borrower interest at 18%', 'ग्राहक से मिला ब्याज (18%)')}>{money(result.income, true)}</Row>
          <Row label={t('Investor interest at 12%', 'निवेशक को देना ब्याज (12%)')}>{money(result.liability, true)}</Row>
          <Row label={t('Gross margin', 'कमाई का अंतर (मार्जिन)')}>{money(result.gross, true)}</Row>
          <Row label={t('Estimated result before tax', 'टैक्स से पहले अनुमानित बचत')}>
            {money(result.net, true)}
          </Row>
        </div>
      )}
    </form>
  )
}
function Reports() {
  const { d, t, hi, tr } = useUI()
  const [report, choose] = useState('items')
  const sources = {
    items: t('Investments & maturities', 'निवेश और समय पूरा होने का हिसाब'),
    requests: t('Withdrawals & renewals', 'निकासी और दोबारा निवेश'),
    payments: t('Payment decisions', 'पेमेंट के फ़ैसले'),
    events: t('Transactions', 'लेनदेन'),
    reserves: t('Reserve history', 'कैश रिज़र्व का रिकॉर्ड'),
    audit: t('Audit log', 'ऑडिट रिकॉर्ड'),
  }
  const rows = d[report]
  const download = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { unit: 'INR paise', date: d.date, rows },
            (key, value) => (key === 'senderUpi' ? undefined : value),
            2,
          ),
        ],
        {
          type: 'application/json',
        },
      ),
    )
    a.download = report + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 500)
  }
  const downloadCsv = () => {
    if (!rows.length) return
    const safeCell = (val) => {
      const raw = val == null ? '' : typeof val === 'object' ? JSON.stringify(val) : String(val)
      const guarded = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw
      return '"' + guarded.replaceAll('"', '""') + '"'
    }
    const keys = [...new Set(rows.flatMap((r) => Object.keys(r).filter((k) => k !== 'senderUpi')))]
    const csv = [keys.join(','), ...rows.map((r) => keys.map((k) => safeCell(r[k])).join(','))].join('\r\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = report + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 500)
  }
  return (
    <>
      <details>
        <summary>{t('Profit calculator', 'लाभ कैलकुलेटर')}</summary>
        <Illustration />
      </details>
      <section className="card stack">
        <h2>{t('Financial reports', 'वित्तीय रिपोर्ट')}</h2>
        <select aria-label="Report" value={report} onChange={(e) => choose(e.target.value)}>
          {Object.entries(sources).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <div className="actions">
          <button className="btn" disabled={!rows.length} onClick={download}>
            <Download size={16} />
            JSON · {rows.length}
          </button>
          <button className="btn" disabled={!rows.length} onClick={downloadCsv}>
            <Download size={16} />
            CSV / Excel · {rows.length}
          </button>
        </div>
        {!rows.length && <Empty />}
        <div className="reportList">
          {rows.map((r, n) => {
            const rawState = report === 'audit' ? r.state : r.status || r.type
            const tagState = report === 'audit' && rawState && !/^[A-Za-z ]+$/.test(rawState) ? '' : rawState
            const detail =
              report === 'audit'
                ? [tr(r.actor), tr(r.type), r.subject, !tagState && rawState].filter(Boolean).join(' · ')
                : [r.owner, r.request, r.ref, r.maturity && date(r.maturity, hi)].filter(Boolean).join(' · ')
            return (
              <div className="reportRow" key={n}>
                <div>
                  <b>{r.id || '#' + (n + 1)}</b>
                  <small>{date(r.date, hi)}</small>
                </div>
                <div className="muted">{detail || '—'}</div>
                {tagState ? <Tag value={tagState} /> : <span />}
                <strong>{report === 'audit' ? '—' : money(r.amount ?? r.total, true)}</strong>
              </div>
            )
          })}
        </div>
      </section>
      <p className="notice">
        {t(
          'Illustration only. At full deployment and recovery for one year, 18% borrower interest less 12% investor interest leaves 6 percentage points before expenses, taxes and losses. Actual profit data is unavailable.',
          'यह सिर्फ़ एक उदाहरण है। साल भर पूरा पैसा व्यापार में लगने और पूरी वसूली होने पर 18% ग्राहक ब्याज में से 12% निवेशक ब्याज देकर 6% बचता है। खर्च, टैक्स और नुकसान अलग हैं।',
        )}
      </p>
    </>
  )
}
export function Support({ policy }) {
  const { d, t, community } = useUI()
  const keyRules = [
    [
      t('Minimum investment', 'कम से कम निवेश'),
      '₹2,000',
      t('Up to the remaining round limit. Multiple entries allowed.', 'राउंड में बची रकम तक कितना भी। एक से ज़्यादा निवेश भी कर सकते हैं।'),
    ],
    [
      t('Interest structure', 'ब्याज के नियम'),
      t('12% / 7% / 0%', '12% · 7% · 0%'),
      t('12% at 12 months · 7% early after 1 month · 0% under 1 month.', '12 महीने पर 12% · 1–12 महीने में निकालने पर 7% · 1 महीने से पहले 0%।'),
    ],
    [
      t('Payouts & charges', 'निकासी और चार्ज'),
      t('₹0 Fee · 2–7 days', '₹0 फ़ीस · 2–7 दिन'),
      t('Manual bank statement check. No platform fees or hidden charges.', 'बैंक स्टेटमेंट से जाँच के बाद सीधा भुगतान। कोई अलग चार्ज नहीं है।'),
    ],
  ]
  const steps = [
    [
      t('Complete profile & bank', 'प्रोफ़ाइल और बैंक भरें'),
      t('Save your legal name, mobile, age (18+), state and UPI/bank once.', 'अपना सही नाम, मोबाइल, उम्र (18+), राज्य और UPI/बैंक एक बार सेव करें।'),
    ],
    [
      t('Reserve & transfer', 'रकम तय करें और भेजें'),
      t('Pick an open round, enter amount (₹2,000+) and pay via the shown UPI QR or bank.', 'खुला राउंड चुनें, रकम डालें और स्क्रीन पर दिख रहे Sunaar Khata QR या बैंक में भेजें।'),
    ],
    [
      t('Admin confirmation', 'एडमिन द्वारा जाँच'),
      t('Interest begins from the date the admin confirms your credit in the bank.', 'एडमिन द्वारा बैंक में पैसा कन्फ़र्म होते ही आपका ब्याज शुरू हो जाता है।'),
    ],
    [
      t('Withdraw or renew', 'निकासी या दोबारा निवेश'),
      t('Request full withdrawal of an entry anytime, or renew after 12 months.', 'ज़रूरत पर कभी भी पूरा पैसा निकालें, या 12 महीने पूरे होने पर दोबारा निवेश करें।'),
    ],
  ]
  const risks = [
    [
      t('Full withdrawal & interest freeze', 'निकासी और ब्याज रुकने का नियम'),
      t(
        'Only full withdrawal of an individual investment is supported (no partial withdrawal). Interest freezes on the day you request withdrawal.',
        'एक निवेश की पूरी रकम एक साथ निकलती है (आधा नहीं)। निकासी की रिक्वेस्ट भेजते ही उसी दिन से ब्याज जुड़ना बंद हो जाता है।',
      ),
    ],
    [
      t('Payment safety rules', 'पेमेंट सुरक्षा नियम'),
      t(
        'Pay only to the verified business UPI/bank shown inside your reservation. Never share OTPs, passwords, or private bank info in WhatsApp groups.',
        'पैसे केवल अपनी रिक्वेस्ट में दिख रहे वेरिफ़ाइड खाते/QR में ही भेजें। किसी को OTP, पासवर्ड या WhatsApp ग्रुप में निजी बैंक विवरण कभी न दें।',
      ),
    ],
  ]
  const faqs = [
    [
      t('How is capital used?', 'निवेश के पैसे कहाँ लगते हैं?'),
      t(
        'Capital is used for loans against gold and silver jewellery. Only transfer to the business account shown in your reservation. Check the account holder name first.',
        'यह पैसा सोने और चाँदी के गहने गिरवी रखकर लोगों को कर्ज़ देने में इस्तेमाल होता है। पैसे हमेशा अपनी रिक्वेस्ट में दिख रहे खाते में ही भेजें और पहले खाते का नाम मिला लें।',
      ),
    ],
    [
      t('How are estimates calculated?', 'ब्याज का हिसाब कैसे होता है?'),
      t(
        'Interest starts on admin confirmation. Early settlement uses elapsed days divided by 365 and rounds to the nearest paisa. The one-month cutoff uses the calendar anniversary or month end.',
        'एडमिन द्वारा पेमेंट कन्फ़र्म होते ही ब्याज शुरू होता है। समय से पहले निकालने पर जितने दिन पैसा रहा (दिन ÷ 365) के हिसाब से ब्याज बनता है। 1 महीने की गिनती अगले महीने की उसी तारीख से होती है।',
      ),
    ],
    [
      t('Renewals & payment methods', 'दोबारा निवेश और पेमेंट के तरीके'),
      t(
        'At maturity withdraw in full, renew principal or renew principal plus interest. Renewal needs consent and an open round with capacity. Transfers use UPI or bank transfer and are checked manually.',
        '12 महीने पूरे होने पर आप पूरा पैसा निकाल सकते हैं, सिर्फ़ जमा राशि दोबारा लगा सकते हैं, या ब्याज सहित पूरा पैसा दोबारा लगा सकते हैं (बशर्ते नया राउंड खुला हो)। पैसे UPI या बैंक से लिए-दिए जाते हैं।',
      ),
    ],
    [
      t('Privacy & nominee claims', 'प्राइवेसी और नॉमिनी नियम'),
      t(
        'Firebase manages sign-in. Profiles, KYC, bank details, nominee details and transactions are stored securely on Cloudflare and visible only to the account holder and authorised admin. Nominee claims require document and succession verification.',
        'आपकी प्रोफ़ाइल, KYC, बैंक जानकारी और नॉमिनी का रिकॉर्ड पूरी तरह सुरक्षित रहता है और सिर्फ़ आपको व एडमिन को दिखता है। नॉमिनी को पैसे मिलने के लिए ज़रूरी कागज़ात की जाँच होगी।',
      ),
    ],
  ]
  return (
    <>
      <div className="between sectionTitle">
        <div>
          <h1>{policy ? t('Terms & risk disclosures', 'शर्तें और जोखिम') : t('Help, rules & FAQs', 'मदद, नियम और सवाल-जवाब')}</h1>
          <p>
            {t(
              'Understand how Sunaar Khata works, interest rules, withdrawal conditions and risks in plain language.',
              'आसान भाषा में समझें कि Sunaar Khata कैसे काम करता है, ब्याज कैसे मिलता है और इसके जोखिम क्या हैं।',
            )}
          </p>
        </div>
      </div>

      <div className="policySummaryGrid">
        {keyRules.map(([label, value, desc]) => (
          <section key={label} className="card stack policyStatCard">
            <small>{label}</small>
            <strong>{value}</strong>
            <p>{desc}</p>
          </section>
        ))}
      </div>

      <section className="card stack">
        <h2>{t('How Sunaar Khata works (4 simple steps)', 'ऐप कैसे काम करता है? (4 आसान कदम)')}</h2>
        <div className="policySteps">
          {steps.map(([title, body], idx) => (
            <div key={title} className="policyStep">
              <span className="ruleIndex">0{idx + 1}</span>
              <div>
                <strong>{title}</strong>
                <p>{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card stack riskSectionCard">
        <div className="riskHeading">
          <ShieldAlert size={20} />
          <h2>{t('Important terms & safety rules · SK-1', 'ज़रूरी शर्तें और सुरक्षा नियम · SK-1')}</h2>
        </div>
        <div className="riskGrid">
          {risks.map(([title, body]) => (
            <div key={title} className="riskItem">
              <strong>{title}</strong>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>{t('Frequently asked questions', 'अक्सर पूछे जाने वाले सवाल')}</h2>
        {faqs.map(([q, a], i) => (
          <details key={q} open={policy || i === 0}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <section className="card stack">
        <h2>{t('Official support & contact', 'आधिकारिक सहायता और संपर्क')}</h2>
        <div className="compact">
          <Row label={t('Business name', 'व्यवसाय का नाम')}>
            {d?.support?.name || d?.businessAccount?.name || 'Sunaar Khata Jewellers'}
          </Row>
          <Row label={t('Support mobile', 'सपोर्ट मोबाइल')}>
            {d?.support?.phone ? (
              <span className="actions">
                <a className="textLink" href={'tel:+91' + d.support.phone}>
                  +91 {d.support.phone}
                </a>
                <a
                  className="textLink"
                  href={'https://wa.me/91' + d.support.phone}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp <ArrowUpRight size={14} />
                </a>
              </span>
            ) : (
              '—'
            )}
          </Row>
          <Row label={t('Support email', 'सपोर्ट ईमेल')}>
            {d?.support?.email ? (
              <a className="textLink" href={'mailto:' + d.support.email}>
                {d.support.email}
              </a>
            ) : (
              '—'
            )}
          </Row>
          <Row label={t('Support hours', 'सहायता समय')}>
            {d?.support?.hours || t('Mon–Sat · 10:00 AM – 7:00 PM IST', 'सोम–शनि · सुबह 10:00 – शाम 7:00 बजे')}
          </Row>
          {d?.support?.address && <Row label={t('Shop address', 'दुकान का पता')}>{d.support.address}</Row>}
          <Row label={t('Account storage', 'खाता और डेटा')}>
            {t('Verified portal records only · Never share OTP or passwords', 'केवल ऐप का वेरिफ़ाइड रिकॉर्ड · OTP या पासवर्ड कभी साझा न करें')}
          </Row>
        </div>
        <p>
          {t(
            'Public updates only in the community group. Keep personal, bank and investment details private.',
            'कम्युनिटी ग्रुप में केवल सामान्य सूचनाएँ रहेंगी। निजी, बैंक और निवेश जानकारी साझा न करें।',
          )}
        </p>
        {community && (
          <a className="btn" href={community} target="_blank" rel="noreferrer">
            WhatsApp Community <ArrowUpRight size={16} />
          </a>
        )}
      </section>
    </>
  )
}
export default function Pages({ page }) {
  const { d, admin, t, open, tr } = useUI()
  const [filter, setFilter] = useState(0)
  const [query, search] = useState('')
  switch (page) {
    case 'rounds':
      return (
        <>
          <div className="between sectionTitle">
            <div>
              <h1>{admin ? t('Funding overview', 'फ़ंडिंग की स्थिति') : t('New investment', 'नया निवेश')}</h1>
              <p>
                {admin
                  ? t(
                      'Minimum ₹2,000 per investment. Only confirmed payments count toward the target.',
                      'प्रति निवेश न्यूनतम ₹2,000। केवल पुष्ट भुगतान लक्ष्य में जुड़ते हैं।',
                    )
                  : d.rounds.some((r) => r.status === 'Open')
                    ? t(
                        'Choose an open round. Reserve at least ₹2,000 before transferring money.',
                        'खुले राउंड में “निवेश करें” दबाएँ। भुगतान से पहले कम से कम ₹2,000 की रकम तय करें।',
                      )
                    : t(
                        'No round is open. You can invest here when the admin opens a round.',
                        'अभी निवेश बंद है। एडमिन के राउंड खोलते ही आप यहाँ निवेश कर सकेंगे।',
                      )}
              </p>
            </div>
            {admin && (
              <button className="btn primary" onClick={() => open('round')}>
                <Plus size={16} />
                {t('Create round', 'राउंड बनाएं')}
              </button>
            )}
          </div>
          {!d.rounds.length && (
            <section className="card">
              <Empty />
            </section>
          )}
          <div className="cards roundGrid">
            {(admin
              ? d.rounds
              : [...d.rounds].sort((a, b) => Number(b.status === 'Open') - Number(a.status === 'Open'))
            ).map((r) => (
              <RoundCard key={r.id} r={r} />
            ))}
          </div>
          <div className="hint">
            <Info size={18} />
            {t(
              'Pay only to the account shown for your reservation. After paying, submit your UPI ID, bank account ending or a screenshot.',
              'रकम तय करने पर जो खाता दिखे, उसी में पैसे भेजें। फिर अपनी UPI ID, खाते के आखिरी 4 अंक या स्क्रीनशॉट भेजें।',
            )}
          </div>
          <Payments />
        </>
      )
    case 'investments':
      return (
        <>
          <SearchBox value={query} onChange={search} />
          <div className="actions">
            {[t('All', 'सभी'), t('Active', 'सक्रिय'), t('Completed', 'पूरे')].map((x, i) => (
              <button
                key={x}
                className={'btn ' + (i === filter ? 'chosen' : '')}
                onClick={() => setFilter(i)}
              >
                {x}
              </button>
            ))}
          </div>
          <InvestmentTable
            items={d.items.filter(
              (i) =>
                matches(
                  {
                    ...i,
                    label: tr(i.status),
                    requestStatus: tr(d.requests.find((w) => w.id === i.request)?.status),
                  },
                  query,
                ) &&
                (!filter || (filter === 1 ? !i.closed : i.closed)),
            )}
          />
          <p className="muted">
            {t(
              'Open an investment for its certificate, withdrawal options and history.',
              'प्रमाणपत्र, निकासी और इतिहास के लिए निवेश खोलें।',
            )}
          </p>
        </>
      )
    case 'transactions':
      return <Activity />
    case 'withdrawals':
      return <Withdrawals />
    case 'calculator':
      return <Calculator />
    case 'profile':
      return <Profile key={JSON.stringify(d.profile)} />
    case 'admin':
      return <Admin />
    case 'reports':
      return <Reports />
    case 'users':
      return <Investors />
    case 'account':
      return <BusinessAccount />
    case 'payments':
      return <Payments />
    default:
      return <Support policy={page === 'policies'} />
  }
}
