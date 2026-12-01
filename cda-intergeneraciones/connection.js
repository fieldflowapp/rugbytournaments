const api="https://qhsvvlcgwdmxxappplzh.supabase.co";
const publicKey="sb_publishable_AzlSdUYiNA5DM7BXGOe5OA_M8wrJGoO";
const simulation = new URLSearchParams(location.search).get('prueba') === '1';
const recordsPath = '/rest/v1/' + (simulation ? 'cda_2026_test_records' : 'cda_2026_records');
if (simulation) {
  document.title = 'PRUEBA · ' + document.title;
  const label = document.createElement('strong');
  label.textContent = 'TORNEO DE PRUEBA · Resultados simulados';
  label.style.cssText = 'display:block;text-align:center;padding:10px;background:#ffda24;color:#071e42;font:700 15px system-ui';
  document.querySelector('header').prepend(label);
  document.querySelectorAll('a[href="./"]').forEach(link => link.href = './?prueba=1');
}
let token='';
let rows=new Map();
function load(id){return rows.get(String(id))?.data || {}}
async function request(path,options={}){
 const headers={apikey:publicKey,'Content-Type':'application/json',...options.headers};
 if(token) headers.Authorization='Bearer '+token;
 const response=await fetch(api+path,{...options,cache:'no-store',headers});
 if(!response.ok)throw Error(response.status===401?'La sesión venció. Vuelve a ingresar.':'Error de conexión o permisos ('+response.status+').');
 return response.json();
}
async function refresh(){
 const records=await request(recordsPath+'?select=id,data,revision&order=id');
 if(records.length!==20)throw Error('No se pudo cargar el torneo completo.');
 rows=new Map(records.map(row=>[row.id,row]));
}