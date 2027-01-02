import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = url.origin;
  const slug = (url.searchParams.get("slug") || "live").replace(/[^a-zA-Z0-9_-]/g, "");
  const rawColor = (url.searchParams.get("color") || "#4f46e5").trim();
  const color = /^#[0-9a-fA-F]{3,6}$/.test(rawColor) ? rawColor : "#4f46e5";
  const label = (url.searchParams.get("label") || "Chat with AI").slice(0, 28);
  const mode = url.searchParams.get("mode") === "voice" ? "&mode=voice" : "";
  const iframeSrc = `${origin}/bot/${slug}?embed=1${mode}`;

  const safeLabel = JSON.stringify(label);
  const safeSrc = JSON.stringify(iframeSrc);
  const safeColor = JSON.stringify(color);

  const script = `(function(){
  if (window.__scaleflowBotLoaded) return;
  window.__scaleflowBotLoaded = true;
  var src = ${safeSrc};
  var color = ${safeColor};
  var label = ${safeLabel};
  var open = false;

  var btn = document.createElement('button');
  btn.setAttribute('aria-label', label);
  btn.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:2147483000;display:flex;align-items:center;gap:8px;padding:12px 18px;border:none;border-radius:999px;background:' + color + ';color:#fff;font-family:system-ui,-apple-system,sans-serif;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 12px 30px rgba(15,23,42,0.28);transition:transform 0.15s ease;';
  btn.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:#34d399;display:inline-block;"></span>' + label;

  var box = document.createElement('div');
  box.style.cssText = 'position:fixed;right:20px;bottom:78px;z-index:2147483000;width:min(390px,calc(100vw - 24px));height:min(620px,calc(100vh - 105px));border-radius:20px;overflow:hidden;background:#fff;box-shadow:0 24px 60px rgba(15,23,42,0.3);display:none;border:1px solid #e2e8f0;';

  var frame = document.createElement('iframe');
  frame.src = src;
  frame.title = label;
  frame.allow = 'microphone; clipboard-write';
  frame.style.cssText = 'width:100%;height:100%;border:0;';
  box.appendChild(frame);

  btn.addEventListener('click', function(){
    open = !open;
    box.style.display = open ? 'block' : 'none';
    btn.innerHTML = open
      ? 'Close Chat ✕'
      : '<span style="width:8px;height:8px;border-radius:50%;background:#34d399;display:inline-block;"></span>' + label;
  });

  document.body.appendChild(box);
  document.body.appendChild(btn);
})();`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
