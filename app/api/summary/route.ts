import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseClient } from '@/lib/supabase-server'

function toNum(v: unknown): number {
  return Number(v) || 0
}

function dateRangeForPeriod(period: string): { start: string; end: string; label: string } {
  // All dates in Nigeria time (UTC+1). We compute them relative to "now" in WAT.
  const nowUtc   = new Date()
  const nowWat   = new Date(nowUtc.getTime() + 60 * 60 * 1000) // UTC+1
  const todayStr = nowWat.toISOString().split('T')[0]           // YYYY-MM-DD

  if (period === 'week') {
    // Monday of the current ISO week
    const day      = nowWat.getDay()                           // 0=Sun … 6=Sat
    const diffToMon = (day === 0 ? -6 : 1 - day)             // days back to Monday
    const mon      = new Date(nowWat)
    mon.setDate(nowWat.getDate() + diffToMon)
    const start = mon.toISOString().split('T')[0]
    return { start, end: todayStr, label: 'This Week' }
  }

  if (period === 'month') {
    const start = `${todayStr.slice(0, 7)}-01`               // YYYY-MM-01
    return { start, end: todayStr, label: 'This Month' }
  }

  // Default: day
  return { start: todayStr, end: todayStr, label: 'Today' }
}

export async function GET(req: NextRequest) {
  const period = req.nextUrl.searchParams.get('period') ?? 'day'
  const { start, end, label } = dateRangeForPeriod(period)

  const supabase = getSupabaseClient()

  const { data, error } = await supabase
    .from('daily_profit_summary')
    .select('transaction_count, total_volume, total_profit')
    .gte('transaction_date', start)
    .lte('transaction_date', end)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const summary = (data ?? []).reduce(
    (acc: { total_profit: number; total_volume: number; transaction_count: number }, row) => ({
      total_profit:      acc.total_profit      + toNum(row.total_profit),
      total_volume:      acc.total_volume      + toNum(row.total_volume),
      transaction_count: acc.transaction_count + toNum(row.transaction_count),
    }),
    { total_profit: 0, total_volume: 0, transaction_count: 0 }
  )

  return NextResponse.json({ ...summary, period, label, start, end })
}
