const lang=document.querySelector('#lang');
function setLang(next){
  document.documentElement.lang=next;
  document.querySelectorAll('[data-en]').forEach(e=>e.textContent=e.dataset[next]);
  document.querySelectorAll('[data-lang-link]').forEach(a=>a.href=a.dataset.langLink+(next==='es'?'#es':''));
  lang.textContent=next==='en'?'ES':'EN';
}
lang.addEventListener('click',()=>setLang(document.documentElement.lang==='en'?'es':'en'));
if(location.hash==='#es')setLang('es');
const box=document.querySelector('#lightbox');
if(box){document.querySelectorAll('.gallery button').forEach(b=>b.addEventListener('click',()=>{const img=b.querySelector('img');box.querySelector('img').src=img.src;box.querySelector('img').alt=img.alt;box.showModal();}));box.querySelector('button').addEventListener('click',()=>box.close());box.addEventListener('click',e=>{if(e.target===box)box.close();});}
