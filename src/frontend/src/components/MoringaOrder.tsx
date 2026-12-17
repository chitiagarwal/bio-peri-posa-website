import { useState } from "react";
import { supabase } from "../lib/supabase";
const PRICE = 300;
const DISCOUNT = 15;
const MAX_PACKS = 10;
const CODE_FORMAT = /^[A-Z0-9][A-Z0-9_-]{2,31}$/;
async function codeIsValid(code: string) {
  if (!supabase) throw new Error("Referral validation unavailable");
  if (!CODE_FORMAT.test(code)) return false;
  const { data, error } = await supabase.rpc("validate_referral_code", { submitted_code: code });
  if (error) throw error;
  return data === true;
}
export default function MoringaOrder() {
  const [quantity, setQuantity] = useState(1);
  const [input, setInput] = useState("");
  const [applied, setApplied] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const discount = applied ? DISCOUNT * quantity : 0;
  const subtotal = PRICE * quantity - discount;
  async function applyCode() {
    const code = input.trim().toUpperCase();
    if (!code) return;
    setBusy(true);
    setApplied("");
    setStatus("");
    try {
      if (await codeIsValid(code)) {
        setApplied(code);
        setInput(code);
        setStatus("Referral code applied — ₹15 off each pack.");
      } else setStatus("This referral code is invalid or inactive.");
    } catch {
      setStatus("We couldn't validate your code right now. Try again or order without a code.");
    } finally { setBusy(false); }
  }
  function resetCode() { setInput(""); setApplied(""); setStatus(""); }
  async function order() {
    if (input.trim() && !applied) {
      setStatus("Apply your referral code first, or remove it to order at the regular price.");
      return;
    }
    setBusy(true);
    try {
      if (applied && !(await codeIsValid(applied))) {
        setApplied("");
        setStatus("This code is no longer active. Remove it or apply another code before ordering.");
        return;
      }
      const message = [
        "Hello Bio Periposa, I would like to order Moringa Leaf Powder.",
        "Pack size: 100 g",
        "Quantity: " + quantity,
        "Regular price: ₹" + PRICE + " per pack",
        "Referral code: " + (applied || "None"),
        "Referral discount: ₹" + discount,
        "Product subtotal (including taxes): ₹" + subtotal,
        "Shipping charges are separate. Please confirm stock, referral eligibility, shipping and final total."
      ].join("\n");
      window.location.assign("https://wa.me/919810859162?text=" + encodeURIComponent(message));
    } catch {
      setStatus("Unable to recheck your referral code. Please try again or remove the code.");
    } finally { setBusy(false); }
  }
  return <div className="mt-6 rounded-2xl border border-[#d8e5d2] bg-white p-5 sm:p-6 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label htmlFor="moringa-quantity" className="font-semibold">Quantity (100 g packs)</label>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Decrease quantity" disabled={busy || quantity === 1} onClick={() => setQuantity(q => Math.max(1, q-1))} className="border rounded-lg w-10 h-10 text-xl disabled:opacity-40">−</button>
        <output id="moringa-quantity" aria-live="polite" className="w-8 text-center font-semibold">{quantity}</output>
        <button type="button" aria-label="Increase quantity" disabled={busy || quantity === MAX_PACKS} onClick={() => setQuantity(q => Math.min(MAX_PACKS, q+1))} className="border rounded-lg w-10 h-10 text-xl disabled:opacity-40">+</button>
      </div>
    </div>
    <div>
      <label htmlFor="referral-code" className="font-semibold">Referral code (optional)</label>
      <p className="text-sm text-[#52745b] mt-1">Get ₹15 off every pack with a valid referral code.</p>
      <form className="flex flex-wrap gap-2 mt-2" onSubmit={e => { e.preventDefault(); void applyCode(); }}>
        <input id="referral-code" autoComplete="off" maxLength={32} disabled={busy} placeholder="Enter your code" value={input} onChange={e => { setInput(e.target.value.toUpperCase()); setApplied(""); setStatus(""); }} className="min-w-0 flex-1 border border-[#b7c9b2] rounded-lg px-3 py-2" />
        <button type="submit" disabled={busy || !input.trim()} className="rounded-lg border border-[#17442f] px-4 py-2 font-semibold disabled:opacity-50">{busy ? "Checking…" : "Apply"}</button>
        {(input || applied) && <button type="button" disabled={busy} onClick={resetCode} className="text-sm underline px-2">Remove</button>}
      </form>
      {status && <p role="status" className="text-sm mt-2">{status}</p>}
    </div>
    <div className="border-t pt-4 space-y-2 text-sm">
      <div className="flex justify-between"><span>Product price</span><span>₹{PRICE * quantity}</span></div>
      {applied && <div className="flex justify-between text-[#24723a]"><span>Referral discount</span><span>−₹{discount}</span></div>}
      <div className="flex justify-between font-bold text-lg"><span>Product subtotal</span><span>₹{subtotal}</span></div>
      <p className="text-xs text-[#52745b]">Including taxes. Shipping charged separately. One referral code per order; other discounts do not stack. Final order confirmed on WhatsApp.</p>
    </div>
    <button type="button" disabled={busy} onClick={() => void order()} className="w-full bg-[#87c936] rounded-xl px-6 py-4 font-semibold disabled:opacity-60">Order on WhatsApp</button>
  </div>;
}
