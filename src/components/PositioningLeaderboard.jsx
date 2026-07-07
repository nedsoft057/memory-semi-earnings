import { TrendingUp, TrendingDown, Trophy } from 'lucide-react'

// Mock early positioning data — in production this would come from HL open interest changes
const MOCK_POSITIONS = {
  MU: [
    { rank: 1, address: '0x3f2a...8c91', side: 'long', size: 2450000, entry: 94.20, pnl: 10.4, since: '2h before' },
    { rank: 2, address: '0x7b1d...4e33', side: 'long', size: 1820000, entry: 95.80, pnl: 4.2, since: '45m before' },
    { rank: 3, address: '0x9c4f...2a11', side: 'short', size: 980000, entry: 101.40, pnl: -7.1, since: '3h before' },
    { rank: 4, address: '0x1a8e...6d55', side: 'long', size: 760000, entry: 96.10, pnl: 2.8, since: '1h before' },
    { rank: 5, address: '0x4c7b...9f22', side: 'long', size: 520000, entry: 97.30, pnl: 1.7, since: '30m before' },
  ],
  SMSN: [
    { rank: 1, address: '0x2e5c...7a44', side: 'long', size: 890000, entry: 52.10, pnl: 7.1, since: '4h before' },
    { rank: 2, address: '0x6d3f...1b88', side: 'long', size: 650000, entry: 53.40, pnl: 3.3, since: '2h before' },
    { rank: 3, address: '0x8a9e...5c66', side: 'short', size: 420000, entry: 55.80, pnl: -4.5, since: '1h before' },
  ],
  SKHX: [
    { rank: 1, address: '0x5b4a...3d77', side: 'long', size: 1120000, entry: 179.50, pnl: 9.6, since: '6h before' },
    { rank: 2, address: '0x0f7c...8e22', side: 'long', size: 780000, entry: 182.20, pnl: 5.2, since: '3h before' },
    { rank: 3, address: '0xa3d1...2f99', side: 'short', size: 340000, entry: 190.40, pnl: -6.8, since: '2h before' },
    { rank: 4, address: '0x7e6b...4c11', side: 'long', size: 220000, entry: 184.80, pnl: 3.1, since: '1h before' },
  ],
}

const RANK_ICONS = { 1: '🥇', 2: '🥈', 3: '🥉' }

export function PositioningLeaderboard({ coin }) {
  const positions = MOCK_POSITIONS[coin] || []

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 mb-2">
        <Trophy size={12} className="text-amber-400" />
        <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">Early Positioning</span>
      </div>

      {positions.length === 0 ? (
        <div className="text-xs text-slate-600 font-mono text-center py-4">No data available</div>
      ) : (
        positions.map((pos) => (
          <div
            key={pos.rank}
            className="flex items-center gap-2 px-2 py-1.5 rounded bg-navy-800 border border-white/5 hover:border-teal-400/20 transition-colors"
          >
            <span className="text-sm w-5 text-center">{RANK_ICONS[pos.rank] || `#${pos.rank}`}</span>
            <span className="font-mono text-xs text-slate-500 flex-1">{pos.address}</span>
            <div className={`flex items-center gap-1 ${pos.side === 'long' ? 'text-teal-400' : 'text-pink-400'}`}>
              {pos.side === 'long' ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
              <span className="text-xs font-mono uppercase">{pos.side}</span>
            </div>
            <span className="text-xs font-mono text-slate-400">
              ${(pos.size / 1000000).toFixed(1)}M
            </span>
            <span className={`text-xs font-mono font-bold ${pos.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {pos.pnl >= 0 ? '+' : ''}{pos.pnl}%
            </span>
          </div>
        ))
      )}
      <p className="text-xs text-slate-600 font-mono pt-1">
        Positions opened within 6h of earnings
      </p>
    </div>
  )
}
