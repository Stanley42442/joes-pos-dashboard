import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseClient } from '@/lib/supabase-server'
import { requireUser } from '@/lib/auth'

function toNum(v: unknown): number {
  return Number(v) || 0
}

function dateRangeForPeriod(
  period: string,
  anchor: string   // YYYY-MM-DD; the "start" of the period being viewed
): { start: string; end: string } {
  if (period === 'week') {
    // anchor = Monday; end = Sunday (+6 days)
    const d = new Date(anchor + 'T12:00:00Z')
    d.setUTCDate(d.getUTCDate() + 6)
    return { start: anchor, end: d.toISOString().split('T')[0] }
  }

  if (period === 'month') {
    // anchor = YYYY-MM-01; end = last day of that month
    const [y, m] = anchor.split('-').map(Number)
    const lastDay = new Date(y, m, 0).getDate()   // day 0 of next month = last of this
    const end = `${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}-${String(lastDay).padStart(2,'0')}`
    return { start: anchor, end }
  }

  // day
  return { start: anchor, end: anchor }
}

export async function GET(req: NextRequest) {
  await requireUser()
  const period = req.nextUrl.searchParams.get('period') ?? 'day'
  const anchor = req.nextUrl.searchParams.get('anchor') ?? new Date(
    Date.now() + 60 * 60 * 1000   // UTC+1 fallback
  ).toISOString().split('T')[0]

  const { start, end } = dateRangeForPeriod(period, anchor)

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

  return NextResponse.json(
    { ...summary, period, anchor, start, end },
    {
      headers: {
        // Cache for 30 s — home page revalidates on the same cadence
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    }
  )
}
