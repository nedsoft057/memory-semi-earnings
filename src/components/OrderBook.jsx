function BookRow({ level, side, maxSize }) {
  if (!level || !level[0]) return null
  const entry = level[0]
  const px = parseFloat(entry.px)
  const sz = parseFloat(entry.sz)
  const pct = maxSize > 0 ? (sz / maxSize) * 100 : 0

  return (
    <div className="relative flex items-center justify-between px-2 py-0.5 orderbook-row hover:bg-white/5 rounded text-xs font-mono">
      <div
        className={`absolute inset-y-0 ${side === 'bid' ? 'right-0' : 'left-0'} rounded`}
        style={{
          width: `${pct}%`,
          backgroundColor: side === 'bid' ? 'rgba(45, 212, 191, 0.12)' : 'rgba(244, 114, 182, 0.12)',
        }}
      />
      <span className={side === 'bid' ? 'text-teal-400 relative z-10' : 'text-pink-400 relative z-10'}>
        {isNaN(px) ? '—' : px.toFixed(px > 100 ? 2 : 4)}
      </span>
      <span className="text-slate-400 relative z-10">{isNaN(sz) ? '—' : sz.toFixed(2)}</span>
    </div>
  )
}

export function OrderBook({ book }) {
  if (!book) {
    return (
      <div className="flex items-center justify-center h-32 text-slate-600 text-xs font-mono">
        Loading book...
      </div>
    )
  }

  const { bids = [], asks = [] } = book
  const allSizes = [
    ...bids.map(l => parseFloat(l[0]?.sz || 0)),
    ...asks.map(l => parseFloat(l[0]?.sz || 0)),
  ]
  const maxSize = Math.max(...allSizes, 1)

  const skewPct = book.skew * 100
  const skewLabel = book.skew > 0.05 ? '▲ Bid-heavy' : book.skew < -0.05 ? '▼ Ask-heavy' : '≈ Balanced'
  const skewColor = book.skew > 0.05 ? 'text-teal-400' : book.skew < -0.05 ? 'text-pink-400' : 'text-slate-400'

  return (
    <div className="space-y-1">
      {/* Spread indicator */}
      <div className="flex items-center justify-between px-2 py-1 bg-navy-800 rounded border border-white/5">
        <span className="text-slate-500 text-xs">Spread</span>
        <span className="text-amber-400 text-xs font-mono">{book.spreadPct?.toFixed(4)}%</span>
        <span className={`text-xs font-mono ${skewColor}`}>{skewLabel}</span>
      </div>

      {/* Asks (reversed so lowest ask is closest to mid) */}
      <div className="space-y-px">
        {[...asks].reverse().slice(0, 5).map((level, i) => (
          <BookRow key={`ask-${i}`} level={level} side="ask" maxSize={maxSize} />
        ))}
      </div>

      {/* Spread line */}
      <div className="flex items-center gap-2 px-2 py-0.5">
        <div className="flex-1 h-px bg-gradient-to-r from-teal-500/30 via-white/20 to-pink-500/30" />
        <span className="text-slate-500 text-xs font-mono">
          ${((book.topBid + book.topAsk) / 2).toFixed(book.topBid > 100 ? 2 : 4)}
        </span>
        <div className="flex-1 h-px bg-gradient-to-r from-pink-500/30 via-white/20 to-teal-500/30" />
      </div>

      {/* Bids */}
      <div className="space-y-px">
        {bids.slice(0, 5).map((level, i) => (
          <BookRow key={`bid-${i}`} level={level} side="bid" maxSize={maxSize} />
        ))}
      </div>

      {/* Liquidity bar */}
      <div className="px-2 pt-1">
        <div className="flex text-xs text-slate-500 justify-between mb-1">
          <span>Bid ${(book.bidLiquidity / 1000).toFixed(0)}K</span>
          <span>Ask ${(book.askLiquidity / 1000).toFixed(0)}K</span>
        </div>
        <div className="flex h-1 rounded overflow-hidden">
          <div
            className="bg-teal-400/60 transition-all duration-500"
            style={{ width: `${Math.max(5, (book.bidLiquidity / book.totalLiquidity) * 100)}%` }}
          />
          <div
            className="bg-pink-400/60 transition-all duration-500"
            style={{ width: `${Math.max(5, (book.askLiquidity / book.totalLiquidity) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  )
}
