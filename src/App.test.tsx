import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { SalePopup } from './components'
import { products } from './data/products'
import { createRandomSaleOffer } from './data/salePopup'

describe('THE USELESSÂ® storefront interactions', () => {
  it('adds products, adjusts quantities, removes them, and calculates the subtotal', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Add Bottled Silence to bag' }))
    expect(screen.getByText('1', { selector: '.bag-button .bag-icon-count' })).toBeTruthy()
    expect(document.querySelector('.main-nav a[href="#objects-title"] span')).toBeNull()
    expect(document.querySelector('.shop-nav-bag')).toBeNull()
    expect(document.querySelector('.bottom-nav-shop-icon')).toBeNull()
    await user.click(screen.getByRole('button', { name: /Open shopping bag, 1 item/ }))
    const drawer = screen.getByRole('dialog', { name: /Your bag/ })
    expect(within(drawer).getByText(/999/, { selector: '.cart-total strong' })).toBeTruthy()

    await user.click(within(drawer).getByRole('button', { name: 'Increase Bottled Silence quantity' }))
    expect(within(drawer).getByText(/1,998/, { selector: '.cart-total strong' })).toBeTruthy()
    expect(within(drawer).getByText('2', { selector: '.quantity-control span' })).toBeTruthy()

    await user.click(within(drawer).getByRole('button', { name: 'Decrease Bottled Silence quantity' }))
    expect(within(drawer).getByText(/999/, { selector: '.cart-total strong' })).toBeTruthy()
    await user.click(within(drawer).getByRole('button', { name: 'Remove Bottled Silence from bag' }))
    expect(within(drawer).getByText(/Nothing in here/)).toBeTruthy()
  })

  it('persists the bag in localStorage across app mounts', async () => {
    const user = userEvent.setup()
    const view = render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add Premium Air to bag' }))
    expect(JSON.parse(window.localStorage.getItem('the-useless-cart-v1') ?? '{}')).toEqual({ air: 1 })
    view.unmount()
    render(<App />)
    expect(screen.getByRole('button', { name: /Open shopping bag, 1 item/ })).toBeTruthy()
  })

  it('opens product details, switches gallery views, and adds from the detail overlay', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: /^Details/ })[0])
    const dialog = screen.getByRole('dialog', { name: 'Bottled Silence' })
    expect(within(dialog).getByText(/UNUSEFULNESS METER/)).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: 'CLOSER LOOK' }))
    expect(within(dialog).getByRole('button', { name: 'CLOSER LOOK' }).getAttribute('aria-pressed')).toBe('true')
    await user.click(within(dialog).getByRole('button', { name: /Add to bag/ }))
    expect(screen.getByRole('button', { name: /Open shopping bag, 1 item/ })).toBeTruthy()
    await waitFor(() => expect(dialog.hasAttribute('open')).toBe(false))
  })

  it('lets shoppers set a product quantity before adding it from details', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: /^Details/ })[0])
    const dialog = screen.getByRole('dialog', { name: 'Bottled Silence' })

    await user.click(within(dialog).getByRole('button', { name: 'Increase quantity' }))
    expect(within(dialog).getByLabelText('Selected quantity').textContent).toBe('2')
    expect(within(dialog).getByText('₹1,998')).toBeTruthy()
    await user.click(within(dialog).getByRole('button', { name: /Add 2 to bag/ }))
    expect(screen.getByRole('button', { name: /Open shopping bag, 2 items/ })).toBeTruthy()
  })

  it('keeps the newsletter form explicitly local and does not send an address', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByRole('textbox', { name: 'Your email address' }), 'reader@example.test')
    await user.click(screen.getByRole('button', { name: /Keep me posted/ }))
    expect(screen.getByText('There is no mailing list. Your inbox is safe.')).toBeTruthy()
    expect(window.localStorage.getItem('reader@example.test')).toBeNull()
  })

  it('opens the featured product details when its image is clicked', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'View details for featured Bottled Silence' }))
    expect(screen.getByRole('dialog', { name: 'Bottled Silence' })).toBeTruthy()
  })

  it('adds Useless Sakura as the tenth product and opens its details', async () => {
    const user = userEvent.setup()
    render(<App />)
    const card = document.querySelector('#product-sakura') as HTMLElement
    expect(within(card).getByText('NO. 010')).toBeTruthy()
    expect(within(card).getByText('Those who know, know — Naruto fans will understand.')).toBeTruthy()
    expect(within(card).getByRole('img', { name: 'Useless Sakura' }).getAttribute('src')).toBe('images/sakura.jpg')
    await user.click(within(card).getByRole('button', { name: 'View details for Useless Sakura' }))
    expect(screen.getByRole('dialog', { name: 'Useless Sakura' })).toBeTruthy()
  })

  it('filters, searches, sorts, and resets the product collection', async () => {
    const user = userEvent.setup()
    render(<App />)
    const cards = () => Array.from(document.querySelectorAll('.product-grid .product-card'), (card) => card.id)
    const filters = screen.getByRole('group', { name: 'Filter products by category' })
    await user.click(within(filters).getByRole('button', { name: 'Desk' }))
    expect(cards()).toEqual(['product-notebook', 'product-spoon', 'product-dual-drivers'])
    expect(screen.getByText(/Showing \d+ of \d+ objects/)).toBeTruthy()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort products' }), 'price-asc')
    expect(cards()).toEqual(['product-spoon', 'product-notebook', 'product-dual-drivers'])

    await user.type(screen.getByRole('searchbox', { name: 'Search the collection' }), 'naruto')
    expect(screen.getByText('Nothing quite this specific exists. Yet.')).toBeTruthy()
    const emptyState = screen.getByText('Nothing quite this specific exists. Yet.').closest('.collection-empty')
    expect(emptyState).not.toBeNull()
    await user.click(within(emptyState as HTMLElement).getByRole('button', { name: 'Reset filters ↺' }))
    expect(cards()).toHaveLength(10)
    expect(within(filters).getByRole('button', { name: 'All objects' }).getAttribute('aria-pressed')).toBe('true')
    expect((screen.getByRole('combobox', { name: 'Sort products' }) as HTMLSelectElement).value).toBe('featured')
  })

  it('advances through all three assessment questions and maps scores to recommendations', async () => {
    const user = userEvent.setup()
    render(<App />)
    const rounds = [
      { answers: ['Optimising my morning routine.', 'Something genuinely important.', 'Make it useful.'], result: 'The Reluctant Practicalist', score: '33', recommendation: 'Unfinished Notebook' },
      { answers: ['Starting a book I may not finish.', 'How to make meetings shorter.', 'Make it interesting.'], result: 'The Casual Absurdist', score: '67', recommendation: 'Bottled Silence' },
      { answers: ['Existing near a houseplant.', 'Why the moon follows my car.', 'Make absolutely no effort.'], result: 'The Grand Uselessness', score: '100', recommendation: 'Emotional Support Rock' },
    ]

    for (const round of rounds) {
      for (let index = 0; index < round.answers.length; index += 1) {
        const answer = round.answers[index]
        await user.click(screen.getByRole('button', { name: new RegExp(answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }))
        if (index < round.answers.length - 1) {
          await waitFor(() => expect(screen.getByRole('button', { name: new RegExp(round.answers[index + 1]) })).toBeTruthy())
        }
      }
      await waitFor(() => expect(screen.getByText(round.result)).toBeTruthy())
      expect(document.querySelector('.score-ring strong')).toBeTruthy()
      expect(screen.getByText(round.recommendation, { selector: '.quiz-recommendation strong' })).toBeTruthy()
      await user.click(screen.getByRole('button', { name: /TAKE THE ASSESSMENT AGAIN/ }))
      await waitFor(() => expect(screen.getByText(/Your ideal Sunday involves/)).toBeTruthy())
    }
  }, 15000)

  it('reveals a random product and lets the visitor add or inspect it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: /Find my unnecessary thing/ }))
    const result = await screen.findByText('THE UNIVERSE HAS DECIDED')
    const resultCard = result.closest('.surprise-result') as HTMLElement
    const productName = within(resultCard).getByText(/Bottled Silence|Invisible Umbrella|Premium Air|Unfinished Notebook|Nothing Box|Emotional Support Rock|The Last Drop|Spoon of Contemplation|The Uncommitted Pair|Useless Sakura/)
    expect(productName).toBeTruthy()
    await user.click(within(resultCard).getByRole('button', { name: /Add .* to bag/ }))
    expect(screen.getByRole('button', { name: /Open shopping bag, 1 item/ })).toBeTruthy()
  })

  it('shows a no-payment demo checkout and a humorous confirmation', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add Nothing Box to bag' }))
    await user.click(screen.getByRole('button', { name: /Open shopping bag, 1 item/ }))
    await user.click(screen.getByRole('button', { name: /Continue to demo checkout/ }))
    expect(screen.getByText('YOUR IMAGINARY ORDER')).toBeTruthy()
    expect(screen.getByText(/no payment is collected/i)).toBeTruthy()
    await user.click(screen.getByRole('radio', { name: 'Card · demo' }))
    await user.click(screen.getByRole('button', { name: /Place my fictional order/ }))
    expect(screen.getByText(/No money moved/)).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem('the-useless-orders-v1') ?? '[]')[0].paymentMethod).toBe('card')
    expect(JSON.parse(window.localStorage.getItem('the-useless-cart-v1') ?? '{}')).toEqual({})
    await user.click(screen.getByRole('button', { name: /Return to beautiful pointlessness/ }))
    expect(screen.queryByText('YOUR IMAGINARY ORDER')).toBeNull()
  })

  it('completes the full discovery-to-checkout journey in one visit', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: /Find my unnecessary thing/ }))
    const discovery = await screen.findByText('THE UNIVERSE HAS DECIDED')
    const discoveryCard = discovery.closest('.surprise-result') as HTMLElement
    await user.click(within(discoveryCard).getByRole('button', { name: /^Details/ }))
    const details = screen.getByRole('dialog', { name: /^(Bottled Silence|Invisible Umbrella|Premium Air|Unfinished Notebook|Nothing Box|Emotional Support Rock|The Last Drop|Spoon of Contemplation|The Uncommitted Pair|Useless Sakura)$/ })
    expect(within(details).getByText(/UNUSEFULNESS METER/)).toBeTruthy()
    await user.click(within(details).getByRole('button', { name: /Add to bag/ }))
    await user.click(screen.getByRole('button', { name: /Open shopping bag, 1 item/ }))
    await user.click(screen.getByRole('button', { name: 'Close shopping bag' }))

    const answers = ['Existing near a houseplant.', 'Why the moon follows my car.', 'Make absolutely no effort.']
    for (let index = 0; index < answers.length; index += 1) {
      await user.click(screen.getByRole('button', { name: new RegExp(answers[index]) }))
      if (index < answers.length - 1) {
        await waitFor(() => expect(screen.getByRole('button', { name: new RegExp(answers[index + 1]) })).toBeTruthy())
      }
    }
    await screen.findByText('The Grand Uselessness')
    expect(screen.getByText('Emotional Support Rock', { selector: '.quiz-recommendation strong' })).toBeTruthy()
    const recommendation = document.querySelector('.quiz-recommendation') as HTMLElement
    await user.click(within(recommendation).getByRole('button', { name: 'Add Emotional Support Rock to bag' }))
    await user.click(screen.getByRole('button', { name: /Open shopping bag, 2 items/ }))
    const bag = screen.getByRole('dialog', { name: /Your bag/ })
    const rockRow = within(bag).getByText('Emotional Support Rock').closest('.cart-row') as HTMLElement
    const rockQuantity = Number(rockRow.querySelector('.quantity-control span')?.textContent)
    expect(rockRow.querySelector('.cart-row-end b')?.textContent).toBe(`₹${(599 * rockQuantity).toLocaleString('en-IN')}`)
    await user.click(within(bag).getByRole('button', { name: /Continue to demo checkout/ }))
    expect(screen.getByText('YOUR IMAGINARY ORDER')).toBeTruthy()
    expect(screen.getByText(/no payment is collected/i)).toBeTruthy()
  }, 15000)

  it('keeps every in-page link pointed at an existing section', () => {
    const { container } = render(<App />)
    const ids = new Set(Array.from(container.querySelectorAll('[id]'), (element) => element.id))
    const missing = Array.from(container.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'))
      .map((anchor) => anchor.getAttribute('href')?.slice(1) ?? '')
      .filter((id) => id && !ids.has(id))
    expect(missing).toEqual([])
  })

  it('navigates Home and Shop and opens sign-in from mobile navigation', async () => {
    const user = userEvent.setup()
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    await user.click(within(nav).getByRole('link', { name: 'Shop' }))
    expect(window.location.hash).toBe('#objects-title')
    await user.click(within(nav).getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('dialog', { name: 'Your profile' })).toBeTruthy()
    await user.click(within(screen.getByRole('dialog', { name: 'Your profile' })).getByRole('button', { name: 'Close profile' }))
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    window.history.replaceState(null, '', '#top')
    await user.click(within(nav).getByRole('link', { name: 'Home' }))
    expect(window.location.hash).toBe('#top')
    expect(document.getElementById('top')?.classList.contains('announcement')).toBe(true)
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
    scrollTo.mockRestore()
  })

  it('signs into a local demo account and persists the session', async () => {
    const user = userEvent.setup()
    const view = render(<App />)
    const header = document.querySelector('.site-header') as HTMLElement
    await user.click(within(header).getByRole('button', { name: 'Sign in' }))
    const profile = screen.getByRole('dialog', { name: 'Your profile' })
    const name = within(profile).getByRole('textbox', { name: 'Name' })
    await user.type(name, 'Ada Shopper')
    await user.type(within(profile).getByRole('textbox', { name: 'Email address' }), 'ada@example.test')
    await user.click(within(profile).getByRole('button', { name: 'Sign in locally' }))
    expect(within(profile).getByText('Ada Shopper')).toBeTruthy()
    expect(JSON.parse(window.localStorage.getItem('the-useless-profile-v1') ?? '{}')).toEqual({ name: 'Ada Shopper', email: 'ada@example.test' })
    expect(window.localStorage.getItem('the-useless-demo-session-v1')).toBe('signed-in')
    expect(within(header).getByRole('button', { name: 'Open account' })).toBeTruthy()

    view.unmount()
    render(<App />)
    const reopenedHeader = document.querySelector('.site-header') as HTMLElement
    expect(within(reopenedHeader).getByRole('button', { name: 'Open account' })).toBeTruthy()
    await user.click(within(reopenedHeader).getByRole('button', { name: 'Open account' }))
    const reopenedProfile = screen.getByRole('dialog', { name: 'Your profile' })
    expect(within(reopenedProfile).getByText('Ada Shopper')).toBeTruthy()
    await user.click(within(reopenedProfile).getByRole('button', { name: 'Sign out' }))
    expect(window.localStorage.getItem('the-useless-demo-session-v1')).toBeNull()
    expect(within(reopenedHeader).getByRole('button', { name: 'Sign in' })).toBeTruthy()
  })

  it('stores completed demo purchases in profile order history', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add Bottled Silence to bag' }))
    await user.click(screen.getByRole('button', { name: /Open shopping bag, 1 item/ }))
    await user.click(screen.getByRole('button', { name: /Continue to demo checkout/ }))
    await user.click(screen.getByRole('button', { name: /Place my fictional order/ }))
    await user.click(await screen.findByRole('button', { name: /Return to beautiful pointlessness/ }))
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    await user.click(within(nav).getByRole('button', { name: 'Sign in' }))
    const profile = screen.getByRole('dialog', { name: 'Your profile' })
    expect(within(profile).getByRole('heading', { name: 'Order history' })).toBeTruthy()
    expect(within(profile).getByText('Bottled Silence × 1')).toBeTruthy()
    expect(within(profile).getByText('UPI · demo')).toBeTruthy()
    const trackingButton = within(profile).getByRole('button', { name: /Track order/ })
    await user.click(trackingButton)
    expect(within(profile).getByText('Order placed')).toBeTruthy()
    for (const stage of ['Packing your nothing', 'En route to nowhere', 'Delivered in spirit']) {
      await user.click(within(profile).getByRole('button', { name: 'Advance demo tracking' }))
      expect(within(profile).getByText(stage)).toBeTruthy()
    }
    expect(within(profile).getByText('Delivery complete. Nothing arrived.')).toBeTruthy()
    expect(within(profile).queryByRole('button', { name: 'Advance demo tracking' })).toBeNull()
    await waitFor(() => expect(JSON.parse(window.localStorage.getItem('the-useless-orders-v1') ?? '[]')[0].trackingStep).toBe(3))
  })

  it('keeps Shop, Our philosophy, and Discover in the main navigation', () => {
    render(<App />)
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(nav).getByRole('link', { name: /Shop/ }).getAttribute('href')).toBe('#objects-title')
    expect(within(nav).getByRole('link', { name: 'Our philosophy' }).getAttribute('href')).toBe('#manifesto')
    expect(within(nav).getByRole('link', { name: 'Discover' }).getAttribute('href')).toBe('#discover')
  })

  it('opens and closes the mobile navigation with an accessible expanded state', async () => {
    const user = userEvent.setup()
    render(<App />)
    const toggle = screen.getByRole('button', { name: 'Open navigation' })
    await user.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(nav.classList.contains('is-open')).toBe(true)
    await user.click(within(nav).getByRole('link', { name: 'Discover' }))
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(nav.classList.contains('is-open')).toBe(false)
  })

  it('shows explicit Add to bag label with inline confirmation and active-filter reset state', async () => {
    const user = userEvent.setup()
    render(<App />)

    const addButton = screen.getByRole('button', { name: 'Add Bottled Silence to bag' })
    expect(addButton.textContent).toContain('Add to bag')
    await user.click(addButton)
    expect(addButton.textContent).toContain('Added to bag')
    expect(addButton.classList.contains('is-added')).toBe(true)

    await user.click(screen.getByRole('button', { name: 'Atmosphere' }))
    expect(screen.getByText(/Showing \d+ of \d+ objects/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove Atmosphere filter' })).toBeTruthy()
    const resetBtn = screen.getByRole('button', { name: /Reset filters/ })
    expect(resetBtn).toBeTruthy()
    await user.click(resetBtn)
    expect(screen.getByText('10 objects of questionable value')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Reset filters/ })).toBeNull()
  })

  it('shows explicit Add to bag label with inline confirmation and active-filter reset state', async () => {
    const user = userEvent.setup()
    render(<App />)

    const addButton = screen.getByRole('button', { name: 'Add Bottled Silence to bag' })
    expect(addButton.textContent).toContain('Add to bag')
    await user.click(addButton)
    expect(addButton.textContent).toContain('Added to bag')
    expect(addButton.classList.contains('is-added')).toBe(true)

    await user.click(screen.getByRole('button', { name: 'Atmosphere' }))
    expect(screen.getByText('Showing 3 of 10 objects')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Remove Atmosphere filter' })).toBeTruthy()
    const resetBtn = screen.getByRole('button', { name: /Reset filters/ })
    expect(resetBtn).toBeTruthy()
    await user.click(resetBtn)
    expect(screen.getByText('10 objects of questionable value')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Reset filters/ })).toBeNull()
  })

  it('creates randomized reverse-discount pop-up offers from existing products without altering the item list', () => {
    const seen = new Set<string>()
    for (let i = 0; i < products.length; i += 1) {
      const offer = createRandomSaleOffer(() => i / products.length)
      seen.add(offer.product.id)
      expect(offer.oldPrice).toBeLessThan(offer.product.price)
      expect(offer.extraCharge).toBe(offer.product.price - offer.oldPrice)
      expect(offer.footerNote.length).toBeGreaterThan(10)
    }
    expect(seen.size).toBe(products.length)

    render(<App />)
    const grid = document.querySelector('.product-grid') as HTMLElement
    expect(grid.querySelectorAll('.product-card')).toHaveLength(10)
    expect(within(grid).queryByText(/MORE EXPENSIVE|Only 1,000,000/)).toBeNull()
  })

  it('shows a funny pop-up ad with existing product art, inflated deal price, footer note, and add/close actions', async () => {
    const user = userEvent.setup()
    const onAdd = vi.fn()
    const silence = products.find((item) => item.id === 'silence')!
    const offer = {
      product: silence,
      oldPrice: 979,
      extraCharge: 20,
      badge: 'REVERSE DISCOUNT',
      headline: 'Why pay ₹979 for silence when you can heroically pay ₹999?',
      footerNote: 'Hurry! Only 1,000,000 bottles of nothing left per person. Shhh.',
    }

    const view = render(<SalePopup onAdd={onAdd} initialOpen initialOffer={offer} />)
    const dialog = screen.getByRole('dialog', { name: 'Bottled Silence' })
    expect(within(dialog).getByRole('img', { name: 'Bottled Silence' }).getAttribute('src')).toBe('images/01_Bottled_Silence.jpg')
    expect(within(dialog).getByText('₹979')).toBeTruthy()
    expect(within(dialog).getByText('₹999')).toBeTruthy()
    expect(within(dialog).getByText('+₹20 MORE EXPENSIVE')).toBeTruthy()
    expect(screen.getByRole('note', { name: 'Offer availability' }).textContent).toContain('1,000,000')

    await user.click(within(dialog).getByRole('button', { name: /Claim terrible deal/ }))
    expect(onAdd).toHaveBeenCalledWith('silence')
    expect(screen.queryByRole('dialog', { name: 'Bottled Silence' })).toBeNull()

    view.unmount()
    render(<SalePopup onAdd={onAdd} initialOpen initialOffer={offer} />)
    await user.click(screen.getByRole('button', { name: 'No thanks, I prefer keeping my money' }))
    expect(screen.queryByRole('dialog', { name: 'Bottled Silence' })).toBeNull()
  })

  it('uses a dustbin emoji for the cart icon and shows the 1-to-10 time-waster banner before launch', async () => {
    const user = userEvent.setup()
    const view = render(<App />)
    expect(document.querySelector('.bag-button .bag-dustbin')?.textContent).toBe('🗑️')
    await user.click(screen.getByRole('button', { name: /Open shopping bag, 0 items/ }))
    const drawer = screen.getByRole('dialog', { name: /Your bag/ })
    expect(within(drawer).getByText('🗑️')).toBeTruthy()
    view.unmount()

    vi.useFakeTimers()
    try {
      render(<App initialStage="gate" />)
      const gate = screen.getByRole('dialog', { name: /Pick a number between 1 and 10/ })
      const boxes = within(gate).getByRole('group', { name: 'Choose a number from 1 to 10' })
      expect(within(boxes).getAllByRole('button')).toHaveLength(10)

      fireEvent.click(within(boxes).getByRole('button', { name: '7' }))
      expect(screen.getByText('SEE HOW WE WASTED YOUR USELESS TIME')).toBeTruthy()
      expect(screen.getByText('😄')).toBeTruthy()

      act(() => { vi.advanceTimersByTime(4999) })
      expect(screen.getByText('SEE HOW WE WASTED YOUR USELESS TIME')).toBeTruthy()
      act(() => { vi.advanceTimersByTime(1) })
      expect(screen.queryByText('SEE HOW WE WASTED YOUR USELESS TIME')).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })
})
