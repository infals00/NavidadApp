-- Ajustes de seguridad que recomienda el asesor de Supabase.
-- touch_gift: search_path fijo. link_giver_to_user: solo la usa el trigger
-- de auth.users, así que nadie debe poder llamarla por la API.

alter function public.touch_gift() set search_path = '';
revoke execute on function public.link_giver_to_user() from public, anon, authenticated;
