import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json',
    },
  })

Deno.serve(async request => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Resume service is not configured.' }, 500)
  }

  const authorization = request.headers.get('Authorization') || ''
  const bearerMatch = authorization.match(/^Bearer\s+(\S+)$/i)
  if (!bearerMatch) {
    return jsonResponse({ error: 'Authentication required.' }, 401)
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  const { data: userData, error: authError } = await authClient.auth.getUser(bearerMatch[1])
  if (authError || !userData.user) {
    return jsonResponse({ error: 'Authentication required.' }, 401)
  }
  if (userData.user.app_metadata?.role !== 'portfolio_admin') {
    return jsonResponse({ error: 'Administrator access required.' }, 403)
  }

  let resumeId: string | undefined
  const requestBody = await request.text()
  if (requestBody.trim()) {
    let body: unknown
    try {
      body = JSON.parse(requestBody)
    } catch {
      return jsonResponse({ error: 'Invalid request body.' }, 400)
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonResponse({ error: 'Invalid request body.' }, 400)
    }

    const requestedId = (body as { resume_id?: unknown }).resume_id
    if (requestedId !== undefined) {
      if (typeof requestedId !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(requestedId)) {
        return jsonResponse({ error: 'Invalid resume identifier.' }, 400)
      }
      resumeId = requestedId
    }
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
  let resumeQuery = admin
    .from('resume_metadata')
    .select('filename, storage_path, file_type')

  if (resumeId) {
    resumeQuery = resumeQuery.eq('id', resumeId)
  } else {
    resumeQuery = resumeQuery.eq('is_active', true)
  }

  const { data: resume, error } = await resumeQuery.maybeSingle()
  if (error) {
    return jsonResponse({ error: 'The requested resume could not be opened.' }, 500)
  }
  if (!resume) {
    return jsonResponse({ error: 'The requested resume was not found.' }, 404)
  }

  const { data, error: signedError } = await admin
    .storage
    .from('portfolio-resumes')
    .createSignedUrl(resume.storage_path, 300)

  if (signedError || !data?.signedUrl) {
    return jsonResponse({ error: 'The requested resume could not be opened.' }, 500)
  }

  return jsonResponse({
    filename: resume.filename,
    file_type: resume.file_type,
    signed_url: data.signedUrl,
  })
})
