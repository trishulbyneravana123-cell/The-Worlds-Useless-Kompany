import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { products, price, type Product } from './data/products'
import { createRandomSaleOffer, type SalePopupOffer } from './data/salePopup'
import type { useCart } from './hooks/useCart'
import type { OrderHistoryEntry, PaymentMethod, ProfileDetails } from './hooks/useProfile'

type CartApi = ReturnType<typeof useCart>
const trackingStages = ['Order placed', 'Packing your nothing', 'En route to nowhere', 'Delivered in spirit']
const paymentMethodLabels: Record<PaymentMethod, string> = {
  upi: 'UPI · demo',
  card: 'Card · demo',
  cod: 'Cash on delivery · demo',
}

function animateProductToBag(source: HTMLImageElement | null) {
  if (!source || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const bag = document.querySelector<HTMLElement>('.bag-button .bag-icon')
  if (!bag) return
  const from = source.getBoundingClientRect()
  const to = bag.getBoundingClientRect()
  if (!from.width || !from.height || !to.width || !to.height) return

  const image = source.cloneNode(false) as HTMLImageElement
  image.className = 'cart-flight-image'
  image.alt = ''
  image.setAttribute('aria-hidden', 'true')
  Object.assign(image.style, {
    position: 'fixed',
    zIndex: '11000',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    objectFit: 'cover',
    borderRadius: '10px',
    pointerEvents: 'none',
    transformOrigin: 'center center',
    boxShadow: '0 16px 36px rgba(33, 27, 22, 0.28)',
  })
  document.body.appendChild(image)

  if (typeof image.animate !== 'function') {
    image.remove()
    return
  }

  const deltaX = to.left + to.width / 2 - (from.left + from.width / 2)
  const deltaY = to.top + to.height / 2 - (from.top + from.height / 2)
  const scale = Math.max(0.08, Math.min(0.2, to.width / from.width))
  const flight = image.animate([
    { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
    { offset: 0.72, transform: `translate3d(${deltaX * 0.72}px, ${deltaY * 0.72}px, 0) scale(0.3)`, opacity: 1 },
    { transform: `translate3d(${deltaX}px, ${deltaY}px, 0) scale(${scale})`, opacity: 0 },
  ], { duration: 520, easing: 'cubic-bezier(0.55, 0, 0.85, 0.35)', fill: 'forwards' })
  flight.onfinish = () => {
    image.remove()
    bag.classList.add('is-receiving')
    window.setTimeout(() => bag.classList.remove('is-receiving'), 420)
  }
  flight.oncancel = () => image.remove()
}

function BrandMark({ className = '' }: { className?: string }) {
  return <svg className={`brand-mark ${className}`} viewBox="0 0 48 48" aria-hidden="true" focusable="false" data-magnetic>
    <circle className="brand-mark-orbit" cx="22" cy="26" r="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="87 14" transform="rotate(-38 22 26)" />
    <circle className="brand-mark-core" cx="22" cy="26" r="9" />
    <path className="brand-mark-u" d="M17.5 22v5.3c0 2.8 1.8 4.7 4.5 4.7s4.5-1.9 4.5-4.7V22" />
    <circle className="brand-mark-planet" cx="9.5" cy="32" r="2.2" />
    <path className="brand-mark-spark" d="M36 5.5v12M30 11.5h12" fill="none" stroke="var(--lime)" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="36" cy="11.5" r="1.4" fill="var(--lime)" />
  </svg>
}

function BagIcon({ count, className = '' }: { count: number; className?: string }) {
  return <span className={`bag-icon ${className}`} aria-hidden="true" data-magnetic>
    <span className="bag-dustbin">🗑️</span>
    <span className="bag-icon-count">{count}</span>
  </span>
}

function NavigationIcon({ kind }: { kind: 'shop' | 'philosophy' | 'discover' }) {
  return <svg className={`nav-symbol nav-symbol--${kind}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-magnetic>
    {kind === 'shop' && <>
      <path d="M5 5.5h14v14H5z" />
      <path d="m12 8.5 3.5 3.5-3.5 3.5L8.5 12z" />
    </>}
    {kind === 'philosophy' && <>
      <path d="M19 5c-8.5 0-13 3.9-13 9.2A4.8 4.8 0 0 0 10.8 19C16.1 19 20 13.5 19 5Z" />
      <path d="M6.5 18.5c2-3.5 5.2-6.4 9.5-9" />
    </>}
    {kind === 'discover' && <>
      <circle cx="12" cy="12" r="8" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </>}
  </svg>
}

function goHome(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault()
  if (window.location.hash !== '#top') window.history.pushState(null, '', '#top')
  window.scrollTo({ top: 0, behavior: 'auto' })
}

export function TimeWasteBanner({ onComplete }: { onComplete: () => void }) {
  const [selected, setSelected] = useState<number | null>(null)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (selected === null) return
    const timer = window.setTimeout(() => {
      onCompleteRef.current()
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [selected])

  return <section className="time-waste-gate" role="dialog" aria-modal="true" aria-labelledby="time-waste-title">
    <div className={`time-waste-card${selected !== null ? ' is-revealed' : ''}`}>
      {selected === null ? <>
        <p className="eyebrow"><i /> SUPER IMPORTANT PRE-LAUNCH CHECK</p>
        <h2 id="time-waste-title">Pick a number between <em>1 and 10.</em></h2>
        <p className="time-waste-subtitle">Think very carefully and choose a number in the boxes below before entering THE USELESS®.</p>
        <div className="time-waste-grid" role="group" aria-label="Choose a number from 1 to 10">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => <button
            key={num}
            type="button"
            className="time-waste-box"
            onClick={() => setSelected(num)}
          >
            {num}
          </button>)}
        </div>
      </> : <div className="time-waste-punchline" role="status" aria-live="polite">
        <span className="time-waste-emoji" aria-hidden="true">😄</span>
        <h2 id="time-waste-title" className="time-waste-big">SEE HOW WE WASTED YOUR USELESS TIME</h2>
        <div className="time-waste-timer" aria-hidden="true"><span /></div>
      </div>}
    </div>
  </section>
}

export function BrandIntro({ onFinish }: { onFinish?: () => void }) {
  const layerRef = useRef<HTMLDivElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const logoRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  const onFinishRef = useRef(onFinish)
  onFinishRef.current = onFinish

  useEffect(() => {
    const layer = layerRef.current
    const backdrop = backdropRef.current
    const logo = logoRef.current
    const destination = document.querySelector<HTMLElement>('.site-header .wordmark')
    if (!layer || !backdrop || !logo || !destination
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches
      || typeof logo.animate !== 'function') {
      setVisible(false)
      onFinishRef.current?.()
      return
    }

    const target = destination.getBoundingClientRect()
    if (!target.width || !target.height) {
      setVisible(false)
      onFinishRef.current?.()
      return
    }

    const startLeft = (window.innerWidth - target.width) / 2
    const startTop = (window.innerHeight - target.height) / 2
    Object.assign(logo.style, {
      left: `${startLeft}px`,
      top: `${startTop}px`,
      width: `${target.width}px`,
      height: `${target.height}px`,
    })

    let disposed = false
    let travel: Animation | undefined
    let reveal: Animation | undefined
    let pauseTimer = 0
    const pop = logo.animate([
      { transform: 'scale(0.12) rotate(-8deg)', opacity: 0 },
      { offset: 0.58, transform: 'scale(2.45) rotate(4deg)', opacity: 1 },
      { offset: 0.82, transform: 'scale(1.96) rotate(-1deg)', opacity: 1 },
      { transform: 'scale(2.12) rotate(0)', opacity: 1 },
    ], { duration: 760, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' })

    pop.onfinish = () => {
      if (disposed) return
      pauseTimer = window.setTimeout(() => {
        if (disposed) return
        const arcLeft = (startLeft + target.left) / 2 + (target.left < startLeft ? 18 : -18)
        const arcTop = (startTop + target.top) / 2 - 32
        travel = logo.animate([
          { left: `${startLeft}px`, top: `${startTop}px`, transform: 'scale(2.12) rotate(0)' },
          { offset: 0.68, left: `${arcLeft}px`, top: `${arcTop}px`, transform: 'scale(1.42) rotate(7deg)' },
          { left: `${target.left}px`, top: `${target.top}px`, transform: 'scale(1) rotate(0)' },
        ], { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' })
        reveal = backdrop.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 900,
          easing: 'ease-out',
          fill: 'forwards',
        })
        travel.onfinish = () => {
          if (!disposed) {
            setVisible(false)
            onFinishRef.current?.()
          }
        }
      }, 320)
    }

    return () => {
      disposed = true
      window.clearTimeout(pauseTimer)
      pop.cancel()
      travel?.cancel()
      reveal?.cancel()
    }
  }, [])

  if (!visible) return null
  return <div ref={layerRef} className="brand-intro" aria-hidden="true">
    <div ref={backdropRef} className="brand-intro-backdrop" />
    <div className="brand-intro-aura" />
    <p className="brand-intro-caption">PREPARING ABSOLUTELY NOTHING...</p>
    <div ref={logoRef} className="wordmark brand-intro-lockup">
      <BrandMark />
      <span className="wordmark-type"><span className="wordmark-kicker">THE</span><span className="wordmark-title">USELESS<span>®</span></span></span>
    </div>
  </div>
}

export function CursorFollower() {
  const cursorRef = useRef<HTMLDivElement>(null)
  const particleLayerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const cursor = cursorRef.current
    const particleLayer = particleLayerRef.current
    const dot = cursor?.querySelector<HTMLElement>('.cursor-dot')
    const ring = cursor?.querySelector<HTMLElement>('.cursor-ring')
    const label = cursor?.querySelector<HTMLElement>('.cursor-label')
    if (!cursor || !particleLayer || !dot || !ring || !label) return

    let cursorState = ''
    let lastLeafAt = Number.NEGATIVE_INFINITY
    let leafCount = 0

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const { clientX, clientY } = event
      const position = `translate3d(${clientX}px, ${clientY}px, 0) translate(-50%, -50%)`
      dot.style.transform = position
      ring.style.transform = position
      cursor.classList.add('is-active')

      const now = window.performance.now()
      if (now - lastLeafAt >= 220) {
        lastLeafAt = now
        const leaf = document.createElement('span')
        leaf.className = 'cursor-particle cursor-particle--leaf'
        leaf.style.left = `${clientX}px`
        leaf.style.top = `${clientY}px`
        leaf.style.setProperty('--particle-drift', `${((leafCount % 5) - 2) * 8}px`)
        leaf.style.setProperty('--particle-fall', `${20 + (leafCount % 3) * 8}px`)
        leaf.style.setProperty('--particle-spin', `${leafCount % 2 === 0 ? 75 : -75}deg`)
        leaf.addEventListener('animationend', () => leaf.remove(), { once: true })
        particleLayer.appendChild(leaf)
        leafCount += 1
      }

      const target = event.target instanceof Element ? event.target : null
      const labeled = target?.closest<HTMLElement>('[data-cursor]')
      const interactive = target?.closest('a, button, label, input, select, textarea, [role="button"]')
      const nextLabel = labeled?.dataset.cursor ?? ''
      const nextState = `${nextLabel}|${Boolean(interactive)}`
      if (nextState !== cursorState) {
        cursorState = nextState
        label.textContent = nextLabel
        cursor.classList.toggle('has-label', Boolean(nextLabel))
        cursor.classList.toggle('is-hovering', Boolean(nextLabel) || Boolean(interactive))
      }
    }

    const hideCursor = () => {
      cursor.classList.remove('is-active', 'has-label', 'is-hovering')
      cursorState = ''
    }
    document.addEventListener('pointermove', onPointerMove)
    document.addEventListener('pointerleave', hideCursor)
    window.addEventListener('blur', hideCursor)
    return () => {
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerleave', hideCursor)
      window.removeEventListener('blur', hideCursor)
    }
  }, [])

  return <div ref={cursorRef} className="custom-cursor" aria-hidden="true">
    <div ref={particleLayerRef} className="cursor-particle-layer" />
    <span className="cursor-dot" />
    <span className="cursor-ring"><i className="cursor-label" /></span>
  </div>
}

export function Header({ count, onCart, signedIn, onProfileOpen }: {
  count: number
  onCart: () => void
  signedIn: boolean
  onProfileOpen: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const progressRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 30)
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  const closeMenu = () => setMenuOpen(false)
  return <>
    <div className="announcement" id="top"><span>FREE SHIPPING ON ABSOLUTELY NOTHING OVER ₹2,500</span><span className="announcement-mark" aria-hidden="true">✳</span><span>YOU'RE WELCOME. PROBABLY.</span></div>
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <a className="wordmark" href="#top" onClick={goHome} aria-label="The Useless, home"><BrandMark /><span className="wordmark-type"><span className="wordmark-kicker">THE</span><span className="wordmark-title">USELESS<span>®</span></span></span></a>
      <nav id="mobile-navigation" className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
        <a href="#objects-title" onClick={closeMenu}><NavigationIcon kind="shop" />Shop</a>
        <a href="#manifesto" onClick={closeMenu}><NavigationIcon kind="philosophy" />Our philosophy</a>
        <a href="#discover" onClick={closeMenu}><NavigationIcon kind="discover" />Discover</a>
      </nav>
      <div className="header-actions"><button className="account-button" type="button" onClick={onProfileOpen} aria-label={signedIn ? 'Open account' : 'Open profile'} title={signedIn ? 'Open account' : 'Profile'} aria-haspopup="dialog">
        <svg viewBox="0 0 24 24" aria-hidden="true" data-magnetic><circle cx="12" cy="8" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></svg>
        <span>{signedIn ? 'Account' : 'Profile'}</span>
      </button><button className={`bag-button ${count > 0 ? 'is-filled' : ''}`} type="button" onClick={onCart} aria-label={`Open shopping bag, ${count} ${count === 1 ? 'item' : 'items'}`}>
        <span className="bag-label">Your bag</span>
        <BagIcon count={count} />
        <span className="sr-only" aria-live="polite">{count}</span>
        <span className="bag-arrow" aria-hidden="true">↗</span>
      </button>
      <button className="mobile-menu-button" type="button" aria-controls="mobile-navigation" aria-expanded={menuOpen} data-magnetic onClick={() => setMenuOpen((value) => !value)}><span className="hamburger-lines" /><span className="sr-only">{menuOpen ? 'Close navigation' : 'Open navigation'}</span></button></div>
      <div className="scroll-progress" aria-hidden="true"><span ref={progressRef} /></div>
    </header>
  </>
}

export function BottomNavigation({ onProfileOpen, profileOpen, signedIn }: {
  onProfileOpen: () => void
  profileOpen: boolean
  signedIn: boolean
}) {
  const [active, setActive] = useState('home')

  useEffect(() => {
    const targets = [
      { id: 'hero-title', tab: 'home' },
      { id: 'objects', tab: 'shop' },
      { id: 'manifesto', tab: 'profile' },
    ].map(({ id, tab }) => ({ element: document.getElementById(id)?.closest('section') ?? document.getElementById(id), tab }))
      .filter((target): target is { element: HTMLElement; tab: string } => target.element instanceof HTMLElement)

    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top))[0]
      if (visible) {
        const target = targets.find((item) => item.element === visible.target)
        if (target) setActive(target.tab)
      }
    }, { rootMargin: '-20% 0px -65% 0px', threshold: 0 })

    targets.forEach(({ element }) => observer.observe(element))
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (profileOpen) setActive('profile')
  }, [profileOpen])

  return <nav className="bottom-navigation" aria-label="Primary navigation">
    <a className={active === 'home' ? 'is-active' : ''} href="#top" onClick={goHome} aria-current={active === 'home' ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true" data-magnetic><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></svg>
      <span>Home</span>
    </a>
    <a className={active === 'shop' ? 'is-active' : ''} href="#objects-title" aria-current={active === 'shop' ? 'page' : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true" data-magnetic><rect x="4" y="4" width="6" height="6" rx="1" /><rect x="14" y="4" width="6" height="6" rx="1" /><rect x="4" y="14" width="6" height="6" rx="1" /><rect x="14" y="14" width="6" height="6" rx="1" /></svg>
      <span>Shop</span>
    </a>
    <button className={active === 'profile' ? 'is-active' : ''} type="button" onClick={() => { setActive('profile'); onProfileOpen() }} aria-haspopup="dialog" aria-expanded={profileOpen}>
      <svg viewBox="0 0 24 24" aria-hidden="true" data-magnetic><circle cx="12" cy="8" r="3.5" /><path d="M5 21a7 7 0 0 1 14 0" /></svg>
      <span>{signedIn ? 'Account' : 'Profile'}</span>
    </button>
  </nav>
}

export function Hero({ onDetails }: { onDetails: (product: Product) => void }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const heroProductRef = useRef<HTMLDivElement>(null)
  const activeProduct = products[activeIndex]

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const hero = heroProductRef.current
    if (!hero) return

    let isVisible = false
    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting
    }, { threshold: 0.12 })
    observer.observe(hero)

    const interval = window.setInterval(() => {
      if (isVisible && document.visibilityState === 'visible') {
        setActiveIndex((index) => (index + 1) % products.length)
      }
    }, 4500)

    return () => {
      window.clearInterval(interval)
      observer.disconnect()
    }
  }, [isPaused])

  useEffect(() => {
    const nextImage = new window.Image()
    nextImage.src = products[(activeIndex + 1) % products.length].image
  }, [activeIndex])

  return <>
    <section className="hero section-dark" aria-labelledby="hero-title">
      <div className="ambient-glow ambient-glow--hero" aria-hidden="true" /><div className="hero-grid-lines" aria-hidden="true" />
      <div className="hero-topline"><span>EST. WHENEVER</span><span className="hero-topline-center">OBJECTS OF QUESTIONABLE VALUE — VOL. 01</span><span>51°30′N / 00°07′W</span></div>
      <div className="hero-stage"><div className="hero-copy"><p className="eyebrow"><i /> A VERY SERIOUS SHOP FOR VERY UNIMPORTANT THINGS</p><h1 id="hero-title">Things you<br />don't <em>need.</em><br />Things you<br /><span>absolutely deserve.</span></h1><p className="hero-desc">A collection of extraordinary inventions solving problems that never existed.</p><div className="hero-actions"><a className="btn btn--lime" href="#objects-title">Shop nothing <span className="btn-arrow">↗</span></a><a className="btn btn--ghost" href="#manifesto">Discover our nonsense <span className="btn-arrow">↓</span></a></div><dl className="hero-metrics"><div><dt>OBJECTS</dt><dd>{String(products.length).padStart(2, '0')}</dd></div><div><dt>PURPOSES</dt><dd>00</dd></div><div><dt>REGRETS</dt><dd>∞</dd></div></dl></div>
      <div ref={heroProductRef} className="hero-product" role="group" aria-roledescription="carousel" aria-label={`Featured product: ${activeProduct.name}`} onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)} onFocusCapture={() => setIsPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsPaused(false) }}><div className="hero-halo" aria-hidden="true" /><span className="float-note float-note--top">100% UNNECESSARY</span><span className="float-note float-note--bottom">HANDMADE BY NOBODY</span><div className="hero-stamp" aria-hidden="true"><span>THE ART OF</span><strong>DOING<br />NOTHING</strong><span>™ · SINCE NEVER</span></div><div className="hero-frame"><button className="hero-image-wrap" type="button" data-cursor="VIEW" onClick={() => onDetails(activeProduct)} aria-label={`View details for featured ${activeProduct.name}`}><img key={activeProduct.id} src={activeProduct.image} alt="" loading="eager" /></button><div className="hero-caption" key={`caption-${activeProduct.id}`} aria-live="off"><span className="caption-number">{String(activeIndex + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}</span><span className="caption-copy"><strong>{activeProduct.name}</strong><span>{activeProduct.description}</span></span><a className="caption-link" href={`#product-${activeProduct.id}`} aria-label={`Discover ${activeProduct.name}`}>↗</a></div></div><span className="hero-side-note">{activeProduct.tag}</span></div></div>
      <div className="hero-bottom"><span>SCROLL TO FEEL SOMETHING</span><span className="scroll-line" /><span>OR DON'T. WE'RE NOT YOUR BOSS.</span></div>
    </section>
    <section className="ticker" aria-label="Brand motto"><div className="ticker-track" aria-hidden="true"><span>LESS FUNCTION <b>✳</b> MORE FEELING <b>✳</b> LESS FUNCTION <b>✳</b> MORE FEELING <b>✳</b> LESS FUNCTION <b>✳</b> MORE FEELING <b>✳</b></span></div></section>
  </>
}
export function Philosophy() {
  return <section className="manifesto section-pad section-cream" id="manifesto" aria-labelledby="manifesto-title"><div className="section-meta"><span>01 — A NOTE FROM THE FOUNDERS</span><span>OUR ENTIRE BUSINESS MODEL, BASICALLY</span></div><div className="manifesto-content"><p className="manifesto-kicker">A little bit of <span>nothing</span> goes a long way.</p><h2 id="manifesto-title">The world has<br />enough <em>useful.</em></h2><div className="manifesto-aside"><span className="asterisk" aria-hidden="true">✳</span><p>We started THE USELESS® with one simple question: what if it did nothing at all?</p><p>Turns out, doing nothing takes a surprising amount of craftsmanship. So we put the very best of it into things you don't need, for reasons you'll never explain.</p><a className="text-link" href="#journal">Read our very important story <span>↗</span></a></div></div><div className="manifesto-foot"><span>NO PROMISES. NO PURPOSE. NO PROBLEM.</span><span>THOUGHTFULLY UNTHOUGHTFUL SINCE NEVER</span></div></section>
}

export function ProductCard({ product, onDetails, onAdd }: { product: Product; onDetails: (product: Product) => void; onAdd: (id: string) => void }) {
  const cardRef = useRef<HTMLElement>(null)
  const [justAdded, setJustAdded] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    if (!cardRef.current || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { cardRef.current?.classList.add('is-revealed'); observer.disconnect() } }, { threshold: 0.18 })
    observer.observe(cardRef.current)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  const handleAdd = () => {
    animateProductToBag(cardRef.current?.querySelector<HTMLImageElement>('.product-image img') ?? null)
    onAdd(product.id)
    setJustAdded(true)
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setJustAdded(false), 1600)
  }

  const handleCardPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const card = event.currentTarget
    const bounds = card.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return
    const horizontal = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
    const vertical = ((event.clientY - bounds.top) / bounds.height) * 2 - 1
    card.style.setProperty('--product-tilt-x', `${-vertical * 5}deg`)
    card.style.setProperty('--product-tilt-y', `${horizontal * 5}deg`)
  }

  const resetCardTilt = (event: ReactPointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty('--product-tilt-x', '0deg')
    event.currentTarget.style.setProperty('--product-tilt-y', '0deg')
  }

  const classMap: Record<string, string> = {
    silence: 'product-card--editorial-tall',
    umbrella: 'product-card--square-elevated product-card--offset',
    air: 'product-card--landscape-studio product-card--offset-small',
    notebook: 'product-card--portrait-inset product-card--low',
    nothing: 'product-card--wide-pedestal product-card--offset',
    rock: 'product-card--arch-plinth product-card--offset-small',
    'watering-can': 'product-card--landscape-studio product-card--offset',
    spoon: 'product-card--portrait-inset product-card--offset-small',
    'dual-drivers': 'product-card--square-elevated product-card--low',
    sakura: 'product-card--portrait-inset product-card--offset-small product-card--sakura',
  }
  return <article ref={cardRef} className={`product-card ${classMap[product.id] ?? ''}`} id={`product-${product.id}`} data-reveal onPointerMove={handleCardPointerMove} onPointerLeave={resetCardTilt}>
    <button className="product-image" type="button" data-cursor="VIEW" onClick={() => onDetails(product)} aria-label={`View details for ${product.name}`}><img src={product.image} alt={product.name} loading="lazy" /><span className="product-index">NO. {String(products.indexOf(product) + 1).padStart(3, '0')}</span><span className="product-tag">{product.tag}</span><span className="product-quick">VIEW OBJECT <span className="btn-arrow" aria-hidden="true">↗</span></span></button>
    <div className="product-info">
      <div className="product-header-row">
        <h3>{product.name}</h3>
        <span className="product-price">{price(product.price)}</span>
      </div>
      <p className="product-desc">{product.description}</p>
      <div className="useless-meter"><span className="useless-score">USELESSNESS <b>{product.score}%</b></span><span className="useless-bar"><i style={{ '--fill': `${product.score}%` } as CSSProperties} /></span></div>
      <div className="product-actions">
        <button
          className={`add-button${justAdded ? ' is-added' : ''}`}
          type="button"
          data-cursor={justAdded ? 'ADDED' : 'ADD'}
          onClick={handleAdd}
          aria-label={`Add ${product.name} to bag`}
        >
          <span>{justAdded ? 'Added to bag' : 'Add to bag'}</span>
          <span className="add-button-icon" aria-hidden="true"><span>{justAdded ? '✓' : '+'}</span></span>
        </button>
        <button className="details-button" type="button" onClick={() => onDetails(product)}>Details ↗</button>
      </div>
    </div>
  </article>
}

