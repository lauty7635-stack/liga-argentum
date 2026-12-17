import { describe, expect, it } from 'vitest';
import { canManage, parsePlayers, type Team } from '@/lib/league';
const team: Team={id:'a',name:'Boca',budget:100,crest_url:null,owner_id:null,created_at:'',is_no_coach:false};
describe('Reglas de Liga Argentum',()=>{
 it('solo admin puede gestionar',()=>{expect(canManage('admin')).toBe(true);expect(canManage('jugador')).toBe(false);});
 it('acepta medias 1 y 99',()=>{expect(parsePlayers('Uno,PT,1,0,\nDos,DEL,99,100,Boca',[team]).map(p=>p.rating)).toEqual([1,99]);});
 it('rechaza medias fuera de 1 a 99',()=>{for(const rating of ['0','100','50.5'])expect(()=>parsePlayers(`Uno,PT,${rating},0,`,[])).toThrow();});
 it('asigna el equipo del CSV y admite futbolistas sin equipo',()=>{expect(parsePlayers('Uno,MC,80,500,Boca\nDos,DEF,72,0,',[team]).map(p=>p.team_id)).toEqual(['a',null]);});
 it('rechaza valor negativo',()=>{expect(()=>parsePlayers('Uno,PT,75,-1,',[])).toThrow();});
 it('rechaza todo el lote si un equipo no existe',()=>{expect(()=>parsePlayers('Uno,PT,75,100,River',[team])).toThrow('no existe');});
 it('acepta encabezado y nombres con comas entre comillas',()=>{expect(parsePlayers('nombre,posición,media,valor,equipo\n"Pérez, Juan",MC,80,500,',[])[0]?.name).toBe('Pérez, Juan');});
});
