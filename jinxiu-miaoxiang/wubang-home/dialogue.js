'use strict';
function createHomeStory(scene) {
  const stateKey = 'jinxiu-miaoxiang.wubang-home.skirt-intro.v1';
  const lines = [
    [1,'o','“务榜，今天良公因为我们和寨民吵架了，\n对不起，让你担心了。”','lookUp','sew',1200,40],
    [2,'w','“回来就好，事情过去了就别放在心上。”','pauseSewing','idle',1350,42],
    [3,'w','“我一直想给你做一套特别的盛装，\n其他衣裳都准备好了，就差一条短裙。”','liftCloth','curious',1400,40],
    [4,'o','短裙？','curious','idle',850,44],
    [5,'w','“短裙你穿起来肯定轻巧又好看”','relax','leanForward',1200,42],
    [6,'w','“我想让你自己试着做一做，传承我的手艺。”','explain','nod',1400,40],
    [7,'w','“绣房里的材料都准备好了，\n我会把制作方法告诉你，你去试试看吧。”','sew','nod',1480,40],
    [8,'o','“好！我一定认真做好。”','excited','relax',1060,40]
  ].map(([id,speaker,text,action,listen,duration,speed]) =>
    ({id,speaker,text,action,listen,duration,speed,pause:100}));
  const root = document.querySelector('#story');
  const speech = root.querySelector('#speech');
  const resize = () => root.style.transform = 'scale('+scene.getBoundingClientRect().width/2100+')';
  new ResizeObserver(resize).observe(scene);
  resize();
  let completed=false, ready=false, active=false, closing=false, index=0, count=0, timer;
  try { completed=localStorage.getItem(stateKey)==='1' } catch {}
  window.wubangHomeStory = Object.freeze({stateKey, canStartEmbroidery:()=>completed});

  // Forward lean in degrees, lift, sewing cluster lift and head dip in design pixels.
  const motion = {
    idle:[0,0,0,0], pauseSewing:[.65,2,0,-2], lookUp:[.8,3,0,-2],
    curious:[.5,2,0,-2], liftCloth:[.32,1,5,2], leanForward:[.85,0,0,0],
    sew:[.24,0,3,2], explain:[.7,2,3,-1], nod:[.4,0,0,3],
    excited:[1,6,0,-2], relax:[.35,0,1,3]
  };
  const smooth = x => (1-Math.cos(Math.PI*Math.min(1,Math.max(0,x))))/2;
  function portrait(id,image) {
    const el=root.querySelector('#'+id), ctx=el.getContext('2d');
    const {width,height}=el, left=id==='w';
    const original=document.createElement('canvas');
    original.width=width; original.height=height;
    original.getContext('2d').drawImage(image,0,0,width,left?width*237/164:height);
    const shade=ctx.createLinearGradient(0,left?140:75,0,height-6);
    shade.addColorStop(0,'rgba(0,0,0,.04)');
    shade.addColorStop(.45,'rgba(0,0,0,.40)');
    shade.addColorStop(.8,'rgba(0,0,0,.80)');
    shade.addColorStop(1,'black');
    let darkness, startDark, target, changed, pose=[0,0,0,0], previous=pose;
    return {
      cue(speaking,now,first) {
        previous=pose;
        target=speaking?0:1;
        startDark=first?target:(darkness ?? target);
        changed=now;
      },
      draw(now,line) {
        const speaking=line.speaker===id;
        const action=speaking?line.action:line.listen;
        const age=now-changed;
        const phase=Math.min(1, Math.max(0,(age-(speaking?0:170))/line.duration));
        const pulse=Math.sin(Math.PI*phase)**2;
        const blend=smooth(age/230);
        pose=motion[action].map((v,k)=>previous[k]*(1-blend)+v*pulse);
        const [lean,lift,cloth,dip]=pose;
        const breath=Math.sin(now*.001*(left?1.56:1.82))*(speaking?1.9:1);
        darkness=startDark+(target-startDark)*smooth(age/300);
        ctx.clearRect(0,0,width,height);
        ctx.save();
        el.style.rotate=(left?lean:-lean)+'deg';
        // Sample contiguous rows. Hands, needle, thread and fabric share one offset.
        // The head and hand bands remain rigid, easing into the torso between them.
        let from=0, lastOffset;
        for(let y=0;y<=height;y++) {
          const head=1-smooth((y/height-.39)/.2);
          const hand=left?smooth((y-315)/54):0;
          const offset=Math.round((lift+breath)*(1-smooth((y/height-.88)/.12))
            -dip*head+cloth*hand*(action==='sew'?Math.cos(phase*4*Math.PI):1));
          if(y && (offset!==lastOffset || y===height)) {
            ctx.drawImage(original,0,from+lastOffset,width,y-from,0,from,width,y-from);
            from=y;
          }
          lastOffset=offset;
        }
        ctx.restore();
        ctx.globalCompositeOperation='source-atop';
        ctx.globalAlpha=darkness;
        ctx.fillStyle=shade;
        ctx.fillRect(0,0,width,height);
        ctx.globalAlpha=1;
        ctx.globalCompositeOperation='source-over';
      }
    };
  }
  let actors,lastFrame=0;
  function animate(now) {
    if(!active)return;
    if(now-lastFrame>=40) {
      actors.forEach(actor=>actor.draw(now,lines[index]));
      lastFrame=now;
    }
    requestAnimationFrame(animate);
  }
  function reveal(n) {
    const line=lines[index];
    count=n;
    speech.textContent=line.text.slice(0,n);
    const done=count===line.text.length;
    root.classList.toggle('done',done);
    if(!done) timer=setTimeout(()=>reveal(n+1),line.speed+(/[，。！？]/.test(line.text[n-1])?line.pause:0));
  }
  function show(first) {
    const line=lines[index], now=performance.now();
    root.dataset.speaker=line.speaker;
    count=0;
    speech.textContent='';
    root.classList.remove('done');
    actors.forEach((actor,i)=>actor.cue(line.speaker==='wo'[i],now,first));
    timer=setTimeout(()=>reveal(1),first?320:65);
  }
  return {
    async prepare(npc) {
      const w=portrait('w',npc);
      const bubble=new Image(), child=new Image();
      bubble.src='./assets/talk.png';
      child.src='./assets/ouliang.png';
      await Promise.all([bubble.decode(),child.decode(),document.fonts.load('33.4px HomePixel')]);
      actors=[w,portrait('o',child)];
      ready=true;
      return bubble;
    },
    get available(){return ready&&!active},
    get active(){return active},
    start() {
      if(!this.available)return false;
      active=true;
      index=0;
      root.setAttribute('aria-hidden','false');
      root.classList.add('open');
      show(true);
      animate(performance.now());
      return true;
    },
    advance() {
      if(!active||closing)return;
      clearTimeout(timer);
      if(count<lines[index].text.length)return reveal(lines[index].text.length);
      if(index+1<lines.length){index++;show(false);return}
      closing=true;
      root.classList.remove('open');
      root.setAttribute('aria-hidden','true');
      setTimeout(()=>{
        closing=active=false;
        if(completed)return; // 重看时不重复触发绣房任务。
        completed=true;
        try {localStorage.setItem(stateKey,'1')} catch {}
        window.dispatchEvent(new CustomEvent('wubang:dialogue-complete',{detail:{stateKey}}));
      },330);
    }
  };
}
