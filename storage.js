// GitHub Pages edition: no server or external API. Data persists in this browser.
const STORE='araujo-cardapio-pages-v1';
function getStore(){try{const raw=localStorage.getItem(STORE);return raw?JSON.parse(raw):{menus:{},changes:{}}}catch{throw new Error('Armazenamento do navegador indisponível. Use uma janela normal, não privada.')}}
function putStore(s){try{localStorage.setItem(STORE,JSON.stringify(s))}catch{throw new Error('Não foi possível salvar no aparelho. Verifique o armazenamento do navegador.')}}
function localCatalog(s){const map=new Map(SEED.catalog.map(d=>[d.id,{...d,hidden:false}]));for(const [id,d] of Object.entries(s.changes||{})){if(Object.hasOwn(SEED.aliases,id))continue;map.set(id,{...map.get(id),...d,count:map.get(id)?.count||0})}return Array.from(map.values())}
function localSaved(s){return Object.values(s.menus||{}).map(m=>({date:m.date})).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,180)}
async function api(path,options={}){
  const s=getStore(),u=new URL(path,location.origin),p=options.body?JSON.parse(options.body):null;
  const catalog=()=>localCatalog(s),saved=()=>localSaved(s);
  if(u.pathname==='/api/catalog'&&!p)return{catalog:catalog(),saved:saved()};
  if(u.pathname==='/api/menu'&&!p)return{menu:s.menus[u.searchParams.get('date')]||null};
  if(u.pathname==='/api/dish'&&p){
   const name=String(p.name||'').trim().replace(/\s+/g,' '),id=p.id||'c-'+(crypto.randomUUID?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(16).slice(2));
   if(!name||name.length>80||!CATS.includes(p.category))throw new Error('Confira o nome e a categoria.');
   if(!p.hidden&&catalog().some(d=>d.id!==id&&!d.hidden&&normalize(d.name)===normalize(name)))throw new Error('Esse prato já está cadastrado.');
   s.changes[id]={id,name,category:p.category,hidden:!!p.hidden};putStore(s);return{ok:true,catalog:catalog()};
  }
  if(u.pathname==='/api/menu'&&p){
   const old=s.menus[p.date];if((old?.revision||0)!==p.revision)throw new Error('Este cardápio foi atualizado. Abra a data novamente antes de salvar.');
   const ids=new Set;
   if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Array.isArray(p.items)||p.items.length>160||p.confirmed&&!p.items.length||p.start>=p.end)throw new Error('Confira data, horários e seleção.');
   for(const x of p.items){if(!x.id||!x.name||!CATS.includes(x.category)||ids.has(x.id))throw new Error('Prato inválido ou duplicado.');ids.add(x.id)}
   const menu={...p,theme:'regular',revision:p.revision+1,updatedAt:new Date().toISOString()};s.menus[p.date]=menu;putStore(s);return{ok:true,menu,saved:saved()};
  }
  throw new Error('Operação inválida.');
}