const collectionCategories = ['All', 'Atmosphere', 'Weather', 'Desk', 'Gifting', 'Companions'] as const
type CollectionCategory = typeof collectionCategories[number]
type CollectionSort = 'featured' | 'uselessness' | 'price-asc' | 'price-desc'

export function ProductCollection({ onDetails, onAdd }: { onDetails: (product: Product) => void; onAdd: (id: string) => void }) {
  const [category, setCategory] = useState<CollectionCategory>('All')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<CollectionSort>('featured')

  const visibleProducts = useMemo(() => {
    const term = query.trim().toLowerCase()
    const matches = products.filter((product) => {
      const matchesCategory = category === 'All' || product.category === category
      const matchesQuery = !term || `${product.name} ${product.description} ${product.tag} ${product.category}`.toLowerCase().includes(term)
      return matchesCategory && matchesQuery
    })

    if (sort === 'uselessness') return matches.sort((a, b) => b.score - a.score)
    if (sort === 'price-asc') return matches.sort((a, b) => a.price - b.price)
    if (sort === 'price-desc') return matches.sort((a, b) => b.price - a.price)
    return matches
  }, [category, query, sort])

  const resetFilters = () => {
    setCategory('All')
    setQuery('')
    setSort('featured')
  }

  const hasActiveFilters = category !== 'All' || query.trim() !== '' || sort !== 'featured'
  const sortLabels: Record<CollectionSort, string> = {
    featured: 'Curated order',
    uselessness: 'Most useless',
    'price-asc': 'Price: low to high',
    'price-desc': 'Price: high to low',
  }

  return <section className="objects section-pad section-dark" id="objects" aria-labelledby="objects-title"><div className="ambient-glow ambient-glow--collection" aria-hidden="true" /><div className="section-meta"><span>02 — THE COLLECTION</span><span>GENUINELY UNNECESSARY · ABSURDLY WELL MADE</span></div><div className="objects-heading"><div><p className="eyebrow"><i /> PLEASE DON'T ASK WHAT IT DOES</p><h2 id="objects-title">A catalogue of<br /><em>perfectly good</em><br />bad ideas.</h2></div><p className="objects-intro">{products.length} objects. Zero solutions.<br />Each one an answer to a question<br />nobody asked.</p></div>
    <div className="collection-discovery">
      <div className="collection-tools">
        <label className="collection-search">
          <span aria-hidden="true">⌕</span>
          <span className="sr-only">Search the collection</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a particular nothing…" />
          {query && <button className="search-clear" type="button" onClick={() => setQuery('')} aria-label="Clear search">×</button>}
        </label>
        <label className="collection-sort"><span className="sr-only">Sort products</span><select value={sort} onChange={(event) => setSort(event.target.value as CollectionSort)}><option value="featured">Sort: Curated order</option><option value="uselessness">Most useless</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option></select></label>
      </div>
      <div className="collection-filters" role="group" aria-label="Filter products by category">{collectionCategories.map((item) => <button key={item} type="button" className={`collection-filter${category === item ? ' is-active' : ''}`} aria-pressed={category === item} onClick={() => setCategory(item)}>{item === 'All' ? 'All objects' : item}</button>)}</div>
      <div className="collection-status-bar">
        <p className="collection-result-count" aria-live="polite">
          {hasActiveFilters
            ? `Showing ${visibleProducts.length} of ${products.length} ${products.length === 1 ? 'object' : 'objects'}`
            : `${visibleProducts.length} ${visibleProducts.length === 1 ? 'object' : 'objects'} of questionable value`}
        </p>
        {hasActiveFilters && <div className="collection-active-controls">
          <div className="active-filter-chips" aria-label="Active filters">
            {category !== 'All' && <button type="button" className="active-chip" onClick={() => setCategory('All')} aria-label={`Remove ${category} filter`}>{category} <span aria-hidden="true">×</span></button>}
            {query.trim() && <button type="button" className="active-chip" onClick={() => setQuery('')} aria-label="Remove search filter">“{query.trim()}” <span aria-hidden="true">×</span></button>}
            {sort !== 'featured' && <button type="button" className="active-chip" onClick={() => setSort('featured')} aria-label="Reset sort order">{sortLabels[sort]} <span aria-hidden="true">×</span></button>}
          </div>
          <button type="button" className="collection-reset" onClick={resetFilters}>Reset filters ↺</button>
        </div>}
      </div>
    </div>
    {visibleProducts.length ? <div className="product-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} onDetails={onDetails} onAdd={onAdd} />)}</div> : <div className="collection-empty"><p>Nothing quite this specific exists. Yet.</p><button type="button" onClick={resetFilters}>Reset filters ↺</button></div>}
    <div className="collection-end"><span>{hasActiveFilters ? `SHOWING ${visibleProducts.length} OF ${products.length} OBJECTS.` : "YOU'VE SEEN ALL OF THEM."}</span><span>{hasActiveFilters ? 'CLEAR FILTERS TO SEE THE FULL COLLECTION.' : 'THAT WAS THE WHOLE COLLECTION.'}</span></div>
  </section>
}
export function SurpriseMe({ onDetails, onAdd }: { onDetails: (product: Product) => void; onAdd: (id: string) => void }) {
  const [choice, setChoice] = useState<Product | null>(null)
  const [revealing, setRevealing] = useState(false)
  const reveal = () => {
    setRevealing(true)
    window.setTimeout(() => {
      const options = choice ? products.filter((product) => product.id !== choice.id) : products
      setChoice(options[Math.floor(Math.random() * options.length)])
      setRevealing(false)
    }, 250)
  }
  return <section className="surprise section-pad section-cream" id="discover" aria-labelledby="surprise-title"><div className="surprise-art"><div className="surprise-mat"><div className="surprise-window"><img src={choice?.image ?? products[4].image} alt={choice?.name ?? 'A beautifully presented box containing nothing'} className={revealing ? 'is-revealing' : ''} loading="lazy" /></div></div><span className="surprise-orbit" aria-hidden="true">✳</span></div><div className="surprise-copy"><p className="eyebrow"><i /> DECISIONS ARE OVERRATED</p><span className="section-number">02.5 / A FATEFUL CHOICE</span><h2 id="surprise-title">Surprise<br /><em>me.</em></h2><p>{choice ? choice.description : 'Let the universe decide what you didn’t know you didn’t need. The universe has questionable taste.'}</p><button className="btn btn--dark surprise-button" type="button" onClick={reveal} disabled={revealing}>{revealing ? 'Consulting the void…' : choice ? 'Another questionable choice' : 'Find my unnecessary thing'} <span className="btn-arrow">{choice && !revealing ? '↻' : '↗'}</span></button>{choice && <div className={`surprise-result is-visible ${revealing ? 'is-leaving' : ''}`}><img src={choice.image} alt="" /><div><span>THE UNIVERSE HAS DECIDED</span><strong>{choice.name}</strong><small>{price(choice.price)}</small></div><button className="surprise-add" onClick={(event) => { animateProductToBag(event.currentTarget.closest('.surprise-result')?.querySelector<HTMLImageElement>('img') ?? null); onAdd(choice.id) }} aria-label={`Add ${choice.name} to bag`}>+</button><button className="surprise-details" onClick={() => onDetails(choice)}>Details ↗</button></div>}</div></section>
}

export function SignatureFeature() {
  return <section className="feature section-dark" id="journal" aria-labelledby="feature-title"><div className="ambient-glow ambient-glow--feature" aria-hidden="true" /><div className="feature-inner"><div className="feature-art"><div className="feature-arch"><div className="feature-arch-window"><img src={products[5].image} alt="A small smooth stone, presented as an emotional support object" loading="lazy" /></div></div><span className="feature-orbit" aria-hidden="true">✳</span><span className="feature-label">THERAPY NOT INCLUDED<br />NEITHER IS THE ROCK</span></div><div className="feature-copy"><p className="eyebrow"><i /> OBJECT OF THE MOMENT · NO. 006</p><h2 id="feature-title">A rock.<br />For your <em>feelings.</em></h2><p>It won't fix your problems. It won't make eye contact. It won't even pretend to understand. And somehow, that's exactly what you needed.</p><div className="feature-actions"><a href="#product-rock" className="btn btn--lime-outline">Meet your new rock <span className="btn-arrow">↗</span></a></div><span className="feature-sidenote">A VERY GOOD LISTENER.<br />DOESN'T SAY MUCH.</span></div></div></section>
}

type QuizOutcome = { title: string; copy: string; product: Product }
const quizQuestions = [
  { prompt: 'Your ideal Sunday involves…', answers: ['Optimising my morning routine.', 'Starting a book I may not finish.', 'Existing near a houseplant.'] },
  { prompt: 'A problem you wish someone would solve?', answers: ['Something genuinely important.', 'How to make meetings shorter.', 'Why the moon follows my car.'] },
  { prompt: 'Pick a life philosophy.', answers: ['Make it useful.', 'Make it interesting.', 'Make absolutely no effort.'] },
]

export function UselessnessIndex({ onDetails, onAdd }: { onDetails: (product: Product) => void; onAdd: (id: string) => void }) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [leaving, setLeaving] = useState(false)
  const [score, setScore] = useState(0)
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null)
  const [calculating, setCalculating] = useState(false)
  const progress = outcome ? 100 : ((step + (answers[step] ? 1 : 0)) / quizQuestions.length) * 100

  const choose = (answer: number) => {
    if (leaving || calculating) return
    const updated = [...answers]
    updated[step] = answer
    setAnswers(updated)
    setLeaving(true)
    window.setTimeout(() => {
      if (step < quizQuestions.length - 1) {
        setStep(step + 1)
        setLeaving(false)
      } else {
        const finalScore = Math.round(updated.reduce((sum, point) => sum + point, 0) / 9 * 100)
        const match = finalScore < 50
          ? { title: 'The Reluctant Practicalist', copy: 'You still believe objects should have a job. We admire your optimism.', product: products[3] }
          : finalScore < 80
            ? { title: 'The Casual Absurdist', copy: 'You appreciate a little nonsense, provided it has nice packaging.', product: products[0] }
            : { title: 'The Grand Uselessness', copy: 'You have achieved magnificent pointlessness. The rock understands.', product: products[5] }
        setOutcome(match)
        setScore(0)
        setCalculating(true)
        const start = performance.now()
        const animate = (now: number) => {
          const fraction = Math.min((now - start) / 900, 1)
          setScore(Math.round(finalScore * (1 - (1 - fraction) ** 3)))
          if (fraction < 1) requestAnimationFrame(animate)
          else setCalculating(false)
        }
        requestAnimationFrame(animate)
        setLeaving(false)
      }
    }, 230)
  }

  const back = () => { setLeaving(true); window.setTimeout(() => { setStep((current) => Math.max(0, current - 1)); setLeaving(false) }, 180) }
  const restart = () => { setOutcome(null); setAnswers([]); setStep(0); setScore(0); setCalculating(false) }
  return <section className="index-section section-pad section-dark" id="index" aria-labelledby="index-title"><div className="ambient-glow ambient-glow--index" aria-hidden="true" /><div className="section-meta"><span>03 — THE SCIENCE OF NOTHING</span><span>PEER REVIEWED BY NO ONE</span></div><div className="index-layout"><div className="index-intro"><p className="eyebrow"><i /> THE USELESSNESS INDEX™</p><h2 id="index-title">How much<br />nothing are<br /><em>you?</em></h2><p>Three questions. A highly dubious scientific assessment. One product that understands you exactly as little as you understand yourself.</p><div className="index-decoration" aria-hidden="true"><span>U</span><b>™</b></div></div><div className="assessment-panel"><div className="quiz-progress" aria-label={`Question ${outcome ? 3 : step + 1} of 3`}><div className="quiz-progress-track"><span style={{ width: `${progress}%` }} /></div><span>{outcome ? 'ASSESSMENT COMPLETE' : `0${step + 1} / 03`}</span></div>{!outcome ? <div className={`quiz-question ${leaving ? 'is-leaving' : ''}`} key={step}><p className="quiz-prompt"><span>0{step + 1}</span>{quizQuestions[step].prompt}</p><div className="quiz-answers">{quizQuestions[step].answers.map((answer, index) => <button key={answer} className={`quiz-answer ${answers[step] === index + 1 ? 'is-selected' : ''}`} type="button" onClick={() => choose(index + 1)}><span className="answer-dot" />{answer}<span className="answer-arrow">↗</span></button>)}</div><div className="quiz-controls">{step > 0 ? <button className="quiz-back" type="button" onClick={back}>← Back one question</button> : <span>CHOOSE YOUR MOST ACCURATE NONSENSE</span>}{calculating && <span>ASSESSING YOUR POINTLESSNESS…</span>}</div></div> : <div className="quiz-result is-visible"><div className="score-ring"><strong>{score}</strong><span>INDEX</span></div><div className="score-copy"><span>YOUR COMPLETELY UNOFFICIAL RESULT</span><h3>{outcome.title}</h3><p>{outcome.copy}</p><button className="quiz-match" type="button" onClick={() => onDetails(outcome.product)}>YOUR MATCH: {outcome.product.name} ↗</button></div><div className="quiz-recommendation"><img src={outcome.product.image} alt="" /><div><span>PERSONALLY POINTLESS FOR YOU</span><strong>{outcome.product.name}</strong><small>{price(outcome.product.price)}</small></div><button className="quiz-add" onClick={(event) => { animateProductToBag(event.currentTarget.closest('.quiz-recommendation')?.querySelector<HTMLImageElement>('img') ?? null); onAdd(outcome.product.id) }} aria-label={`Add ${outcome.product.name} to bag`}>+</button></div><button className="quiz-restart" type="button" onClick={restart}>TAKE THE ASSESSMENT AGAIN ↻</button></div>}</div></div></section>
}

