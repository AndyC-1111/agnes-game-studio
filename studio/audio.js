// Stejná zvuková vrstva ve studiu i ve vyexportované hře.
function gameSound(){
  let config=null,music=null,muted=false,active=false
  const effects=new Map()
  function play(media){try{media.play()?.catch(()=>{})}catch{}}
  function resume(){if(active&&!muted&&music&&config.musicVolume&&document.visibilityState!=='hidden'&&music.paused)play(music)}
  function stop(){
    active=false
    if(music){music.pause();music=null}
    for(const a of effects.values())a.pause()
    effects.clear()
  }
  function finish(){active=false;if(music)music.pause()}
  function start(value){
    stop();config=value?{...value}:null;muted=false
    if(!value)return
    if(value.track!=='off'&&AUDIO_ASSETS[value.track]){
      music=new Audio(AUDIO_ASSETS[value.track]);music.loop=true;music.volume=value.musicVolume/100
    }
    active=true;resume()
  }
  function fx(key){
    if(muted||!config?.effectsVolume||!AUDIO_ASSETS[key]||document.hidden)return
    if(!effects.has(key))effects.set(key,new Audio(AUDIO_ASSETS[key]))
    const a=effects.get(key);a.volume=config.effectsVolume/100;a.currentTime=0;play(a)
  }
  // Změny při hraní patří jen rozehrané hře, ne projektu.
  function volume(key,value){
    if(value===undefined)return config[key]
    config[key]=value
    if(key==='musicVolume'){
      if(!music)return
      music.volume=value/100
      if(value)resume()
      else music.pause()
    }else{
      for(const effect of effects.values()){
        effect.volume=value/100
        if(!value)effect.pause()
      }
    }
  }
  function toggle(){
    muted=!muted
    if(muted){music?.pause();for(const a of effects.values())a.pause()}
    else resume()
    return !muted
  }
  window.addEventListener('pointerdown',resume)
  window.addEventListener('keydown',resume)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){music?.pause();for(const a of effects.values())a.pause()}
    else resume()
  })
  return {start,stop,finish,fx,toggle,volume}
}
