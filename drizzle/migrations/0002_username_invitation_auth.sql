ALTER TABLE public.profiles ADD COLUMN username text;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_username_format CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,20}$');
CREATE UNIQUE INDEX profiles_username_unique ON public.profiles(username);
CREATE TABLE public.league_invitation_settings (id boolean PRIMARY KEY DEFAULT true CHECK (id), code_hash bytea);
GRANT ALL ON public.league_invitation_settings TO service_role;
ALTER TABLE public.league_invitation_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.league_invitation_settings(id) VALUES(true);
CREATE FUNCTION public.liga_needs_invitation() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles); $$;
REVOKE ALL ON FUNCTION public.liga_needs_invitation() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.liga_needs_invitation() TO anon,authenticated,service_role;
CREATE FUNCTION public.liga_registration_error(_username text,_invitation text) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF _username IS NULL OR _username !~ '^[a-z0-9_]{3,20}$' THEN RETURN 'El usuario debe tener entre 3 y 20 caracteres: letras minúsculas, números y guión bajo, sin espacios.'; END IF;
IF EXISTS(SELECT 1 FROM public.profiles WHERE username=_username) THEN RETURN 'Ese usuario ya está en uso. Elegí otro.'; END IF;
IF EXISTS(SELECT 1 FROM public.user_roles) AND NOT EXISTS(SELECT 1 FROM public.league_invitation_settings WHERE id AND code_hash=sha256(convert_to(coalesce(_invitation,''),'UTF8'))) THEN RETURN 'El código de invitación no es válido. Pedíselo al administrador.'; END IF;
RETURN NULL; END; $$;
REVOKE ALL ON FUNCTION public.liga_registration_error(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.liga_registration_error(text,text) TO anon,authenticated,service_role;
CREATE FUNCTION public.liga_set_invitation(_code text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Solo el administrador puede cambiar el código.'; END IF;
IF _code IS NULL OR length(_code)<1 OR length(_code)>100 OR _code<>trim(_code) THEN RAISE EXCEPTION 'El código debe tener entre 1 y 100 caracteres, sin espacios al principio ni al final.'; END IF;
UPDATE public.league_invitation_settings SET code_hash=sha256(convert_to(_code,'UTF8')) WHERE id; END; $$;
REVOKE ALL ON FUNCTION public.liga_set_invitation(text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.liga_set_invitation(text) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.register_liga_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE username_value text; validation_error text; BEGIN
PERFORM pg_advisory_xact_lock(918273);
username_value:=NEW.raw_user_meta_data->>'username';
validation_error:=public.liga_registration_error(username_value,NEW.raw_user_meta_data->>'invitation_code');
IF validation_error IS NOT NULL THEN RAISE EXCEPTION '%',validation_error; END IF;
IF NEW.email IS DISTINCT FROM username_value||'@liga-pes6.app' THEN RAISE EXCEPTION 'Datos de registro inválidos.'; END IF;
INSERT INTO public.profiles(id,display_name,username) VALUES(NEW.id,username_value,username_value);
INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,CASE WHEN NOT EXISTS(SELECT 1 FROM public.user_roles) THEN 'admin'::public.app_role ELSE 'jugador'::public.app_role END);
RETURN NEW; END; $$;
REVOKE ALL ON FUNCTION public.register_liga_user() FROM PUBLIC,anon,authenticated;