// A draft lives only inside the current dialog. Persist with the timer's lock and revision.
const customUI=(()=>{
 const labels={
  style:['短发','马尾','双髻','碎发','长发'],hair:['樱粉','墨蓝','麦金','薄荷','藤紫','珊瑚','栗棕','银灰'],
  eyes:['明眸','圆眼','锐目','笑眼'],iris:['琥珀','湛蓝','松绿','丁香','玫红','墨紫'],
  skin:['杏仁','白桃','小麦','蜜糖','深栗'],face:['腮红','微笑','雀斑','眼镜','星纹'],
  pin:['星芒','樱花','猫耳','王冠','耳机','无饰'],
  coat:['孔雀青','海蓝','葡萄紫','莓红','墨黑','奶油'],scarf:['朱红','冰蓝','日光','紫罗兰','翠绿','雪白']
 }
 const group=[['style','hair','pin'],['eyes','iris','face'],['skin','coat','scarf']]
 const names={style:'发型',hair:'发色',skin:'肤色',eyes:'眼型',iris:'瞳色',face:'面部',pin:'头饰',coat:'外套',scarf:'围巾'}
 let draft,tab,pose,source,sourceScroll,day,scope,working=false
 const paintPose=['idle','sleep','angler','cast']
 const portrait=(a,frame='idle')=>'<img alt="" src="'+avatar.portrait(frame,a).toDataURL()+'">'
 const blockedEdit=()=>conflict||blocked
 function enter(kind){
  if(working)return
  source=activePanel;sourceScroll=content.scrollTop
  activePanel=kind;tab=0;pose=0
  if(kind==='dresser')draft={...state.look}
  else{
   day=source==='history'?dateStart(offset):dateStart()
   scope=source==='history'||state.plan.dates[ledger.dayKeyOf(day)]?'dates':'from'
   draft=ledger.goalsAt(state,day)
  }
  $('#panelTitle').textContent=kind==='dresser'?'角色捏脸':'每日目标'
  renderPanel();$('#editBack').focus({preventScroll:true})
 }
 function back(){
  const previous=activePanel
  activePanel=source
  $('#panelTitle').textContent={home:'八时岛 · 归港',settings:'小岛设置',history:'时间记录'}[source]
  renderPanel();content.scrollTop=sourceScroll
  const button=source==='home'?$('#editLook'):content.querySelector('[data-edit="'+previous+'"]')
  button?.focus({preventScroll:true})
 }
 const tools=(actions,save)=>'<div class="editMsg" role="status"></div><div class="editActions"><button id="editBack">返回</button>'+actions+
  '<button id="commitEdit" '+(blockedEdit()?'disabled':'')+'>'+save+'</button></div>'
 function option(key,i){
  const value=labels[key][i],colors=avatar.colors[key],on=draft[key]===i
  const preview=colors?'<i style="--sample:#'+colors[i][key==='hair'?1:0]+';--low:#'+colors[i].at(-1)+'"></i>':
   '<span>'+portrait({...draft,[key]:i})+'</span>'+value
  return '<button type="button" aria-pressed="'+on+'" data-choice="'+key+'-'+i+'" aria-label="'+names[key]+' · '+value+'" title="'+value+'">'+preview+'</button>'
 }
 function dresser(){
  const fields=group[tab].map(key=>{
   const colors=avatar.colors[key]
   return '<div class="lookField"><div>'+names[key]+'<small>'+labels[key][draft[key]]+'</small></div>'+
    '<div class="'+(colors?'colors':'looks')+'">'+labels[key].map((_,i)=>option(key,i)).join('')+'</div></div>'
  }).join('')
  return '<div class="editor dresser"><div class="mirror"><canvas width="174" height="70" aria-hidden="true"></canvas>'+
   '<div class="doll">'+portrait(draft,paintPose[pose])+'</div>'+
   '<div class="pose">'+['站立','休息','钓鱼','施法'].map((n,i)=>'<button data-pose="'+i+'" aria-pressed="'+(i===pose)+'">'+n+'</button>').join('')+'</div></div>'+
   '<div class="segments">'+['发型头饰','五官','肤色衣装'].map((n,i)=>'<button data-looktab="'+i+'" aria-pressed="'+(i===tab)+'">'+n+'</button>').join('')+'</div>'+
   '<div class="editFields'+(tab===2?' outfit':'')+'">'+fields+'</div>'+tools('<button id="shuffleLook">随机</button><button id="resetEdit">初始</button>','保存外观')+'</div>'
 }
 const format=v=>Math.floor(v/60)+' 小时'+(v%60?' '+v%60+' 分':'')
 function goals(){
  const onDate=ledger.dayKeyOf(day)
  const tabs=source==='history'?'<small>仅调整这一天</small>':'<div class="skies"><button data-scope="dates" aria-pressed="'+(scope==='dates')+'">仅当天</button><button data-scope="from" aria-pressed="'+(scope==='from')+'">从这天起</button></div>'
  const rows=draft.map((v,i)=>{
   const name=modes[i][0]
   return '<div class="target" style="--tone:var(--'+modes[i][2]+')"><div><b>'+icon(i)+name+'</b><output id="minutes'+i+'">'+format(v)+'</output></div>'+
    '<div><button data-adjust="'+i+'-less" aria-label="'+name+'减少 5 分钟">−</button>'+
    '<input type="range" aria-label="'+name+'目标分钟" data-minutes="'+i+'" min="5" max="720" step="5" value="'+v+'">'+
    '<button data-adjust="'+i+'-more" aria-label="'+name+'增加 5 分钟">＋</button></div></div>'
  }).join('')
  const special=state.plan.dates[onDate]
  return '<div class="editor goals"><div class="editDate"><strong>'+shortDate(day)+'</strong>'+tabs+'</div>'+
    rows+'<div class="planSummary"><b>满分合计</b><output id="targetSum"></output></div>'+
    '<p class="note">每次微调 5 分钟，三项各占总分的 1/3。仅影响评分和进度条，计时、掉落与成就条件不变。</p>'+
    (special&&scope==='dates'?'<button id="inherit">取消当天自定义，沿用日常目标</button>':'')+
    tools('<button id="resetEdit">恢复 8 小时</button>','保存目标')+'</div>'
 }
 function updateGoals(){
  content.querySelectorAll('[data-minutes]').forEach((el,i)=>{
   el.style.setProperty('--fill',100*(draft[i]-5)/715+'%')
   el.value=draft[i];el.setAttribute('aria-valuetext',format(draft[i]))
   $('#minutes'+i).textContent=format(draft[i])
   el.previousElementSibling.disabled=draft[i]<=5
   el.nextElementSibling.disabled=draft[i]>=720
  })
  const total=draft.reduce((a,b)=>a+b,0)
  $('#targetSum').textContent=format(total)
  $('#commitEdit').disabled=blockedEdit()||!ledger.validTargets(draft)
  $('.editMsg').textContent=total>1440?'三项目标合计超过 24 小时，请调低一些。':blockedEdit()?'当前存档只读。':''
 }
 function mount(){
  if(activePanel==='targets')updateGoals()
  else{
   if(blockedEdit())$('.editMsg').textContent='当前存档只读。'
   const c=$('.mirror canvas'),g=c.getContext('2d')
   drawScenery(c,1,58,12,0,'camp')
   g.fillStyle='#14133262';g.fillRect(0,0,174,70)
   for(const [w,y,color] of [[34,63,'#151733'],[33,61,'#9b5a47'],[32,59,'#ffd474'],[29,58,'#774e6c'],[22,57,'#d18a64']]){
    g.fillStyle=color;g.fillRect(87-w,y,2*w,3)
   }
   for(const x of [47,127]){
    g.fillStyle='#ffcc63';g.fillRect(x,35,1,26)
    for(let j=-4;j<=4;j++){
     const r=4-Math.abs(j)
     g.fillStyle='#ffca56';g.fillRect(x-r,34+j,2*r+1,1)
    }
    g.fillStyle='#fffbd9';g.fillRect(x-1,32,3,5)
   }
  }
 }
 function commit(inherit=false){
  const kind=activePanel,editor=$('.editor')
  if(working||blockedEdit())return
  working=true
  withLock(()=>{
   if(reconcile()||blockedEdit()||!editor.isConnected||!modal.open)return
   const next=kind==='dresser'?{...state,look:{...draft}}:ledger.setGoals(state,ledger.dayKeyOf(day),draft,inherit?'inherit':scope)
   if(!next||!save(next)){
    $('.editMsg').textContent='保存失败，原设置已保留。'
    return
   }
   state=next
   if(kind==='dresser')motion.sync(state)
   tick();back()
  }).catch(()=>{if(editor.isConnected)$('.editMsg').textContent='保存未完成，请重试。'}).finally(()=>{working=false})
 }
 function handle(b){
  if(working)return
  const d=b.dataset
  if(b.id==='editBack'){back();return}
  if(b.id==='commitEdit'||b.id==='inherit'){commit(b.id==='inherit');return}
  if(d.adjust){
   const [i,dir]=d.adjust.split('-')
   draft[i]=Math.max(5,Math.min(720,draft[i]+(dir==='less'?-5:5)))
   updateGoals();return
  }
  if(d.choice){
   const [k,i]=d.choice.split('-');draft[k]=Number(i)
  }
  if(d.looktab!=null){tab=Number(d.looktab)}
  if(d.pose!=null)pose=Number(d.pose)
  if(d.scope)scope=d.scope
  if(b.id==='resetEdit'){
   draft=activePanel==='dresser'?ledger.defaultLook():ledger.MODES.map(()=>ledger.GOAL_MIN);pose=0
  }
  if(b.id==='shuffleLook'){
   for(const [k,n] of Object.entries(ledger.LOOK_LIMITS))draft[k]=Math.floor(Math.random()*n)
   pose=0
  }
  renderPanel(true)
 }
 function input(el){
  if(el.dataset.minutes!=null){draft[el.dataset.minutes]=Number(el.value);updateGoals()}
 }
 function links(){
  return '<div class="customLinks"><button data-edit="dresser">'+portrait(state.look)+'角色捏脸</button>'+
   '<button data-edit="targets">'+icon(0)+'每日目标</button></div>'
 }
 return {enter,dresser,goals,handle,input,mount,links,portrait}
})()
