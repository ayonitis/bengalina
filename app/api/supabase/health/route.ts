const projectOrigin = 'https://fggofmirjutnsenlvaxm.supabase.co'

export async function GET() {
  if (process.env.NODE_ENV !== 'development') {
    return new Response(null, { status: 404 })
  }

  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (
    projectUrl !== projectOrigin ||
    !publishableKey?.startsWith('sb_publishable_')
  ) {
    return Response.json({ connected: false, reason: 'configuration' }, { status: 503 })
  }

  try {
    const result = await fetch(new URL('/auth/v1/settings', projectUrl), {
      headers: { apikey: publishableKey },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    if (!result.ok) {
      return Response.json(
        { connected: false, upstreamStatus: result.status },
        { status: 502 },
      )
    }
    return Response.json({ connected: true, upstreamStatus: result.status })
  } catch {
    return Response.json({ connected: false, reason: 'upstream' }, { status: 502 })
  }
}
