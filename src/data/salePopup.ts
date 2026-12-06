import { products, type Product } from './products'

export type SalePopupOffer = {
  product: Product
  oldPrice: number
  extraCharge: number
  badge: string
  headline: string
  footerNote: string
}

type SaleOfferTemplate = {
  oldPrices: number[]
  badges: string[]
  headlines: string[]
  notes: string[]
}

// Ordered mentally from lowest-priced item (₹599) to highest (₹2,499):
// reverse discounts scale up from a ₹10–₹20 markup on cheaper items to ₹200–₹350 on Premium Air.
const offerTemplates: Record<string, SaleOfferTemplate> = {
  rock: {
    oldPrices: [589, 584, 579],
    badges: ['REVERSE DISCOUNT', 'ANTI-BARGAIN', 'ROCK TAX APPLIED'],
    headlines: [
      'A rock that normally costs less is now boldly more.',
      'Zero therapy. Slightly heavier price tag.',
    ],
    notes: [
      'Hurry! Only 1,000,000 pieces left per person. Rocks are moving at glacial speed.',
      'Limited earth supply: just 999,997 silent pebbles left for your desk.',
      'Flash non-discount: pay ₹{extra} more today for zero emotional advice.',
    ],
  },
  spoon: {
    oldPrices: [687, 684, 679],
    badges: ['CUT THE WRONG WAY', 'STIR-FREE SURGE', 'NO-BARGAIN SALE'],
    headlines: [
      'Now priced slightly higher for superior breakfast staring.',
      'We shaved ₹{extra} off the wrong end of the price.',
    ],
    notes: [
      'Only 1,000,000 spoons left per person — strictly not valid for soup.',
      'Act fast before dinner! Offer expires whenever you stop staring at it.',
      'Special anti-deal: ₹{extra} extra for guaranteed zero stirring efficiency.',
    ],
  },
  notebook: {
    oldPrices: [784, 779, 774],
    badges: ['BLANK PAGE SURGE', 'ANTI-SALE', 'PROCASTINATION FEE'],
    headlines: [
      'Nothing written inside, yet somehow ₹{extra} pricier today.',
      'Pay extra for ideas you still plan to start next Monday.',
    ],
    notes: [
      'Only 1,000,000 empty pages left per person. Start nothing today!',
      'Hurry! 999,999 future abandoned projects waiting inside.',
      'Exclusive markup: pay ₹{extra} more for ideas you still will not write down.',
    ],
  },
  sakura: {
    oldPrices: [881, 879, 874],
    badges: ['PETAL INFLATION', 'CHERRY MARKUP', 'USELESS DEAL'],
    headlines: [
      'Pure aesthetic pause, now with an extra ₹{extra} of confidence.',
      'Does nothing for your to-do list, costs slightly more for the honour.',
    ],
    notes: [
      'Only 1,000,000 petals left per person. Productivity remains unaffected.',
      'Going fast (not really): grab yours before spring forgets to happen.',
      'Limited shinobi-tier markup: ₹{extra} extra for pure desk distraction.',
    ],
  },
  silence: {
    oldPrices: [979, 969, 959],
    badges: ['REVERSE DISCOUNT', 'PAY MORE SAVE LESS', 'QUIET SURCHARGE'],
    headlines: [
      'Why pay ₹{old} for silence when you can heroically pay ₹999?',
      'We cut ₹{extra} in the wrong direction so your quiet feels VIP.',
    ],
    notes: [
      'Hurry! Only 1,000,000 bottles of nothing left per person. Shhh.',
      'Rare reverse-deal: we cut ₹{extra} off the wrong side so you pay ₹999 instead of ₹{old}.',
      'Warning: 999,994 quiet jars remaining. Do not open near loud relatives.',
    ],
  },
  nothing: {
    oldPrices: [1169, 1159, 1149],
    badges: ['EMPTY BOX SURGE', 'LESS FOR MORE', 'VOID TARIFF'],
    headlines: [
      'Literally nothing inside, now marked up by ₹{extra} for dramatic effect.',
      'The unboxing takes 0.4 seconds. The extra ₹{extra} lasts forever.',
    ],
    notes: [
      'Only 1,000,000 empty boxes left per person — now with ₹{extra} extra nothing inside.',
      'Selling out slowly! 999,999 identical voids available immediately.',
      'Unbeatable anti-sale: pay more for less, packed carefully by nobody.',
    ],
  },
  'dual-drivers': {
    oldPrices: [1259, 1249, 1239],
    badges: ['INDECISION FEE', 'DOUBLE MARKUP', 'NO CONSENSUS'],
    headlines: [
      'Two screwdrivers that cannot agree, now ₹{extra} more expensive.',
      'Neither tool volunteered for a discount, so we raised the price.',
    ],
    notes: [
      'Only 1,000,000 indecisive pairs left per person. Neither screwdriver agrees.',
      'Limited stock of 999,992 pink handles — loose screws sold spiritually.',
      'Hardware anti-deal: ₹{extra} extra for double the tools and zero agreement.',
    ],
  },
  umbrella: {
    oldPrices: [1424, 1399, 1379],
    badges: ['INVISIBLE MARKUP', 'MONSOON SURGE', 'CANOPY NOT INCLUDED'],
    headlines: [
      'Invisible protection, very visible ₹{extra} price increase.',
      'Pay ₹{extra} more today and still get completely soaked.',
    ],
    notes: [
      'Only 1,000,000 invisible canopies left per person. You might already be holding one.',
      'Nearly sold out (we think — we cannot actually see the warehouse inventory).',
      'Monsoon anti-sale: pay ₹{extra} extra to stay completely exposed to the weather.',
    ],
  },
  'watering-can': {
    oldPrices: [1779, 1749, 1719],
    badges: ['DROUGHT LUXURY', 'DRY POUR DEAL', 'BOTANICAL TAX'],
    headlines: [
      'Carefully engineered indoor drought, marked up by ₹{extra}.',
      'Your ferns get zero water and you pay ₹{extra} extra for the drama.',
    ],
    notes: [
      'Only 1,000,000 dry pours left per person. Your houseplants have been warned.',
      'Act now! 999,995 droplets of misplaced confidence remaining.',
      'Botanical markup event: ₹{extra} extra for theatrical indoor droughts.',
    ],
  },
  air: {
    oldPrices: [2299, 2249, 2149],
    badges: ['LUXURY SURGE', 'OXYGEN TARIFF', 'VIP BREATHING'],
    headlines: [
      'The exact air around your face, now ₹{extra} pricier in a bottle.',
      'Why breathe for free when this jar costs ₹{extra} more than yesterday?',
    ],
    notes: [
      'Only 1,000,000 breaths left per person — please breathe responsibly.',
      'Ultra-limited edition: 999,991 jars of locally sourced atmosphere remaining.',
      'Luxury surge pricing: pay ₹{extra} more for the air already inside your room.',
    ],
  },
}

