// Standings aggregator: API-Football first, football-data.org as a free fallback.
// Configure FOOTBALL_DATA_TOKEN in Vercel. Never expose this token to the browser.
const COMPETITIONS = {
  "39": "PL", "140": "PD", "78": "BL1", "135": "SA", "61": "FL1", "2": "CL"
};
module.exports = async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const league = String(req.query.league || "");
  const season = String(req.query.season || "");
  const apiKey = process.env.API_FOOTBALL_KEY;
  const fdToken = process.env.FOOTBALL_DATA_TOKEN;
  res.setHeader("Cache-Control", "s-maxage=1800, stale-while-revalidate=3600");

  // Keep the existing provider as the primary source.
  if (apiKey) {
    try {
      const u = new URL("https://v3.football.api-sports.io/standings");
      u.searchParams.set("league", league);
      if (season) u.searchParams.set("season", season);
      const r = await fetch(u, { headers: { "x-apisports-key": apiKey }, signal: AbortSignal.timeout(10000) });
      const d = await r.json();
      const rows = d?.response?.[0]?.league?.standings?.[0] || [];
      if (r.ok && rows.length) {
        d.source = "API-Football";
        return res.status(200).json(d);
      }
    } catch (_) {
      // Continue to the secondary provider.
    }
  }

  const code = COMPETITIONS[league];
  if (!fdToken || !code) {
    return res.status(200).json({ response: [], source: "none", fallbackAvailable: Boolean(fdToken), message: !fdToken ? "Add FOOTBALL_DATA_TOKEN in Vercel to enable the secondary standings provider." : "This competition is not included in the secondary provider's mapped competitions." });
  }

  try {
    // The free football-data.org tier focuses on the current season.
    // Omitting season lets the provider return its current competition season.
    const r = await fetch("https://api.football-data.org/v4/competitions/" + code + "/standings", {
      headers: { "X-Auth-Token": fdToken, "Accept": "application/json" },
      signal: AbortSignal.timeout(10000)
    });
    const d = await r.json();
    if (!r.ok) {
      const message = r.status === 403 ? "football-data.org does not include this competition or season on the current plan." :
        r.status === 429 ? "football-data.org rate limit reached. Please wait and try again." :
        "The secondary standings provider could not return this table.";
      return res.status(200).json({ response: [], source: "football-data.org", message, providerStatus: r.status });
    }
    const table = (d.standings || []).find(x => x.type === "TOTAL") || d.standings?.[0];
    const rows = (table?.table || []).map(t => ({
      rank: t.position,
      team: { name: t.team?.name || t.team?.shortName || "Unknown club", logo: t.team?.crest || "" },
      all: { played: t.playedGames ?? 0, win: t.won ?? 0, draw: t.draw ?? 0, lose: t.lost ?? 0 },
      goalsDiff: t.goalDifference ?? 0,
      points: t.points ?? 0
    }));
    return res.status(200).json({
      response: rows.length ? [{ league: { name: d.competition?.name || code, season: d.season?.startDate?.slice(0,4) || "", standings: [rows] } }] : [],
      source: "football-data.org",
      message: rows.length ? "" : "No current-season standings are available from football-data.org for this competition."
    });
  } catch (_) {
    return res.status(200).json({ response: [], source: "football-data.org", message: "Could not reach football-data.org. Please try again shortly." });
  }
};
