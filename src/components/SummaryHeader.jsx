import { Activity, BarChart2, Cpu, Zap } from 'lucide-react'
import { WsStatus } from './WsStatus.jsx'

function StatPill({ label, value, sub, color = 'text-white' }) {
  return (
    <div className="flex flex-col items-center px-4 py-2 bg-navy-800 rounded-lg border border-white/5">
      <span className="text-slate-500 text-xs font-mono tracking-widest uppercase mb-1">{label}</span>
      <span className={`text-lg font-mono font-bold ${color}`}>{value}</span>
      {sub && <span className="text-slate-600 text-xs font-mono mt-0.5">{sub}</span>}
    </div>
  )
}

export function SummaryHeader({ markets, earnings, wsStatus }) {
  const totalOI = Object.values(markets).reduce((s, m) => s + (m.openInterest || 0), 0)
  const totalVol = Object.values(markets).reduce((s, m) => s + (m.volume24h || 0), 0)
  const beats = earnings.filter(e => e.beat === 'beat').length

  function formatBig(n) {
    if (!n) return '—'
    if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`
    if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`
    return `$${n.toFixed(0)}`
  }

  return (
    <div className="space-y-4">
      {/* Title bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-400/20 to-pink-400/20 border border-teal-400/20 flex items-center justify-center">
              <Cpu size={16} className="text-teal-400" />
            </div>
            <div>
              <h1 className="text-white font-bold text-xl tracking-tight neon-teal">
                Memory Semi Earnings
              </h1>
              <p className="text-slate-500 text-xs font-mono">
                Hyperliquid HIP-3 Perp Tracker · Samsung · SK Hynix · Micron
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <WsStatus status={wsStatus} />
          <div className="text-xs font-mono text-slate-600">
            {new Date().toLocaleTimeString('en-US', { hour12: false })}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="flex flex-wrap gap-2">
        <StatPill
          label="Beats"
          value={`${beats}/${earnings.length}`}
          sub="This cycle"
          color="text-teal-400"
        />
        <StatPill
          label="Total OI"
          value={formatBig(totalOI)}
          sub="Combined perps"
          color="text-white"
        />
        <StatPill
          label="24h Volume"
          value={formatBig(totalVol)}
          sub="All markets"
          color="text-white"
        />
        <StatPill
          label="Sector"
          value="Memory"
          sub="DRAM · NAND · HBM"
          color="text-pink-400"
        />
      </div>

      {/* Sector context bar */}
      <div className="flex items-start gap-2 px-4 py-3 bg-amber-400/5 border border-amber-400/15 rounded-lg">
        <Zap size={14} className="text-amber-400 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-slate-400 leading-relaxed">
          <span className="text-amber-400 font-bold">AI memory supercycle:</span>{' '}
          HBM3E demand from Nvidia H100/H200 and GB200 buildouts is driving outsized earnings beats across
          Samsung, SK Hynix, and Micron. HIP-3 perps on Hyperliquid offer 24/7 exposure vs traditional
          equity hours. Funding rates reflect positioning sentiment.
        </p>
      </div>
    </div>
  )
}
