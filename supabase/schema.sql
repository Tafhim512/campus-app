-- ============================================================================
--  IUBAT CAMPUS — Supabase schema
--  The student layer on top of university life.
--  Real institutional data only. No fabricated students / reviews / events.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
--  Reference data
-- ---------------------------------------------------------------------------
create table if not exists departments (
  id          text primary key,
  name        text not null,
  short       text not null,
  college     text
);

create table if not exists programs (
  id          text primary key,
  name        text not null,
  level       text,
  dept        text references departments(id) on delete set null
);

create table if not exists clubs (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  description text,
  member_count int default 0
);

-- ---------------------------------------------------------------------------
--  Core identity
-- ---------------------------------------------------------------------------
create table if not exists profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  username          text unique,
  name              text not null,
  department        text references departments(id) on delete set null,
  semester          int,
  batch             text,
  avatar_url        text,
  bio               text,
  interests         text[] default '{}',
  skills            text[] default '{}',
  clubs             text[] default '{}',
  social_links      jsonb default '{}'::jsonb,
  looking_for       text,
  discovery_enabled boolean default true,
  visibility        text default 'campus',
  role              text default 'student',
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);

-- ---------------------------------------------------------------------------
--  Faculty (real, research-derived; verification tracked)
-- ---------------------------------------------------------------------------
create table if not exists faculty (
  id                  text primary key,
  name                text not null,
  department          text references departments(id) on delete set null,
  college             text,
  title               text,
  role                text,
  status              text default 'regular',
  bio                 text,
  avatar_url          text,
  verification_status text default 'needs-verification',
  source_type         text default 'research',
  created_at          timestamptz default now()
);

create table if not exists faculty_reviews (
  id                  uuid primary key default gen_random_uuid(),
  faculty_id          text not null references faculty(id) on delete cascade,
  user_id             uuid not null references profiles(id) on delete cascade,
  overall_experience  int check (overall_experience between 1 and 5),
  teaching_clarity    int check (teaching_clarity between 1 and 5),
  communication       int check (communication between 1 and 5),
  workload            int check (workload between 1 and 5),
  assessment          int check (assessment between 1 and 5),
  comment             text,
  is_anonymous        boolean default true,
  status              text default 'published',
  created_at          timestamptz default now()
);

-- ---------------------------------------------------------------------------
--  Posts (unified feed: text/question/discussion/event/opportunity/
--         project/lost/found/update/club)
-- ---------------------------------------------------------------------------
create table if not exists posts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references profiles(id) on delete cascade,
  type          text not null,
  title         text not null,
  body          text,
  tags          text[] default '{}',
  is_anonymous  boolean default false,
  status        text default 'active',
  location      text,
  event_date    text,
  event_time    text,
  deadline      timestamptz,
  max_people    int,
  current_people int default 1,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create table if not exists comments (
  id            uuid primary key default gen_random_uuid(),
  post_id       uuid not null references posts(id) on delete cascade,
  user_id       uuid not null references profiles(id) on delete cascade,
  body          text not null,
  is_anonymous  boolean default false,
  parent_id     uuid references comments(id) on delete cascade,
  created_at    timestamptz default now()
);

