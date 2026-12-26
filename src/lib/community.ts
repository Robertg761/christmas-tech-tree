import { useCallback, useEffect, useRef, useState } from 'react'
import type { Device, GiftInput, TreeState } from './devices'

async function request<T>(payload?: { method: string; body: object }): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api/tree', {
      cache: 'no-store',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(20000),
      ...(payload && {
        method: payload.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload.body),
      }),
    })
  } catch {
    throw new Error('Couldn’t connect. Check your internet and try again.')
  }
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.error || 'The tree isn’t responding. Please try again.')
  return data
}

export function useCommunity() {
  const [tree, setTree] = useState<TreeState>({ devices: [], me: null })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const sequence = useRef(0)
  const refreshing = useRef(false)
  const writing = useRef(false)
  const refresh = useCallback(async () => {
    if (refreshing.current || writing.current) return
    const n = ++sequence.current
    refreshing.current = true
    try {
      const next = await request<TreeState>()
      if (n === sequence.current) {
        setTree(next)
        setError('')
      }
    } catch (e) {
      if (n === sequence.current) setError((e as Error).message)
    } finally {
      refreshing.current = false
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    void refresh()
    const check = () => {
      if (!document.hidden) void refresh()
    }
    const timer = setInterval(check, 60000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    return () => {
      clearInterval(timer)
      window.removeEventListener('online', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [refresh])
  async function write<T>(method: string, body: object) {
    if (writing.current) throw new Error('A change is still being saved.')
    writing.current = true
    sequence.current++
    try {
      const result = await request<T>({ method, body })
      setError('')
      return result
    } finally {
      writing.current = false
    }
  }
  async function save(details: GiftInput, id: string, previous?: Device) {
    const { device } = await write<{ device: Device }>(previous ? 'PUT' : 'POST', {
      device: details,
      id,
      updatedAt: previous?.updatedAt,
    })
    setTree((prev) => {
      const others = prev.devices.filter((d) => d.id !== device.id)
      return {
        ...prev,
        me: device.owner,
        devices: [device, ...others].sort((a, b) => b.createdAt - a.createdAt),
      }
    })
    return device
  }
  async function remove(device: Device) {
    await write('DELETE', { id: device.id, updatedAt: device.updatedAt })
    setTree((prev) => ({ ...prev, devices: prev.devices.filter((d) => d.id !== device.id) }))
  }
  return { ...tree, loading, error, refresh, save, remove }
}
