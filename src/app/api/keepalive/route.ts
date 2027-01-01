import { createClient } from "@supabase/supabase-js";

// Free Supabase projects are paused after about a week without activity. Vercel calls this once a
// day (see vercel.json) so a break from the app doesn't switch the database off. It reads as an
// anonymous visitor, so row-level security means it can never see anyone's entries.
export const dynamic = "force-dynamic";

export async function GET() {
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } }
  );
  const { error } = await client.from("entries").select("id").limit(1);
  if (error) console.error("keepalive failed:", error.message);
  return Response.json({ ok: !error }, { status: error ? 503 : 200 });
}