export function Reviews() {
  return <section className="reviews section-pad section-cream" aria-labelledby="reviews-title"><div className="section-meta"><span>04 — UNSOLICITED PRAISE</span><span>ALL TESTIMONIALS ENTIRELY IMAGINARY</span></div><div className="reviews-heading"><h2 id="reviews-title">Don't just<br />take <em>our word.</em></h2><span className="review-stars" aria-label="Five out of five stars">★★★★★</span></div><div className="review-grid"><figure className="review review--featured"><span className="quote-mark">“</span><blockquote>It changed absolutely nothing about my life. I couldn't be happier.</blockquote><figcaption><b>Priya S.</b><span>Nothing Box owner · Pune</span></figcaption><span className="review-rating" aria-hidden="true">★★★★★</span></figure><figure className="review"><span className="quote-mark">“</span><blockquote>The rock has been there for me. Geologically speaking.</blockquote><figcaption><b>Arjun M.</b><span>Rock enthusiast · Mumbai</span></figcaption><span className="review-rating" aria-hidden="true">★★★★★</span></figure><figure className="review review--offset"><span className="quote-mark">“</span><blockquote>I bought the notebook. Still haven't written in it. Perfect.</blockquote><figcaption><b>Meera K.</b><span>Aspiring author · Bengaluru</span></figcaption><span className="review-rating" aria-hidden="true">★★★★★</span></figure></div></section>
}

