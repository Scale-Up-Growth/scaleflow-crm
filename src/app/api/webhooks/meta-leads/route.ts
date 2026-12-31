import { NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";

const DEFAULT_VERIFY_TOKEN =
  process.env.META_VERIFY_TOKEN || "scaleflow_meta_verify_2026";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && challenge && token === DEFAULT_VERIFY_TOKEN) {
    return new Response(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json(
    { ok: false, error: "Invalid Meta webhook verify token or mode." },
    { status: 403 }
  );
}

export async function POST(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const workspaceId = searchParams.get("w") || "";
    const body = (await req.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      city?: string;
      value?: number;
      campaign?: string;
      lead_id?: string;
      workspace_id?: string;
      entry?: Array<{
        changes?: Array<{
          value?: {
            leadgen_id?: string;
            form_id?: string;
            ad_id?: string;
            full_name?: string;
            phone_number?: string;
          };
        }>;
      }>;
    };

    const targetWs = body.workspace_id || workspaceId;

    // Handle native Meta Graph Leadgen webhook OR flat Zapier/Make/Pabbly payload
    const firstMetaChange = body.entry?.[0]?.changes?.[0]?.value;
    const capturedName =
      body.name ||
      firstMetaChange?.full_name ||
      (firstMetaChange?.leadgen_id
        ? `Meta Lead #${String(firstMetaChange.leadgen_id).slice(-6)}`
        : "Meta Ad Lead");
    const capturedPhone = body.phone || firstMetaChange?.phone_number || "";
    const capturedMetaId = body.lead_id || firstMetaChange?.leadgen_id || "";
    const capturedCampaign =
      body.campaign ||
      (firstMetaChange?.form_id ? `Meta Form ${firstMetaChange.form_id}` : "Meta Lead Ads");

    let savedToCloud = false;
    const sb = getSupabaseClient();
    if (sb && targetWs && capturedPhone) {
      const { error } = await sb.rpc("submit_public_lead", {
        p_workspace_id: targetWs,
        p_name: capturedName,
        p_company: capturedCampaign,
        p_phone: capturedPhone,
        p_city: body.city || "",
        p_value: Math.max(0, Number(body.value) || 0),
        p_notes: `Captured via Meta Ads Webhook${
          capturedMetaId ? ` (Lead ID: ${capturedMetaId})` : ""
        }`,
      });
      if (!error) savedToCloud = true;
    }

    return NextResponse.json({
      ok: true,
      captured: {
        name: capturedName,
        phone: capturedPhone,
        campaign: capturedCampaign,
        metaLeadId: capturedMetaId,
        workspaceId: targetWs || null,
        savedToCloud,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Invalid webhook payload." },
      { status: 400 }
    );
  }
}
