module.exports = async function handler(req, res) {
  try {
    const query = String((req.query && req.query.q) || "football").slice(0, 100);
    const url = "https://news.google.com/rss/search?q=" + encodeURIComponent(query) + "&hl=en-KE&gl=KE&ceid=KE:en";
    const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!response.ok) return res.status(502).json({ error: "News provider unavailable." });
    const xml = await response.text();
    const blocks = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].slice(0, 12);
    const get = (block, name) => {
      const match = block.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + name + ">", "i"));
      return (match ? match[1] : "").replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
    };
    const imageFrom = block => {
      const patterns = [
        /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
        /<media:content[^>]+url=["']([^"']+)["']/i,
        /<enclosure[^>]+url=["']([^"']+)["']/i,
        /<img[^>]+src=["']([^"']+)["']/i
      ];
      for (const pattern of patterns) {
        const match = block.match(pattern);
        if (match) return match[1].replace(/&amp;/g, "&");
      }
      return "";
    };
    const items = blocks.map(entry => {
      const block = entry[1];
      const description = get(block, "description").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").slice(0, 240);
      return { title: get(block, "title"), link: get(block, "link"), pubDate: get(block, "pubDate"), source: get(block, "source"), image: imageFrom(block), summary: description };
    }).filter(item => item.title && item.link);
    // Try publisher-declared article preview images first.
    await Promise.all(items.slice(0, 8).map(async item => {
      if (item.image) return;
      try {
        const page = await fetch(item.link, { headers: { "User-Agent": "Mozilla/5.0" }, redirect: "follow", signal: AbortSignal.timeout(3500) });
        if (!page.ok) return;
        const html = (await page.text()).slice(0, 160000);
        const match = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i) ||
                      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
        if (match && match[1]) item.image = new URL(match[1].replace(/&amp;/g, "&"), page.url || item.link).href;
      } catch (_) {}
    }));
    // If publisher pages block preview extraction, use relevant Commons photography.
    await Promise.all(items.map(async item => {
      if (item.image) return;
      try {
        const terms = item.title.replace(/\s[-|–].*$/, "").slice(0, 55);
        const search = async q => {
          const endpoint = "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=" + encodeURIComponent(q) + "&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url&iiurlwidth=1000&format=json";
          const result = await fetch(endpoint, { headers: { "User-Agent": "BrydenSportsHubKE/1.0 (news thumbnail)" }, signal: AbortSignal.timeout(3500) });
          if (!result.ok) return "";
          const data = await result.json();
          const pages = Object.values((data.query && data.query.pages) || {});
          const pick = pages.find(p => p.imageinfo && p.imageinfo[0] && p.imageinfo[0].thumburl);
          return pick ? pick.imageinfo[0].thumburl : "";
        };
        item.image = await search(terms + " football") || await search("football match stadium");
      } catch (_) {}
    }));
    res.setHeader("Cache-Control", "s-maxage=900, stale-while-revalidate=1800");
    return res.status(200).json({ items });
  } catch (error) {
    return res.status(502).json({ error: "News feed temporarily unavailable." });
  }
};