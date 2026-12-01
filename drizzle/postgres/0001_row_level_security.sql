DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_rw') THEN
    CREATE ROLE app_rw NOLOGIN NOBYPASSRLS;
  END IF;
END
$$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO app_rw;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_rw;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_rw;
--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "profiles_owner" ON "profiles" AS PERMISSIVE FOR ALL TO app_rw USING ("user_id" = (SELECT current_setting('app.user_id', true))) WITH CHECK ("user_id" = (SELECT current_setting('app.user_id', true)));
--> statement-breakpoint
ALTER TABLE "tabs" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "tabs_owner" ON "tabs" AS PERMISSIVE FOR ALL TO app_rw USING ("user_id" = (SELECT current_setting('app.user_id', true))) WITH CHECK ("user_id" = (SELECT current_setting('app.user_id', true)));
--> statement-breakpoint
ALTER TABLE "media" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "media_owner" ON "media" AS PERMISSIVE FOR ALL TO app_rw USING ("user_id" = (SELECT current_setting('app.user_id', true))) WITH CHECK ("user_id" = (SELECT current_setting('app.user_id', true)));
--> statement-breakpoint
ALTER TABLE "links" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "links_owner" ON "links" AS PERMISSIVE FOR ALL TO app_rw USING ("user_id" = (SELECT current_setting('app.user_id', true))) WITH CHECK ("user_id" = (SELECT current_setting('app.user_id', true)));
--> statement-breakpoint
ALTER TABLE "ig_connections" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "ig_connections_owner" ON "ig_connections" AS PERMISSIVE FOR ALL TO app_rw USING ("user_id" = (SELECT current_setting('app.user_id', true))) WITH CHECK ("user_id" = (SELECT current_setting('app.user_id', true)));
--> statement-breakpoint
ALTER TABLE "import_jobs" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "import_jobs_owner" ON "import_jobs" AS PERMISSIVE FOR ALL TO app_rw USING ("user_id" = (SELECT current_setting('app.user_id', true))) WITH CHECK ("user_id" = (SELECT current_setting('app.user_id', true)));
--> statement-breakpoint
CREATE POLICY "profiles_published_read" ON "profiles" AS PERMISSIVE FOR SELECT TO app_rw USING ("published");
--> statement-breakpoint
CREATE POLICY "tabs_published_read" ON "tabs" AS PERMISSIVE FOR SELECT TO app_rw USING (EXISTS (SELECT 1 FROM "profiles" p WHERE p."user_id" = "tabs"."user_id" AND p."published"));
--> statement-breakpoint
CREATE POLICY "media_published_read" ON "media" AS PERMISSIVE FOR SELECT TO app_rw USING (EXISTS (SELECT 1 FROM "profiles" p WHERE p."user_id" = "media"."user_id" AND p."published"));
--> statement-breakpoint
CREATE POLICY "links_published_read" ON "links" AS PERMISSIVE FOR SELECT TO app_rw USING (EXISTS (SELECT 1 FROM "profiles" p WHERE p."user_id" = "links"."user_id" AND p."published"));
--> statement-breakpoint
CREATE FUNCTION public.user_id_for_username(name text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p.user_id FROM public.profiles p WHERE lower(p.username) = lower(name) LIMIT 1
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.user_id_for_username(name text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.user_id_for_username(name text) TO app_rw;
--> statement-breakpoint
CREATE FUNCTION public.user_ids_for_ig_user(ig_id text)
RETURNS SETOF text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT c.user_id FROM public.ig_connections c WHERE c.ig_user_id = ig_id
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.user_ids_for_ig_user(ig_id text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.user_ids_for_ig_user(ig_id text) TO app_rw;
--> statement-breakpoint
CREATE FUNCTION public.admin_user_list(max_rows integer)
RETURNS TABLE (
  id text,
  email text,
  name text,
  role text,
  banned boolean,
  created_at timestamptz,
  username text,
  published boolean,
  subscription_status text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT u.id, u.email, u.name, u.role, u.banned, u."createdAt", p.username, p.published, p.subscription_status
  FROM public."user" u
  LEFT JOIN public.profiles p ON p.user_id = u.id
  ORDER BY u."createdAt" DESC
  LIMIT max_rows
$$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.admin_user_list(max_rows integer) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.admin_user_list(max_rows integer) TO app_rw;
