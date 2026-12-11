export const gifts = [
  {id:"photo",name:"Ảnh hoặc video riêng kèm lời nhắn dễ thương",cost:40},
  {id:"letter",name:"Một lời nhắn dễ thương viết riêng cho mình",cost:50},
  {id:"meal",name:"Chọn món cho bữa ăn chung",cost:70},
  {id:"massage",name:"Massage vai 10 phút",cost:100},
  {id:"drink",name:"Món ăn hoặc đồ uống yêu thích · tối đa 100.000đ",cost:250},
  {id:"portraits",name:"Đi chơi và được chụp đến khi có 5 tấm ảnh ưng ý",cost:250},
  {id:"wish",name:"Một điều ước nhỏ được cả hai đồng ý",cost:350},
  {id:"shopee",name:"Một món quà Shopee · tối đa 1.000.000đ",cost:1000},
];
const roles=["cin","hin"];
export const journeyDay=(now=Date.now())=>Math.floor((now+7*3600000-Date.UTC(2026,11,15))/86400000);
const person=()=>({hp:50,coins:0,next:0,earned:{},history:[],death:0,pending:false});
export function advance(state,profiles,entries,today) {
  for(const role of roles){
    if(!profiles[role])continue;
    if(!state[role])state[role]={...person(),next:Math.max(0,today)};
    const player=state[role],total=role==="cin"?8:profiles[role].goals.length;
    const completed=day=>Array.from({length:total},(_,j)=>entries[role]?.[day]?.[j]?.done===true);
    for(let day=player.next;day<Math.min(today,76);day++){
      const missing=completed(day).filter(v=>!v).length,loss=Math.min(player.hp,missing*10);
      if(loss){player.hp-=loss;player.history.push({text:"Ngày "+(day+1)+": thiếu "+missing+" nhiệm vụ, −"+loss+" máu",at:Date.now()});if(!player.hp)player.death++;}
      player.next=day+1;
    }
    if(today<0||today>75||!player.hp)continue;
    const checked=completed(today);
    player.earned[today]??={tasks:[],bonus:false};
    const earned=player.earned[today];
    checked.forEach((done,j)=>{if(done&&!earned.tasks.includes(j)){earned.tasks.push(j);player.coins+=5;}});
    if(checked.every(Boolean)&&!earned.bonus){earned.bonus=true;player.coins+=10;player.hp=Math.min(50,player.hp+10);player.history.push({text:"Ngày "+(today+1)+": đủ nhiệm vụ, +10 xu và hồi tối đa 10 máu",at:Date.now()});}
  }
  if(today>=0&&today<76&&roles.every(r=>state[r]?.earned[today]?.bonus)){
    for(const role of roles){const p=state[role],e=p.earned[today];if(!e.pair){e.pair=true;p.coins+=5;p.history.push({text:"Cả hai hoàn thành ngày "+(today+1)+": +5 xu",at:Date.now()});}}
  }
}
export function transact(state,role,action){
  const player=state[role],other=role==="cin"?"hin":"cin";
  if(!player)throw Error("Hãy tạo hồ sơ trước.");
  state.requests??=[];
  state.seen??=[];
  if(state.seen.includes(action.id))return;
  if(typeof action.id!=="string"||action.id.length>80)throw Error("Thiếu mã giao dịch.");
  if(action.type==="buy"){
    const gift=action.gift==="potion"?{id:"potion",name:"Hồi 10 máu",cost:30}:gifts.find(g=>g.id===action.gift);
    if(!gift||!player.hp||player.coins<gift.cost)throw Error("Cần còn máu và đủ xu để mua.");
    if(gift.id==="potion"&&player.hp===50)throw Error("Máu đã đầy.");
    const note=String(action.note||"").trim();
    if(note.length>1000)throw Error("Ghi chú quá dài.");
    if(gift.id==="shopee"&&!note)throw Error("Hãy ghi link Shopee, màu và kích cỡ.");
    player.coins-=gift.cost;
    if(gift.id==="potion")player.hp=Math.min(50,player.hp+10);
    else state.requests.push({id:action.id,role,gift:gift.name,cost:gift.cost,note,status:"waiting",at:Date.now()});
    player.history.push({text:gift.name+" · −"+gift.cost+" xu",at:Date.now()});
  }else if(action.type==="paid"){
    if(player.hp||player.pending)throw Error("Chưa cần hồi sinh hoặc đang chờ xác nhận.");
    player.pending=true;
  }else if(action.type==="revive"){
    const target=state[other];
    if(!target||target.hp||!target.pending)throw Error("Người kia chưa báo đã nộp tiền.");
    target.hp=50;target.pending=false;
    state.fund=(state.fund||0)+100000;
    target.history.push({text:"Hồi sinh 50 máu · người kia xác nhận 100.000đ vào quỹ",at:Date.now()});
  }else if(action.type==="received"){
    const request=state.requests.find(r=>r.id===action.request&&r.role===role&&r.status==="waiting");
    if(!request)throw Error("Không tìm thấy quà đang chờ.");
    request.status="received";
  }else throw Error("Thao tác không hợp lệ.");
  state.seen.push(action.id);
}
export async function gameState(env,role,action){
  await env.DB.prepare("INSERT OR IGNORE INTO game_state VALUES(1,0,'{}')").run();
  for(let retry=0;retry<8;retry++){
    const row=await env.DB.prepare("SELECT version,value FROM game_state WHERE id=1").first();
    const state=JSON.parse(row.value),profiles={},entries={cin:{},hin:{}};
    const rows=await env.DB.prepare("SELECT owner,baseline FROM profiles WHERE owner IN ('PUBLIC JOURNEY','HIN PUBLIC JOURNEY')").all();
    for(const p of rows.results)profiles[p.owner==="PUBLIC JOURNEY"?"cin":"hin"]=JSON.parse(p.baseline);
    const tasks=await env.DB.prepare("SELECT email,day,value FROM entries WHERE kind='tasks' AND email IN ('PUBLIC JOURNEY','HIN PUBLIC JOURNEY')").all();
    for(const t of tasks.results)entries[t.email==="PUBLIC JOURNEY"?"cin":"hin"][t.day]=JSON.parse(t.value);
    const currentDay=journeyDay();
    const previousTasks=[...(state[role]?.earned[currentDay]?.tasks || [])];
    advance(state,profiles,entries,currentDay);
    const rewardedTasks=(state[role]?.earned[currentDay]?.tasks || []).filter(task=>!previousTasks.includes(task));
    if(action)transact(state,role,action);
    const result=await env.DB.prepare("UPDATE game_state SET value=?,version=version+1 WHERE id=1 AND version=?").bind(JSON.stringify(state),row.version).run();
    if(result.meta.changes){delete state.seen;return {...state,gifts,rewardedTasks};}
  }
  throw Error("Có cập nhật đồng thời. Hãy thử lại.");
}
