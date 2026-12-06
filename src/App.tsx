import { useCallback, useEffect, useState } from 'react'
import { products, type Product } from './data/products'
import { useCart } from './hooks/useCart'
import { useProfile } from './hooks/useProfile'
import {
  BottomNavigation, BrandIntro, CartDrawer, Checkout, Closing, CursorFollower, Footer, Header, Hero, Philosophy, ProfileDialog,
  ProductCollection, ProductDialog, Reviews, SalePopup, SignatureFeature, SurpriseMe, TimeWasteBanner, UselessnessIndex,
} from './components'

type LaunchStage = 'gate' | 'intro' | 'ready'

const isJsdom = typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)

export default function App({ initialStage }: { initialStage?: LaunchStage } = {}) {
  const cart = useCart()
  const account = useProfile()
  const [launchStage, setLaunchStage] = useState<LaunchStage>(() => initialStage ?? (isJsdom ? 'ready' : 'gate'))
  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [toast, setToast] = useState('')

  const notify = useCallback((message: string) => setToast(message), [])
  const closeCart = useCallback(() => setCartOpen(false), [])
  const closeCheckout = useCallback(() => setCheckoutOpen(false), [])
  const closeProfile = useCallback(() => setProfileOpen(false), [])
  const openDetails = useCallback((product: Product) => setSelectedProduct(product), [])
  const closeDetails = useCallback(() => setSelectedProduct(null), [])
  const addToCart = useCallback((id: string) => {
    cart.add(id)
    const product = products.find((item) => item.id === id)
    notify(`${product?.name ?? 'Object'} added. A bold decision.`)
  }, [cart.add, notify])
  const startCheckout = useCallback(() => { setCartOpen(false); setCheckoutOpen(true) }, [])
  const finishCheckout = useCallback(() => { setCheckoutOpen(false); notify('Order complete. Nothing is on its way.') }, [notify])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2400)
    return () => window.clearTimeout(timer)
  }, [toast])

  return <>
    <CursorFollower />
    <a className="skip-link" href="#main">Skip to content</a>
    {launchStage === 'gate' && <TimeWasteBanner onComplete={() => setLaunchStage('intro')} />}
    {launchStage === 'intro' && <BrandIntro onFinish={() => setLaunchStage('ready')} />}
    <Header count={cart.count} onCart={() => setCartOpen(true)} signedIn={account.signedIn} onProfileOpen={() => setProfileOpen(true)} />
    <main id="main">
      <Hero onDetails={openDetails} />
      <Philosophy />
      <ProductCollection onDetails={openDetails} onAdd={addToCart} />
      <SurpriseMe onDetails={openDetails} onAdd={addToCart} />
      <SignatureFeature />
      <UselessnessIndex onDetails={openDetails} onAdd={addToCart} />
      <Reviews />
      <Closing />
    </main>
    <Footer />
    <BottomNavigation onProfileOpen={() => setProfileOpen(true)} profileOpen={profileOpen} signedIn={account.signedIn} />
    <CartDrawer cart={cart} open={cartOpen} onClose={closeCart} onCheckout={startCheckout} onToast={notify} />
    <ProfileDialog open={profileOpen} onClose={closeProfile} profile={account.profile} orders={account.orders} signedIn={account.signedIn} onSave={account.saveProfile} onSignOut={account.signOut} onAdvanceOrder={account.advanceOrder} />
    {checkoutOpen && <Checkout cart={cart} onClose={closeCheckout} onComplete={finishCheckout} onOrderSaved={account.recordOrder} />}
    <ProductDialog product={selectedProduct} onClose={closeDetails} onAdd={addToCart} onDetails={openDetails} />
    <SalePopup enabled={launchStage === 'ready'} onAdd={addToCart} />
    <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">{toast}</div>
  </>
}
