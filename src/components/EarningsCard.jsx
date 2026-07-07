import { useState, useEffect, useRef } from 'react'
import { TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react'
import { PriceChart } from './PriceChart.jsx'
import { OrderBook } from './OrderBook.jsx'
import { PositioningLeaderboard } from './PositioningLeaderboard.jsx'
import { WsStatus } from './WsStatus.jsx'

const COMPANY_COLORS = {
  Samsung: { accent: 'teal', border: 'border-teal-400/20', glow: 'shadow-teal-400/10' },
  'SK Hynix': { accent: 'pink', border: 'border-pink-400/20', glow: 'shadow-pink-400/10' },
  Micron: { accent: 'amber', border: 'border-amber-400/20', glow: 'shadow-amber-400/10' },
}

const COMPANY_LOGOS = {
  Samsung: '🔵',
  'SK Hynix': '🟣',
  Micron: '🟠',
}

function formatNum(n, decimals = 2) {
  if (!n && n !== 0) return '—'
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(1)}B`
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`
  if (Math.abs(n) >= 1e3) return `$${(n / 1e3).toFixed(1)}K`
  return `$${n.toFixed(decimals)}`
}

function BeatBadge({ beat }) {
  const config = {
    beat: { label: 'BEAT', classes: 'bg-teal-400/15 text-teal-300 border-teal-400/30' },
    miss: { label: 'MISS', classes: 'bg-pink-400/15 text-pink-300 border-pink-400/30' },
    inline: { label: 'IN LINE', classes: 'bg-slate-400/15 text-slate-300 border-slate-400/30' },
    unknown: { label: 'PENDING', classes: 'bg-amber-400/15 text-amber-300 border-amber-400/30' },
  }[beat] || { label: '—', classes: 'bg-slate-800 text-slate-500 border-slate-700' }

  return (
    <span className={`px-2 py-0.5 rounded border text-xs font-mono font-bold tracking-widest ${config.classes}`}>
      {config.label}
    </span>
  )
}

function GuidanceBadge({ tone }) {
  const config = {
    positive: { label: '↑ RAISED', classes: 'text-teal-400' },
    negative: { label: '↓ LOWERED', classes: 'text-pink-400' },
    neutral: { label: '→ MAINTAINED', classes: 'text-slate-400' },
    unknown: { label: '? PENDING', classes: 'text-amber-400' },
  }[tone] || { label: '—', classes: 'text-slate-500' }

  return (
    <span className={`text-xs font-mono font-bold ${config.classes}`}>{config.label}</span>
  )
}

