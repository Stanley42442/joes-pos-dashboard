import { NextRequest, NextResponse } from 'next/server'
import { requireUser } from '@/lib/auth'
import { getTransactions } from '@/lib/data'

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export async function GET(request: NextRequest) {
  await requireUser()

  const date = request.nextUrl.searchParams.get('date') ?? ''
  const provider = request.nextUrl.searchParams.get('provider') ?? 'all'

  if (!DATE_PATTERN.test(date)) {
    return NextResponse.json({ error: 'A valid date is required.' }, { status: 400 })
  }

  const transactions = await getTransactions(date, provider)
  return NextResponse.json(
    { transactions },
    { headers: { 'Cache-Control': 'private, no-store' } },
  )
}
