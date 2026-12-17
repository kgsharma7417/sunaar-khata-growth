import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  Wallet,
  Layers,
  ArrowDownToLine,
  ArrowLeftRight,
  Calculator,
  UserRound,
  CircleHelp,
  Bell,
  Globe2,
  ChevronDown,
  Menu,
  X,
  ShieldCheck,
  ArrowUpRight,
  Users,
  ChartNoAxesCombined,
  ClipboardCheck,
  ChevronRight,
  MessageCircle,
  FileText,
  Landmark,
} from 'lucide-react'
import '@fontsource-variable/manrope'
import '@fontsource-variable/playfair-display'
import '@fontsource-variable/playfair-display/wght-italic.css'
import './style.css'
import { api, watchAuth, logout } from './services'
import { UI, words } from './ui'
import Home from './Home'
import Brand from './Brand'
import Dashboard from './Dashboard'
import Pages from './Pages'
import Dialogs from './Dialogs'
import './readability.css'
import './ledger.css'

const investor = [
  ['dashboard', LayoutDashboard, 'Dashboard', 'डैशबोर्ड'],
  ['investments', Wallet, 'My Investments', 'मेरे निवेश'],
  ['rounds', Layers, 'New investment', 'नया निवेश'],
  ['withdrawals', ArrowDownToLine, 'Withdrawals', 'पैसे निकालें'],
  ['transactions', ArrowLeftRight, 'Transactions', 'लेनदेन'],
  ['calculator', Calculator, 'Calculator', 'कैलकुलेटर'],
  ['profile', UserRound, 'Profile & Nominee', 'प्रोफ़ाइल और नॉमिनी'],
  ['support', CircleHelp, 'Help & Support', 'मदद और सपोर्ट'],
  ['policies', FileText, 'Policies & Risks', 'नियम और जोखिम'],
]
const management = [
  ['admin', LayoutDashboard, 'Admin overview', 'एडमिन डैशबोर्ड'],
  ['admin-rounds', Layers, 'Funding Rounds', 'फ़ंडिंग राउंड'],
  ['admin-payments', ClipboardCheck, 'Payments', 'आए हुए पेमेंट'],
  ['admin-withdrawals', ArrowDownToLine, 'Withdrawals', 'निकासी रिक्वेस्ट'],
  ['admin-investments', Wallet, 'Investments', 'सभी निवेश'],
  ['admin-users', Users, 'Investors', 'निवेशक लोग'],
  ['admin-account', Landmark, 'Bank & UPI Setup', 'बैंक व UPI सेटअप'],
  ['admin-transactions', ArrowLeftRight, 'Transactions', 'लेनदेन'],
  ['admin-reports', ChartNoAxesCombined, 'Reports & Audit', 'रिपोर्ट और हिसाब'],
]
const community = import.meta.env.VITE_COMMUNITY_URL
const errors = {
  sender: [
    'Check your own UPI ID or the last four digits of the sending account.',
    'अपनी UPI ID या पैसे भेजने वाले खाते के आखिरी 4 अंक जाँचें।',
  ],
  image: [
    'Choose a clear JPG, PNG or WebP screenshot up to 10 MB.',
    'साफ़ JPG, PNG या WebP स्क्रीनशॉट चुनें (10 MB तक)।',
  ],
  duplicateImage: [
    'This screenshot has already been submitted. Check your requests. Do not pay twice.',
    'यह स्क्रीनशॉट पहले ही भेजा जा चुका है। अपनी रिक्वेस्ट देखें, दोबारा पैसे न भेजें।',
  ],
  destination: [
    'Check the payee name, UPI ID or bank account, repeated number and IFSC.',
    'खाते का नाम, UPI ID या बैंक खाता नंबर, दोबारा भरा नंबर और IFSC सही से जाँचें।',
  ],
  reviewRequired: ['Admin profile review is pending.', 'अभी एडमिन द्वारा आपकी प्रोफ़ाइल की जाँच बाकी है।'],
  reserved: ['Finish your existing payment request first.', 'पहले अपनी चल रही पेमेंट रिक्वेस्ट पूरी करें।'],
  statement: [
    'Check the statement. The amount or UTR does not match.',
    'बैंक स्टेटमेंट मिलाएँ। रकम या UTR नंबर मेल नहीं खा रहा।',
  ],
  consent: ['Please confirm the details.', 'कृपया बॉक्स पर टिक करके पुष्टि करें।'],
  connection: [
    'Can’t reach the server. Check your connection and refresh before retrying.',
    'सर्वर से कनेक्शन नहीं हो पाया। इंटरनेट जाँचें और पेज रीफ़्रेश करें।',
  ],
  limit: [
    'Enter at least ₹2,000 and stay within the available limit.',
    'कम से कम ₹2,000 भरें और राउंड में बची हुई रकम से ज़्यादा न डालें।',
  ],
  duplicate: [
    'This reference is already recorded. Check your requests before proceeding.',
    'यह UTR नंबर पहले से दर्ज है। अपनी रिक्वेस्ट जाँच लें, दोबारा पैसे न भेजें।',
  ],
  reference: ['Enter the bank reference with 8–35 letters and digits.', 'बैंक रेफ़रेंस / UTR के 8 से 35 अक्षर व अंक भरें।'],
  stale: [
    'Records changed. Review the latest details before confirming again.',
    'रिकॉर्ड अपडेट हो गए हैं। नई जानकारी देखकर फिर से कन्फ़र्म करें।',
  ],
  reserve: [
    'Check the reserve and payouts in progress before transferring.',
    'पैसे भेजने से पहले उपलब्ध कैश रिज़र्व और बाकी भुगतान जाँच लें।',
  ],
  unavailable: ['This round is unavailable.', 'यह राउंड अभी उपलब्ध नहीं है।'],
  undecided: ['This rule is still under review.', 'इस नियम पर अभी फ़ैसला बाकी है।'],
  denied: ['Admin access required.', 'इस पेज के लिए एडमिन लॉगिन ज़रूरी है।'],
  mobile: ['Enter a valid 10-digit mobile number.', '10 अंकों का सही मोबाइल नंबर डालें।'],
  dob: ['Investor must be at least 18 years old. Check the date of birth.', 'निवेशक की उम्र कम से कम 18 साल होनी चाहिए। जन्म की तारीख जाँचें।'],
  payout: ['Check your UPI ID, bank account numbers, and 11-character IFSC.', 'अपनी UPI ID, बैंक खाता नंबर और 11 अक्षरों का IFSC जाँचें।'],
  amount: ['Enter a positive amount with up to two decimals.', 'सही रकम भरें (ज़्यादा से ज़्यादा 2 दशमलव तक)।'],
  payer: ['Enter a name using letters, not just numbers.', 'नाम में अक्षर लिखें, सिर्फ़ नंबर नहीं।'],
}
const route = () => (location.hash === '#superadmin' ? 'admin' : location.hash.slice(1) || 'home')
function App() {
  const [hi, language] = useState(localStorage.getItem('lang') === 'hi')
  const t = (en, h) => (hi ? h : en)
  const tr = (v) => (hi ? words[v] || v : v)
  const [page, navigate] = useState(route)
  const admin = page.startsWith('admin')
  const [d, setData] = useState(null)
  const [menu, toggle] = useState(false)
  const [dialog, show] = useState(null)
  const [error, warn] = useState('')
  const [restricted, restrict] = useState(false)
  const [busy, lock] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [session, login] = useState(null)
  const publicPage = ['home', 'learn', 'faq', 'terms', 'login', 'register'].includes(page)
  const [notice, flash] = useState(false)
  const [seen, mark] = useState(-1)
  const [popover, drop] = useState('')
  const seq = useRef(0)
  const [syncFailed, setSyncFailed] = useState(false)
  const [lastChange, announce] = useState('')
  const [toastMsg, setToastMsg] = useState('')
  const nav = admin ? management : investor
  const current = nav.find((n) => n[0] === page) || nav[0]
  useEffect(() => {
    document.title = publicPage ? 'Sunaar Khata' : t(current[2], current[3]) + ' | Sunaar Khata'
  }, [page, hi])
  const close = () => {
    show(null)
    warn('')
  }
  const open = (type, item, extra) => {
    warn('')
    drop('')
    show({ type, item, extra, revision: d.revision })
    if (type === 'alerts') {
      mark(d.revision)
    }
  }
  const fail = (e) =>
    warn(t(...(errors[e.message] || ['Check the details and try again.', 'जानकारी जाँच कर फिर कोशिश करें।'])))
  function clearPrivateData() {
    ++seq.current
    setData(null)
    show(null)
    drop('')
    toggle(false)
    flash(false)
    announce('')
    setToastMsg('')
    mark(-1)
    setHidden(false)
    setSyncFailed(false)
    restrict(false)
    lock(false)
  }
  function sessionError(reason) {
    clearPrivateData()
    if (reason === 'denied') {
      restrict(true)
      return
    }
    login(false)
    warn(t('Your session expired. Sign in again.', 'सत्र समाप्त हो गया। दोबारा लॉगिन करें।'))
    logout().catch(() => {})
  }
  async function run(action) {
    const n = ++seq.current
    warn('')
    lock(true)
    try {
      const result = await api({
        admin,
        viewer: d?.admin === admin ? d.profile.id : undefined,
        revision: dialog?.revision ?? d?.revision,
        ...action,
      })
      if (n !== seq.current) return
      if (result.redirect) {
        location.hash = result.redirect
        return
      }
      setData(result)
      setSyncFailed(false)
      if (action.type !== 'load') {
        close()
        if (action.type === 'submit') {
          const held = result.payments.find((p) => p.status === 'Reserved')
          if (held) show({ type: 'reportTransfer', item: held, revision: result.revision })
        }
        announce(
          action.type === 'review' && action.state === 'Completed'
            ? t('Completed · View transactions', 'पूरा हुआ · लेनदेन देखें')
            : action.type === 'payment' && action.state === 'Confirmed'
              ? t('Confirmed · View transactions', 'पुष्टि हुई · लेनदेन देखें')
              : '',
        )
        const toastLabels = {
          profile: t('Profile saved', 'प्रोफ़ाइल सेव हो गई'),
          submit: t('Amount reserved · Enter payment details', 'रकम तय हो गई · अब पेमेंट की जानकारी दें'),
          reportTransfer: t('Payment details submitted for review', 'पेमेंट की जानकारी जाँच के लिए भेज दी गई'),
          release: t('Reservation cancelled', 'बुकिंग रद्द हो गई'),
          releaseHold: t('Reservation released', 'बुकिंग हटा दी गई'),
          round: t('Funding round created', 'नया फ़ंडिंग राउंड बन गया'),
          business: t('Receiving Bank & UPI details saved', 'बैंक व UPI की जानकारी सेव हो गई'),
          state: t('Round status updated', 'राउंड का स्टेटस बदल गया'),
          reserve: t('Reserve balance updated', 'कैश रिज़र्व अपडेट हो गया'),
          verify: t('Investor profile verified', 'निवेशक प्रोफ़ाइल की जाँच पूरी हुई'),
          withdraw: t('Withdrawal request submitted', 'पैसे निकालने की रिक्वेस्ट भेज दी गई'),
          settle: t('Shop settlement started', 'दुकान से हिसाब शुरू किया गया'),
          reroute: t('Renewal round updated', 'दोबारा निवेश का राउंड बदल गया'),
          review: t('Withdrawal stage updated', 'निकासी का स्टेटस अपडेट हुआ'),
          payment: t('Payment decision recorded', 'पेमेंट पर फ़ैसला सेव हो गया'),
        }
        setToastMsg(toastLabels[action.type] || t('Record saved', 'रिकॉर्ड सेव हुआ'))
        localStorage.setItem('ledgerChanged', String(Date.now()))
        flash(true)
        setTimeout(() => flash(false), 2500)
      }
    } catch (e) {
      if (n !== seq.current) return
      if (e.message === 'stale') {
        close()
        await run({ type: 'load' })
        fail(e)
        return
      }
      if (['login', 'denied'].includes(e.message)) return sessionError(e.message)
      if (action.type === 'load') {
        warn(t('Could not refresh the records. Please try again.', 'रिकॉर्ड अपडेट नहीं हो पाए। फिर से कोशिश करें।'))
      } else fail(e)
    } finally {
      if (n === seq.current) lock(false)
    }
  }
  useEffect(() => {
    const subscription = watchAuth((uid) => {
      clearPrivateData()
      login(uid)
    }).catch(() => warn('Cannot connect. Check the server and Firebase configuration.'))
    const move = () => {
      flash(false)
      restrict(false)
      navigate(route())
      close()
      toggle(false)
      drop('')
      window.scrollTo(0, 0)
    }
    const esc = (e) => {
      if (e.key === 'Escape') {
        toggle(false)
        drop('')
      }
    }
    window.addEventListener('hashchange', move)
    window.addEventListener('keydown', esc)
    return () => {
      subscription.then((unsubscribe) => unsubscribe?.())
      window.removeEventListener('hashchange', move)
      window.removeEventListener('keydown', esc)
    }
  }, [])
  useEffect(() => {
    if (!d?.admin) return
    const expired = () => {
      if (Date.now() >= d.expiresAt) sessionError('login')
    }
    const timer = setTimeout(expired, Math.max(0, d.expiresAt - Date.now()))
    document.addEventListener('visibilitychange', expired)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', expired)
    }
  }, [d?.expiresAt])
  useEffect(() => {
    if (session && !publicPage) run({ type: 'load' })
    else {
      ++seq.current
      setData(null)
      lock(false)
    }
  }, [session, page])
  // Read-only refreshes never retry a financial action or replace a confirmation in progress.
  useEffect(() => {
    if (!session || publicPage || busy || !d || d.admin !== admin || dialog || restricted) return
    let alive = true,
      checking = false
    const refresh = async () => {
      if (document.hidden || checking) return
      checking = true
      const version = seq.current
      try {
        const result = await api({ type: 'load', admin, since: d.revision, viewer: d.profile.id })
        if (!alive || version !== seq.current) return
        setSyncFailed(false)
        if (result.redirect) location.hash = result.redirect
        else if (!result.unchanged) setData(result)
      } catch (e) {
        if (alive && version === seq.current) {
          if (['login', 'denied'].includes(e.message)) sessionError(e.message)
          else setSyncFailed(true)
        }
      } finally {
        checking = false
      }
    }
    const receive = (e) => {
      if (e.key === 'ledgerChanged') refresh()
    }
    const timer = setInterval(refresh, 5000)
    window.addEventListener('storage', receive)
    window.addEventListener('focus', refresh)
    window.addEventListener('online', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      alive = false
      clearInterval(timer)
      window.removeEventListener('storage', receive)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [session, page, busy, d, dialog, restricted])
  useEffect(() => {
    document.documentElement.lang = hi ? 'hi' : 'en'
    localStorage.setItem('lang', hi ? 'hi' : 'en')
  }, [hi])
  const changeLang = () => {
    language(!hi)
    drop('')
  }
  async function enter(target) {
    restrict(false)
    location.hash = target
  }
  async function signOut() {
    ++seq.current
    lock(true)
    try {
      await logout()
    } catch (e) {
      lock(false)
      fail(e)
      return false
    }
    login(false)
    clearPrivateData()
    close()
    location.hash = 'home'
    return true
  }
  if (publicPage || session === false)
    return (
      <UI.Provider value={{ t, tr, hi, busy, error, community }}>
        <Home page={page} session={session} enter={enter} signOut={signOut} changeLang={changeLang} />
      </UI.Provider>
    )
  if (restricted)
    return (
      <main className="center">
        <section className="card stack login">
          <ShieldCheck className="gold" size={33} />
          <h2>{t('Superadmin access only', 'केवल सुपरएडमिन के लिए')}</h2>
          <p>
            {t(
              'Use the verified owner account. For first access, sign in with Google.',
              'इस पेज के लिए मालिक के सत्यापित खाते से लॉगिन करें।',
            )}
          </p>
          {error && <p role="alert">{error}</p>}
          <button
            className="btn primary"
            onClick={async () => {
              if (await signOut()) location.hash = 'admin'
            }}
          >
            {t('Switch account', 'खाता बदलें')}
          </button>
          <a className="textLink" href="#dashboard">
            {t('Back to dashboard', 'डैशबोर्ड पर जाएँ')}
          </a>
        </section>
      </main>
    )
  if (!d || d.admin !== admin)
    return (
      <div className="center loadingShell">
        <div className="loadingEmblem">
          <img src="/sunaar-khata-emblem.png" width="52" height="52" alt="" />
        </div>
        <span className="loadingText">{error || 'Sunaar Khata'}</span>
        {error && (
          <button className="btn" onClick={() => location.reload()}>
            Reload
          </button>
        )}
      </div>
    )
  const name = admin ? t('Superadmin', 'सुपरएडमिन') : d.profile.name
  const context = { d, t, tr, hi, hidden, setHidden, admin, run, open, close, busy, error, community }
  return (
    <UI.Provider value={context}>
      <div className="shell" onClick={() => popover && drop('')}>
        {menu && <div className="shade" onClick={() => toggle(false)} />}
        <aside className={menu ? 'shown' : ''}>
          <Brand admin={admin} onClick={() => toggle(false)} />
          <button className="icon mobile close" onClick={() => toggle(false)} aria-label="Close">
            <X />
          </button>
          <nav>
            <div className="navGroup">{admin ? t('MANAGEMENT', 'एडमिन मेन्यू') : t('MAIN MENU', 'मुख्य मेन्यू')}</div>
            {nav.map(([key, Icon, en, h], idx) => (
              <div key={key}>
                {idx === (admin ? 7 : 6) && (
                  <div className="navGroup separated">
                    {admin ? t('RECORDS', 'रिकॉर्ड') : t('ACCOUNT', 'खाता')}
                  </div>
                )}
                <a
                  href={'#' + key}
                  className={'navItem ' + (current[0] === key ? 'selected' : '')}
                  onClick={() => toggle(false)}
                >
                  <Icon size={19} />
                  {t(en, h)}
                  {key === 'admin-withdrawals' && d.summary.pending > 0 && (
                    <span className="count">{d.summary.pending}</span>
                  )}
                  {key === 'admin-payments' && d.tracking.approvals > 0 && (
                    <span className="count">{d.tracking.approvals}</span>
                  )}
                  {key === 'rounds' && d.rounds.some((r) => r.status === 'Open') && <i className="live" />}
                </a>
              </div>
            ))}
          </nav>
          <div className="sideBottom">
            {!admin && community && (
              <a href={community} className="whatsapp" target="_blank" rel="noreferrer">
                <MessageCircle size={19} />
                {t('Growth Community', 'ग्रोथ कम्युनिटी')}
                <ArrowUpRight size={15} />
              </a>
            )}
            {d.canAdmin && !admin && (
              <a className="navItem switch" href={admin ? '#dashboard' : '#admin'}>
                <ShieldCheck size={19} />
                {admin ? t('Investor Portal', 'निवेशक पोर्टल') : t('Superadmin', 'सुपरएडमिन')}
                <ChevronRight size={16} />
              </a>
            )}
          </div>
        </aside>
        <div className="workspace">
          <header>
            <button className="icon mobile" onClick={() => toggle(true)} aria-label="Menu">
              <Menu />
            </button>
            <h2>{t(current[2], current[3])}</h2>

            <div className="tools">
              <button className="lang" onClick={changeLang} aria-label="Switch language">
                <Globe2 size={17} />
                <span>{hi ? 'हिन्दी' : 'English'}</span>
                <ChevronDown size={14} />
              </button>
              <button aria-label="Notifications" className="icon bell" onClick={() => open('alerts')}>
                <Bell size={21} />
                {seen !== d.revision && <i />}
              </button>
              <button
                className="person"
                onClick={(e) => {
                  e.stopPropagation()
                  drop(popover ? '' : 'profile')
                }}
              >
                <b>
                  {name
                    .split(' ')
                    .slice(0, 2)
                    .map((s) => s[0])
                    .join('')
                    .toUpperCase()}
                </b>
                <span>{name}</span>
                <ChevronDown size={15} />
              </button>
              {popover && (
                <div className="dropdown card">
                  <a href={admin ? '#admin' : '#profile'}>
                    {name} · {admin ? 'Admin' : d.profile.id}
                  </a>
                  {d.canAdmin && !admin && (
                    <a href={admin ? '#dashboard' : '#admin'}>
                      {admin ? t('Investor Portal', 'निवेशक पोर्टल') : t('Admin Panel', 'एडमिन पैनल')}
                    </a>
                  )}
                  <button onClick={changeLang}>{hi ? 'English' : 'हिन्दी'}</button>
                  <a href="#home">{t('Website home', 'वेबसाइट का होम')}</a>
                  <button onClick={signOut}>{t('Log out', 'लॉग आउट')}</button>
                </div>
              )}
            </div>
          </header>
          <main key={page + d.profile.id}>
            {(error || syncFailed) && !dialog && (
              <div className="between notice" role="alert">
                {error ||
                  t(
                    'Updates paused. Showing the last saved records.',
                    'अपडेट रुके हैं। पिछला रिकॉर्ड दिखाया जा रहा है।',
                  )}
                <button className="textLink" disabled={busy} onClick={() => run({ type: 'load' })}>
                  {t('Refresh', 'रीफ़्रेश')}
                </button>
              </div>
            )}
            {current[0] === 'dashboard' ? <Dashboard /> : <Pages page={current[0].replace('admin-', '')} />}
            <footer>
              {t(
                'Returns are estimates. Payments may be delayed and principal may be lost.',
                'ब्याज अनुमानित है। पेमेंट में देरी या जमा रकम में नुकसान भी हो सकता है।',
              )}{' '}
              <a href="#policies">{t('Risk disclosures', 'जोखिम के नियम पढ़ें')}</a>
            </footer>
          </main>
        </div>
        {dialog && <Dialogs key={dialog.type} {...dialog} />}
        <nav className="mobileBottomNav" aria-label={t('Quick navigation', 'त्वरित मेनू')}>
          {(admin
            ? [
                ['admin', LayoutDashboard, 'Overview', 'ओवरव्यू'],
                ['admin-payments', ClipboardCheck, 'Payments', 'भुगतान'],
                ['admin-withdrawals', ArrowDownToLine, 'Withdrawals', 'निकासी'],
                ['admin-users', Users, 'Investors', 'निवेशक'],
              ]
            : [
                ['dashboard', LayoutDashboard, 'Home', 'होम'],
                ['rounds', Layers, 'Invest', 'निवेश'],
                ['investments', Wallet, 'Holdings', 'मेरे निवेश'],
                ['profile', UserRound, 'Profile', 'प्रोफ़ाइल'],
              ]
          ).map(([to, Icon, en, hiLabel]) => (
            <a key={to} href={'#' + to} className={current[0] === to ? 'active' : ''}>
              <Icon size={18} />
              <span>{t(en, hiLabel)}</span>
            </a>
          ))}
        </nav>
        {notice && (
          <div role="status" className="toast">
            {lastChange ? (
              <a href="#admin-transactions">{lastChange} ↗</a>
            ) : (
              toastMsg || t('Record saved', 'रिकॉर्ड सेव हुआ')
            )}
          </div>
        )}
      </div>
    </UI.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)
