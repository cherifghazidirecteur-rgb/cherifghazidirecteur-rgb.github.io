// Relais GLM pour l'application Équipe IA.
// Transmet les demandes de l'application à Z.ai. La clé reste dans l'application : ce relais ne la garde pas.
const ALLOWED = "https://cherifghazidirecteur-rgb.github.io";
const TARGET = "https://api.z.ai/api/paas/v4/chat/completions";

export default {
  async fetch(req) {
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    };
    if ((req.headers.get("Origin") || "") !== ALLOWED) return new Response("Accès refusé", { status: 403 });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return new Response("Méthode refusée", { status: 405, headers: cors });
    const auth = req.headers.get("Authorization") || "";
    if (!/^Bearer [A-Za-z0-9_.\-]{20,}$/.test(auth)) return new Response('{"error":{"message":"clé absente"}}', { status: 401, headers: { ...cors, "Content-Type": "application/json" } });
    const r = await fetch(TARGET, { method: "POST", headers: { "Content-Type": "application/json", "Authorization": auth }, body: await req.text() });
    return new Response(r.body, { status: r.status, headers: { ...cors, "Content-Type": r.headers.get("Content-Type") || "application/json" } });
  }
};
