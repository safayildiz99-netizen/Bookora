
'use strict';
const data=window.BOOKORA_DATA, builtins=data.books, assets=data.assets;
const $=id=>document.getElementById(id);
const esc=value=>String(value??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const imageSrc=(key,mode='color')=>assets[key]?.[mode]||assets[key]?.color||'';
let userState={favorites:[],progress:{},marks:{},mode:'color',font:1,night:false};
try {const saved=JSON.parse(localStorage.getItem('bookora_v1')||'null');if(saved&&typeof saved==='object')userState={...userState,...saved};}catch(e){}
function save(){try{localStorage.setItem('bookora_v1',JSON.stringify(userState));}catch(e){}}
let view='library', genre='Alle', query='', sortOrder='original', imports=[], activeBook=null, pageIndex=0, readMode=userState.mode==='bw'?'bw':'color', fontScale=Math.min(1.35,Math.max(.85,Number(userState.font)||1)), single=innerWidth<760, modalBook=null,modalMode='download', animating=false,timer;
const characters=['Elif','Zeynep','Safa','Sami','Hamza','Beyzanur'];
const genres=['Alle','Fantasy','Mystery','Abenteuer','Science-Fiction','Krimi','Sachbuch','Kinderbuch','Sonstiges'];
function notify(s){clearTimeout(timer);$('toast').textContent=s;$('toast').classList.add('show');timer=setTimeout(()=>$('toast').classList.remove('show'),3700)}
function allBooks(){return [...builtins,...customBooks,...imports]}
function getBook(id){return allBooks().find(b=>b.id===id)}
function isFav(id){return userState.favorites.includes(id)}
function toggleFav(id){userState.favorites=isFav(id)?userState.favorites.filter(x=>x!==id):[...userState.favorites,id];save();renderLibrary();notify(isFav(id)?'In deiner Merkliste gespeichert.':'Aus der Merkliste entfernt.')}
function titleForView(){return ({library:'Meine Bibliothek',favorites:'Meine Merkliste',recent:'Zuletzt gelesen',imports:'Eigene PDF-Bücher',custom:'Meine Bücher'})[view]||'Meine Bibliothek'}
function setView(v){view=v;genre='Alle';query='';$('searchBox').value='';renderLibrary()}
function setGenre(v){genre=v;view='library';renderLibrary()}
function matches(book){const hay=[book.title,book.author,book.category,book.subtitle,book.description].join(' ').toLocaleLowerCase('de');return !query||query.toLocaleLowerCase('de').trim().split(/\s+/).every(term=>hay.includes(term))}
function renderLibrary(){
 $('mainTitle').textContent=titleForView();$('mainSubtitle').textContent=view==='imports'?'Importiere deine eigenen PDF-Dateien.':view==='custom'?'Schreibe, gestalte und bearbeite deine eigenen Geschichten.':'Kostenlose Geschichten zum Lesen und Ausdrucken.';
 $('hero').hidden=view!=='library'||genre!=='Alle'||query.trim()!=='';$('clearSearch').hidden=!query;
 document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===view));
 $('filters').hidden=view!=='library';$('filters').innerHTML=genres.map(g=>'<button class="chip '+(g===genre?'active':'')+'" data-genre="'+esc(g)+'">'+esc(g)+'</button>').join('');
 $('sideGenre').innerHTML=genres.slice(1).map(g=>'<button class="nav-btn '+(view==='library'&&genre===g?'active':'')+'" data-genre="'+esc(g)+'">'+esc(g)+'</button>').join('');
 let books=allBooks().filter(matches);
 if(view==='favorites')books=books.filter(b=>isFav(b.id));
 else if(view==='recent')books=books.filter(b=>userState.progress[b.id]).sort((a,b)=>(userState.progress[b.id]?.time||0)-(userState.progress[a.id]?.time||0));
 else if(view==='imports')books=books.filter(b=>b.imported);
 else if(view==='custom')books=books.filter(b=>b.custom);
 else if(genre!=='Alle')books=books.filter(b=>b.category===genre);
 if(sortOrder==='title')books.sort((a,b)=>a.title.localeCompare(b.title,'de'));
 else if(sortOrder==='longest')books.sort((a,b)=>(b.pages?.length||0)-(a.pages?.length||0));
 else if(sortOrder==='shortest')books.sort((a,b)=>(a.pages?.length||0)-(b.pages?.length||0));
 $('gridTitle').textContent=query.trim()?'Suchergebnisse':view==='favorites'?'Gemerkte Bücher':view==='recent'?'Weiterlesen':view==='imports'?'Importierte Bücher':view==='custom'?'Selbst erstellte Bücher':genre==='Alle'?'Alle Bücher':genre;
 $('bookCount').textContent=books.length+' '+(books.length===1?'Buch':'Bücher');
 $('onlineLink').href='https://www.gutenberg.org/ebooks/search/?query='+encodeURIComponent(query.trim());
 $('heroImage').src=imageSrc('bruecke');
 $('bookGrid').innerHTML=books.length?books.map(b=>{
 const progress=userState.progress[b.id],pc=b.imported?0:progress?Math.min(100,Math.round((progress.page+1)/b.pages.length*100)):0;
 return '<article class="book-card"><button class="book-cover '+(b.imported?'pdf-cover':'')+'" data-read="'+esc(b.id)+'" aria-label="'+esc(b.title)+' lesen">'+
 (b.imported?'<span class="pdf-icon">PDF</span>':'<img loading="lazy" src="'+imageSrc(b.art)+'" alt="">')+
 '<span class="cover-shade"></span><span class="cover-copy"><strong>'+esc(b.title)+'</strong><small>'+esc(b.author)+'</small></span></button>'+
 '<button class="favorite '+(isFav(b.id)?'selected':'')+'" data-favorite="'+esc(b.id)+'" aria-label="'+(isFav(b.id)?'Aus Merkliste entfernen':'Zur Merkliste hinzufügen')+'" aria-pressed="'+isFav(b.id)+'">'+(isFav(b.id)?'♥':'♡')+'</button>'+
 '<div class="card-meta"><span>'+esc(b.imported?'Eigene PDF':b.category)+'</span><span>'+esc(b.imported?'Original':b.pages.length+' Seiten')+'</span></div>'+
 '<div class="card-ctas"><button class="btn btn-soft" data-read="'+esc(b.id)+'">'+(progress?'Weiterlesen':'Lesen')+'</button><button class="btn btn-plain" data-download="'+esc(b.id)+'" aria-label="'+esc(b.title)+' herunterladen">↓</button></div>'+
 (b.custom?'<div class="custom-card-actions"><button class="btn btn-soft" data-edit="'+esc(b.id)+'">✎ Bearbeiten</button><button class="btn btn-plain btn-danger" data-delete="'+esc(b.id)+'" aria-label="Buch löschen">×</button></div>':'')+
 (pc?'<div class="card-progress" aria-label="'+pc+' Prozent gelesen"><span style="width:'+pc+'%"></span></div>':'')+'</article>'
 }).join(''):'<div class="empty"><h3>'+esc(query?'Keine passenden Bücher gefunden.':view==='favorites'?'Noch keine Bücher gemerkt.':view==='recent'?'Noch keine Bücher gelesen.':view==='imports'?'Noch keine PDF importiert.':view==='custom'?'Noch kein eigenes Buch erstellt.':'Keine Bücher in diesem Genre.')+'</h3><span>'+(query?'Suche nach einem anderen Titel, Autor oder Genre.':view==='custom'?'Klicke oben auf „Buch erstellen“.':'Öffne die Bibliothek oder füge eine eigene PDF hinzu.')+'</span></div>';
}
const fallbackShelf=$('bookoraFallback');
const originalLibraryRenderer=renderLibrary;
renderLibrary=function(){
 try{originalLibraryRenderer();if(fallbackShelf)fallbackShelf.hidden=!(view==='library'&&genre==='Alle'&&!query.trim()&&builtins.some(b=>!document.querySelector('#bookGrid [data-read="'+b.id+'"]')));}
 catch(err){if(fallbackShelf)fallbackShelf.hidden=false;console.error('Bookora Bibliothek:',err);}
};
const pageFooter=(b,i)=>'<div class="page-number"><span>'+esc(b.title.toUpperCase())+'</span><span>'+String(i+1)+'</span></div>';
const pageHead=(label,title)=>'<div class="page-label">'+esc(label)+'</div><h2 class="page-title">'+esc(title)+'</h2>';
function makePage(book,i,mode='color'){
 const pg=book.pages[i];if(!pg||pg.type==='blank')return '<article class="page blank-page" aria-hidden="true"></article>';
 const theme=mode==='bw'?'#111':book.theme;let inside='',extra='';
 const img=(key,alt,cl='')=>'<img class="'+cl+'" src="'+imageSrc(key,mode)+'" alt="'+esc(alt)+'">';
 switch(pg.type){
 case 'cover':
 extra=' page-cover';inside='<div class="author">'+esc(book.author)+'</div><h2>'+esc(book.title)+'</h2><p class="cover-sub">'+esc(book.subtitle)+'</p>'+img(book.art,book.title,'large-art')+'<div class="edition">'+(book.custom?'Autor: '+esc(book.author)+(book.illustrator?'<br>Illustrator: '+esc(book.illustrator):''):'Autor: '+esc(book.author)+(book.illustrator?'<br>Illustrator: '+esc(book.illustrator):''))+'<br>1. Auflage · '+book.year+'</div>';break;
 case 'story':
 inside=pageHead(pg.label,pg.title)+'<div class="page-body">'+pg.paragraphs.map(p=>'<p>'+esc(p)+'</p>').join('')+'</div>'+pageFooter(book,i);break;
 case 'cast':
 inside=pageHead('Die Hauptfiguren',pg.title)+'<div class="page-body"><div class="page-cast">'+pg.cast.map(p=>'<div class="cast-row">'+img('portrait-'+p.name,p.name)+'<div><strong>'+esc(p.name)+'</strong><small>'+esc(p.age)+'</small><span>'+esc(p.role)+'</span></div></div>').join('')+'<div class="cast-note">'+esc(pg.note)+'</div></div></div>'+pageFooter(book,i);break;
 case 'toc':
 inside=pageHead('Inhaltsverzeichnis','Inhalt')+'<div class="page-body">'+pg.chapters.map(p=>'<button class="toc-row" data-jump="'+(p.page-1)+'"><span>'+esc(p.title)+'</span><b>'+p.page+'</b></button>').join('')+'<div class="toc-info"><strong>BUCHANGABEN</strong>Autor: '+esc(book.author)+'<br>Illustrator: '+esc(book.illustrator)+'<br>Erscheinungsjahr: '+book.year+' · 1. Auflage</div></div>'+pageFooter(book,i);break;
 case 'art':case 'coloring':case 'figures':
 const isColoring=pg.type!=='art';inside=pageHead(isColoring?'Ausmalbild':'Illustration',pg.title)+'<div class="art-content">'+(pg.caption?'<div class="caption">'+esc(pg.caption)+'</div>':'')+
 (pg.type==='figures'?'<div class="figure-grid">'+characters.map(n=>'<div class="figure">'+img('figure-'+n,n)+'<span>'+n+'</span></div>').join('')+'</div>':img(pg.art,pg.title))+(pg.type==='coloring'&&book.personal?'<div class="coloring-stars" aria-label="Sechs Sterne zum Ausmalen">☆ ☆ ☆ ☆ ☆ ☆</div>':'')+'</div>'+pageFooter(book,i);break;
 case 'back':
 extra=' back-page'+(book.custom?' custom-back':'');inside='<div class="page-label">'+esc(book.title)+'</div><h2>'+esc(pg.title)+'</h2><p>'+esc(pg.description)+'</p>'+img(book.art,book.title)+'<div class="edition">'+(book.custom?'Autor: '+esc(book.author)+(book.illustrator?'<br>Illustrator: '+esc(book.illustrator):''):'Autor: '+esc(book.author)+(book.illustrator?'<br>Illustrator: '+esc(book.illustrator):''))+'<br>1. Auflage · '+book.year+'</div>';break;
 }
 return '<article class="page" style="--book-theme:'+theme+'"><div class="page-inner'+extra+'">'+inside+'</div></article>'
}
function updateToolbar(){
 $('readerView').classList.toggle('night',!!userState.night);$('nightButton').classList.toggle('active',!!userState.night);$('nightButton').setAttribute('aria-pressed',String(!!userState.night));$('nightButton').textContent=userState.night?'☀ Tag':'☾ Nacht';
 $('colorMode').classList.toggle('active',readMode==='color');$('bwMode').classList.toggle('active',readMode==='bw');
 $('colorMode').setAttribute('aria-pressed',String(readMode==='color'));$('bwMode').setAttribute('aria-pressed',String(readMode==='bw'));
 $('viewToggle').textContent=single?'Einzelseite':'Doppelseite';$('viewToggle').setAttribute('aria-label',single?'Zur Doppelseite wechseln':'Zur Einzelseite wechseln');
 $('fontDown').disabled=fontScale<=.86;$('fontUp').disabled=fontScale>=1.34;
 const mark=userState.marks[activeBook.id];$('markButton').classList.toggle('active',mark===pageIndex);$('markButton').textContent=mark===pageIndex?'★ Lesezeichen':'☆ Lesezeichen';$('jumpMark').hidden=mark===undefined;
}
function renderReader({record=true}={}){
 if(!activeBook||activeBook.imported)return;
 const count=activeBook.pages.length,pageCount=single?1:2;
 pageIndex=Math.max(0,Math.min(count-1,pageIndex));if(!single)pageIndex=Math.floor(pageIndex/2)*2;
 const stage=$('bookStage');stage.classList.toggle('one-page',single);stage.classList.toggle('bw-mode',readMode==='bw');stage.style.setProperty('--font-scale',fontScale);
 const spread=stage.querySelector('.spread');if(spread)spread.remove();
 const newSpread=document.createElement('div');newSpread.className='spread '+(!single?'double':'');newSpread.innerHTML=makePage(activeBook,pageIndex,readMode)+(single?'':makePage(activeBook,pageIndex+1,readMode));stage.prepend(newSpread);
 if(record){userState.progress[activeBook.id]={page:pageIndex,time:Date.now()};save()}
 $('pageSeek').max=count;$('pageSeek').value=pageIndex+1;$('pageStatus').textContent=single?('Seite '+(pageIndex+1)+' / '+count):('S. '+(pageIndex+1)+'–'+Math.min(count,pageIndex+pageCount)+' / '+count);
 $('prevPage').disabled=pageIndex===0;$('nextPage').disabled=pageIndex+pageCount>=count;
 updateToolbar();
}
function openBook(book){
 if(!book)return;activeBook=book;pageIndex=userState.progress[book.id]?.page||0;single=innerWidth<760;animating=false;
 $('libraryView').hidden=true;$('readerView').hidden=false;window.scrollTo(0,0);$('readerTitle').textContent=book.title;$('readerAuthor').textContent=book.author;
 $('readerToolbar').hidden=!!book.imported;$('readerBottom').hidden=!!book.imported;$('bookStage').hidden=!!book.imported;$('importFrame').hidden=!book.imported;$('importNotice').hidden=!book.imported;
 $('colorMode').disabled=!!book.imported;$('bwMode').disabled=!!book.imported;
 if(book.imported){$('importFrame').src=book.url;$('readerAuthor').textContent='Eigene PDF-Datei';userState.progress[book.id]={page:0,time:Date.now()};save()}
 else{$('importFrame').src='about:blank';$('bookStage').innerHTML='';renderReader()}
 $('readerBack').focus({preventScroll:true});
}
function closeReader(){if(!activeBook)return;activeBook=null;$('readerView').hidden=true;$('libraryView').hidden=false;$('importFrame').src='about:blank';$('bookStage').innerHTML='';renderLibrary();window.scrollTo(0,0)}
function go(target,animate=true){
 if(!activeBook||activeBook.imported||animating)return;
 const max=activeBook.pages.length-1,old=pageIndex;
 target=Math.max(0,Math.min(max,target));if(!single)target=Math.floor(target/2)*2;if(target===old)return;
 const dir=target>old?'next':'prev';const stage=$('bookStage');
 const oldPages=stage.querySelectorAll('.spread .page');
 if(animate&&oldPages.length&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const copy=oldPages[dir==='next'?oldPages.length-1:0].cloneNode(true);const layer=document.createElement('div');layer.className='turn-layer '+dir;layer.append(copy);stage.append(layer);animating=true;
  const clear=()=>{layer.remove();animating=false};layer.addEventListener('animationend',clear,{once:true});setTimeout(clear,650);
 }
 pageIndex=target;renderReader();
}
function changeMode(mode){if(!activeBook||activeBook.imported)return;readMode=mode;userState.mode=mode;save();renderReader({record:false})}
function modal(book,mode){if(!book)return;if(book.imported){if(mode==='download')downloadImported(book);else window.open(book.url,'_blank','noopener');return;}modalBook=book;modalMode=mode;$('modalTitle').textContent=mode==='print'?'Buch drucken':'Buch speichern';$('modalDescription').textContent=book.title+' · '+book.pages.length+' Buchseiten auf '+(book.pages.length/4)+' A4-Blättern. Broschüre: Querformat, beidseitig, kurze Kante. Nicht durchschneiden, sondern mittig falten.'+(mode==='print'?' Öffnet die Druck-PDF im PDF-Viewer.':'');$('colorPreview').src=imageSrc(book.art,'color');$('bwPreview').src=imageSrc(book.art,'bw');$('modeDialog').showModal()}
function downloadBytes(url,filename){downloadLink(url,filename)}
function safeName(t){return t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9 -]/g,'').replace(/ +/g,'_')}
function downloadLink(url,name){const a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();a.remove()}
function downloadImported(book){downloadLink(book.url,book.filename);notify('Original-PDF zum Speichern geöffnet.')}
function printBook(book,mode){
 const url=book.download[mode];const tab=window.open(url,'_blank');
 if(tab){try{tab.opener=null}catch(e){}}else downloadLink(url,safeName(book.title)+'_Broschuere_Druck.pdf');
 notify('Druck-PDF: A4 quer, beidseitig, kurze Kante wählen.');
}
function selectModalMode(mode){
 if(!modalBook)return;const book=modalBook,action=modalMode;$('modeDialog').close();
 if(book.custom){downloadCustom(book,mode,action);return}
 if(action==='download'){downloadBytes(book.download[mode],safeName(book.title)+'_Broschuere_'+(mode==='bw'?'Schwarz_Weiss':'Farbig')+'.pdf');notify('PDF zum Herunterladen bereit.')}
 else printBook(book,mode)
}
window.addEventListener('afterprint',()=>{$('printRoot').innerHTML=''});
// IndexedDB keeps imported PDF files locally when supported by the browser. No upload.
let db=null;
async function openDB(){
 try{db=await new Promise((resolve,reject)=>{const rq=indexedDB.open('bookora_pdfs',2);rq.onupgradeneeded=()=>{if(!rq.result.objectStoreNames.contains('books'))rq.result.createObjectStore('books',{keyPath:'id'});if(!rq.result.objectStoreNames.contains('projects'))rq.result.createObjectStore('projects',{keyPath:'id'})};rq.onsuccess=()=>resolve(rq.result);rq.onerror=()=>reject(rq.error)});
 const list=await new Promise((resolve,reject)=>{const rq=db.transaction('books','readonly').objectStore('books').getAll();rq.onsuccess=()=>resolve(rq.result);rq.onerror=()=>reject(rq.error)});
 for(const item of list){if(item.blob instanceof Blob)imports.push({...item,url:URL.createObjectURL(item.blob),imported:true,author:'Eigene PDF',category:'PDF',description:''})}
 await loadDBProjects();renderLibrary();
 }catch(e){db=null;}
}
async function addPDF(file){
 if(!file||!(/\.pdf$/i.test(file.name)||file.type==='application/pdf')){notify('Bitte wähle eine PDF-Datei.');return}
 if(file.size>80*1024*1024){notify('Bitte importiere eine PDF unter 80 MB.');return}
 const id='pdf-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);const item={id,title:file.name.replace(/\.pdf$/i,'').replace(/_/g,' '),filename:file.name,blob:file};
 imports.push({...item,url:URL.createObjectURL(file),imported:true,author:'Eigene PDF',category:'PDF',description:''});
 let saved=false;if(db){try{await new Promise((resolve,reject)=>{const tx=db.transaction('books','readwrite');tx.objectStore('books').put(item);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=reject});saved=true}catch(e){}}
 setView('imports');notify(saved?'PDF lokal hinzugefügt.':'PDF für diese Sitzung hinzugefügt.');
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button');
 if(!target)return;
 if(target.dataset.edit){openEditor(target.dataset.edit);return}
 if(target.dataset.delete){removeProject(target.dataset.delete);return}
 if(target.dataset.read){openBook(getBook(target.dataset.read));return}
 if(target.dataset.favorite){toggleFav(target.dataset.favorite);return}
 if(target.dataset.download){modal(getBook(target.dataset.download),'download');return}
 if(target.dataset.view){setView(target.dataset.view);return}
 if(target.dataset.genre){setGenre(target.dataset.genre);return}
 if(target.dataset.jump!==undefined&&target.closest('#bookStage')){go(Number(target.dataset.jump));return}
});
$('searchBox').addEventListener('input',e=>{query=e.target.value;renderLibrary()});$('bookSort').onchange=e=>{sortOrder=e.target.value;renderLibrary()};
$('clearSearch').onclick=()=>{$('searchBox').value='';query='';renderLibrary();$('searchBox').focus()};
$('homeButton').onclick=()=>setView('library');
$('heroRead').onclick=$('heroCover').onclick=()=>openBook(getBook('bruecke-der-sieben-winde'));$('heroDownload').onclick=()=>modal(getBook('bruecke-der-sieben-winde'),'download');
$('importButton').onclick=()=>$('pdfInput').click();$('pdfInput').onchange=e=>{addPDF(e.target.files[0]);e.target.value=''};
$('readerBack').onclick=closeReader;$('colorMode').onclick=()=>changeMode('color');$('bwMode').onclick=()=>changeMode('bw');
$('prevPage').onclick=()=>go(pageIndex-(single?1:2));$('nextPage').onclick=()=>go(pageIndex+(single?1:2));
$('pageSeek').addEventListener('change',e=>go(Number(e.target.value)-1,false));
$('viewToggle').onclick=()=>{if(innerWidth<540&&!single){single=true}else if(innerWidth<540&&single){notify('Auf kleinen Bildschirmen ist die Einzelseite am besten lesbar.');return}else single=!single;renderReader({record:false})};
$('nightButton').onclick=()=>{userState.night=!userState.night;save();updateToolbar()};
$('fontDown').onclick=()=>{fontScale=Math.max(.85,Math.round((fontScale-.1)*100)/100);userState.font=fontScale;save();$('bookStage').style.setProperty('--font-scale',fontScale);updateToolbar()};
$('fontUp').onclick=()=>{fontScale=Math.min(1.35,Math.round((fontScale+.1)*100)/100);userState.font=fontScale;save();$('bookStage').style.setProperty('--font-scale',fontScale);updateToolbar()};
$('markButton').onclick=()=>{if(!activeBook)return;if(userState.marks[activeBook.id]===pageIndex){delete userState.marks[activeBook.id];notify('Lesezeichen entfernt.')}else{userState.marks[activeBook.id]=pageIndex;notify('Lesezeichen gesetzt.')}save();updateToolbar()};
$('jumpMark').onclick=()=>go(userState.marks[activeBook.id]??0);
$('downloadButton').onclick=()=>modal(activeBook,'download');$('printButton').onclick=()=>modal(activeBook,'print');
$('closeDialog').onclick=()=>$('modeDialog').close();$('chooseColor').onclick=()=>selectModalMode('color');$('chooseBW').onclick=()=>selectModalMode('bw');
$('modeDialog').addEventListener('click',e=>{if(e.target===$('modeDialog'))$('modeDialog').close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeBook&&!$('modeDialog').open)closeReader();if(activeBook&&!activeBook.imported&&!$('modeDialog').open&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName)){if(e.key==='ArrowRight'){e.preventDefault();go(pageIndex+(single?1:2))}if(e.key==='ArrowLeft'){e.preventDefault();go(pageIndex-(single?1:2))}}});
let downX=0,downY=0;$('bookStage').addEventListener('touchstart',e=>{downX=e.changedTouches[0].clientX;downY=e.changedTouches[0].clientY},{passive:true});
$('bookStage').addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-downX,dy=e.changedTouches[0].clientY-downY;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.4)go(pageIndex+(dx<0?1:-1)*(single?1:2))},{passive:true});
window.addEventListener('resize',()=>{if(activeBook&&!activeBook.imported&&innerWidth<540&&!single){single=true;renderReader({record:false})}});
// Local book workshop. Projects remain editable independently of their print PDFs.
const projectKey='bookora_projects_v1';
let projects=[],customBooks=[],editorDraft=null,editorOriginal='',editorBusy=false,exportBusy=false,deletedProjects={};
const coverOptions=['plain','watch','lighthouse','map','garden','space','upload'];
const uid=()=> 'own-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
const clone=o=>JSON.parse(JSON.stringify(o));
const validImage=s=>typeof s==='string'&&s.length<=4500000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s)?s:'';
function cleanProject(raw,keepId=false){
 const val=(x,n)=>String(x??'').slice(0,n);
 const sections=Array.isArray(raw.sections)?raw.sections.slice(0,80).map(s=>s&&s.kind==='image'?{kind:'image',title:val(s.title,100),caption:val(s.caption,350),image:validImage(s.image),coloring:!!s.coloring}:{kind:'text',title:val(s?.title,100),text:val(s?.text,40000)}):[];
 return {id:keepId&&/^own-[a-z0-9-]+$/.test(raw.id)?raw.id:uid(),title:val(raw.title,120),subtitle:val(raw.subtitle,150),author:val(raw.author,80),illustrator:val(raw.illustrator,80),year:Math.min(9999,Math.max(1,parseInt(raw.year)||new Date().getFullYear())),category:genres.slice(1).includes(raw.category)?raw.category:'Abenteuer',description:val(raw.description,1500),toc:raw.toc!==false,theme:/^#[0-9a-f]{6}$/i.test(raw.theme)?raw.theme:'#315f50',coverChoice:coverOptions.includes(raw.coverChoice)?raw.coverChoice:'plain',coverData:validImage(raw.coverData),sections,updatedAt:Number(raw.updatedAt)||0};
}
function freshProject(){return cleanProject({title:'',author:'Safa Yildiz',illustrator:'Safa Yildiz',sections:[{kind:'text',title:'Kapitel 1',text:''}]})}
function ctx2d(){const c=document.createElement('canvas');return c.getContext('2d')}
let measureCtx=null;
function wrapWords(text,width,ctx){
 const result=[];for(const para of String(text).replace(/\r/g,'').split('\n')){
  if(!para.trim()){result.push('');continue}
  let line='';for(let word of para.trim().split(/\s+/)){
   if(ctx.measureText(line+(line?' ':'')+word).width<=width){line+=(line?' ':'')+word;continue}
   if(line){result.push(line);line=''}
   if(ctx.measureText(word).width<=width){line=word;continue}
   for(const ch of word){if(line&&ctx.measureText(line+ch).width>width){result.push(line);line=''}line+=ch}
  }if(line)result.push(line);
 }return result;
}
function textPages(text){
 const ctx=measureCtx||(measureCtx=ctx2d());ctx.font='34px Georgia, serif';
 const lines=wrapWords(text,970,ctx), pages=[];
 for(let i=0;i<lines.length;i+=25){const chunk=lines.slice(i,i+25);let paras=[],p=[];for(const l of chunk){if(l===''){if(p.length)paras.push(p.join(' '));p=[]}else p.push(l)}if(p.length)paras.push(p.join(' '));pages.push({lines:chunk,paragraphs:paras.length?paras:['']})}
 return pages.length?pages:[{lines:[''],paragraphs:['']}];
}
function planPages(p){
 const pages=[{type:'cover'}], toc=[];
 if(p.toc)pages.push({type:'toc',title:'Inhaltsverzeichnis',chapters:[]});
 const tocCount=p.toc?Math.max(1,Math.ceil(p.sections.length/14)):0;
 for(let i=1;i<tocCount;i++)pages.push({type:'toc',title:'Inhaltsverzeichnis',chapters:[]});
 let chapter=0;
 for(let n=0;n<p.sections.length;n++){
  const s=p.sections[n],title=s.title.trim()||(s.kind==='text'?'Kapitel '+(chapter+1):'Illustration');
  toc.push({title,page:pages.length+1});
  if(s.kind==='image'){pages.push({type:s.coloring?'coloring':'art',title,caption:s.caption,art:p.id+'-image-'+n});continue}
  chapter++;textPages(s.text).forEach((part,i)=>pages.push({type:'story',label:'Kapitel '+chapter+(i?' · Fortsetzung':''),title,...part}));
 }
 for(let i=0;i<tocCount;i++)pages[i+1].chapters=toc.slice(i*14,(i+1)*14);
 const pad=(4-((pages.length+1)%4))%4;for(let i=0;i<pad;i++)pages.push({type:'blank'});
 pages.push({type:'back',title:p.title,description:p.description});return {pages,pad};
}
function canvasImage(color){
 const c=document.createElement('canvas');c.width=600;c.height=820;const x=c.getContext('2d');
 const grad=x.createLinearGradient(0,0,600,820);grad.addColorStop(0,color);grad.addColorStop(1,'#182f29');x.fillStyle=grad;x.fillRect(0,0,600,820);
 x.strokeStyle='#ffffff88';x.lineWidth=3;x.strokeRect(43,43,514,734);x.strokeStyle='#ffffff38';x.strokeRect(62,62,476,696);
 x.fillStyle='#ffffff32';x.beginPath();x.arc(300,410,130,0,Math.PI*2);x.fill();x.strokeStyle='#ffffff99';x.beginPath();x.arc(300,410,110,0,Math.PI*2);x.stroke();
 return c.toDataURL('image/jpeg',.91)
}
function buildCustomBook(p){
 const plan=planPages(p),art=p.coverChoice==='upload'&&p.coverData?p.id+'-cover':coverOptions.includes(p.coverChoice)&&!['upload','plain'].includes(p.coverChoice)?p.coverChoice:p.id+'-cover';
 if(art===p.id+'-cover'){const src=p.coverData&&p.coverChoice==='upload'?p.coverData:canvasImage(p.theme);assets[art]={color:src,bw:src}}
 p.sections.forEach((s,n)=>{if(s.kind==='image')assets[p.id+'-image-'+n]={color:s.image,bw:s.image}});
 return {...p,art,pages:plan.pages,custom:true,personal:false};
}
function rebuildCustomBooks(){for(const k of Object.keys(assets))if(k.startsWith('own-'))delete assets[k];customBooks=projects.map(buildCustomBook)}
function loadLocalProjects(){
 try{const saved=JSON.parse(localStorage.getItem(projectKey)||'null');if(saved){deletedProjects=saved.deleted||{};projects=(Array.isArray(saved.projects)?saved.projects:[]).filter(p=>p&&p.title&&p.author&&!deletedProjects[p.id]).flatMap(p=>{try{return [cleanProject(p,true)]}catch(e){return []}});rebuildCustomBooks()}}catch(e){console.warn('Lokale Bücher konnten nicht vollständig geladen werden.',e)}
}
async function loadDBProjects(){
 try{const all=await new Promise((resolve,reject)=>{const rq=db.transaction('projects','readonly').objectStore('projects').getAll();rq.onsuccess=()=>resolve(rq.result);rq.onerror=()=>reject(rq.error)});
 const map=new Map(projects.map(p=>[p.id,p]));
 for(const p of all){if(p.deleted){deletedProjects[p.id]=Math.max(deletedProjects[p.id]||0,p.updatedAt||0);if((map.get(p.id)?.updatedAt||0)<=p.updatedAt)map.delete(p.id)}else if(p.title&&p.author&&p.updatedAt>(deletedProjects[p.id]||0)&&(!map.has(p.id)||map.get(p.id).updatedAt<p.updatedAt))map.set(p.id,cleanProject(p,true))}
 projects=[...map.values()];rebuildCustomBooks();renderLibrary()
 }catch(e){}
}
async function storeProject(item){
 let local=false,idb=false;try{localStorage.setItem(projectKey,JSON.stringify({projects,deleted:deletedProjects}));local=true}catch(e){}
 if(db){try{await new Promise((resolve,reject)=>{const tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(item);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=reject});idb=true}catch(e){}}
 return local||idb;
}
const editorFields={editTitle:'title',editSubtitle:'subtitle',editAuthor:'author',editIllustrator:'illustrator',editYear:'year',editCategory:'category',editDescription:'description',editTheme:'theme',editCoverChoice:'coverChoice'};
function openEditor(id){
 const p=projects.find(x=>x.id===id);editorDraft=p?clone(p):freshProject();editorOriginal=JSON.stringify(editorDraft);editorBusy=false;
 $('libraryView').hidden=true;$('readerView').hidden=true;$('editorView').hidden=false;
 $('editorTitle').textContent=p?'Buch bearbeiten':'Eigenes Buch erstellen';
 fillEditor();window.scrollTo(0,0);$('editTitle').focus();
}
function fillEditor(){
 for(const [id,key] of Object.entries(editorFields))$(id).value=editorDraft[key];
 $('editToc').checked=editorDraft.toc;$('editorStorageStatus').textContent='';renderSections();updateEditorPreview()
}
function renderSections(){
 $('editorSections').innerHTML=editorDraft.sections.map((s,i)=>'<div class="chapter-card"><div class="chapter-head"><strong>'+(s.kind==='image'?'Bildseite':'Kapitel')+' '+(i+1)+'</strong><div class="chapter-controls"><button data-section="'+i+'" data-op="up" aria-label="Nach oben" '+(i===0?'disabled':'')+'>↑</button><button data-section="'+i+'" data-op="down" aria-label="Nach unten" '+(i===editorDraft.sections.length-1?'disabled':'')+'>↓</button><button class="danger" data-section="'+i+'" data-op="remove" aria-label="Seite löschen">×</button></div></div><div class="edit-field"><label>Titel</label><input data-index="'+i+'" data-field="title" maxlength="100" value="'+esc(s.title)+'" placeholder="'+(s.kind==='image'?'Illustration':'Kapitelüberschrift')+'"></div>'+
 (s.kind==='text'?'<div class="edit-field"><label>Dein Text</label><textarea data-index="'+i+'" data-field="text" maxlength="40000" placeholder="Es war einmal …">'+esc(s.text)+'</textarea></div>':'<label class="editor-file-label">Bild auswählen<input type="file" data-index="'+i+'" data-field="image" accept="image/png,image/jpeg,image/webp,image/gif"></label>'+(s.image?'<br><img class="picture-preview" src="'+s.image+'" alt="Bildvorschau">':'<p class="chapter-empty">Noch kein Bild ausgewählt.</p>')+'<div class="edit-field"><label>Bildunterschrift</label><input data-index="'+i+'" data-field="caption" maxlength="350" value="'+esc(s.caption)+'"></div><label class="edit-check"><input type="checkbox" data-index="'+i+'" data-field="coloring" '+(s.coloring?'checked':'')+'> Als Ausmalbild kennzeichnen</label>')+'</div>').join('')||'<p class="editor-info">Füge dein erstes Kapitel oder eine Bildseite hinzu.</p>';
}
function updateEditorPreview(){
 if(!editorDraft)return;const p=editorDraft;
 $('editorCoverTitle').textContent=p.title||'Dein Buchtitel';$('editorCoverAuthor').textContent=p.author||'Autor / Autorin';
 $('editorCover').style.background='linear-gradient(140deg,'+p.theme+',#193e35)';
 const src=p.coverChoice==='upload'?p.coverData:p.coverChoice==='plain'?'':imageSrc(p.coverChoice);
 $('editorCoverImage').hidden=!src;if(src)$('editorCoverImage').src=src;else $('editorCoverImage').removeAttribute?.('src');
 $('removeCover').hidden=!p.coverData;
 const {pages,pad}=planPages(p);$('editorPageCount').textContent=pages.length;$('editorSheetCount').textContent=pages.length/4;$('editorPadNote').textContent=pad?pad+' Leerseite'+(pad===1?'':'n')+' für die Broschürenbindung.':'Keine zusätzlichen Leerseiten nötig.';
}
function addSection(kind){
 if(editorDraft.sections.length>=80){notify('Maximal 80 Kapitel und Bildseiten pro Buch.');return}
 editorDraft.sections.push(kind==='image'?{kind:'image',title:'',caption:'',image:'',coloring:false}:{kind:'text',title:'',text:''});renderSections();updateEditorPreview();
}
function closeEditor(force=false){
 if(editorBusy)return;if(!force&&JSON.stringify(editorDraft)!==editorOriginal&&!window.confirm('Ungespeicherte Änderungen verwerfen?'))return;
 editorDraft=null;$('editorView').hidden=true;$('libraryView').hidden=false;renderLibrary();window.scrollTo(0,0)
}
async function readPicture(file){
 if(!file||!/^image\//.test(file.type)||file.size>25*1024*1024)throw Error('Bitte ein Bild unter 25 MB auswählen.');
 const u=URL.createObjectURL(file);try{
 const img=await loadPicture(u),c=document.createElement('canvas'),scale=Math.min(1,1500/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height));c.width=Math.max(1,Math.round((img.naturalWidth||img.width)*scale));c.height=Math.max(1,Math.round((img.naturalHeight||img.height)*scale));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.88)
 }finally{URL.revokeObjectURL(u)}
}
function validateProject(p){
 if(!p.title.trim()||!p.author.trim())throw Error('Bitte Buchtitel und Autor eintragen.');
 if(!p.sections.some(s=>s.kind==='image'?!!s.image:!!s.text.trim()))throw Error('Schreibe mindestens ein Kapitel oder füge ein Bild hinzu.');
 if(p.sections.some(s=>s.kind==='image'&&!s.image))throw Error('Bitte wähle für jede Bildseite ein Bild aus oder entferne die leere Bildseite.');
 if(p.coverChoice==='upload'&&!p.coverData)throw Error('Bitte lade ein Coverbild hoch oder wähle ein anderes Motiv.');
 if(planPages(p).pages.length>160)throw Error('Das Buch darf höchstens 160 A5-Seiten haben.');
}
async function saveEditor(read=false){
 if(editorBusy||!editorDraft)return;
 try{const p=cleanProject(editorDraft,true);validateProject(p);p.title=p.title.trim();p.author=p.author.trim();p.updatedAt=Date.now();editorBusy=true;$('editorSave').disabled=true;$('editorRead').disabled=true;
 projects=[...projects.filter(x=>x.id!==p.id),p];delete deletedProjects[p.id];rebuildCustomBooks();
 const persisted=await storeProject(p);editorDraft=clone(p);editorOriginal=JSON.stringify(p);
 editorBusy=false;$('editorSave').disabled=false;$('editorRead').disabled=false;
 closeEditor(true);setView('custom');notify(persisted?'Buch gespeichert.':'Buch nur für diese Sitzung gespeichert – sichere eine Projektdatei!');if(read)openBook(getBook(p.id));
 }catch(e){editorBusy=false;$('editorSave').disabled=false;$('editorRead').disabled=false;notify(e.message||'Speichern fehlgeschlagen.')}
}
async function removeProject(id){
 const p=projects.find(x=>x.id===id);if(!p||!window.confirm('„'+p.title+'“ wirklich löschen?'))return;
 projects=projects.filter(x=>x.id!==id);const stamp=Date.now();deletedProjects[id]=stamp;rebuildCustomBooks();delete userState.progress[id];delete userState.marks[id];userState.favorites=userState.favorites.filter(x=>x!==id);save();await storeProject({id,deleted:true,updatedAt:stamp});renderLibrary();notify('Buch gelöscht.')
}
function exportEditor(){
 if(!editorDraft)return;const blob=new Blob([JSON.stringify({format:'Bookora-Projekt',version:1,project:editorDraft})],{type:'application/json'}),url=URL.createObjectURL(blob);downloadLink(url,(safeName(editorDraft.title)||'Mein_Buch')+'.bookora.json');setTimeout(()=>URL.revokeObjectURL(url),20000);notify('Projektdatei bereit.')
}
async function importProject(file){
 try{if(!file||file.size>24*1024*1024)throw Error('Bitte eine Bookora-Projektdatei unter 24 MB auswählen.');const parsed=JSON.parse(await file.text());if(parsed.format!=='Bookora-Projekt'||parsed.version!==1||!parsed.project||!Array.isArray(parsed.project.sections))throw Error('Keine gültige Bookora-Projektdatei.');
 if(editorDraft&&JSON.stringify(editorDraft)!==editorOriginal&&!window.confirm('Aktuelles ungespeichertes Projekt ersetzen?'))return;
 if(!editorDraft)openEditor();editorDraft=cleanProject(parsed.project);editorOriginal='';fillEditor();notify('Projekt geladen. Speichere es als eigenes Buch.');
 }catch(e){notify(e.message||'Projekt konnte nicht geladen werden.')}
}
$('newBook').onclick=()=>openEditor();$('loadProject').onclick=()=>$('projectInput').click();$('editorBack').onclick=()=>closeEditor();$('editorSave').onclick=()=>saveEditor();$('editorRead').onclick=()=>saveEditor(true);
for(const [id,key] of Object.entries(editorFields))$(id).addEventListener('input',e=>{if(!editorDraft)return;editorDraft[key]=id==='editYear'?parseInt(e.target.value)||new Date().getFullYear():e.target.value;updateEditorPreview()});
$('editToc').onchange=e=>{editorDraft.toc=e.target.checked;updateEditorPreview()};
$('addTextPage').onclick=$('addTextBottom').onclick=()=>addSection('text');$('addImagePage').onclick=$('addImageBottom').onclick=()=>addSection('image');
$('editCoverFile').onchange=async e=>{const p=editorDraft;try{const result=await readPicture(e.target.files[0]);if(p!==editorDraft)return;p.coverData=result;p.coverChoice='upload';$('editCoverChoice').value='upload';updateEditorPreview()}catch(err){notify(err.message)}finally{e.target.value=''}};
$('removeCover').onclick=()=>{editorDraft.coverData='';editorDraft.coverChoice='plain';$('editCoverChoice').value='plain';updateEditorPreview()};
$('editorSections').addEventListener('input',e=>{const s=editorDraft?.sections[Number(e.target.dataset.index)],f=e.target.dataset.field;if(!s||!['title','text','caption','coloring'].includes(f))return;s[f]=f==='coloring'?e.target.checked:e.target.value;updateEditorPreview()});
$('editorSections').addEventListener('change',async e=>{if(e.target.dataset.field!=='image')return;const p=editorDraft,s=p?.sections[Number(e.target.dataset.index)];if(!s)return;try{const result=await readPicture(e.target.files[0]);if(p===editorDraft&&p.sections.includes(s)){s.image=result;renderSections();updateEditorPreview()}}catch(err){notify(err.message)}});
$('editorSections').addEventListener('click',e=>{const b=e.target.closest('button[data-op]');if(!b)return;const i=Number(b.dataset.section),a=editorDraft.sections,op=b.dataset.op;if(op==='remove'){if(a[i].text||a[i].image){if(!window.confirm('Diesen Inhalt entfernen?'))return}a.splice(i,1)}else{const j=i+(op==='up'?-1:1);if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]]}renderSections();updateEditorPreview()});
$('exportProject').onclick=exportEditor;$('importProjectEditor').onclick=()=>$('projectInput').click();$('projectInput').onchange=e=>{if(e.target.files[0])importProject(e.target.files[0]);e.target.value=''};
window.addEventListener('beforeunload',e=>{if(editorDraft&&JSON.stringify(editorDraft)!==editorOriginal){e.preventDefault();e.returnValue=''}});
function loadPicture(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('Ein Bild konnte nicht geladen werden.'));im.src=src})}
function bookletPairs(n){const out=[];for(let i=0;i<n/4;i++){out.push([n-1-i*2,i*2],[i*2+1,n-2-i*2])}return out}
function paintText(ctx,text,x,y,w,font,lineHeight,maxLines=100,align='left'){
 ctx.font=font;ctx.textAlign=align;const lines=wrapWords(text,w,ctx).slice(0,maxLines);for(const l of lines){ctx.fillText(l,x,y);y+=lineHeight}return y
}
function fitPicture(ctx,img,x,y,w,h){if(!img)return;const r=Math.min(w/img.width,h/img.height),iw=img.width*r,ih=img.height*r;ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih)}
async function drawProjectPage(ctx,book,i,offset,mode,cache){
 const pg=book.pages[i],theme=mode==='bw'?'#222':book.theme;ctx.save();ctx.translate(offset,0);ctx.fillStyle='#fff';ctx.fillRect(0,0,1169,1654);ctx.textBaseline='top';
 const picture=async key=>{const src=imageSrc(key,mode);if(!src)return null;if(!cache.has(src))cache.set(src,loadPicture(src));return cache.get(src)};
 const header=(label,title)=>{ctx.fillStyle=theme;paintText(ctx,label.toUpperCase(),94,82,980,'bold 24px Arial',29,1);const y=paintText(ctx,title,94,130,980,'bold 49px Georgia',56,3);ctx.strokeStyle='#bbc2b9';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(94,y+18);ctx.lineTo(1075,y+18);ctx.stroke();return y+45};
 const footer=()=>{ctx.fillStyle='#555';paintText(ctx,book.title,94,1550,850,'20px Arial',25,1);paintText(ctx,String(i+1),1075,1550,100,'bold 22px Arial',25,1,'right')};
 if(pg.type==='blank'){ctx.restore();return}
 if(pg.type==='cover'||pg.type==='back'){
  ctx.strokeStyle=theme;ctx.lineWidth=3;ctx.strokeRect(61,62,1047,1530);ctx.fillStyle=theme;
  if(pg.type==='cover'){
   let y=paintText(ctx,book.author,584,115,920,'bold 34px Arial',40,2,'center')+35;
   y=paintText(ctx,book.title,584,y,955,'bold 67px Georgia',74,5,'center')+15;
   y=paintText(ctx,book.subtitle,584,y,920,'32px Georgia',39,4,'center')+20;
   fitPicture(ctx,await picture(book.art),105,y,959,Math.max(160,1390-y));
  }else{
   let y=paintText(ctx,book.title,584,120,930,'bold 49px Georgia',56,4,'center')+45;
   ctx.fillStyle='#222';y=paintText(ctx,book.description,584,y,920,'26px Georgia',34,30,'center')+25;
   if(y<1170)fitPicture(ctx,await picture(book.art),180,y,809,1380-y)
  }
  ctx.fillStyle='#333';let by=1420;by=paintText(ctx,'Autor: '+book.author,584,by,950,'25px Arial',32,2,'center');if(book.illustrator)by=paintText(ctx,'Illustrator: '+book.illustrator,584,by,950,'25px Arial',32,2,'center');paintText(ctx,'1. Auflage · '+book.year,584,by,950,'bold 25px Arial',33,1,'center');
 }else if(pg.type==='story'){
  let y=header(pg.label,pg.title);ctx.fillStyle='#222';ctx.font='34px Georgia, serif';ctx.textAlign='left';for(const line of pg.lines){ctx.fillText(line,94,y);y+=45}footer();
 }else if(pg.type==='toc'){
  let y=header('Inhaltsverzeichnis','Inhalt');for(const ch of pg.chapters){ctx.fillStyle='#222';const end=paintText(ctx,ch.title,94,y,850,'29px Georgia',35,2);paintText(ctx,String(ch.page),1075,y,90,'bold 28px Arial',35,1,'right');y=Math.max(end+15,y+68)}footer();
 }else{
  let y=header(pg.type==='coloring'?'Ausmalbild':'Illustration',pg.title);ctx.fillStyle='#333';y=paintText(ctx,pg.caption,94,y,980,'29px Georgia',36,7)+20;fitPicture(ctx,await picture(pg.art),94,y,981,1500-y);footer()
 }ctx.restore()
}
function jpegBytes(url){const b=atob(url.split(',')[1]);const out=new Uint8Array(b.length);for(let i=0;i<b.length;i++)out[i]=b.charCodeAt(i);return out}
function pdfFromJpegs(jpegs){
 const encoder=new TextEncoder(),chunks=[],offsets=[0];let size=0;const push=v=>{const a=typeof v==='string'?encoder.encode(v):v;chunks.push(a);size+=a.length};
 function obj(n,body,bin){offsets[n]=size;push(n+' 0 obj\n'+body);if(bin){push('\nstream\n');push(bin);push('\nendstream')}push('\nendobj\n')}
 push('%PDF-1.4\n%Bookora\n');obj(1,'<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /Duplex /DuplexFlipShortEdge /PrintScaling /None >> >>');
 obj(2,'<< /Type /Pages /Count '+jpegs.length+' /Kids ['+jpegs.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
 jpegs.forEach((im,i)=>{const n=3+i*3,stream=encoder.encode('q 841.89 0 0 595.276 0 0 cm /Im0 Do Q\n');obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 841.89 595.276] /Resources << /XObject << /Im0 '+(n+2)+' 0 R >> >> /Contents '+(n+1)+' 0 R >>');obj(n+1,'<< /Length '+stream.length+' >>',stream);obj(n+2,'<< /Type /XObject /Subtype /Image /Width '+im.width+' /Height '+im.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.data.length+' >>',im.data)});
 const xref=size;push('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(chunks,{type:'application/pdf'})
}
async function customPDF(book,mode){
 const c=document.createElement('canvas');c.width=2338;c.height=1654;const ctx=c.getContext('2d'),cache=new Map(),jpegs=[];
 for(const [l,r] of bookletPairs(book.pages.length)){
  await drawProjectPage(ctx,book,l,0,mode,cache);await drawProjectPage(ctx,book,r,1169,mode,cache);
  if(mode==='bw'){const img=ctx.getImageData(0,0,c.width,c.height),d=img.data;for(let i=0;i<d.length;i+=4){const g=Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2]);d[i]=d[i+1]=d[i+2]=g}ctx.putImageData(img,0,0)}
  jpegs.push({width:c.width,height:c.height,data:jpegBytes(c.toDataURL('image/jpeg',.91))});
  await new Promise(resolve=>setTimeout(resolve,0));
 }return pdfFromJpegs(jpegs)
}
async function downloadCustom(book,mode,action){
 if(exportBusy){notify('Eine PDF wird bereits erstellt.');return}
 exportBusy=true;const tab=action==='print'?window.open('about:blank','_blank'):null;notify('Deine Broschüren-PDF wird erstellt …');
 try{const blob=await customPDF(book,mode),url=URL.createObjectURL(blob),filename=(safeName(book.title)||'Mein_Buch')+'_Broschuere_'+(mode==='bw'?'Schwarz_Weiss':'Farbig')+'.pdf';
 if(tab){tab.location.href=url;try{tab.opener=null}catch(e){}notify('Druck-PDF geöffnet: A4 quer, beidseitig, kurze Kante.')}else{downloadLink(url,filename);notify('PDF zum Herunterladen bereit.')}setTimeout(()=>URL.revokeObjectURL(url),120000)
 }catch(e){if(tab)tab.close();notify('PDF konnte nicht erstellt werden. '+e.message)}finally{exportBusy=false}
}
loadLocalProjects();

renderLibrary();openDB();

;

(()=>{
const $b=id=>document.getElementById(id);
const localVoices={};
const status={server:false,user:null,ai:false,tts:false,voices:localVoices};
let shared=[], revisions={}, speakerVoices={}, imgTarget=null, audioBook=null, chapters=[], segments=[], clips=[], audioIndex=0, busy=false, audioToken=0;
try{revisions=JSON.parse(localStorage.getItem('bookora_shared_revisions')||'{}')}catch{}
function setRev(id,n){revisions[id]=n;try{localStorage.setItem('bookora_shared_revisions',JSON.stringify(revisions))}catch{}}
function message(id,t){$b(id).textContent=t}
function serviceText(){return !status.server?'Website-Modus: Bücher, Editor und Geräte-Vorlesen funktionieren. KI benötigt den Bookora-Server.':status.authReady===false?'Server verbunden. In Vercel fehlen noch die zwei Kontopasswörter oder SESSION_SECRET.':!status.user?'Server verfügbar. Melde dich mit einem der beiden Konten an.':'Angemeldet als '+status.user+' · '+(status.provider||'OpenAI')+' (Buch/Bild): '+(status.ai?'konfiguriert':'API-Key fehlt')+' · KI-Stimmen (Hörbuch): '+(status.tts?'konfiguriert':'API-Key fehlt')+(status.shared===false?' · Gemeinsame Bibliothek: Datenbank noch nicht verbunden.':'')+'. API-Anfragen können Kosten verursachen.'}
async function api(route,body,bin=false){if(location.protocol==='file:')throw Error('Starte Bookora mit dem optionalen Server.');const r=await fetch(new URL(['localhost','127.0.0.1'].includes(location.hostname)?'api/'+route:'api/bookora?route='+encodeURIComponent(route),document.baseURI),{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});if(!r.ok){let j;try{j=await r.json()}catch{}throw Error(j?.error||'Server nicht erreichbar ('+r.status+').')}return bin?r.blob():r.json()}
async function check(){try{const r=await api('status');if(!('voices' in r))throw Error();Object.assign(status,r,{server:true})}catch{Object.assign(status,{server:false,user:null,ai:false,tts:false,voices:{},authReady:undefined,shared:undefined,provider:undefined})}for(const id of ['b2AccountInfo','b2CreateStatus','b2ImageStatus','b2AudioStatus'])message(id,serviceText());$b('b2Generate').disabled=!status.user||!status.ai;$b('b2ImageGo').disabled=!status.user||!status.ai;$b('b2RenderAudio').disabled=!status.user||!status.tts||!Object.keys(status.voices).length;$b('b2Login').hidden=!!status.user||!status.server;$b('b2Shared').hidden=!status.user;$b('b2Refresh').hidden=status.shared===false;$b('b2Publish').disabled=status.shared===false;$b('b2AccountBtn').textContent=status.user?'☷ '+status.user:'☷ Gemeinsam';return status}
async function account(){await check();$b('b2Account').showModal();if(status.user)await refreshShared()}
async function refreshShared(){
 const list=$b('b2ShareList');list.replaceChildren();
 if(!status.shared){list.textContent='Gemeinsame Online-Bibliothek noch nicht verbunden. Private Bücher bleiben auf diesem Gerät.';$b('b2Publish').disabled=true;return false}
 try{
 shared=(await api('library')).books;
 if(!shared.length)list.textContent='Noch keine veröffentlichten Bücher.';
 for(const rec of shared){
 const card=document.createElement('div');card.className='b2-item';const title=document.createElement('strong');title.textContent=rec.project.title;const info=document.createElement('p');info.textContent=rec.project.author+' · veröffentlicht von '+rec.author;
 const btn=document.createElement('button');btn.className='btn btn-soft';btn.textContent='Lesen / in Bibliothek übernehmen';btn.onclick=async()=>{try{const remote=await api('library/load',{id:rec.project.id});const p=cleanProject(remote.project,true);validateProject(p);const existing=projects.find(x=>x.id===p.id);if(existing&&!confirm('Lokale Fassung durch veröffentlichte Fassung ersetzen?'))return;projects=[...projects.filter(x=>x.id!==p.id),p];delete deletedProjects[p.id];await storeProject(p);setRev(p.id,remote.revision);rebuildCustomBooks();$b('b2Account').close();setView('custom');openBook(getBook(p.id))}catch(e){message('b2AccountInfo',e.message)}};
 const row=document.createElement('div');row.className='b2-row';row.append(btn);
 if(rec.author===status.user){const remove=document.createElement('button');remove.className='btn btn-plain';remove.textContent='Privat machen';remove.onclick=async()=>{if(!confirm('Veröffentlichung zurückziehen? Lokale Kopien bleiben.'))return;try{await api('library/delete',{id:rec.project.id,revision:rec.revision});setRev(rec.project.id,0);await refreshShared()}catch(e){message('b2AccountInfo',e.message)}};row.append(remove)}
 card.append(title,info,row);list.append(card)}
 const select=$b('b2PublishSelect');select.replaceChildren();projects.forEach(p=>select.add(new Option(p.title,p.id)));$b('b2Publish').disabled=!projects.length;renderLibrary();return true
 }catch(e){message('b2AccountInfo',e.message);return false}
}
async function smallImage(src,limit=700){if(!src)return src;const img=await loadPicture(src),c=document.createElement('canvas'),scale=Math.min(1,limit/Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height));c.width=Math.max(1,Math.round((img.naturalWidth||img.width)*scale));c.height=Math.max(1,Math.round((img.naturalHeight||img.height)*scale));const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.72)}
async function publish(p){
 await check();if(!status.user){await account();return}
 if(!status.shared){notify('Online-Veröffentlichung benötigt noch eine Datenbank. Dein Buch bleibt privat.');return}
 if(!confirm('Dieses Buch für beide Bookora-Konten veröffentlichen? Die private Originaldatei bleibt erhalten.'))return;
 try{const copy=clone(p);if(copy.coverData)copy.coverData=await smallImage(copy.coverData);for(const sec of copy.sections)if(sec.kind==='image'&&sec.image)sec.image=await smallImage(sec.image);if(JSON.stringify(copy).length>3500000)throw Error('Das Buch ist für die Veröffentlichung noch zu groß.');const r=await api('library',{project:copy,revision:revisions[p.id]||0});setRev(p.id,r.revision);await refreshShared();notify('In der gemeinsamen Bibliothek veröffentlicht.')}catch(e){notify(e.message)}
}
$b('b2Login').onsubmit=async e=>{e.preventDefault();try{await api('login',{name:$b('b2Name').value,password:$b('b2Pass').value});$b('b2Pass').value='';await check();await refreshShared()}catch(err){message('b2AccountInfo',err.message)}};
$b('b2Refresh').onclick=refreshShared;$b('b2Logout').onclick=async()=>{try{await api('logout',{});await check()}catch(e){message('b2AccountInfo',e.message)}};
$b('b2Publish').onclick=()=>{const p=projects.find(p=>p.id===$b('b2PublishSelect').value);if(p)publish(p)};
const toolbar=document.createElement('div');toolbar.className='b2-studio';toolbar.innerHTML='<div><h2>Dein Bookora Studio</h2><p>Schreibe selbst, lass die KI für dich schreiben oder höre ein Buch.</p></div><div class="b2-row"><button class="btn btn-primary" id="b2CreateBtn">✦ KI-Buch & Chat</button><button class="btn btn-plain" id="b3Manual">✎ Selbst schreiben</button><button class="btn btn-plain" id="b2AccountBtn">☷ Gemeinsam</button></div>';$b('hero').after(toolbar);
$b('b3Manual').onclick=()=>openEditor();
$b('newBook').onclick=()=>{chooser.showModal()};
const chooser=document.createElement('dialog');chooser.className='b2-dialog';chooser.innerHTML='<div class="dialog-head"><h2>Neues Buch erstellen</h2><button class="dialog-close" id="b3ChoiceClose">×</button></div><div class="b2-list"><button class="btn btn-primary" id="b3ChoiceAI">✦ KI erstellt automatisch</button><button class="btn btn-soft" id="b3ChoiceManual">✎ Manuell schreiben</button></div>';document.body.append(chooser);
$b('b3ChoiceClose').onclick=()=>chooser.close();$b('b3ChoiceAI').onclick=()=>{chooser.close();$b('b2CreateBtn').click()};$b('b3ChoiceManual').onclick=()=>{chooser.close();openEditor()};
const create=$b('b2Create');create.querySelector('h2').textContent='KI-Buchstudio & Chat';create.querySelector('.dialog-sub').textContent='Schreibe mit der KI über deine Idee oder lass Bookora ein Buch komplett selbst erfinden.';
const chatBox=document.createElement('section');chatBox.innerHTML='<div class="b2-row"><strong>Bookora KI-Chat</strong><button class="btn btn-plain" id="b3ChatReset">Neuer Chat</button></div><div id="b3ChatMessages" class="b2-list" style="max-height:300px;overflow:auto" aria-live="polite"></div><div class="edit-field"><label for="b3ChatInput">Nachricht an Bookora</label><textarea id="b3ChatInput" placeholder="Erfinde mir eine Buchidee über einen Drachen …" maxlength="3000"></textarea></div><div class="b2-row"><button class="btn btn-primary" id="b3ChatSend">Senden</button><button class="btn btn-soft" id="b3ChatUse">Chat als Buchidee nutzen</button></div>';
$b('b2CreateStatus').after(chatBox);
let chatHistory=[];
function drawChat(){const list=$b('b3ChatMessages');list.replaceChildren();for(const m of chatHistory){const div=document.createElement('div');div.className='b2-item';div.style.background=m.role==='user'?'#e4eee7':'#fafaf7';const label=document.createElement('strong');label.textContent=m.role==='user'?'Du':'Bookora KI';const text=document.createElement('p');text.textContent=m.text;div.append(label,text);list.append(div)}list.scrollTop=list.scrollHeight}
$b('b3ChatReset').onclick=()=>{if(busy)return;chatHistory=[];drawChat()};
$b('b3ChatUse').onclick=()=>{const idea=chatHistory.map(m=>(m.role==='user'?'Wunsch: ':'Vorschlag: ')+m.text).join('\n').slice(-6000);$b('b2Idea').value=idea;$b('b2Idea').focus()};
$b('b3ChatSend').onclick=async()=>{const text=$b('b3ChatInput').value.trim();if(!text||busy)return;await check();if(!status.user||!status.ai){message('b2CreateStatus','Bitte zuerst anmelden und Gemini verbinden.');return}chatHistory.push({role:'user',text});$b('b3ChatInput').value='';drawChat();busy=true;$b('b3ChatSend').disabled=true;message('b2CreateStatus','Bookora antwortet …');try{const r=await api('chat',{history:chatHistory.slice(-12)});chatHistory.push({role:'assistant',text:r.reply});drawChat();message('b2CreateStatus','Antwort erhalten. Du kannst den Chat als Buchidee übernehmen.')}catch(e){message('b2CreateStatus',e.message);chatHistory.pop();$b('b3ChatInput').value=text;drawChat()}finally{busy=false;$b('b3ChatSend').disabled=false}};
const ideaField=$b('b2Idea').closest('.edit-field');ideaField.querySelector('label').textContent='Buchidee (freiwillig)';$b('b2Idea').placeholder='Leer lassen: Die KI erfindet Titel, Figuren und Geschichte selbst.';
const opt=document.createElement('label');opt.className='edit-check';opt.innerHTML='<input id="b3AutoImages" type="checkbox" style="width:auto"> Cover und passende Kapitelbilder automatisch erstellen (zusätzliche KI-Anfragen)';$b('b2Style').closest('.edit-field').after(opt);
$b('b2Generate').textContent='✦ Buch automatisch erstellen & privat speichern';
$b('b2LoginFromCreate').textContent='Anmelden';
$b('b2CreateBtn').onclick=async()=>{await check();create.showModal()};$b('b2AccountBtn').onclick=account;$b('b2LoginFromCreate').onclick=()=>{create.close();account()};
$b('b2Generate').onclick=async()=>{if(busy)return;await check();if(!status.user||!status.ai){message('b2CreateStatus','Bitte zuerst anmelden.');return}const idea=$b('b2Idea').value.trim()||chatHistory.map(m=>m.text).join('\n').slice(-6000);const autoImages=$b('b3AutoImages').checked,count=Number($b('b2Count').value);if(!confirm('Buch mit KI erstellen? '+(autoImages?'Zusätzlich bis zu '+(count+1)+' Bilder. ':'')+'API-Kosten möglich.'))return;const btn=$b('b2Generate');btn.disabled=true;busy=true;message('b2CreateStatus','Die KI schreibt dein Buch …');try{const format=$b('b2Format').value;const r=await api('book',{idea,format,audience:$b('b2Audience').value,count,language:$b('b2Lang').value,style:$b('b2Style').value});const p=freshProject();p.title=String(r.title).slice(0,120);p.subtitle=String(r.subtitle||'').slice(0,150);p.description=String(r.description||'').slice(0,1500);p.author=status.user;p.illustrator='';p.category=format==='Roman'?'Abenteuer':'Kinderbuch';p.toc=format!=='Bilderbuch';p.sections=r.chapters.map(c=>({kind:'text',title:String(c.title).slice(0,100),text:String(c.text).slice(0,40000),illustrationPrompt:String(c.illustrationPrompt||'').slice(0,6000)}));p.updatedAt=Date.now();validateProject(p);projects.push(p);rebuildCustomBooks();const persisted=await storeProject(p);let issue=persisted?'':'Speicher auf diesem Gerät voll. Bitte als Projektdatei sichern.';if(autoImages){try{message('b2CreateStatus','Buch gespeichert. Erstelle Cover …');const cover=validImage((await api('image',{prompt:'Buchcover ohne Schrift. '+p.title+' — '+p.description+' — '+p.sections[0].illustrationPrompt})).image);if(!cover)throw Error('Kein gültiges Cover.');p.coverData=await smallImage(cover,1000);p.coverChoice='upload';p.updatedAt=Date.now();await storeProject(p);const texts=[...p.sections];for(let i=0;i<texts.length;i++){message('b2CreateStatus','Illustration '+(i+1)+' von '+texts.length+' …');const c=texts[i];const img=validImage((await api('image',{prompt:c.illustrationPrompt})).image);if(!img)throw Error('Kein gültiges Bild.');p.sections.splice(p.sections.indexOf(c)+1,0,{kind:'image',title:c.title,caption:'',image:await smallImage(img,1000),coloring:false});p.updatedAt=Date.now();await storeProject(p)}}catch(e){issue=e.message}}rebuildCustomBooks();create.close();setView('custom');notify(issue?'Buch privat gespeichert. Bilder teilweise fertig: '+issue:'Dein Buch wurde privat in der Bibliothek gespeichert.')}catch(e){message('b2CreateStatus',e.message)}finally{busy=false;btn.disabled=false}};
const originalClean=cleanProject;cleanProject=function(raw,keepId=false){const p=originalClean(raw,keepId);p.sections.forEach((s,i)=>{if(s.kind==='text'&&typeof raw.sections?.[i]?.illustrationPrompt==='string')s.illustrationPrompt=raw.sections[i].illustrationPrompt.slice(0,6000)});return p};
const batchBtn=document.createElement('button');batchBtn.className='btn btn-plain b2-action';batchBtn.textContent='✦ Alle Kapitel illustrieren';$b('addImageBottom').after(batchBtn);
batchBtn.onclick=async()=>{if(!editorDraft)return;await check();if(!status.user||!status.ai){notify('Melde dich an und richte zuerst die KI-API ein.');return}const draft=editorDraft, targets=draft.sections.filter((x,i,a)=>x.kind==='text'&&a[i+1]?.kind!=='image');if(!targets.length){notify('Alle Kapitel haben bereits eine Bildseite.');return}if(targets.length+draft.sections.length>80){notify('Maximal 80 Kapitel und Bildseiten.');return}if(!confirm(targets.length+' KI-Bilder erzeugen? Jede Illustration verursacht mögliche API-Kosten.'))return;batchBtn.disabled=true;editorBusy=true;$b('editorSave').disabled=true;$b('editorRead').disabled=true;try{for(let i=0;i<targets.length;i++){const chapter=targets[i];batchBtn.textContent='Illustration '+(i+1)+' / '+targets.length;const r=await api('image',{prompt:'Buchillustration ohne Text. '+(chapter.illustrationPrompt||draft.title+' — '+chapter.title+' — '+chapter.text.slice(0,2500))});const img=validImage(r.image);if(!img)throw Error('Ungültiges Bild empfangen.');draft.sections.splice(draft.sections.indexOf(chapter)+1,0,{kind:'image',title:chapter.title,caption:'',image:img,coloring:false});renderSections();updateEditorPreview()}notify('Alle Kapitel illustriert.')}catch(e){notify(e.message+' Bereits fertige Bilder bleiben erhalten.')}finally{batchBtn.disabled=false;editorBusy=false;$b('editorSave').disabled=false;$b('editorRead').disabled=false;batchBtn.textContent='✦ Alle Kapitel illustrieren'}};
const origRender=renderSections;renderSections=function(){origRender();if(!editorDraft)return;Array.from($b('editorSections').querySelectorAll('.chapter-card')).forEach((el,i)=>{const s=editorDraft.sections[i];const b=document.createElement('button');b.className='btn btn-soft b2-action';b.textContent=s.kind==='image'?'✦ KI-Bild für diese Seite':'✦ Illustration zu diesem Kapitel';b.onclick=()=>openImage(s);el.append(b)})};
const coverButton=document.createElement('button');coverButton.className='btn btn-soft b2-action';coverButton.textContent='✦ KI-Cover erstellen';$b('removeCover').after(coverButton);coverButton.onclick=()=>openImage(null);
async function openImage(section){imgTarget={draft:editorDraft,section};const p=editorDraft;const text=section?.illustrationPrompt||((section?.title||p.title)+' — '+(section?.text||section?.caption||p.description).slice(0,2500));$b('b2ImagePrompt').value='Buchillustration ohne Text. '+text;await check();$b('b2Image').showModal()}
$b('b2ImageGo').onclick=async()=>{const target=imgTarget,prompt=$b('b2ImagePrompt').value.trim();if(!prompt||!confirm('Jetzt ein KI-Bild erzeugen? API-Kosten möglich.'))return;busy=true;$b('b2ImageGo').disabled=true;message('b2ImageStatus','Illustration wird erzeugt …');try{const r=await api('image',{prompt});if(editorDraft!==target.draft)throw Error('Das Buch wurde inzwischen gewechselt.');const img=validImage(r.image);if(!img)throw Error('Ungültiges Bild empfangen.');if(!target.section){editorDraft.coverData=img;editorDraft.coverChoice='upload';$b('editCoverChoice').value='upload'}else{const i=editorDraft.sections.indexOf(target.section);if(i<0)throw Error('Kapitel wurde entfernt.');if(target.section.kind==='image')target.section.image=img;else{if(editorDraft.sections.length>=80)throw Error('Maximal 80 Inhalte.');editorDraft.sections.splice(i+1,0,{kind:'image',title:target.section.title,caption:'',image:img,coloring:false})}}renderSections();updateEditorPreview();$b('b2Image').close();notify('Illustration eingefügt.')}catch(e){message('b2ImageStatus',e.message)}finally{busy=false;$b('b2ImageGo').disabled=false}};
const origLibrary=renderLibrary;renderLibrary=function(){origLibrary();document.querySelectorAll('#bookGrid .book-card').forEach(el=>{const id=el.querySelector('[data-read]')?.dataset.read,b=getBook(id);if(!b||b.imported)return;const a=document.createElement('button');a.className='btn btn-plain b2-action';a.style.width='100%';a.textContent='♫ Hören / KI-Stimmen';a.onclick=()=>openAudio(b);el.append(a);if(b.custom){const p=projects.find(x=>x.id===id);const badge=document.createElement('div');badge.className='b2-label';badge.textContent=revisions[id]?'Veröffentlichte Version vorhanden':'Privat · nur auf diesem Gerät';el.append(badge);const pub=document.createElement('button');pub.className='btn btn-plain b2-action';pub.style.width='100%';pub.textContent=revisions[id]?'Veröffentlichung verwalten':'Veröffentlichen';pub.onclick=()=>{if(revisions[id])account();else publish(p)};el.append(pub)}})};
const listen=document.createElement('button');listen.className='btn btn-plain';listen.textContent='♫ Hörbuch';$b('readerActions').prepend(listen);listen.onclick=()=>{if(activeBook&&!activeBook.imported)openAudio(activeBook);else notify('Importierte PDFs haben noch keine Texterkennung.')};
function voiceOptions(select,selected){select.replaceChildren();Object.entries(status.voices||localVoices).forEach(([id,label])=>select.add(new Option(label,id)));if(selected&&Object.hasOwn(status.voices,selected))select.value=selected;else if(select.options.length)select.selectedIndex=0;else select.add(new Option('Keine KI-Stimmen verbunden',''))}
function splitText(text,paragraph=false){let list=paragraph?text.split(/\n+/).filter(t=>t.trim()):[text];return list.flatMap(t=>{const out=[];while(t.length>950){let i=t.lastIndexOf(' ',950);if(i<100)i=950;out.push(t.slice(0,i));t=t.slice(i).trimStart()}if(t.trim())out.push(t.trim());return out})}
function getChapters(b){if(b.custom)return b.sections.filter(s=>s.kind==='text').map(s=>({title:s.title,text:s.text}));const out=[];for(const p of b.pages||[]){if(p.type!=='story')continue;const text=(p.paragraphs||p.lines||[]).join('\n');if(out.at(-1)?.title===p.title)out.at(-1).text+='\n'+text;else out.push({title:p.title,text})}return out}
const audioDB=new Promise(resolve=>{try{const r=indexedDB.open('bookora_audio_v2',1);r.onupgradeneeded=()=>r.result.createObjectStore('audio');r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null)}catch{resolve(null)}});
async function audioCache(k,blob){const db=await audioDB;if(!db)return null;return new Promise(resolve=>{try{const tx=db.transaction('audio',blob?'readwrite':'readonly'),store=tx.objectStore('audio'),r=blob?store.put(blob,k):store.get(k);r.onsuccess=()=>resolve(blob||r.result||null);r.onerror=()=>resolve(null)}catch{resolve(null)}})}
function cacheKey(s){return JSON.stringify([s.text,s.voice,$b('b2Tone').value])}
function resetClips(){audioToken++;$b('b2Player').pause();$b('b2Player').removeAttribute('src');$b('b2Player').load();clips.forEach(c=>c?.url&&URL.revokeObjectURL(c.url));clips=[];audioIndex=0;$b('b2DownloadAudio').disabled=true;message('b2Now','Noch kein Hörbuch geladen');message('b2AudioCount','');window.speechSynthesis?.cancel()}
function renderSegments(){const list=$b('b2Segments');list.replaceChildren();segments.forEach((s,i)=>{const el=document.createElement('div');el.className='b2-item';const label=document.createElement('strong');label.textContent='Abschnitt '+(i+1);const role=document.createElement('input');role.placeholder='Figur / Erzähler';role.value=s.role||'Erzähler';role.setAttribute('aria-label','Figur Abschnitt '+(i+1));role.onchange=()=>{s.role=role.value.trim()||'Erzähler';if(speakerVoices[s.role])s.voice=speakerVoices[s.role];resetClips();renderSegments()};const p=document.createElement('p');p.textContent=s.text.length>200?s.text.slice(0,200)+'…':s.text;const v=document.createElement('select');v.setAttribute('aria-label','Stimme Abschnitt '+(i+1));voiceOptions(v,s.voice);v.onchange=()=>{s.voice=v.value;speakerVoices[s.role]=s.voice;segments.forEach(x=>{if(x.role===s.role)x.voice=s.voice});resetClips();renderSegments()};el.append(label,p,role,v);list.append(el)})}
function setSegments(paragraph=false){resetClips();const ch=chapters[Number($b('b2Chapter').value)];segments=ch?splitText(ch.text,paragraph).map(text=>({text,role:'Erzähler',voice:speakerVoices['Erzähler']||$b('b2DefaultVoice').value})):[];renderSegments()}
async function openAudio(b){resetClips();audioBook=b;speakerVoices={};chapters=getChapters(b);if(!chapters.length){notify('Dieses Buch enthält keine vorlesbaren Kapitel.');return}await check();updateDeviceVoices();if(status.user&&status.tts){try{status.voices=(await api('voices')).voices;$b('b2RenderAudio').disabled=!Object.keys(status.voices).length;if(!Object.keys(status.voices).length)message('b2AudioStatus','Keine KI-Stimmen verfügbar. Du kannst die Gerätestimme nutzen.')}catch(e){message('b2AudioStatus',e.message)}}message('b2AudioTitle',b.title+' · '+b.author);const c=$b('b2Chapter');c.replaceChildren();chapters.forEach((ch,i)=>c.add(new Option(ch.title||'Kapitel '+(i+1),i)));voiceOptions($b('b2DefaultVoice'),'gemini:Aoede');setSegments();$b('b2Audio').showModal()}
$b('b2Chapter').onchange=()=>setSegments();$b('b2Split').onclick=()=>setSegments(true);$b('b2Tone').onchange=resetClips;$b('b2ApplyVoice').onclick=()=>{segments.forEach(s=>{s.voice=$b('b2DefaultVoice').value;speakerVoices[s.role]=s.voice});resetClips();renderSegments()};
function playClip(i,autoplay=false){if(!clips[i])return;audioIndex=i;$b('b2Player').src=clips[i].url;message('b2Now',chapters[Number($b('b2Chapter').value)].title+' · '+(clips[i].role||'Erzähler')+' · Abschnitt '+(i+1));message('b2AudioCount',(i+1)+' / '+clips.length+' · KI-generierte Stimme');$b('b2DownloadAudio').disabled=false;if(autoplay)$b('b2Player').play().catch(()=>{})}
$b('b2Player').onended=()=>{if(audioIndex+1<clips.length)playClip(audioIndex+1,true)};$b('b2Prev').onclick=()=>playClip(audioIndex-1,true);$b('b2Next').onclick=()=>playClip(audioIndex+1,true);$b('b2DownloadAudio').onclick=()=>{if(clips[audioIndex])downloadLink(clips[audioIndex].url,safeName(audioBook.title)+'_Kapitel_'+(Number($b('b2Chapter').value)+1)+'_Teil_'+(audioIndex+1)+(clips[audioIndex].mime==='audio/wav'?'.wav':'.mp3'))};
$b('b2RenderAudio').onclick=async()=>{if(!segments.length||segments.some(s=>!s.voice)){message('b2AudioStatus','Bitte verbinde eine echte KI-Stimme.');return}if(segments.length>80){message('b2AudioStatus','Zu viele Abschnitte. Nutze die Standardaufteilung.');return}if(!confirm('Bis zu '+segments.length+' KI-Sprachanfragen erzeugen? Kosten möglich. Bereits lokal gespeicherte Abschnitte werden wiederverwendet.'))return;resetClips();const token=audioToken, snapshot=segments.map(s=>({...s})), tone=$b('b2Tone').value;busy=true;$b('b2RenderAudio').disabled=true;try{for(let i=0;i<snapshot.length;i++){if(token!==audioToken)throw Error('Auswahl geändert. Vorgang beendet.');const s=snapshot[i],k=JSON.stringify([s.text,s.voice,tone]);message('b2AudioStatus','Erzeuge Abschnitt '+(i+1)+' von '+snapshot.length+' …');let blob=await audioCache(k);if(!blob){blob=await api('speech',{text:s.text,voice:s.voice,instructions:tone},true);await audioCache(k,blob)}if(token!==audioToken)throw Error('Auswahl geändert. Vorgang beendet.');clips.push({url:URL.createObjectURL(blob),role:s.role,mime:blob.type})}message('b2AudioStatus','Hörbuch fertig. Starte die Wiedergabe.');playClip(0)}catch(e){message('b2AudioStatus',e.message);if(clips.length)playClip(0)}finally{busy=false;$b('b2RenderAudio').disabled=!status.user||!status.tts||!Object.keys(status.voices).length}};
const voiceTip=$b('b2Segments').previousElementSibling;voiceTip.textContent='Wähle eine Gemini-Stimme pro Figur (Leda klingt jugendlich). KI-Hörbücher kosten möglicherweise API-Guthaben. Geräte-Vorlesen ist ohne KI-Schlüssel verfügbar.';
$b('b2DownloadAudio').textContent='↓ Audio speichern';$b('b2BrowserVoice').textContent='▶ Sofort vorlesen (Gerätestimme)';$b('b2RenderAudio').textContent='✦ KI-Hörbuch erzeugen';
const allVoice=document.createElement('button');allVoice.className='btn btn-soft';allVoice.textContent='▶ Ganzes Buch vorlesen';$b('b2BrowserVoice').after(allVoice);
const deviceSelect=document.createElement('select');deviceSelect.setAttribute('aria-label','Gerätestimme auswählen');$b('b2BrowserVoice').parentElement.before(deviceSelect);
function updateDeviceVoices(){const prev=deviceSelect.value;deviceSelect.replaceChildren(new Option('Gerätestimme automatisch',''));for(const v of window.speechSynthesis?.getVoices()||[]){deviceSelect.add(new Option(v.name+' · '+v.lang,v.voiceURI))}deviceSelect.value=prev}
if('speechSynthesis'in window){updateDeviceVoices();speechSynthesis.addEventListener('voiceschanged',updateDeviceVoices)}
let deviceUtterance=null;
function readDevice(whole=false){if(!('speechSynthesis'in window)){message('b2AudioStatus','Dieses Gerät unterstützt keine Vorlesestimmen.');return}resetClips();const ch=chapters[Number($b('b2Chapter').value)];if(!ch)return;const utterances=whole?chapters.flatMap(c=>splitText(c.title+'\n'+c.text)):splitText(ch.text);const vs=speechSynthesis.getVoices();const selected=vs.find(v=>v.voiceURI===deviceSelect.value)||vs.find(v=>v.lang.startsWith('de')&&v.localService)||vs.find(v=>v.lang.startsWith('de'));const token=audioToken;let i=0;function next(){if(token!==audioToken||i>=utterances.length)return;const u=new SpeechSynthesisUtterance(utterances[i++]);if(selected)u.voice=selected;u.lang=selected?.lang||'de-DE';u.rate=.95;u.onend=next;u.onerror=e=>{if(token===audioToken&&e.error!=='canceled'&&e.error!=='interrupted')message('b2AudioStatus','Geräte-Vorlesen wurde vom Browser unterbrochen. Bitte erneut starten.')};deviceUtterance=u;speechSynthesis.speak(u)}next();message('b2AudioStatus','Geräte-Vorlesestimme: '+(selected?.name||'Systemstandard')+ ' (keine KI-Aufnahme).')}
$b('b2BrowserVoice').onclick=()=>readDevice(false);allVoice.onclick=()=>readDevice(true);
$b('b2StopLocal').onclick=()=>{audioToken++;window.speechSynthesis?.cancel();deviceUtterance=null;message('b2AudioStatus','Vorlesen gestoppt.')};
for(const b of document.querySelectorAll('[data-b2-close]'))b.onclick=()=>{if(busy){notify('Bitte warte, bis die laufende Anfrage beendet ist.');return}$b(b.dataset.b2Close).close()};
for(const d of document.querySelectorAll('.b2-dialog'))d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});$b('b2Audio').addEventListener('close',resetClips);
renderLibrary();check().then(()=>{if(status.user&&status.shared)refreshShared()});
})();

