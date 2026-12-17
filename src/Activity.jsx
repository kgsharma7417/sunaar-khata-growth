import { useState } from 'react'
import { Download, ArrowDownLeft, ArrowUpRight, RefreshCw } from 'lucide-react'
import { money, useUI, Transactions } from './ui'
import { SearchBox, matches } from './Admin'

function exportLedger(events) {
  const headers = [
    'Transaction',
    'Date',
    'Investor ID',
    'Investment',
    'Round',
    'Payment',
    'Request',
    'Type',
    'Instruction',
    'Method',
    'Amount (INR)',
    'Reference',
  ]
  const lines = events.map((e) => [
    e.id,
    e.date,
    e.owner,
    e.investment,
    e.round,
    e.payment,
    e.request,
    e.type,
    e.kind,
    e.method,
    (e.amount / 100).toFixed(2),
    e.ref,
  ])
  const cell = (v) => {
    const text = String(v ?? '')
    return '"' + (/^[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'
  }
  const content = [headers, ...lines].map((line) => line.map(cell).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob(['\ufeff', content], { type: 'text/csv;charset=utf-8' }))
  a.download = 'transactions.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export default function Activity() {
  const { d, t, tr } = useUI()
  const [q, search] = useState('')
  const [type, select] = useState('')
  const [from, start] = useState('')
  const [to, end] = useState('')
  const invalid = from && to && from > to
  const rows = d.events.filter(
    (e) =>
      (!type || (type === 'Settlement' ? e.kind === type : e.type === type && e.kind !== 'Settlement')) &&
      (!from || e.date >= from) &&
      (!to || e.date <= to) &&
      matches(
        {
          ...e,
          name: d.users?.find((u) => u.id === e.owner)?.name,
          amount: (e.amount / 100).toFixed(2),
          label: tr(e.type),
          instruction: tr(e.kind),
          mode: tr(e.method),
        },
        q,
      ),
  )
  const sum = (...types) =>
    money(
      rows.reduce((n, e) => (types.includes(e.type) ? n + e.amount : n), 0),
      true,
    )
  const totals = [
    [ArrowDownLeft, t('Invested', 'कुल जमा'), sum('Investment')],
    [ArrowUpRight, t('Paid out', 'वापस मिले'), sum('Withdrawal', 'Interest')],
    [RefreshCw, t('Renewed', 'दोबारा निवेश'), sum('Renewal')],
  ]
  return (
    <>
      <div className="between sectionTitle">
        <div>
          <h1>{t('Transaction history', 'लेनदेन का हिसाब')}</h1>
          <p>
            {t(
              'Only confirmed entries appear here. Select a transaction for its receipt.',
              'यहाँ केवल पक्के हो चुके लेनदेन दिखते हैं। रसीद देखने के लिए किसी भी एंट्री पर क्लिक करें।',
            )}
          </p>
        </div>
        <button className="btn" disabled={!rows.length} onClick={() => exportLedger(rows)}>
          <Download size={16} />
          {t('Export CSV', 'CSV डाउनलोड')}
        </button>
      </div>
      <div className="withdrawSummary">
        {totals.map(([Icon, label, amount]) => (
          <section key={label} className="card cardTitle">
            <span>
              <Icon />
            </span>
            <div>
              <small>{label}</small>
              <b>{amount}</b>
            </div>
          </section>
        ))}
      </div>
      <section className="card history">
        <div className="ledgerFilters">
          <SearchBox
            value={q}
            onChange={search}
            label={t('Search ID, reference or amount', 'आईडी, UTR या रकम खोजें')}
          />
          <label>
            {t('Type', 'प्रकार')}
            <select value={type} onChange={(e) => select(e.target.value)}>
              <option value="">{t('All types', 'सभी प्रकार')}</option>
              {['Investment', 'Withdrawal', 'Settlement', 'Interest', 'Renewal'].map((v) => (
                <option key={v} value={v}>
                  {tr(v)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('From', 'से')}
            <input type="date" value={from} onChange={(e) => start(e.target.value)} />
          </label>
          <label>
            {t('To', 'तक')}
            <input type="date" value={to} onChange={(e) => end(e.target.value)} />
          </label>
        </div>
        <div className="between ledgerTitle">
          <h2>
            {t('Transactions', 'लेनदेन')} <span className="count">{rows.length}</span>
          </h2>
          {(type || q || from || to) && (
            <button
              className="textLink"
              onClick={() => {
                search('')
                select('')
                start('')
                end('')
              }}
            >
              {t('Clear filters', 'फ़िल्टर हटाएँ')}
            </button>
          )}
        </div>
        {invalid ? (
          <p role="alert" className="error">
            {t('End date must be on or after the start date.', 'अंतिम तारीख शुरुआत से पहले नहीं हो सकती।')}
          </p>
        ) : !rows.length && d.events.length ? (
          <p className="empty">{t('No matching transactions', 'कोई मेल खाता लेनदेन नहीं मिला')}</p>
        ) : (
          <Transactions events={rows} />
        )}
      </section>
    </>
  )
}
