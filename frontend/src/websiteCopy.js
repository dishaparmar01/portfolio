import { DEFAULT_ID_CARD_QUOTE } from './identityCardDefaults.js'

export const WEBSITE_COPY_GROUPS = [
  {
    section: 'Homepage',
    fields: [
      ['name', 'Display name', 'text', 'Disha Parmar', true],
      ['hero_eyebrow', 'Hero specialty label', 'text', 'AI / ML · DATA · NLP', true],
      ['professional_identity', 'Professional identity', 'text', 'AI & Machine Learning Student · Sage University', true],
      ['hero_headline_top', 'Hero heading — first line', 'text', 'Curiosity,', true],
      ['hero_lede', 'Hero subheading', 'textarea', 'Welcome to my learning space. I’m building a foundation in data analysis, machine learning, and NLP—and exploring how to turn real questions into practical tools.', true],
      ['hero_projects_action', 'Projects button', 'text', 'Explore projects', true],
      ['hero_about_action', 'Introduction button', 'text', 'Meet me', true],
      ['hero_resume_action', 'Resume button', 'text', 'Download Resume', true],
      ['hero_resume_loading', 'Resume loading label', 'text', 'Preparing resume…', true],
      ['id_card_quote', 'ID card reverse-side quote', 'textarea', DEFAULT_ID_CARD_QUOTE, true],
      ['id_card_quote_author', 'ID card quote attribution', 'text', '', false],
      ['id_card_tagline', 'ID card tagline', 'text', '', false],
    ],
  },
  {
    section: 'Navigation & section headings',
    fields: [
      ['nav_introduction', 'Introduction navigation label', 'text', 'Introduction', true],
      ['nav_experience', 'Experience navigation label', 'text', 'Experience', true],
      ['nav_projects', 'Projects navigation label', 'text', 'Projects', true],
      ['nav_skills', 'Skills navigation label', 'text', 'Skills', true],
      ['nav_journey', 'Journey navigation label', 'text', 'Journey', true],
      ['nav_certifications', 'Certifications navigation label', 'text', 'Certifications', true],
      ['nav_contact', 'Contact navigation label', 'text', 'Contact', true],
      ['introduction_section_index', 'Introduction section label', 'text', '01 / INTRODUCTION', true],
      ['experience_section_index', 'Experience section label', 'text', '02 / EXPERIENCE', true],
      ['projects_section_index', 'Projects section label', 'text', '03 / PROJECTS', true],
      ['skills_section_index', 'Skills section label', 'text', '04 / SKILLS', true],
      ['journey_section_index', 'Journey section label', 'text', '05 / JOURNEY', true],
      ['certifications_section_index', 'Certifications section label', 'text', '06 / CERTIFICATIONS', true],
      ['contact_section_index', 'Contact section label', 'text', '07 / CONTACT', true],
    ],
  },
  {
    section: 'About / Introduction',
    fields: [
      ['introduction_location', 'Location', 'text', 'Indore, India', true],
      ['introduction_headline_line_1', 'About heading — first line', 'text', 'A curious mind,', true],
      ['introduction_headline_line_2', 'About heading — second line', 'text', 'learning to build', true],
      ['introduction_headline_line_3', 'About heading — third line', 'text', 'for the real world.', true],
      ['introduction_paragraphs', 'About paragraphs (one per line)', 'list', [
        'I’m a B.Tech student specializing in Artificial Intelligence and Machine Learning at Sage University in Indore. I’ve completed my third semester with a CGPA of 7.68/10 and expect to graduate in July 2029.',
        'I’m learning to make data useful through Python, analysis, regression, Random Forest, and foundational NLP. I’m especially interested in applied machine learning, natural language processing, and generative AI.',
        'My goal is to grow into a practitioner who can turn careful analysis and intelligent tools into useful, responsible solutions.',
      ]],
      ['interests_label', 'Areas of interest label', 'text', 'Areas of interest', true],
      ['interests', 'Areas of interest (one per line)', 'list', ['Applied machine learning', 'Data analysis', 'NLP', 'Generative AI']],
    ],
  },
  {
    section: 'Experience',
    fields: [
      ['experience_heading_line_1', 'Experience heading — first line', 'text', 'Learning through', true],
      ['experience_heading_line_2', 'Experience heading — second line', 'text', 'hands-on work.', true],
      ['experience_intro', 'Experience subtitle', 'textarea', 'Early experience, honest scope: completed programs and the work documented in my resume.', true],
      ['experience_note_label', 'Experience note label', 'text', 'Also on my resume:', true],
      ['experience_note', 'Experience note', 'textarea', 'a SkillNexis internship offer, not yet started. It is not presented here as completed experience.', true],
    ],
  },
  {
    section: 'Projects',
    fields: [
      ['projects_heading_line_1', 'Projects heading — first line', 'text', 'Questions turned', true],
      ['projects_heading_line_2', 'Projects heading — second line', 'text', 'into working studies.', true],
      ['projects_intro', 'Projects subtitle', 'textarea', 'Four genuine projects, with the work, evidence, and limitations shown as they are.', true],
      ['project_problem_label', 'Problem label', 'text', 'Problem', true],
      ['project_approach_label', 'Approach label', 'text', 'Approach', true],
      ['project_contribution_label', 'Contribution label', 'text', 'My contribution', true],
      ['project_learning_label', 'Learning label', 'text', 'Learning', true],
      ['project_repository_action', 'Repository button', 'text', 'View repository', true],
      ['project_live_action', 'Live project button', 'text', 'Open live project', true],
      ['project_art_alt', 'Project illustration accessibility text ({title} is replaced)', 'text', 'Original concept illustration for {title}; not an application screenshot.', true],
      ['project_art_unavailable', 'Unavailable project artwork message', 'text', 'Project artwork unavailable', true],
      ['project_art_caption', 'Project illustration caption', 'text', 'Original illustration · not a screenshot', true],
      ['project_art_type', 'Project visual type label', 'text', 'PROJECT VISUAL / CONCEPT', true],
      ['project_art_page_context', 'SaveReason page context label', 'text', 'PAGE CONTEXT', true],
      ['project_art_page_title', 'SaveReason title and URL label', 'text', 'Title · URL', true],
      ['project_art_selected_text', 'SaveReason selected text label', 'text', 'Selected text', true],
      ['project_art_why_save', 'SaveReason prompt label', 'text', 'WHY SAVE IT?', true],
      ['project_art_reason', 'SaveReason reason label', 'text', 'Your reason', true],
      ['project_art_local_fallback', 'SaveReason fallback label', 'text', 'Local fallback', true],
      ['project_art_memory', 'SaveReason memory label', 'text', 'MEMORY', true],
      ['project_art_summary', 'SaveReason summary label', 'text', 'SUMMARY', true],
      ['project_art_revisit', 'SaveReason revisit label', 'text', 'REVISIT', true],
      ['project_art_sales_profit', 'Sales project chart title', 'text', 'SALES / PROFIT', true],
      ['project_art_sales_controls', 'Sales project controls label', 'text', 'FILTER · EXPLORE · EXPORT', true],
      ['project_art_sales_trend', 'Sales trend chart label', 'text', 'SALES TREND', true],
      ['project_art_product_mix', 'Product mix chart label', 'text', 'PRODUCT MIX', true],
      ['project_art_sales', 'Sales legend label', 'text', 'SALES', true],
      ['project_art_profit', 'Profit legend label', 'text', 'PROFIT', true],
      ['project_art_orders', 'Orders legend label', 'text', 'ORDERS', true],
      ['project_art_raw_rows', 'Raw rows label', 'text', 'RAW ROWS', true],
      ['project_art_after_deduplication', 'After deduplication label', 'text', 'AFTER DEDUPLICATION', true],
      ['project_art_data_cleaning', 'Data cleaning label', 'text', 'DATA CLEANING', true],
      ['project_art_eda', 'EDA label', 'text', 'EDA', true],
      ['project_art_classifiers', 'Classifier count label', 'text', '6 CLASSIFIERS', true],
      ['project_art_caption_food', 'Food analysis illustration caption', 'text', 'Illustrative analysis flow · notebook project', true],
    ],
  },
  {
    section: 'Skills',
    fields: [
      ['skills_heading_line_1', 'Skills heading — first line', 'text', 'The tools in my', true],
      ['skills_heading_line_2', 'Skills heading — second line', 'text', 'learning system.', true],
      ['skills_intro', 'Skills subtitle', 'textarea', 'Explore the periodic-table view by category. These represent areas I have studied or used in my projects.', true],
      ['skills_filter_label', 'Skills filter label', 'text', 'Filter technologies', true],
    ],
  },
  {
    section: 'Journey & Education',
    fields: [
      ['journey_heading_line_1', 'Journey heading — first line', 'text', 'Milestones in', true],
      ['journey_heading_line_2', 'Journey heading — second line', 'text', 'the making.', true],
      ['education_intro', 'Journey subtitle', 'textarea', 'A growing collection of milestones in learning and education.', true],
      ['journey_empty_message', 'Empty Journey message', 'text', 'Journey milestones will appear here when published.', true],
      ['journey_empty_milestone', 'Untitled milestone fallback', 'text', 'Untitled milestone', true],
      ['journey_milestone_label', 'Journey milestone label', 'text', 'Journey milestone', true],
      ['journey_orbit_label', 'Journey orbit accessibility label', 'text', 'Journey milestones on orbital rings', true],
      ['journey_photos_label', 'Milestone photos label', 'text', 'Milestone photos', true],
      ['journey_close_details_label', 'Close milestone details label', 'text', 'Close milestone details', true],
      ['journey_achievements_label', 'Achievements heading', 'text', 'Achievements', true],
      ['journey_responsibilities_label', 'Responsibilities heading', 'text', 'Responsibilities', true],
      ['journey_external_links_label', 'External links heading', 'text', 'External links', true],
      ['journey_document_label', 'Milestone document fallback', 'text', 'Milestone document', true],
      ['journey_view_document_action', 'View document button', 'text', 'View document', true],
      ['journey_download_action', 'Download document button', 'text', 'Download', true],
      ['journey_hint', 'Journey interaction hint', 'text', 'Select a planet to explore a milestone. Use Escape to close details.', true],
    ],
  },
  {
    section: 'Certifications',
    fields: [
      ['certifications_heading_line_1', 'Certifications heading — first line', 'text', 'Learning,', true],
      ['certifications_heading_line_2', 'Certifications heading — second line', 'text', 'documented.', true],
      ['certifications_intro', 'Certifications subtitle', 'textarea', 'Certificates and participation records retained from the provided project materials.', true],
      ['certificate_view_action', 'View certificate button', 'text', 'View document', true],
      ['certificate_download_action', 'Download certificate button', 'text', 'Download', true],
      ['certificate_missing_message', 'Missing certificate message', 'text', 'Certificate document unavailable.', true],
    ],
  },
  {
    section: 'Contact & Footer',
    fields: [
      ['contact_headline_line_1', 'Contact heading — first line', 'text', 'Have a problem', true],
      ['contact_headline_line_2', 'Contact heading — second line', 'text', 'worth exploring?', true],
      ['contact_description', 'Contact description', 'textarea', 'I’m open to learning opportunities, collaborations, and conversations about AI/ML and data science.', true],
      ['contact_channels_heading', 'Contact panel heading', 'text', 'OPEN CHANNELS', true],
      ['contact_email_available', 'Email available status', 'text', 'EMAIL AVAILABLE', true],
      ['contact_social_links_status', 'Social links status', 'text', 'SOCIAL LINKS', true],
      ['contact_email_label', 'Email label', 'text', 'Email', true],
      ['contact_linkedin_label', 'LinkedIn label', 'text', 'LinkedIn', true],
      ['contact_github_label', 'GitHub label', 'text', 'GitHub', true],
      ['contact_open_profile_label', 'Missing profile label', 'text', 'Open profile', true],
      ['contact_missing_message', 'Missing contact details message', 'text', 'Contact details are not available right now.', true],
      ['contact_conversation_action', 'Contact button', 'text', 'Start a conversation', true],
      ['email', 'Public email address', 'email', 'disha.parmar.ai@gmail.com', false],
      ['linkedin_url', 'LinkedIn URL', 'url', 'https://www.linkedin.com/in/disha-parmar-8866aa380', false],
      ['linkedin_label', 'LinkedIn profile label', 'text', '/disha-parmar-8866aa380', false],
      ['github_url', 'GitHub URL', 'url', 'https://github.com/dishaparmar01', false],
      ['github_label', 'GitHub profile label', 'text', '/dishaparmar01', false],
      ['footer_explore_label', 'Footer navigation heading', 'text', 'Explore', true],
      ['footer_connect_label', 'Footer connect heading', 'text', 'Connect', true],
      ['footer_contact_link', 'Footer contact link', 'text', 'Contact section', true],
      ['footer_back_to_top', 'Back to top label', 'text', 'Back to top', true],
    ],
  },
]

export const WEBSITE_COPY_FIELDS = WEBSITE_COPY_GROUPS.flatMap(group => group.fields)

export const DEFAULT_WEBSITE_COPY = Object.fromEntries(
  WEBSITE_COPY_FIELDS.map(([key, , , defaultValue]) => [key, defaultValue]),
)

export function withWebsiteCopyDefaults(copy = {}) {
  const result = { ...DEFAULT_WEBSITE_COPY, ...copy }
  for (const [key, , kind, defaultValue, required] of WEBSITE_COPY_FIELDS) {
    const value = copy[key]
    if (kind === 'list') {
      result[key] = Array.isArray(value) && (value.length > 0 || !defaultValue.length)
        ? value.filter(item => typeof item === 'string').map(item => item.trim()).filter(Boolean)
        : [...defaultValue]
    } else {
      result[key] = typeof value === 'string' && (!required || value.trim())
        ? value
        : defaultValue
    }
  }
  if (!result.id_card_quote) result.id_card_quote = DEFAULT_ID_CARD_QUOTE
  return result
}
