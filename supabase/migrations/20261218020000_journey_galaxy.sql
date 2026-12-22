-- Keep the existing education section and JSONB records as the Journey source.
update public.portfolio_content
set title = '12th'
where section = 'education'
  and btrim(title) = '12';

update public.portfolio_content
set content = content || jsonb_build_object(
  'institution',
  'Govt. Higher Secondary School, Tilawad'
)
where section = 'education'
  and btrim(title) ~* '^(10(th)?|12(th)?)(\s|$)';

update public.portfolio_content as record
set content = jsonb_set(
  record.content,
  '{institution}',
  to_jsonb(
    btrim(
      case
        when nullif(btrim(record.content ->> 'location'), '') is null
          then regexp_replace(
            regexp_replace(record.content ->> 'institution', 'secondry', 'Secondary', 'gi'),
            '(\s*[·•|]\s*)+$',
            ''
          )
        else regexp_replace(record.content ->> 'institution', 'secondry', 'Secondary', 'gi')
      end
    )
  ),
  false
)
where record.section = 'education'
  and record.content ? 'institution'
  and nullif(record.content ->> 'institution', '') is not null;

update public.portfolio_content as record
set content = coalesce((
  select jsonb_object_agg(
    entry.key,
    case
      when jsonb_typeof(entry.value) = 'string'
        and lower(btrim(entry.value #>> '{}')) = 'pcm'
        then to_jsonb('PCM'::text)
      when jsonb_typeof(entry.value) = 'string'
        and entry.value #>> '{}' ilike '%secondry%'
        then to_jsonb(regexp_replace(entry.value #>> '{}', 'secondry', 'Secondary', 'gi'))
      else entry.value
    end
  )
  from jsonb_each(record.content) as entry
), '{}'::jsonb)
where record.section = 'education'
  and (
    record.content::text ilike '%pcm%'
    or record.content::text ilike '%secondry%'
  );

update public.portfolio_content as record
set content = record.content || jsonb_strip_nulls(jsonb_build_object(
  'score',
    coalesce(nullif(record.content ->> 'score', ''), nullif(record.content ->> 'cgpa', '')),
  'maximum_score',
    coalesce(
      nullif(record.content ->> 'maximum_score', ''),
      case
        when btrim(coalesce(record.content ->> 'scale', '')) ~ '^\d+(\.\d+)?\s+'
          then split_part(btrim(record.content ->> 'scale'), ' ', 1)
        else null
      end
    ),
  'score_unit',
    coalesce(
      nullif(record.content ->> 'score_unit', ''),
      case
        when btrim(coalesce(record.content ->> 'scale', '')) ~ '^\d+(\.\d+)?\s+'
          then btrim(substr(
            btrim(record.content ->> 'scale'),
            strpos(btrim(record.content ->> 'scale'), ' ') + 1
          ))
        else nullif(btrim(record.content ->> 'scale'), '')
      end
    )
))
where record.section = 'education';

update public.portfolio_content as record
set content = record.content || jsonb_build_object(
  'badge_text',
    case
      when (record.slug ilike '%btech%' or record.title ilike '%bachelor%')
        and nullif(btrim(record.content ->> 'badge_text'), '') is null
        then 'AI ML'
      else btrim(coalesce(record.content ->> 'badge_text', ''))
    end
)
where record.section = 'education';

update public.portfolio_content
set is_published = false
where section = 'education'
  and content ->> 'is_sample' = 'true';

update public.portfolio_content as record
set content = record.content
  || jsonb_build_object('status', coalesce(nullif(record.content ->> 'status', ''), 'current'))
  || jsonb_build_object('star_size', coalesce(record.content -> 'star_size', '1.45'::jsonb))
where record.section = 'education'
  and (record.slug ilike '%btech%' or record.title ilike '%bachelor%');

with existing as (
  select count(*)::integer as record_count
  from public.portfolio_content
  where section = 'education'
),
samples(slot, slug, title) as (
  values
    (1, 'sample-10th-standard', '10th Standard — sample record'),
    (2, 'sample-12th-standard', '12th — sample record'),
    (3, 'sample-journey-03', 'Sample Journey milestone 03'),
    (4, 'sample-journey-04', 'Sample Journey milestone 04'),
    (5, 'sample-journey-05', 'Sample Journey milestone 05'),
    (6, 'sample-journey-06', 'Sample Journey milestone 06'),
    (7, 'sample-journey-07', 'Sample Journey milestone 07'),
    (8, 'sample-journey-08', 'Sample Journey milestone 08'),
    (9, 'sample-journey-09', 'Sample Journey milestone 09')
)
insert into public.portfolio_content (section, slug, title, content, sort_order, is_published)
select
  'education',
  samples.slug,
  samples.title,
  jsonb_build_object(
    'year', '',
    'description', 'Sample record. Replace with verified details in the Admin dashboard.',
    'institution', 'Govt. Higher Secondary School, Tilawad',
    'location', '',
    'stream', '',
    'progress', '',
    'score', '',
    'maximum_score', '',
    'score_unit', '',
    'badge_text', '',
    'status', '',
    'star_size', 0.85,
    'photo_path', '',
    'is_sample', true
  ),
  samples.slot * 10 + 10,
  false
from samples
cross join existing
where samples.slot <= greatest(0, 10 - existing.record_count)
on conflict (section, slug) do nothing;