export function Footer() {
  const [newsletterMessage, setNewsletterMessage] = useState('')
  const subscribe = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setNewsletterMessage('There is no mailing list. Your inbox is safe.')
  }

  return <footer className="site-footer"><div className="footer-top"><div className="footer-brand-col"><a className="footer-brand" href="#top"><BrandMark /><span className="footer-brand-type">THE USELESS<span>®</span></span></a><span className="footer-tagline">Extraordinary things.<br />Absolutely no purpose.</span></div><nav aria-label="Footer navigation"><a href="#objects-title">Shop</a><a href="#manifesto">Our philosophy</a><a href="#index">Uselessness Index</a><a href="#discover">Surprise me</a><a href="mailto:hello@theuseless.example">Say hello</a></nav><span className="footer-note">MADE WITH CARE.<br />FOR NO PARTICULAR REASON.</span></div><div className="footer-newsletter"><div><p className="eyebrow">OCCASIONAL CORRESPONDENCE</p><h2>A letter about <em>nothing.</em></h2><p>No list exists yet. We will not store or send your address.</p></div><form onSubmit={subscribe}><label className="sr-only" htmlFor="newsletter-email">Your email address</label><input id="newsletter-email" type="email" placeholder="you@somewhere.com" required /><button type="submit">Keep me posted <span aria-hidden="true">↗</span></button><span className="newsletter-message" role="status" aria-live="polite">{newsletterMessage}</span></form></div><div className="footer-bottom"><span>© 2026 THE USELESS® — A COMPLETELY UNNECESSARY COMPANY</span><div className="social-links"><a href="https://instagram.com" target="_blank" rel="noreferrer">INSTAGRAM ↗</a><a href="https://pinterest.com" target="_blank" rel="noreferrer">PINTEREST ↗</a></div><a href="#top" className="back-top">BACK TO TOP ↑</a></div></footer>
}

