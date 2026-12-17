create table if not exists public.portfolio_content (
  id uuid primary key default gen_random_uuid(),
  section text not null check (section in ('experience', 'projects', 'skills', 'education', 'certifications', 'site')),
  slug text not null,
  title text not null,
  content jsonb not null default '{}'::jsonb check (jsonb_typeof(content) = 'object'),
  sort_order integer not null default 0,
  is_published boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (section, slug)
);

create or replace function public.set_portfolio_content_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists portfolio_content_updated_at on public.portfolio_content;
create trigger portfolio_content_updated_at
before update on public.portfolio_content
for each row execute function public.set_portfolio_content_updated_at();

alter table public.portfolio_content enable row level security;

revoke all on table public.portfolio_content from public, anon, authenticated;
grant select on table public.portfolio_content to anon, authenticated;
grant insert, update, delete on table public.portfolio_content to authenticated;

drop policy if exists "Public can read published portfolio content" on public.portfolio_content;
create policy "Public can read published portfolio content"
on public.portfolio_content
for select
to anon, authenticated
using (is_published);

drop policy if exists "Portfolio admins can read all portfolio content" on public.portfolio_content;
create policy "Portfolio admins can read all portfolio content"
on public.portfolio_content
for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

drop policy if exists "Portfolio admins can insert portfolio content" on public.portfolio_content;
create policy "Portfolio admins can insert portfolio content"
on public.portfolio_content
for insert
to authenticated
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

drop policy if exists "Portfolio admins can update portfolio content" on public.portfolio_content;
create policy "Portfolio admins can update portfolio content"
on public.portfolio_content
for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

drop policy if exists "Portfolio admins can delete portfolio content" on public.portfolio_content;
create policy "Portfolio admins can delete portfolio content"
on public.portfolio_content
for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'portfolio_admin');

