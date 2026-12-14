-- Run with the Lovable Cloud read-query tool. All checks must be true.
-- Verify the deployed policy and role membership without restricted function calls.
WITH principals AS (
 SELECT user_id, role::text AS label, true AS expected FROM public.user_roles
 UNION ALL SELECT NULL::uuid, 'signed_out', false
 UNION ALL SELECT '00000000-0000-0000-0000-000000000000'::uuid, 'no_league_role', false
), access_checks AS (
 SELECT label, expected = (
  EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = principals.user_id AND r.role = 'admin'::public.app_role)
  OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = principals.user_id AND r.role = 'jugador'::public.app_role)
 ) AS passed FROM principals
), policy_check AS (
 SELECT count(*) = 1 AND coalesce(bool_and(
  roles = ARRAY['authenticated']::name[]
  AND regexp_replace(qual, '\s+', '', 'g') =
   '((SELECThas_role((SELECTauth.uid()ASuid),''admin''::app_role)AShas_role)OR(SELECThas_role((SELECTauth.uid()ASuid),''jugador''::app_role)AShas_role))'
 ), false) AS passed
 FROM pg_policies
 WHERE schemaname = 'public' AND tablename = 'market_settings' AND cmd = 'SELECT'
)
SELECT 'role_access' AS check_name, bool_and(passed) AS passed FROM access_checks
UNION ALL SELECT 'market_settings_read_policy', passed FROM policy_check
UNION ALL SELECT 'market_settings_rls', relrowsecurity FROM pg_class
 WHERE oid = 'public.market_settings'::regclass;