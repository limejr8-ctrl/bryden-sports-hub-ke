const API = "/api/football";
const $ = (s) => document.querySelector(s);
const page = location.pathname.split("/").pop().replace(".html", "") || "index";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function football(endpoint, params={}) {
  const q = new URLSearchParams({endpoint, ...params});
  const r = await fetch(`${API}?${q}`);
  const data = await r.json();
  if (!r.ok || data.errors && Object.keys(data.errors).length) throw new Error(data.message || JSON.stringify(data.errors) || "Football data request failed.");
  return data.response || [];
}
function fail(el,e){el.innerHTML=`<div class="error"><b>Could not load data.</b><br>${esc(e.message)}<br><span class="small">Check your Vercel deployment, API key and API-Football plan.</span></div>`;}
function fixtureCard(x){
 const h=x.teams?.home||{}, a=x.teams?.away||{}, g=x.goals||{}, st=x.fixture?.status||{};
 const live=["1H","HT","2H","ET","P","LIVE"].includes(st.short);
 const score=st.short==="NS"?"VS":`${g.home ?? 0} - ${g.away ?? 0}`;
 return `<article class="match-card"><div class="match-meta"><span>${esc(x.league?.name||"Football")} · ${esc(x.league?.country||"")}</span><span>${esc(x.fixture?.date?new Date(x.fixture.date).toLocaleString():"")}</span></div><div class="teams"><div class="team"><img src="${esc(h.logo||"")}" alt="" onerror="this.style.display='none'"><span>${esc(h.name)}</span></div><div class="score">${esc(score)}</div><div class="team away"><span>${esc(a.name)}</span><img src="${esc(a.logo||"")}" alt="" onerror="this.style.display='none'"></div></div><div class="status">${live?"● LIVE":esc(st.long||"Match")}${live&&st.elapsed!=null?" · "+st.elapsed+"'":""}</div></article>`;
}
async function loadMatches(target, liveOnly=false){
 target.innerHTML='<div class="loading">Loading match data…</div>';
 try{
  const data=await football("fixtures",liveOnly?{live:"all"}:{date:new Date().toISOString().slice(0,10)});
  target.innerHTML=data.length?data.slice(0,30).map(fixtureCard).join(""):'<div class="empty">No matches returned for this selection. Try another date or competition.</div>';
 }catch(e){fail(target,e);}
}
async function loadTable(target, league, season){
 target.innerHTML='<div class="loading">Loading standings…</div>';
 try{
  const d=await football("standings",{league,season}); const rows=d[0]?.league?.standings?.[0]||[];
  target.innerHTML=rows.length?`<div class="table-wrap"><table><thead><tr><th>#</th><th>CLUB</th><th>PLAYED</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>PTS</th></tr></thead><tbody>${rows.map(t=>`<tr><td>${t.rank}</td><td><img class="club-logo" src="${esc(t.team.logo)}" alt="" style="width:22px;height:22px;vertical-align:middle;margin-right:8px">${esc(t.team.name)}</td><td>${t.all.played}</td><td>${t.all.win}</td><td>${t.all.draw}</td><td>${t.all.lose}</td><td>${t.goalsDiff}</td><td><b>${t.points}</b></td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">No standings were returned for this league and season.</div>';
 }catch(e){fail(target,e);}
}
async function loadClubs(target,league,season){
 target.innerHTML='<div class="loading">Loading clubs…</div>';
 try{const d=await football("teams",{league,season});target.innerHTML=d.length?`<div class="club-grid">${d.map(x=>`<article class="club-card"><img src="${esc(x.team.logo)}" alt="${esc(x.team.name)}"><h3>${esc(x.team.name)}</h3><p>${esc(x.venue?.name||"Venue information unavailable")}</p><p>${esc(x.team.country||"")}</p></article>`).join("")}</div>`:'<div class="empty">No clubs found.</div>';}catch(e){fail(target,e);}
}
async function loadPlayers(target,name,league,season){
 target.innerHTML='<div class="loading">Searching player profiles…</div>';
 try{const p={league,season};if(name)p.search=name;else p.page="1";const d=await football("players",p);target.innerHTML=d.length?`<div class="player-grid">${d.map(x=>`<article class="player-card"><img src="${esc(x.player.photo)}" alt="${esc(x.player.name)}" loading="lazy" onerror="this.style.opacity='.2'"><h3>${esc(x.player.name)}</h3><p>${esc(x.statistics?.[0]?.team?.name||"")}</p><p>${esc(x.player.nationality||"")}${x.player.age?" · "+x.player.age+" years":""}</p></article>`).join("")}</div>`:'<div class="empty">No player profiles found. Try a shorter name or another league.</div>';}catch(e){fail(target,e);}
}
async function loadManagers(target,league){
 target.innerHTML='<div class="loading">Loading managers…</div>';
 try{const d=await football("coachs",{league});target.innerHTML=d.length?`<div class="player-grid">${d.map(x=>`<article class="player-card"><img src="${esc(x.photo||"")}" alt="${esc(x.name)}" loading="lazy"><h3>${esc(x.name)}</h3><p>${esc(x.nationality||"")}</p></article>`).join("")}</div>`:'<div class="empty">No manager records returned for this league.</div>';}catch(e){fail(target,e);}
}
async function loadTransfers(target,team){
 target.innerHTML='<div class="loading">Loading transfer records…</div>';
 try{const d=await football("transfers",team?{team}:{});const rows=d.flatMap(x=>(x.transfers||[]).map(t=>({player:x.player,transfer:t})));target.innerHTML=rows.length?`<div class="table-wrap"><table><thead><tr><th>PLAYER</th><th>DATE</th><th>FROM</th><th>TO</th><th>TYPE</th></tr></thead><tbody>${rows.slice(0,50).map(x=>`<tr><td>${esc(x.player.name)}</td><td>${esc(x.transfer.date)}</td><td>${esc(x.transfer.teams?.in?.name)}</td><td>${esc(x.transfer.teams?.out?.name)}</td><td>${esc(x.transfer.type)}</td></tr>`).join("")}</tbody></table></div>`:'<div class="empty">No transfer records returned. Try entering a team ID.</div>';}catch(e){fail(target,e);}
}
async function loadNews(target,q="football"){
 target.innerHTML='<div class="loading">Loading football headlines…</div>';
 try{const r=await fetch(`/api/news?q=${encodeURIComponent(q)}`);const d=await r.json();if(!r.ok)throw new Error(d.error||"News feed unavailable");target.innerHTML=d.items?.length?`<div class="news-grid">${d.items.map(n=>`<article class="news-card"><p>${esc(n.source||"Football news")} · ${esc(n.pubDate||"")}</p><h3>${esc(n.title)}</h3><a href="${esc(n.link)}" target="_blank" rel="noopener noreferrer">Read publisher story ↗</a></article>`).join("")}</div>`:'<div class="empty">No headlines found.</div>';}catch(e){fail(target,e);}
}
function setup(){
 const toggle=$(".menu-toggle"),nav=$(".nav");if(toggle&&nav)toggle.onclick=()=>nav.classList.toggle("open");
 const target=$("#page-data");
 if(page==="live"||page==="fixtures"){
  const load=()=>loadMatches(target,page==="live");
  $("#refresh")?.addEventListener("click",load);load();
 }else if(page==="leagues"||page==="statistics"){
  const load=()=>loadTable(target,$("#league-select").value,$("#season-select").value);
  $("#refresh")?.addEventListener("click",load);load();
 }else if(page==="clubs"){
  const load=()=>loadClubs(target,$("#league-select").value,$("#season-select").value);
  $("#refresh")?.addEventListener("click",load);load();
 }else if(page==="players"){
  const load=()=>loadPlayers(target,$("#player-search").value.trim(),$("#league-select").value,$("#season-select").value);
  $("#refresh")?.addEventListener("click",load);load();
 }else if(page==="managers"){
  const load=()=>loadManagers(target,$("#league-select").value);
  $("#refresh")?.addEventListener("click",load);load();
 }else if(page==="transfers"){
  const load=()=>loadTransfers(target,$("#team-id").value.trim());$("#refresh")?.addEventListener("click",load);load();
 }else if(page==="news"){
  const load=()=>loadNews(target,$("#news-search").value.trim()||"football");$("#refresh")?.addEventListener("click",load);load();
 }else if(page==="account"){
  const input=$("#favourite-club"),msg=$("#saved-message");input.value=localStorage.getItem("bshke-favourite")||"";
  $("#save-favourite").onclick=()=>{localStorage.setItem("bshke-favourite",input.value.trim());msg.textContent=input.value.trim()?`Saved: ${input.value.trim()}`:"Favourite cleared.";};
 }else if(page==="index"){
  loadMatches($("#home-live"),true);loadNews($("#home-news"),"football");
 }
}
document.addEventListener("DOMContentLoaded",setup);
