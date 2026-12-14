CREATE TABLE public.league_seasons (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80), created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.league_tournaments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), season_id uuid NOT NULL REFERENCES public.league_seasons(id), name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
 status text NOT NULL DEFAULT 'borrador' CHECK (status IN ('borrador','en_curso','fase_regular_finalizada','finalizado')),
 regular_format text NOT NULL DEFAULT 'solo_ida' CHECK (regular_format IN ('solo_ida','ida_vuelta')),
 win_points integer NOT NULL DEFAULT 3 CHECK(win_points>=0), draw_points integer NOT NULL DEFAULT 1 CHECK(draw_points>=0), loss_points integer NOT NULL DEFAULT 0 CHECK(loss_points>=0),
 tie_breakers text[] NOT NULL DEFAULT ARRAY['diferencia_gol','goles_favor','enfrentamiento_directo'],
 playoff_qualifiers integer NOT NULL DEFAULT 4 CHECK(playoff_qualifiers IN (4,8)), playoff_format text NOT NULL DEFAULT 'un_partido' CHECK(playoff_format IN ('un_partido','ida_vuelta')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX league_tournaments_season_idx ON public.league_tournaments(season_id,created_at);
CREATE TABLE public.tournament_teams (
 tournament_id uuid NOT NULL REFERENCES public.league_tournaments(id) ON DELETE CASCADE,
 team_id uuid NOT NULL REFERENCES public.teams(id), PRIMARY KEY(tournament_id,team_id)
);
CREATE INDEX tournament_teams_team_idx ON public.tournament_teams(team_id);
CREATE TABLE public.tournament_matches (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tournament_id uuid NOT NULL REFERENCES public.league_tournaments(id) ON DELETE CASCADE,
 round_number integer NOT NULL CHECK(round_number>0), home_team_id uuid NOT NULL REFERENCES public.teams(id), away_team_id uuid NOT NULL REFERENCES public.teams(id),
 home_goals integer CHECK(home_goals>=0), away_goals integer CHECK(away_goals>=0), status text NOT NULL DEFAULT 'pendiente' CHECK(status IN ('pendiente','jugado')),
 result_submitted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL, result_confirmed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
 scheduled_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), CHECK(home_team_id<>away_team_id),
 UNIQUE(tournament_id,home_team_id,away_team_id)
);
CREATE INDEX tournament_matches_round_idx ON public.tournament_matches(tournament_id,round_number);
CREATE INDEX tournament_matches_home_idx ON public.tournament_matches(home_team_id);
CREATE INDEX tournament_matches_away_idx ON public.tournament_matches(away_team_id);
CREATE INDEX tournament_matches_submitted_idx ON public.tournament_matches(result_submitted_by);
CREATE INDEX tournament_matches_confirmed_idx ON public.tournament_matches(result_confirmed_by);
GRANT SELECT,INSERT,UPDATE ON public.league_seasons TO authenticated;
GRANT SELECT,INSERT ON public.league_tournaments TO authenticated;
GRANT SELECT ON public.tournament_teams,public.tournament_matches TO authenticated;
GRANT UPDATE(scheduled_at) ON public.tournament_matches TO authenticated;
GRANT ALL ON public.league_seasons,public.league_tournaments,public.tournament_teams,public.tournament_matches TO service_role;
ALTER TABLE public.league_seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_tournaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY seasons_read ON public.league_seasons FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'jugador')));
CREATE POLICY seasons_insert ON public.league_seasons FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY seasons_update ON public.league_seasons FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin'))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY tournaments_read ON public.league_tournaments FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'jugador')));
CREATE POLICY tournaments_insert ON public.league_tournaments FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()),'admin')) AND status='borrador');
CREATE POLICY tournament_teams_read ON public.tournament_teams FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'jugador')));
CREATE POLICY tournament_matches_read ON public.tournament_matches FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'jugador')));
CREATE POLICY tournament_schedule_update ON public.tournament_matches FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR ((select public.has_role((select auth.uid()),'jugador')) AND (home_team_id IN (SELECT id FROM public.teams WHERE owner_id=(select auth.uid())) OR away_team_id IN (SELECT id FROM public.teams WHERE owner_id=(select auth.uid()))))) WITH CHECK ((select public.has_role((select auth.uid()),'admin')) OR ((select public.has_role((select auth.uid()),'jugador')) AND (home_team_id IN (SELECT id FROM public.teams WHERE owner_id=(select auth.uid())) OR away_team_id IN (SELECT id FROM public.teams WHERE owner_id=(select auth.uid())))));
CREATE FUNCTION public.validate_tournament_config() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF cardinality(NEW.tie_breakers)<>3 OR NOT (NEW.tie_breakers @> ARRAY['diferencia_gol','goles_favor','enfrentamiento_directo'] AND NEW.tie_breakers <@ ARRAY['diferencia_gol','goles_favor','enfrentamiento_directo']) THEN RAISE EXCEPTION 'Elegí los tres criterios de desempate sin repetirlos.'; END IF;
 IF TG_OP='UPDATE' AND OLD.status<>'borrador' AND ROW(NEW.name,NEW.season_id,NEW.regular_format,NEW.win_points,NEW.draw_points,NEW.loss_points,NEW.tie_breakers,NEW.playoff_qualifiers,NEW.playoff_format) IS DISTINCT FROM ROW(OLD.name,OLD.season_id,OLD.regular_format,OLD.win_points,OLD.draw_points,OLD.loss_points,OLD.tie_breakers,OLD.playoff_qualifiers,OLD.playoff_format) THEN RAISE EXCEPTION 'La configuración solo se puede cambiar en borrador.'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_tournament_config BEFORE INSERT OR UPDATE ON public.league_tournaments FOR EACH ROW EXECUTE FUNCTION public.validate_tournament_config();
