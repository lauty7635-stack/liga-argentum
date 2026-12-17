import {describe,it,expect} from 'vitest';
import {bidMinimum,bidError,releaseError,remainingTime} from '@/lib/auctions';
describe('Reglas de subastas',()=>{
 it('primera puja como mínimo valor entero',()=>{expect(bidMinimum(100,5)).toBe(100);expect(bidMinimum(100.2,5)).toBe(101);});
 it('incremento por defecto 5% redondeado y mínimo uno',()=>{expect(bidMinimum(150,5,150)).toBe(158);expect(bidMinimum(0,5,0)).toBe(1);});
 it('no superar propia puja',()=>expect(bidError(200,150,1000,true)).not.toBe(''));
 it('solo montos enteros que superan mínimo',()=>{expect(bidError(149,150,1000,false)).not.toBe('');expect(bidError(150.5,150,1000,false)).not.toBe('');expect(bidError(Infinity,150,1000,false)).not.toBe('');});
 it('reservas reducen disponible',()=>{expect(bidError(300,100,200,false)).not.toBe('');expect(bidError(200,100,200,false)).toBe('');});
 it('cuenta regresiva usa hora provista por servidor',()=>expect(remainingTime('2027-01-01T01:05:10Z',Date.parse('2027-01-01T00:00:00Z'))).toBe('1h 5m 10s'));
});
describe('Liberación',()=>{
 it('exige mercado abierto',()=>expect(releaseError(false,true,false,12,11,0,0)).not.toBe(''));
 it('solo plantel propio',()=>expect(releaseError(true,false,false,12,11,0,0)).not.toBe(''));
 it('bloquea recientes',()=>expect(releaseError(true,true,true,12,11,0,0)).not.toBe(''));
 it('conserva mínimo once',()=>{expect(releaseError(true,true,false,11,11,0,0)).not.toBe('');expect(releaseError(true,true,false,12,11,0,0)).toBe('');});
 it('cupo por apertura, cero sin límite',()=>{expect(releaseError(true,true,false,12,11,1,1)).not.toBe('');expect(releaseError(true,true,false,12,11,20,0)).toBe('');});
});
