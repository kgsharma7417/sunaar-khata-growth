import { useState } from 'react'
import {
  Globe2,
  ArrowRight,
  ArrowUpRight,
  Layers,
  CalendarDays,
  Wallet,
  Calculator as Calc,
  FlaskConical,
} from 'lucide-react'
import { app, artwork, emailAccess, googleAccess } from './services'
import { useUI } from './ui'
import { Calculator, Support } from './Pages'
import './home.css'

const publicDemo = import.meta.env.MODE === 'pages'

function Access({ onEnter, showAdmin, signup }) {
  const { t } = useUI()
  const [error, warn] = useState('')
  const [busy, lock] = useState(false)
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
            'Add localhost to Firebase Authentication authorized domains.',
            'Firebase Authentication में localhost को अधिकृत डोमेन में जोड़ें।',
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
  if (publicDemo)
    return (
      <section className="card stack access">
        <h2>{t('Website demo', 'वेबसाइट डेमो')}</h2>
        <p>
          {t(
            'Sign-in and dashboards are unavailable in this preview. You can try the calculator with sample amounts.',
            'इस प्रीव्यू में लॉगिन और डैशबोर्ड उपलब्ध नहीं हैं। आप उदाहरण की रकम से कैलकुलेटर आज़मा सकते हैं।',
          )}
        </p>
        <a className="btn primary" href="#learn">
          {t('Try calculator', 'कैलकुलेटर खोलें')}
        </a>
      </section>
    )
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
              'केवल सत्यापित मालिक के लिए। पहली बार Google से लॉगिन करें।',
            )
          : t('Sign in with Firebase to see your records.', 'अपने रिकॉर्ड देखने के लिए Firebase से लॉगिन करें।')}
      </p>
      {signup && (
        <label>
          {t('Full name', 'पूरा नाम')}
          <input required maxLength={60} pattern=".*\S.*" name="name" autoComplete="off" />
        </label>
      )}
      <label>
        {t('Email address', 'ईमेल पता')}
        <input
          required
          type="email"
          maxLength={254}
          name="email"
          placeholder="investor@example.com"
          autoComplete="username"
        />
      </label>
      <label>
        {t('Password', 'पासवर्ड')}
        <input
          required
          type="password"
          minLength={8}
          maxLength={128}
          placeholder={t('8 or more characters', 'कम से कम 8 अक्षर')}
          name="password"
          autoComplete={signup ? 'new-password' : 'current-password'}
        />
      </label>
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
    </form>
  )
}
export default function Home({ page, session, enter, signOut, changeLang }) {
  const { hi, t, error, busy } = useUI()
  const signed = !!session
  const access = !signed && !['home', 'learn', 'faq', 'terms'].includes(page)

  return (
    <div className="site">
      <div className="topline">
        <div className="siteHeader">
          <a className="brand" href="#home">
            <img src="/mark.svg" alt="" />
            <div>
              Sunaar Khata<small>GROWTH COMMUNITY</small>
            </div>
          </a>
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
            {publicDemo ? (
              <a className="btn outline" href="#learn">
                {t('Calculator', 'कैलकुलेटर')}
              </a>
            ) : signed ? (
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
                <span className="demo">
                  <FlaskConical size={15} />
                  {publicDemo ? t('Demo only', 'केवल डेमो') : t('Private portal', 'निजी पोर्टल')}
                </span>
                <h1>
                  Sunaar Khata
                  <br />
                  <em>{t('Growth Community', 'ग्रोथ कम्युनिटी')}</em>
                </h1>
                <p>
                  {t(
                    'Explore how funding rounds, interest and withdrawals work in our proposed gold and silver jewellery lending business.',
                    'हमारे प्रस्तावित सोना और चाँदी गिरवी ऋण कारोबार में फ़ंडिंग, ब्याज और निकासी का तरीका समझें।',
                  )}
                </p>
                <div className="actions">
                  {publicDemo ? (
                    <a className="btn primary" href="#learn">
                      <Calc size={17} />
                      {t('Try calculator', 'कैलकुलेटर खोलें')}
                    </a>
                  ) : signed ? (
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
                  {publicDemo ? (
                    <a className="btn" href="#faq">
                      {t('FAQs', 'सवाल')}
                    </a>
                  ) : (
                    <a className="btn" href="#learn">
                      <Calc size={17} />
                      {t('Calculator', 'कैलकुलेटर')}
                    </a>
                  )}
                </div>
                {!publicDemo && !access && !signed && (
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
                    if (!e.target.src.endsWith('/coins.png')) e.target.src = '/coins.png'
                  }}
                />
              )}
            </section>
            <div className="termsStrip">
              {[
                [Wallet, '₹2,000', t('Minimum per investment', 'न्यूनतम निवेश')],
                [Layers, '12%', t('Proposed annual simple interest', 'प्रस्तावित वार्षिक साधारण ब्याज')],
                [
                  CalendarDays,
                  t('12 months', '12 महीने'),
                  t('Standard term, no lock-in', 'सामान्य अवधि, लॉक-इन नहीं'),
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
                'No real deposits are accepted. Returns are estimates. Delayed payments and loss of principal are possible.',
                'वास्तविक निवेश बंद है। ब्याज अनुमानित है। भुगतान में देरी या मूलधन का नुकसान संभव है।',
              )}{' '}
              <a className="gold" href="#terms">
                {t('Read risk disclosures', 'जोखिम पढ़ें')} ↗
              </a>
            </p>
            <div className="homeHeading between">
              <h2>{t('What happens at withdrawal?', 'निकासी पर क्या होगा?')}</h2>
              <a href="#learn" className="textLink">
                {t('Try calculator', 'गणना करें')}
                <ArrowRight size={15} />
              </a>
            </div>
            <div className="cards">
              {[
                [
                  t('Before one month', 'एक महीने से पहले'),
                  t(
                    'Investor requests receive no interest. Only full withdrawal of an individual investment is available.',
                    'निवेशक द्वारा निकासी पर ब्याज नहीं मिलता। एक निवेश की सिर्फ़ पूरी निकासी उपलब्ध है।',
                  ),
                ],
                [
                  t('After one month', 'एक महीने के बाद'),
                  t(
                    'Before maturity, an investor request uses 7% annual simple interest for the elapsed period. Interest stops on request.',
                    'परिपक्वता से पहले निवेशक के अनुरोध पर बीती अवधि के लिए 7% वार्षिक ब्याज। अनुरोध पर ब्याज रुकता है।',
                  ),
                ],
                [
                  t('At maturity', 'परिपक्वता पर'),
                  t(
                    'Withdraw principal and interest or request renewal if funding is available. Proposed processing takes 2–7 days.',
                    'मूलधन और ब्याज लें या फ़ंडिंग उपलब्ध हो तो नवीनीकरण चुनें। प्रस्तावित प्रक्रिया 2–7 दिन है।',
                  ),
                ],
              ].map(([title, body]) => (
                <article key={title} className="card stack">
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}
