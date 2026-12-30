/* BRYDEN SPORTS HUB KE — dual-provider feature layer */
(() => {
 const CODES={"39":"PL","140":"PD","78":"BL1","135":"SA","61":"FL1","2":"CL"};
 const $=s=>document.querySelector(s);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function fd(resource,params={}) {
  const q=new URLSearchParams({resource,...params});
  const r=await fetch("/api/football-data?"+q);
  return r.json();
 }
 function panel(title,body){return '<section class="section page-content" style="margin-top:24px"><h2>'+title+'</h2>'+body+'</section>';}
 function addTableModes(){
  const target=$("#page-data"),bar=$(".toolbar"),league=$("#league-select");
  if(!target||!bar||!league||!["leagues","statistics"].includes(location.pathname.split("/").pop().replace(".html","")))return;
  const modes=document.createElement("div");modes.className="toolbar";modes.style.marginTop="12px";
  modes.innerHTML='<label for="fd-table-mode">Table view</label><select id="fd-table-mode"><option value="TOTAL">Overall table</option><option value="HOME">Home table</option><option value="AWAY">Away table</option></select><button class="btn" id="fd-load-table">Load selected table</button>';
  bar.insertAdjacentElement("afterend",modes);
  async function load(){
   target.innerHTML='<div class="loading">Loading '+$("#fd-table-mode").selectedOptions[0].text.toLowerCase()+'…</div>';
   const d=await fd("standings",{league:league.value});
   const t=(d.standings||[]).find(x=>x.type===$("#fd-table-mode").value);
   if(!t?.table?.length){target.innerHTML='<div class="empty">'+esc(d.message||"This table is not available on the current provider plan.")+'</div>';return;}
   target.innerHTML='<p class="muted">'+esc(d.competition?.name||"Competition")+' · '+esc(t.type)+' standings · Data provided by football-data.org</p><div class="table-wrap"><table><thead><tr><th>#</th><th>CLUB</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GF</th><th>GA</th><th>GD</th><th>PTS</th></tr></thead><tbody>'+t.table.map(x=>'<tr><td>'+x.position+'</td><td><img src="'+esc(x.team?.crest||"")+'" alt="" style="width:22px;height:22px;vertical-align:middle;margin-right:8px">'+esc(x.team?.shortName||x.team?.name)+'</td><td>'+x.playedGames+'</td><td>'+x.won+'</td><td>'+x.draw+'</td><td>'+x.lost+'</td><td>'+x.goalsFor+'</td><td>'+x.goalsAgainst+'</td><td>'+x.goalDifference+'</td><td><b>'+x.points+'</b></td></tr>').join("")+'</tbody></table></div>';
  }
  $("#fd-load-table").addEventListener("click",load);
  $("#fd-table-mode").addEventListener("change",load);
  league.addEventListener("change",load);
 }
 function addScorers(){
  if(location.pathname!=="\/statistics.html")return;
  const target=document.createElement("div");target.id="fd-scorers";
  $("#page-data")?.insertAdjacentElement("afterend",target);
  const bar=$(".toolbar");
  const btn=document.createElement("button");btn.className="btn";btn.textContent="Load top scorers (backup provider)";btn.style.marginTop="14px";
  btn.onclick=async()=>{
   target.innerHTML=panel("TOP SCORERS",'<div class="loading">Loading competition scorers…</div>');
   const d=await fd("scorers",{league:$("#league-select")?.value||"39"});
   const rows=d.scorers||[];
   target.innerHTML=panel("TOP SCORERS",rows.length?'<p class="muted">Data provided by football-data.org</p><div class="table-wrap"><table><thead><tr><th>#</th><th>PLAYER</th><th>CLUB</th><th>GOALS</th><th>ASSISTS</th><th>PENALTIES</th></tr></thead><tbody>'+rows.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+esc(x.player?.name)+'</td><td>'+esc(x.team?.shortName||x.team?.name)+'</td><td><b>'+esc(x.goals??0)+'</b></td><td>'+esc(x.assists??"—")+'</td><td>'+esc(x.penalties??"—")+'</td></tr>').join("")+'</tbody></table></div>':'<div class="empty">'+esc(d.message||"Top scorers are not available for this competition on your current plan.")+'</div>');
  };
  bar?.appendChild(btn);
 }
 function addClubProfiles(){
  if(location.pathname!=="/clubs.html")return;
  const target=$("#page-data"),bar=$(".toolbar");if(!target||!bar)return;
  const note=document.createElement("p");note.className="muted";note.textContent="Open a club profile to see its stadium, history, coach and squad where the provider makes them available.";
  target.insertAdjacentElement("beforebegin",note);
  const btn=document.createElement("button");btn.className="btn";btn.textContent="Load expanded club directory";bar.appendChild(btn);
  btn.onclick=async()=>{
   target.innerHTML='<div class="loading">Loading club directory…</div>';
   const d=await fd("teams",{league:$("#league-select").value}),teams=d.teams||[];
   if(!teams.length){target.innerHTML='<div class="empty">'+esc(d.message||"No club profiles are available from the secondary provider.")+'</div>';return;}
   target.innerHTML='<div class="club-grid">'+teams.map(t=>'<article class="club-card"><img src="'+esc(t.crest||"")+'" alt=""><h3>'+esc(t.name)+'</h3><p>'+esc(t.area?.name||"")+'</p><button class="btn" type="button" data-fd-team="'+esc(t.id)+'">Open club profile & squad</button><div id="fd-team-'+esc(t.id)+'"></div></article>').join("")+'</div><p class="muted">Club directory supplied by football-data.org.</p>';
  };
  target.addEventListener("click",async e=>{
   const b=e.target.closest("[data-fd-team]");if(!b)return;
   const id=b.dataset.fdTeam,box=$("#fd-team-"+id);box.innerHTML='<p class="loading">Loading club profile…</p>';
   const d=await fd("team",{teamId:id}),squad=d.squad||[];
   box.innerHTML='<p><b>Founded:</b> '+esc(d.founded||"—")+'</p><p><b>Stadium:</b> '+esc(d.venue||"—")+'</p><p><b>Colours:</b> '+esc(d.clubColors||"—")+'</p><p><b>Coach:</b> '+esc(d.coach?.name||"—")+'</p><p><b>Website:</b> '+(d.website?'<a href="'+esc(d.website)+'" target="_blank" rel="noopener">Official site ↗</a>':"—")+'</p><details open><summary>Squad ('+squad.length+')</summary>'+(squad.length?squad.map(p=>'<p>'+esc(p.name)+' · '+esc(p.position||"Position not listed")+' · '+esc(p.nationality||"")+'</p>').join(""):'<p>Squad information is not available on this plan.</p>')+'</details>';
  });
 }
 function addHeadToHead(){
  if(!["\/fixtures.html","\/live.html"].includes(location.pathname))return;
  const bar=$(".toolbar"),target=$("#page-data");if(!bar||!target)return;
  const wrap=document.createElement("section");wrap.className="section page-content";wrap.style.marginTop="22px";
  wrap.innerHTML='<h2>HEAD-TO-HEAD EXPLORER</h2><p class="muted">Compare previous meetings between two clubs.</p><div class="toolbar"><input id="fd-h2h-home" placeholder="First club (e.g. Arsenal)"><input id="fd-h2h-away" placeholder="Second club (e.g. Liverpool)"><select id="fd-h2h-league"><option value="39">Premier League</option><option value="140">La Liga</option><option value="78">Bundesliga</option><option value="135">Serie A</option><option value="61">Ligue 1</option><option value="2">Champions League</option></select><button class="btn primary" id="fd-h2h-go">Compare meetings</button></div><div id="fd-h2h-result"></div>';
  target.insertAdjacentElement("afterend",wrap);
  $("#fd-h2h-go").onclick=async()=>{
   const a=$("#fd-h2h-home").value.trim(),b=$("#fd-h2h-away").value.trim(),out=$("#fd-h2h-result");
   if(!a||!b){out.innerHTML='<p class="muted">Enter both club names.</p>';return;}
   out.innerHTML='<div class="loading">Finding previous meetings…</div>';
   const code=CODES[$("#fd-h2h-league").value],matches=await fd("matches",{league:$("#fd-h2h-league").value});
   const n=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]/g,"");
   const found=(matches.matches||[]).find(m=>[n(m.homeTeam?.name),n(m.awayTeam?.name)].some(x=>x.includes(n(a))||n(a).includes(x))&&[n(m.homeTeam?.name),n(m.awayTeam?.name)].some(x=>x.includes(n(b))||n(b).includes(x)));
   if(!found){out.innerHTML='<div class="empty">'+esc(matches.message||"Could not find a shared fixture in this competition to anchor the head-to-head lookup. Try another competition.")+'</div>';return;}
   const d=await fd("head2head",{matchId:String(found.id)}),ag=d.aggregates||{};
   out.innerHTML=d.available===false?'<div class="empty">'+esc(d.message)+'</div>':'<h3>'+esc(ag.homeTeam?.name||a)+' vs '+esc(ag.awayTeam?.name||b)+'</h3><p><b>'+esc(ag.numberOfMatches??"—")+'</b> meetings · <b>'+esc(ag.totalGoals??"—")+'</b> goals</p><div class="table-wrap"><table><thead><tr><th>RECORD</th><th>'+esc(ag.homeTeam?.name||a)+'</th><th>'+esc(ag.awayTeam?.name||b)+'</th></tr></thead><tbody><tr><td>Wins</td><td>'+esc(ag.homeTeam?.wins??"—")+'</td><td>'+esc(ag.awayTeam?.wins??"—")+'</td></tr><tr><td>Draws</td><td colspan="2">'+esc(ag.homeTeam?.draws??"—")+'</td></tr></tbody></table></div><h3>Recent meetings</h3>'+((d.matches||[]).map(m=>'<p>'+esc(new Date(m.utcDate).toLocaleDateString())+' · '+esc(m.homeTeam?.name)+' '+esc(m.score?.fullTime?.home??"—")+'–'+esc(m.score?.fullTime?.away??"—")+' '+esc(m.awayTeam?.name)+'</p>').join("")||'<p>No recent match list returned.</p>');
  };
 }

 function addFixtureBackup(){
  if(location.pathname!=="/fixtures.html")return;
  const bar=$(".toolbar"),target=$("#page-data");if(!bar||!target)return;
  const pick=document.createElement("select");pick.id="fd-fixture-league";
  pick.innerHTML='<option value="39">Premier League</option><option value="140">La Liga</option><option value="78">Bundesliga</option><option value="135">Serie A</option><option value="61">Ligue 1</option><option value="2">Champions League</option>';
  const btn=document.createElement("button");btn.className="btn";btn.textContent="Load backup fixtures";
  bar.appendChild(pick);bar.appendChild(btn);
  btn.onclick=async()=>{
   target.innerHTML='<div class="loading">Loading backup fixtures and results…</div>';
   const d=await fd("matches",{league:pick.value});
   const rows=d.matches||[];
   target.innerHTML=rows.length?'<p class="muted">Backup competition schedule · football-data.org · Some scores and match details may be delayed.</p><div class="match-grid">'+rows.slice(0,80).map(m=>'<article class="match-card"><div class="match-meta"><span>'+esc(m.competition?.name||"Competition")+' · '+esc(m.matchday?"Matchday "+m.matchday:"")+'</span><span>'+esc(new Date(m.utcDate).toLocaleString())+'</span></div><div class="teams"><div class="team"><img src="'+esc(m.homeTeam?.crest||"")+'" alt=""><span>'+esc(m.homeTeam?.shortName||m.homeTeam?.name)+'</span></div><div class="score">'+esc(m.score?.fullTime?.home??"—")+' - '+esc(m.score?.fullTime?.away??"—")+'</div><div class="team away"><span>'+esc(m.awayTeam?.shortName||m.awayTeam?.name)+'</span><img src="'+esc(m.awayTeam?.crest||"")+'" alt=""></div></div><div class="status">'+esc(m.status||"SCHEDULED")+'</div></article>').join("")+'</div>':'<div class="empty">'+esc(d.message||"No backup fixtures are available for this competition.")+'</div>';
  };
 }
 document.addEventListener("DOMContentLoaded",()=>{addTableModes();addScorers();addClubProfiles();addHeadToHead();addFixtureBackup();});
})();