export function ProductDialog({ product, onClose, onAdd, onDetails }: { product: Product | null; onClose: () => void; onAdd: (id: string) => void; onDetails: (product: Product) => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [view, setView] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const views = useMemo(() => ['FULL OBJECT', 'CLOSER LOOK', 'STUDIO VIEW'], [])
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (product) {
      setView(0)
      setQuantity(1)
      if (!dialog.open) dialog.showModal()
    }
    else if (!product && dialog.open) dialog.close()
  }, [product])
  return <dialog ref={dialogRef} className="product-dialog" aria-labelledby="dialog-title" onCancel={(event) => { event.preventDefault(); onClose() }} onClick={(event) => { if (event.target === dialogRef.current) onClose() }}>
    {product && <><button className="dialog-close" type="button" aria-label="Close product details" onClick={onClose}>×</button><div className="dialog-gallery"><div className={`dialog-photo dialog-photo--view-${view}`}><img src={product.image} alt={product.name} /></div><span className="gallery-label">{views[view]} · NO. {String(products.indexOf(product) + 1).padStart(3, '0')}</span><div className="gallery-controls" role="group" aria-label="Product photo views">{views.map((label, index) => <button key={label} type="button" aria-label={label} aria-pressed={view === index} className={view === index ? 'is-active' : ''} onClick={() => setView(index)}><span className={`gallery-thumb gallery-thumb--${index}`}><img src={product.image} alt="" /></span></button>)}</div></div><div className="dialog-copy"><p className="eyebrow"><i /> {product.tag}</p><h2 id="dialog-title">{product.name}</h2><p className="dialog-description">{product.detail}</p><div className="detail-score"><div className="detail-score-heading"><span>UNUSEFULNESS METER™</span><b>{product.score}%</b></div><div className="detail-score-track"><span style={{ width: `${product.score}%` }} /></div><small>Tested by absolutely nobody.</small></div><p className="dialog-recommendation">A fine companion to <button type="button" onClick={() => onDetails(products[(products.indexOf(product) + 1) % products.length])}>{products[(products.indexOf(product) + 1) % products.length].name} ↗</button></p><div className="dialog-purchase"><div className="dialog-quantity" aria-label="Choose quantity"><button type="button" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((current) => Math.max(1, current - 1))}>−</button><output aria-live="polite" aria-label="Selected quantity">{quantity}</output><button type="button" aria-label="Increase quantity" onClick={() => setQuantity((current) => Math.min(99, current + 1))}>+</button></div><div className="dialog-bottom"><strong className="dialog-price">{price(product.price * quantity)}</strong><button className="dialog-add" type="button" onClick={() => { animateProductToBag(dialogRef.current?.querySelector<HTMLImageElement>('.dialog-photo img') ?? null); for (let index = 0; index < quantity; index += 1) onAdd(product.id); onClose() }}>Add {quantity > 1 ? `${quantity} to bag` : 'to bag'} <span>+</span></button></div></div></div></>}
  </dialog>
}

