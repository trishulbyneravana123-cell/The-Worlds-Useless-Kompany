import { useCallback, useEffect, useState } from 'react'
import { products } from '../data/products'

const PROFILE_KEY = 'the-useless-profile-v1'
const ORDERS_KEY = 'the-useless-orders-v1'
const DEMO_SESSION_KEY = 'the-useless-demo-session-v1'

export type ProfileDetails = {
  name: string
  email: string
}

export type PaymentMethod = 'upi' | 'card' | 'cod'

export type OrderHistoryEntry = {
  id: string
  date: string
  items: Record<string, number>
  subtotal: number
  total: number
  paymentMethod: PaymentMethod
  trackingStep: number
}

const defaultProfile: ProfileDetails = { name: 'Guest Shopper', email: '' }

function isPaymentMethod(value: unknown): value is PaymentMethod {
  return value === 'upi' || value === 'card' || value === 'cod'
}

function readProfile(): ProfileDetails {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY)
    if (!raw) return defaultProfile
    const value = JSON.parse(raw) as Partial<ProfileDetails>
    return {
      name: typeof value.name === 'string' ? value.name : defaultProfile.name,
      email: typeof value.email === 'string' ? value.email : '',
    }
  } catch {
    return defaultProfile
  }
}

function readOrders(): OrderHistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY)
    if (!raw) return []
    const value: unknown = JSON.parse(raw)
    if (!Array.isArray(value)) return []
    return value.filter((order): order is OrderHistoryEntry => {
      if (!order || typeof order !== 'object') return false
      const entry = order as Partial<OrderHistoryEntry>
      return typeof entry.id === 'string'
        && typeof entry.date === 'string'
        && Number.isFinite(Date.parse(entry.date))
        && typeof entry.subtotal === 'number'
        && Number.isFinite(entry.subtotal)
        && typeof entry.total === 'number'
        && Number.isFinite(entry.total)
        && Boolean(entry.items)
        && typeof entry.items === 'object'
        && !Array.isArray(entry.items)
    }).map((order) => ({
      ...order,
      items: Object.fromEntries(Object.entries(order.items).filter(([id, quantity]) =>
        products.some((product) => product.id === id) && Number.isInteger(quantity) && quantity > 0,
      )),
      paymentMethod: isPaymentMethod(order.paymentMethod) ? order.paymentMethod : 'upi',
      trackingStep: Number.isInteger(order.trackingStep) ? Math.max(0, Math.min(3, order.trackingStep)) : 0,
    }))
  } catch {
    return []
  }
}

function readSignedIn(): boolean {
  try {
    return window.localStorage.getItem(DEMO_SESSION_KEY) === 'signed-in'
  } catch {
    return false
  }
}

export function useProfile() {
  const [profile, setProfile] = useState<ProfileDetails>(readProfile)
  const [orders, setOrders] = useState<OrderHistoryEntry[]>(readOrders)
  const [signedIn, setSignedIn] = useState(readSignedIn)

  useEffect(() => {
    try {
      window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
    } catch {
      // Profile details remain available in memory for this visit.
    }
  }, [profile])

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
    } catch {
      // Order history remains available in memory for this visit.
    }
  }, [orders])

  useEffect(() => {
    try {
      if (signedIn) window.localStorage.setItem(DEMO_SESSION_KEY, 'signed-in')
      else window.localStorage.removeItem(DEMO_SESSION_KEY)
    } catch {
      // Sign-in remains active in memory for this visit.
    }
  }, [signedIn])

  const saveProfile = useCallback((details: ProfileDetails) => setProfile(details), [])
  const signOut = useCallback(() => setSignedIn(false), [])
  const recordOrder = useCallback((items: Record<string, number>, subtotal: number, total: number, paymentMethod: PaymentMethod) => {
    setOrders((current) => [{
      id: `ULS-${Date.now()}`,
      date: new Date().toISOString(),
      items: { ...items },
      subtotal,
      total,
      paymentMethod,
      trackingStep: 0,
    }, ...current])
  }, [])
  const advanceOrder = useCallback((id: string) => {
    setOrders((current) => current.map((order) => order.id === id
      ? { ...order, trackingStep: Math.min(3, order.trackingStep + 1) }
      : order))
  }, [])

  return { profile, orders, signedIn, saveProfile, signOut, recordOrder, advanceOrder }
}
