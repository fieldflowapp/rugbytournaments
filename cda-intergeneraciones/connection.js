const api="https://qhsvvlcgwdmxxappplzh.supabase.co";
const publicKey="sb_publishable_AzlSdUYiNA5DM7BXGOe5OA_M8wrJGoO";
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
 const records=await request('/rest/v1/cda_2026_records?select=id,data,revision&order=id');
 if(records.length!==20)throw Error('No se pudo cargar el torneo completo.');
 rows=new Map(records.map(row=>[row.id,row]));
}