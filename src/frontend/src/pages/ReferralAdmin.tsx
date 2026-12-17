import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
type Referral = { code: string; partner_name: string; active: boolean; created_at: string };
const ADMIN = "511e60d1-1282-483b-b634-e3172f2cef5e";
const CODE_FORMAT = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;
export default function ReferralAdmin() {
  const [user, setUser] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [partner, setPartner] = useState("");
  const [code, setCode] = useState("");
  const [records, setRecords] = useState<Referral[]>([]);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const isAdmin = user === ADMIN;
  useEffect(() => {
    document.title = "Referral Code Administration | Bio Periposa";
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({data}) => { setUser(data.session?.user.id || null); setLoading(false); });
    const {data} = supabase.auth.onAuthStateChange((_event, session) => { setUser(session?.user.id || null); setLoading(false); });
    return () => data.subscription.unsubscribe();
  }, []);
  async function refresh() {
    if (!supabase || !isAdmin) return;
    const {data, error} = await supabase.from("referral_codes").select("code,partner_name,active,created_at").order("created_at", {ascending:false});
    if (error) { setStatus("Unable to load codes. Confirm the database setup: " + error.message); return; }
    setRecords(data || []);
  }
  useEffect(() => { if (isAdmin) void refresh(); else setRecords([]); }, [isAdmin]);
  async function login(e: React.FormEvent) {
    e.preventDefault(); if (!supabase) return;
    setBusy(true); setStatus("");
    try {
      const {error} = await supabase.auth.signInWithPassword({email,password});
      if (error) setStatus(error.message);
      else setPassword("");
    } finally { setBusy(false); }
  }
  function generate() {
    const suffix = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(16).padStart(2,"0")).join("").toUpperCase();
    const prefix = partner.toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12) || "BIO";
    setCode(prefix + "-" + suffix);
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || !isAdmin) return;
    const normalized = code.trim().toUpperCase();
    if (!CODE_FORMAT.test(normalized) || !partner.trim()) { setStatus("Enter a partner name and a 3–32 character code using letters, digits, hyphens or underscores."); return; }
    setBusy(true); setStatus("");
    try {
      const {error} = await supabase.from("referral_codes").insert({code:normalized,partner_name:partner.trim(),active:true});
      if (error) { setStatus(error.code === "23505" ? "That code already exists." : error.message); return; }
      setStatus("Code created. Share it with your partner."); setPartner(""); setCode(""); await refresh();
    } finally { setBusy(false); }
  }
  async function toggle(r: Referral) {
    if (!supabase || !isAdmin) return;
    setBusy(true);
    try {
      const {data,error} = await supabase.from("referral_codes").update({active:!r.active}).eq("code",r.code).select("code");
      setStatus(error ? error.message : data?.length ? "Code status updated." : "No code was updated.");
      await refresh();
    } finally { setBusy(false); }
  }
  return <section className="min-h-[65vh] bg-brand-cream px-4 pt-32 pb-20"><div className="max-w-3xl mx-auto space-y-5">
    <h1 className="font-serif text-4xl">Referral Code Administration</h1>
    {!supabase ? <p>Database configuration is missing.</p> : loading ? <p>Checking your login…</p> : !user ?
      <form onSubmit={login} className="bg-white rounded-xl border p-6 space-y-4">
        <p>Sign in with your existing quality-report administrator account.</p>
        <label className="block">Email<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="w-full border rounded-lg p-3 mt-2"/></label>
        <label className="block">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="w-full border rounded-lg p-3 mt-2"/></label>
        <button disabled={busy} className="btn-primary">Sign in</button>
      </form> : !isAdmin ? <div><p>This account is not authorized to manage referral codes.</p><button className="underline" onClick={()=>void supabase?.auth.signOut()}>Sign out</button></div> :
      <>
        <div className="flex justify-between gap-4"><p>Each active code gives ₹15 off per 100 g Moringa pack. Shipping is separate.</p><button className="underline shrink-0" onClick={()=>void supabase?.auth.signOut()}>Sign out</button></div>
        <form onSubmit={add} className="bg-white rounded-xl border p-6 space-y-4">
          <h2 className="font-serif text-2xl">Create a partner code</h2>
          <label className="block">Partner name<input required maxLength={120} value={partner} onChange={e=>setPartner(e.target.value)} placeholder="Trainer or business name" className="w-full border rounded-lg p-3 mt-2"/></label>
          <label className="block">Referral code<input required maxLength={32} value={code} onChange={e=>setCode(e.target.value.toUpperCase())} className="w-full border rounded-lg p-3 mt-2" placeholder="Enter a unique code"/></label>
          <button type="button" disabled={busy} className="underline mr-4" onClick={generate}>Generate random code</button>
          <button disabled={busy} className="btn-primary">Create code</button>
        </form>
        <h2 className="font-serif text-2xl">Your referral codes</h2>
        {records.length === 0 && <p>No codes loaded.</p>}
        {records.map(r=><div key={r.code} className="bg-white rounded-xl border p-4 flex flex-wrap items-center justify-between gap-3">
          <div><strong className="break-all">{r.code}</strong><p>{r.partner_name}</p><p className="text-sm">{r.active?"Active":"Inactive"}</p></div>
          <div className="flex gap-4"><button type="button" className="underline" onClick={async ()=>{try{await navigator.clipboard.writeText(r.code);setStatus("Code copied.");}catch{setStatus("Copy the code shown above manually.");}}}>Copy</button><button type="button" disabled={busy} className="underline" onClick={()=>void toggle(r)}>{r.active?"Deactivate":"Activate"}</button></div>
        </div>)}
        <p className="text-sm">Verify the code and order value again when confirming a WhatsApp order. This page manages code eligibility only, not commission payments.</p>
      </>}
    {status && <p role="status" className="bg-white border rounded-lg p-4">{status}</p>}
  </div></section>;
}
