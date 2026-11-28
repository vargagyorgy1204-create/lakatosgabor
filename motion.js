/* ═══════════════════════════════════════════════════════════════════
   MOTION (EXPERIMENT) — design & motion layer.

   To revert: remove class="motion" from <html> in index.html. Everything
   here and the "MOTION" CSS section is behind that class.
   To delete for good: this file, vendor/, the CSS section, the
   .word-strip block, the .hero-line wrappers and the <script> tag.

   Nothing below the hero is hidden by CSS: elements are hidden only by this script,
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

  /* ── header button: only after the hero (the hero has its own) ──────── */
  const headerCta=document.querySelector('.nav-book');
  new IntersectionObserver(([entry])=>{
    headerCta.classList.toggle('is-shown',!entry.isIntersecting);
    // over the hero only the morph shape is visible: the link itself is not usable there
    headerCta.inert=entry.isIntersecting&&window.matchMedia('(min-width:769px)').matches;
  },{rootMargin:'-90px 0px 0px 0px'}).observe(document.getElementById('hero'));

  /* ── everything else starts on the first sign of a visitor ────────── */
  let started=false;
  const triggers=['scroll','wheel','touchstart','pointerdown','pointermove','keydown'];
  function start(){
    if(started) return;
    started=true;
    triggers.forEach(t=>window.removeEventListener(t,start));
    root.classList.add('motion-ready'); // film grain

    addAtmosphere();
    addCardLines();
    if(reduce) return; // everything stays static and visible

    wordMarquee();
    whenNear(document.getElementById('reviews'),'0px 0px 100% 0px',reviewsMarquee);

    loadScript('vendor/gsap.min.js')
      .then(()=>loadScript('vendor/ScrollTrigger.min.js'))
      .then(()=>{
        gsap.registerPlugin(ScrollTrigger);
        hero();
        marqueeVelocity();
        sections();
        footerParallax();
        footerReveal();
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
    const words={about:'ABOUT',services:'FADE',gallery:'STUDIO',reviews:'STYLE',booking:'IDŐPONT',location:'BUDAPEST'};
    for(const[id,word]of Object.entries(words)){
      document.getElementById(id).prepend(el('div','bg-word',{'aria-hidden':'true','data-word':word}));
    }
  }

  /* ── service cards: hover line ──────────────────────────────────────── */
  function addCardLines(){
    document.querySelectorAll('.service-card').forEach(card=>{
      card.append(el('span','card-line',{'aria-hidden':'true'}));
    });
  }

  /* ── pause button (WCAG 2.2.2): the logo's B inside a turning ring ──── */
  function pauseButton(className,onChange){
    const button=el('button',className+' motion-toggle',{type:'button','aria-label':'Animáció szüneteltetése','aria-pressed':'false'});
    button.append(el('span','logo-b',{'aria-hidden':'true'}));
    let paused=false;
    button.addEventListener('click',()=>{
      paused=!paused;
      button.classList.toggle('is-paused',paused);
      button.setAttribute('aria-pressed',String(paused));
      button.setAttribute('aria-label',paused?'Animáció folytatása':'Animáció szüneteltetése');
      onChange(paused);
    });
    return button;
  }

  /* ── giant word marquee: compositor animation, scroll changes its rate ── */
  const LOOP=45000;
  let words=null;
  function wordMarquee(){
    const strip=document.querySelector('.word-strip');
    const track=strip.querySelector('.word-track');
    words=track.animate([{transform:'translateX(0)'},{transform:'translateX(-50%)'}],{duration:LOOP,iterations:Infinity});
    words.currentTime=LOOP*500; // room to run backwards
    let stopped=false,visible=true;
    const apply=()=>(stopped||!visible)?words.pause():words.play();
    strip.appendChild(pauseButton('word-toggle',p=>{stopped=p;apply();}));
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
  function reviewsMarquee(){
    const wrap=document.querySelector('.reviews-wrap');
    const scroller=wrap.querySelector('.reviews-scroll');
    const cards=Array.from(scroller.children);
    scroller.classList.add('is-looping');
    // enough copies to fill even a very wide screen while the first set scrolls out
    const setWidth=scroller.scrollWidth;
    const copies=Math.ceil(Math.max(window.screen.width,window.innerWidth)/setWidth)+1;
    for(let n=0;n<copies;n++) cards.forEach(card=>{
      const copy=card.cloneNode(true);
      copy.setAttribute('aria-hidden','true');
      scroller.appendChild(copy);
    });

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

    wrap.querySelector('.reviews-nav').prepend(pauseButton('reviews-btn',p=>{stopped=p;run();}));
    // the marquee waits while the cards slide in
    scroller.addEventListener('cards-enter',e=>{holdUntil=performance.now()+e.detail;});
    new IntersectionObserver(([e])=>{visible=e.isIntersecting;run();}).observe(scroller);
  }

  /* ── hero: background parallax; the two name lines drift apart ─────── */
  function hero(){
    const section=document.getElementById('hero');
    const scrub={trigger:section,start:'top top',end:'bottom top',scrub:true};
    gsap.to('.hero-video',{y:()=>section.offsetHeight*(phone?.08:.15),ease:'none',scrollTrigger:{...scrub,invalidateOnRefresh:true}});
    const drift=()=>window.innerWidth*(phone?.22:.18);
    gsap.fromTo('.hero-first',{x:0,opacity:1},{x:()=>-drift(),opacity:0,ease:'none',scrollTrigger:{...scrub,end:'75% top',invalidateOnRefresh:true}});
    gsap.fromTo('.hero-second',{x:0,opacity:1},{x:drift,opacity:0,ease:'none',scrollTrigger:{...scrub,end:'75% top',invalidateOnRefresh:true}});
    gsap.fromTo('.hero-tag,.hero-subtitle',{opacity:1},{opacity:.15,ease:'none',scrollTrigger:{...scrub}});
    // icons and main button fade and drift up together
    gsap.fromTo('.hero-actions',{opacity:1,y:0},{opacity:.15,y:phone?-18:-36,ease:'none',scrollTrigger:{...scrub}});
  }

  /* ── section reveals: replay every time a block comes back into view ── */
  // "enter" starts a little inside the viewport; "reset" only once the block is
  // completely outside it, so nothing flickers at the edges. ScrollTrigger works from
  // the layout position: an IntersectionObserver would never see a fully clipped photo.
  const hidden=item=>({opacity:0,y:phone?18:32,...(item.blur?{filter:'blur(6px)'}:{})});

  // cards of a service row start 0.1 s apart
  function column(card){
    return Array.from(card.parentElement.children).filter(other=>other.offsetTop===card.offsetTop).indexOf(card);
  }
  function cutCard(item){
    const{node,card}=item;
    const delay=column(node)*.1;
    gsap.timeline({delay,onComplete:()=>{node.classList.remove('cutting');gsap.set([...card.halves,card.blade],{opacity:0});gsap.set(card.content,{clearProps:'opacity,transform'});}})
      .fromTo(card.blade,{scaleX:0,opacity:1},{scaleX:1,duration:.45,ease:'power3.inOut'},0)
      .to(card.blade,{opacity:0,duration:.25,ease:'power1.in'},.45)
      // two halves, from above and from below, meet exactly on the line
      .fromTo(card.halves[0],{y:-28,opacity:0},{y:0,opacity:1,duration:.5,ease:'expo.out'},.2)
      .fromTo(card.halves[1],{y:28,opacity:0},{y:0,opacity:1,duration:.5,ease:'expo.out'},.2)
      .to(card.content,{opacity:1,y:0,duration:.6,ease:'power3.out',stagger:.07},.5);
  }
  // reviews: the cards on screen slide in from the right, then the marquee goes on
  function slideCards(item){
    const cards=Array.from(item.node.querySelectorAll('.review-card'));
    const seen=cards.filter(c=>{const r=c.getBoundingClientRect();return r.right>0&&r.left-(phone?60:120)<window.innerWidth;});
    gsap.set(cards.filter(c=>!seen.includes(c)),{clearProps:'opacity,transform'});
    item.node.querySelector('.reviews-scroll').dispatchEvent(new CustomEvent('cards-enter',{detail:800+seen.length*70}));
    gsap.fromTo(seen,{x:phone?60:120,opacity:0},{x:0,opacity:1,duration:.8,ease:'power3.out',stagger:.07,overwrite:true,clearProps:'opacity,transform'});
  }

  // footer: logo rises, then the tagline, then the icons one by one with their ring
  function riseFooter(item){
    const[logo,tagline,icons]=item.footer;
    const timeline=gsap.timeline()
      .to(logo,{opacity:1,y:0,duration:.6,ease:'power3.out'},0)
      .to(tagline,{opacity:1,y:0,duration:.6,ease:'power3.out'},.1);
    icons.forEach((icon,i)=>{
      const at=.28+i*.06;
      timeline.to(icon,{opacity:1,y:0,scale:1,duration:.45,ease:'expo.out'},at)
        .add(()=>icon.classList.add('land'),at+.2);
    });
  }
  function footerReveal(){
    const brand=document.querySelector('.footer-brand');
    watch({node:brand,footer:[brand.querySelector('.footer-logo'),brand.querySelector('.footer-sub'),Array.from(brand.querySelectorAll('.social-in'))]});
  }

  function showItem(item,delay){
    const{node,img,title}=item;
    if(item.footer){
      riseFooter(item);
    }else if(item.card){
      cutCard(item);
    }else if(item.cards){
      slideCards(item);
    }else if(item.from){
      // calendar from the left, form from the right, at the same moment
      gsap.to(node,{x:0,opacity:1,duration:.8,ease:'expo.out',overwrite:true,clearProps:'opacity,transform'});
    }else if(title){
      // blade first (0.6 s, left to right), then the heading rises: the same everywhere
      gsap.killTweensOf([title.text,title.blade]);
      gsap.timeline({delay})
        .fromTo(title.blade,{scaleX:0,opacity:1},{scaleX:1,duration:.45,ease:'power3.inOut'},0)
        .to(title.blade,{opacity:0,duration:.25,ease:'power1.in'},.35)
        .to(title.text,{opacity:1,y:0,...(item.blur?{filter:'blur(0px)'}:{}),duration:.65,ease:'power3.out',clearProps:'opacity,transform,filter'},.4);
    }else if(img){
      const radius=getComputedStyle(node).borderTopLeftRadius;
      gsap.fromTo(node,{clipPath:'inset(100% 0% 0% 0% round '+radius+')'},{clipPath:'inset(0% 0% 0% 0% round '+radius+')',duration:.9,delay,ease:'power3.out',overwrite:true,clearProps:'clipPath'});
      gsap.fromTo(img,{scale:item.base*item.zoom},{scale:item.base,duration:.9,delay,ease:'expo.out',overwrite:true});
    }else{
      gsap.to(node,{opacity:1,y:0,...(item.blur?{filter:'blur(0px)'}:{}),duration:.8,delay,ease:'power3.out',overwrite:true,clearProps:'opacity,transform,filter'});
    }
  }
  function resetItem(item){
    item.shown=false;
    const{node,img,title}=item;
    if(item.footer){
      const[logo,tagline,icons]=item.footer;
      gsap.killTweensOf([logo,tagline,...icons]);
      icons.forEach(icon=>icon.classList.remove('land'));
      gsap.set([logo,tagline],{opacity:0,y:phone?18:32});
      gsap.set(icons,{opacity:0,y:16,scale:.8});
      return;
    }
    if(item.card){
      const parts=[...item.card.halves,item.card.blade,...item.card.content];
      gsap.killTweensOf(parts);
      node.classList.add('cutting');
      gsap.set(parts,{opacity:0});
      gsap.set(item.card.content,{y:16});
      return;
    }
    if(item.cards){
      const cards=node.querySelectorAll('.review-card');
      gsap.killTweensOf(cards);
      gsap.set(cards,{x:phone?60:120,opacity:0});
      return;
    }
    gsap.killTweensOf(title?[title.text,title.blade]:img?[node,img]:node);
    if(item.from){
      gsap.set(node,{x:item.from*(phone?40:80),opacity:0});
    }else if(title){
      gsap.set(title.text,hidden(item));
      gsap.set(title.blade,{opacity:0,scaleX:0});
    }else if(img){
      gsap.set(node,{clipPath:'inset(100% 0% 0% 0% round '+getComputedStyle(node).borderTopLeftRadius+')'});
      gsap.set(img,{scale:item.base*item.zoom});
    }else gsap.set(node,hidden(item));
  }

  // Blocks that enter in the same frame are staggered. After a jump, blocks that were
  // only passed by are left waiting, so they do not delay the ones on screen.
  const queue=new Set();
  const onScreen=node=>{const r=node.getBoundingClientRect();return r.bottom>0&&r.top<window.innerHeight;};
  function flush(){
    const ready=Array.from(queue).filter(item=>!item.shown&&onScreen(item.node));
    queue.clear();
    ready.forEach((item,i)=>{item.shown=true;showItem(item,Math.min(i,5)*.07);});
  }
  function play(item){
    if(item.shown) return;
    if(!queue.size) requestAnimationFrame(flush);
    queue.add(item);
  }
  function rewind(item){
    const rect=item.node.getBoundingClientRect();
    const out=rect.bottom<=0||rect.top>=window.innerHeight;
    // never hide the block that holds the keyboard focus
    if(item.shown&&out&&!item.node.contains(document.activeElement)) resetItem(item);
  }

  function watch(item){
    const rect=item.node.getBoundingClientRect();
    item.shown=true;
    // what is on screen right now stays as it is; the rest waits for its entrance
    if(rect.top>=window.innerHeight||rect.bottom<=0) resetItem(item);
    const enter=()=>play(item),leave=()=>rewind(item);
    ScrollTrigger.create({trigger:item.node,start:'clamp(top 85%)',end:'bottom 10%',onEnter:enter,onEnterBack:enter,onRefresh:self=>{if(self.isActive) enter();}});
    ScrollTrigger.create({trigger:item.node,start:'top bottom',end:'bottom top',onLeave:leave,onLeaveBack:leave});
  }
  // Blur only on text: blurring large panels costs a repaint of the whole panel every frame
  const TEXT='.section-eyebrow,.section-title,p';
  function bladeParts(heading){
    const wrap=el('span','title-wrap'),text=el('span','title-text'),blade=el('span','blade',{'aria-hidden':'true'});
    text.append(...heading.childNodes);
    wrap.append(text,blade);
    heading.append(wrap);
    return{text,blade};
  }
  const reveal=nodes=>nodes.forEach(node=>watch({
    node,blur:!phone&&node.matches(TEXT),
    title:node.matches('.section-title')?bladeParts(node):null
  }));
  const clipReveal=(frames,zoom)=>frames.forEach(node=>{
    const img=node.querySelector('img');
    // the picture keeps its own scale (one gallery photo is already 2x)
    watch({node,img,zoom,base:gsap.getProperty(img,'scaleX')||1});
  });

  const cardReveal=cards=>cards.forEach(node=>{
    const content=Array.from(node.querySelectorAll('.svc-icon,.service-name,.service-desc,.service-price,.service-time'));
    const halves=[el('span','cut-half cut-top',{'aria-hidden':'true'}),el('span','cut-half cut-bottom',{'aria-hidden':'true'})];
    const blade=el('span','card-blade',{'aria-hidden':'true'});
    node.append(...halves,blade);
    watch({node,card:{content,halves,blade}});
  });

  const notYetSeen=node=>node.getBoundingClientRect().top>window.innerHeight*.85;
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
      about:()=>{reveal(q('#about .section-eyebrow,#about .section-title,.about-text p,.stat-item'));clipReveal(q('.about-photo'),1.15);countUp();},
      services:()=>{reveal(q('#services .section-eyebrow,#services .section-title'));cardReveal(q('.service-card'));},
      gallery:()=>{reveal(q('#gallery .section-eyebrow,#gallery .section-title'));clipReveal(q('.gallery-item'),1.1);},
      reviews:()=>{reveal(q('#reviews .section-eyebrow,#reviews .section-title,.reviews-note'));watch({node:document.querySelector('.reviews-wrap'),cards:true});},
      booking:()=>{
        reveal(q('#booking .section-eyebrow,#booking .section-title'));
        watch({node:document.querySelector('.calendar-wrap'),from:-1});
        watch({node:document.querySelector('.form-wrap'),from:1});
      },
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

  // The footer word drifts a little as the footer comes into view
  function footerParallax(){
    // ends exactly centred; the footer has room for this small offset
    gsap.fromTo('.footer-word',{y:phone?8:16},{y:0,ease:'none',scrollTrigger:{trigger:'footer',start:'top bottom',end:'bottom bottom',scrub:true}});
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
    document.addEventListener('menu-toggle',e=>e.detail?lenis.stop():lenis.start());
    lenis.on('scroll',ScrollTrigger.update);
    gsap.ticker.add(time=>lenis.raf(time*1000));
    gsap.ticker.lagSmoothing(0);
  }
})();
