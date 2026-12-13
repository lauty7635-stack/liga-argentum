-- Run with the Lovable Cloud read-query tool. All checks must be true.
-- Verify role membership underlying has_role without invoking a restricted function.
-- League roles retain cross-team reads, while missing identities/roles are denied.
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
 SELECT count(*) = 1
  AND bool_and(roles = ARRAY['authenticated']::name[]
    AND qual <> 'true'
    AND qual LIKE '%has_role%admin%'
    AND qual LIKE '%has_role%jugador%') AS passed
 FROM pg_policies
 WHERE schemaname = 'public' AND tablename = 'teams' AND cmd = 'SELECT'
)
SELECT 'role_access' AS check_name, bool_and(passed) AS passed FROM access_checks
UNION ALL SELECT 'teams_read_policy', passed FROM policy_check;
