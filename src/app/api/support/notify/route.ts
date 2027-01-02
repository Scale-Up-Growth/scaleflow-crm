import { NextResponse } from "next/server";
import type { SupportTicket } from "@/lib/types";

function normalizeIndianPhone(raw: string): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      event?: "created" | "replied";
      ticket?: SupportTicket;
      brandName?: string;
      companyEmail?: string;
      companyWhatsapp?: string;
    };

    const event = body.event || "created";
    const ticket = body.ticket;
    if (!ticket) {
      return NextResponse.json({ ok: false, error: "Ticket is required" }, { status: 400 });
    }

    const brandName = (body.brandName || "ScaleFlow").trim();
    const companyEmail = (
      body.companyEmail ||
      process.env.COMPANY_SUPPORT_EMAIL ||
      "scaleupgrowthofficial@gmail.com"
    ).trim();
    const companyWa = normalizeIndianPhone(body.companyWhatsapp || "919876543210");
    const customerPhone = normalizeIndianPhone(ticket.phone || "");

    const waMessage =
      event === "created"
        ? `Namaste ${ticket.ownerName} ji,\n\nWe received your ${ticket.category} report (*#${ticket.ticketCode}*) for *${ticket.subject}*.\n\n🛡️ *24-Hour Glitch Fix Guarantee:* Our team will review, fix & reply here and on your Dashboard within 24 hours.\n\n— ${brandName} Official Support`
        : `Namaste ${ticket.ownerName} ji,\n\nUpdate on your ticket *#${ticket.ticketCode}* (${ticket.subject}):\n*Status:* ${ticket.status}\n\n*Official Reply:*\n${ticket.ownerReply}\n\nThank you for helping us improve!\n— ${brandName} Official Support`;

    const emailSubject =
      event === "created"
        ? `[${ticket.ticketCode}] Received — 24-Hour Fix Guarantee | ${brandName}`
        : `[${ticket.ticketCode}] ${ticket.status} — Official Reply | ${brandName}`;

    const emailBodyText =
      event === "created"
        ? `Namaste ${ticket.ownerName},\n\nWe received your ${ticket.category} report (#${ticket.ticketCode}): "${ticket.subject}".\n\nOur engineering team will investigate and respond within 24 hours on your Customer Dashboard, Email, and WhatsApp.\n\nDetails:\n${ticket.message}\n\n— ${brandName} Support (${companyEmail})`
        : `Namaste ${ticket.ownerName},\n\nHere is our official update on ticket #${ticket.ticketCode} ("${ticket.subject}"):\n\nStatus: ${ticket.status}\n\nReply:\n${ticket.ownerReply}\n\nYou can also view this inside your Customer Dashboard (/dashboard).\n\n— ${brandName} Support (${companyEmail})`;

    const waClickLink = customerPhone
      ? `https://wa.me/${customerPhone}?text=${encodeURIComponent(waMessage)}`
      : `https://wa.me/${companyWa}?text=${encodeURIComponent(waMessage)}`;

    const mailtoLink = `mailto:${encodeURIComponent(ticket.userEmail || companyEmail)}?subject=${encodeURIComponent(
      emailSubject
    )}&body=${encodeURIComponent(emailBodyText)}`;

    // 1. Live Automatic Email via Resend (when RESEND_API_KEY is configured)
    let emailSent = false;
    const resendKey = (process.env.RESEND_API_KEY || "").trim();
    const fromEmail = (
      process.env.COMPANY_FROM_EMAIL || `${brandName} Support <onboarding@resend.dev>`
    ).trim();

    if (resendKey && ticket.userEmail) {
      try {
        const html = `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
          <div style="font-size:12px;font-weight:700;color:#4f46e5;text-transform:uppercase;letter-spacing:0.06em;">${escapeHtml(brandName)} · 24-Hour Fix Guarantee</div>
          <h2 style="margin:8px 0 4px;color:#0f172a;font-size:18px;">Ticket #${escapeHtml(ticket.ticketCode)} — ${escapeHtml(event === "created" ? "Received" : ticket.status)}</h2>
          <p style="margin:12px 0;color:#334155;font-size:14px;line-height:1.6;white-space:pre-line;">${escapeHtml(emailBodyText)}</p>
          <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
          <p style="margin:0;color:#64748b;font-size:12px;">Official Support: ${escapeHtml(companyEmail)}</p>
        </div>`;

        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${resendKey}`,
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [ticket.userEmail],
            reply_to: companyEmail,
            subject: emailSubject,
            text: emailBodyText,
            html,
          }),
        });
        emailSent = res.ok;

        // Also alert company email on newly submitted glitch/feedback
        if (event === "created" && companyEmail && companyEmail !== ticket.userEmail) {
          void fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${resendKey}`,
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [companyEmail],
              reply_to: ticket.userEmail,
              subject: `[NEW ${ticket.category}] #${ticket.ticketCode} — ${ticket.businessName || ticket.ownerName}`,
              text: `Customer: ${ticket.ownerName} (${ticket.businessName})\nEmail: ${ticket.userEmail}\nWhatsApp: ${ticket.phone}\nProduct: ${ticket.productId}\nSubject: ${ticket.subject}\n\nMessage:\n${ticket.message}\n\nReply inside Owner Admin -> Support & Glitches.`,
            }),
          }).catch(() => undefined);
        }
      } catch {
        emailSent = false;
      }
    }

    // 2. Live Automatic WhatsApp via Meta Cloud API (when credentials are configured)
    let whatsappSent = false;
    const waToken = (process.env.WHATSAPP_CLOUD_TOKEN || "").trim();
    const waPhoneId = (process.env.WHATSAPP_PHONE_NUMBER_ID || "").trim();

    if (waToken && waPhoneId && customerPhone.length >= 11) {
      try {
        const waRes = await fetch(
          `https://graph.facebook.com/v21.0/${waPhoneId}/messages`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${waToken}`,
            },
            body: JSON.stringify({
              messaging_product: "whatsapp",
              to: customerPhone,
              type: "text",
              text: { body: waMessage },
            }),
          }
        );
        whatsappSent = waRes.ok;
      } catch {
        whatsappSent = false;
      }
    }

    return NextResponse.json({
      ok: true,
      emailSent,
      emailMode: resendKey ? "live" : "ready_for_key",
      whatsappSent,
      whatsappMode: waToken && waPhoneId ? "live" : "ready_for_key",
      waClickLink,
      mailtoLink,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "notify_failed" }, { status: 500 });
  }
}