;

(()=>{
const recovery=document.getElementById('bookoraRecoveryDialog'), statusNode=document.getElementById('bookoraRecoveryStatus');
const showStatus=()=>{statusNode.textContent=builtins.length+' Originalbücher · '+projects.length+' eigene Bücher · '+imports.length+' importierte PDFs';};
const btn=document.createElement('button');btn.className='nav-btn';btn.innerHTML='<span class="nav-icon">↻</span> Bücher wiederfinden';document.getElementById('loadProject').after(btn);
btn.onclick=()=>{showStatus();recovery.showModal()};
document.getElementById('bookoraRecoveryClose').onclick=()=>recovery.close();
document.getElementById('bookoraShowAll').onclick=()=>{setView('library');recovery.close()};
document.getElementById('bookoraReloadLocal').onclick=async()=>{try{const before=new Map(projects.map(p=>[p.id,p]));loadLocalProjects();for(const p of projects)before.set(p.id,p);projects=[...before.values()].filter(p=>!deletedProjects[p.id]||p.updatedAt>deletedProjects[p.id]);if(db)await loadDBProjects();rebuildCustomBooks();setView('library');showStatus();notify('Lokaler Speicher erneut geprüft.')}catch(err){statusNode.textContent='Lokale Bücher konnten nicht vollständig geladen werden: '+err.message}};
document.getElementById('bookoraBackup').onclick=()=>{if(!projects.length){notify('Keine eigenen Buchprojekte in diesem Browser vorhanden.');return}const blob=new Blob([JSON.stringify({format:'Bookora-Bibliothek',version:1,projects,userState})],{type:'application/json'});const url=URL.createObjectURL(blob);downloadLink(url,'Bookora-Bibliothek-'+new Date().toISOString().slice(0,10)+'.json');setTimeout(()=>URL.revokeObjectURL(url),20000)};
document.getElementById('bookoraRestore').onclick=()=>document.getElementById('bookoraRecoveryInput').click();
document.getElementById('bookoraRecoveryInput').onchange=async e=>{let count=0,failed=0,volatile=0;for(const f of e.target.files){try{const item=JSON.parse(await f.text());const raw=item.format==='Bookora-Projekt'?[item.project]:item.format==='Bookora-Bibliothek'?item.projects:null;if(!Array.isArray(raw))throw Error('Nicht unterstützte Datei');for(const r of raw){try{const p=cleanProject(r,true);validateProject(p);const existing=projects.find(x=>x.id===p.id);if(existing){if(JSON.stringify(existing)===JSON.stringify(p))continue;p.id=uid()}p.updatedAt=Date.now();projects.push(p);delete deletedProjects[p.id];if(!await storeProject(p))volatile++;count++}catch{failed++}}}catch{failed++}}
 e.target.value='';rebuildCustomBooks();setView('library');statusNode.textContent=count+' Projekt(e) hinzugefügt.'+(failed?' '+failed+' Einträge konnten nicht gelesen werden.':'')+(volatile?' '+volatile+' nur für diese Sitzung gespeichert – bitte erneut sichern.':'');};
})();

;(()=>{if('serviceWorker' in navigator&&location.protocol!=='file:'){navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{const n=document.getElementById('offlineStatus');if(n)n.textContent='Bücher offline verfügbar';}).catch(()=>{});}})();
