create table if not exists waitlist_signups (
  id bigserial primary key,
  email text not null,
  name text,
  created_at timestamptz not null default now(),
  constraint waitlist_signups_email_key unique (email)
);

create index if not exists waitlist_signups_created_at_idx
  on waitlist_signups (created_at desc);