CREATE FUNCTION public.tournament_configure(_id uuid,_config jsonb,_team_ids uuid[]) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t public.league_tournaments;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Solo el admin puede configurar torneos.'; END IF;
 SELECT * INTO t FROM public.league_tournaments WHERE id=_id FOR UPDATE;
 IF t.id IS NULL THEN RAISE EXCEPTION 'El torneo no existe.'; END IF;
 IF t.status<>'borrador' THEN RAISE EXCEPTION 'La configuración solo se puede cambiar en borrador.'; END IF;
 IF _team_ids IS NULL OR cardinality(_team_ids)<2 OR cardinality(_team_ids)>16 OR cardinality(_team_ids)<>(SELECT count(DISTINCT x) FROM unnest(_team_ids) x) OR EXISTS(SELECT 1 FROM unnest(_team_ids) x WHERE x IS NULL OR NOT EXISTS(SELECT 1 FROM public.teams WHERE id=x)) THEN RAISE EXCEPTION 'Elegí entre 2 y 16 equipos distintos de la liga.'; END IF;
 UPDATE public.league_tournaments SET name=btrim(_config->>'name'), regular_format=_config->>'regular_format', win_points=(_config->>'win_points')::integer, draw_points=(_config->>'draw_points')::integer, loss_points=(_config->>'loss_points')::integer, tie_breakers=ARRAY(SELECT jsonb_array_elements_text(_config->'tie_breakers')), playoff_qualifiers=(_config->>'playoff_qualifiers')::integer, playoff_format=_config->>'playoff_format' WHERE id=_id;
 DELETE FROM public.tournament_teams WHERE tournament_id=_id;
 INSERT INTO public.tournament_teams(tournament_id,team_id) SELECT _id,x FROM unnest(_team_ids) x;
