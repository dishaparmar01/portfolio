# Private portfolio CMS

This Streamlit app is a separate admin interface for the public React portfolio. It uses Supabase Auth and the public anon/publishable key; row-level security grants writes only to authenticated users whose server-controlled `app_metadata.role` is `portfolio_admin`. No service-role key is used.

## Local setup

```powershell
cd cms
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .streamlit\secrets.toml.example .streamlit\secrets.toml
```

Replace the example URL and key in `.streamlit\secrets.toml` with the Supabase project URL and anon/publishable key. Start the dashboard:

```powershell
streamlit run app.py
```

Create an administrator in Supabase Authentication, then set the user's **app metadata** to `{"role":"portfolio_admin"}` in the Supabase Dashboard. Do not set this value in user-editable metadata. Apply the SQL migration at `supabase/migrations/20261217000000_portfolio_content.sql` before signing in.

The migration seeds the existing experience, projects, periodic-table skills, education, certificates, and editable page copy. Its seed uses `ON CONFLICT DO NOTHING`, so re-running it does not overwrite subsequent edits.

## Streamlit Community Cloud

Deploy `cms/app.py` with `cms/requirements.txt` as the dependency file. In the app's **Settings → Secrets**, add:

```toml
[supabase]
url = "https://YOUR_PROJECT_ID.supabase.co"
anon_key = "YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY"
```

Do not add database passwords, access tokens, or service-role keys. Ensure the Supabase Auth user is assigned the `portfolio_admin` app-metadata role; the dashboard refuses non-admin users and the database policies independently enforce the role for writes.

## Managing records

Sign in to add, edit, publish/unpublish, reorder, and delete entries in each tab. Certification images and PDFs must already exist in `portfolio/public/certificates`; project artwork paths must point to assets already shipped with the public site. Existing local portfolio content remains visible if public database configuration or reads are unavailable.
