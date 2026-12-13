import { useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowRight, Eye, EyeOff, ShieldCheck, Trophy, Users, UserRound, LockKeyhole } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Brand } from './brand';
import { usernameSchema, usernameEmail, passwordSchema } from '@/lib/username-auth';
import stadium from '@/assets/stadium.asset.json';
export function AuthScreen() {
 const [ready,setReady] = useState(false); const [register,setRegister] = useState(false); const [show,setShow]=useState(false); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(''); const navigate=useNavigate(); const [needsInvitation,setNeedsInvitation]=useState<boolean|null>(null);
 useEffect(()=>{supabase.rpc('liga_needs_invitation').then(({data,error})=>{if(!error)setNeedsInvitation(data);});setReady(true); supabase.auth.getUser().then(({data})=>{if(data.user) navigate({to:'/mi-equipo',replace:true});});},[navigate]);
 async function submit(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault(); setBusy(true); setMessage(''); const f=new FormData(e.currentTarget);
  try {
   const username=usernameSchema.parse(String(f.get('username')??''));
   const password=passwordSchema.parse(String(f.get('password')??''));
   const email=usernameEmail(username);
   if(register) {
    const invitation=String(f.get('invitation')??'');
    const check=await supabase.rpc('liga_registration_error',{_username:username,_invitation:invitation});
    if(check.error) throw new Error('No pudimos comprobar el registro. Intentá nuevamente.');
    if(check.data) {setMessage(check.data);return;}
    const {data,error}=await supabase.auth.signUp({email,password,options:{data:{username,invitation_code:invitation}}});
    if(error) {
     const latest=await supabase.rpc('liga_registration_error',{_username:username,_invitation:invitation});
     throw new Error(latest.data??'No se pudo crear la cuenta. Revisá los datos e intentá nuevamente.');
    }
    if(!data.session) {setMessage('No se pudo abrir la sesión. Intentá iniciar sesión con tu usuario.');return;}
   } else {
    const {error}=await supabase.auth.signInWithPassword({email,password});
    if(error) throw new Error('Usuario o contraseña incorrectos. Intentá nuevamente.');
   }
   await navigate({to:'/mi-equipo'});
  } catch(error) {setMessage(error instanceof Error && 'issues' in error ? ((error as {issues:{message:string}[]}).issues[0]?.message??'Revisá los datos.') : error instanceof Error?error.message:'No pudimos completar la solicitud.');}
  finally {setBusy(false);}
 }
 return <div className="auth-page"><header className="public-header"><Brand/><span className="edition">{'\n'}</span></header><main className="auth-main"><section className="auth-story"><div className="eyebrow"><span className="live-dot"/><span>{'\n'}</span></div><h1><span>La pasión de siempre.</span><br/><em>Tu próxima gloria.</em></h1><p>{'\u00a0La liga empieza acá.'}</p><div className="stadium-card"><img src={stadium.url} alt="Estadio de fútbol iluminado de noche" width={1672} height={940} fetchPriority="high" className="stadium-photo"/><div className="stadium-shade"/><div className="stadium-label"><span className="pill">LIGA ARGENTUM</span><h2><span>Donde cada partido</span><br/><span>se convierte en historia.</span></h2><span>{'El fútbol se vive.\u00a0'}</span></div><div className="stadium-number"><span>06</span><small>PRO EVOLUTION SOCCER</small></div></div><div className="story-features"><span><ShieldCheck/><span>Tu equipo</span></span><span><Users/><span>Tus amigos</span></span><span><Trophy/><span>Tu campeonato</span></span></div></section><section className="auth-panel"><div className="panel-top"><span className="eyebrow">BIENVENIDO A LA LIGA</span><span className="tiny-shield"><ShieldCheck size={20}/></span></div><h2>{register ? 'El primer paso a la gloria.' : 'Volvé a la cancha.'}</h2><p>{register ? 'Creá tu cuenta y sumate al campeonato.' : 'Ingresá a tu cuenta para vivir la liga.'}</p><div className="auth-tabs"><button onClick={()=>{setRegister(false);setMessage('');}} aria-pressed={!register}>Iniciar sesión</button><button onClick={()=>{setRegister(true);setMessage('');}} aria-pressed={register}>Crear cuenta</button></div><form onSubmit={submit}><label><span>Usuario</span><div className="input-icon"><UserRound size={17}/><input name="username" required maxLength={20} placeholder="tu_usuario" autoComplete="username" autoCapitalize="none" spellCheck={false} aria-describedby="username-help"/></div></label><p id="username-help">De 3 a 20 caracteres: minúsculas, números y guión bajo.</p>{register && needsInvitation===true && <label><span>Código de invitación</span><input name="invitation" required maxLength={100} autoComplete="off" placeholder="Pedíselo al administrador"/></label>}{register && needsInvitation===false && <p className="form-notice">Este primer registro será el administrador y no necesita invitación.</p>}<label><span>Contraseña</span><div className="input-icon"><LockKeyhole size={17}/><input name="password" type={show?'text':'password'} required  placeholder="Tu contraseña" autoComplete={register?'new-password':'current-password'}/><button type="button" aria-label={show?'Ocultar contraseña':'Mostrar contraseña'} onClick={()=>setShow(!show)}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>{message && <p className="form-notice" role="status">{message}</p>}<button className="primary-button submit" disabled={!ready||busy||(register&&needsInvitation===null)}><span>{busy?'Un momento…':register?'Crear mi cuenta':'Entrar a la liga'}</span><ArrowRight size={18}/></button></form><div className="auth-note"><ShieldCheck size={18}/><span>{register?'El registro es inmediato, sin verificaciones.':'Tu equipo y toda la liga, en un solo lugar.'}</span></div><div className="panel-bottom"><span>Un clásico. Una nueva forma de jugar.</span><strong><span>PES </span><b>6</b></strong></div></section></main><footer className="public-footer"><span>© {new Date().getFullYear()} Liga Argentum</span><span><span>Hecho para los que nunca dejaron de jugar.</span><span className="footer-dot"> ●</span></span></footer></div>;
}
