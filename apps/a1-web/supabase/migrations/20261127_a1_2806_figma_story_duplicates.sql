-- Keep each generated Figma story's oldest ticket number as the canonical link.
-- Preserve the original tickets, comments, votes, attachments and activity.
begin;
set local lock_timeout = '5s';
lock table public.backlog_items in share row exclusive mode;

create temporary table a1_figma_story_copies on commit drop as
select id, canonical_id
from (
  select id, first_value(id) over (partition by scope_ref order by number) as canonical_id
  from public.backlog_items
  where scope_kind = 'component' and scope_ref like 'figma:%' and status <> 'duplicate'
) as ranked
where id <> canonical_id;

-- A later ticket with independent work needs human review before consolidation.
do $$
begin
  if exists (
    select 1 from public.backlog_items item
    join a1_figma_story_copies copy on copy.id = item.id
    where item.status <> 'new' or item.duplicate_of is not null or item.assignee_id is not null
      or item.title not like 'Create Figma component: %'
  ) then
    raise exception 'Review independently updated Figma tickets before marking duplicates';
  end if;
end;
$$;

update public.backlog_items as item
set status = 'duplicate', duplicate_of = copy.canonical_id
from a1_figma_story_copies as copy
where item.id = copy.id;

create unique index if not exists backlog_items_figma_scope_canonical_idx
  on public.backlog_items (scope_ref)
  where scope_kind = 'component' and scope_ref like 'figma:%' and status <> 'duplicate';
commit;
