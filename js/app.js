const API="/api/football";
const $=s=>document.querySelector(s);
const page=location.pathname.split("/").pop().replace(".html","")||"index";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function football(endpoint,params={}){
 const q=new URLSearchParams({endpoint,...params});
 const r=await fetch(API+"?"+q.toString());
 const d=await r.json();
 if(!r.ok||d.errors&&Object.keys(d.errors).length)throw new Error(d.message||JSON.stringify(d.errors)||d.error||"API request failed");
 return d.response||[];
}
function fail(el,e){el.innerHTML='<div class="error"><b>Could not load data.</b><br>'+esc(e.message)+'<p class="small">Check API-Football coverage, request limits and Vercel settings.</p></div>';}
let matches=[];
function fixtureCard(x){
 const h=x.teams?.home||{},a=x.teams?.away||{},g=x.goals||{},s=x.fixture?.status||{};
 const live=["1H","HT","2H","ET","P","LIVE","BT"].includes(s.short);
 const done=["FT","AET","PEN"].includes(s.short);
 const score=s.short==="NS"||s.short==="TBD"?"VS":(g.home??0)+" - "+(g.away??0);
 return '<button type="button" class="match-card match-button" data-fixture="'+esc(x.fixture?.id)+'"><div class="match-meta"><span>'+esc(x.league?.name||"Football")+' · '+esc(x.league?.country||"")+'</span><span>'+esc(x.fixture?.date?new Date(x.fixture.date).toLocaleString():"")+'</span></div><div class="teams"><div class="team"><img src="'+esc(h.logo||"")+'" alt="" onerror="this.style.display=\'none\'"><span>'+esc(h.name)+'</span></div><div class="score">'+esc(score)+'</div><div class="team away"><span>'+esc(a.name)+'</span><img src="'+esc(a.logo||"")+'" alt="" onerror="this.style.display=\'none\'"></div></div><div class="status">'+(live?"● LIVE":done?"FULL TIME":esc(s.long||"Match"))+(live&&s.elapsed!=null?" · "+s.elapsed+"'":"")+'</div><span class="match-hint">Open match centre ↗</span></button>';
}
function renderMatches(target){
 const term=($("#search")?.value||"").trim().toLowerCase(),filter=$("#status-filter")?.value||"all";
 const list=matches.filter(x=>{
  const s=x.fixture?.status?.short||"",live=["1H","HT","2H","ET","P","LIVE","BT"].includes(s),up=["NS","TBD"].includes(s),done=["FT","AET","PEN"].includes(s);
  const text=[x.teams?.home?.name,x.teams?.away?.name,x.league?.name,x.league?.country].join(" ").toLowerCase();
  return text.includes(term)&&(filter==="all"||(filter==="live"&&live)||(filter==="upcoming"&&up)||(filter==="finished"&&done));
 });
 target.innerHTML=list.length?'<div class="match-grid">'+list.map(fixtureCard).join("")+'</div>':'<div class="empty">No matches match your search or filter. Try another team or choose All matches.</div>';
}
async function loadMatches(target,liveOnly){
 target.innerHTML='<div class="loading">Loading match data…</div>';
 try{
  matches=await football("fixtures",liveOnly?{live:"all"}:{date:new Date().toISOString().slice(0,10)});
  if(liveOnly&&!matches.length){
   target.innerHTML='<div class="loading">No live games right now — checking today’s fixtures…</div>';
   matches=await football("fixtures",{date:new Date().toISOString().slice(0,10)});
  }
  renderMatches(target);
 }catch(e){fail(target,e);}
}
function matchModal(){
 let m=$("#bsh-match-modal");
 if(!m){
  m=document.createElement("div");m.id="bsh-match-modal";m.className="match-modal";
  m.innerHTML='<div class="match-modal-backdrop" data-close="1"></div><section class="match-modal-panel" role="dialog" aria-modal="true"><button class="modal-close" data-close="1" aria-label="Close">×</button><div id="bsh-match-detail"></div></section>';
  document.body.appendChild(m);
  m.addEventListener("click",e=>{if(e.target.closest("[data-close]"))m.classList.remove("open");});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")m.classList.remove("open");});
 }
 return m;
}
async function openMatch(id){
 const m=matchModal(),box=$("#bsh-match-detail"),match=matches.find(x=>String(x.fixture?.id)===String(id));
 m.classList.add("open");box.innerHTML='<div class="loading">Loading match events, statistics and line-ups…</div>';
 try{
  const results=await Promise.allSettled([football("fixtures/events",{fixture:id}),football("fixtures/statistics",{fixture:id}),football("fixtures/lineups",{fixture:id})]);
  const events=results[0].status==="fulfilled"?results[0].value:[],stats=results[1].status==="fulfilled"?results[1].value:[],lineups=results[2].status==="fulfilled"?results[2].value:[];
  const home=match?.teams?.home?.name||"Home",away=match?.teams?.away?.name||"Away",goals=match?.goals||{};
  const ev=events.length?events.map(e=>'<div class="event-row"><b>'+esc(e.time?.elapsed??"")+'\'</b><span>'+esc(e.type)+' · '+esc(e.detail)+' — '+esc(e.player?.name||"")+'</span><small>'+esc(e.team?.name||"")+(e.assist?.name?" · Assist: "+esc(e.assist.name):"")+'</small></div>').join(""):'<p class="muted">No events are available yet.</p>';
  let statRows=[];
  if(stats.length&&stats[0].statistics)statRows=stats[0].statistics.map((s,i)=>'<tr><td>'+esc(s.value??"—")+'</td><td>'+esc(s.type)+'</td><td>'+esc(stats[1]?.statistics?.[i]?.value??"—")+'</td></tr>');
  const stat=statRows.length?'<div class="table-wrap"><table><thead><tr><th>'+esc(home)+'</th><th>STATISTIC</th><th>'+esc(away)+'</th></tr></thead><tbody>'+statRows.join("")+'</tbody></table></div>':'<p class="muted">Match statistics are not available.</p>';
  const lu=lineups.length?'<div class="lineup-grid">'+lineups.map(t=>'<div class="lineup-card"><h3>'+esc(t.team?.name)+' · '+esc(t.formation||"")+'</h3><b>Starting XI</b>'+(((t.startXI||[]).map(p=>'<p>'+esc(p.player?.number)+' · '+esc(p.player?.name)+'</p>').join(""))||'<p>Not published</p>')+'<b>Substitutes</b>'+((t.substitutes||[]).map(p=>'<p>'+esc(p.player?.number)+' · '+esc(p.player?.name)+'</p>').join(""))+'</div>').join("")+'</div>':'<p class="muted">Line-ups have not been published yet.</p>';
  box.innerHTML='<p class="eyebrow">BRYDEN SPORTS HUB KE / MATCH CENTRE</p><h2>'+esc(home)+' '+esc(goals.home??"—")+' - '+esc(goals.away??"—")+' '+esc(away)+'</h2><p class="muted">'+esc(match?.league?.name||"")+' · '+esc(match?.fixture?.status?.long||"")+'</p><nav class="detail-tabs"><a href="#bsh-events">Events</a><a href="#bsh-stats">Statistics</a><a href="#bsh-lineups">Line-ups</a></nav><h3 id="bsh-events">Goals & match events</h3>'+ev+'<h3 id="bsh-stats">Match statistics</h3>'+stat+'<h3 id="bsh-lineups">Line-ups</h3>'+lu;
 }catch(e){box.innerHTML='<div class="error">Match detail request failed: '+esc(e.message)+'</div>';}
}
async function loadTable(target,league,season){
 target.innerHTML='<div class="loading">Loading league standings…</div>';
 try{
  const r=await fetch("/api/standings?league="+encodeURIComponent(league)+"&season="+encodeURIComponent(season));
  const d=await r.json();
  if(!r.ok)throw new Error(d.error||"Standings request failed");
  const rows=d.response?.[0]?.league?.standings?.[0]||[];
  const actualSeason=d.response?.[0]?.league?.season||season;
  const source=d.source||"football data";
  const note=source==="football-data.org"?' · Data provided by football-data.org':" · Data provided by API-Football";
  const warning=d.message?'<p class="muted">'+esc(d.message)+'</p>':"";
  target.innerHTML=rows.length?'<p class="muted">'+esc(d.response[0].league.name)+' · '+esc(actualSeason)+' season'+esc(note)+'</p><div class="table-wrap"><table><thead><tr><th>#</th><th>CLUB</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>PTS</th></tr></thead><tbody>'+rows.map(t=>'<tr><td>'+t.rank+'</td><td>'+(t.team.logo?'<img class="club-logo" src="'+esc(t.team.logo)+'" alt="" style="width:22px;height:22px;vertical-align:middle;margin-right:8px">':"")+esc(t.team.name)+'</td><td>'+t.all.played+'</td><td>'+t.all.win+'</td><td>'+t.all.draw+'</td><td>'+t.all.lose+'</td><td>'+t.goalsDiff+'</td><td><b>'+t.points+'</b></td></tr>').join("")+'</tbody></table></div>':warning+'<div class="empty">No standings are available from either connected provider for this selection. The free secondary provider may only cover the current season.</div>';
 }catch(e){fail(target,e);}
}
async function loadClubs(target,league,season){
 target.innerHTML='<div class="loading">Loading clubs…</div>';
 try{const d=await football("teams",{league,season});target.innerHTML=d.length?'<div class="club-grid">'+d.map(x=>'<article class="club-card"><img src="'+esc(x.team.logo)+'" alt=""><h3>'+esc(x.team.name)+'</h3><p>'+esc(x.venue?.name||"Venue unavailable")+'</p><p>'+esc(x.team.country||"")+'</p></article>').join("")+'</div>':'<div class="empty">No clubs found.</div>';}catch(e){fail(target,e);}
}
async function loadPlayers(target,name,league,season){
 target.innerHTML='<div class="loading">Loading players…</div>';
 try{const p={league,season};if(name)p.search=name;else p.page="1";const d=await football("players",p);target.innerHTML=d.length?'<div class="player-grid">'+d.map(x=>'<article class="player-card"><img src="'+esc(x.player.photo)+'" alt="'+esc(x.player.name)+'" loading="lazy"><h3>'+esc(x.player.name)+'</h3><p>'+esc(x.statistics?.[0]?.team?.name||"")+'</p><p>'+esc(x.player.nationality||"")+'</p></article>').join("")+'</div>':'<div class="empty">No players found. Try another name.</div>';}catch(e){fail(target,e);}
}
async function loadManagers(target,league){
 target.innerHTML='<div class="loading">Loading managers…</div>';
 try{const d=await football("coachs",{league});target.innerHTML=d.length?'<div class="player-grid">'+d.map(x=>'<article class="player-card"><img src="'+esc(x.photo||"")+'" alt=""><h3>'+esc(x.name)+'</h3><p>'+esc(x.nationality||"")+'</p></article>').join("")+'</div>':'<div class="empty">No manager records found.</div>';}catch(e){fail(target,e);}
}
async function searchTransferTeams(results,target,query){
 if(!query.trim()){results.innerHTML="";return;}
 results.innerHTML='<div class="loading">Searching clubs…</div>';
 try{const d=await football("teams",{search:query.trim()});results.innerHTML=d.length?d.slice(0,12).map(x=>'<button type="button" class="club-result" data-team="'+x.team.id+'" data-name="'+esc(x.team.name)+'"><img src="'+esc(x.team.logo)+'" alt=""><span><b>'+esc(x.team.name)+'</b><small>'+esc(x.team.country||"")+'</small></span><span>View transfers ↗</span></button>').join(""):'<p class="muted">No clubs found. Try another spelling.</p>';}catch(e){fail(results,e);}
}
async function loadTransfers(target,team){
 target.innerHTML='<div class="loading">Loading transfer records…</div>';
 try{const d=await football("transfers",{team}),rows=d.flatMap(x=>(x.transfers||[]).map(t=>({player:x.player,transfer:t})));target.innerHTML=rows.length?'<div class="table-wrap"><table><thead><tr><th>PLAYER</th><th>DATE</th><th>FROM</th><th>TO</th><th>TYPE</th></tr></thead><tbody>'+rows.slice(0,60).map(x=>'<tr><td>'+esc(x.player.name)+'</td><td>'+esc(x.transfer.date)+'</td><td>'+esc(x.transfer.teams?.out?.name)+'</td><td>'+esc(x.transfer.teams?.in?.name)+'</td><td>'+esc(x.transfer.type)+'</td></tr>').join("")+'</tbody></table></div>':'<div class="empty">No transfer records returned for this club. Coverage depends on API-Football data and plan.</div>';}catch(e){fail(target,e);}
}
async function loadNews(target,q){
 target.innerHTML='<div class="loading">Loading the latest football headlines…</div>';
 try{
  const r=await fetch("/api/news?q="+encodeURIComponent(q||"football")),d=await r.json();
  if(!r.ok)throw new Error(d.error||"News unavailable");
  const items=(d.items||[]).filter(n=>n.title&&n.link);
  if(!items.length){target.innerHTML='<div class="empty">No headlines found. Try another search.</div>';return;}
  const lead=items[0],rest=items.slice(1);
  const story=n=>'<article class="bsh-story-card">'+(n.image?'<a class="bsh-story-image" href="'+esc(n.link)+'" target="_blank" rel="noopener noreferrer"><img src="'+esc(n.image)+'" alt="" loading="lazy" onerror="this.parentElement.style.display=\'none\'"></a>':'')+'<div class="bsh-story-copy"><p class="bsh-story-source">'+esc(n.source||"Football publisher")+' <span>·</span> '+esc(n.pubDate||"")+'</p><h3><a href="'+esc(n.link)+'" target="_blank" rel="noopener noreferrer">'+esc(n.title)+'</a></h3><a class="bsh-read-link" href="'+esc(n.link)+'" target="_blank" rel="noopener noreferrer">READ FULL STORY ↗</a></div></article>';
  target.innerHTML='<div class="bsh-news-layout"><section class="bsh-lead-story"><div class="bsh-news-label"><span class="bsh-live-dot"></span> TOP FOOTBALL STORY</div>'+story(lead)+'</section><section class="bsh-more-stories"><div class="bsh-news-label">LATEST HEADLINES <span>· '+rest.length+' STORIES</span></div><div class="bsh-news-list">'+rest.map(story).join("")+'</div></section></div><p class="bsh-news-credit">Headlines and links are provided by Google News RSS and the original publishers. Select a story to read it on its publisher’s website.</p>';
 }catch(e){fail(target,e);}
}
function setup(){
 document.addEventListener("click",e=>{const b=e.target.closest("[data-fixture]");if(b)openMatch(b.dataset.fixture);});
 const toggle=$(".menu-toggle"),nav=$(".nav");if(toggle&&nav)toggle.onclick=()=>{const open=nav.classList.toggle("open");toggle.setAttribute("aria-expanded",String(open));};
 const target=$("#page-data");
 if(page==="live"||page==="fixtures"){
  const load=()=>loadMatches(target,page==="live");
  $("#refresh")?.addEventListener("click",load);
  $("#search")?.addEventListener("input",()=>renderMatches(target));
  $("#status-filter")?.addEventListener("change",()=>renderMatches(target));
  load();
 }else if(page==="leagues"||page==="statistics"){
  const load=()=>loadTable(target,$("#league-select").value,$("#season-select").value);
  $("#refresh")?.addEventListener("click",load);$("#league-select")?.addEventListener("change",load);$("#season-select")?.addEventListener("change",load);load();
 }else if(page==="clubs"){
  const load=()=>loadClubs(target,$("#league-select").value,$("#season-select").value);$("#refresh")?.addEventListener("click",load);load();
 }else if(page==="players"){
  const load=()=>loadPlayers(target,$("#player-search").value.trim(),$("#league-select").value,$("#season-select").value);$("#refresh")?.addEventListener("click",load);load();
 }else if(page==="managers"){
  const load=()=>loadManagers(target,$("#league-select").value);$("#refresh")?.addEventListener("click",load);load();
 }else if(page==="transfers"){
  const search=$("#team-search"),results=$("#team-results");let timer;
  search?.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(()=>searchTransferTeams(results,target,search.value),350);});
  results?.addEventListener("click",e=>{const b=e.target.closest("[data-team]");if(b){search.value=b.dataset.name;results.innerHTML="";loadTransfers(target,b.dataset.team);}});
  target.innerHTML='<div class="empty">Search for a club above and select it to view available transfer records.</div>';
 }else if(page==="news"){
  const load=()=>loadNews(target,$("#news-search").value.trim()||"football");$("#refresh")?.addEventListener("click",load);load();
 }else if(page==="account"){
  const input=$("#favourite-club"),msg=$("#saved-message");if(input){input.value=localStorage.getItem("bshke-favourite")||"";$("#save-favourite").onclick=()=>{localStorage.setItem("bshke-favourite",input.value.trim());msg.textContent=input.value.trim()?"Saved: "+input.value.trim():"Favourite cleared.";};}
 }else if(page==="index"){if($("#home-live"))loadMatches($("#home-live"),true);if($("#home-news"))loadNews($("#home-news"),"football");loadDashboardPlayers();loadFamousPlayers();}
}
document.addEventListener("DOMContentLoaded",setup);

