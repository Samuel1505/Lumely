import { useEffect, useRef, useState } from 'react'
import { scValToNative } from '@stellar/stellar-sdk'
import { CONTRACT_ID, fromStroops, rpcServer } from '../lib/contract'

const POLL_INTERVAL_MS = 5000
const LOOKBACK_LEDGERS = 2000
const MAX_EVENTS = 50

function decodeEvent(evt) {
  const [kind, from, to] = evt.topic.map((t) => scValToNative(t))
  const value = scValToNative(evt.value)
  return {
    key: evt.id,
    kind,
    from,
    to,
    paymentId: value?.id !== undefined ? value.id.toString() : undefined,
    amount: value?.amount !== undefined ? fromStroops(value.amount) : undefined,
    ledger: evt.ledger,
    txHash: evt.txHash,
  }
}

/** Polls Soroban RPC for new contract events, building a live activity feed. */
export function usePaymentEvents() {
  const [events, setEvents] = useState([])
  const cursorRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    let timer

    async function poll() {
      try {
        const request = cursorRef.current
          ? {
              cursor: cursorRef.current,
              filters: [{ type: 'contract', contractIds: [CONTRACT_ID] }],
              limit: 50,
            }
          : {
              startLedger: await rpcServer
                .getLatestLedger()
                .then((l) => Math.max(l.sequence - LOOKBACK_LEDGERS, 1)),
              filters: [{ type: 'contract', contractIds: [CONTRACT_ID] }],
              limit: 50,
            }

        const res = await rpcServer.getEvents(request)
        if (cancelled) return
        cursorRef.current = res.cursor
        if (res.events.length) {
          const decoded = res.events.map(decodeEvent).reverse()
          setEvents((prev) => [...decoded, ...prev].slice(0, MAX_EVENTS))
        }
      } catch {
        // Transient RPC hiccups shouldn't stop the feed from retrying.
      } finally {
        if (!cancelled) timer = setTimeout(poll, POLL_INTERVAL_MS)
      }
    }

    poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  return events
}
