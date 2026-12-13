import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { invitationSchema } from '@/lib/username-auth';
export function InvitationSettings(){
 const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 async function save(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const form=e.currentTarget;setBusy(true);setMessage('');try{const parsed=invitationSchema.safeParse(String(new FormData(form).get('code')??''));if(!parsed.success){setMessage(parsed.error.issues[0]?.message??'Revisá el código.');return;}const {error}=await supabase.rpc('liga_set_invitation',{_code:parsed.data});if(error)throw error;form.reset();setMessage('Código guardado. Compartilo con tus amigos para que puedan registrarse.');}catch{setMessage('No se pudo guardar el código. Revisá tus permisos e intentá nuevamente.');}finally{setBusy(false);}}
 return <section className="content-card admin-form"><div className="card-heading"><h2>Invitaciones a la liga</h2></div><p>Definí o cambiá el código. Al cambiarlo, el anterior deja de servir. No se muestra el código guardado.</p><form onSubmit={save}><label><span>Nuevo código de invitación</span><input name="code" type="password" required maxLength={100} autoComplete="new-password"/></label><button className="primary-button" disabled={busy}><span>{busy?'Guardando…':'Guardar código'}</span></button>{message&&<p role="status" className="form-notice">{message}</p>}</form></section>;
}
