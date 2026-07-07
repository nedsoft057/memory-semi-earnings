export function WsStatus({ status }) {
  const config = {
    connected: { color: 'bg-teal-400', text: 'LIVE', pulse: false },
    connecting: { color: 'bg-amber-400', text: 'CONNECTING', pulse: true },
    disconnected: { color: 'bg-red-400', text: 'OFFLINE', pulse: false },
  }[status] || { color: 'bg-gray-500', text: 'UNKNOWN', pulse: false }

  return (
    <div className="flex items-center gap-2">
      <div className="relative flex items-center justify-center w-2 h-2">
        <div className={`w-2 h-2 rounded-full ${config.color} ${config.pulse ? 'ws-pulse' : ''}`} />
        {status === 'connected' && (
          <div className="absolute w-3 h-3 rounded-full bg-teal-400 opacity-30 animate-ping" />
        )}
      </div>
      <span className={`text-xs font-mono font-bold tracking-widest ${
        status === 'connected' ? 'text-teal-400' :
        status === 'connecting' ? 'text-amber-400' : 'text-red-400'
      }`}>
        {config.text}
      </span>
    </div>
  )
}
