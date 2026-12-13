import { Link } from '@tanstack/react-router';
import { Brand } from './brand';
export function PasswordScreen({reset=false}:{reset?:boolean}){return <div className="password-page"><Brand/><section className="auth-panel"><h1>{reset?'Nueva contraseña':'Recuperar contraseña'}</h1><p>Las cuentas usan usuario y contraseña. No hay recuperación por correo para estas cuentas.</p><p>Si olvidaste tu contraseña, contactá al administrador de la liga.</p><Link className="forgot" to="/auth">Volver a iniciar sesión</Link></section></div>;}
