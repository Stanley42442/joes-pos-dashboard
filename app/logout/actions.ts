'use server'

import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'

export async function signOut() {
  const { authClient } = await requireUser()
  await authClient.auth.signOut()
  redirect('/login')
}
