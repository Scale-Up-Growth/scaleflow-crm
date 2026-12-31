import crypto from "crypto";
import { NextResponse } from "next/server";

function sha256(val: string): string {
  return crypto.createHash("sha256").update(val).digest("hex");
}

function normalizePhoneForMeta(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      pixelId?: string;
      accessToken?: string;
      testEventCode?: string;
      eventName?: string;
      stage?: string;
      leadId?: string;
      metaLeadId?: string;
      name?: string;
      phone?: string;
      email?: string;
      value?: number;
      crmName?: string;
    };

    const eventName = (body.eventName || "QualifiedLead").trim();
    const normPhone = normalizePhoneForMeta(body.phone || "");
    const normEmail = (body.email || "").trim().toLowerCase();
    const hashedPhone = normPhone ? sha256(normPhone) : "";
    const hashedEmail = normEmail ? sha256(normEmail) : "";
    const hashedPhonePreview = hashedPhone ? `sha256:${hashedPhone.slice(0, 12)}…` : "none";

    const userData: Record<string, unknown> = {};
    if (hashedPhone) userData.ph = [hashedPhone];
    if (hashedEmail) userData.em = [hashedEmail];
    if (body.metaLeadId) userData.lead_id = body.metaLeadId;

    const payload: Record<string, unknown> = {
      data: [
        {
          event_name: eventName,
          event_time: Math.floor(Date.now() / 1000),
          event_id: `crm_${body.leadId || "lead"}_${eventName}_${Date.now()}`,
          action_source: "system_generated",
          user_data: userData,
          custom_data: {
            event_source: "crm",
            lead_event_source: body.crmName || "ScaleFlow CRM",
            crm_stage: body.stage || "Demo",
            currency: "INR",
            value: Math.max(0, Number(body.value) || 0),
          },
        },
      ],
    };

    if (body.testEventCode?.trim()) {
      payload.test_event_code = body.testEventCode.trim();
    }

    const pixelId = (body.pixelId || "").trim();
    const accessToken = (body.accessToken || "").trim();

    if (!pixelId || !accessToken) {
      return NextResponse.json({
        ok: true,
        mode: "sandbox",
        eventName,
        hashedPhonePreview,
        message: `Sandbox ready — hashed ${eventName} signal prepared for Meta CAPI (add Pixel ID & Access Token to send live).`,
        payloadPreview: payload,
      });
    }

    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(
      pixelId
    )}/events?access_token=${encodeURIComponent(accessToken)}`;

    const metaRes = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await metaRes.json().catch(() => ({}))) as {
      events_received?: number;
      error?: { message?: string };
    };

    if (!metaRes.ok) {
      return NextResponse.json(
        {
          ok: false,
          mode: "live",
          eventName,
          hashedPhonePreview,
          message: data.error?.message || `Meta API returned HTTP ${metaRes.status}`,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      mode: "live",
      eventName,
      hashedPhonePreview,
      eventsReceived: data.events_received ?? 1,
      message: `Sent live to Meta Dataset ${pixelId} (${data.events_received ?? 1} event received).`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        mode: "sandbox",
        message: err instanceof Error ? err.message : "Failed to prepare Meta CAPI event.",
      },
      { status: 400 }
    );
  }
}
