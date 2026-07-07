import { useEffect, useRef } from 'react'
import { createChart, ColorType, CandlestickSeries, HistogramSeries } from 'lightweight-charts'

export function PriceChart({ candles = [], coin, reportDate }) {
  const chartRef = useRef(null)
  const chartInstance = useRef(null)
  const candleSeriesRef = useRef(null)
  const volumeSeriesRef = useRef(null)

  useEffect(() => {
    if (!chartRef.current) return

    const chart = createChart(chartRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#64748b',
      },
      grid: {
        vertLines: { color: 'rgba(45, 212, 191, 0.05)' },
        horzLines: { color: 'rgba(45, 212, 191, 0.05)' },
      },
      crosshair: {
        mode: 1,
        vertLine: { color: 'rgba(45, 212, 191, 0.4)', width: 1, style: 1 },
        horzLine: { color: 'rgba(45, 212, 191, 0.4)', width: 1, style: 1 },
      },
      rightPriceScale: {
        borderColor: 'rgba(45, 212, 191, 0.1)',
        textColor: '#64748b',
        scaleMargins: { top: 0.1, bottom: 0.25 },
      },
      timeScale: {
        borderColor: 'rgba(45, 212, 191, 0.1)',
        textColor: '#64748b',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: true,
      handleScale: true,
      width: chartRef.current.clientWidth,
      height: 220,
    })

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#2dd4bf',
      downColor: '#f472b6',
      borderUpColor: '#2dd4bf',
      borderDownColor: '#f472b6',
      wickUpColor: 'rgba(45, 212, 191, 0.6)',
      wickDownColor: 'rgba(244, 114, 182, 0.6)',
    })

    const volumeSeries = chart.addSeries(HistogramSeries, {
      color: '#2dd4bf',
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    })

    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    })

    chartInstance.current = chart
    candleSeriesRef.current = candleSeries
    volumeSeriesRef.current = volumeSeries

    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width })
      }
    })
    ro.observe(chartRef.current)

    return () => {
      ro.disconnect()
      chart.remove()
      chartInstance.current = null
    }
  }, [])

  useEffect(() => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current || candles.length === 0) return

    // Dedupe and sort candles
    const seen = new Set()
    const unique = candles
      .filter(c => {
        if (seen.has(c.time)) return false
        seen.add(c.time)
        return true
      })
      .sort((a, b) => a.time - b.time)

    candleSeriesRef.current.setData(unique)
    volumeSeriesRef.current.setData(
      unique.map(c => ({
        time: c.time,
        value: c.volume || 0,
        color: c.close >= c.open ? 'rgba(45, 212, 191, 0.3)' : 'rgba(244, 114, 182, 0.3)',
      }))
    )

    // Mark earnings date if available
    if (reportDate) {
      const reportTs = Math.floor(new Date(reportDate).getTime() / 1000)
      try {
        candleSeriesRef.current.createPriceLine({
          price: 0,
          color: 'rgba(251, 191, 36, 0.6)',
          lineWidth: 1,
          lineStyle: 2,
          axisLabelVisible: false,
          title: '📊 Earnings',
        })
      } catch { /* ignore */ }
    }

    chartInstance.current?.timeScale().fitContent()
  }, [candles, reportDate])

  return (
    <div ref={chartRef} className="w-full chart-container" style={{ height: 220 }} />
  )
}
