
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.120.1'

const SIGNED_URL_TTL_SECONDS = 90

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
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
    return new Response(null, {
      status: 204,
      headers: corsHeaders,
    })
  }

  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

  // Check required environment variables.
  if (!supabaseUrl || !serviceRoleKey) {
    console.error('Resume configuration check failed:', {
      hasSupabaseUrl: Boolean(supabaseUrl),
      hasServiceRoleKey: Boolean(serviceRoleKey),
    })

    return jsonResponse({
      error: 'Resume downloads are temporarily unavailable.',
    }, 500)
  }

  try {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })

    // Find the currently active resume.
    const { data: resume, error: resumeError } = await admin
      .from('resume_metadata')
      .select('storage_path, file_type')
      .eq('is_active', true)
      .maybeSingle()

    if (resumeError) {
      console.error('Resume metadata query failed:', {
        message: resumeError.message,
        code: resumeError.code,
        details: resumeError.details,
        hint: resumeError.hint,
      })

      return jsonResponse({
        error: 'Resume downloads are temporarily unavailable.',
      }, 500)
    }

    if (!resume) {
      console.error('No active resume record was found.')

      return jsonResponse({
        error: 'No active resume is available.',
        code: 'NO_ACTIVE_RESUME',
      }, 404)
    }

    // Validate the stored resume path and file type.
    const storagePath =
      typeof resume.storage_path === 'string'
        ? resume.storage_path
        : ''

    const pathMatch = storagePath.match(
      /^resumes\/([A-Za-z0-9._-]{1,256})$/,
    )

    if (
      !pathMatch ||
      pathMatch[1] === '.' ||
      pathMatch[1] === '..' ||
      resume.file_type !== 'application/pdf'
    ) {
      console.error('Active resume metadata validation failed:', {
        hasStoragePath: Boolean(storagePath),
        validStoragePath: Boolean(pathMatch),
        fileType: resume.file_type,
      })

      return jsonResponse({
        error: 'The active resume is unavailable.',
      }, 500)
    }

    // Generate a temporary signed URL.
    const { data: signedFile, error: signedError } = await admin
      .storage
      .from('portfolio-resumes')
      .createSignedUrl(storagePath, SIGNED_URL_TTL_SECONDS)

    if (signedError || !signedFile?.signedUrl) {
      console.error('Resume storage signing failed:', {
        message: signedError?.message,
        name: signedError?.name,
      })

      return jsonResponse({
        error: 'The active resume could not be prepared for download.',
      }, 500)
    }

    console.log('Public resume request completed successfully.')

    return jsonResponse({
      signed_url: signedFile.signedUrl,
      filename: 'Resume.pdf',
      file_type: 'application/pdf',
      expires_in: SIGNED_URL_TTL_SECONDS,
    })

  } catch (error) {
    console.error('Public active-resume unexpected failure:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      name: error instanceof Error ? error.name : 'Unknown',
    })

    return jsonResponse({
      error: 'Resume downloads are temporarily unavailable.',
    }, 500)
  }
})
