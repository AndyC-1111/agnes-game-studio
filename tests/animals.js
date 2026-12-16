// Skutečný herní engine s řízeným časem z universal.py.
() => {
  function check(ok,why){if(!ok)throw Error(why)}
  const old={A:66,C:18,F:7,P:8,D:14}
  const icons=new Set()
  for(const [role,start] of Object.entries(old)){
    art.nature[role].forEach((id,i)=>{
      check(id===role+(start+i),'Posun ID '+id)
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=64
      game.icon(canvas,id,fresh())
      icons.add(canvas.toDataURL())
    })
  }
  check(icons.size===28,'Chybějící nebo stejné obrázky')
  const wins=()=>$('score').textContent.includes('Výhra')
  let played=0
  for(const mode of Object.keys(modes))for(const id of Object.keys(stories)){
    const g=Object.assign(fresh(),{mode,width:mode==='right'?42:14,height:mode==='up'?24:8,
      world:11+played%5,hero:'A69'})
    g.playerShot.control='manual'
    g.enemyShot.control='auto'
    prepareStory(g,'path',id,'C22','F11','A71','next')
    const data=project(publication(g)),map=data.maps[0]
    check(data.playerShot.control==='off'&&data.enemyShot.control==='off','Střelba')
    check(!map.some(t=>['E','H'].includes(art.role(t,data))),'Nebezpečí')
    check(map.includes(id==='friend'?'F:A71':'F11'),'Cíl')
    check(map.includes('C22')===(id==='food'),'Potrava')
    const direction=mode==='up'?'ArrowUp':'ArrowRight'
    game.start(data)
    advance(300)
    check(!wins(),'Předčasná výhra')
    advance(10000,direction)
    check(wins(),id+' '+mode+' '+$('score').textContent)
    game.stop()
    if(id==='food'){
      map[0]='C22'
      game.start(data)
      advance(10000,direction)
      check(!wins(),'Doma bez jídla')
      game.stop()
    }
    played++
  }
  return played
}