export function EarningsCard({ earnings, market }) {
  const [expanded, setExpanded] = useState(false)
  const [activeTab, setActiveTab] = useState('chart')
  const [flashClass, setFlashClass] = useState('')
  const prevPriceRef = useRef(market?.price)

  const colors = COMPANY_COLORS[earnings.company] || COMPANY_COLORS.Micron
  const coin = earnings.ticker

  // Price flash animation
  useEffect(() => {
    if (!market?.price || !prevPriceRef.current) {
      prevPriceRef.current = market?.price
      return
    }
    if (market.price !== prevPriceRef.current) {
      const isUp = market.price > prevPriceRef.current
      setFlashClass(isUp ? 'price-flash-up' : 'price-flash-down')
      const timer = setTimeout(() => setFlashClass(''), 600)
      prevPriceRef.current = market.price
      return () => clearTimeout(timer)
    }
  }, [market?.price])

  const price = market?.price || 0
  const pct = market?.pctChange24h || 0
  const isUp = pct >= 0

  return (
    <div className={`rounded-xl border ${colors.border} bg-navy-900 card-glow transition-all duration-300 overflow-hidden`}>
      {/* Header */}
      <div className="p-4 border-b border-white/5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="text-2xl">{COMPANY_LOGOS[earnings.company]}</div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-white font-bold text-lg leading-tight">{earnings.company}</h2>
                <span className="text-slate-500 font-mono text-sm">{earnings.ticker}</span>
                <span className="text-slate-600 font-mono text-xs bg-navy-700 px-2 py-0.5 rounded border border-white/5">
                  {earnings.hipTicker.replace('xyz:', '')}
                </span>
              </div>
              <div className="text-slate-500 text-xs font-mono mt-0.5">
                Reported {earnings.reportDate}
              </div>
            </div>
          </div>
          <div className="text-right flex-shrink-0">
            <div className={`text-2xl font-mono font-bold text-white ${flashClass} rounded px-1`}>
              {price > 0 ? `$${price.toFixed(price > 100 ? 2 : 4)}` : '—'}
            </div>
            <div className={`flex items-center justify-end gap-1 mt-0.5 ${isUp ? 'text-teal-400' : 'text-pink-400'}`}>
              {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              <span className="text-sm font-mono font-bold">
                {isUp ? '+' : ''}{pct.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>

        {/* Badges row */}
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <BeatBadge beat={earnings.beat} />
          <GuidanceBadge tone={earnings.guidanceTone} />
          <div className="ml-auto">
            <WsStatus status={market?.wsStatus || 'connecting'} />
          </div>
        </div>
      </div>

      {/* Headline */}
      <div className="px-4 py-3 border-b border-white/5 bg-navy-800/50">
        <p className="text-sm text-slate-300 leading-relaxed">{earnings.headline}</p>
      </div>

      {/* Metrics grid */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-px bg-white/5">
        {[
          { label: '24h VOL', value: formatNum(market?.volume24h), color: 'text-white' },
          { label: 'OPEN INT', value: formatNum(market?.openInterest), color: 'text-white' },
          { label: 'FUNDING', value: market?.funding ? `${market.funding.toFixed(3)}%` : '—', color: market?.funding > 0 ? 'text-teal-400' : 'text-pink-400' },
          { label: 'SPREAD', value: market?.spreadPct ? `${market.spreadPct.toFixed(4)}%` : '—', color: 'text-amber-400' },
          { label: 'ACTUAL EPS', value: earnings.actual ? `$${earnings.actual}` : '—', color: 'text-teal-400' },
          { label: 'EST EPS', value: earnings.estimate ? `$${earnings.estimate}` : '—', color: 'text-slate-400' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-navy-900 px-3 py-2.5 text-center">
            <div className="text-slate-600 text-xs font-mono tracking-widest mb-1">{label}</div>
            <div className={`text-sm font-mono font-bold ${color}`}>{value}</div>
          </div>
        ))}
      </div>

      {/* Expandable content */}
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between px-4 py-2 text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-colors text-xs font-mono tracking-widest"
      >
        <span>{expanded ? 'COLLAPSE' : 'EXPAND DETAILS'}</span>
        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>

      {expanded && (
        <div className="border-t border-white/5">
          {/* Tab nav */}
          <div className="flex border-b border-white/5">
            {['chart', 'book', 'positioning', 'summary'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-2 text-xs font-mono uppercase tracking-widest transition-colors ${
                  activeTab === tab
                    ? 'text-teal-400 border-b-2 border-teal-400 bg-teal-400/5'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="p-4">
            {activeTab === 'chart' && (
              <div>
                <div className="text-xs font-mono text-slate-500 mb-2 uppercase tracking-widest">
                  {coin} · 1H Candles · 7D
                </div>
                <PriceChart
                  candles={market?.candles || []}
                  coin={coin}
                  reportDate={earnings.reportDate}
                />
              </div>
            )}

            {activeTab === 'book' && (
              <div>
                <div className="text-xs font-mono text-slate-500 mb-2 uppercase tracking-widest">
                  L2 Order Book · Live
                </div>
                <OrderBook book={market?.book} />
              </div>
            )}

            {activeTab === 'positioning' && (
              <PositioningLeaderboard coin={coin} />
            )}

            {activeTab === 'summary' && (
              <div className="space-y-3">
                <div>
                  <div className="text-xs font-mono text-slate-500 uppercase tracking-widest mb-1">Call Summary</div>
                  <p className="text-sm text-slate-300 leading-relaxed">{earnings.callSummary}</p>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                  <span className="text-xs text-slate-600 font-mono">Source: {earnings.source}</span>
                  <ExternalLink size={10} className="text-slate-600" />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
