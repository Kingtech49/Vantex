-- Add the missing covering index for the admin audit log actor foreign key.
-- RLS remains enabled with no client policies: audit records stay inaccessible
-- to ordinary client sessions until the authorised admin access path is implemented.
create index if not exists admin_audit_logs_actor_user_idx
  on public.admin_audit_logs (actor_user_id);
