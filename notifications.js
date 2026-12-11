const roleKey="project76-notifications";
function status(){
  if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1)) {
    if(!matchMedia("(display-mode: standalone)").matches && !navigator.standalone)
      return "Trên iPhone/iPad: chọn Chia sẻ → Thêm vào Màn hình chính, rồi mở PROJECT 76 từ biểu tượng vừa thêm.";
  }
  if(!("Notification" in window && "serviceWorker" in navigator && "PushManager" in window))return "Trình duyệt này chưa hỗ trợ thông báo đẩy.";
  if(Notification.permission==="denied")return "Thông báo đang bị chặn. Mở cài đặt thông báo của thiết bị để cho phép PROJECT 76.";
  return "";
}
export function mountNotifications(container){
  container.insertAdjacentHTML("beforeend",'<section class="push-settings"><h3>Thông báo trên máy này</h3><p>Chọn bạn là ai để nhận lời trêu khi người kia hoàn thành ngày.</p><button type="button" class="btn" data-push="cin">Nhận cho Cin</button><button type="button" class="btn" data-push="hin">Nhận cho Hìn</button><button type="button" class="link" data-push="off">Tắt</button><p role="status"></p></section>');
  const panel=container.lastElementChild, message=panel.querySelector('[role=status]'), buttons=panel.querySelectorAll('button');
  function refresh(){
    const current=localStorage.getItem(roleKey);
    message.textContent=status()||(current?"Máy này đang nhận cho "+(current==="cin"?"Cin":"Hìn")+".":"Chưa bật thông báo.");
    buttons[2].hidden=!current;
    buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.push===current)));
  }
  refresh();
  buttons.forEach(b=>b.onclick=async()=>{
    const role=b.dataset.push, hint=status();
    if(hint && role!=="off"){message.textContent=hint;return;}
    buttons.forEach(el=>el.disabled=true);
    try{
      if(role!=="off" && await Notification.requestPermission()!=="granted"){message.textContent=status()||"Bạn chưa cho phép thông báo.";return;}
      await navigator.serviceWorker.register("/sw.js");
      const reg=await navigator.serviceWorker.ready;
      let sub=await reg.pushManager.getSubscription();
      if(!sub && role!=="off"){
        const config=await (await fetch("/api/push")).json();
        const key=Uint8Array.from(atob(config.key.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
        sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      }
      if(sub){
        const r=await fetch("/api/push",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role,subscription:sub.toJSON()})});
        if(!r.ok)throw Error();
        if(role==="off")await sub.unsubscribe();
      }
      if(role==="off")localStorage.removeItem(roleKey);else localStorage.setItem(roleKey,role);
      refresh();
    }catch{message.textContent="Chưa lưu được lựa chọn. Kiểm tra quyền thông báo và kết nối rồi thử lại.";}
    finally{buttons.forEach(el=>el.disabled=false);}
  });
}