function pickRandom<T>(items: T[], random = Math.random): T {
  return items[Math.floor(random() * items.length) % items.length]
}

function formatCopy(template: string, oldPrice: number, extraCharge: number): string {
  return template
    .replace(/\{old\}/g, new Intl.NumberFormat('en-IN').format(oldPrice))
    .replace(/\{extra\}/g, new Intl.NumberFormat('en-IN').format(extraCharge))
}

export function createRandomSaleOffer(random = Math.random): SalePopupOffer {
  const catalog = [...products].sort((a, b) => a.price - b.price)
  const product = pickRandom(catalog, random)
  const template = offerTemplates[product.id] ?? {
    oldPrices: [Math.max(1, product.price - 20)],
    badges: ['REVERSE DISCOUNT'],
    headlines: ['Pay ₹{extra} more today for absolutely no reason.'],
    notes: ['Hurry! Only 1,000,000 pieces left per person.'],
  }
  const oldPrice = pickRandom(template.oldPrices, random)
  const extraCharge = Math.max(1, product.price - oldPrice)
  const badge = pickRandom(template.badges, random)
  const headline = formatCopy(pickRandom(template.headlines, random), oldPrice, extraCharge)
  const footerNote = formatCopy(pickRandom(template.notes, random), oldPrice, extraCharge)

  return {
    product,
    oldPrice,
    extraCharge,
    badge,
    headline,
    footerNote,
  }
}
