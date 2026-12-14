"use client";
import { useCallback, useEffect, useRef, useState } from "react";


type Job = {guest_id:number; kind:string; status:string; due_at:string; delivery:string|null; subscribed:boolean; window_open:boolean; reason:string|null};
type Insights = {available:boolean;whatsapp:{configured:Record<string,boolean>;blockers:string[];jobs:Job[]}};
const time = (value:string) => new Date(value).toLocaleString();
export default function ManagementOperations() {
  const [data,setData]=useState<Insights|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const locked=useRef(false);

  const refresh=useCallback(async()=>{
    const response=await fetch("/api/management/operations",{cache:"no-store"});
    if(!response.ok) throw Error("Operations insights are temporarily unavailable.");
    setData(await response.json());
  },[]);
  useEffect(()=>{const timer=setTimeout(()=>void refresh().catch(err=>setError(err.message)),0);return()=>clearTimeout(timer);},[refresh]);
  async function action() {
    if(locked.current) return;
    locked.current=true;
    try {
      setBusy(true);setError("");
      await refresh();
    } catch(err) {setError(err instanceof Error?err.message:"Operations unavailable.");}
    finally {locked.current=false;setBusy(false);}
  }
  return <section id="service-controls" className="space-y-3 border-b border-white/20 py-4" aria-label="WhatsApp">
    <div className="bistro-panel-heading"><div><h2>WhatsApp</h2></div>
      <button type="button" className="bistro-button bistro-button-secondary" disabled={busy} onClick={()=>void action()}>{busy?"Updating…":"Refresh"}</button></div>
    {error && <p role="alert">{error}</p>}
    {data && !data.available && <p>WhatsApp status is unavailable.</p>}
    {data?.available && <>
      
      <article className="space-y-2" aria-label="WhatsApp health"><h3>Status</h3>
        <p><strong>{data.whatsapp.configured.live?"Live sending permitted by configuration":"Automatic sending is disabled or simulated"}</strong></p>
        <p className="bistro-muted">Notifications: {data.whatsapp.configured.enabled?"enabled":"disabled"} · Live mode: {data.whatsapp.configured.modeLive?"on":"off"} · Live-send permission: {data.whatsapp.configured.livePermission?"on":"off"}</p>
        {data.whatsapp.blockers.map(reason=><p key={reason} className="bistro-muted">{reason}</p>)}
        
        <div className="operations-scroll" aria-label="Recent WhatsApp notifications" tabIndex={0}>
          {data.whatsapp.jobs.length===0 ? <p>No notification jobs to display. Check subscription and a personal booking ETA first.</p> : data.whatsapp.jobs.map((job,i)=><div className="operations-entry" key={`${job.guest_id}-${job.kind}-${i}`}>
            <strong>Booking #{job.guest_id} · {job.kind.replaceAll("_"," ")}</strong>
            <p>{job.status} · Delivery: {job.delivery??"not confirmed"}</p>
            <p>Due: {time(job.due_at)} · {job.subscribed?"Subscribed":"Not subscribed / opted out"} · {job.window_open?"24-hour window open":"24-hour window closed or unverified"}</p>
            {job.reason && <p>{job.reason}</p>}
          </div>)}
        </div>
        
      </article>
    </>}
  </section>;
}