function useDialogFocus(isOpen: boolean, onClose: () => void, ref: RefObject<HTMLElement>) {
  useEffect(() => {
    if (!isOpen) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const container = ref.current
    const first = container?.querySelector<HTMLElement>('button, a[href], input')
    first?.focus()
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose() }
      if (event.key !== 'Tab' || !container) return
      const controls = [...container.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled])')]
      const firstControl = controls[0]
      const lastControl = controls.at(-1)
      if (event.shiftKey && document.activeElement === firstControl) { event.preventDefault(); lastControl?.focus() }
      else if (!event.shiftKey && document.activeElement === lastControl) { event.preventDefault(); firstControl?.focus() }
    }
    document.addEventListener('keydown', keydown)
    document.body.classList.add('cart-open')
    return () => { document.removeEventListener('keydown', keydown); document.body.classList.remove('cart-open'); previouslyFocused?.focus() }
  }, [isOpen, onClose, ref])
}

export function ProfileDialog({ open, onClose, profile, orders, signedIn, onSave, onSignOut, onAdvanceOrder }: {
  open: boolean
  onClose: () => void
  profile: ProfileDetails
  orders: OrderHistoryEntry[]
  signedIn: boolean
  onSave: (details: ProfileDetails) => void
  onSignOut: () => void
  onAdvanceOrder: (id: string) => void
}) {
  const ref = useRef<HTMLElement>(null)
  const [name, setName] = useState(profile.name === 'Guest Shopper' ? '' : profile.name)
  const [email, setEmail] = useState(profile.email)
  const [trackingOrder, setTrackingOrder] = useState<string | null>(null)
  useEffect(() => {
    setName(profile.name === 'Guest Shopper' ? '' : profile.name)
    setEmail(profile.email)
  }, [profile.name, profile.email])
  useEffect(() => { if (ref.current) ref.current.inert = !open }, [open])
  useDialogFocus(open, onClose, ref)

  const save = (event: FormEvent) => {
    event.preventDefault()
    onSave({ name: name.trim() || 'Guest Shopper', email: email.trim() })
  }
  return <div className={`profile-overlay ${open ? 'is-open' : ''}`} aria-hidden={!open} onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={ref} className="profile-dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <header className="profile-header">
        <div><p className="eyebrow">YOUR VERY OWN NOTHING</p><h2 id="profile-title">Your profile</h2></div>
        <button className="profile-close" type="button" onClick={onClose} aria-label="Close profile">×</button>
      </header>
      <div className="profile-content">
        <div className="profile-account">
          <span className="profile-avatar" aria-hidden="true">{(signedIn ? profile.name.trim() : 'G').slice(0, 1).toUpperCase()}</span>
          <div><strong>{signedIn ? profile.name : 'Guest profile'}</strong><small>{signedIn ? profile.email : 'Browsing without an account'}</small></div>
          {signedIn && <button className="profile-signout" type="button" onClick={onSignOut}>Sign out</button>}
        </div>
        {signedIn
          ? <form className="profile-form" onSubmit={save}>
            <h3>Account details</h3>
            <label>Name<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" /></label>
            <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></label>
            <button type="submit">Save details</button>
            <p>Demo profile saved only in this browser. No password or real authentication.</p>
          </form>
          : <p className="profile-guest-note">No account is needed to shop. Your order history is available here on this device.</p>}
        <section className="profile-orders" aria-labelledby="profile-orders-title">
          <div className="profile-orders-heading"><h3 id="profile-orders-title">Order history</h3><span>{orders.length} {orders.length === 1 ? 'ORDER' : 'ORDERS'}</span></div>
          {orders.length === 0 ? <p className="profile-orders-empty">No orders yet. Your fictional purchases will appear here after checkout.</p> : <div className="profile-order-list">
            {orders.map((order) => <article className="profile-order" key={order.id}>
              <div className="profile-order-top"><strong>{order.id}</strong><time dateTime={order.date}>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(order.date))}</time></div>
              <ul>{products.filter((product) => order.items[product.id]).map((product) => <li key={product.id}><span>{product.name} × {order.items[product.id]}</span><span>{price(product.price * order.items[product.id])}</span></li>)}</ul>
              <div className="profile-order-total"><span>{paymentMethodLabels[order.paymentMethod]}</span><strong>{price(order.total)}</strong></div>
              <button className="track-order-button" type="button" aria-expanded={trackingOrder === order.id} onClick={() => setTrackingOrder((current) => current === order.id ? null : order.id)}>{trackingOrder === order.id ? 'Hide tracking' : 'Track order'} <span aria-hidden="true">↗</span></button>
              {trackingOrder === order.id && <div className="order-tracking">
                <p>DEMO TRACKING · NO REAL DELIVERY</p>
                <ol>{trackingStages.map((stage, index) => <li key={stage} className={index <= order.trackingStep ? 'is-complete' : ''} aria-current={index === order.trackingStep ? 'step' : undefined}><span className="tracking-marker" aria-hidden="true">{index < order.trackingStep ? '✓' : String(index + 1).padStart(2, '0')}</span><span>{stage}</span></li>)}</ol>
                {order.trackingStep < trackingStages.length - 1
                  ? <button className="advance-tracking-button" type="button" onClick={() => onAdvanceOrder(order.id)}>Advance demo tracking</button>
                  : <p className="tracking-complete">Delivery complete. Nothing arrived.</p>}
              </div>}
            </article>)}
          </div>}
        </section>
      </div>
    </section>
  </div>
}

