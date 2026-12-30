// Vercel serverless function. Store API_FOOTBALL_KEY in Vercel Environment Variables.
module.exports = async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.API_FOOTBALL_KEY;
  if (!key) return res.status(500).json({ error: "API_FOOTBALL_KEY is not configured in Vercel." });
  const allowed = new Set(["fixtures", "leagues", "teams", "players", "players/topscorers", "players/topassists", "standings", "transfers", "coachs", "players/squads", "fixtures/statistics", "fixtures/events", "fixtures/lineups"]);
  const endpoint = String(req.query.endpoint || "");
  if (!allowed.has(endpoint)) return res.status(400).json({ error: "Unsupported API endpoint." });
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(req.query)) {
    if (name !== "endpoint" && typeof value === "string") params.set(name, value);
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const upstream = await fetch("https://v3.football.api-sports.io/" + endpoint + (params.size ? "?" + params.toString() : ""), {
      headers: { "x-apisports-key": key },
      signal: controller.signal
    });
    const body = await upstream.json();
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=120");
    return res.status(upstream.status).json(body);
  } catch (e) {
    const timedOut = e && e.name === "AbortError";
    return res.status(502).json({ error: timedOut ? "API-Football took too long to respond. Please try again." : "Could not reach API-Football." });
  } finally {
    clearTimeout(timeout);
  }
};
