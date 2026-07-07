import { useState, useEffect } from 'react'
import { RefreshCw, AlertCircle } from 'lucide-react'
import { EarningsCard } from './components/EarningsCard.jsx'
import { SummaryHeader } from './components/SummaryHeader.jsx'
import { useMarketData } from './hooks/useMarketData.js'
import { fetchAllEarnings } from './lib/earnings.js'

const COMPANY_TO_COIN = {
  Samsung: 'SMSN',
  'SK Hynix': 'SKHX',
  Micron: 'MU',
}

export default function App() {
  const [earnings, setEarnings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastRefresh, setLastRefresh] = useState(null)
  const { markets, wsStatus } = useMarketData()

  async function loadEarnings() {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAllEarnings()
      setEarnings(data)
      setLastRefresh(new Date())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadEarnings() }, [])

  return (
    <div className="min-h-screen bg-navy-950 text-slate-200">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-20 w-96 h-96 rounded-full bg-teal-500/5 blur-3xl" />
        <div className="absolute top-1/3 right-0 w-80 h-80 rounded-full bg-pink-500/5 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 rounded-full bg-teal-400/3 blur-3xl" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 py-6 space-y-6">
        <SummaryHeader markets={markets} earnings={earnings} wsStatus={wsStatus} />

        <div className="flex items-center justify-between">
          <div className="text-xs text-slate-600 font-mono">
            {lastRefresh && `Last refreshed ${lastRefresh.toLocaleTimeString('en-US', { hour12: false })}`}
          </div>
          <button
            onClick={loadEarnings}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-white/10 bg-navy-800 text-slate-400 hover:text-teal-400 hover:border-teal-400/30 transition-all text-xs font-mono disabled:opacity-50"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            {loading ? 'REFRESHING...' : 'REFRESH'}
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-3 px-4 py-3 rounded-lg bg-red-400/10 border border-red-400/20">
            <AlertCircle size={16} className="text-red-400 flex-shrink-0" />
            <p className="text-sm text-red-300">{error}</p>
          </div>
        )}

        {loading && earnings.length === 0 && (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-48 rounded-xl bg-navy-800 border border-white/5 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && earnings.length > 0 && (
          <div className="space-y-4">
            {earnings.map(e => (
              <EarningsCard
                key={e.company}
                earnings={e}
                market={markets[COMPANY_TO_COIN[e.company]]}
              />
            ))}
          </div>
        )}

        <footer className="flex items-center justify-between pt-4 border-t border-white/5 text-xs text-slate-700 font-mono">
          <span>Memory Semi Earnings Tracker · Hyperliquid HIP-3 Perps</span>
          <span>Data for informational purposes only · Not financial advice</span>
        </footer>
      </div>
    </div>
  )
}
