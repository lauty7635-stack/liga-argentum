ALTER TABLE public.teams ADD COLUMN is_no_coach boolean NOT NULL DEFAULT false;
ALTER TABLE public.football_players ADD COLUMN not_for_sale boolean NOT NULL DEFAULT false, ADD COLUMN acquired_at timestamptz;
ALTER TABLE public.market_settings ADD COLUMN auction_minutes integer NOT NULL DEFAULT 1440 CHECK(auction_minutes>=1), ADD COLUMN increment_percent integer NOT NULL DEFAULT 5 CHECK(increment_percent>=1), ADD COLUMN extension_threshold integer NOT NULL DEFAULT 5 CHECK(extension_threshold>=0), ADD COLUMN extension_minutes integer NOT NULL DEFAULT 5 CHECK(extension_minutes>=0), ADD COLUMN release_percent integer NOT NULL DEFAULT 100 CHECK(release_percent>=0), ADD COLUMN release_cooldown_hours integer NOT NULL DEFAULT 24 CHECK(release_cooldown_hours>=0), ADD COLUMN minimum_roster integer NOT NULL DEFAULT 11 CHECK(minimum_roster>=0), ADD COLUMN release_limit integer NOT NULL DEFAULT 0 CHECK(release_limit>=0), ADD COLUMN window_number integer NOT NULL DEFAULT 0;
CREATE TABLE public.market_auctions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), player_id uuid NOT NULL REFERENCES public.football_players(id), original_team_id uuid REFERENCES public.teams(id), leader_team_id uuid NOT NULL REFERENCES public.teams(id), amount numeric NOT NULL CHECK(amount>=0 AND amount=round(amount)), increment numeric NOT NULL CHECK(increment>=1), status text NOT NULL DEFAULT 'activa' CHECK(status IN ('activa','resuelta','cancelada','revertida')), ends_at timestamptz NOT NULL, transfer_id uuid REFERENCES public.market_transfers(id), created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX auction_one_active ON public.market_auctions(player_id) WHERE status='activa';
CREATE INDEX ON public.market_auctions(status,ends_at,id); CREATE INDEX ON public.market_auctions(leader_team_id); CREATE INDEX ON public.market_auctions(original_team_id); CREATE INDEX ON public.market_auctions(transfer_id);
CREATE TABLE public.market_bids(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), auction_id uuid NOT NULL REFERENCES public.market_auctions(id), team_id uuid NOT NULL REFERENCES public.teams(id), amount numeric NOT NULL CHECK(amount>=0 AND amount=round(amount)), created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ON public.market_bids(auction_id,created_at DESC,id); CREATE INDEX ON public.market_bids(team_id);
CREATE TABLE public.market_releases(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), player_id uuid NOT NULL REFERENCES public.football_players(id), team_id uuid NOT NULL REFERENCES public.teams(id), amount numeric NOT NULL, window_number integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), reversed_at timestamptz);
CREATE INDEX ON public.market_releases(team_id,window_number); CREATE INDEX ON public.market_releases(player_id); CREATE INDEX ON public.market_releases(created_at DESC,id);
CREATE TABLE public.market_news(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), event_type text NOT NULL, title text NOT NULL CHECK(length(title) BETWEEN 1 AND 200), body text NOT NULL DEFAULT '' CHECK(length(body)<=2000), team_ids uuid[] NOT NULL DEFAULT '{}', player_info jsonb, amount numeric, pinned boolean NOT NULL DEFAULT false, deleted boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ON public.market_news(deleted,pinned DESC,created_at DESC,id); CREATE INDEX ON public.market_news(event_type); CREATE INDEX ON public.market_news USING gin(team_ids);
CREATE TABLE public.personal_notices(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE, body text NOT NULL, read_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX ON public.personal_notices(user_id,created_at DESC,id);
GRANT SELECT ON public.market_auctions,public.market_bids,public.market_releases,public.market_news,public.personal_notices TO authenticated;
GRANT ALL ON public.market_auctions,public.market_bids,public.market_releases,public.market_news,public.personal_notices TO service_role;
ALTER TABLE public.market_auctions ENABLE ROW LEVEL SECURITY; ALTER TABLE public.market_bids ENABLE ROW LEVEL SECURITY; ALTER TABLE public.market_releases ENABLE ROW LEVEL SECURITY; ALTER TABLE public.market_news ENABLE ROW LEVEL SECURITY; ALTER TABLE public.personal_notices ENABLE ROW LEVEL SECURITY;
CREATE POLICY auctions_read ON public.market_auctions FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'jugador')));
CREATE POLICY bids_read ON public.market_bids FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'jugador')));
CREATE POLICY releases_read ON public.market_releases FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')) OR (select public.has_role((select auth.uid()),'jugador')));
CREATE POLICY news_read ON public.market_news FOR SELECT TO authenticated USING (NOT deleted OR (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY notices_own ON public.personal_notices FOR SELECT TO authenticated USING(user_id=(select auth.uid()));
CREATE FUNCTION public.market_reserved(_team uuid) RETURNS numeric LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT coalesce(sum(amount),0) FROM public.market_auctions WHERE leader_team_id=_team AND status='activa' $$;
REVOKE ALL ON FUNCTION public.market_reserved(uuid) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.market_publish(_type text,_title text,_body text DEFAULT '',_teams uuid[] DEFAULT '{}',_player uuid DEFAULT NULL,_amount numeric DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.market_news(event_type,title,body,team_ids,player_info,amount) VALUES(_type,left(_title,200),left(_body,2000),array_remove(_teams,NULL),(SELECT jsonb_build_object('name',name,'position',position,'rating',rating) FROM public.football_players WHERE id=_player),_amount); END $$;
CREATE FUNCTION public.market_notice(_team uuid,_body text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ INSERT INTO public.personal_notices(user_id,body) SELECT owner_id,left(_body,500) FROM public.teams WHERE id=_team AND owner_id IS NOT NULL $$;
REVOKE ALL ON FUNCTION public.market_publish(text,text,text,uuid[],uuid,numeric),public.market_notice(uuid,text) FROM PUBLIC,anon,authenticated;
CREATE FUNCTION public.market_team_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM pg_advisory_xact_lock(610610);
 IF TG_OP='DELETE' THEN IF EXISTS(SELECT 1 FROM public.market_auctions WHERE status='activa' AND (leader_team_id=OLD.id OR original_team_id=OLD.id)) THEN RAISE EXCEPTION 'El equipo participa en una subasta activa.'; END IF; RETURN OLD; END IF;
 IF NEW.budget<public.market_reserved(NEW.id) THEN RAISE EXCEPTION 'El presupuesto no puede quedar por debajo del dinero reservado en subastas.'; END IF;
 IF TG_OP='UPDATE' AND NEW.owner_id IS DISTINCT FROM OLD.owner_id AND EXISTS(SELECT 1 FROM public.market_auctions WHERE leader_team_id=NEW.id AND status='activa') THEN RAISE EXCEPTION 'No se puede cambiar el DT mientras lidera subastas.'; END IF;
 IF NEW.is_no_coach THEN
 IF EXISTS(SELECT 1 FROM public.tournament_teams WHERE team_id=NEW.id) THEN RAISE EXCEPTION 'Quitá el equipo de los torneos antes de marcarlo Sin DT.'; END IF;
 IF EXISTS(SELECT 1 FROM public.market_auctions WHERE leader_team_id=NEW.id AND status='activa') THEN RAISE EXCEPTION 'El equipo lidera una subasta activa.'; END IF;
 NEW.owner_id:=NULL; NEW.budget:=0;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER market_team_guard BEFORE INSERT OR UPDATE OR DELETE ON public.teams FOR EACH ROW EXECUTE FUNCTION public.market_team_guard();
CREATE FUNCTION public.market_player_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 PERFORM pg_advisory_xact_lock(610610);
 IF EXISTS(SELECT 1 FROM public.market_auctions WHERE player_id=OLD.id AND status='activa') THEN RAISE EXCEPTION 'No se puede editar ni eliminar un futbolista en subasta activa.'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF NEW.team_id IS DISTINCT FROM OLD.team_id THEN NEW.acquired_at:=CASE WHEN NEW.team_id IS NULL THEN NULL ELSE clock_timestamp() END; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER market_player_guard BEFORE UPDATE OR DELETE ON public.football_players FOR EACH ROW EXECUTE FUNCTION public.market_player_guard();
CREATE FUNCTION public.market_participant_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN PERFORM pg_advisory_xact_lock(610610); IF EXISTS(SELECT 1 FROM public.teams WHERE id=NEW.team_id AND is_no_coach) THEN RAISE EXCEPTION 'Los equipos Sin DT no pueden participar en torneos.'; END IF; RETURN NEW; END $$;
CREATE TRIGGER market_participant_guard BEFORE INSERT OR UPDATE ON public.tournament_teams FOR EACH ROW EXECUTE FUNCTION public.market_participant_guard();
CREATE FUNCTION public.market_resolve_due() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.market_auctions; p public.football_players; b public.teams; tid uuid; total integer:=0;
BEGIN PERFORM pg_advisory_xact_lock(610610);
 FOR a IN SELECT * FROM public.market_auctions WHERE status='activa' AND ends_at<=clock_timestamp() ORDER BY ends_at,id LIMIT 100 FOR UPDATE LOOP
 SELECT * INTO p FROM public.football_players WHERE id=a.player_id FOR UPDATE; SELECT * INTO b FROM public.teams WHERE id=a.leader_team_id FOR UPDATE;
 IF p.id IS NULL OR p.team_id IS DISTINCT FROM a.original_team_id OR p.not_for_sale OR b.owner_id IS NULL OR b.is_no_coach OR b.budget<public.market_reserved(b.id) OR (p.team_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.teams WHERE id=p.team_id AND is_no_coach)) THEN
 UPDATE public.market_auctions SET status='cancelada' WHERE id=a.id;
 PERFORM public.market_notice(a.leader_team_id,'Subasta cancelada: '||coalesce(p.name,'Futbolista')||' ya no está disponible.');
 PERFORM public.market_publish('subasta_cancelada','Subasta cancelada: '||coalesce(p.name,'Futbolista'),'Se liberaron las reservas.',ARRAY[a.leader_team_id],a.player_id);
 ELSE
 UPDATE public.market_auctions SET status='resuelta' WHERE id=a.id;
 UPDATE public.teams SET budget=budget-a.amount WHERE id=b.id;
 UPDATE public.football_players SET team_id=b.id WHERE id=p.id;
 INSERT INTO public.market_transfers(buyer_id,seller_id,cash,items) VALUES(b.id,NULL,a.amount,jsonb_build_array(jsonb_build_object('id',p.id,'name',p.name,'from',a.original_team_id,'to',b.id,'from_name',coalesce((SELECT name FROM public.teams WHERE id=a.original_team_id),'Libre'),'to_name',b.name))) RETURNING id INTO tid;
 UPDATE public.market_auctions SET transfer_id=tid WHERE id=a.id;
 PERFORM public.market_notice(b.id,'Ganaste la subasta por '||p.name);
 PERFORM public.market_notice(l.team_id,'Perdiste la subasta por '||p.name) FROM (SELECT DISTINCT team_id FROM public.market_bids WHERE auction_id=a.id AND team_id<>b.id) l;
 END IF; total:=total+1;
 END LOOP; RETURN total; END $$;
REVOKE ALL ON FUNCTION public.market_resolve_due() FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.market_resolve_due() TO service_role;
CREATE FUNCTION public.market_auction_snapshot() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'jugador')) THEN RAISE EXCEPTION 'Necesitás ser miembro de la liga.'; END IF;
 PERFORM public.market_resolve_due(); RETURN jsonb_build_object('server_time',clock_timestamp(),'reserved',coalesce((SELECT public.market_reserved(id) FROM public.teams WHERE owner_id=auth.uid() AND NOT is_no_coach),0)); END $$;
REVOKE ALL ON FUNCTION public.market_auction_snapshot() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.market_auction_snapshot() TO authenticated;
CREATE FUNCTION public.market_auction_action(_action text,_id uuid DEFAULT NULL,_amount numeric DEFAULT 0,_config jsonb DEFAULT '{}') RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE b public.teams; p public.football_players; a public.market_auctions; r public.market_releases; cfg public.market_settings; available numeric; minimum numeric; aid uuid; previous uuid; payout numeric; extended boolean:=false;
BEGIN
 IF auth.uid() IS NULL OR NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'jugador')) THEN RAISE EXCEPTION 'Necesitás ser miembro de la liga.'; END IF;
 PERFORM pg_advisory_xact_lock(610610); PERFORM public.market_resolve_due(); SELECT * INTO cfg FROM public.market_settings WHERE id;
 IF _action='read_notices' THEN UPDATE public.personal_notices SET read_at=clock_timestamp() WHERE user_id=auth.uid() AND read_at IS NULL; RETURN 'Avisos leídos'; END IF;
 IF _action IN ('configure','cancel','reverse_auction','reverse_release') AND NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Solo el admin puede realizar esta acción.'; END IF;
 IF _action='configure' THEN
 UPDATE public.market_settings SET auction_minutes=(_config->>'auction_minutes')::integer,increment_percent=(_config->>'increment_percent')::integer,extension_threshold=(_config->>'extension_threshold')::integer,extension_minutes=(_config->>'extension_minutes')::integer,release_percent=(_config->>'release_percent')::integer,release_cooldown_hours=(_config->>'release_cooldown_hours')::integer,minimum_roster=(_config->>'minimum_roster')::integer,release_limit=(_config->>'release_limit')::integer WHERE id; RETURN 'Reglas guardadas'; END IF;
 IF _action='cancel' THEN SELECT * INTO a FROM public.market_auctions WHERE id=_id AND status='activa' FOR UPDATE; IF a.id IS NULL THEN RAISE EXCEPTION 'La subasta no está activa.'; END IF;
 UPDATE public.market_auctions SET status='cancelada' WHERE id=a.id;
 PERFORM public.market_publish('subasta_cancelada','Subasta cancelada por el admin','Reservas liberadas.',ARRAY[a.leader_team_id],a.player_id);
 RETURN 'Subasta cancelada'; END IF;
 IF _action='reverse_auction' THEN SELECT * INTO a FROM public.market_auctions WHERE id=_id AND status='resuelta'; IF a.id IS NULL THEN RAISE EXCEPTION 'La subasta no permite reversión.'; END IF;
 PERFORM public.market_action('reverse',a.transfer_id); UPDATE public.market_auctions SET status='revertida' WHERE id=a.id; RETURN 'Subasta revertida'; END IF;
 IF _action='reverse_release' THEN
 SELECT * INTO r FROM public.market_releases WHERE id=_id AND reversed_at IS NULL FOR UPDATE; SELECT * INTO p FROM public.football_players WHERE id=r.player_id FOR UPDATE; SELECT * INTO b FROM public.teams WHERE id=r.team_id FOR UPDATE;
 IF r.id IS NULL OR p.team_id IS NOT NULL OR b.is_no_coach OR b.budget-r.amount<public.market_reserved(b.id) OR EXISTS(SELECT 1 FROM public.market_auctions WHERE player_id=p.id AND status='activa') THEN RAISE EXCEPTION 'No se puede revertir: jugador no disponible o presupuesto insuficiente.'; END IF;
 UPDATE public.teams SET budget=budget-r.amount WHERE id=b.id; UPDATE public.football_players SET team_id=b.id WHERE id=p.id; UPDATE public.market_releases SET reversed_at=clock_timestamp() WHERE id=r.id;
 PERFORM public.market_publish('reversion','Liberación revertida: '||p.name,b.name||' recupera al futbolista.',ARRAY[b.id],p.id,r.amount); RETURN 'Liberación revertida'; END IF;
 SELECT * INTO b FROM public.teams WHERE owner_id=auth.uid() AND NOT is_no_coach FOR UPDATE;
 IF b.id IS NULL THEN RAISE EXCEPTION 'Necesitás un equipo con DT asignado.'; END IF;
 SELECT * INTO p FROM public.football_players WHERE id=_id FOR UPDATE; IF p.id IS NULL THEN RAISE EXCEPTION 'El futbolista no existe.'; END IF;
 IF _action='release' THEN
 IF NOT cfg.is_open THEN RAISE EXCEPTION 'Solo podés liberar con el mercado abierto.'; END IF;
 IF p.team_id IS DISTINCT FROM b.id THEN RAISE EXCEPTION 'Solo podés liberar futbolistas de tu propio equipo.'; END IF;
 IF p.acquired_at>clock_timestamp()-make_interval(hours=>cfg.release_cooldown_hours) THEN RAISE EXCEPTION 'No podés liberar: fue fichado en las últimas % horas.',cfg.release_cooldown_hours; END IF;
 IF (SELECT count(*) FROM public.football_players WHERE team_id=b.id)-1<cfg.minimum_roster THEN RAISE EXCEPTION 'El plantel debe conservar al menos % futbolistas.',cfg.minimum_roster; END IF;
 IF cfg.release_limit>0 AND (SELECT count(*) FROM public.market_releases WHERE team_id=b.id AND window_number=cfg.window_number)>=cfg.release_limit THEN RAISE EXCEPTION 'Alcanzaste el máximo de liberaciones de esta ventana.'; END IF;
 payout:=round(p.value*cfg.release_percent/100);
 UPDATE public.football_players SET team_id=NULL WHERE id=p.id; UPDATE public.teams SET budget=budget+payout WHERE id=b.id;
 INSERT INTO public.market_releases(player_id,team_id,amount,window_number) VALUES(p.id,b.id,payout,cfg.window_number);
 PERFORM public.market_publish('liberacion',b.name||' libera a '||p.name||' y recibe $'||payout,'El futbolista queda disponible para subasta.',ARRAY[b.id],p.id,payout); RETURN 'Futbolista liberado'; END IF;
 IF _action<>'bid' THEN RAISE EXCEPTION 'Acción desconocida.'; END IF;
 IF p.not_for_sale OR (p.team_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.teams WHERE id=p.team_id AND is_no_coach)) THEN RAISE EXCEPTION 'Este futbolista no está disponible para subasta.'; END IF;
 SELECT * INTO a FROM public.market_auctions WHERE player_id=p.id AND status='activa' FOR UPDATE;
 IF a.id IS NULL AND NOT cfg.is_open THEN RAISE EXCEPTION 'El mercado está cerrado: no se pueden iniciar nuevas subastas.'; END IF;
 IF a.leader_team_id=b.id THEN RAISE EXCEPTION 'Ya liderás esta subasta. No podés superar tu propia puja.'; END IF;
 minimum:=CASE WHEN a.id IS NULL THEN ceil(p.value) ELSE a.amount+a.increment END;
 available:=b.budget-public.market_reserved(b.id);
 IF _amount IS NULL OR _amount::text IN ('NaN','Infinity','-Infinity') OR _amount<>round(_amount) OR _amount<minimum THEN RAISE EXCEPTION 'La puja debe ser entera y al menos $%.',minimum; END IF;
 IF _amount>available THEN RAISE EXCEPTION 'La puja supera tu disponible ($%), descontando reservas.',available; END IF;
 IF a.id IS NULL THEN
 INSERT INTO public.market_auctions(player_id,original_team_id,leader_team_id,amount,increment,ends_at) VALUES(p.id,p.team_id,b.id,_amount,greatest(1,round(p.value*cfg.increment_percent/100)),clock_timestamp()+make_interval(mins=>cfg.auction_minutes)) RETURNING id INTO aid;
 PERFORM public.market_publish('subasta_iniciada','Comienza la subasta por '||p.name,b.name||' abre con $'||_amount,ARRAY[b.id,p.team_id],p.id,_amount);
 ELSE
 aid:=a.id; previous:=a.leader_team_id; extended:=a.ends_at<=clock_timestamp()+make_interval(mins=>cfg.extension_threshold) AND cfg.extension_minutes>0;
 UPDATE public.market_auctions SET leader_team_id=b.id,amount=_amount,ends_at=CASE WHEN extended THEN ends_at+make_interval(mins=>cfg.extension_minutes) ELSE ends_at END WHERE id=aid;
 PERFORM public.market_notice(previous,'Te superaron en la subasta por '||p.name);
 PERFORM public.market_publish('subasta_superada',b.name||' lidera la subasta por '||p.name,'Nueva puja: $'||_amount,ARRAY[b.id,previous],p.id,_amount);
 IF extended THEN PERFORM public.market_publish('subasta_extendida','Se extiende la subasta por '||p.name,'Se sumaron '||cfg.extension_minutes||' minutos.',ARRAY[b.id],p.id); END IF;
 END IF;
 INSERT INTO public.market_bids(auction_id,team_id,amount) VALUES(aid,b.id,_amount); RETURN 'Puja registrada'; END $$;
