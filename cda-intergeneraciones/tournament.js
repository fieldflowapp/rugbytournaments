function updateStandings(document) {
  const totals = new Map();
  const played = [];
  const tablePoints = (a, b) => a === b ? 1 : a > b ? 3 : 0;
  document.querySelectorAll('tr[data-team]').forEach(row => {
    totals.set(row.dataset.team, [0, 0, 0, 0, 0]);
  });
  for (const match of document.querySelectorAll('[data-teams][data-result]')) {
    // Result: points for each side, then yellow and red cards for home, then away.
    const result = JSON.parse(match.dataset.result);
    if (!Array.isArray(result) || result.length !== 6 || !result.every(v => Number.isInteger(v) && v >= 0)) continue;
    const [home, away] = match.dataset.teams.split(',');
    const [hp, ap, homeYellow, homeRed, awayYellow, awayRed] = result;
    played.push({home, away, hp, ap});
    function record(team, scored, conceded, yellow, red) {
      const stats = totals.get(team);
      stats[0] += tablePoints(scored, conceded);
      stats[1] += scored;
      stats[2] += conceded;
      stats[3] += yellow;
      stats[4] += red;
    }
    record(home, hp, ap, homeYellow, homeRed);
    record(away, ap, hp, awayYellow, awayRed);
  }
  const placements = [];
  function compareStats(a, b, headToHead, drawKey) {
    const x = totals.get(a.dataset.team), y = totals.get(b.dataset.team);
    const drawA = Number(a.dataset[drawKey]), drawB = Number(b.dataset[drawKey]);
    return y[0] - x[0] || (headToHead.get(b.dataset.team) || 0) - (headToHead.get(a.dataset.team) || 0)
      || (y[1] - y[2]) - (x[1] - x[2]) || y[1] - x[1]
      || (x[3] + x[4]) - (y[3] + y[4])
      || (Number.isFinite(drawA) && Number.isFinite(drawB) ? drawA - drawB : 0);
  }
  function ranked(rows, compare) {
    rows.sort(compare);
    return rows.map(row => rows.some(other => other !== row && compare(row, other) === 0)
      ? {pending: 'Sorteo pendiente'} : {row});
  }
  for (const body of document.querySelectorAll('.group tbody')) {
    const rows = Array.from(body.rows);
    const direct = new Map();
    for (const row of rows) {
      const team = row.dataset.team;
      const tied = rows.map(r => r.dataset.team).filter(id => totals.get(id)[0] === totals.get(team)[0]);
      const games = played.filter(g => tied.includes(g.home) && tied.includes(g.away));
      let points = 0;
      if (games.length === tied.length * (tied.length - 1) / 2) {
        for (const g of games) {
          if (g.home === team) points += tablePoints(g.hp, g.ap);
          if (g.away === team) points += tablePoints(g.ap, g.hp);
        }
      }
      direct.set(team, points);
    }
    const order = ranked(rows, (a, b) => compareStats(a, b, direct, 'drawOrder'));
    const ids = rows.map(row => row.dataset.team);
    placements.push(played.filter(g => ids.includes(g.home)).length === 3 ? order : []);

    for (const row of rows) {
      totals.get(row.dataset.team).forEach((value, i) => row.cells[i + 1].textContent = value);
      body.append(row);
    }
  }
  const finals = Array.from(document.querySelectorAll('article.final'));
  function best(rank, drawKey) {
    const candidates = placements.map(group => group[rank]);
    if (candidates.some(place => !place)) return [];
    if (candidates.some(place => place.pending)) return [{pending:'Sorteo de grupo pendiente'}, {pending:'Sorteo de grupo pendiente'}];
    return ranked(candidates.map(place => place.row), (a, b) => compareStats(a, b, new Map(), drawKey)).slice(0, 2);
  }
  const semi1 = [placements[0][0], placements[3][0]];
  const semi2 = [placements[1][0], placements[2][0]];
  function winner(match, pair) {
    if (!pair.every(place => place?.row)) return;
    if (match.dataset.teams !== pair.map(place => place.row.dataset.team).join(',')) return;
    function readScore(value) {
      if (!value) return;
      try {
        const score = JSON.parse(value);
        if (Array.isArray(score) && score.length === 2 && score.every(v => Number.isSafeInteger(v) && v >= 0)) return score;
      } catch { return; }
    }
    const regulation = readScore(match.dataset.score);
    if (!regulation) return;
    const tied = regulation[0] === regulation[1];
    const decidingScore = tied ? readScore(match.dataset.drops) : regulation;
    if (!decidingScore || decidingScore[0] === decidingScore[1]) return;
    return pair[decidingScore[0] > decidingScore[1] ? 0 : 1];
  }
  const bracket = [semi1, semi2, best(2, 'bronzeDrawOrder'), best(1, 'silverDrawOrder'),
    [winner(finals[0], semi1), winner(finals[1], semi2)]];
  finals.forEach((match, index) => match.querySelectorAll('[data-slot]').forEach((slot, side) => {
    const place = bracket[index][side];
    slot.textContent = place?.row?.cells[0].textContent || place?.pending || slot.dataset.slot;
  }));
  finals.forEach((match, index) => {
    const victor = winner(match, bracket[index]);
    let summary = match.querySelector('.winner');
    if (!victor) { summary?.remove(); return; }
    if (!summary) {
      summary = document.createElement('p');
      summary.className = 'winner';
      match.querySelector('.pair').append(summary);
    }
    const [home, away] = JSON.parse(match.dataset.score);
    const method = home === away ? ' por drops (' + JSON.parse(match.dataset.drops).join('–') + ')' : '';
    summary.textContent = 'Ganador' + method + ': ' + victor.row.cells[0].textContent;
  });
}

