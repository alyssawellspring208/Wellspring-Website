(function(){
  var d=document, root=d.documentElement;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var desk=window.matchMedia?matchMedia('(min-width:900px) and (min-height:680px)'):{matches:false};
  root.classList.add('js');
  var top=d.querySelector('.top'), sticky=d.querySelector('.sticky'), bar=d.querySelector('.progress span');
  var cta=d.querySelector('.top .btn-sm');
  var slides=[].slice.call(d.querySelectorAll('.slide'));
  var dots=[].slice.call(d.querySelectorAll('.dots a'));
  var cur=d.querySelector('[data-current]'), tot=d.querySelector('[data-total]');
  var pad=function(n){return (n<10?'0':'')+n};
  if(tot) tot.textContent=pad(slides.length);

  /* clinic map stage */
  var stage=d.querySelector('#model'), shown=-1, mapTimer=null;
  var steps=stage?+stage.getAttribute('data-steps'):0;
  function showClinics(n){ /* n = index of last visible clinic */
    if(!stage||n===shown) return;
    [].forEach.call(stage.querySelectorAll('[data-step]'),function(el){
      var k=+el.getAttribute('data-step'); el.classList.toggle('on',k<=n);
      if(el.classList.contains('pin')) el.classList.toggle('new',k===n);
    });
    stage.classList.toggle('done',n>=steps-1); shown=n;
  }
  function stepIn(el,n){
    var r=el.getBoundingClientRect();
    return Math.max(0,Math.min(n-1,Math.floor((-r.top+innerHeight*0.5)/innerHeight)));
  }
  function stageStep(){ return stepIn(stage,steps); }

  /* team stage: one person per scroll step, the bench builds along the top, then the full roster */
  var teamEl=d.querySelector('#team'), tSteps=teamEl?+teamEl.getAttribute('data-steps'):0, tShown=-1;
  var tPanels=teamEl?[].slice.call(teamEl.querySelectorAll('.panel')):[], tBench=teamEl?[].slice.call(teamEl.querySelectorAll('.bench li')):[], tCount=teamEl?teamEl.querySelector('[data-team-count]'):null;
  function teamShow(n){
    if(!teamEl||n===tShown) return; tShown=n;
    tPanels.forEach(function(pn,k){pn.classList.toggle('on',k===n);pn.classList.toggle('gone',k<n)});
    tBench.forEach(function(li,k){li.classList.toggle('on',k<n);li.style.transitionDelay=(k===n-1?'.15s':'0s')});
    teamEl.classList.toggle('roster-on',n>=tSteps-1);
    if(tCount) tCount.textContent=Math.min(n+1,tBench.length);
  }

  /* header, progress bar, sticky CTA, map step */
  var ticking=false;
  function frame(){
    ticking=false;
    var y=window.scrollY||0, h=root.scrollHeight-innerHeight;
    if(top) top.classList.toggle('solid',y>40);
    if(sticky) sticky.classList.toggle('show',y>520);
    if(bar) bar.style.transform='scaleX('+(h>0?Math.min(1,y/h):0)+')';
    if(stage&&desk.matches&&stage.classList.contains('seen')) showClinics(stageStep());
    if(teamEl&&desk.matches) teamShow(stepIn(teamEl,tSteps));
    /* active slide = the last one whose top has passed the middle of the screen; the last one at the very bottom */
    var mid=innerHeight*0.5, a=0;
    for(var i=0;i<slides.length;i++){ if(slides[i].getBoundingClientRect().top<=mid) a=i; }
    if(h>0&&y>=h-2) a=slides.length-1;
    setActive(a); seen(slides[a]);
  }
  function onScroll(){if(!ticking){ticking=true;requestAnimationFrame(frame)}}
  addEventListener('scroll',onScroll,{passive:true}); addEventListener('resize',onScroll);

  /* active slide: counter, dots, entrance, CTA shine */
  var active=-1;
  function setActive(i){
    if(i===active) return;
    var first=active<0; active=i;
    if(cur) cur.textContent=pad(i+1);
    dots.forEach(function(a,k){a.classList.toggle('on',k===i); if(k===i) a.setAttribute('aria-current','true'); else a.removeAttribute('aria-current')});
    if(cta&&!first&&!reduce){cta.classList.remove('shine'); void cta.offsetWidth; cta.classList.add('shine');}
  }
  function seen(s){
    if(s.classList.contains('seen')) return; s.classList.add('seen');
    if(s===stage){
      if(desk.matches&&!reduce) showClinics(stageStep());
      else { var k=0; showClinics(reduce?steps-1:0); if(!reduce) mapTimer=setInterval(function(){k++; showClinics(k); if(k>=steps-1) clearInterval(mapTimer)},650); }
    }
  }
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(e.isIntersecting){seen(e.target);}
    })},{threshold:0,rootMargin:'-45% 0px -45% 0px'});
    slides.forEach(function(s){io.observe(s)});
  } else { slides.forEach(seen); showClinics(steps-1); }
  if(reduce) slides.forEach(seen);
  slides[0]&&seen(slides[0]); setActive(0); frame();

  /* keyboard: arrows and page keys move one slide (or one clinic inside the map) */
  function goEl(el){ el.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'}); }
  addEventListener('keydown',function(e){
    if(root.classList.contains('ws-lock')) return;
    if(e.altKey||e.ctrlKey||e.metaKey) return;
    var t=e.target; if(t&&(t.isContentEditable||/^(input|textarea|select|button)$/i.test(t.tagName))) return;
    var down=['ArrowDown','PageDown'].indexOf(e.key)>-1||(e.key===' '&&!e.shiftKey);
    var up=['ArrowUp','PageUp'].indexOf(e.key)>-1||(e.key===' '&&e.shiftKey);
    if(!down&&!up) return;
    var stg=[stage,teamEl].filter(Boolean), cs=null;
    stg.forEach(function(x){ if(slides[active]===x) cs=x; });
    var snaps=cs&&desk.matches?[].slice.call(cs.querySelectorAll('.stage-snaps i')):[];
    if(snaps.length){
      var k=stepIn(cs,snaps.length);
      if(down&&k<snaps.length-1){e.preventDefault();goEl(snaps[k+1]);return}
      if(up&&k>0){e.preventDefault();goEl(snaps[k-1]);return}
    }
    if(down&&active<slides.length-1){e.preventDefault();goEl(slides[active+1]);}
    else if(up&&active>0){e.preventDefault();var p=slides[active-1], ps=desk.matches?p.querySelectorAll('.stage-snaps i'):[];
      if(ps.length) goEl(ps[ps.length-1]); else goEl(p);}
  });

  /* problem ring: show what each provider sees */
  var frac=d.querySelector('.frac');
  if(frac){
    var frags=[].slice.call(frac.querySelectorAll('.frag')), labs=frac.querySelectorAll('.flab'), cards=d.querySelectorAll('.frac-info .fc'), fcur=-1;
    var pick=function(i){ fcur=i;
      frac.classList.toggle('hot',i>=0);
      frags.forEach(function(f,k){f.classList.toggle('on',k===i);f.setAttribute('aria-pressed',k===i)});
      [].forEach.call(labs,function(l,k){l.classList.toggle('on',k===i)});
      [].forEach.call(cards,function(c,k){c.classList.toggle('on',k===i)});
    };
    var fdown=-2;
    frags.forEach(function(f,k){
      f.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse')pick(k)});
      f.addEventListener('pointerdown',function(e){fdown=e.pointerType==='mouse'?-3:fcur});
      f.addEventListener('focus',function(){if(fdown===-2)pick(k)});
      f.addEventListener('click',function(){pick(fdown===k?-1:k);fdown=-2});
      f.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();pick(fcur===k?-1:k)}});
    });
    frac.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')pick(-1)});
    frac.addEventListener('focusout',function(e){if(!frac.contains(e.relatedTarget))pick(-1)});
  }

  /* why now: count up the proof number once the slide is seen */
  var cnt=d.querySelector('.why .count');
  if(cnt&&'IntersectionObserver' in window&&!reduce){
    var to=+cnt.getAttribute('data-to'); cnt.textContent='+0';
    var io2=new IntersectionObserver(function(es){ if(!es[0].isIntersecting) return; io2.disconnect();
      var t0=null; function st(t){ if(!t0) t0=t; var p=Math.min(1,(t-t0)/1300); p=1-Math.pow(1-p,3);
        cnt.textContent='+'+Math.round(to*p); if(p<1) requestAnimationFrame(st); }
      setTimeout(function(){requestAnimationFrame(st)},350);
    },{threshold:.4});
    io2.observe(cnt);
  }
})();