REVOKE ALL ON FUNCTION public.market_auction_action(text,uuid,numeric,jsonb) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.market_auction_action(text,uuid,numeric,jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.market_action(_action text, _id uuid DEFAULT NULL, _cash numeric DEFAULT 0, _exchange uuid[] DEFAULT '{}', _open boolean DEFAULT false) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); admin boolean:=public.has_role(uid,'admin'); b public.teams; s public.teams; p public.football_players; o public.market_offers; t public.market_transfers; items jsonb; x jsonb;
BEGIN
 IF uid IS NULL THEN RAISE EXCEPTION 'Iniciá sesión para continuar.'; END IF;
 PERFORM pg_advisory_xact_lock(610610);
 IF _action='free' THEN RAISE EXCEPTION 'Los futbolistas libres se consiguen por subasta, no por compra inmediata.'; END IF;
 IF _action='window' THEN IF NOT admin THEN RAISE EXCEPTION 'Solo el admin puede cambiar el mercado.'; END IF; UPDATE public.market_settings SET window_number=window_number+CASE WHEN _open AND NOT is_open THEN 1 ELSE 0 END,is_open=_open WHERE id; RETURN 'Ventana actualizada'; END IF;
 IF _action IN ('offer','accept','free') AND NOT (SELECT is_open FROM public.market_settings WHERE id) THEN RAISE EXCEPTION 'El mercado está cerrado.'; END IF;
 IF _action IN ('offer','free') THEN
 SELECT * INTO b FROM public.teams WHERE owner_id=uid AND NOT is_no_coach FOR UPDATE; IF b.id IS NULL THEN RAISE EXCEPTION 'Necesitás un equipo asignado.'; END IF;
 SELECT * INTO p FROM public.football_players WHERE id=_id FOR UPDATE; IF p.id IS NULL THEN RAISE EXCEPTION 'El futbolista ya no existe.'; END IF;
 IF _action='free' THEN
 IF p.team_id IS NOT NULL THEN RAISE EXCEPTION 'Este futbolista ya no está libre.'; END IF; IF b.budget<p.value THEN RAISE EXCEPTION 'No te alcanza el presupuesto.'; END IF;
 UPDATE public.teams SET budget=budget-p.value WHERE id=b.id;
 UPDATE public.football_players SET team_id=b.id WHERE id=p.id;
 INSERT INTO public.market_transfers(buyer_id,cash,items) VALUES(b.id,p.value,jsonb_build_array(jsonb_build_object('id',p.id,'name',p.name,'from',NULL,'to',b.id,'from_name','Libre','to_name',b.name))); RETURN 'Fichaje confirmado';
 END IF;
 SELECT * INTO s FROM public.teams WHERE id=p.team_id FOR UPDATE;
 IF s.id IS NULL OR s.owner_id IS NULL OR s.id=b.id OR s.is_no_coach OR p.not_for_sale THEN RAISE EXCEPTION 'Solo podés ofertar por futbolistas de otro equipo con dueño.'; END IF;
 IF _cash IS NULL OR _cash<0 OR _cash>b.budget-public.market_reserved(b.id) OR _cash::text IN ('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'El dinero debe ser positivo o cero y no superar tu presupuesto.'; END IF;
 IF _exchange IS NULL OR cardinality(_exchange)<>(SELECT count(DISTINCT v) FROM unnest(_exchange) v) OR EXISTS(SELECT 1 FROM unnest(_exchange) v WHERE NOT EXISTS(SELECT 1 FROM public.football_players WHERE id=v AND team_id=b.id)) THEN RAISE EXCEPTION 'Los futbolistas del canje deben pertenecer a tu plantel, sin repetirse.'; END IF;
 INSERT INTO public.market_offers(buyer_id,seller_id,player_id,cash,exchange_ids) VALUES(b.id,s.id,p.id,_cash,_exchange); RETURN 'Oferta enviada';
 END IF;
 IF _action='reverse' THEN
 IF NOT admin THEN RAISE EXCEPTION 'Solo el admin puede revertir.'; END IF;
 SELECT * INTO t FROM public.market_transfers WHERE id=_id FOR UPDATE; IF t.id IS NULL OR t.reversed_at IS NOT NULL THEN RAISE EXCEPTION 'El traspaso no existe o ya fue revertido.'; END IF;
 SELECT * INTO b FROM public.teams WHERE id=t.buyer_id FOR UPDATE; SELECT * INTO s FROM public.teams WHERE id=t.seller_id FOR UPDATE;
 IF s.id IS NOT NULL AND s.budget<t.cash THEN RAISE EXCEPTION 'El vendedor ya no tiene el dinero necesario para devolverlo.'; END IF;
 FOR x IN SELECT value FROM jsonb_array_elements(t.items) LOOP
 IF NOT EXISTS(SELECT 1 FROM public.football_players WHERE id=(x->>'id')::uuid AND team_id=(x->>'to')::uuid) THEN RAISE EXCEPTION 'No se puede revertir: un futbolista volvió a cambiar de equipo.'; END IF;
 END LOOP;
 UPDATE public.teams SET budget=budget+t.cash WHERE id=b.id; UPDATE public.teams SET budget=budget-t.cash WHERE id=s.id;
 FOR x IN SELECT value FROM jsonb_array_elements(t.items) LOOP UPDATE public.football_players SET team_id=(x->>'from')::uuid WHERE id=(x->>'id')::uuid; END LOOP;
 UPDATE public.market_transfers SET reversed_at=now() WHERE id=t.id; RETURN 'Traspaso revertido';
 END IF;
 SELECT * INTO o FROM public.market_offers WHERE id=_id FOR UPDATE;
 IF o.id IS NULL OR o.status<>'pendiente' THEN RAISE EXCEPTION 'La oferta ya no está pendiente.'; END IF;
 SELECT * INTO b FROM public.teams WHERE id=o.buyer_id FOR UPDATE; SELECT * INTO s FROM public.teams WHERE id=o.seller_id FOR UPDATE;
 IF _action='cancel' AND b.owner_id=uid THEN UPDATE public.market_offers SET status='cancelada' WHERE id=o.id; RETURN 'Oferta cancelada'; END IF;
 IF _action='veto' AND admin THEN UPDATE public.market_offers SET status='vetada' WHERE id=o.id; RETURN 'Oferta vetada'; END IF;
 IF _action NOT IN ('accept','reject') OR s.owner_id IS DISTINCT FROM uid THEN RAISE EXCEPTION 'No tenés permiso para esta acción.'; END IF;
 IF _action='reject' THEN UPDATE public.market_offers SET status='rechazada' WHERE id=o.id; RETURN 'Oferta rechazada'; END IF;
 SELECT * INTO p FROM public.football_players WHERE id=o.player_id FOR UPDATE;
 IF p.team_id IS DISTINCT FROM s.id OR EXISTS(SELECT 1 FROM unnest(o.exchange_ids) v WHERE NOT EXISTS(SELECT 1 FROM public.football_players WHERE id=v AND team_id=b.id)) THEN UPDATE public.market_offers SET status='cancelada' WHERE id=o.id; RETURN 'Oferta cancelada: un futbolista cambió de equipo'; END IF;
 IF b.owner_id IS NULL OR b.is_no_coach OR s.is_no_coach OR b.budget-public.market_reserved(b.id)<o.cash THEN RAISE EXCEPTION 'La oferta falló: el comprador ya no tiene presupuesto suficiente o dueño asignado.'; END IF;
 SELECT jsonb_agg(jsonb_build_object('id',f.id,'name',f.name,'from',f.team_id,'to',CASE WHEN f.id=p.id THEN b.id ELSE s.id END,'from_name',CASE WHEN f.id=p.id THEN s.name ELSE b.name END,'to_name',CASE WHEN f.id=p.id THEN b.name ELSE s.name END) ORDER BY (f.id=p.id) DESC) INTO items FROM public.football_players f WHERE f.id=p.id OR f.id=ANY(o.exchange_ids);
 UPDATE public.market_offers SET status='aceptada' WHERE id=o.id;
 UPDATE public.teams SET budget=budget-o.cash WHERE id=b.id; UPDATE public.teams SET budget=budget+o.cash WHERE id=s.id;
 UPDATE public.football_players SET team_id=CASE WHEN id=p.id THEN b.id ELSE s.id END WHERE id=p.id OR id=ANY(o.exchange_ids);
 INSERT INTO public.market_transfers(offer_id,buyer_id,seller_id,cash,items) VALUES(o.id,b.id,s.id,o.cash,items); RETURN 'Traspaso confirmado';
END $$;
CREATE FUNCTION public.market_event_trigger() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE p public.football_players; x jsonb; dest text; origin text; ids uuid[]; label text;
BEGIN
 IF TG_TABLE_NAME='market_settings' THEN
 IF NEW.is_open IS DISTINCT FROM OLD.is_open THEN PERFORM public.market_publish(CASE WHEN NEW.is_open THEN 'mercado_abierto' ELSE 'mercado_cerrado' END,CASE WHEN NEW.is_open THEN 'El mercado está abierto' ELSE 'El mercado está cerrado' END,'Las subastas activas continúan hasta su vencimiento.'); END IF;
 ELSIF TG_TABLE_NAME='market_offers' THEN
 SELECT * INTO p FROM public.football_players WHERE id=NEW.player_id;
 IF TG_OP='INSERT' THEN PERFORM public.market_notice(NEW.seller_id,'Recibiste una oferta por '||p.name);
 ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
 label:=CASE NEW.status WHEN 'aceptada' THEN 'Tu oferta fue aceptada' WHEN 'rechazada' THEN 'Tu oferta fue rechazada' WHEN 'cancelada' THEN CASE WHEN p.team_id IS NULL THEN 'Tu oferta fue cancelada porque el futbolista fue liberado' ELSE 'Tu oferta fue cancelada' END WHEN 'vetada' THEN 'Tu oferta fue vetada por el admin' ELSE NULL END;
 IF label IS NOT NULL THEN PERFORM public.market_notice(NEW.buyer_id,label||': '||p.name); IF NEW.status='cancelada' THEN PERFORM public.market_notice(NEW.seller_id,label||': '||p.name); END IF; END IF;
 END IF;
 ELSIF TG_TABLE_NAME='market_transfers' THEN
 IF TG_OP='UPDATE' THEN IF NEW.reversed_at IS DISTINCT FROM OLD.reversed_at THEN PERFORM public.market_publish('reversion','Traspaso revertido por el admin','Se devolvieron los futbolistas y el dinero.',ARRAY[NEW.buyer_id,NEW.seller_id],NULL,NEW.cash); END IF;
 ELSE
 x:=NEW.items->0; SELECT * INTO p FROM public.football_players WHERE id=(x->>'id')::uuid; dest:=x->>'to_name'; origin:=x->>'from_name';
 ids:=ARRAY(SELECT DISTINCT v FROM (SELECT (value->>'from')::uuid v FROM jsonb_array_elements(NEW.items) UNION SELECT (value->>'to')::uuid FROM jsonb_array_elements(NEW.items)) z WHERE v IS NOT NULL);
 IF NEW.offer_id IS NULL THEN label:='OFICIAL: '||dest||' se queda con '||p.name||' por $'||NEW.cash;
 ELSE label:='OFICIAL: '||p.name||' llega a '||dest||' desde '||origin||' por $'||NEW.cash; END IF;
 PERFORM public.market_publish(CASE WHEN NEW.offer_id IS NULL THEN 'subasta_cerrada' ELSE 'traspaso' END,label,coalesce((SELECT string_agg((value->>'name')||': '||(value->>'from_name')||' → '||(value->>'to_name'),'; ') FROM jsonb_array_elements(NEW.items)),''),ids,p.id,NEW.cash);
 END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER market_window_news AFTER UPDATE ON public.market_settings FOR EACH ROW EXECUTE FUNCTION public.market_event_trigger();
CREATE TRIGGER market_offer_notices AFTER INSERT OR UPDATE ON public.market_offers FOR EACH ROW EXECUTE FUNCTION public.market_event_trigger();
CREATE TRIGGER market_transfer_news AFTER INSERT OR UPDATE ON public.market_transfers FOR EACH ROW EXECUTE FUNCTION public.market_event_trigger();
CREATE FUNCTION public.market_news_action(_action text,_id uuid DEFAULT NULL,_title text DEFAULT '',_body text DEFAULT '') RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Solo el admin puede gestionar noticias.'; END IF;
 IF _action IN ('create','edit') AND (length(trim(_title)) NOT BETWEEN 1 AND 200 OR length(_body)>2000) THEN RAISE EXCEPTION 'Título de 1 a 200 caracteres y texto de hasta 2000.'; END IF;
 IF _action='create' THEN PERFORM public.market_publish('comunicado',trim(_title),_body);
 ELSIF _action='edit' THEN UPDATE public.market_news SET title=trim(_title),body=_body WHERE id=_id;
 ELSIF _action='pin' THEN UPDATE public.market_news SET pinned=NOT pinned WHERE id=_id;
 ELSIF _action='delete' THEN UPDATE public.market_news SET deleted=true WHERE id=_id;
 ELSE RAISE EXCEPTION 'Acción desconocida.'; END IF; RETURN 'Noticia actualizada'; END $$;
REVOKE ALL ON FUNCTION public.market_news_action(text,uuid,text,text) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.market_news_action(text,uuid,text,text) TO authenticated;
CREATE FUNCTION public.market_movements(_team uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE spent numeric; earned numeric; items jsonb;
BEGIN IF NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'jugador')) THEN RAISE EXCEPTION 'Necesitás ser miembro de la liga.'; END IF;
 SELECT coalesce(sum(cash) FILTER(WHERE buyer_id=_team),0),coalesce(sum(cash) FILTER(WHERE seller_id=_team),0) INTO spent,earned FROM public.market_transfers WHERE reversed_at IS NULL;
 SELECT earned+coalesce(sum(amount),0) INTO earned FROM public.market_releases WHERE team_id=_team AND reversed_at IS NULL;
 SELECT coalesce(jsonb_agg(row ORDER BY row->>'created_at' DESC),'[]') INTO items FROM (
 SELECT jsonb_build_object('id',t.id::text||':'||(v->>'id'),'name',v->>'name','type',CASE WHEN (v->>'to')::uuid=_team THEN 'Alta' ELSE 'Baja' END,'created_at',t.created_at,'reversed',t.reversed_at IS NOT NULL) row FROM public.market_transfers t CROSS JOIN LATERAL jsonb_array_elements(t.items) v WHERE (v->>'to')::uuid=_team OR (v->>'from')::uuid=_team
 UNION ALL SELECT jsonb_build_object('id',r.id,'name',p.name,'type','Liberación','created_at',r.created_at,'reversed',r.reversed_at IS NOT NULL) FROM public.market_releases r JOIN public.football_players p ON p.id=r.player_id WHERE r.team_id=_team
 ) z;
 RETURN jsonb_build_object('spent',spent,'earned',earned,'balance',earned-spent,'items',items); END $$;
REVOKE ALL ON FUNCTION public.market_movements(uuid) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.market_movements(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.market_team_guard(),public.market_player_guard(),public.market_participant_guard(),public.market_event_trigger() FROM PUBLIC,anon,authenticated;
ALTER PUBLICATION supabase_realtime ADD TABLE public.market_auctions,public.market_bids,public.market_news,public.personal_notices;