async function loadFamousPlayers(){
 const target=$("#famous-players");if(!target)return;
 const picks=[["Erling Haaland","39"],["Bukayo Saka","39"],["Martin Odegaard","39"],["Kylian Mbappe","140"],["Lamine Yamal","140"],["Jude Bellingham","140"]];
 target.innerHTML='<div class="loading">Loading player portraits…</div>';
 const results=await Promise.allSettled(picks.map(([name,league])=>football("players",{search:name,league,season:"2026"})));
 const players=results.map((r,i)=>r.status==="fulfilled"?r.value.find(x=>(x.player?.name||"").toLowerCase()===picks[i][0].toLowerCase())||r.value[0]:null).filter(Boolean);
 target.innerHTML=players.length?players.map(x=>{const p=x.player||{},team=x.statistics?.[0]?.team?.name||"";return '<a class="famous-player-card" href="players.html" aria-label="View '+esc(p.name)+' profile"><img src="'+esc(p.photo||"")+'" alt="'+esc(p.name||"Player")+'" loading="lazy" onerror="this.style.display=\'none\'"><div class="famous-player-info"><b>'+esc(p.name||"")+'</b><small>'+esc(team)+'</small><span>VIEW PLAYER ↗</span></div></a>';}).join(""):'<div class="empty">Player portraits are not available from the current API response.</div>';
}

