import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.1'

const SIGNED_URL_TTL_SECONDS = 300
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-api-version',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Vary': 'Origin',
}

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Cache-Control': 'private, no-store, max-age=0',
      'Content-Type': 'application/json',
      'Pragma': 'no-cache',
    },
  })

Deno.serve(async request => {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders })
  }
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const url = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !serviceRoleKey) {
    return jsonResponse({ error: 'Certificate documents are temporarily unavailable.' }, 500)
  }

  const certificateId = new URL(request.url).searchParams.get('id') || ''
  const action = new URL(request.url).searchParams.get('action') || 'open'
  if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(certificateId)) {
    return jsonResponse({ error: 'A valid certificate is required.' }, 400)
  }
  if (action !== 'open' && action !== 'download') {
    return jsonResponse({ error: 'Unsupported document action.' }, 400)
  }

  try {
    const admin = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
    const { data: certificate, error: recordError } = await admin
      .from('portfolio_content')
      .select('content')
      .eq('id', certificateId)
      .eq('section', 'certifications')
      .eq('is_published', true)
      .maybeSingle()

    if (recordError) {
      console.error('Published certificate lookup failed.', recordError)
      return jsonResponse({ error: 'The certificate document could not be opened.' }, 500)
    }
    if (!certificate) {
      return jsonResponse({ error: 'This published certificate was not found.' }, 404)
    }

    const content = certificate.content as Record<string, unknown>
    const storagePath = typeof content.document_path === 'string' ? content.document_path : ''
    const extension = storagePath.match(/^certificates\/([A-Za-z0-9_-]{1,128}\.(?:pdf|jpe?g|png|webp))$/i)
    if (!extension) {
      return jsonResponse({ error: 'The certificate document is unavailable.' }, 404)
    }

    const filenameValue = typeof content.document_name === 'string' ? content.document_name : ''
    const filename = filenameValue.replace(/[^A-Za-z0-9._-]+/g, '-').slice(0, 128)
      || extension[1]
    const { data: signedFile, error: signedError } = await admin
      .storage
      .from('portfolio-certificates')
      .createSignedUrl(
        storagePath,
        SIGNED_URL_TTL_SECONDS,
        action === 'download' ? { download: filename } : undefined,
      )

    if (signedError || !signedFile?.signedUrl) {
      console.error('Certificate document signing failed.', signedError)
      return jsonResponse({ error: 'The certificate document could not be prepared.' }, 500)
    }

    return jsonResponse({
      signed_url: signedFile.signedUrl,
      expires_in: SIGNED_URL_TTL_SECONDS,
    })
  } catch (error) {
    console.error('Public certificate-document request failed.', error)
    return jsonResponse({ error: 'Certificate documents are temporarily unavailable.' }, 500)
  }
})
