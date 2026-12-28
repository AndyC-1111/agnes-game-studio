// Jedna dlaždice má 32 kreslicích bodů. Stejná funkce se přibalí k hotové hře.
function engine(){
  const $=s=>document.querySelector(s), canvas=$('article canvas'), c=canvas.getContext('2d')
  const art=artwork(),{tile}=art.paint(c)
  // Cache patří konkrétní hře a změně odstínu. Kresby mají vlastní identitu.
  const custom=new WeakMap(),icons=new Map()
  let theme=''
  function sprite(t,x,y,g){
    const id=art.look(t),own=id[0]==='U'
    const drawing=own&&!(t===g.hero&&g.shopTint)
    const cache=drawing?custom:icons,key=drawing?g.art[Number(id.slice(1))]:t
    if(!cache.has(key)){
      const bitmap=document.createElement('canvas')
      bitmap.width=bitmap.height=32
      const brush=bitmap.getContext('2d')
      art.paint(brush).tile(t,0,0,g)
      // Vlastní kresby a předměty v roli hrdiny nemají vlastní barevnou paletu postav.
      if(t===g.hero&&id[0]!=='A'&&g.shopTint){
        brush.globalCompositeOperation='source-atop'
        brush.globalAlpha=.55
        brush.fillStyle=art.colors[g.tint]
        brush.fillRect(0,0,32,32)
      }
      cache.set(key,bitmap)
    }
    c.drawImage(cache.get(key),Math.round(x),Math.round(y))
  }
  function icon(el,t,g){
    const ctx=el.getContext('2d')
    ctx.setTransform(el.width/32,0,0,el.height/32,0,0)
    art.paint(ctx).tile(t,0,0,g)
  }
  let g,map,roles,level,x,y,vy,ground,points,lives,end,frame,time
  let w,h,gravity,speed,jump,ticks,remaining,open,scored,levelPoints,contact,tracks
  let platform,view,camX,camY,facing,enemies,shots,nextShot,shield,kickX,kickY,kick
  let foodOnly
  let sector,nearby,blocks,waves,wave,kills,bosses,totalBosses,totalEnemies,totalItems,visited,combined
  const keys=new Set()
  const clamp=(n,max)=>Math.max(0,Math.min(n,max))
  const directions={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}
  // Stav rozehrané hry nikdy nezapisujeme do projektu.
  let coins,owned,original,player,context
  const panel=document.createElement('dialog')
  document.body.append(panel)
  function unlock(){
    if(!g||end)return
    if(window.AudioContext&&g.effectsVolume){
      context??=new AudioContext()
      if(context.state==='suspended')context.resume().catch(()=>{})
    }
    if(player&&player.paused&&g.musicVolume)player.play().catch(()=>{})
  }
  for(const event of ['pointerdown','keydown','click'])window.addEventListener(event,unlock)
  function sound(id){
    if(!context||!g.effectsVolume)return
    const [from,to,duration]={
      jump:[250,770,.13],collect:[840,1400,.09],gain:[480,1600,.32],
      loss:[450,65,.4],hit:[140,42,.1],buy:[1300,700,.17],finish:[310,1800,.57]
    }[id]
    const osc=context.createOscillator(),gain=context.createGain(),now=context.currentTime
    osc.frequency.setValueAtTime(from,now)
    osc.frequency.exponentialRampToValueAtTime(to,now+duration)
    gain.gain.setValueAtTime(0,now)
    gain.gain.linearRampToValueAtTime(g.effectsVolume*.0015,now+.006)
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration)
    osc.connect(gain).connect(context.destination)
    osc.start(now);osc.stop(now+duration)
  }
  function addLives(amount){
    if(!g.useLives||!amount||lives>=g.maxLives)return
    lives=Math.min(g.maxLives,lives+amount)
    sound('gain')
  }
  function option(tag,text,click){
    const el=document.createElement(tag)
    el.textContent=text
    if(click)el.onclick=click
    panel.append(el)
    return el
  }
  function pause(title){
    keys.clear();jumpUntil=0;fireOnce=false
    panel.replaceChildren()
    option('button','✕ Zpět',()=>panel.close())
    option('h3',title)
    if(!panel.open)panel.showModal()
  }
  panel.onclose=()=>{time=performance.now()}
  $('#audio').onclick=()=>{
    pause('Zvuk')
    for(const [key,name] of [['musicVolume','Hudba'],['effectsVolume','Efekty']]){
      if(key==='musicVolume'&&!player)continue
      const input=document.createElement('input')
      Object.assign(input,{type:'range',min:0,max:100,value:g[key]})
      const label=option('label',name)
      label.append(input)
      const mute=option('button','',()=>{
        input.value=g[key]?0:last
        input.oninput()
      })
      let last=g[key]||50
      function describe(){
        mute.textContent=(g[key]?'Vypnout':'Zapnout')+(key==='musicVolume'?' hudbu':' efekty')
      }
      describe()
      input.oninput=()=>{
        g[key]=+input.value
        if(g[key])last=g[key]
        describe()
        if(key==='musicVolume'){
          player.volume=g[key]/100
          if(g[key])unlock()
          else player.pause()
        }
      }
      if(key==='effectsVolume')input.onchange=()=>{unlock();sound('collect')}
    }
  }
  $('#market').onclick=function market(){
    if(!g.shop||end)return
    pause('Obchůdek • Mince '+coins+(g.useLives?' • ♥ '+lives+'/'+g.maxLives:''))
    option('button','Původní vzhled',()=>{Object.assign(g,original);market()})
    for(const {id,name,hero,tint} of products()){
      const price=g.prices[id],life=id==='life',paid=owned.has(id)
      if(!price||life&&!g.useLives)continue
      const full=life&&lives>=g.maxLives
      const btn=option('button',name+' · '+(full?'Plno':paid?'Obléct':price+' 🪙'),()=>{
        if(!paid){
          if(coins<price||life&&lives>=g.maxLives)return
          coins-=price
          if(!life)owned.add(id)
          sound('buy')
        }
        if(life)addLives(1)
        if(hero)g.hero=hero
        if(tint){g.tint=tint;g.shopTint=true}
        market()
      })
      btn.disabled=full||!paid&&coins<price
    }
  }
  function viewport(data,zoom=1){
    const base=data.width===21||data.height===12?21:14
    const cols=Math.round(base/zoom),rows=Math.round(cols*4/7)
    return {cols,rows,dx:Math.max(0,data.width-cols),dy:Math.max(0,data.height-rows)}
  }
  const background=document.createElement('canvas')
  background.width=896
  background.height=512
  const sky=background.getContext('2d')
  sky.scale(2,2)
  let lastWorld=-1,jumpUntil=0,fireOnce=false
  function draw(data,board,editing=true,left=0,top=0,zoom=1){
    const stamp=[data.world,data.tint,data.mode,data.hero,data.shopTint].join('/')
    if(stamp!==theme){icons.clear();theme=stamp}
    if(lastWorld!==data.world){
      art.paint(sky).landscape(data.world)
      lastWorld=data.world
    }
    const {cols,rows}=viewport(data,zoom)
    c.setTransform(2,0,0,2,0,0)
    c.drawImage(background,0,0,448,256)
    c.save();c.imageSmoothingEnabled=false;c.scale(14/cols,14/cols)
    c.translate(-Math.round(left),-Math.round(top))
    // Jedno políčko navíc kvůli hlídce na kraji obrazovky.
    for(let row=Math.floor(top/32);row<Math.min(data.height,Math.ceil(top/32)+rows);row++){
      for(let col=Math.max(0,Math.floor(left/32)-1);col<Math.min(data.width,Math.ceil(left/32)+cols+1);col++){
        const i=row*data.width+col,t=board[i],a=col*32,b=row*32
        if(editing){c.fillStyle='#ffffff40';c.fillRect(a,b,32,1);c.fillRect(a,b,1,32)}
        if(t==='.'||(!editing&&(roles[i]==='S'||roles[i]==='E')))continue
        if(editing&&art.role(t,data)==='S')tile(t,a,b,data)
        else sprite(t,a,b,data)
        if(!editing&&roles[i]==='F'&&(!open||(g.all&&remaining))){
          c.fillStyle='#241739';c.fillRect(a+14,b+14,18,18)
          c.fillStyle='#ffda52';c.fillRect(a+17,b+21,12,8)
          c.strokeStyle='#ffda52';c.strokeRect(a+20,b+17,6,6)
        }
      }
    }
    if(editing){
      c.fillStyle='#0c102adc'
      if(cols>data.width)c.fillRect(data.width*32,0,cols*32,rows*32)
      if(rows>data.height)c.fillRect(0,data.height*32,cols*32,rows*32)
    }else{
      drawEnemies()
      for(const s of shots){
        c.save();c.translate(s.x-9,s.y-9);c.scale(18/32,18/32)
        sprite(s.image,0,0,g);c.restore()
      }
      if(shield>ticks)c.globalAlpha=.6
      sprite(g.hero,x-4,y-6,g)
    }
    c.restore()
  }
  function follow(){
    camX=clamp(x+12-view.cols*16,view.dx*32)
    camY=clamp(y+13-view.rows*16,view.dy*32)
  }
  function spawn(){
    const i=roles.indexOf('S')
    x=i%w*32+4;y=Math.floor(i/w)*32+6;vy=kick=0;ground=false
    facing=directions[g.mode==='up'?'up':'right']
    shots=[];nextShot=ticks;contact=new Set()
    follow()
    if(g.auto){
      if(g.mode==='right')camX=clamp(x-48,view.dx*32)
      else camY=clamp(y+58-view.rows*32,view.dy*32)
    }
  }
  function enabled(k){
    if(k==='hit')return g.playerShot.control!=='off'
    if(k==='struck')return g.enemyShot.control!=='off'
    if(k==='stomp')return platform&&g.rules.stomp!=='touch'
    return true
  }
  // Při načtení sečti celou úroveň. Za běhu stačí bloky u kamery.
  const block=(col,row)=>Math.floor(row/8)*128+Math.floor(col/8)
  function load(){
    map=g.maps[level].slice()
    roles=map.map(t=>art.role(t,g))
    ticks=levelPoints=shield=kills=bosses=0;scored=false
    foodOnly=map.every((t,i)=>roles[i]!=='C'||art.nature.C.includes(art.look(t)))
    remaining=totalItems=roles.filter(t=>t==='C').length
    visited=new Set()
    open=!Object.keys(g.rules).some(k=>enabled(k)&&(g.rules[k]==='open'||g.bonus[k]==='open'))
    gravity=g.gravities[level]||g.gravity;speed=g.speed;jump=g.jump
    tracks=[];enemies=new Set();blocks=new Map();waves=Array(10).fill(0)
    roles.forEach((t,i)=>{
      if(t!=='E')return
      const col=i%w,row=Math.floor(i/w),key=block(col,row)
      if(!blocks.has(key))blocks.set(key,[])
      blocks.get(key).push(i)
      enemies.add(i)
      const config=g.foes[map[i]],wave=config?.wave||1,hp=config?.lives||g.enemyLives
      waves[wave]++
      if(config?.boss)bosses++
      const a=col*32,b=row*32
      const unit=tracks[i]={a,b,x:a,y:b,config,wave,hp,max:hp,sign:1}
      if(!config&&g.patrol){
        unit.left=col&&roles[i-1]==='.'?32:0
        unit.span=unit.left+(col<w-1&&roles[i+1]==='.'?32:0)
      }
    })
    totalEnemies=enemies.size;totalBosses=bosses
    spawn()
    sector=-1
    refresh()
  }
  function refresh(){
    const col=Math.floor(camX/256),row=Math.floor(camY/256),key=row*128+col
    if(key===sector)return
    sector=key
    wave=waves.findIndex(count=>count>0)
    nearby=[]
    for(let r=Math.max(0,row-1);r<=row+1+Math.ceil(view.rows/8);r++){
      for(let k=Math.max(0,col-1);k<=col+1+Math.ceil(view.cols/8);k++){
        const ids=blocks.get(r*128+k)
        if(ids)for(const i of ids)if(enemies.has(i)&&tracks[i].wave===wave)nearby.push(i)
      }
    }
  }
  function moveEnemies(){
    refresh()
    for(const i of nearby){
      const u=tracks[i],f=u.config
      if(!f){
        if(u.span)u.x=u.a-u.left+u.span-Math.abs((ticks*g.patrol/120+u.left)%(2*u.span)-u.span)
        continue
      }
      if(f.move==='still')continue
      const distance=f.speed/120
      let dx=0,dy=0
      if(f.move==='chase'){
        dx=x-4-u.x;dy=y-3-u.y
        const part=distance/Math.max(distance,Math.hypot(dx,dy))
        dx*=part;dy*=part
      }else if(f.move==='fly'){
        if(g.mode==='up')dy=distance
        else dx=-distance
      }else if(f.move==='sway'&&g.mode==='right')dy=u.sign*distance
      else dx=u.sign*distance
      const range=f.move==='route'?96:f.move==='sway'?48:128
      const nx=u.x+dx,ny=u.y+dy
      const blocked=nx<0||ny<0||nx>w*32-32||ny>h*32-32||
        Math.abs(nx-u.a)>range||Math.abs(ny-u.b)>range||
        solid(nx+3,ny+3)||solid(nx+28,ny+3)||solid(nx+3,ny+28)||solid(nx+28,ny+28)
      if(!blocked){u.x=nx;u.y=ny}
      else if(f.move==='fly'){u.x=u.a;u.y=u.b}
      else u.sign*=-1
    }
  }
  function drawEnemies(){
    for(const i of nearby){
      const u=tracks[i]
      if(u.x+32<camX||u.y+32<camY||u.x>camX+view.cols*32||u.y>camY+view.rows*32)continue
      sprite(map[i],u.x,u.y,g)
      if(u.max>1||u.config?.boss){
        c.fillStyle='#1b122d';c.fillRect(u.x+2,u.y,28,5)
        c.fillStyle=u.config?.boss?'#ffbf43':'#7ef4dc';c.fillRect(u.x+3,u.y+1,26*u.hp/u.max,3)
      }
    }
  }
  function checkGoals(finish){
    const q=g.goals
    if(q.zones)visited.add(Math.floor((y+13)/(32*view.rows))*128+Math.floor((x+12)/(32*view.cols)))
    if(q.finish&&!finish||q.loot&&(!totalItems||remaining)||q.items>totalItems-remaining||
      q.points>levelPoints||q.all&&(!totalEnemies||enemies.size)||q.kills>kills||
      q.boss&&(!totalBosses||bosses)||q.stay*120>ticks||q.zones>visited.size)return
    act(g.goalAction,1,true)
  }
  function goalHud(hud){
    const q=g.goals
    if(q.items)hud.push('Předměty '+(totalItems-remaining)+'/'+q.items)
    if(q.loot)hud.push(foodOnly&&totalItems?'Jídlo '+(totalItems-remaining)+'/'+totalItems:'Poklady '+remaining)
    if(q.points)hud.push('Body '+levelPoints+'/'+q.points)
    if(q.kills||q.all)hud.push('Poraz '+kills+'/'+(q.all?totalEnemies:q.kills))
    if(q.boss)hud.push('Boss '+bosses)
    if(q.zones)hud.push('Mapa '+visited.size+'/'+q.zones)
    if(q.stay)hud.push('Vydrž '+Math.max(0,q.stay-Math.floor(ticks/120))+' s')
    if(q.limit)hud.push('Limit '+Math.max(0,q.limit-Math.floor(ticks/120))+' s')
    if(q.clean)hud.push('Bez ztráty')
    if(wave>1)hud.push('Vlna '+wave)
  }
  function solid(a,b){
    return a>=0&&a<w*32&&b>=0&&b<h*32&&roles[Math.floor(b/32)*w+Math.floor(a/32)]==='P'
  }
  // true ukončí aktuální krok. Po změně scény už nelze zpracovat staré kolize.
  function act(action,damage=1,met=false){
    if(combined&&!met&&(action==='next'||action==='win'))return false
    switch(action){
      case 'points':points+=g.reward;levelPoints+=g.reward;break
      case 'life':addLives(1);break
      case 'speed':speed=Math.min(360,speed+50);break
      case 'jump':jump=Math.min(7,jump+1);break
      case 'open':open=true;break
      case 'bounce':
        if(platform){vy=-Math.sqrt(2*gravity*64);ground=false}
        else {kick=22;kickX=-facing[0];kickY=-facing[1]}
        break
      case 'reset':spawn();return true
      case 'hurt':
      case 'lose':
        if(g.useLives)sound('loss')
        if(g.goals.clean){end='Ztráta života!';return true}
        shield=ticks+120
        if(g.useLives&&(lives-=damage)<=0){
          lives=g.lives
          if(g.rules.empty==='end'||combined&&g.rules.empty!=='reset'){lives=0;end='Došly životy!';return true}
          return act(g.rules.empty)
        }
        if(action==='lose'){spawn();return true}
        break
      case 'next':
        sound('finish')
        if(level+1<g.maps.length){level++;load();return true}
        end='Výhra! 🏆';return true
      case 'win':sound('finish');end='Výhra! 🏆';return true
      case 'end':end='Konec hry';return true
    }
    return false
  }
  function enemyEvent(event,i,power=1){
    sound('hit')
    const action=g.rules[event]
    if((action==='hurt'||action==='lose')&&ticks<shield)return false
    // Bonus patří k této úrovni, proto ho přičteme před případným přechodem.
    act(g.bonus[event])
    if(action!=='damage'&&action!=='remove')return act(action,event==='struck'?power:1)
    if(!enemies.has(i))return false
    const u=tracks[i]
    if(action==='damage'&&(u.hp-=event==='hit'?power:1)>0)return false
    kills++
    if(u.config?.boss)bosses--
    const reward=u.config?.reward||0
    points+=reward;levelPoints+=reward
    waves[u.wave]--
    sector=-1
    enemies.delete(i);roles[i]=map[i]='.';refresh()
    if(action==='damage'&&enemyEvent('defeat',i))return true
    return !enemies.size&&enemyEvent('clear',i)
  }
  function visible(a,b){
    return a>=camX&&a<camX+view.cols*32&&b>=camY&&b<camY+view.rows*32
  }
  function launch(config,owner,a,b){
    if(shots.length>=96)return
    let vector=directions[config.direction]||facing
    if(config.direction==='aim'){
      const dx=x+12-a,dy=y+13-b,len=Math.hypot(dx,dy)||1
      vector=[dx/len,dy/len]
    }
    shots.push({owner,x:a,y:b,vx:vector[0]*config.speed/120,vy:vector[1]*config.speed/120,
      power:config.power,image:config.image})
  }
  function projectiles(){
    const player=g.playerShot,enemy=g.enemyShot
    if(ticks>=nextShot&&(player.control==='auto'||(player.control==='manual'&&(keys.has('Fire')||fireOnce)))){
      launch(player,-1,x+12,y+13)
      nextShot=ticks+player.interval*.12
    }
    fireOnce=false
    if(enemy.control==='auto'&&ticks%(enemy.interval*.12)===0){
      for(const i of nearby){
        const u=tracks[i],a=u.x+16,b=u.y+16
        if(u.config?.fire===false)continue
        if(visible(a,b))launch(u.config?{...enemy,power:u.config.power}:enemy,i,a,b)
      }
    }
    for(let j=shots.length-1;j>=0;j--){
      const s=shots[j]
      s.x+=s.vx;s.y+=s.vy
      if(!visible(s.x,s.y)||solid(s.x,s.y)){shots.splice(j,1);continue}
      if(s.owner!==-1){
        if(Math.abs(x+12-s.x)<16&&Math.abs(y+13-s.y)<17){
          shots.splice(j,1)
          if(enemyEvent('struck',s.owner,s.power))return true
        }
        continue
      }
      for(const i of nearby){
        const u=tracks[i]
        if(Math.abs(s.x-u.x-16)<16&&Math.abs(s.y-u.y-16)<16){
          shots.splice(j,1)
          if(enemyEvent('hit',i,s.power))return true
          break
        }
      }
    }
    return false
  }
  function move(){
    let ax=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'))
    let ay=platform?0:Number(keys.has('ArrowDown'))-Number(keys.has('ArrowUp'))
    if(kick){kick--;ax=kickX;ay=kickY}
    else if(ax||ay){
      const len=Math.hypot(ax,ay)
      ax/=len;ay/=len;facing=[ax,ay]
    }
    const drift=g.auto?48/120:0
    const sx=Math.min(view.dx*32-camX,drift),sy=Math.min(camY,drift)
    camX+=sx;camY-=sy
    let nx=clamp(x+ax*speed/120+sx,w*32-24)
    if(g.auto)nx=Math.max(camX,Math.min(camX+view.cols*32-24,nx))
    const edge=nx+(nx>x?23.99:0)
    if(!solid(edge,y)&&!solid(edge,y+25.99))x=nx
    if(platform){
      if(ground&&(keys.has('ArrowUp')||performance.now()<jumpUntil)){
        sound('jump')
        vy=-Math.sqrt(2*gravity*(jump*32+0.5))-gravity/240
        jumpUntil=0
      }
      vy+=gravity/120
    }else vy=ay*speed-sy*120
    let ny=y+vy/120
    if(!platform){
      ny=clamp(ny,h*32-26)
      if(g.auto)ny=Math.max(camY,Math.min(camY+view.rows*32-26,ny))
    }
    const foot=ny+(ny>=y?25.99:0)
    ground=false
    if(solid(x,foot)||solid(x+23.99,foot)){
      ground=ny>=y
      ny=Math.floor(foot/32)*32+(ground?-26:32)
      vy=0
    }
    y=Math.max(platform?-5:0,ny)
    if(!g.auto)follow()
    else if(x<camX-.01||y+26>camY+view.rows*32+.01)return act('lose')
    if(y>h*32)return act('lose')
    return false
  }
  // Pevný krok 1/120 s. Kontakt trvá až do oddělení obou postav.
  function step(){
    const feet=y+26
    ticks++
    if(g.timer&&ticks===g.timer*120&&act(g.rules.time))return
    if(g.goals.limit&&ticks>g.goals.limit*120){end='Čas vypršel!';return}
    if(move())return
    moveEnemies()
    if(projectiles())return
    const touching=new Set()
    let finish=false
    for(const i of nearby){
      const u=tracks[i]
      if(x+24<=u.x+4||x>=u.x+28||y+26<=u.y+4||y>=u.y+32)continue
      touching.add(i)
      if(contact.has(i))continue
      const stomp=enabled('stomp')&&vy>0&&feet<=u.y+4.01
      if(enemyEvent(stomp?'stomp':'E',i))return
    }
    // Nehybné předměty jen v políčkách, která protínají hráče.
    const bottom=Math.min(h-1,Math.floor((y+26)/32)),right=Math.min(w-1,Math.floor((x+24)/32))
    for(let r=Math.max(0,Math.floor(y/32));r<=bottom;r++)for(let col=Math.floor(x/32);col<=right;col++){
      const i=r*w+col,t=roles[i],a=col*32,b=r*32
      if(t!=='C'&&t!=='H'&&t!=='F')continue
      if(x+24<=a+4||x>=a+28||y+26<=b+(art.look(map[i])==='H'?12:4)||y>=b+32)continue
      if(t==='F'){finish=true;continue}
      touching.add(i)
      if(contact.has(i))continue
      let action=g.rules[t]
      if(t==='H')sound('hit')
      if(t==='C'){
        sound('collect')
        const reward=g.rewards[map[i]]
        map[i]=roles[i]='.';remaining--
        if(g.shop)coins+=reward?.coins??1
        if(reward){
          points+=reward.points;levelPoints+=reward.points
          addLives(reward.lives)
          if(action==='points'||action==='life')action='none'
        }
      }
      const moved=act(action)
      if(moved&&action!=='reset')return
      if(t==='C'&&!remaining&&act(g.rules.complete))return
      if(moved)return
    }
    contact=touching
    if(!scored&&levelPoints>=g.threshold){
      scored=true
      if(act(g.rules.score))return
    }
    const reached=finish&&open&&(!g.all||!remaining)
    if(combined)checkGoals(reached)
    else if(reached)act(g.rules.F)
  }
  function loop(now){
    if(panel.open){frame=requestAnimationFrame(loop);return}
    time=Math.max(time,now-100)
    while(time<now&&!end){step();time+=1000/120}
    draw(g,map,false,camX,camY)
    const hud=[end||'Úroveň '+(level+1)]
    if(g.shop)hud.push('🪙 '+coins)
    if(g.useLives)hud.push('♥ '+lives)
    if(combined)goalHud(hud)
    if(g.showScore&&!g.goals.points)hud.push('Body '+points)
    if(g.rules.score!=='none'&&!scored)hud.push(levelPoints+'/'+g.threshold)
    if(g.all||g.rules.complete!=='none')hud.push('Zbývá '+remaining)
    if(g.timer)hud.push(Math.max(0,g.timer-Math.floor(ticks/120))+' s')
    const text=hud.join(' · ')
    const score=$('#score')
    if(score.textContent!==text)score.textContent=text
    if(end){
      $('#market').disabled=true
      player?.pause()
      c.fillStyle='#151435ed';c.fillRect(80,94,288,66)
      c.fillStyle='white';c.font='bold 23px system-ui';c.textAlign='center';c.fillText(end,224,135)
    }else frame=requestAnimationFrame(loop)
  }
  function stop(){
    player?.pause();player=null
    panel.close()
    cancelAnimationFrame(frame);keys.clear();fireOnce=false;jumpUntil=0;g=null
  }
  function start(data,n=0){
    stop()
    g={...data}
    coins=0;owned=new Set();original={hero:g.hero,tint:g.tint,shopTint:false}
    $('#market').disabled=false
    $('#market').hidden=!g.shop
    if(g.track){
      player=new Audio(music[g.track])
      player.loop=true;player.volume=g.musicVolume/100
    }
    end=''
    unlock()
    w=g.width;h=g.height;view=viewport(g);platform=g.mode==='platform'
    combined=Object.keys(g.goals).length>0
    level=n;lives=g.lives;points=0;load()
    $('#again').onclick=()=>start(data,n)
    controls()
    time=performance.now();loop(time)
  }
  function controls(){
    const pad=$('#pad')
    const manual=g.playerShot.control==='manual'
    $('#fire').hidden=!manual
    $('#down').hidden=platform
    $('#up').textContent=platform?'▲ Skok':'▲'
    pad.classList.toggle('free',!platform)
    $('#up').setAttribute('aria-label',platform?'Skok':'Nahoru')
  }
  for(const event of ['keydown','keyup'])window.addEventListener(event,e=>{
    if(!g||panel.open)return
    const key=e.code==='Space'?'ArrowUp':e.code==='KeyX'?'Fire':e.key
    if(!key.startsWith('Arrow')&&key!=='Fire')return
    e.preventDefault()
    if(event==='keyup')keys.delete(key)
    else{
      keys.add(key)
      if(key==='Fire'&&!e.repeat)fireOnce=true
    }
  })
  window.addEventListener('blur',()=>{keys.clear();fireOnce=false;jumpUntil=0})
  document.querySelectorAll('#pad button').forEach(btn=>{
    const key=btn.dataset.key
    btn.onpointerdown=e=>{
      btn.setPointerCapture(e.pointerId);keys.add(key)
      if(key==='ArrowUp')jumpUntil=performance.now()+140
      if(key==='Fire')fireOnce=true
    }
    btn.onlostpointercapture=btn.onpointercancel=btn.onpointerup=()=>keys.delete(key)
    btn.oncontextmenu=e=>e.preventDefault()
  })
  return {start,stop,draw,icon,viewport}
}

function products(){
  return [
    {id:'life',name:'♥ Život navíc'},
    {id:'fox',name:'Liška',hero:'A1'},
    {id:'dragon',name:'Drak',hero:'A13'},
    {id:'wizard',name:'Kouzelník',hero:'A11'},
    {id:'pink',name:'Růžová',tint:12},
    {id:'green',name:'Zelená',tint:6},
    {id:'blue',name:'Modrá',tint:9}
  ]
}
