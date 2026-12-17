// Même moteur que l'application Android (ThreatAnalyzer.kt), porté en JavaScript. Tout reste dans le navigateur.
(function (global) {
  const urlRegex = /\b((?:https?:\/\/|www\.)[^\s<>"]+)/gi;
  const bareDomainRegex = /\b([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|net|org|info|xyz|top|online|site|click|link|live|shop|tn|fr|me|io|co|cc|tk|ml|ga|cf|gq)(?:\/[^\s]*)?)/gi;
  const ipHost = /^\d{1,3}(\.\d{1,3}){3}$/;
  const shorteners = new Set(["bit.ly","t.co","tinyurl.com","cutt.ly","is.gd","ow.ly","rb.gy","shorturl.at","t.ly","s.id","tiny.cc","rebrand.ly","goo.gl","bitly.com"]);
  const riskyTlds = new Set(["xyz","top","click","link","live","online","site","tk","ml","ga","cf","gq","cc"]);
  const urgency = ["urgent","urgence","dernière chance","dernier délai","dernier avertissement","compte bloqué","bloqué","suspendu","expire","sous 24","24h","48h","immédiatement","félicitations","vous avez gagné","gagnant","cadeau","gratuit","mabrouk","confirmez","vérifiez votre compte","عاجل","مبروك","ربحت","اربح","حسابك","إيقاف","تأكيد","darori","fissa"];
  const payment = ["carte bancaire","numéro de carte","mot de passe","code secret","code otp","otp","code reçu","virement","paiement","payez","payer","frais","recharge","wallet","d17","flouci","e-dinar","بطاقة","كلمة السر","رمز","تحويل","الدفع","ادفع"];
  const impersonation = ["banque","bank","poste","rapid-poste","rapid poste","colis","livraison","douane","orange","ooredoo","tunisie telecom","steg","sonede","cnss","cnam","attijari","biat","amen bank","stb","bna","aramex","dhl","jumia","facebook","whatsapp","netflix","paypal","البنك","البريد","طرد","الديوانة"];

  function analyze(input, isPhishingHost) {
    const text = (input || "").trim();
    if (!text) return { level: "SAFE", score: 0, title: "Aucun contenu", explanation: "Collez un lien ou un message à analyser.", actions: [], signals: [] };
    const lower = text.toLowerCase();
    const signals = [];
    let score = 0;
    let urls = [...text.matchAll(urlRegex)].map(m => m[1].replace(/[.,!)\];:]+$/, ""));
    if (urls.length === 0) urls = [...text.matchAll(bareDomainRegex)].map(m => m[1]).filter(u => !u.includes("@"));
    for (const raw of urls) {
      const normalized = /^http/i.test(raw) ? raw : "https://" + raw;
      try {
        const u = new URL(normalized);
        const host = (u.hostname || "").toLowerCase().replace(/^www\./, "");
        if (host && typeof isPhishingHost === "function" && isPhishingHost(host)) { score += 70; signals.unshift("Site signalé comme frauduleux par les listes de sécurité"); }
        if (/^http:\/\//i.test(raw)) { score += 12; signals.push("Lien non sécurisé (sans HTTPS)"); }
        if (!host) { score += 18; signals.push("Adresse du site impossible à vérifier"); }
        if (shorteners.has(host)) { score += 18; signals.push("Lien raccourci qui cache la vraie destination"); }
        if (ipHost.test(host)) { score += 25; signals.push("Adresse IP à la place d'un nom de site"); }
        if (host.includes("xn--")) { score += 20; signals.push("Nom de site déguisé avec des caractères étrangers"); }
        if ((host.match(/\./g) || []).length >= 3) { score += 8; signals.push("Nom de site inhabituellement long"); }
        if (riskyTlds.has(host.split(".").pop())) { score += 10; signals.push("Extension de site souvent utilisée par les fraudeurs"); }
        if (["login","verify","secure","update","confirm","account"].some(k => host.includes(k))) { score += 10; signals.push("Le nom du site imite une page de connexion"); }
        if (u.search.length - 1 > 120) { score += 6; signals.push("Lien très chargé en paramètres"); }
      } catch (e) { score += 20; signals.push("Lien malformé"); }
    }
    const urgencyHits = urgency.filter(w => lower.includes(w)).length;
    if (urgencyHits > 0) { score += Math.min(24, urgencyHits * 8); signals.push("Pression ou urgence pour vous faire agir vite"); }
    const paymentHits = payment.filter(w => lower.includes(w)).length;
    if (paymentHits > 0) { score += Math.min(30, paymentHits * 10); signals.push("Demande d'argent ou d'informations sensibles"); }
    if (impersonation.some(w => lower.includes(w)) && (urls.length > 0 || paymentHits > 0)) { score += 18; signals.push("Se fait passer pour une marque, une banque ou un service"); }
    if (/\b(otp|code|pin)\b/i.test(text) && paymentHits > 0) { score += 15; signals.push("Demande d'un code de sécurité"); }
    score = Math.max(0, Math.min(100, score));
    const level = score >= 60 ? "DANGER" : score >= 25 ? "WATCH" : "SAFE";
    const distinct = [...new Set(signals)];
    if (level === "DANGER") return { level, score, title: "Probable arnaque", explanation: "Plusieurs signaux d'arnaque sont réunis. Ne cliquez pas et ne donnez aucune information.", actions: ["Ne cliquez pas sur le lien", "Ne donnez jamais un code reçu par SMS", "Supprimez le message et bloquez l'expéditeur"], signals: distinct };
    if (level === "WATCH") return { level, score, title: "À vérifier", explanation: "Ce contenu présente des signaux inhabituels. Vérifiez auprès de la source officielle avant d'agir.", actions: ["Contactez l'expéditeur par un autre moyen", "Tapez vous-même l'adresse du site officiel", "Ne payez rien depuis ce message"], signals: distinct };
    return { level, score, title: "Aucun signal d'arnaque", explanation: "Aucun signal d'arnaque n'a été trouvé. Restez prudent : aucune analyse ne garantit qu'un contenu est sûr.", actions: ["Ne partagez jamais vos codes", "En cas de doute, demandez à un proche"], signals: distinct };
  }
  const EXAMPLE = "Rapid-Poste : votre colis est bloqué à la douane. Payez 2,500 DT de frais ici sous 24h : http://bit.ly/colis-tn-livraison";
  global.TursProAnalyzer = { analyze, EXAMPLE };
  if (typeof module !== "undefined") module.exports = { analyze, EXAMPLE };
})(typeof window !== "undefined" ? window : globalThis);