insert into public.portfolio_content (section, slug, title, content, sort_order, is_published)
values
  ('experience', 'shadowfox-machine-learning-internship', 'Machine Learning Engineer Intern',
    '{"period":"NOV 1–30, 2026 · COMPLETED","organization":"ShadowFox · Virtual","description":"Completed a one-month virtual internship with beginner and intermediate machine-learning tasks."}'::jsonb, 10, true),
  ('experience', 'eduskills-ai-ml-internship', 'AI/ML Internship Program',
    '{"period":"COMPLETED","organization":"EduSkills","description":"Completed the AI/ML program recorded on my resume."}'::jsonb, 20, true),
  ('experience', 'ibm-data-analysis-internship', 'IBM Data Analysis Internship',
    '{"period":"AUG 17–SEP 30, 2026 · COMPLETED","organization":"IBM SkillsBuild · AICTE · BharatCares","description":"Completed the six-week IBM SkillsBuild Data Analytics with AI Internship Program."}'::jsonb, 30, true),

  ('projects', 'savereason', 'SaveReason',
    '{"type":"Team hackathon · Chrome extension prototype","summary":"A prototype for remembering why a webpage was saved, combining page context with a note from the person saving it.","problem":"Useful pages are easy to save and easy to forget.","approach":"A Chrome extension captures page details and a user-provided reason; a Node.js backend creates a structured memory entry with a deterministic fallback.","contribution":"In a four-member team, I contributed to coding, product problem-solving, prompt development, and the presentation.","learning":"Chrome extension APIs, API integration, prompt design, and fallback behavior.","status":"Prototype. Gemini did not work reliably during the presentation; the repository includes a deterministic local fallback and in-memory storage.","tags":["JavaScript","Node.js","Chrome APIs","CSS"],"href":"https://github.com/dishaparmar01/SaveReason","visual":"save"}'::jsonb, 10, true),
  ('projects', 'boston-house-price-prediction', 'Boston House Price Prediction',
    '{"type":"Machine learning · Educational project","summary":"A regression workflow comparing three models and visualizing their performance on the historical Boston Housing dataset.","problem":"Explore how property attributes relate to median home prices in a familiar regression task.","approach":"Preprocessing and train/test evaluation for Linear Regression, Decision Tree, and Random Forest, with diagnostic plots.","contribution":"Built the model-comparison workflow, evaluation, and visualizations documented in the project repository.","learning":"Regression pipelines, model evaluation, and the importance of dataset limitations.","status":"Educational only. The historical dataset has well-documented bias and is not suitable for real-world housing valuations.","tags":["Python","Pandas","scikit-learn","Seaborn"],"href":"https://github.com/dishaparmar01/ShadowFox/tree/main/Beginner/boston_house_price_prediction","image":"assets/boston-model-comparison.png","imageAlt":"Actual model performance comparison plot from the Boston Housing project.","imageCaption":"Actual project output · model comparison plot"}'::jsonb, 20, true),
  ('projects', 'store-sales-profit-analysis', 'Store Sales & Profit Analysis',
    '{"type":"Data analytics · Streamlit dashboard","summary":"An interactive Superstore analysis for exploring sales, profitability, product categories, customers, and filtered transaction data.","problem":"Make retail transactions easier to explore across dates, regions, customer segments, and product categories.","approach":"A Streamlit dashboard with interactive filters, Plotly charts, a data explorer, and filtered CSV export.","contribution":"Implemented the dashboard flow, data filters, visual analysis, and export functionality represented in the repository.","learning":"Data aggregation, interactive charting, and designing useful views for different slices of a dataset.","status":"Dashboard source and notebook are in the repository. The README’s hosted demo URL has not been independently verified.","tags":["Python","Pandas","Plotly","Streamlit"],"href":"https://github.com/dishaparmar01/ShadowFox/tree/main/Intermediate/Intership_project/Intership_project","visual":"sales"}'::jsonb, 30, true),
  ('projects', 'online-food-delivery-customer-analytics', 'Online Food Delivery Customer Analytics',
    '{"type":"Data analytics · Notebook and report","summary":"An analysis of Bengaluru online-food-delivery survey data, including data cleaning, exploratory analysis, and model comparison.","problem":"Explore which survey patterns may relate to customers’ online food-ordering behavior.","approach":"Cleaned 388 raw rows to 285 after duplicate removal, explored the data, and compared six classifiers. The repository reports a best ROC-AUC of 0.777 for Random Forest.","contribution":"Worked on Python data cleaning, exploratory and statistical analysis, feature selection, model comparison, and project reporting.","learning":"Survey-data limitations, careful feature selection, and comparing classification models without overstating predictive value.","status":"The repository contains a notebook, dataset, and report. Although its README describes a Streamlit dashboard, dashboard source is not present in the repository.","tags":["Python","Pandas","scikit-learn","Jupyter"],"href":"https://github.com/dishaparmar01/disha_Student_OnlineFoodDeliveryAnalytics-","visual":"food"}'::jsonb, 40, true),

  ('skills', 'python', 'Python', '{"symbol":"Py","category":"Language","number":1}'::jsonb, 10, true),
  ('skills', 'pandas', 'Pandas', '{"symbol":"Pa","category":"Data","number":2}'::jsonb, 20, true),
  ('skills', 'numpy', 'NumPy', '{"symbol":"Nu","category":"Data","number":3}'::jsonb, 30, true),
  ('skills', 'ml', 'ML', '{"symbol":"Ml","category":"Models","number":4}'::jsonb, 40, true),
  ('skills', 'nlp', 'NLP', '{"symbol":"Np","category":"Models","number":5}'::jsonb, 50, true),
  ('skills', 'scikit-learn', 'scikit-learn', '{"symbol":"Sk","category":"Models","number":6}'::jsonb, 60, true),
  ('skills', 'matplotlib', 'Matplotlib', '{"symbol":"Mt","category":"Data","number":7}'::jsonb, 70, true),
  ('skills', 'streamlit', 'Streamlit', '{"symbol":"St","category":"Tools","number":8}'::jsonb, 80, true),
  ('skills', 'javascript', 'JavaScript', '{"symbol":"Js","category":"Language","number":9}'::jsonb, 90, true),
  ('skills', 'nodejs', 'Node.js', '{"symbol":"Nd","category":"Tools","number":10}'::jsonb, 100, true),
  ('skills', 'git', 'Git', '{"symbol":"Git","category":"Tools","number":11}'::jsonb, 110, true),
  ('skills', 'vs-code', 'VS Code', '{"symbol":"Vs","category":"Tools","number":12}'::jsonb, 120, true),
  ('skills', 'data-structures', 'Data Structures', '{"symbol":"Ds","category":"Core","number":13}'::jsonb, 130, true),
  ('skills', 'algorithms', 'Algorithms', '{"symbol":"Al","category":"Core","number":14}'::jsonb, 140, true),
  ('skills', 'operating-systems', 'Operating Systems', '{"symbol":"Os","category":"Core","number":15}'::jsonb, 150, true),
  ('skills', 'c-cpp', 'C / C++', '{"symbol":"C","category":"Language","number":16}'::jsonb, 160, true),
  ('skills', 'sql', 'SQL', '{"symbol":"Sq","category":"Data","number":17}'::jsonb, 170, true),
  ('skills', 'orange-ai', 'Orange AI', '{"symbol":"Or","category":"Tools","number":18}'::jsonb, 180, true),

  ('education', 'sage-university-btech-ai-ml', 'Bachelor of Technology',
    '{"period":"UNDERGRADUATE · EXPECTED JULY 2029","specialization":"Artificial Intelligence & Machine Learning","institution":"Sage University","location":"Indore, Madhya Pradesh","progress":"THIRD SEMESTER COMPLETED","cgpa":"7.68","scale":"10 CGPA"}'::jsonb, 10, true),

  ('certifications', 'eduskills-ai-ml-virtual-internship', 'AI-ML Virtual Internship',
    '{"organization":"EduSkills","pdf":"AI-ML Virtual Internship.pdf","image":"ai-ml-virtual-internship-preview.jpg"}'::jsonb, 10, true),
  ('certifications', 'cisco-introduction-to-cybersecurity', 'Introduction to Cybersecurity',
    '{"organization":"Cisco Networking Academy","pdf":"cisco.pdf","image":"cisco-preview.jpg"}'::jsonb, 20, true),
  ('certifications', 'eduskills-machine-learning-data-science-internship', 'Machine Learning & Data Science Internship',
    '{"organization":"EduSkills Academy","pdf":"eduskill_ML&DA_Course_Certificate.pdf","image":"eduskill-ML-DA-Course-Certificate-preview.jpg"}'::jsonb, 30, true),
  ('certifications', 'ibm-data-analytics-with-ai-internship', 'IBM Data Analytics with AI Internship',
    '{"organization":"BharatCares · IBM SkillsBuild · AICTE","pdf":"IBMACBHDAI2527.pdf","image":"ibmacbhdaI2527-preview.jpg"}'::jsonb, 40, true),
  ('certifications', 'shadowfox-machine-learning-engineer-intern', 'Machine Learning Engineer Intern',
    '{"organization":"ShadowFox","pdf":"shadowfox_internship.pdf","image":"shadowfox-internship-preview.jpg"}'::jsonb, 50, true),
  ('certifications', 'arcfest-participation', 'ArcFest Participation',
    '{"organization":"ICA Sunstone · SAGE University","pdf":"arcfest_participation.pdf","image":"arcfest-participation-preview.jpg"}'::jsonb, 60, true),

  ('site', 'site-copy', 'Site copy',
    '{"name":"Disha Parmar","hero_eyebrow":"AI / ML · DATA · NLP","professional_identity":"AI & Machine Learning Student · Sage University","hero_headline_top":"Curiosity,","hero_headline_bottom":"put to work.","hero_lede":"Welcome to my learning space. I’m building a foundation in data analysis, machine learning, and NLP—and exploring how to turn real questions into practical tools.","introduction_location":"Indore, India","introduction_headline_line_1":"A curious mind,","introduction_headline_line_2":"learning to build","introduction_headline_line_3":"for the real world.","introduction_paragraphs":["I’m a B.Tech student specializing in Artificial Intelligence and Machine Learning at Sage University in Indore. I’ve completed my third semester with a CGPA of 7.68/10 and expect to graduate in July 2029.","I’m learning to make data useful through Python, analysis, regression, Random Forest, and foundational NLP. I’m especially interested in applied machine learning, natural language processing, and generative AI.","My goal is to grow into a practitioner who can turn careful analysis and intelligent tools into useful, responsible solutions."],"interests":["Applied machine learning","Data analysis","NLP","Generative AI"],"experience_intro":"Early experience, honest scope: completed programs and the work documented in my resume.","experience_note":"a SkillNexis internship offer, not yet started. It is not presented here as completed experience.","projects_intro":"Four genuine projects, with the work, evidence, and limitations shown as they are.","skills_intro":"Explore the periodic-table view by category. These represent areas I have studied or used in my projects.","education_intro":"Current studies and progress, based on my latest resume.","certifications_intro":"Certificates and participation records retained from the provided project materials.","contact_headline_line_1":"Have a problem","contact_headline_line_2":"worth exploring?","contact_description":"I’m open to learning opportunities, collaborations, and conversations about AI/ML and data science.","email":"disha.parmar.ai@gmail.com","linkedin_url":"https://www.linkedin.com/in/disha-parmar-8866aa380","linkedin_label":"/disha-parmar-8866aa380","github_url":"https://github.com/dishaparmar01","github_label":"/dishaparmar01"}'::jsonb, 10, true)
on conflict (section, slug) do nothing;
