revoke update on public.profiles from authenticated;
grant update (display_name, country_code, timezone) on public.profiles to authenticated;

revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
