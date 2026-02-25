
// Henter og viser ét kort ad gangen. Krav: billede + mindst 3 felter blandt HK, vægt, cc.
const WDQS = 'https://query.wikidata.org/sparql';

async function fetchCandidates(){
  const query = `
    SELECT ?item ?itemLabel ?img ?hk ?weight ?cc WHERE {
      ?item wdt:P31/wdt:P279* wd:Q23866334 .
      ?item wdt:P2109 ?hk .
      FILTER(?hk >= 30)  # mindst 30 HK
      OPTIONAL { ?item wdt:P18 ?img }
      OPTIONAL { ?item wdt:P2067 ?weight }
      OPTIONAL { ?item wdt:P8628 ?cc }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "da,en". }
    }
    LIMIT 600
  `;
  const url = WDQS + '?format=json&query=' + encodeURIComponent(query);
  const res = await fetch(url, {headers:{'Accept':'application/sparql-results+json'}});
  if(!res.ok) throw new Error('SPARQL fejl: ' + res.status);
  const data = await res.json();
  return data.results.bindings;
}

function valid(entry){
  // Billede-krav
  if(!entry.img || !entry.img.value) return false;
  // Mindst 3 felter blandt hk, weight, cc
  let count = 0;
  if(entry.hk && entry.hk.value) count++;
  if(entry.weight && entry.weight.value) count++;
  if(entry.cc && entry.cc.value) count++;
  return count >= 3;
}

function pick(list){return list[Math.floor(Math.random()*list.length)]}

function fmt(v){return (v && v.value) ? v.value : '—'}

function render(entry){
  const wrap = document.getElementById('card');
  const name = entry.itemLabel?.value || 'Ukendt';
  const img = entry.img?.value;
  wrap.innerHTML = `
    <article class="card" role="region" aria-label="Motorcykelkort">
      <h2>${escapeHtml(name)}</h2>
      <img src="${encodeURI(img)}" alt="${escapeHtml(name)}" loading="lazy" />
      <div class="grid">
        <div class="stat"><b>HK</b><br>${escapeHtml(fmt(entry.hk))}</div>
        <div class="stat"><b>Vægt</b><br>${escapeHtml(fmt(entry.weight))} kg</div>
        <div class="stat"><b>Slagvolumen</b><br>${escapeHtml(fmt(entry.cc))} cc</div>
      </div>
    </article>`;
}

function escapeHtml(s){
  return String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}

async function init(){
  const mount = document.getElementById('card');
  try{
    let list = await fetchCandidates();
    list = list.filter(valid);
    if(!list.length){
      mount.innerHTML = '<p>Ingen gyldige motorcykler fundet…</p>';
      return;
    }
    const cycle = ()=>{ render(pick(list)); };
    cycle();
    // Skift kort automatisk hver 7. sekund
    setInterval(cycle, 7000);
  }catch(err){
    mount.innerHTML = `<p>Fejl ved indlæsning: ${escapeHtml(err.message)}</p>`;
  }
}

init();