async function loadDashboardPlayers(){
 const trending=$("#trending-players"),rated=$("#top-rated-players");
 const league="39",season="2026";
 if(trending)trending.innerHTML='<div class="loading">Loading current top scorers…</div>';
 if(rated)rated.innerHTML='<div class="loading">Loading player ratings…</div>';
 const card=x=>{
  const p=x.player||{},s=x.statistics?.[0]||{},g=s.goals||{},games=s.games||{};
  return '<article class="dashboard-player"><img src="'+esc(p.photo||"")+'" alt="'+esc(p.name||"Player")+'" loading="lazy" onerror="this.style.opacity=.15"><div><b>'+esc(p.name||"")+'</b><small>'+esc(s.team?.name||"")+'</small><span>'+esc(g.total??0)+' goals · '+esc(g.assists??0)+' assists</span></div></article>';
 };
 try{
  const d=await football("players/topscorers",{league,season});
  if(trending)trending.innerHTML=d.length?'<div class="dashboard-player-list">'+d.slice(0,5).map(card).join("")+'</div>':'<div class="empty">Top scorer data is not available for this competition and season.</div>';
 }catch(e){if(trending)fail(trending,e);}
 try{
  const pages=await Promise.allSettled([1,2,3].map(page=>football("players",{league,season,page:String(page)})));
  const d=pages.filter(x=>x.status==="fulfilled").flatMap(x=>x.value);
  const ranked=d.map(x=>({player:x.player,statistics:x.statistics||[]})).map(x=>({...x,rating:Number(x.statistics[0]?.games?.rating)||0})).filter(x=>x.rating>0).sort((a,b)=>b.rating-a.rating).slice(0,5);
  if(rated)rated.innerHTML=ranked.length?'<div class="dashboard-player-list">'+ranked.map(x=>'<article class="dashboard-player"><img src="'+esc(x.player.photo||"")+'" alt="'+esc(x.player.name||"Player")+'" loading="lazy"><div><b>'+esc(x.player.name)+'</b><small>'+esc(x.statistics[0]?.team?.name||"")+'</small><span>Season rating <strong class="rating-score">'+x.rating.toFixed(2)+'/10</strong></span></div></article>').join("")+'</div>':'<div class="empty">Player ratings are not available yet for this league and season.</div>';
 }catch(e){if(rated)fail(rated,e);}
}
