const escape=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function mountShop(container,role){
  container.insertAdjacentHTML("afterbegin",'<section class="game-panel"><p role="status">Đang tải máu và xu…</p></section>');
  const panel=container.firstElementChild;
  let open=false;
  async function request(action){
    const r=await fetch("/api/shared/game?profile="+role,{method:action?"POST":"GET",headers:{"Content-Type":"application/json"},body:action?JSON.stringify(action):undefined});
    const data=await r.json();if(!r.ok)throw Error(data.error||"Chưa tải được cửa hàng.");return data;
  }
  function draw(state){
    if(!panel.isConnected)return;
    const p=state[role],other=role==="cin"?"hin":"cin",peer=state[other];
    if(!p){panel.innerHTML="Hãy hoàn thành hồ sơ để bắt đầu.";return;}
    panel.innerHTML='<div class="game-head"><strong>♥ '+p.hp+'/50 máu</strong><span>🪙 '+p.coins+' xu</span><button type="button" class="link" id="shop-toggle">'+(open?'Thu gọn':'Cửa hàng & quà')+'</button></div><progress max="50" value="'+p.hp+'" aria-label="Máu còn lại"></progress>'+
      (!p.hp?'<p>Bạn đã hết máu. Nộp 100.000đ vào quỹ hẹn hò để hồi 50 máu.</p><button class="btn" data-action="paid" '+(p.pending?'disabled':'')+'>'+(p.pending?'Đang chờ người kia xác nhận':'Đã nộp 100.000đ')+'</button>':'')+
      (peer?.pending?'<p>'+(other==="cin"?"Cin":"Hìn")+' báo đã nộp 100.000đ.</p><button class="btn" data-action="revive">Xác nhận đã nhận tiền · hồi sinh người kia</button>':'')+
      '<p class="game-status" role="status"></p>'+
      (open?'<p>Quỹ hẹn hò đã xác nhận: <b>'+Number(state.fund||0).toLocaleString("vi-VN")+'đ</b></p><details><summary>Luật chơi</summary><p>50 máu tối đa. Chốt 0 giờ Việt Nam: mỗi nhiệm vụ bỏ lỡ −10 máu, dừng ở 0. Mỗi nhiệm vụ hoàn thành hôm nay +5 xu, tối đa một lần. Đủ ngày +10 xu và hồi 10 máu. Cả hai đủ ngày, mỗi người +5 xu. Sửa ngày cũ không nhận xu. Quà, số đo và xác nhận tiền dùng chung công khai.</p><p>Bình máu dùng khi còn sống. Hồi sinh cần nộp 100.000đ và người kia xác nhận. Website ghi nhận khoản nộp do hai bạn thực hiện.</p></details><div class="shop-grid">'+[{id:"potion",name:"Bình hồi 10 máu",cost:30},...state.gifts].map(g=>'<article><h3>'+escape(g.name)+'</h3><button class="btn" data-gift="'+g.id+'" '+(!p.hp||p.coins<g.cost||(g.id==="potion"&&p.hp===50)?'disabled':'')+'>'+g.cost+' xu · Đổi</button></article>').join('')+'</div><h3>Quà của hai bạn</h3>'+
      (state.requests||[]).slice().reverse().map(r=>'<article class="gift-request"><b>'+(r.role==="cin"?"Cin":"Hìn")+' đổi '+escape(r.gift)+'</b><p>'+escape(r.note)+'</p><small>'+r.cost+' xu · '+(r.status==="received"?'Đã nhận':'Chờ người kia thực hiện')+'</small>'+
      (r.role===role&&r.status==="waiting"?'<button class="link" data-received="'+r.id+'">Đã nhận quà</button>':'')+'</article>').join('')+
      '<h3>Lịch sử của bạn</h3>'+p.history.slice(-20).reverse().map(h=>'<p class="sub">'+escape(h.text)+'</p>').join(''):'');
    panel.querySelector("#shop-toggle").onclick=()=>{open=!open;draw(state);};
    async function act(action,button){
      const status=panel.querySelector(".game-status");
      button.disabled=true;
      try{draw(await request({...action,id:crypto.randomUUID()}));}
      catch(e){status.textContent=e.message;button.disabled=false;}
    }
    panel.querySelectorAll("[data-action]").forEach(b=>b.onclick=()=>act({type:b.dataset.action},b));
    panel.querySelectorAll("[data-received]").forEach(b=>b.onclick=()=>act({type:"received",request:b.dataset.received},b));
    panel.querySelectorAll("[data-gift]").forEach(b=>b.onclick=()=>{
      const gift=b.dataset.gift;
      const note=gift==="potion"?"":prompt(gift==="shopee"?"Link Shopee, màu, kích cỡ (tối đa 1.000.000đ)":"Lời nhắn cho người kia (có thể để trống)","");
      if(note===null)return;
      if(confirm("Đổi quà này và trừ "+b.textContent.split(" xu")[0]+" xu?"))act({type:"buy",gift,note},b);
    });
  }
  async function refresh(){try{draw(await request());}catch(e){if(panel.isConnected)panel.querySelector('[role=status]').textContent=e.message;}}
  const listener=()=>{if(panel.isConnected)refresh();else window.removeEventListener("game-updated",listener);};
  window.addEventListener("game-updated",listener);
  refresh();
}