END $$;
CREATE FUNCTION public.tournament_generate(_id uuid,_matches jsonb,_confirm boolean DEFAULT false) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE t public.league_tournaments; n integer; rounds integer; legs integer; expected integer;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Solo el admin puede generar el fixture.'; END IF;
 SELECT * INTO t FROM public.league_tournaments WHERE id=_id FOR UPDATE;
 IF t.id IS NULL THEN RAISE EXCEPTION 'El torneo no existe.'; END IF;
 IF t.status NOT IN ('borrador','en_curso') THEN RAISE EXCEPTION 'Este torneo ya no permite regenerar el fixture.'; END IF;
 IF EXISTS(SELECT 1 FROM public.tournament_matches WHERE tournament_id=_id AND (status='jugado' OR home_goals IS NOT NULL OR away_goals IS NOT NULL OR result_submitted_by IS NOT NULL OR result_confirmed_by IS NOT NULL)) THEN RAISE EXCEPTION 'No se puede regenerar: ya hay resultados cargados.'; END IF;
 IF EXISTS(SELECT 1 FROM public.tournament_matches WHERE tournament_id=_id) AND _confirm IS DISTINCT FROM true THEN RAISE EXCEPTION 'Confirmá explícitamente que querés regenerar el fixture.'; END IF;
 SELECT count(*) INTO n FROM public.tournament_teams WHERE tournament_id=_id;
 IF n<2 OR n>16 THEN RAISE EXCEPTION 'Guardá entre 2 y 16 equipos participantes antes de generar.'; END IF;
 rounds:=CASE WHEN n%2=0 THEN n-1 ELSE n END; legs:=CASE WHEN t.regular_format='ida_vuelta' THEN 2 ELSE 1 END; expected:=n*(n-1)/2*legs;
 IF _matches IS NULL OR jsonb_typeof(_matches)<>'array' OR jsonb_array_length(_matches)<>expected THEN RAISE EXCEPTION 'El fixture no tiene la cantidad correcta de partidos.'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_to_recordset(_matches) AS m(round_number integer,home_team_id uuid,away_team_id uuid) WHERE round_number IS NULL OR round_number<1 OR round_number>rounds*legs OR home_team_id IS NULL OR away_team_id IS NULL OR home_team_id=away_team_id OR NOT EXISTS(SELECT 1 FROM public.tournament_teams WHERE tournament_id=_id AND team_id=m.home_team_id) OR NOT EXISTS(SELECT 1 FROM public.tournament_teams WHERE tournament_id=_id AND team_id=m.away_team_id)) THEN RAISE EXCEPTION 'Revisá las fechas y los equipos del fixture.'; END IF;
 IF EXISTS(WITH appearances AS (SELECT round_number,home_team_id AS team_id FROM jsonb_to_recordset(_matches) AS m(round_number integer,home_team_id uuid,away_team_id uuid) UNION ALL SELECT round_number,away_team_id FROM jsonb_to_recordset(_matches) AS m(round_number integer,home_team_id uuid,away_team_id uuid)) SELECT 1 FROM appearances GROUP BY round_number,team_id HAVING count(*)>1) THEN RAISE EXCEPTION 'Un equipo no puede jugar dos veces en la misma fecha.'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_to_recordset(_matches) AS m(round_number integer,home_team_id uuid,away_team_id uuid) GROUP BY (round_number-1)/rounds,least(home_team_id,away_team_id),greatest(home_team_id,away_team_id) HAVING count(*)<>1) OR (SELECT count(*) FROM jsonb_to_recordset(_matches) AS m(round_number integer,home_team_id uuid,away_team_id uuid) WHERE round_number<=rounds)<>n*(n-1)/2 THEN RAISE EXCEPTION 'Todos los equipos deben enfrentarse una vez por rueda.'; END IF;
 IF EXISTS(WITH fixtures AS (SELECT * FROM jsonb_to_recordset(_matches) AS m(round_number integer,home_team_id uuid,away_team_id uuid)), balance AS (SELECT home_team_id AS team_id,1 AS v FROM fixtures WHERE round_number<=rounds UNION ALL SELECT away_team_id,-1 FROM fixtures WHERE round_number<=rounds) SELECT 1 FROM balance GROUP BY team_id HAVING abs(sum(v))>1) THEN RAISE EXCEPTION 'Las localías deben estar equilibradas.'; END IF;
 IF legs=2 AND EXISTS(WITH fixtures AS (SELECT * FROM jsonb_to_recordset(_matches) AS m(round_number integer,home_team_id uuid,away_team_id uuid)) SELECT 1 FROM fixtures f WHERE f.round_number<=rounds AND NOT EXISTS(SELECT 1 FROM fixtures r WHERE r.round_number=f.round_number+rounds AND r.home_team_id=f.away_team_id AND r.away_team_id=f.home_team_id)) THEN RAISE EXCEPTION 'La vuelta debe ir después de la ida con las localías invertidas.'; END IF;
 DELETE FROM public.tournament_matches WHERE tournament_id=_id;
 INSERT INTO public.tournament_matches(tournament_id,round_number,home_team_id,away_team_id) SELECT _id,round_number,home_team_id,away_team_id FROM jsonb_to_recordset(_matches) AS m(round_number integer,home_team_id uuid,away_team_id uuid);
 UPDATE public.league_tournaments SET status='en_curso' WHERE id=_id;
 RETURN expected;
END $$;
REVOKE EXECUTE ON FUNCTION public.validate_tournament_config() FROM public,anon,authenticated;
REVOKE EXECUTE ON FUNCTION public.tournament_configure(uuid,jsonb,uuid[]),public.tournament_generate(uuid,jsonb,boolean) FROM public,anon;
GRANT EXECUTE ON FUNCTION public.tournament_configure(uuid,jsonb,uuid[]),public.tournament_generate(uuid,jsonb,boolean) TO authenticated,service_role;