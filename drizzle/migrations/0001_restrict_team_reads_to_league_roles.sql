ALTER POLICY teams_read ON public.teams TO authenticated USING (
  (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  OR (select public.has_role((select auth.uid()), 'jugador'::public.app_role))
);
COMMENT ON POLICY teams_read ON public.teams IS 'League administrators and players may read all teams; authenticated accounts without a league role are denied.';