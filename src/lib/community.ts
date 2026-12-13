import { queryOptions, useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
export const GENERAL='00000000-0000-0000-0000-000000000006';
export const marketOptions=()=>queryOptions({queryKey:['market'],queryFn:async()=>{const [settings,offers,transfers]=await Promise.all([supabase.from('market_settings').select('*').single(),supabase.from('market_offers').select('*').order('created_at',{ascending:false}),supabase.from('market_transfers').select('*').order('created_at',{ascending:false})]);for(const r of [settings,offers,transfers])if(r.error)throw r.error;return {open:settings.data?.is_open??false,offers:offers.data??[],transfers:transfers.data??[]};}});
export const chatOptions=()=>queryOptions({queryKey:['chat','summary'],queryFn:async()=>{const [conversations,directory,unread]=await Promise.all([supabase.from('chat_conversations').select('*').order('created_at'),supabase.rpc('chat_directory'),supabase.rpc('chat_unread')]);for(const r of [conversations,directory,unread])if(r.error)throw r.error;return {conversations:conversations.data??[],directory:directory.data??[],unread:unread.data??[]};}});
export const messagesOptions=(id:string)=>queryOptions({queryKey:['chat','messages',id],queryFn:async()=>{const {data,error}=await supabase.from('chat_messages').select('*').eq('conversation_id',id).order('created_at',{ascending:false}).limit(200);if(error)throw error;return (data??[]).reverse();}});
export type MarketArgs=Database['public']['Functions']['market_action']['Args'];
export function useMarketAction(){const qc=useQueryClient();return useMutation({mutationFn:async(args:MarketArgs)=>{const {data,error}=await supabase.rpc('market_action',args);if(error)throw error;return data;},onSuccess:async(message)=>{await Promise.all([qc.invalidateQueries({queryKey:['market']}),qc.invalidateQueries({queryKey:['league']})]);toast.success(message);},onError:(e)=>toast.error(e.message)});}
export function useChatAction(){const qc=useQueryClient();return useMutation({mutationFn:async(args:Database['public']['Functions']['chat_action']['Args'])=>{const {data,error}=await supabase.rpc('chat_action',args);if(error)throw error;return data;},onSuccess:()=>qc.invalidateQueries({queryKey:['chat']}),onError:e=>toast.error(e.message)});}
export function useChatNotifications(){const {data}=useQuery(chatOptions());const qc=useQueryClient();const ids=data?.conversations.map(c=>c.id).sort().join(',')??'';
 useEffect(()=>{if(!ids)return;let timer:ReturnType<typeof setTimeout>|undefined;const invalidate=()=>{clearTimeout(timer);timer=setTimeout(()=>{void qc.invalidateQueries({queryKey:['chat']});},80);};const channels=ids.split(',').map(id=>{let connected=false;return supabase.channel(`chat-${id}-${Math.random()}`).on('postgres_changes',{event:'INSERT',schema:'public',table:'chat_messages',filter:`conversation_id=eq.${id}`},invalidate).on('postgres_changes',{event:'UPDATE',schema:'public',table:'chat_messages',filter:`conversation_id=eq.${id}`},invalidate).subscribe(status=>{if(status==='SUBSCRIBED'){if(connected || Date.now()-(qc.getQueryState(['chat','summary'])?.dataUpdatedAt??0)>10000)invalidate();connected=true;}});});
 return()=>{clearTimeout(timer);channels.forEach(c=>{void supabase.removeChannel(c);});};},[ids,qc]);
 return data?.unread.reduce((sum,c)=>sum+Number(c.unread),0)??0;
}
export interface TransferItem {id:string;name:string;from:string|null;to:string;from_name:string;to_name:string}
export function transferItems(value:unknown):TransferItem[]{if(!Array.isArray(value))return [];return value.filter((x):x is TransferItem=>!!x&&typeof x==='object'&&'id' in x&&'name' in x&&'to' in x);}
export function validateOffer(cash:number,budget:number){if(!Number.isFinite(cash)||cash<0)return 'El dinero no puede ser negativo.';if(cash>budget)return 'La oferta supera tu presupuesto.';return '';}
export function validMessage(text:string){return text.trim().length>0&&text.trim().length<=500;}