const parse=()=>new DOMParser().parseFromString(base,'text/html');
const original=parse();
const names=Array.from(original.querySelector('#team').options).slice(1).map(o=>o.text);
const fixtures=[...original.querySelectorAll('.round article,.final')].map((el,i)=>{
 const final=el.classList.contains('final');
 return {id:i,final,time:(final?el:el.parentElement).querySelector('time').textContent, pitch:el.querySelector('small').textContent.match(/CANCHA (\d+)/)[1],
 label:final?el.querySelector('strong').textContent:el.querySelector('strong').textContent,teams:final?null:el.dataset.teams};
});
function publicView(){
 const doc=parse();
 if (typeof simulation !== 'undefined' && simulation && !doc.querySelector('header').textContent.includes('TORNEO DE PRUEBA')) { const banner=doc.createElement('strong'); banner.textContent='TORNEO DE PRUEBA · Resultados simulados'; doc.querySelector('header').prepend(banner); }
 const games=[...doc.querySelectorAll('.round article,.final')];
 const groups=games.slice(0,12);
 const rounds=[...doc.querySelectorAll('.round')];
 const section=rounds[0].parentElement, marker=doc.querySelector('.final-heading');
 const items=[];
 for(const pause of section.querySelectorAll('aside'))items.push({time:pause.textContent.slice(0,5),node:pause});
 const byTime=new Map();
 for(const f of fixtures){
  const node=games[f.id],record=load(f.id),time=record.time||f.time,pitch=record.pitch||f.pitch;
  node.querySelector('small').textContent=node.querySelector('small').textContent.replace(/CANCHA \d+/,'CANCHA '+pitch);
  if(f.final){node.querySelector('time').textContent=time;if(record.result){node.dataset.score=JSON.stringify(record.result.slice(0,2));node.dataset.teams=record.teams;if(record.drops)node.dataset.drops=JSON.stringify(record.drops)}}
  else{
   if(!byTime.has(time)){const round=rounds[0].cloneNode(false);const clock=doc.createElement('time');clock.textContent=time;round.append(clock);byTime.set(time,round);items.push({time,node:round})}
   byTime.get(time).append(node);
   if(record.result)node.dataset.result=JSON.stringify(record.result);
  }
 }
 rounds.forEach(el=>el.remove());items.sort((a,b)=>a.time.localeCompare(b.time)).forEach(item=>section.insertBefore(item.node,marker));
 for(const row of doc.querySelectorAll('[data-team]')){
   for(const key of ['drawOrder','silverDrawOrder','bronzeDrawOrder']){
     const positions=load(key).order||[];
     const pos=positions.indexOf(row.dataset.team);
     if(pos>=0)row.dataset[key]=pos+1;
   }
 }
 updateStandings(doc);
 const pairings=games.map((node,i)=>i<12?fixtures[i].teams:[...node.querySelectorAll('[data-slot]')].map(el=>names.indexOf(el.textContent)).join(','));
 for(const f of fixtures){
  const node=games[f.id],record=load(f.id);
  if(!record.result||record.teams!==pairings[f.id])continue;
  const r=record.result,stats=doc.createElement('p');
  stats.className='match-result';stats.textContent=r[0]+' – '+r[1]+'　·　TA '+r[2]+' / '+r[4]+'　·　TR '+r[3]+' / '+r[5];
  (f.final?node.querySelector('.pair'):node).append(stats);
 }
 return {doc,pairings};
}
function publicHtml(){return '<!doctype html>\n'+publicView().doc.documentElement.outerHTML}