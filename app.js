(function(){
  // Прогресс читателя: показываем только то, что относится к главам ≤ READ. По умолчанию READ = граница автора (ничего не скрыто).
  function nums(str){ var out=[]; String(str==null?'':str).replace(/(\d+)\s*[–-]\s*(\d+)|(\d+)/g,function(m,a,b,c){ if(a){ for(var i=+a;i<=+b;i++) out.push(i);} else out.push(+c); return m; }); return out; }
  function within(str,R){ return nums(str).every(function(n){ return n<=R; }); }
  function refsOK(o,R){ var s=JSON.stringify(o), re=/(?:гл\.|глав[аыуе]?)\s*(\d[\d–,\s-]*)/gi, m; while((m=re.exec(s))){ if(!within(m[1],R)) return false; } return true; }
  function firstLE(str,R){ var n=nums(str); return n.length?Math.min.apply(null,n)<=R:true; }
  function gate(D,R){
    var CUR=D.current.ch; if(!(R>=1)||R>=CUR){ D.__author=true; D.__owner=CUR; return D; }
    D.__owner=CUR; D.__gated=true;
    D.chapters=D.chapters.slice(0,R);
    D.current={ch:R,note:'конец главы '+R,pct:D.current.pct*R/CUR,gated:true};
    D.quotes=D.quotes.filter(function(q){ return within(q.ch,R)&&refsOK(q,R); });
    D.timeline=D.timeline.filter(function(e){ return within(e.src,R)&&refsOK(e,R); });
    D.context=(D.context||[]).filter(function(x){ return within(x.ch,R)&&refsOK(x,R); });
    D.meanings=(D.meanings||[]).filter(function(x){ return within(x.where,R)&&refsOK(x,R); });
    D.world=(D.world||[]).map(function(s){ var c=Object.assign({},s); c.items=s.items.filter(function(x){ var has=nums(x.ch).length; return (has?within(x.ch,R):!x.novel)&&refsOK(x,R); }); return c; }).filter(function(s){ return s.items.length; });
    D.maps=(D.maps||[]).map(function(m){ var c=Object.assign({},m); c.lead='Места из прочитанных глав.'; c.points=(m.points||[]).filter(function(p){ return within(p.ch,R)&&refsOK(p,R); }); return c; }).filter(function(m){ return m.points.length; });
    D.cast=D.cast.map(function(g){ return {group:g.group,people:g.people.filter(function(p){ return firstLE(p[2],R); }).map(function(p){ var c=p.slice(); c[1]=''; return c; })}; }).filter(function(g){ return g.people.length; });
    var vis={}; D.profiles=(D.profiles||[]).filter(function(p){ var ok=firstLE(p.chs,R); if(ok) vis[p.id]=1; return ok; }).map(function(p){ var c=Object.assign({},p); c.short=''; c.bio=[]; c.rel=(p.rel||[]).filter(function(r){ return vis[r.id]; }); return c; });
    D.storylines=(D.storylines||[]).filter(function(L){ return firstLE(L.chapters,R); }).map(function(L){ return {title:L.title,chapters:'гл. '+nums(L.chapters).filter(function(n){ return n<=R; }).join(', '),beats:[],now:'Пересказ линии скрыт, чтобы не раскрыть дальнейшее.'}; });
    if(D.journal){ var J=Object.assign({},D.journal); var fx=function(e){ var c=Object.assign({},e); if(c.r&&!refsOK(c.r,R)) delete c.r; return c; }; J.entries=(J.entries||[]).map(fx).filter(function(e){ return refsOK(e,R); }); J.stories=(J.stories||[]).map(fx).filter(function(e){ return refsOK(e,R); }); D.journal=J; }
    D.profiles=D.profiles.map(function(p){ var c=Object.assign({},p); c.ev=(p.ev||[]).filter(function(e){ return refsOK(e,R); }); return c; });
    D.debates=[]; D.questions=[]; D.log=[]; D.finale=null;
    return D;
  }
  window.__eoeGate=gate;
})();
(function(){
  function start(D){
  var T=D.themes;
  function el(tag,cls,txt){ var n=document.createElement(tag); if(cls) n.className=cls; if(txt!=null) n.textContent=txt; return n; }
  function nums(str){ var out=[]; String(str).replace(/(\d+)\s*[–-]\s*(\d+)|(\d+)/g,function(m,a,b,c){ if(a){ for(var i=+a;i<=+b;i++) out.push(i);} else out.push(+c); return m; }); return out; }
  function chOf(q){ var n=nums(q.ch); return n[0]; }
  var CUR=D.current.ch, MAXCH=D.chapters.length, BOOK=D.book||{}, TOTAL=BOOK.total||MAXCH, JY=(D.journal&&D.journal.year)?' '+D.journal.year:'';

  // header
  document.getElementById('bar').style.width=D.current.pct+'%';
  document.getElementById('pct').textContent='≈'+Math.round(D.current.pct)+'% · гл. '+CUR+' из '+TOTAL;
  (function(){ var b=document.getElementById('pct-btn'), p=document.getElementById('readpos'); function set(v){ p.hidden=!v; b.setAttribute('aria-expanded',v?'true':'false'); }
    b.addEventListener('click',function(e){ e.stopPropagation(); set(p.hidden); }); p.addEventListener('click',function(e){ e.stopPropagation(); });
    document.addEventListener('click',function(){ set(false); }); document.addEventListener('keydown',function(e){ if(e.key==='Escape') set(false); }); })();
  var pill=document.getElementById('where-pill'); pill.textContent=D.__gated?'Читаю: гл. '+CUR:(D.finale&&CUR===MAXCH?'Прочитано: все '+MAXCH+' глав':'Читаю: гл. '+CUR+' · '+D.current.note);
  (function(){ var sel=document.getElementById('read-sel'); if(!sel) return; var OWN=D.__owner;
    for(var i=1;i<=OWN;i++){ var o=document.createElement('option'); o.value=String(i); o.textContent=(i===OWN?'гл. '+i+' (как у автора)':'гл. '+i); sel.appendChild(o); }
    sel.value=String(CUR); sel.addEventListener('change',function(){ try{ if(+sel.value>=OWN) localStorage.removeItem('gow-read'); else localStorage.setItem('gow-read',sel.value); }catch(e){} location.reload(); });
    var nt=document.getElementById('read-note'); if(nt) nt.textContent=D.__gated?'Скрыто всё после главы '+CUR+'. Пересказы героев и линий, вопросы и спор критиков откроются в конце.':'Читаете сами? Выберите главу, и дальнейшее скроется.';
    if(D.__gated){ var fb=document.getElementById('fam-block'); if(fb) fb.hidden=true; }
  })();
  pill.addEventListener('click',function(){ go('chapter',CUR); });

  // quote card
  function quoteCard(q){
    var c=el('article','q'+(q.themes.indexOf('claude')>-1?' claude':''));
    c.appendChild(el('blockquote',null,'«'+q.text+'»'));
    var m=el('div','meta'); m.appendChild(el('span',null,q.ch+(q.loc?' · Loc '+q.loc:(q.sec?' · '+q.sec:''))));
    q.themes.forEach(function(t){ m.appendChild(el('span',t==='claude'?'tag claude':'tag',T[t]||t)); }); c.appendChild(m);
    if(q.context||q.comment){
      var d=el('details','more'); d.appendChild(el('summary',null,'Контекст и комментарий')); var w=el('div','notes');
      if(q.context){ var p=el('p'); p.appendChild(el('b',null,'Контекст. ')); p.appendChild(document.createTextNode(q.context)); w.appendChild(p); }
      if(q.comment){ var p2=el('p'); p2.appendChild(el('b',null,'Комментарий. ')); p2.appendChild(document.createTextNode(q.comment)); w.appendChild(p2); }
      d.appendChild(w); c.appendChild(d);
    }
    return c;
  }
  function meaningCard(x){
    var c=el('article','card mcard'+(x.wide?' wide':'')); c.appendChild(el('h3',null,x.title)); c.appendChild(el('span','where',x.where));
    if(x.quote) c.appendChild(el('blockquote',null,'«'+x.quote+'»'));
    if(x.facts){ c.appendChild(el('span','rl','Что видно в тексте')); var fl=el('ul','facts'); x.facts.forEach(function(f){ var li=el('li'); li.appendChild(el('span','kind '+f.kind,f.kind==='fact'?'Факт':'Трактовка')); li.appendChild(el('span',null,f.text)); fl.appendChild(li); }); c.appendChild(fl); }
    c.appendChild(el('span','rl','Возможные прочтения'));
    var ol=el('ol'); x.readings.forEach(function(r){ ol.appendChild(el('li',null,r)); }); c.appendChild(ol);
    if(x.caveat) c.appendChild(el('p','caveat',x.caveat));
    return c;
  }
  var sorted=D.quotes.slice().sort(function(a,b){ return a.ord-b.ord; });

  // CHAPTER view
  var chState=CUR;
  var cpGrid=document.getElementById('cp-grid'), cpOpen=document.getElementById('cp-open');
  var PARTS=D.parts||[]; function partOf(n){ for(var i=0;i<PARTS.length;i++){ if(n>=PARTS[i].a&&n<=PARTS[i].b) return PARTS[i]; } return null; }
  for(var k=1;k<=TOTAL;k++){ (function(k){ PARTS.forEach(function(P){ if(P.a===k){ var h=el('div','cp-part'); h.appendChild(el('b',null,P.name)); h.appendChild(el('span',null,'гл. '+P.a+'–'+P.b)); cpGrid.appendChild(h); } }); var rd=k<=MAXCH; var ck=rd&&D.chapters[k-1].kind; var b=el('button','cp-cell'+(k===CUR?' now':'')+(ck?' k-'+ck:''),String(k)); b.type='button'; b.id='cp-'+k;
    if(rd){ b.title=D.chapters[k-1].title; b.addEventListener('click',function(){ setGrid(false); go('chapter',k); }); } else { b.disabled=true; b.title='Ещё не прочитано'; }
    cpGrid.appendChild(b); })(k); }
  function setGrid(v){ cpGrid.hidden=!v; cpOpen.setAttribute('aria-expanded',v?'true':'false'); }
  cpOpen.addEventListener('click',function(){ setGrid(cpGrid.hidden); });
  document.addEventListener('keydown',function(e){ if(e.key==='Escape') setGrid(false); });
  document.getElementById('cp-prev').addEventListener('click',function(){ go('chapter',chState-1); });
  document.getElementById('cp-next').addEventListener('click',function(){ go('chapter',chState+1); });
  function renderChapter(n){
    chState=n; var c=D.chapters[n-1];
    Array.prototype.forEach.call(cpGrid.querySelectorAll('.cp-cell'),function(b,i){ if(i+1===n) b.setAttribute('aria-current','true'); else b.removeAttribute('aria-current'); });
    document.getElementById('cp-label').textContent='Глава '+n+' из '+TOTAL;
    document.getElementById('cp-prev').disabled=n<=1; document.getElementById('cp-next').disabled=n>=MAXCH;
    var P=partOf(n), KN=(BOOK.kinds||{})[c.kind]; document.getElementById('ch-eyebrow').textContent=(P?P.name+' · ':'')+'Глава '+n+(KN?' · '+KN:'')+(n===CUR?(D.finale&&n===MAXCH?' · последняя':' · читаю сейчас'):'');
    document.getElementById('ch-title').textContent=c.title;
    var su=document.getElementById('ch-summary'); su.textContent=''; c.summary.forEach(function(s){ su.appendChild(el('li',null,s)); });
    var bd=document.getElementById('ch-boundary'); bd.hidden=!(n===CUR); bd.textContent=''; if(D.finale&&n===MAXCH){ bd.appendChild(document.createTextNode('Книга прочитана целиком. ')); var fl=el('a',null,'Итог чтения →'); fl.href='#meanings'; bd.appendChild(fl); } else bd.textContent='Дальше этого места дневник не заглядывает: '+D.current.note+'.';
    var ctx=(D.context||[]).filter(function(x){ return nums(x.ch)[0]===n; })[0];
    var cl=document.getElementById('ch-ctx'); cl.textContent='';
    document.getElementById('ch-ctx-block').hidden=!ctx;
    if(ctx) ctx.items.forEach(function(it){ var li=el('li'); li.appendChild(el('span','kind '+it.kind,it.kind==='fact'?'Факт':'Трактовка')); li.appendChild(el('span',null,it.text)); cl.appendChild(li); });
    var qs=sorted.filter(function(q){ return chOf(q)===n; }); var ql=document.getElementById('ch-quotes'); ql.textContent='';
    document.getElementById('ch-q-block').hidden=!qs.length; qs.forEach(function(q){ ql.appendChild(quoteCard(q)); });
    var ms=(D.meanings||[]).filter(function(x){ return nums(x.where).indexOf(n)>-1; }); var ml=document.getElementById('ch-mean'); ml.textContent='';
    document.getElementById('ch-m-block').hidden=!ms.length; ms.forEach(function(x){ ml.appendChild(meaningCard(x)); });
    document.getElementById('ch-prev').disabled=n<=1; document.getElementById('ch-next').disabled=n>=MAXCH;
  }
  document.getElementById('ch-prev').addEventListener('click',function(){ go('chapter',chState-1); });
  document.getElementById('ch-next').addEventListener('click',function(){ go('chapter',chState+1); });

  // QUOTES view
  var active='all';
  try{ var sv=localStorage.getItem('gow-qtheme'); if(sv&&(sv==='all'||T[sv])) active=sv; }catch(e){}
  var qchips=document.getElementById('q-chips'), qlist=document.getElementById('qlist');
  function count(k){ return k==='all'?D.quotes.length:D.quotes.filter(function(q){return q.themes.indexOf(k)>-1;}).length; }
  function renderQuotes(){
    qchips.textContent='';
    ['all'].concat(Object.keys(T)).forEach(function(k){ var n=count(k); if(!n) return;
      var b=el('button','chip',k==='all'?'Все':T[k]); b.type='button'; b.id='qchip-'+k; b.appendChild(el('span','n',String(n)));
      b.setAttribute('aria-pressed',k===active?'true':'false');
      b.addEventListener('click',function(){ active=k; try{localStorage.setItem('gow-qtheme',k);}catch(e){} renderQuotes(); });
      qchips.appendChild(b); });
    qlist.textContent='';
    sorted.filter(function(q){ return active==='all'||q.themes.indexOf(active)>-1; }).forEach(function(q){ qlist.appendChild(quoteCard(q)); });
  }
  renderQuotes();

  // MEANINGS view
  (function(){ var fb=document.getElementById('fin-block'); if(!fb) return; var F=D.finale; if(!F||!F.tags){ fb.hidden=true; return; } fb.hidden=false;
    document.getElementById('fin-title').textContent=F.title; document.getElementById('fin-lead').textContent=F.lead;
    var c=document.getElementById('fin-cloud'); c.textContent=''; F.tags.forEach(function(t){ c.appendChild(el('li','tg w'+t[1],t[0])); }); })();
  var mn=document.getElementById('mean'); (D.meanings||[]).forEach(function(x){ mn.appendChild(meaningCard(x)); });
  var db=document.getElementById('deb');
  (D.debates||[]).forEach(function(x){
    var c=el('article','card'); c.appendChild(el('span','eyebrow',x.part)); c.appendChild(el('h3',null,x.topic));
    x.voices.forEach(function(v){ var r=el('div','voice'); r.appendChild(el('b',null,v[0])); r.appendChild(el('span',null,v[1])); c.appendChild(r); });
    c.appendChild(el('p','dq','Вопрос клубу: '+x.question)); db.appendChild(c);
  });
  var qsl=document.getElementById('qs'); D.questions.forEach(function(q){ var li=el('li'); li.appendChild(el('h3',null,q.q)); li.appendChild(el('p',null,q.d)); qsl.appendChild(li); });

  // PEOPLE view
  var cl=document.getElementById('cast-list'), cq=document.getElementById('cast-q');
  var PROF=(D.profiles||[]), PID={}; PROF.forEach(function(p){ PID[p.id]=p; });
  function chLinks(str,box){ nums(str).filter(function(n){ return n<=CUR; }).forEach(function(n){ var b=el('a','chl','гл. '+n); b.href='#ch-'+n; box.appendChild(b); }); }
  var GCLS=BOOK.groups||{};
  var jump=document.getElementById('cast-jump');
  D.cast.forEach(function(g,i){ var b=el('a','chip',g.group); b.href='#people'; b.addEventListener('click',function(e){ e.preventDefault(); var t=document.getElementById('cg-'+i); if(t) t.scrollIntoView({block:'start',behavior:'smooth'}); }); b.appendChild(el('span','n',String(g.people.length))); jump.appendChild(b); });
  function renderCast(){ var f=(cq.value||'').trim().toLowerCase(); cl.textContent=''; var any=false;
    D.cast.forEach(function(g,gi){ var rows=g.people.filter(function(p){ return !f||(p[0]+' '+p[1]).toLowerCase().indexOf(f)>-1; }); if(!rows.length) return; any=true;
      var w=el('section','cg '+(GCLS[g.group]||'g-oth')); w.id='cg-'+gi; var hd=el('header','cg-h'); hd.appendChild(el('h3',null,g.group)); hd.appendChild(el('span','n',rows.length+' '+(rows.length===1?'персонаж':'персонажей'))); w.appendChild(hd);
      var ul=el('ul','cp-list');
      rows.forEach(function(p){ var li=el('li','cp'), id=p[3]||null; var nm=id?el('a','cp-n',p[0]):el('span','cp-n',p[0]); if(id) nm.href='#p-'+id; li.appendChild(nm);
        li.appendChild(el('p','cp-d',p[1])); var c=el('div','cp-c'); chLinks(p[2],c); li.appendChild(c); ul.appendChild(li); });
      w.appendChild(ul); cl.appendChild(w); });
    if(!any) cl.appendChild(el('p','empty','Никого не нашлось. Попробуй имя или роль: «брат», «салун».')); }
  // карточки главных героев, по семьям
  (function(){ var pg=document.getElementById('prof-grid'); if(!pg) return; var groups=[];
    PROF.forEach(function(p){ if(groups.indexOf(p.group)<0) groups.push(p.group); });
    groups.forEach(function(gname){ var w=el('section','pg '+(GCLS[gname]||'g-oth')); w.appendChild(el('h3','pg-h',gname)); var grid=el('div','pg-grid');
      PROF.filter(function(p){ return p.group===gname; }).forEach(function(p){ var a=el('a','card pcard'); a.href='#p-'+p.id; a.appendChild(el('b',null,p.name)); a.appendChild(el('span',null,p.short)); grid.appendChild(a); });
      w.appendChild(grid); pg.appendChild(w); }); })();
  cq.addEventListener('input',renderCast); renderCast();

  // STORY view
  var ll=document.getElementById('lines');
  (D.storylines||[]).forEach(function(L,i){ var a=el('article','card line'); a.id='line-'+i; var h=el('div','hd'); h.appendChild(el('h3',null,L.title)); h.appendChild(el('span','chs',L.chapters)); a.appendChild(h);
    var ol=el('ol'); L.beats.forEach(function(b){ ol.appendChild(el('li',null,b)); }); a.appendChild(ol);
    var n=el('p','now'); n.appendChild(el('b',null,'Где остановились: ')); n.appendChild(document.createTextNode(L.now)); a.appendChild(n); ll.appendChild(a); });

  // карта линий и героев по главам
  function swim(box,rows){ if(!box) return; var cols='minmax(0,1fr)'; var head=el('div','sw-row sw-head'); head.appendChild(el('span','sw-l',''));
    var hc=el('div','sw-cells'); hc.style.setProperty('--n',CUR); for(var c=1;c<=CUR;c++){ var pp=PARTS.filter(function(P){ return P.a===c; })[0]; hc.appendChild(el('span','sw-n'+(pp&&c>1?' ps':'')+(c===CUR&&c>1?' last':''),pp?['','I','II','III','IV'][pp.n]:'')); } head.appendChild(hc); box.appendChild(head);
    rows.forEach(function(r){ var row=el('div','sw-row'+(r.cls?' '+r.cls:'')); var lab=el('a','sw-l nolink',r.label); lab.href=r.href; if(r.onclick) lab.addEventListener('click',r.onclick); row.appendChild(lab);
      var cells=el('div','sw-cells'); cells.style.setProperty('--n',CUR); var on=nums(r.chs);
      for(var c=1;c<=CUR;c++){ var ps=(c>1&&PARTS.some(function(P){ return P.a===c; }))?' ps':''; if(on.indexOf(c)>-1){ var x=el('a','sw-c on'+ps); x.href='#ch-'+c; x.title='гл. '+c; x.setAttribute('aria-label',r.label+', гл. '+c); cells.appendChild(x); } else cells.appendChild(el('span','sw-c'+ps)); }
      row.appendChild(cells); box.appendChild(row); }); }
  swim(document.getElementById('swim-lines'),(D.storylines||[]).map(function(L,i){ return {label:L.title,chs:L.chapters,href:'#story',onclick:function(e){ e.preventDefault(); var t=document.getElementById('line-'+i); if(t) t.scrollIntoView({block:'start',behavior:'smooth'}); }}; }));
  swim(document.getElementById('swim-people'),(D.profiles||[]).filter(function(p){ return !p.nolink||p.id==='narrator'; }).map(function(p){ return {label:p.name,chs:p.chs,href:'#p-'+p.id}; }));
  var lane=BOOK.lanes||{}; var tl=document.getElementById('tl');
  D.timeline.forEach(function(e){ var li=el('li'); li.style.setProperty('--c',lane[e.lane]||'var(--muted)');
    var w=el('div','when',e.when); if(e.note) w.appendChild(el('small',null,e.note));
    var wt=el('div','what'); wt.appendChild(document.createTextNode(e.text)); wt.appendChild(el('span','src',e.src));
    li.appendChild(w); li.appendChild(el('div','dot')); li.appendChild(wt); tl.appendChild(li); });
  var lr=document.getElementById('logrows'); D.log.slice().reverse().forEach(function(r){ var tr=el('tr'); [r.date,r.where,r.what].forEach(function(v){ tr.appendChild(el('td',null,v)); }); lr.appendChild(tr); });

  // WORLD view
  function worldCard(x){
    var c=el('article','card wcard'); var top=el('div','wtop'); top.appendChild(el('span','when',x.when));
    if(x.ch&&x.ch!=='—'){ nums(x.ch).forEach(function(n){ if(n>CUR) return; var b=el('a','chl','гл. '+n); b.href='#ch-'+n; top.appendChild(b); }); }
    c.appendChild(top); c.appendChild(el('h3',null,x.title)); c.appendChild(el('p',null,x.text));
    if(x.novel){ var p=el('p','novel'); p.appendChild(el('b',null,'В романе. ')); p.appendChild(document.createTextNode(x.novel)); c.appendChild(p); }
    if(x.img&&(x.img.file||x.img.src)) c.insertBefore(figure(x.img),c.firstChild);
    return c;
  }
  // картинки: Wikimedia Commons, Special:FilePath отдаёт превью нужной ширины
  var COM='https://commons.wikimedia.org/wiki/';
  function figure(im){
    var f=el('figure','wimg'), a=el('a'), page=im.file?COM+'File:'+encodeURIComponent(im.file.replace(/ /g,'_')):(im.full||im.src);
    a.href=im.full||im.src||page; a.addEventListener('click',function(e){ e.preventDefault(); openLb(im,page); });
    var img=el('img'); img.loading='lazy'; img.decoding='async'; img.alt=im.cap||''; img.src=im.src||(COM+'Special:FilePath/'+encodeURIComponent(im.file)+'?width=640');
    img.addEventListener('error',function(){ f.remove(); }); a.appendChild(img); f.appendChild(a);
    var fc=el('figcaption'); if(im.cap) fc.appendChild(el('span',null,im.cap)); var cr=el('a','credit',im.credit||'Wikimedia Commons'); cr.href=page; cr.target='_blank'; cr.rel='noopener'; fc.appendChild(cr); f.appendChild(fc);
    return f;
  }
  // просмотр картинки поверх страницы
  var lb=null;
  function openLb(im,page){
    if(!lb){ lb=el('div','lb'); lb.setAttribute('role','dialog'); lb.setAttribute('aria-modal','true');
      lb.innerHTML='<button class="lb-x" type="button" aria-label="Закрыть">✕</button><img alt=""><div class="lb-cap"><span></span><a target="_blank" rel="noopener"></a></div>';
      lb.addEventListener('click',function(e){ if(e.target.closest('a')) return; closeLb(); });
      document.addEventListener('keydown',function(e){ if(e.key==='Escape'&&!lb.hidden) closeLb(); });
      document.body.appendChild(lb); }
    var img=lb.querySelector('img'); img.src=im.full||im.src; img.alt=im.cap||'';
    lb.querySelector('.lb-cap span').textContent=im.cap||''; var cr=lb.querySelector('.lb-cap a'); cr.textContent=im.credit||'Wikimedia Commons'; cr.href=page;
    lb.hidden=false; document.documentElement.style.overflow='hidden';
  }
  function closeLb(){ lb.hidden=true; lb.querySelector('img').removeAttribute('src'); document.documentElement.style.overflow=''; }
  // карты: SVG из img/, вставляем инлайн, чтобы работали цвета темы
  var svgCache={};
  function loadSvg(url,box){
    (svgCache[url]=svgCache[url]||fetch(url).then(function(r){ if(!r.ok) throw new Error(r.status); return r.text(); }))
      .then(function(t){ box.innerHTML=t; box.dispatchEvent(new Event('svgready')); }).catch(function(){ box.textContent='Карта не загрузилась.'; });
  }
  function mapBlock(M){
    var blk=el('div','block map-block'); blk.id='map-'+M.id; var hd=el('header'); hd.appendChild(el('h3',null,M.title)); if(M.lead) hd.appendChild(el('p','lead',M.lead)); blk.appendChild(hd);
    var wrap=el('div','map-wrap'), box=el('div','map-svg'); wrap.appendChild(box);
    var ol=el('ol','map-legend');
    M.points.forEach(function(p){ var li=el('li'); li.dataset.n=p.n; li.tabIndex=0; li.appendChild(el('span','pin',String(p.n)));
      var t=el('div'); t.appendChild(el('b',null,p.name)); t.appendChild(document.createTextNode(' '+p.text));
      var cs=nums(p.ch).filter(function(n){ return n<=CUR; }); if(cs.length){ var w=el('span','chs'); cs.forEach(function(n){ var b=el('a','chl','гл. '+n); b.href='#ch-'+n; w.appendChild(b); }); t.appendChild(w); }
      li.appendChild(t); ol.appendChild(li); });
    wrap.appendChild(ol); blk.appendChild(wrap);
    function hl(n){ Array.prototype.forEach.call(box.querySelectorAll('.map-pin'),function(g){ g.classList.toggle('on',g.dataset.n===String(n)); });
      Array.prototype.forEach.call(ol.children,function(li){ li.classList.toggle('on',li.dataset.n===String(n)); }); }
    ol.addEventListener('click',function(e){ var li=e.target.closest('li'); if(li&&!e.target.closest('a')) hl(li.dataset.n); });
    ol.addEventListener('keydown',function(e){ var li=e.target.closest('li'); if(li&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); hl(li.dataset.n); } });
    // прячем на SVG точки, которых нет в списке (режим «мой прогресс»): кружок и подпись сразу за ним
    box.addEventListener('svgready',function(){ var vis={}; M.points.forEach(function(p){ vis[p.n]=1; });
      Array.prototype.forEach.call(box.querySelectorAll('.map-pin'),function(g){ if(vis[g.dataset.n]) return; g.style.display='none'; var t=g.nextElementSibling; if(t&&t.tagName.toLowerCase()==='text') t.style.display='none'; }); });
    box.addEventListener('click',function(e){ var g=e.target.closest&&e.target.closest('.map-pin'); if(!g) return; hl(g.dataset.n); var li=ol.querySelector('li[data-n="'+g.dataset.n+'"]'); if(li&&li.scrollIntoView) li.scrollIntoView({block:'nearest',behavior:'smooth'}); });
    var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){ if(es[0].isIntersecting){ io.disconnect(); loadSvg(M.svg,box); } },{rootMargin:'300px'}):null;
    if(io) io.observe(box); else loadSvg(M.svg,box);
    return blk;
  }
  var W=D.world||[], wsec=document.getElementById('w-sections'), wch=document.getElementById('w-chips');
  var MAPS=D.maps||[];
  // «Мир»: один раздел на экране (вкладки-чипы), карточки свёрнуты в строку
  function worldRow(x){
    var d=el('details','card wrow'); var s=el('summary');
    if(x.img&&x.img.src){ var th=el('img','wthumb'); th.loading='lazy'; th.decoding='async'; th.alt=''; th.src=x.img.src; th.addEventListener('error',function(){ th.remove(); }); s.appendChild(th); }
    var h=el('div','wrow-h'); var top=el('div','wtop'); top.appendChild(el('span','when',x.when));
    if(x.ch&&x.ch!=='—'){ nums(x.ch).forEach(function(n){ if(n>CUR) return; top.appendChild(el('span','chl','гл. '+n)); }); }
    h.appendChild(top); h.appendChild(el('h3',null,x.title)); s.appendChild(h); s.appendChild(el('span','wchev','+')); d.appendChild(s);
    var body=el('div','wrow-b'); d.appendChild(body); var filled=false;
    d.addEventListener('toggle',function(){ if(!d.open||filled) return; filled=true; var c=worldCard(x); while(c.firstChild){ var n=c.firstChild; c.removeChild(n); if(n.classList&&(n.classList.contains('wtop')||n.tagName==='H3')) continue; body.appendChild(n); } });
    return d;
  }
  var panels={}, wbtn={}, wcur=null;
  function addTab(id,title,count,build){
    var b=el('button','chip',title); b.type='button'; b.setAttribute('aria-pressed','false'); if(count!=null) b.appendChild(el('span','n',String(count)));
    b.addEventListener('click',function(){ wshow(id,true); }); wch.appendChild(b); wbtn[id]=b;
    var p=el('div','wpanel'); p.hidden=true; p.dataset.build='1'; panels[id]={el:p,build:build}; wsec.appendChild(p);
  }
  function wshow(id,save){ if(!panels[id]) id=Object.keys(panels)[0]; wcur=id;
    Object.keys(panels).forEach(function(k){ var P=panels[k]; var on=k===id; P.el.hidden=!on; wbtn[k].setAttribute('aria-pressed',on?'true':'false');
      if(on&&P.el.dataset.build){ delete P.el.dataset.build; P.build(P.el); } });
    if(save){ try{ localStorage.setItem('gow-wsec',id); }catch(e){} var t=wbtn[id]; if(t&&t.scrollIntoView) t.scrollIntoView({block:'nearest',inline:'center'}); }
  }
  W.forEach(function(s){
    addTab(s.id,s.title,s.items.length,function(p){ var blk=el('div','block'); blk.id='w-'+s.id; if(s.lead){ var hd=el('header'); hd.appendChild(el('p','lead',s.lead)); blk.appendChild(hd); }
      var l=el('div','wrows'); s.items.slice().sort(function(a,b){ return (nums(b.ch||'0')[0]||0)-(nums(a.ch||'0')[0]||0); }).forEach(function(x){ l.appendChild(worldRow(x)); }); blk.appendChild(l); p.appendChild(blk); });
  });
  if(MAPS.length) addTab('maps','Карты',MAPS.length,function(p){ MAPS.forEach(function(M){ p.appendChild(mapBlock(M)); }); });
  var wsaved=null; try{ wsaved=localStorage.getItem('gow-wsec'); }catch(e){}
  wshow(wsaved||(W[0]&&W[0].id));
  function worldFor(n){ var out=[]; W.forEach(function(s){ s.items.forEach(function(x){ if(x.ch&&nums(x.ch).indexOf(n)>-1) out.push(x); }); }); return out; }
  var _rc=renderChapter; renderChapter=function(n){ _rc(n); var ws=worldFor(n), wl=document.getElementById('ch-world'); wl.textContent=''; document.getElementById('ch-w-block').hidden=!ws.length; ws.forEach(function(x){ wl.appendChild(worldCard(x)); });
    var mp=document.getElementById('ch-maps'); mp.textContent=''; var any=false;
    MAPS.forEach(function(M){ var ps=M.points.filter(function(p){ return nums(p.ch).indexOf(n)>-1; }); if(!ps.length) return; any=true;
      var a=el('a','map-hint'); a.href='#world'; a.dataset.map=M.id; a.appendChild(el('span','eyebrow',M.title)); a.appendChild(el('span',null,ps.map(function(p){ return p.name; }).join(' · ')+' →')); mp.appendChild(a); });
    if(any) document.getElementById('ch-w-block').hidden=false; };
  document.getElementById('ch-maps').addEventListener('click',function(e){ var a=e.target.closest('a.map-hint'); if(!a) return; e.preventDefault(); var id=a.dataset.map; go('world'); wshow('maps',true);
    setTimeout(function(){ var t=document.getElementById('map-'+id); if(t) t.scrollIntoView({block:'start'}); },150); });


  // ДНЕВНИК РОМАНА (Journal of a Novel): только записи о прочитанных главах
  var JN=(D.journal&&D.journal.entries||[]).filter(function(e){ return !e.ch||nums(e.ch).every(function(n){ return n<=CUR; }); });
  function jCard(e,withCh){
    var c=el('article','card jcard'), top=el('div','jtop'); top.appendChild(el('span','jdate',e.d+JY));
    if(withCh&&e.ch) nums(e.ch).forEach(function(n){ var b=el('a','chl','гл. '+n); b.href='#ch-'+n; top.appendChild(b); });
    c.appendChild(top); c.appendChild(el('h3',null,e.t)); c.appendChild(el('p',null,e.x));
    if(e.q){ var bq=el('blockquote'); bq.appendChild(el('p',null,'«'+e.q+'»')); c.appendChild(bq); }
    if(e.r){ var p=el('p','jr'); p.appendChild(el('span','kind reading','Трактовка')); p.appendChild(document.createTextNode(' '+e.r)); c.appendChild(p); }
    return c;
  }
  (function(){ var jl=document.getElementById('j-list'); if(!jl) return; document.getElementById('j-lead').textContent=(D.journal&&D.journal.lead)||'';
    var pre=JN.filter(function(e){ return !e.ch; }), byCh=JN.filter(function(e){ return e.ch; });
    if(pre.length){ jl.appendChild(el('p','jgroup','О книге в целом')); pre.forEach(function(e){ jl.appendChild(jCard(e,false)); }); }
    if(byCh.length){ jl.appendChild(el('p','jgroup','По главам')); byCh.slice().sort(function(a,b){ return (nums(a.ch)[0]-nums(b.ch)[0])||(a.n-b.n); }).forEach(function(e){ jl.appendChild(jCard(e,true)); }); }
  })();
  var _rc2=renderChapter; renderChapter=function(n){ _rc2(n); var js=JN.filter(function(e){ return e.ch&&nums(e.ch).indexOf(n)>-1; }), l=document.getElementById('ch-journal'); if(!l) return; l.textContent=''; document.getElementById('ch-j-block').hidden=!js.length; js.forEach(function(e){ l.appendChild(jCard(e,false)); }); };

  // «Как писалась глава»: связные рассказы по письмам
  var JS=(D.journal&&D.journal.stories||[]).filter(function(s){ return !s.ch||nums(s.ch).every(function(n){ return n<=CUR; }); });
  function jStory(s,open,withCh){
    var d=el('details','card jstory'); if(open) d.open=true; var sm=el('summary'), h=el('div','jtop');
    h.appendChild(el('span','jdate',s.when+JY));
    if(withCh&&s.ch) nums(s.ch).forEach(function(n){ h.appendChild(el('span','chl','гл. '+n)); });
    sm.appendChild(h); sm.appendChild(el('h3',null,s.t)); sm.appendChild(el('span','wchev','+')); d.appendChild(sm);
    var b=el('div','jbody'); s.p.forEach(function(t){ b.appendChild(el('p',null,t)); }); d.appendChild(b); return d;
  }
  (function(){ var jl=document.getElementById('j-list'); if(!jl||!JS.length) return; var box=el('div','jstories');
    box.appendChild(el('p','jgroup','Как писалась книга: рассказ по письмам'));
    JS.forEach(function(s){ box.appendChild(jStory(s,false,true)); });
    box.appendChild(el('p','jgroup','Цитаты из писем'));
    jl.insertBefore(box,jl.firstChild); })();
  var _rc3=renderChapter; renderChapter=function(n){ _rc3(n); var l=document.getElementById('ch-journal'); if(!l) return;
    var ss=JS.filter(function(s){ return s.ch&&nums(s.ch).indexOf(n)>-1; });
    ss.slice().reverse().forEach(function(s){ l.insertBefore(jStory(s,false,false),l.firstChild); });
    if(ss.length) document.getElementById('ch-j-block').hidden=false; };


  // КАРТА ИДЕЙ
  (function(){ var I=D.ideas; var svg=document.getElementById('idea-svg'); if(!I||!svg) return;
    document.getElementById('idea-lead').textContent=I.lead;
    var NS='http://www.w3.org/2000/svg'; function S(t,at){ var n=document.createElementNS(NS,t); for(var k in at) n.setAttribute(k,at[k]); return n; }
    function txtOK(s){ var re=/гл\.\s*(\d+)/g, m; while((m=re.exec(s||''))){ if(+m[1]>CUR) return false; } return true; }
    var nodes=I.nodes.filter(function(n){ return n.ch<=CUR; }), NI={}; nodes.forEach(function(n){ NI[n.id]=n; });
    var edges=I.edges.filter(function(e){ return e.ch<=CUR&&NI[e.a]&&NI[e.b]&&txtOK(e.t); });
    var GR=(I.groups||[]).filter(function(g){ return nodes.some(function(n){ return n.group===g.id; }); }), GN={}; GR.forEach(function(g){ GN[g.id]=g; });
    var center=nodes.filter(function(n){ return n.group==='core'; })[0];
    // раскладка: выбор в центре, темы по бокам эллипса (сверху и снизу пусто, чтобы подписи не слипались)
    var W=400, H=480, cx=200, cy=240, RX=124, RY=172, pos={}, arcs=[], D2R=Math.PI/180;
    var side={family:'r',soul:'r',land:'l',society:'l'};
    var loose=nodes.filter(function(n){ return n!==center&&!(GN[n.group]&&side[n.group]); });
    function lay(gs,a1,a2){ gs=gs.filter(function(g){ return g.ns.length; }); if(!gs.length) return; var GAP=1.6, cnt=gs.reduce(function(s,g){ return s+g.ns.length; },0), st=(a2-a1)/Math.max(cnt-1+GAP*(gs.length-1),1), a=a1;
      gs.forEach(function(g){ var s=a; g.ns.forEach(function(n){ var r=a*D2R; pos[n.id]={x:cx+RX*Math.cos(r),y:cy+RY*Math.sin(r),a:r}; a+=st; }); arcs.push({g:g.g,s:s*D2R,e:(a-st)*D2R}); a+=st*GAP; }); }
    function grp(id){ return {g:GN[id]||{id:id,name:''},ns:nodes.filter(function(n){ return n.group===id&&n!==center; })}; }
    lay([grp('family'),grp('soul')],-70,70);
    lay([grp('land'),grp('society')].concat(loose.length?[{g:{id:'_',name:''},ns:loose}]:[]),250,110);
    if(center) pos[center.id]={x:cx,y:cy,a:Math.PI/2,c:true};
    var gA=S('g',{'class':'ig-arcs'}), gE=S('g',{}), gN=S('g',{}); svg.textContent=''; svg.setAttribute('viewBox','0 0 '+W+' '+H);
    var bg=S('rect',{x:0,y:0,width:W,height:H,fill:'transparent'}); svg.appendChild(bg); svg.appendChild(gA); svg.appendChild(gE); svg.appendChild(gN);
    function ep(a,k){ return (cx+RX*k*Math.cos(a)).toFixed(1)+' '+(cy+RY*k*Math.sin(a)).toFixed(1); }
    arcs.forEach(function(A){ if(!A.g.name) return; var sw=A.e<A.s?0:1;
      gA.appendChild(S('path',{d:'M'+ep(A.s,1)+' A'+RX+' '+RY+' 0 0 '+sw+' '+ep(A.e,1),'class':'ig-arc'}));
      var m=(A.s+A.e)/2, rt=Math.cos(m)>0, top=Math.sin(m)<0, t=S('text',{x:rt?W-8:8,y:top?16:H-6,'text-anchor':rt?'end':'start','class':'ig-name'}); t.textContent=A.g.name; gA.appendChild(t); });
    var eEls=[], nEls={};
    edges.forEach(function(e){ var A=pos[e.a],B=pos[e.b]; var d;
      if(A.c||B.c) d='M'+A.x+' '+A.y+' L'+B.x+' '+B.y; else { var mx=(A.x+B.x)/2, my=(A.y+B.y)/2, k=0.45; d='M'+A.x+' '+A.y+' Q'+(mx+(cx-mx)*k)+' '+(my+(cy-my)*k)+' '+B.x+' '+B.y; }
      var p=S('path',{d:d,'class':'ie '+(e.type==='tension'?'ie-t':'ie-l')}); p.__e=e; gE.appendChild(p); eEls.push(p); });
    nodes.forEach(function(n){ var P=pos[n.id]; var g=S('g',{'class':'in'+(P.c?' core':''),tabindex:'0',role:'button','aria-label':n.name}); var dot=S('circle',{cx:P.x,cy:P.y,r:6,'class':'in-dot'});
      g.appendChild(S('circle',{cx:P.x,cy:P.y,r:20,'class':'in-hit'})); g.appendChild(dot);
      var t; if(P.c){ t=S('text',{x:P.x,y:P.y+30,'text-anchor':'middle','class':'in-t'}); t.textContent=n.label; }
      else { var c=Math.cos(P.a), s=Math.sin(P.a), off=17; t=S('text',{x:P.x+c*off,y:P.y+s*off+(s>0.5?9:(s<-0.5?-1:4.5)),'text-anchor':Math.abs(c)<0.15?'middle':(c>0?'start':'end'),'class':'in-t'}); t.textContent=n.label; }
      g.appendChild(t); g.__dot=dot;
      g.addEventListener('click',function(ev){ ev.stopPropagation(); pick(cur===n.id?null:n.id,false); }); g.addEventListener('keydown',function(ev){ if(ev.key==='Enter'||ev.key===' '){ ev.preventDefault(); pick(cur===n.id?null:n.id,false); } });
      gN.appendChild(g); nEls[n.id]=g; });
    bg.addEventListener('click',function(){ pick(null,false); });
    // ползунок по главам
    var UP=CUR, rng=document.getElementById('idea-ch'), out=document.getElementById('idea-chv'), play=document.getElementById('idea-play'), timer=null;
    function firstCh(n){ var st=n.stages.map(function(s){ return s.ch; }); return Math.min.apply(null,[n.ch].concat(st)); }
    function upd(){ out.textContent=UP>=CUR?(!D.__gated&&CUR===TOTAL?'вся книга':'гл. 1–'+CUR):'гл. 1–'+UP; draw(); }
    if(rng){ rng.min=1; rng.max=CUR; rng.value=CUR; rng.addEventListener('input',function(){ stop(); UP=+rng.value; upd(); }); }
    function stop(){ if(timer){ clearInterval(timer); timer=null; play.textContent='▶ Как росла карта'; play.setAttribute('aria-pressed','false'); } }
    if(play) play.addEventListener('click',function(){ if(timer){ stop(); return; } UP=1; rng.value=1; upd(); play.textContent='■ Стоп'; play.setAttribute('aria-pressed','true');
      timer=setInterval(function(){ if(UP>=CUR){ stop(); return; } UP++; rng.value=UP; upd(); },320); });
    // выбор
    var cur=null, det=document.getElementById('idea-detail'), chipBox=document.getElementById('idea-chips'), chipEls={};
    function nb(id,k){ return edges.some(function(e){ return e.ch<=UP&&((e.a===id&&e.b===k)||(e.b===id&&e.a===k)); }); }
    function draw(){ nodes.forEach(function(n){ var g=nEls[n.id], vis=firstCh(n)<=UP, k=n.stages.filter(function(s){ return s.ch<=UP; }).length;
        g.__dot.setAttribute('r',(n===center?9:3)+Math.sqrt(k)*1.7);
        var cl='in'+(n===center?' core':'')+(vis?'':' gone'); if(cur&&vis) cl+=n.id===cur?' sel':(nb(cur,n.id)?' nb':' dim'); g.setAttribute('class',cl); });
      eEls.forEach(function(p){ var e=p.__e, on=cur&&(e.a===cur||e.b===cur); p.setAttribute('class','ie '+(e.type==='tension'?'ie-t':'ie-l')+(e.ch>UP?' gone':(on?' on':(cur?' dim':'')))); }); }
    function sec(c,t){ c.appendChild(el('h4',null,t)); }
    function pick(id,scroll){ cur=id&&NI[id]?id:null; Object.keys(chipEls).forEach(function(k){ chipEls[k].setAttribute('aria-pressed',k===cur?'true':'false'); }); draw(); det.textContent='';
      if(!cur){ var h=el('p','idea-hint','Нажми на мотив на карте или в списке, чтобы увидеть его связи и как он меняется по главам. Размер точки — сколько раз мотив возвращается.'); det.appendChild(h); return; }
      var n=NI[cur], c=el('article','card idea-card'); var gname=n===center?'Центр карты':(GN[n.group]?GN[n.group].name:'Мотив'); c.appendChild(el('p','eyebrow',gname)); c.appendChild(el('h3',null,n.name)); if(txtOK(n.short)) c.appendChild(el('p','lead',n.short));
      var st=n.stages.filter(function(s){ return s.ch<=CUR; }), has={}; st.forEach(function(s){ has[s.ch]=1; });
      var bar=el('div','idea-bars'); bar.setAttribute('aria-label','Главы, где звучит мотив'); for(var i=1;i<=MAXCH;i++){ var b=el(has[i]?'a':'span','ib'+(has[i]?' on':'')+(PARTS.some(function(P){ return P.a===i&&i>1; })?' pt':'')); if(has[i]){ b.href='#ch-'+i; b.title='гл. '+i; } bar.appendChild(b); } c.appendChild(bar);
      var leg=el('p','idea-bars-l',st.length+' '+(st.length%10===1&&st.length%100!==11?'глава':(st.length%10>=2&&st.length%10<=4&&(st.length%100<12||st.length%100>14)?'главы':'глав'))+' из '+MAXCH); c.appendChild(leg);
      ['link','tension'].forEach(function(tp){ var es=edges.filter(function(e){ return e.type===tp&&(e.a===cur||e.b===cur); }); if(!es.length) return;
        sec(c,tp==='link'?'Усиливает':'Спорит с'); var ul=el('ul','idea-rel '+(tp==='tension'?'t':'l'));
        es.forEach(function(e){ var o=e.a===cur?e.b:e.a; var li=el('li'); var b=el('button','chip',NI[o].name); b.type='button'; b.addEventListener('click',function(){ pick(o,true); }); li.appendChild(b); var sp=el('span',null,e.t+' '); var a=el('a','chl','гл. '+e.ch); a.href='#ch-'+e.ch; sp.appendChild(a); li.appendChild(sp); ul.appendChild(li); }); c.appendChild(ul); });
      if(st.length){ var dd=el('details','idea-more'); dd.appendChild(el('summary',null,'Как меняется смысл · '+st.length)); var ol=el('ol','p-ev'); st.forEach(function(s){ var li=el('li'); var a=el('a','chl','гл. '+s.ch); a.href='#ch-'+s.ch; li.appendChild(a); li.appendChild(el('span',null,s.t)); ol.appendChild(li); }); dd.appendChild(ol); c.appendChild(dd); }
      var ps=(n.people||[]).filter(function(x){ return PID[x]&&nums(PID[x].chs).some(function(k){ return k<=CUR; }); }); if(ps.length){ sec(c,'Герои'); var pc=el('div','pchips'); ps.forEach(function(x){ var a=el('a','chip',PID[x].name); a.href='#p-'+x; pc.appendChild(a); }); c.appendChild(pc); }
      var re; try{ re=new RegExp(n.qre,'i'); }catch(err){ re=null; }
      var qs=re?sorted.filter(function(q){ return chOf(q)<=CUR&&re.test(q.text); }).slice(0,5):[];
      if(qs.length){ var qd=el('details','idea-more'); qd.appendChild(el('summary',null,'Цитаты · '+qs.length)); var ql=el('div','quotes'); qs.forEach(function(q){ ql.appendChild(quoteCard(q)); }); qd.appendChild(ql); c.appendChild(qd); }
      det.appendChild(c); if(scroll) svg.scrollIntoView({block:'start',behavior:'smooth'}); }
    // список мотивов по группам
    if(chipBox){ GR.concat(loose.length?[{id:'_',name:'Другое'}]:[]).forEach(function(g){ var ns=nodes.filter(function(n){ return g.id==='_'?loose.indexOf(n)>-1:n.group===g.id; }); if(!ns.length) return;
      var row=el('div','idea-grp'); row.appendChild(el('span','rl',g.name)); var w=el('div','idea-gchips');
      ns.forEach(function(n){ var b=el('button','chip',n.label); b.type='button'; b.setAttribute('aria-pressed','false'); b.addEventListener('click',function(){ pick(cur===n.id?null:n.id,true); }); chipEls[n.id]=b; w.appendChild(b); }); row.appendChild(w); chipBox.appendChild(row); }); }
    upd(); pick(null,false); })();

  // ДВЕ ШКАЛЫ
  (function(){ var box=document.getElementById('dual'); if(!box) return;
    var H=(D.history||[]).filter(function(h){ return !h.ch||h.ch<=CUR; }), T=D.timeline.filter(function(e){ return e.y&&(!e.ch||e.ch<=CUR); });
    var KN={economy:'экономика',tech:'техника',society:'общество',history:'история'};
    var hd=el('div','dl-row dl-head'); hd.appendChild(el('span',null,'История')); hd.appendChild(el('span',null,'Роман')); box.appendChild(hd);
    var y0=Math.floor(Math.min.apply(null,H.map(function(h){ return h.y; }).concat(T.map(function(e){ return e.y; })))/10)*10;
    var y1=Math.max.apply(null,H.map(function(h){ return h.y; }).concat(T.map(function(e){ return e.y; })));
    for(var dec=y0;dec<=y1;dec+=10){ (function(dec){ var hs=H.filter(function(h){ return h.y>=dec&&h.y<dec+10; }), ts=T.filter(function(e){ return e.y>=dec&&e.y<dec+10; }); if(!hs.length&&!ts.length) return;
      box.appendChild(el('div','dl-dec',dec+'-е'));
      var row=el('div','dl-row'); var L=el('div','dl-col dl-h'), Rc=el('div','dl-col dl-n');
      hs.forEach(function(h){ var it=h.w?el('a','dl-it'):el('div','dl-it'); if(h.w) it.href='#world'; it.appendChild(el('span','dl-w',h.when+(KN[h.kind]&&!h.w?' · '+KN[h.kind]:''))); it.appendChild(el('span','dl-t',h.t)); L.appendChild(it); });
      ts.forEach(function(e){ var it=el('div','dl-it lane-'+e.lane); it.appendChild(el('span','dl-w',e.when)); it.appendChild(el('span','dl-t',e.text)); var a=el('a','chl',e.src); a.href='#ch-'+(e.ch||1); it.appendChild(a); Rc.appendChild(it); });
      if(!hs.length) L.appendChild(el('span','dl-empty','—')); if(!ts.length) Rc.appendChild(el('span','dl-empty','—'));
      row.appendChild(L); row.appendChild(Rc); box.appendChild(row); })(dec); }
  })();
  // СТРАНИЦА ГЕРОЯ: #p-id
  function linkName(id){ var p=PID[id]; var a=el('a','plink',p?p.name:id); a.href='#p-'+id; return a; }
  function patRe(p){ try{ return p.pat?new RegExp(p.pat):null; }catch(e){ return null; } }
  function renderPerson(id){ var box=document.getElementById('person'); box.textContent=''; var p=PID[id];
    if(!p){ box.appendChild(el('p','empty','Такого героя нет.')); return; }
    var hd=el('div','block p-head'); var back=el('a','more-link','← Все герои'); back.href='#people'; hd.appendChild(back);
    hd.appendChild(el('p','eyebrow',p.group)); hd.appendChild(el('h2',null,p.name));
    if(p.aka) hd.appendChild(el('p','p-aka','Также: '+p.aka.join(', ')));
    if(p.short) hd.appendChild(el('p','lead',p.short)); var cc=el('div','p-chs'); cc.appendChild(el('span','rl','В главах')); chLinks(p.chs,cc); hd.appendChild(cc); box.appendChild(hd);
    if(p.bio.length){ var bio=el('div','block'); bio.appendChild(el('h3',null,'Кто это')); var bc=el('div','card p-bio'); p.bio.forEach(function(t){ bc.appendChild(el('p',null,t)); }); bio.appendChild(bc); box.appendChild(bio); }
    var evs=p.ev.filter(function(e){ return nums(e.ch).every(function(n){ return n<=CUR; }); });
    if(evs.length){ var eb=el('div','block'); eb.appendChild(el('h3',null,'По главам')); var ol=el('ol','p-ev card');
      evs.forEach(function(e){ var li=el('li'); var a=el('a','chl','гл. '+e.ch); a.href='#ch-'+nums(e.ch)[0]; li.appendChild(a); li.appendChild(el('span',null,e.t)); ol.appendChild(li); }); eb.appendChild(ol); box.appendChild(eb); }
    if(p.rel&&p.rel.length){ var rb=el('div','block'); rb.appendChild(el('h3',null,'Связи')); var ul=el('ul','p-rel card');
      p.rel.forEach(function(r){ var li=el('li'); li.appendChild(PID[r.id]&&!PID[r.id].nolink||PID[r.id]?linkName(r.id):el('b',null,r.id)); li.appendChild(el('span',null,' — '+r.t)); ul.appendChild(li); }); rb.appendChild(ul); box.appendChild(rb); }
    var re=patRe(p);
    var lines=(D.storylines||[]).filter(function(L){ return re&&re.test(L.title); });
    if(lines.length){ var lb=el('div','block'); lb.appendChild(el('h3',null,'Сюжетные линии')); lines.forEach(function(L){ var a=el('a','card pline'); a.href='#story'; a.appendChild(el('b',null,L.title)); a.appendChild(el('span',null,'Где остановились: '+L.now)); lb.appendChild(a); }); box.appendChild(lb); }
    var qs=re?sorted.filter(function(q){ return chOf(q)<=CUR&&(re.test(q.text)||re.test(q.context||'')); }):[];
    if(qs.length){ var qb=el('div','block'); qb.appendChild(el('h3',null,'Цитаты ('+qs.length+')')); var ql=el('div','quotes'); qs.forEach(function(q){ ql.appendChild(quoteCard(q)); }); qb.appendChild(ql); box.appendChild(qb); }
    var ms=re?(D.meanings||[]).filter(function(m){ return re.test(JSON.stringify(m)); }):[];
    if(ms.length){ var mb=el('div','block'); mb.appendChild(el('h3',null,'Смыслы')); var mm=el('div','mean'); ms.forEach(function(m){ mm.appendChild(meaningCard(m)); }); mb.appendChild(mm); box.appendChild(mb); }
    var js=(typeof JN!=='undefined'?JN:[]).filter(function(e){ return (p.j||[]).indexOf(e.n)>-1; });
    if(js.length){ var jb=el('div','block'); jb.appendChild(el('h3',null,'Стейнбек о герое')); var jl=el('div','jlist nolink'); js.forEach(function(e){ jl.appendChild(jCard(e,true)); }); jb.appendChild(jl); box.appendChild(jb); }
  }
  // «Герои главы» на экране главы
  var _rc4=renderChapter; renderChapter=function(n){ _rc4(n); var b=document.getElementById('ch-people'); if(!b) return; b.textContent='';
    var ps=PROF.filter(function(p){ return nums(p.chs).indexOf(n)>-1; }); document.getElementById('ch-p-block').hidden=!ps.length;
    ps.forEach(function(p){ var a=el('a','chip',p.name); a.href='#p-'+p.id; b.appendChild(a); }); };

  // АВТОССЫЛКИ: имена героев → справка, «гл. N» → глава
  var LP=PROF.filter(function(p){ return p.pat&&!p.nolink; }).map(function(p){ return {id:p.id,re:p.pat}; });
  var BIG=new RegExp('(гл\\.\\s?\\d+(?:[–-]\\d+)?)'+LP.map(function(x){ return '|('+x.re+')'; }).join(''),'g');
  var SKIP='A,BUTTON,INPUT,TEXTAREA,SCRIPT,STYLE,SUMMARY,H1,H2,NAV,SELECT,OPTION,LABEL';
  function linkify(root,noPeople){
    var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(t){ for(var e=t.parentNode;e&&e!==root.parentNode;e=e.parentNode){ if(e.nodeType===1&&(SKIP.indexOf(e.tagName)>-1||e.classList.contains('nolink'))) return NodeFilter.FILTER_REJECT; } return /\S/.test(t.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT; }}), list=[];
    while(w.nextNode()) list.push(w.currentNode);
    list.forEach(function(t){ var s=t.nodeValue, last=0, frag=null, m; BIG.lastIndex=0;
      while((m=BIG.exec(s))){ if(!m[0]){ BIG.lastIndex++; continue; } var href=null;
        if(m[1]){ var n=nums(m[1])[0]; if(n<=CUR) href='#ch-'+n; }
        else if(!noPeople){ for(var i=0;i<LP.length;i++){ if(m[i+2]){ href='#p-'+LP[i].id; break; } } }
        if(!href) continue; if(!frag) frag=document.createDocumentFragment();
        frag.appendChild(document.createTextNode(s.slice(last,m.index))); var a=document.createElement('a'); a.className='auto'; a.href=href; a.textContent=m[0]; frag.appendChild(a); last=m.index+m[0].length; }
      if(frag){ frag.appendChild(document.createTextNode(s.slice(last))); t.parentNode.replaceChild(frag,t); } });
  }
  function linkAll(){ ['ch-summary','ch-ctx','ch-mean','lines','tl','cast-list','w-sections','ch-world','person','dual','mean','deb','qs','qlist','ch-quotes'].forEach(function(id){ var r=document.getElementById(id); if(r) linkify(r,false); });
    ['j-list','ch-journal'].forEach(function(id){ var r=document.getElementById(id); if(r) linkify(r,true); }); }
  var lt=null; new MutationObserver(function(){ if(lt) return; lt=setTimeout(function(){ lt=null; linkAll(); },30); }).observe(document.querySelector('main'),{childList:true,subtree:true}); linkAll();
  // routing: #chapter, #ch-3, #quotes, #meanings, #people, #story
  var tabs=['chapter','quotes','meanings','people','story','world','journal','person'];
  function show(tab,n){
    tabs.forEach(function(t){ document.getElementById('v-'+t).hidden=(t!==tab); });
    Array.prototype.forEach.call(document.querySelectorAll('nav.tabbar a'),function(a){ if(a.dataset.tab===tab) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current'); });
    if(tab==='chapter') renderChapter(Math.min(Math.max(n||chState,1),MAXCH));
    if(tab==='person'){ renderPerson(n); var pa=document.querySelector('nav.tabbar a[data-tab="people"]'); if(pa) pa.setAttribute('aria-current','page'); }
  }
  function parse(){ var h=(location.hash||'').slice(1); var m=h.match(/^ch-(\d+)$/); if(m) return ['chapter',+m[1]]; var pm=h.match(/^p-([a-z]+)$/); if(pm) return ['person',pm[1]]; if(tabs.indexOf(h)>-1) return [h,null]; return ['chapter',CUR]; }
  function go(tab,n){ var h=tab==='chapter'&&n?'ch-'+n:(tab==='person'?'p-'+n:tab); if(location.hash.slice(1)===h){ show(tab,n); } else { location.hash=h; } window.scrollTo(0,0); }
  window.addEventListener('hashchange',function(){ var r=parse(); show(r[0],r[1]); window.scrollTo(0,0); });
  var r0=parse(); show(r0[0],r0[1]);
}
  fetch('data.json?v='+Date.now(),{cache:'no-cache'}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(function(D){ var R=0; try{ R=+localStorage.getItem('gow-read')||0; }catch(e){} start(window.__eoeGate(D,R)); }).catch(function(e){ var m=document.createElement('p'); m.className='wrap empty'; m.textContent='Не удалось загрузить данные дневника ('+e.message+'). Обнови страницу.'; document.querySelector('main').prepend(m); });
})();
