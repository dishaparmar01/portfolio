-- Add public-facing static headings and labels to the existing site-copy record.
-- JSONB concatenation preserves every unrelated key and existing portfolio record.
update public.portfolio_content
set content = content || jsonb_build_object(
  'hero_projects_action', 'Explore projects',
  'hero_about_action', 'Meet me',
  'hero_resume_action', 'Download Resume',
  'hero_resume_loading', 'Preparing resume…',
  'nav_introduction', 'Introduction',
  'nav_experience', 'Experience',
  'nav_projects', 'Projects',
  'nav_skills', 'Skills',
  'nav_journey', 'Journey',
  'nav_certifications', 'Certifications',
  'nav_contact', 'Contact',
  'introduction_section_index', '01 / INTRODUCTION',
  'experience_section_index', '02 / EXPERIENCE',
  'projects_section_index', '03 / PROJECTS',
  'skills_section_index', '04 / SKILLS',
  'journey_section_index', '05 / JOURNEY',
  'certifications_section_index', '06 / CERTIFICATIONS',
  'contact_section_index', '07 / CONTACT',
  'experience_heading_line_1', 'Learning through',
  'experience_heading_line_2', 'hands-on work.',
  'experience_note_label', 'Also on my resume:',
  'projects_heading_line_1', 'Questions turned',
  'projects_heading_line_2', 'into working studies.',
  'project_problem_label', 'Problem',
  'project_approach_label', 'Approach',
  'project_contribution_label', 'My contribution',
  'project_learning_label', 'Learning',
  'project_repository_action', 'View repository',
  'project_live_action', 'Open live project',
  'project_art_alt', 'Original concept illustration for {title}; not an application screenshot.',
  'project_art_unavailable', 'Project artwork unavailable',
  'project_art_caption', 'Original illustration · not a screenshot',
  'project_art_type', 'PROJECT VISUAL / CONCEPT',
  'project_art_page_context', 'PAGE CONTEXT',
  'project_art_page_title', 'Title · URL',
  'project_art_selected_text', 'Selected text',
  'project_art_why_save', 'WHY SAVE IT?',
  'project_art_reason', 'Your reason',
  'project_art_local_fallback', 'Local fallback',
  'project_art_memory', 'MEMORY',
  'project_art_summary', 'SUMMARY',
  'project_art_revisit', 'REVISIT',
  'project_art_sales_profit', 'SALES / PROFIT',
  'project_art_sales_controls', 'FILTER · EXPLORE · EXPORT',
  'project_art_sales_trend', 'SALES TREND',
  'project_art_product_mix', 'PRODUCT MIX',
  'project_art_sales', 'SALES',
  'project_art_profit', 'PROFIT',
  'project_art_orders', 'ORDERS',
  'project_art_raw_rows', 'RAW ROWS',
  'project_art_after_deduplication', 'AFTER DEDUPLICATION',
  'project_art_data_cleaning', 'DATA CLEANING',
  'project_art_eda', 'EDA',
  'project_art_classifiers', '6 CLASSIFIERS',
  'project_art_caption_food', 'Illustrative analysis flow · notebook project',
  'skills_heading_line_1', 'The tools in my',
  'skills_heading_line_2', 'learning system.',
  'skills_filter_label', 'Filter technologies',
  'journey_heading_line_1', 'Milestones in',
  'journey_heading_line_2', 'the making.',
  'journey_empty_message', 'Journey milestones will appear here when published.',
  'journey_empty_milestone', 'Untitled milestone',
  'journey_milestone_label', 'Journey milestone',
  'journey_orbit_label', 'Journey milestones on orbital rings',
  'journey_photos_label', 'Milestone photos',
  'journey_close_details_label', 'Close milestone details',
  'journey_achievements_label', 'Achievements',
  'journey_responsibilities_label', 'Responsibilities',
  'journey_external_links_label', 'External links',
  'journey_document_label', 'Milestone document',
  'journey_view_document_action', 'View document',
  'journey_download_action', 'Download',
  'journey_hint', 'Select a planet to explore a milestone. Use Escape to close details.',
  'certifications_heading_line_1', 'Learning,',
  'certifications_heading_line_2', 'documented.',
  'certificate_view_action', 'View document',
  'certificate_download_action', 'Download',
  'certificate_missing_message', 'Certificate document unavailable.',
  'contact_channels_heading', 'OPEN CHANNELS',
  'contact_email_available', 'EMAIL AVAILABLE',
  'contact_social_links_status', 'SOCIAL LINKS',
  'contact_email_label', 'Email',
  'contact_linkedin_label', 'LinkedIn',
  'contact_github_label', 'GitHub',
  'contact_open_profile_label', 'Open profile',
  'contact_missing_message', 'Contact details are not available right now.',
  'contact_conversation_action', 'Start a conversation',
  'interests_label', 'Areas of interest',
  'footer_explore_label', 'Explore',
  'footer_connect_label', 'Connect',
  'footer_contact_link', 'Contact section',
  'footer_back_to_top', 'Back to top'
)
where section = 'site'
  and slug = 'site-copy';

create or replace function public.update_website_copy(copy_patch jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  updated_content jsonb;
begin
  if (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'portfolio_admin' then
    raise exception 'Administrator access required';
  end if;

  if jsonb_typeof(copy_patch) is distinct from 'object' then
    raise exception 'Website copy must be a JSON object';
  end if;

  update public.portfolio_content
  set content = content || copy_patch
  where section = 'site'
    and slug = 'site-copy'
  returning content into updated_content;

  if updated_content is null then
    raise exception 'The saved site-copy record is missing';
  end if;

  return updated_content;
end;
$$;

revoke all on function public.update_website_copy(jsonb) from public, anon, authenticated;
grant execute on function public.update_website_copy(jsonb) to authenticated;
