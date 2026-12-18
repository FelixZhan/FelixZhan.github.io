// Adapted from the five keypoint poses in Felix's original site/home.js.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const root = document.documentElement
  const sessionKey='felix.swiss.intro'
  const navigation=performance.getEntriesByType('navigation')[0]?.type
  let seen=false
  try{seen=sessionStorage.getItem(sessionKey)==='seen'}
  catch{seen=navigation==='reload'}
  let entryTimeout
  // Set before the first paint. Deep links and history navigation go straight through.
  if(!seen && !reduced.matches && (!location.hash || location.hash==='#about')
      && navigation!=='back_forward'){
    root.classList.add('entering')
    // Never cover the page indefinitely if other resources stall.
    entryTimeout=setTimeout(()=>root.classList.remove('entering'),2500)
  }
  document.addEventListener('DOMContentLoaded',setup,{once:true})
  function setup(){
    introduce()
    setupDance()
  }
  // The shoulder, elbow, wrist and fingertips share a single tall oval.
  // Angles run from the shoulder to just past the crown of the head.
  const rx=17, ry=21.5
  const armAngles=[Math.acos(11/rx),-.075,-1.04,-1.64]
  function oval(shoulder,angle){
    return [shoulder[0]-11+rx*Math.cos(angle),
            shoulder[1]+ry*(Math.sin(angle)-Math.sin(armAngles[0]))]
  }
  function passePose(points){
    for(let j=1;j<armAngles.length;j++)points[2+2*j]=oval(points[2],armAngles[j])
    return points
  }
  const poses = [
    // Head, neck, shoulders, elbows, wrists, fingertips, hips, knees, ankles.
    ['Arabesque', 'One leg extends behind the body.', [
      [29,31],[34,47],[42,49],[26,45],[58,46],[14,34],[72,42],[7,25],
      [78,41],[3,21],[50,83],[39,84],[71,73],[40,110],[92,62],[41,137]
    ]],
    ['Passé', 'One foot draws up to the opposite knee.', passePose([
      [50,27],[51,43],[61,43],[41,43],null,[32,61],null,[30,78],
      null,[32,85],[57,83],[45,83],[58,110],[31,100],[58,137],[55,108]
    ])],
    ['Fifth position', 'Arms round overhead, feet crossed.', [
      [50,27],[50,43],[59,43],[41,43],[67,26],[33,26],[58,13],[42,13],
      [52,12],[48,12],[56,83],[44,83],[53,110],[47,110],[48,137],[52,137]
    ]],
    ['First position', 'Heels together, arms rounded in front.', [
      [50,27],[50,43],[59,43],[41,43],[66,60],[34,60],[58,72],[42,72],
      [52,74],[48,74],[56,83],[44,83],[57,110],[43,110],[53,137],[47,137]
    ]],
    ['Second position', 'Feet apart, arms open to the sides.', [
      [50,27],[50,43],[59,43],[41,43],[76,45],[24,45],[90,47],[10,47],
      [96,49],[4,49],[56,83],[44,83],[62,110],[38,110],[68,137],[32,137]
    ]]
  ]
  const bones = [[0,1],[1,2],[1,3],[2,4],[3,5],[4,6],[5,7],[6,8],[7,9],
                 [2,10],[3,11],[10,11],[10,12],[11,13],[12,14],[13,15]]
  function createRig(svg,small=false) {
    function shape(tag, attributes = {}) {
      const el = document.createElementNS(svg.namespaceURI,tag)
      for (const [name,value] of Object.entries(attributes)) el.setAttribute(name,value)
      svg.append(el)
      return el
    }
    // Two paths replace per-joint and per-bone DOM updates. A zero-length
    // round stroke makes every keypoint (including wrist and fingertip) equal.
    const lines=shape('path')
    const head=shape('circle',{class:'head',r:small ? 8.5 : 6.5,pathLength:1})
    const dots=shape('path',{'stroke-linecap':'round'})
    const xy=([x,y])=>x.toFixed(2)+','+y.toFixed(2)
    const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
    let previous,weight,progress
    return function draw(points,w=1,p=1,curve=0){
      if(w!==weight){
        dots.setAttribute('stroke-width',w*(small ? 7.4 : 4.2))
        if(small){
          lines.setAttribute('stroke-width',2.5*w)
          head.style.strokeWidth=2.8*w
        }
        weight=w
      }
      if(previous===points && progress===p)return
      if(previous!==points){
        dots.setAttribute('d',points.map(pt=>'M'+xy(pt)+'h0').join(''))
        head.setAttribute('cx',points[0][0])
        head.setAttribute('cy',points[0][1])
        previous=points
      }
      if(p!==progress){
        head.style.strokeLinecap=p<1 ? 'butt' : ''
        head.style.strokeDasharray=p<1 ? [p/2,1-p,p/2,1].join(' ') : ''
        progress=p
      }
      // Round the upper arm through the elbow, wrist and fingers in passé.
      // While drawing, split each curve into two runs from opposite ends.
      let d=''
      for(const [a,b] of bones){
        const u=points[a],v=points[b]
        if(curve>.001 && (b===4 || b===6 || b===8)){
          // Increase both radii as the arm comes down so it opens gradually.
          const arc='A'+(rx/curve).toFixed(2)+','+(ry/curve).toFixed(2)+' 0 0 '
          if(p===1)d+='M'+xy(u)+arc+'0 '+xy(v)
          else{
            const j=(a-2)/2
            const delta=(armAngles[j+1]-armAngles[j])*p/2
            d+='M'+xy(u)+arc+'0 '+xy(oval(points[2],armAngles[j]+delta))
            d+='M'+xy(v)+arc+'1 '+xy(oval(points[2],armAngles[j+1]-delta))
          }
        }else if(p===1)d+='M'+xy(u)+'L'+xy(v)
        else d+='M'+xy(u)+'L'+xy(lerp(u,v,p/2))+'M'+xy(v)+'L'+xy(lerp(v,u,p/2))
      }
      lines.setAttribute('d',d)
    }
  }

  // Interpolate each arm outwards around the shoulder, elbow and wrist.
  // This keeps arm lengths stable when the hands travel from high to low.
  function interpolate(from,to,t) {
    const mix = (a,b) => a+(b-a)*t
    const points = from.map(([x,y],i) => [mix(x,to[i][0]),mix(y,to[i][1])])
    for(let i=4;i<=9;i++){
      const sign = i%2 ? -1 : 1
      function segment(p) {
        const dx = sign*(p[i][0]-p[i-2][0]), dy = p[i][1]-p[i-2][1]
        return [Math.atan2(dy,dx),Math.hypot(dx,dy)]
      }
      const [a,r] = segment(from), [b,s] = segment(to)
      // Keep the hand aligned with the turning forearm, even across ±π.
      let angle = mix(a,b)
      if(i>=8){
        const wristAngle = p => Math.atan2(p[i-2][1]-p[i-4][1], sign*(p[i-2][0]-p[i-4][0]))
        const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
        angle = wristAngle(points) + mix(wrap(a-wristAngle(from)),wrap(b-wristAngle(to)))
      }
      const length = mix(r,s)
      const [x,y] = points[i-2]
      points[i] = [x+sign*Math.cos(angle)*length,y+Math.sin(angle)*length]
    }
    return points
  }
  // Use one figure for the central greeting and the small cue on the rule.
  function introduce() {
    const cue=document.querySelector('.research-cue')
    const figure=cue.querySelector('.cue-figure')
    const paint=createRig(figure,true)
    const point=[
      [63,29],[56,46],[66,46],[46,46],[82,58],[28,59],[100,64],[39,75],
      [110,64.8],[46,78],[60,85],[47,85],[68,113],[43,113],[75,141],[39,141]
    ]
    paint(point)
    if(!root.classList.contains('entering'))return
    if(reduced.matches || !cue.getClientRects().length || scrollY>0){
      root.classList.remove('entering')
      return
    }
    // Mark only a real entrance, including one the visitor skips midway.
    try{sessionStorage.setItem(sessionKey,'seen')}catch{}
    // The raised hand on screen right opens into the wave, then points.
    const passe=passePose([
      [41,27],[43,43],[54,43],[32,43],null,[22,61],null,[20,80],
      null,[22,89],[50,82],[36,82],[74,98],[38,111],[46,107],[39,141]
    ])
    const standing=[
      [56,26],[55,42],[66,42],[44,42],[85,46],[28,55],[86,27],[39,70],
      [86,17],[47,75],[62,83],[48,83],[69,112],[43,112],[75,141],[39,141]
    ]
    const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v)
    const dropAt=620, footDown=dropAt+400, waveAt=footDown-85
    const waveEnd=waveAt+500, reveal=waveEnd+100
    const travel=680, arrival=reveal+travel
    const arrowAt=arrival+500, arrowFade=300, end=arrowAt+arrowFade

    function wave(t){
      const phase=3*Math.PI*t
      const sway=Math.sin(Math.PI*t)
      const pose=standing.map(([x,y])=>[x,y])
      pose[0]=[56+2*sway,26+.7*sway]
      pose[1][0]+=.8*sway
      pose[2][1]-=sway
      // The elbow settles first. Let the wrist lead the fingertips.
      const arm=.04+.26*smooth(t)
      const wrist=.04-.35*Math.cos(phase)
      const hand=wrist-.22*Math.cos(phase-.55)
      pose[4]=[66+20*Math.cos(arm),pose[2][1]+20*Math.sin(arm)]
      pose[6]=[pose[4][0]+18*Math.sin(wrist),pose[4][1]-18*Math.cos(wrist)]
      pose[8]=[pose[6][0]+9*Math.sin(hand),pose[6][1]-9*Math.cos(hand)]
      return pose
    }
    const lastWave=wave(1)
    function choreography(ms){
      if(ms<=dropAt)return passe
      if(ms>=arrival)return point
      if(ms>=reveal)return interpolate(lastWave,point,smooth((ms-reveal)/travel))
      if(ms>=waveEnd)return lastWave
      const greeting=wave(Math.max(0,(ms-waveAt)/(waveEnd-waveAt)))
      if(ms>=footDown)return greeting
      const t=smooth((ms-dropAt)/(footDown-dropAt))
      const pose=interpolate(passe,greeting,t)
      // Rotate the lifted leg around each joint so it keeps its length.
      for(const j of [12,14]){
        const angle=p=>Math.atan2(p[j][0]-p[j-2][0],p[j][1]-p[j-2][1])
        const length=p=>Math.hypot(p[j][0]-p[j-2][0],p[j][1]-p[j-2][1])
        const r=length(passe)*(1-t)+length(standing)*t
        const theta=angle(passe)*(1-t)+angle(standing)*t
        const [x,y]=pose[j-2]
        pose[j]=[x+r*Math.sin(theta),y+r*Math.cos(theta)]
      }
      return pose
    }
    const bounds=figure.getBoundingClientRect()
    const dx=(root.clientWidth-bounds.width)/2-bounds.left
    const dy=(innerHeight-bounds.height)/2-bounds.top
    const introHeight=Math.min(166,Math.max(128,innerHeight*.19))
    const size=introHeight/bounds.height
    const about=cue.closest('#about')
    const cover=about.querySelector('.intro-cover')
    const portrait=matchMedia('(min-width:761px)').matches && about.querySelector('.portrait')
    const center='translate3d('+dx+'px,'+dy+'px,0) scale('+size+')'
    const layers=[]
    const events=new AbortController()
    let frame,start
    function finish(){
      clearTimeout(entryTimeout)
      cancelAnimationFrame(frame)
      events.abort()
      paint(point)
      for(const layer of layers)layer.cancel()
      root.classList.remove('entering')
    }
    function begin(now){
      start=now
      function animate(el,keys,delay,duration,easing='linear'){
        const layer=el.animate(keys,{delay,duration,fill:'both',easing})
        layer.startTime=now
        layers.push(layer)
        return layer
      }
      const fade='cubic-bezier(.33,0,.67,1)'
      // Keep the keypoints legible as the figure shrinks.
      for(const part of figure.children){
        const width=parseFloat(part.style.strokeWidth || part.getAttribute('stroke-width'))
        animate(part,{strokeWidth:[.69*width,width]},reveal,travel,fade)
      }
      // The glide and the reach share a start time and finish on the rule together.
      animate(figure,{transform:[center,'translate3d(0,0,0) scale(1)']},
              reveal,travel,'cubic-bezier(.5,0,.25,1)')
      animate(figure,[
        {opacity:0,offset:0,easing:fade},
        {opacity:1,offset:260/end},
        {opacity:1,offset:reveal/end,easing:fade},
        {opacity:.76,offset:(reveal+travel*.5)/end,easing:fade},
        {opacity:1,offset:arrival/end},
        {opacity:1,offset:1}
      ],0,end)
      animate(cover,{opacity:[1,0]},reveal+75,585,fade)
      animate(about.querySelector('.name-line'),{
        transform:['translateY(110%)','translateY(0%)']
      },reveal+160,600,'cubic-bezier(.22,.78,.22,1)')
      animate(cue.querySelector('.cue-arrow'),{opacity:[0,1]},arrowAt,arrowFade,fade).onfinish=finish
      // Let the figure clear the bio and the bottom of the photo first.
      animate(about.querySelector('.bio'),{opacity:[0,1]},reveal+(portrait?250:440),portrait?420:310,fade)
      if(portrait)animate(portrait,{opacity:[0,1]},reveal+350,380,fade)
      tick(now)
    }
    function tick(now){
      const ms=now-start
      if(ms>=end || reduced.matches || scrollY>0 || !root.classList.contains('entering'))return finish()
      paint(choreography(ms),.69,smooth((ms-275)/325),1-smooth((ms-dropAt)/(footDown-dropAt)))
      if(ms<arrival)frame=requestAnimationFrame(tick)
    }
    clearTimeout(entryTimeout)
    entryTimeout=setTimeout(finish,end+600)
    for(const event of ['pointerdown','keydown','wheel','touchstart','resize','pagehide','popstate']){
      window.addEventListener(event,finish,{signal:events.signal,passive:true})
    }
    reduced.addEventListener('change',finish,{signal:events.signal})
    frame=requestAnimationFrame(begin)
  }

  function setupDance(){
    const draw=createRig(document.querySelector('.dancer .kp'))
    const caption=document.querySelector('#pose-caption')
    let index = 0, current = poses[0][2], curve=0, frame
    function show(next) {
      if(next===index)return
      cancelAnimationFrame(frame)
      index=next
      const [name,description,target] = poses[index]
      caption.querySelector('strong').textContent=name
      caption.querySelector('span').textContent=description
      const from=current, fromCurve=curve, start=performance.now()
      function step(now) {
        const t=reduced.matches ? 1 : Math.max(0,Math.min(1,(now-start)/400))
        const eased=t*t*(3-2*t)
        current=t===1 ? target : interpolate(from,target,eased)
        curve=fromCurve+((next===1 ? 1 : 0)-fromCurve)*eased
        draw(current,1,1,curve)
        if(t<1)frame=requestAnimationFrame(step)
      }
      step(start)
    }
    draw(current)
    document.querySelectorAll('.credits [data-pose]').forEach(row=>{
      const select=()=>show(Number(row.dataset.pose))
      row.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')select()})
      row.addEventListener('focusin',select)
    })
    document.querySelector('.pose-control').addEventListener('click',()=>show((index+1)%poses.length))
  }
})()
