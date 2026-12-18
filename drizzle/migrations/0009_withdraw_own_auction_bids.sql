ALTER TABLE public.market_bids ADD COLUMN withdrawn_at timestamptz;
CREATE INDEX market_bids_active_ranking ON public.market_bids(auction_id,amount DESC,created_at,id) WHERE withdrawn_at IS NULL;
CREATE OR REPLACE FUNCTION public.market_withdraw_bid(_auction uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.market_auctions; b public.teams; candidate record; picked uuid; picked_amount numeric; player_name text; changed integer;
BEGIN
 IF auth.uid() IS NULL OR NOT(public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'jugador')) THEN RAISE EXCEPTION 'Necesitás ser miembro de la liga.'; END IF;
 PERFORM pg_advisory_xact_lock(610610);
 SELECT * INTO b FROM public.teams WHERE owner_id=auth.uid() AND NOT is_no_coach FOR UPDATE;
 IF b.id IS NULL THEN RAISE EXCEPTION 'Necesitás un equipo con DT asignado.'; END IF;
 SELECT * INTO a FROM public.market_auctions WHERE id=_auction FOR UPDATE;
 IF a.id IS NULL OR a.status<>'activa' OR a.ends_at<=clock_timestamp() THEN RAISE EXCEPTION 'Solo podés retirar pujas antes del cierre de una subasta activa.'; END IF;
 UPDATE public.market_bids SET withdrawn_at=clock_timestamp() WHERE auction_id=a.id AND team_id=b.id AND withdrawn_at IS NULL;
 GET DIAGNOSTICS changed=ROW_COUNT;
 IF changed=0 THEN RAISE EXCEPTION 'No tenés pujas pendientes de retiro en esta subasta.'; END IF;
 SELECT name INTO player_name FROM public.football_players WHERE id=a.player_id;
 IF a.leader_team_id=b.id THEN
  FOR candidate IN SELECT mb.team_id,mb.amount FROM public.market_bids mb WHERE mb.auction_id=a.id AND mb.withdrawn_at IS NULL ORDER BY mb.amount DESC,mb.created_at,mb.id LOOP
   IF EXISTS(SELECT 1 FROM public.teams t WHERE t.id=candidate.team_id AND t.owner_id IS NOT NULL AND NOT t.is_no_coach AND t.budget-public.market_reserved(t.id)>=candidate.amount) THEN
    picked:=candidate.team_id; picked_amount:=candidate.amount; EXIT;
   END IF;
  END LOOP;
  IF picked IS NULL THEN
   UPDATE public.market_auctions SET status='cancelada' WHERE id=a.id;
   PERFORM public.market_publish('subasta_cancelada','Subasta cancelada: '||player_name,'No quedan pujas válidas. Se liberaron las reservas.',ARRAY[b.id],a.player_id);
  ELSE
   UPDATE public.market_auctions SET leader_team_id=picked,amount=picked_amount WHERE id=a.id;
   PERFORM public.market_notice(picked,'Ahora liderás la subasta por '||player_name||' tras el retiro de otra puja. Se reservaron $'||picked_amount||'.');
   PERFORM public.market_publish('subasta_superada','Nuevo líder en la subasta por '||player_name,'La puja anterior fue retirada. Continúa el plazo original.',ARRAY[b.id,picked],a.player_id,picked_amount);
  END IF;
 END IF;
 PERFORM public.market_notice(b.id,'Retiraste tus pujas por '||player_name||'. Ya no participan en esta subasta.');
 RETURN CASE WHEN a.leader_team_id=b.id AND picked IS NULL THEN 'Pujas retiradas; subasta cancelada y reserva liberada' ELSE 'Pujas retiradas' END;
END $$;
REVOKE ALL ON FUNCTION public.market_withdraw_bid(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.market_withdraw_bid(uuid) TO authenticated;
DO $$ DECLARE definition text; BEGIN SELECT pg_get_functiondef('public.market_resolve_due()'::regprocedure) INTO definition; definition:=replace(definition,'WHERE auction_id=a.id AND team_id<>b.id','WHERE auction_id=a.id AND team_id<>b.id AND withdrawn_at IS NULL'); EXECUTE definition; END $$;