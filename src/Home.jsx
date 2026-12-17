import { useState } from 'react'
import {
  Globe2,
  ArrowRight,
  ArrowUpRight,
  Layers,
  CalendarDays,
  Wallet,
  Calculator as Calc,
  Eye,
  EyeOff,
  MessageCircle,
} from 'lucide-react'
import { app, artwork, emailAccess, googleAccess, resetPassword } from './services'
import { useUI } from './ui'
import Brand from './Brand'
import { Calculator, Support } from './Pages'
import './home.css'

function Access({ onEnter, showAdmin, signup }) {
  const { t } = useUI()
  const [error, warn] = useState('')
  const [sent, setSent] = useState('')
  const [busy, lock] = useState(false)
  const [showPw, setShowPw] = useState(false)
  const [email, setEmail] = useState('')
  async function forgot() {
    warn('')
    setSent('')
    const target = email.trim()
    if (!target || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      warn(t('Enter your registered email address first.', 'पहले अपना पंजीकृत ईमेल पता भरें।'))
      return
    }
    lock(true)
    try {
      await resetPassword(target)
      setSent(t('Password reset link sent to your email.', 'पासवर्ड रीसेट लिंक आपके ईमेल पर भेजा गया है।'))
    } catch {
      warn(t('Could not send reset email. Check your email and connection.', 'रीसेट ईमेल नहीं भेजा जा सका। ईमेल और कनेक्शन जाँचें।'))
    } finally {
      lock(false)
    }
  }
  async function google() {
    warn('')
    lock(true)
    try {
      await googleAccess()
      await onEnter(showAdmin ? 'admin' : 'dashboard')
    } catch (e) {
      if (e.code === 'auth/popup-closed-by-user') return
      if (e.code === 'auth/popup-blocked')
        warn(
          t('Allow the Google sign-in popup and try again.', 'Google लॉगिन पॉपअप की अनुमति देकर फिर कोशिश करें।'),
        )
      else if (e.code === 'auth/unauthorized-domain')
        warn(
          t(
            'Google sign-in is unavailable on this domain. Try email sign-in.',
            'इस डोमेन पर Google लॉगिन उपलब्ध नहीं है। ईमेल से लॉगिन करें।',
          ),
        )
      else
        warn(
          t(
            'Google login unavailable. Check the Firebase Google provider and connection.',
            'Google लॉगिन उपलब्ध नहीं है। Firebase में Google और अपना कनेक्शन जाँचें।',
          ),
        )
    } finally {
      lock(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    warn('')
    setSent('')
    lock(true)
    try {
      await emailAccess(signup, form.get('email').trim(), form.get('password'), form.get('name')?.trim())
      await onEnter(showAdmin ? 'admin' : 'dashboard')
    } catch (e) {
      warn(
        e.code === 'auth/operation-not-allowed'
          ? t(
              'Email login is disabled in Firebase. Use Google sign-in.',
              'Firebase में ईमेल लॉगिन बंद है। Google से लॉगिन करें।',
            )
          : e.code === 'auth/email-already-in-use'
            ? t('Email already registered. Please sign in.', 'ईमेल पहले से दर्ज है। लॉगिन करें।')
            : t('Check your email and password and try again.', 'ईमेल और पासवर्ड जाँचें।'),
      )
    } finally {
      lock(false)
    }
  }
  return (
    <form className="card stack access" onSubmit={submit}>
      <h2>
        {signup
          ? t('Create account', 'खाता बनाएँ')
          : showAdmin
            ? t('Superadmin sign in', 'सुपरएडमिन लॉगिन')
            : t('Welcome back', 'फिर से स्वागत है')}
      </h2>
      {app && (
        <>
          <button className="btn google" type="button" onClick={google} disabled={busy}>
            <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84A11 11 0 0 0 12 23Z"
              />
              <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.84 9.9V7.06H2.16a11 11 0 0 0 0 9.88Z" />
              <path
                fill="#EA4335"
                d="M12 5.37c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.58 10.58 0 0 0 12 1a11 11 0 0 0-9.84 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"
              />
            </svg>
            {t('Continue with Google', 'Google से लॉगिन करें')}
          </button>
          <div className="or">{t('or use email', 'या ईमेल से')}</div>
        </>
      )}
      <p>
        {showAdmin
          ? t(
              'Only the verified owner can enter. Use Google for first sign-in.',
              'यह पेज सिर्फ़ दुकान के मालिक के लिए है। पहली बार Google से लॉगिन करें।',
            )
          : t('Sign in with Firebase to see your records.', 'अपना हिसाब देखने के लिए लॉगिन करें।')}
      </p>
      {signup && (
        <label>
          {t('Full name', 'पूरा नाम')}
          <input
            required
            maxLength={60}
            pattern=".*\S.*"
            name="name"
            placeholder={t('As on your bank account', 'बैंक खाते के अनुसार पूरा नाम')}
            autoComplete="off"
          />
          <small>{t('Use your legal name matching your bank account.', 'अपने बैंक खाते से मेल खाता पूरा नाम लिखें।')}</small>
        </label>
      )}
      <label>
        {t('Email address', 'ईमेल पता')}
        <input
          required
          type="email"
          maxLength={254}
          name="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="investor@example.com"
          autoComplete="username"
        />
      </label>
      <label>
        <span className="between">
          <span>{t('Password', 'पासवर्ड')}</span>
          {!signup && app && (
            <button type="button" className="textLink" disabled={busy} onClick={forgot}>
              {t('Forgot password?', 'पासवर्ड भूल गए?')}
            </button>
          )}
        </span>
        <span className="pwWrap">
          <input
            required
            type={showPw ? 'text' : 'password'}
            minLength={8}
            maxLength={128}
            placeholder={t('8 or more characters', 'कम से कम 8 अक्षर')}
            name="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
          />
          <button
            type="button"
            className="pwToggle"
            onClick={() => setShowPw((v) => !v)}
            aria-label={showPw ? t('Hide password', 'पासवर्ड छिपाएँ') : t('Show password', 'पासवर्ड दिखाएँ')}
          >
            {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </span>
      </label>
      {sent && (
        <p className="notice" role="status">
          {sent}
        </p>
      )}
      {error && (
        <span className="error" role="alert">
          {error}
        </span>
      )}
      <button className="btn primary" disabled={busy}>
        {busy ? '…' : signup ? t('Create account', 'खाता बनाएँ') : t('Continue', 'आगे बढ़ें')}
        <ArrowRight size={17} />
      </button>
      {!showAdmin && (
        <a className="textLink" href={signup ? '#login' : '#register'}>
          {signup
            ? t('Already registered? Sign in', 'खाता है? लॉगिन करें')
            : t('New here? Create account', 'नया खाता बनाएँ')}
        </a>
      )}
      {!signup && (
        <a className="textLink" href={showAdmin ? '#login' : '#admin'}>
          {showAdmin ? t('Investor sign in', 'निवेशक लॉगिन') : t('Admin sign in', 'एडमिन लॉगिन')}
        </a>
      )}
    </form>
  )
}
export default function Home({ page, session, enter, signOut, changeLang }) {
  const { hi, t, error, community } = useUI()
  const signed = !!session
  const access = !signed && !['home', 'learn', 'faq', 'terms'].includes(page)

  return (
    <div className="site">
      <div className="topline">
        <div className="siteHeader">
          <Brand />
          <div className="siteLinks">
            {[
              [t('Overview', 'परिचय'), 'home'],
              [t('Calculator', 'कैलकुलेटर'), 'learn'],
              [t('FAQs', 'सवाल'), 'faq'],
              [t('Terms & risks', 'शर्तें और जोखिम'), 'terms'],
            ].map(([label, to]) => (
              <a href={'#' + to} className={page === to ? 'gold' : ''} key={to}>
                {label}
              </a>
            ))}
          </div>
          <div className="actions">
            <button className="plain" onClick={changeLang}>
              <Globe2 size={17} />
              {hi ? 'English' : 'हिन्दी'}
            </button>
            {signed ? (
              <button className="btn" onClick={signOut}>
                {t('Log out', 'लॉग आउट')}
              </button>
            ) : (
              <a className="btn outline" href="#login">
                {t('Sign in', 'लॉगिन')}
                <ArrowUpRight size={15} />
              </a>
            )}
          </div>
        </div>
      </div>
      <main className="landing">
        {error && <p className="error">{error}</p>}
        {page === 'learn' ? (
          <Calculator />
        ) : page === 'terms' || page === 'faq' ? (
          <Support policy={page === 'terms'} />
        ) : (
          <>
            <section className={'intro ' + (access ? 'accessMode' : '')}>
              <div className="introText">
                <span className="eyebrow">
                  <i />
                  {t('Gold & Silver Lending · India', 'सोना-चाँदी गिरवी कारोबार · भारत')}
                </span>
                <h1>
                  Sunaar Khata
                  <br />
                  <em>{t('Growth Community', 'ग्रोथ कम्युनिटी')}</em>
                </h1>
                <p>
                  {t(
                    'Sign in to view open rounds, track investments and request withdrawals. Payments are checked against bank statements.',
                    'लॉगिन करके खुले राउंड देखें, अपने निवेश पर नज़र रखें और निकासी की रिक्वेस्ट भेजें। एडमिन बैंक स्टेटमेंट से भुगतान जाँचते हैं।',
                  )}
                </p>
                <div className="actions">
                  {signed ? (
                    <a className="btn primary" href="#dashboard">
                      {t('My dashboard', 'मेरा डैशबोर्ड')}
                      <ArrowRight size={18} />
                    </a>
                  ) : (
                    !access && (
                      <a className="btn primary" href="#login">
                        {t('Sign in with email or Google', 'ईमेल या Google से लॉगिन करें')}
                      </a>
                    )
                  )}
                  <a className="btn" href="#learn">
                    <Calc size={17} />
                    {t('Calculator', 'कैलकुलेटर')}
                  </a>
                </div>
                {!access && !signed && (
                  <a className="textLink" href="#register">
                    {t('Create account', 'खाता बनाएँ')}
                    <ArrowUpRight size={15} />
                  </a>
                )}
              </div>
              {access && !signed ? (
                <Access
                  onEnter={enter}
                  key={page}
                  signup={page === 'register'}
                  showAdmin={page.startsWith('admin')}
                />
              ) : (
                <img
                  className="homeArt"
                  src={artwork}
                  alt=""
                  onError={(e) => {
                    if (!e.target.src.endsWith('/coins-light.jpg')) e.target.src = '/coins-light.jpg'
                  }}
                />
              )}
            </section>
            <div className="termsStrip">
              {[
                [Wallet, '₹2,000', t('Minimum per investment', 'कम से कम निवेश')],
                [Layers, '12%', t('Annual simple interest', 'सालाना साधारण ब्याज')],
                [
                  CalendarDays,
                  t('12 months', '12 महीने'),
                  t('Standard term, no lock-in', '12 महीने की अवधि, कोई लॉक-इन नहीं'),
                ],
              ].map(([Icon, v, label]) => (
                <div key={label}>
                  <span>
                    <Icon size={23} />
                  </span>
                  <div>
                    <b>{v}</b>
                    <small>{label}</small>
                  </div>
                </div>
              ))}
            </div>
            <p className="riskText">
              {t(
                'Returns are estimates. Delayed payments and loss of principal are possible.',
                'ब्याज अनुमानित है। पेमेंट में देरी या जमा रकम में नुकसान भी हो सकता है।',
              )}{' '}
              <a className="gold" href="#terms">
                {t('Read risk disclosures', 'जोखिम पढ़ें')} ↗
              </a>
            </p>
            <div className="homeHeading between">
              <h2>{t('What happens at withdrawal?', 'पैसे निकालने पर क्या होगा?')}</h2>
              <a href="#learn" className="textLink">
                {t('Try calculator', 'हिसाब लगाएँ')}
                <ArrowRight size={15} />
              </a>
            </div>
            <div className="cards">
              {[
                [
                  t('Before one month', '1 महीने से पहले'),
                  t(
                    'Investor requests receive no interest. Only full withdrawal of an individual investment is available.',
                    'अगर आप खुद 1 महीने से पहले पैसे निकालते हैं, तो ब्याज नहीं मिलेगा। एक निवेश के पूरे पैसे एक साथ ही निकलेंगे।',
                  ),
                ],
                [
                  t('After one month', '1 महीने के बाद'),
                  t(
                    'Before maturity, an investor request uses 7% annual simple interest for the elapsed period. Interest stops on request.',
                    '12 महीने से पहले पैसे निकालने पर जितने दिन पैसे रहे, उस पर 7% सालाना ब्याज मिलेगा। रिक्वेस्ट भेजते ही ब्याज जुड़ना बंद होगा।',
                  ),
                ],
                [
                  t('At maturity', '12 महीने पूरे होने पर'),
                  t(
                    'Withdraw principal and interest or request renewal if funding is available. Proposed processing takes 2–7 days.',
                    'पूरे पैसे और ब्याज निकालें या जगह होने पर दोबारा निवेश करें। पैसे वापस आने में लगभग 2–7 दिन लग सकते हैं।',
                  ),
                ],
              ].map(([title, body], idx) => (
                <article key={title} className="card stack ruleCard">
                  <span className="ruleIndex">0{idx + 1}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
      <footer className="siteFooter">
        <div className="siteFooterInner">
          <div className="siteFooterBrand">
            <strong>Sunaar Khata · {t('Growth Community', 'ग्रोथ कम्युनिटी')}</strong>
            <small>
              {t(
                'Returns are estimates and not guaranteed. Delayed payments and principal loss are possible.',
                'ब्याज अनुमानित है, पक्का नहीं। पेमेंट में देरी या जमा रकम में नुकसान संभव है।',
              )}
            </small>
          </div>
          <div className="siteFooterLinks">
            <a href="#learn">{t('Investment calculator', 'ब्याज कैलकुलेटर')}</a>
            <a href="#faq">{t('Frequently asked questions', 'जरूरी सवाल-जवाब')}</a>
            <a href="#terms">{t('Terms & risk disclosures', 'शर्तें और जोखिम')}</a>
            {community && (
              <a href={community} target="_blank" rel="noreferrer" className="footerCommunity">
                <MessageCircle size={15} />
                {t('WhatsApp Community', 'WhatsApp कम्युनिटी')}
              </a>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
