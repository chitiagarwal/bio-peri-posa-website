# Referral code setup

Apply referral_codes.sql in the same Supabase project used by quality reports before publishing the feature. Confirm the administrator UUID matches the existing quality administrator account. No codes are seeded. Existing quality report tables, policies and storage are untouched.

The administrator visits /referral-admin, signs in with their existing quality admin credentials, creates a partner name and a unique code, and can activate/deactivate codes. Customers can validate exactly one code through the RPC. They cannot list the code table or change codes. Each eligible code provides ₹15 per 100 g Moringa pack, with shipping charged separately. Retail quantity UI supports 1–10 packs; larger orders use bulk enquiry. WhatsApp drafts are editable, so staff must recheck the active code, quantity and totals before confirming payment. No commissions or order records are created automatically. Use unguessable generated codes rather than predictable names.

Acceptance tests: unauthenticated table reads and writes denied; non-admin authenticated writes denied; exact active code true and invalid or inactive false; one pack ₹285, two packs ₹570; unknown codes show no discount; deactivation invalidates the code at order time; removing the code returns regular price; WhatsApp draft reflects product subtotal, quantity, code and shipping not included.
