'use server'

import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getSupabaseClient } from '@/lib/supabase-server'

export async function completeWorkerSetup(formData: FormData) {
  const { authClient, user, role } = await requireUser()
  if (role !== 'worker') redirect('/')

  const password = String(formData.get('password') ?? '')
  const confirmation = String(formData.get('confirmation') ?? '')
  if (password.length < 12) redirect('/setup/worker?error=password')
  if (password !== confirmation) redirect('/setup/worker?error=match')

  if (!authClient) redirect('/login?error=config')

  const { error } = await authClient.auth.updateUser({ password })
  if (error) {
    console.error('[worker-setup] Password update failed', { status: error.status, message: error.message })
    redirect('/setup/worker?error=save')
  }

  const { error: metadataError } = await getSupabaseClient({ requestPath: '/setup/worker' })
    .auth.admin.updateUserById(user.id, {
      app_metadata: { ...user.app_metadata, worker_setup_completed: true },
    })

  if (metadataError) {
    console.error('[worker-setup] Completion marker update failed', {
      status: metadataError.status,
      message: metadataError.message,
    })
    redirect('/setup/worker?error=save')
  }

  redirect('/')
}