export function CartDrawer({ cart, open, onClose, onCheckout, onToast }: { cart: CartApi; open: boolean; onClose: () => void; onCheckout: () => void; onToast: (message: string) => void }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { if (ref.current) ref.current.inert = !open }, [open])
  useDialogFocus(open, onClose, ref)
  return <><button className={`cart-scrim ${open ? 'is-open' : ''}`} aria-label="Close bag" tabIndex={open ? 0 : -1} onClick={onClose} /><aside ref={ref} className={`cart-panel ${open ? 'is-open' : ''}`} role="dialog" aria-modal="true" aria-labelledby="cart-title" aria-hidden={!open}>
    <div className="cart-head"><div><p className="eyebrow">THE UNNECESSARIES</p><h2 id="cart-title">Your bag <span className="bag-count">{cart.count}</span></h2></div><button className="cart-close" type="button" onClick={onClose} aria-label="Close shopping bag">×</button></div>
    <div className="cart-items" aria-live="polite">{cart.count === 0 ? <div className="cart-empty-state"><span className="cart-empty-emblem" aria-hidden="true"><span className="cart-empty-symbol">🗑️</span></span><p>Nothing in here.<br />How appropriate.</p><button type="button" onClick={() => { onClose(); document.querySelector('#objects')?.scrollIntoView({ behavior: 'smooth' }) }}>Find something useless ↗</button></div> : products.filter((product) => cart.items[product.id]).map((product) => <div className="cart-row" key={product.id}><img src={product.image} alt="" /><div className="cart-row-copy"><strong>{product.name}</strong><small>{price(product.price)} each</small><div className="quantity-control" aria-label={`${product.name} quantity`}><button type="button" aria-label={`Decrease ${product.name} quantity`} onClick={() => cart.decrease(product.id)}>−</button><span aria-live="polite">{cart.items[product.id]}</span><button type="button" aria-label={`Increase ${product.name} quantity`} onClick={() => cart.add(product.id)}>+</button></div></div><div className="cart-row-end"><b>{price(product.price * cart.items[product.id])}</b><button className="remove-item" type="button" onClick={() => { cart.remove(product.id); onToast('Object removed. Your life remains unchanged.') }} aria-label={`Remove ${product.name} from bag`}>Remove</button></div></div>)}</div>
    {cart.count > 0 && <div className="cart-foot"><div className="cart-total"><span>SUBTOTAL · {cart.count} OBJECT{cart.count === 1 ? '' : 'S'}</span><strong>{price(cart.subtotal)}</strong></div><p className="shipping-note">Shipping: generously free above ₹2,500. Otherwise, a small fee for a large inconvenience.</p><button className="btn btn--dark checkout-button" type="button" onClick={onCheckout}>Continue to demo checkout <span className="btn-arrow">↗</span></button><p>No payment details. No real transaction. Just vibes.</p></div>}
  </aside></>
}

