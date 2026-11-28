/* ═══════════════════════════════════════════════════════════════════
   MOTION (EXPERIMENT) — design & motion layer.

   To revert: remove class="motion" from <html> in index.html. Everything
   here and the "MOTION" CSS section is behind that class.
   To delete for good: this file, vendor/, the CSS section, the
   .word-strip block, the .hero-line wrappers and the <script> tag.

   Nothing is hidden by CSS: elements are hidden only by this script,
   shortly before they animate in. If a library fails to load, the page
   stays fully visible.
   ═══════════════════════════════════════════════════════════════════ */
(function(){
  const root=document.documentElement;
  if(!root.classList.contains('motion')) return;

  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone=window.matchMedia('(max-width:768px)').matches;
  const mouse=window.matchMedia('(hover:hover) and (pointer:fine) and (min-width:769px)').matches;

  function loadScript(src){
    return new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.src=src;s.onload=resolve;s.onerror=reject;
      document.head.appendChild(s);
    });
  }
  function whenNear(el,margin,run){
    const io=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting)) return;
      io.disconnect();run();
    },{rootMargin:margin});
    io.observe(el);
  }
  function el(tag,className,attrs){
    const node=document.createElement(tag);
    node.className=className;
    for(const[k,v]of Object.entries(attrs||{})) node.setAttribute(k,v);
    return node;
  }

  /* ── sticky booking bar (phones; CSS hides it on wider screens) ───── */
  // Built when the page is idle, so it does not add to the load work
  const idle=window.requestIdleCallback||(run=>setTimeout(run,200));
  function bookBar(){
    const bar=el('aside','book-bar',{'aria-label':'Gyors foglalás'});
    const link=el('a','book-bar-btn',{href:'#booking'});
    link.textContent='IDŐPONTOT FOGLALOK';
    bar.appendChild(link);
    document.body.appendChild(bar);
    new IntersectionObserver(([entry])=>{
      bar.classList.toggle('is-hidden',entry.isIntersecting);
    }).observe(document.getElementById('booking'));
  }
  window.addEventListener('load',()=>idle(bookBar,{timeout:2000}));

  /* ── everything else starts on the first sign of a visitor ────────── */
  let started=false;
  const triggers=['scroll','wheel','touchstart','pointerdown','pointermove','keydown'];
  function start(){
    if(started) return;
    started=true;
    triggers.forEach(t=>window.removeEventListener(t,start));
    root.classList.add('motion-ready'); // film grain

    addAtmosphere();
    const icons=addIcons();
    if(reduce) return; // everything stays static and visible

    wordMarquee(icons);
    whenNear(document.getElementById('reviews'),'0px 0px 100% 0px',()=>reviewsMarquee(icons));

    loadScript('vendor/gsap.min.js')
      .then(()=>loadScript('vendor/ScrollTrigger.min.js'))
      .then(()=>{
        gsap.registerPlugin(ScrollTrigger);
        hero();
        marqueeVelocity();
        sections();
        watchHeight();
        if(mouse) return loadScript('vendor/lenis.min.js').then(smoothScroll);
      })
      .catch(()=>{/* the page is complete without animations */});
  }
  triggers.forEach(t=>window.addEventListener(t,start,{passive:true}));
  window.addEventListener('load',()=>{
    if(location.hash) start();
    // -2px: the strip starting exactly at the bottom edge does not count as seen
    else whenNear(document.querySelector('.word-strip'),'0px 0px -2px 0px',start);
  });

  /* ── atmosphere: big outlined background words ─────────────────────── */
  function addAtmosphere(){
    const words={about:'RÓLAM',services:'FADE',gallery:'GALÉRIA',reviews:'STÍLUS',booking:'IDŐPONT',location:'BUDAPEST'};
    for(const[id,word]of Object.entries(words)){
      document.getElementById(id).prepend(el('div','bg-word',{'aria-hidden':'true','data-word':word}));
    }
  }

  /* ── service icons (Lucide) and the hover line ─────────────────────── */
  function addIcons(){
    const names=['scissors','brush','layers','sparkles','pocket-knife','user'];
    document.querySelectorAll('.service-card').forEach((card,i)=>{
      card.prepend(el('i','icon icon--lg svc-icon',{'data-lucide':names[i]}));
      card.append(el('span','card-line',{'aria-hidden':'true'}));
    });
    const render=()=>window.lucide.createIcons({attrs:{'stroke-width':1.75}});
    const ready=loadScript('https://unpkg.com/lucide@latest/dist/umd/lucide.js').then(render).catch(()=>{});
    return {then:run=>ready.then(()=>{run&&run();if(window.lucide)render();})};
  }

  /* ── pause / play button (WCAG 2.2.2) ──────────────────────────────── */
  function pauseButton(className,what,onChange,icons){
    const button=el('button',className+' motion-toggle',{type:'button','aria-label':what+' megállítása'});
    button.append(el('i','icon icon-pause',{'data-lucide':'pause'}),el('i','icon icon-play',{'data-lucide':'play'}));
    let paused=false;
    button.addEventListener('click',()=>{
      paused=!paused;
      button.classList.toggle('is-paused',paused);
      button.setAttribute('aria-label',what+(paused?' elindítása':' megállítása'));
      onChange(paused);
    });
    icons.then();
    return button;
  }

  /* ── giant word marquee: compositor animation, scroll changes its rate ── */
  const LOOP=45000;
  let words=null;
  function wordMarquee(icons){
    const strip=document.querySelector('.word-strip');
    const track=strip.querySelector('.word-track');
    words=track.animate([{transform:'translateX(0)'},{transform:'translateX(-50%)'}],{duration:LOOP,iterations:Infinity});
    words.currentTime=LOOP*500; // room to run backwards
    let stopped=false,visible=true;
    const apply=()=>(stopped||!visible)?words.pause():words.play();
    strip.appendChild(pauseButton('word-toggle','A feliratsor',p=>{stopped=p;apply();},icons));
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;apply();}).observe(strip);
  }
  function marqueeVelocity(){
    const state={rate:1};
    const set=()=>words.updatePlaybackRate(state.rate);
    ScrollTrigger.create({
      onUpdate:self=>{
        const boost=1+Math.min(Math.abs(self.getVelocity())/350,5);
        state.rate=self.direction*boost;
        set();
        // settle back to the normal speed, keeping the last direction
        gsap.to(state,{rate:self.direction,duration:.9,ease:'power3.out',overwrite:true,onUpdate:set});
      }
    });
  }

  /* ── reviews: the native scroller moves by itself ──────────────────── */
  function reviewsMarquee(icons){
    const wrap=document.querySelector('.reviews-wrap');
    const scroller=wrap.querySelector('.reviews-scroll');
    const cards=Array.from(scroller.children);
    cards.forEach(card=>{
      const copy=card.cloneNode(true);
      copy.setAttribute('aria-hidden','true');
      scroller.appendChild(copy);
    });
    scroller.classList.add('is-looping');

    const SPEED=28; // px per second
    let pos=scroller.scrollLeft,written=-1,last=0,frame=0,holdUntil=0;
    let hovered=false,focused=false,stopped=false,visible=false;
    const loopWidth=()=>scroller.children[cards.length].offsetLeft-scroller.children[0].offsetLeft;
    let width=loopWidth();
    window.addEventListener('resize',()=>{width=loopWidth();},{passive:true});

    const tick=now=>{
      frame=requestAnimationFrame(tick);
      const dt=Math.min(now-last,64);last=now;
      if(hovered||focused||stopped||now<holdUntil){pos=scroller.scrollLeft;return;}
      pos+=SPEED*dt/1000;
      if(pos>=width) pos-=width;
      // write only when the position really moved a pixel: fewer repaints
      const next=Math.round(pos);
      if(next!==written){written=next;scroller.scrollLeft=next;}
    };
    const run=()=>{
      cancelAnimationFrame(frame);
      if(!visible||stopped) return;
      pos=scroller.scrollLeft;last=performance.now();
      frame=requestAnimationFrame(tick);
    };
    const hold=()=>{holdUntil=performance.now()+4000;};

    wrap.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse') hovered=true;});
    wrap.addEventListener('pointerleave',()=>{hovered=false;});
    wrap.addEventListener('focusin',e=>{focused=e.target.matches(':focus-visible');});
    wrap.addEventListener('focusout',()=>{focused=false;});
    ['touchstart','touchmove','wheel','keydown'].forEach(t=>scroller.addEventListener(t,hold,{passive:true}));

    // Arrows: jump to the identical card in the other copy first, so there is always room
    const step=()=>scroller.children[1].offsetLeft-scroller.children[0].offsetLeft;
    document.getElementById('rev-prev').addEventListener('click',()=>{
      hold();if(scroller.scrollLeft<step()) scroller.scrollLeft+=width;
    },{capture:true});
    document.getElementById('rev-next').addEventListener('click',()=>{
      hold();if(scroller.scrollLeft>=width) scroller.scrollLeft-=width;
    },{capture:true});

    wrap.querySelector('.reviews-nav').prepend(pauseButton('reviews-btn','A vélemények görgetése',p=>{stopped=p;run();},icons));
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;run();}).observe(scroller);
  }

  /* ── hero: parallax and fade while scrolling away ──────────────────── */
  function hero(){
    const section=document.getElementById('hero');
    const scrub={trigger:section,start:'top top',end:'bottom top',scrub:true};
    gsap.to('.hero-video',{y:()=>section.offsetHeight*(phone?.08:.15),ease:'none',scrollTrigger:{...scrub,invalidateOnRefresh:true}});
    gsap.to('.hero-content',{opacity:.15,y:phone?-16:-40,ease:'none',scrollTrigger:{...scrub}});
  }

  /* ── section reveals, set up only when a section comes near ────────── */
  const notYetSeen=node=>node.getBoundingClientRect().top>window.innerHeight*.85;

  // Blur only on text: blurring large panels costs a repaint of the whole panel every frame
  const TEXT='.section-eyebrow,.section-title,p';
  function reveal(nodes){
    const list=nodes.filter(notYetSeen);
    if(!list.length) return;
    gsap.set(list,{opacity:0,y:phone?18:32});
    const text=phone?[]:list.filter(node=>node.matches(TEXT));
    if(text.length) gsap.set(text,{filter:'blur(6px)'});
    ScrollTrigger.batch(list,{
      start:'clamp(top 85%)',once:true,
      onEnter:batch=>batch.forEach((node,i)=>gsap.to(node,{
        opacity:1,y:0,...(text.includes(node)?{filter:'blur(0px)'}:{}),
        duration:.8,delay:i*.07,ease:'power3.out',
        clearProps:'opacity,transform,filter'
      }))
    });
  }

  function clipReveal(frames){
    const list=frames.filter(notYetSeen);
    if(!list.length) return;
    const closed=node=>'inset(100% 0% 0% 0% round '+getComputedStyle(node).borderTopLeftRadius+')';
    const opened=node=>'inset(0% 0% 0% 0% round '+getComputedStyle(node).borderTopLeftRadius+')';
    // the picture keeps its own inline scale (one gallery photo is already 2x)
    const base=new Map(list.map(frame=>{
      const img=frame.querySelector('img');
      return [img,gsap.getProperty(img,'scaleX')||1];
    }));
    const zoom=frames[0].classList.contains('about-photo')?1.15:1.1;
    list.forEach(frame=>{
      const img=frame.querySelector('img');
      gsap.set(frame,{clipPath:closed(frame)});
      gsap.set(img,{scale:base.get(img)*zoom});
    });
    ScrollTrigger.batch(list,{
      start:'clamp(top 85%)',once:true,
      onEnter:batch=>batch.forEach((frame,i)=>{
        const img=frame.querySelector('img');
        gsap.fromTo(frame,{clipPath:closed(frame)},{clipPath:opened(frame),duration:.9,delay:i*.07,ease:'power3.out',clearProps:'clipPath'});
        gsap.to(img,{scale:base.get(img),duration:.9,delay:i*.07,ease:'expo.out'});
      })
    });
  }

  function countUp(){
    document.querySelectorAll('.stat-num').forEach((node,i)=>{
      const final=node.textContent;
      const match=final.match(/^([\d.]+)(.*)$/);
      if(!match||!notYetSeen(node)) return;
      const[,number,suffix]=match;
      const decimals=(number.split('.')[1]||'').length;
      const value={n:0};
      node.textContent=value.n.toFixed(decimals)+suffix;
      ScrollTrigger.create({
        trigger:node,start:'clamp(top 85%)',once:true,
        onEnter:()=>gsap.to(value,{
          n:Number(number),duration:.9,delay:i*.07,ease:'power3.out',
          onUpdate:()=>{node.textContent=value.n.toFixed(decimals)+suffix;},
          onComplete:()=>{node.textContent=final;}
        })
      });
    });
  }

  function sections(){
    const q=selector=>Array.from(document.querySelectorAll(selector));
    const setup={
      about:()=>{reveal(q('#about .section-eyebrow,#about .section-title,.about-text p,.stat-item'));clipReveal(q('.about-photo'));countUp();},
      services:()=>reveal(q('#services .section-eyebrow,#services .section-title,.service-card')),
      gallery:()=>{reveal(q('#gallery .section-eyebrow,#gallery .section-title'));clipReveal(q('.gallery-item'));},
      reviews:()=>reveal(q('#reviews .section-eyebrow,#reviews .section-title,.reviews-note,.reviews-wrap')),
      booking:()=>reveal(q('#booking .section-eyebrow,#booking .section-title,.calendar-wrap,.form-wrap')),
      location:()=>reveal(q('#location .section-eyebrow,#location .section-title,.map-wrap,.location-info'))
    };
    for(const[id,run]of Object.entries(setup)){
      const section=document.getElementById(id);
      whenNear(section,'0px 0px 100% 0px',()=>{
        run();
        const word=section.querySelector('.bg-word');
        const shift=phone?20:60;
        gsap.fromTo(word,{y:shift},{y:-shift,ease:'none',scrollTrigger:{trigger:section,start:'top bottom',end:'bottom top',scrub:true}});
      });
    }
  }

  // The calendar, fonts and images can change the page height after setup
  function watchHeight(){
    let timer=0,height=document.body.offsetHeight;
    new ResizeObserver(([entry])=>{
      const next=Math.round(entry.contentRect.height);
      if(next===height) return;
      height=next;
      clearTimeout(timer);
      timer=setTimeout(()=>ScrollTrigger.refresh(),200);
    }).observe(document.body);
  }

  /* ── smooth wheel scrolling, desktop with a mouse only ─────────────── */
  function smoothScroll(){
    const lenis=new Lenis({lerp:.11,anchors:true,allowNestedScroll:true});
    lenis.on('scroll',ScrollTrigger.update);
    gsap.ticker.add(time=>lenis.raf(time*1000));
    gsap.ticker.lagSmoothing(0);
  }
})();