create table if not exists reactions (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references posts(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  type        text not null default 'like',
  created_at  timestamptz default now(),
  unique (post_id, user_id, type)
);

-- RSVP / "interested" for events & opportunities
create table if not exists post_interests (
  post_id     uuid not null references posts(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  status      text default 'interested',
  created_at  timestamptz default now(),
  primary key (post_id, user_id)
);

create table if not exists saved_items (
  post_id     uuid not null references posts(id) on delete cascade,
  user_id     uuid not null references profiles(id) on delete cascade,
  created_at  timestamptz default now(),
  primary key (post_id, user_id)
);

-- ---------------------------------------------------------------------------
--  Social graph + messaging
-- ---------------------------------------------------------------------------
create table if not exists connections (
  id            uuid primary key default gen_random_uuid(),
  from_user_id  uuid not null references profiles(id) on delete cascade,
  to_user_id    uuid not null references profiles(id) on delete cascade,
  status        text default 'following',
  created_at    timestamptz default now(),
  unique (from_user_id, to_user_id)
);

create table if not exists messages (
  id            uuid primary key default gen_random_uuid(),
  connection_id uuid not null references connections(id) on delete cascade,
  sender_id     uuid not null references profiles(id) on delete cascade,
  body          text not null,
  read          boolean default false,
  created_at    timestamptz default now()
);

create table if not exists notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references profiles(id) on delete cascade,
  type        text not null,
  title       text not null,
  body        text,
  link        text,
  read        boolean default false,
  created_at  timestamptz default now()
);

-- ---------------------------------------------------------------------------
--  Live campus presence (short-lived, opt-in only, no history)
-- ---------------------------------------------------------------------------
create table if not exists student_presence (
  user_id     uuid primary key references profiles(id) on delete cascade,
  lat         double precision,
  lng         double precision,
  accuracy    double precision,
  is_visible  boolean default false,
  expires_at  timestamptz not null,
  updated_at  timestamptz default now()
);

-- ---------------------------------------------------------------------------
--  Moderation
-- ---------------------------------------------------------------------------
create table if not exists reports (
  id            uuid primary key default gen_random_uuid(),
  reporter_id   uuid not null references profiles(id) on delete cascade,
  target_type   text not null,
  target_id     text not null,
  reason        text not null,
  description   text,
  status        text default 'pending',
  created_at    timestamptz default now()
);

-- ---------------------------------------------------------------------------
--  Indexes (performance)
-- ---------------------------------------------------------------------------
create index if not exists idx_posts_type      on posts(type);
create index if not exists idx_posts_created   on posts(created_at desc);
create index if not exists idx_posts_user      on posts(user_id);
create index if not exists idx_posts_status    on posts(status);
create index if not exists idx_comments_post   on comments(post_id);
create index if not exists idx_reactions_post  on reactions(post_id);
create index if not exists idx_reviews_fac     on faculty_reviews(faculty_id);
create index if not exists idx_faculty_dept    on faculty(department);
create index if not exists idx_presence_vis    on student_presence(is_visible, expires_at);
create index if not exists idx_notif_user      on notifications(user_id, read);
create index if not exists idx_conn_users      on connections(from_user_id, to_user_id);
create index if not exists idx_reports_target  on reports(target_type, target_id);

-- ---------------------------------------------------------------------------
--  Helpers
-- ---------------------------------------------------------------------------
create or replace function is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$;

-- Auto-create a profile row when a new auth user signs up.
create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    nullif(new.raw_user_meta_data ->> 'username', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ---------------------------------------------------------------------------
--  Row Level Security
-- ---------------------------------------------------------------------------
alter table profiles         enable row level security;
alter table departments       enable row level security;
alter table programs          enable row level security;
alter table clubs             enable row level security;
alter table faculty           enable row level security;
alter table faculty_reviews   enable row level security;
alter table posts             enable row level security;
alter table comments          enable row level security;
alter table reactions         enable row level security;
alter table post_interests    enable row level security;
alter table saved_items       enable row level security;
alter table connections       enable row level security;
alter table messages          enable row level security;
alter table notifications     enable row level security;
alter table student_presence  enable row level security;
alter table reports           enable row level security;

-- profiles
create policy "profiles_read"  on profiles for select using (true);
create policy "profiles_insert" on profiles for insert with check (auth.uid() = id);
create policy "profiles_update" on profiles for update using (auth.uid() = id);
create policy "profiles_delete" on profiles for delete using (auth.uid() = id);

-- reference (public read)
create policy "departments_read" on departments for select using (true);
create policy "programs_read"    on programs for select using (true);
create policy "clubs_read"       on clubs for select using (true);
create policy "clubs_write"      on clubs for all using (is_admin()) with check (is_admin());

-- faculty (public read; admin writes)
create policy "faculty_read" on faculty for select using (true);
create policy "faculty_write" on faculty for all using (is_admin()) with check (is_admin());

-- faculty_reviews
create policy "reviews_read"  on faculty_reviews for select using (true);
create policy "reviews_write" on faculty_reviews for insert with check (auth.uid() = user_id);
create policy "reviews_del"   on faculty_reviews for delete using (auth.uid() = user_id or is_admin());

-- posts
create policy "posts_read"  on posts for select using (status = 'active' or auth.uid() = user_id);
create policy "posts_insert" on posts for insert with check (auth.uid() = user_id);
create policy "posts_update" on posts for update using (auth.uid() = user_id);
create policy "posts_delete" on posts for delete using (auth.uid() = user_id or is_admin());

-- comments
create policy "comments_read"  on comments for select using (true);
create policy "comments_write" on comments for insert with check (auth.uid() = user_id);
create policy "comments_del"   on comments for delete using (auth.uid() = user_id or is_admin());

-- reactions
create policy "reactions_read"  on reactions for select using (true);
create policy "reactions_write" on reactions for insert with check (auth.uid() = user_id);
create policy "reactions_del"   on reactions for delete using (auth.uid() = user_id);

-- post_interests
create policy "interests_read"  on post_interests for select using (true);
create policy "interests_write" on post_interests for insert with check (auth.uid() = user_id);
create policy "interests_del"   on post_interests for delete using (auth.uid() = user_id);

-- saved_items
create policy "saved_read"  on saved_items for select using (auth.uid() = user_id);
create policy "saved_write" on saved_items for insert with check (auth.uid() = user_id);
create policy "saved_del"   on saved_items for delete using (auth.uid() = user_id);

-- connections
create policy "conn_read"  on connections for select using (auth.uid() = from_user_id or auth.uid() = to_user_id);
create policy "conn_write" on connections for insert with check (auth.uid() = from_user_id);
create policy "conn_del"   on connections for delete using (auth.uid() = from_user_id or auth.uid() = to_user_id);

-- messages
create policy "msg_read"  on messages for select using (
  exists (select 1 from connections c where c.id = connection_id and (c.from_user_id = auth.uid() or c.to_user_id = auth.uid()))
);
create policy "msg_write" on messages for insert with check (auth.uid() = sender_id);

-- notifications
create policy "notif_read"  on notifications for select using (auth.uid() = user_id);
create policy "notif_del"   on notifications for delete using (auth.uid() = user_id);

-- presence
create policy "presence_read"  on student_presence for select using (true);
create policy "presence_write" on student_presence for insert with check (auth.uid() = user_id);
create policy "presence_upd"   on student_presence for update using (auth.uid() = user_id);
create policy "presence_del"   on student_presence for delete using (auth.uid() = user_id);

-- reports
create policy "reports_write" on reports for insert with check (auth.uid() = reporter_id);
create policy "reports_read"  on reports for select using (auth.uid() = reporter_id or is_admin());

-- ---------------------------------------------------------------------------
--  Grants (required after a clean schema rebuild so anon/authenticated work)
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