export function Checkout({ cart, onClose, onComplete, onOrderSaved }: { cart: CartApi; onClose: () => void; onComplete: () => void; onOrderSaved: (items: Record<string, number>, subtotal: number, total: number, paymentMethod: PaymentMethod) => void }) {
  const ref = useRef<HTMLElement>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi')
  useDialogFocus(true, onClose, ref)
  const estimatedShipping = cart.subtotal === 0 || cart.subtotal >= 2500 ? 0 : 99
  const total = cart.subtotal + estimatedShipping
  const finish = (event: FormEvent) => { event.preventDefault(); onOrderSaved(cart.items, cart.subtotal, total, paymentMethod); setConfirmed(true); cart.clear() }
  return <div className="checkout-screen">
    <section ref={ref} className="checkout-sheet" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
      <div className="checkout-top"><a className="wordmark" href="#top">THE<br />USELESS<span>®</span></a><button className="checkout-close" type="button" onClick={onClose} aria-label="Close demo checkout">×</button></div>
      {confirmed ? <div className="checkout-confirmation">
        <span className="confirmation-symbol" aria-hidden="true">✳</span>
        <p className="eyebrow"><i /> ORDER COMPLETE · IN OUR IMAGINATION</p>
        <h2 id="checkout-title">Thank you<br />for <em>nothing.</em></h2>
        <p>Your order has been lovingly processed by absolutely nobody. No money moved. No boxes are on their way. Your life remains precisely as complete as before.</p>
        <div className="confirmation-stamp">DEMO ORDER<br /><strong>NO PAYMENT TAKEN</strong></div>
        <button className="checkout-button" type="button" onClick={onComplete}>Return to beautiful pointlessness <span>↗</span></button>
      </div> : <>
        <div className="checkout-heading">
          <p className="eyebrow"><i /> A SECURELY UNSECURE CHECKOUT</p>
          <h2 id="checkout-title">A final act<br />of <em>nothing.</em></h2>
          <p>This is a frontend demonstration. Your order is pretend, no payment is collected, and the objects stay right here.</p>
        </div>
        <div className="checkout-columns">
          <div className="checkout-summary">
            <div className="summary-heading"><span>YOUR IMAGINARY ORDER</span><span>{cart.count} ITEM{cart.count === 1 ? '' : 'S'}</span></div>
            {products.filter((product) => cart.items[product.id]).map((product) => <div className="summary-item" key={product.id}><img src={product.image} alt="" /><div><strong>{product.name}</strong><small>Quantity {cart.items[product.id]}</small></div><b>{price(product.price * cart.items[product.id])}</b></div>)}
            <div className="summary-totals"><p><span>Subtotal</span><b>{price(cart.subtotal)}</b></p><p><span>Shipping</span><b>{estimatedShipping === 0 ? 'Complimentary nothing' : price(estimatedShipping)}</b></p><p className="summary-grand"><span>Total (fictional)</span><b>{price(total)}</b></p></div>
          </div>
          <form className="checkout-form" onSubmit={finish}>
            <fieldset>
              <legend>YOUR DETAILS (ENTIRELY OPTIONAL)</legend>
              <label>First name<input type="text" autoComplete="given-name" placeholder="A very real person" /></label>
              <label>Email address<input type="email" autoComplete="email" placeholder="you@nowhere.com" /></label>
              <p>These fields are decorative. Nothing is saved or sent anywhere.</p>
            </fieldset>
            <fieldset className="payment-options">
              <legend>CHOOSE A PAYMENT METHOD · DEMO ONLY</legend>
              {(['upi', 'card', 'cod'] as const).map((method) => <label className="payment-choice" key={method}>
                <input type="radio" name="payment-method" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} />
                <span>{paymentMethodLabels[method]}</span>
              </label>)}
              <p>No payment is processed. Card details are never requested.</p>
            </fieldset>
            <div className="demo-notice"><span aria-hidden="true">ⓘ</span><p><strong>Demo mode.</strong> This button simulates an order confirmation. It will never charge you or send an order.</p></div>
            <button className="place-order" type="submit">Place my fictional order <span>↗</span></button>
            <button className="return-to-bag" type="button" onClick={onClose}>← Return to your bag</button>
          </form>
        </div>
      </>}
    </section>
  </div>
}

export function Closing() {
  return <section className="closing section-pad section-cream" aria-labelledby="closing-title"><div className="closing-top"><span>05 — THE MOMENT OF TRUTH</span><span>YOU'VE COME THIS FAR.</span></div><div className="closing-main"><span className="closing-spark" aria-hidden="true">✳</span><h2 id="closing-title">Your life is<br /><em>complete.</em></h2><p>But your cart isn't.<br />Fix that. Or don't. We have no stake in this.</p><a href="#objects-title" className="btn btn--dark closing-button">Shop your next nothing <span className="btn-arrow">↗</span></a></div><div className="closing-bottom"><span>YOU DESERVE IT. (PROBABLY.)</span><span>NO REFUNDS ON NOTHING.</span></div></section>
}

export function SalePopup({ onAdd, enabled = true, initialOpen = false, initialOffer }: {
  onAdd: (id: string) => void
  enabled?: boolean
  initialOpen?: boolean
  initialOffer?: SalePopupOffer
}) {
  const ref = useRef<HTMLElement>(null)
  const [offer] = useState<SalePopupOffer>(() => initialOffer ?? createRandomSaleOffer())
  const [open, setOpen] = useState(initialOpen)

  const close = () => setOpen(false)

  useEffect(() => {
    if (initialOpen || !enabled) return
    const header = document.querySelector<HTMLElement>('.site-header')
    if (!header || header.getBoundingClientRect().width === 0) return

    const timer = window.setTimeout(() => {
      if (document.body.classList.contains('cart-open') || document.querySelector('dialog[open]')) return
      setOpen(true)
    }, 350)

    return () => window.clearTimeout(timer)
  }, [enabled, initialOpen])

  useDialogFocus(open, close, ref)

  if (!open) return null

  return <div className="sale-popup-overlay" onClick={(event) => { if (event.target === event.currentTarget) close() }}>
    <div className="sale-popup-stack">
      <section ref={ref} className="sale-popup" role="dialog" aria-modal="true" aria-labelledby="sale-popup-title">
        <div className="sale-popup-top">
          <p className="eyebrow"><i /> FLASH ANTI-SALE · {offer.badge}</p>
          <button className="sale-popup-close" type="button" onClick={close} aria-label="Close promotional offer">×</button>
        </div>
        <div className="sale-popup-body">
          <div className="sale-popup-media">
            <img src={offer.product.image} alt={offer.product.name} />
            <span className="sale-popup-stamp">SAVE −{price(offer.extraCharge)}</span>
          </div>
          <div className="sale-popup-copy">
            <span className="sale-popup-tag">{offer.product.tag}</span>
            <h2 id="sale-popup-title">{offer.product.name}</h2>
            <p className="sale-popup-headline">{offer.headline}</p>
            <div className="sale-popup-pricing" aria-label="Promotional pricing">
              <span className="sale-popup-old"><small>WAS</small><s>{price(offer.oldPrice)}</s></span>
              <span className="sale-popup-now"><small>DEAL PRICE</small><strong>{price(offer.product.price)}</strong></span>
              <span className="sale-popup-delta">+{price(offer.extraCharge)} MORE EXPENSIVE</span>
            </div>
            <div className="sale-popup-actions">
              <button
                className="sale-popup-add"
                type="button"
                onClick={() => {
                  animateProductToBag(ref.current?.querySelector<HTMLImageElement>('.sale-popup-media img') ?? null)
                  onAdd(offer.product.id)
                  close()
                }}
              >
                Claim terrible deal <span>+</span>
              </button>
              <button className="sale-popup-dismiss" type="button" onClick={close}>No thanks, I prefer keeping my money</button>
            </div>
          </div>
        </div>
      </section>
      <div className="sale-popup-below" role="note" aria-label="Offer availability">
        <span className="sale-popup-pulse" aria-hidden="true" />
        <p>{offer.footerNote}</p>
      </div>
    </div>
  </div>
}
