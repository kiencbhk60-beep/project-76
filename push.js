import {generateRequestDetails} from "web-push";

const senders = ["fcm.googleapis.com","web.push.apple.com","updates.push.services.mozilla.com"];
export function validSubscription(sub) {
  try {
    const url = new URL(sub.endpoint);
    const host = url.hostname;
    return sub.endpoint.length < 3000 && url.protocol === "https:" && !url.username && !url.password && !url.port &&
      (senders.includes(host) || host.endsWith(".push.apple.com") || host.endsWith(".notify.windows.com")) &&
      /^B[A-Za-z0-9_-]{86}$/.test(sub.keys.p256dh) && /^[A-Za-z0-9_-]{22}$/.test(sub.keys.auth);
  } catch { return false; }
}
export async function pushSettings(req, env) {
  const reply=(data,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
  if(req.method==="GET")return reply({key:env.PUSH_PUBLIC_KEY});
  if(req.method!=="POST" || req.headers.get("Origin")!==new URL(req.url).origin)return reply({},403);
  const {subscription,role}=await req.json();
  if(!validSubscription(subscription)||!["cin","hin","off"].includes(role))return reply({},400);
  if(role==="off"){
    await env.DB.prepare("DELETE FROM push_devices WHERE endpoint=?").bind(subscription.endpoint).run();
  } else {
    await env.DB.prepare("INSERT INTO push_devices VALUES(?,?,?) ON CONFLICT(endpoint) DO UPDATE SET role=excluded.role, subscription=excluded.subscription")
      .bind(subscription.endpoint,role,JSON.stringify(subscription)).run();
  }
  return reply({ok:true});
}
export async function notifyCompletion(env,role,day,tasks,now=Date.now()){
  const currentDay=Math.floor((now+7*3600000-Date.UTC(2026,11,15))/86400000);
  if(currentDay!==day)return;
  const owner=role==="cin"?"PUBLIC JOURNEY":"HIN PUBLIC JOURNEY";
  const profile=await env.DB.prepare("SELECT baseline FROM profiles WHERE owner=?").bind(owner).first();
  if(!profile)return;
  const total=role==="cin"?8:JSON.parse(profile.baseline).goals.length;
  if(!total||!Array.from({length:total},(_,i)=>tasks[i]?.done===true).every(Boolean))return;
  const claim=await env.DB.prepare("INSERT OR IGNORE INTO push_completions VALUES(?,?)").bind(role,day).run();
  if(!claim.meta.changes)return;
  const recipient=role==="cin"?"hin":"cin", peer=role==="cin"?"Cin":"Hìn";
  const rows=await env.DB.prepare("SELECT subscription FROM push_devices WHERE role=?").bind(recipient).all();
  const lines=[peer+" xong hết hôm nay rồi kìa. Đến lượt bạn gáy nhẹ một câu!",peer+" vừa tích ô cuối cùng. Gửi người ta một cái high-five chứ?"];
  const payload=JSON.stringify({body:lines[Math.floor(Math.random()*lines.length)],tag:"day-"+day+"-"+role});
  await Promise.all(rows.results.map(async row=>{
    const sub=JSON.parse(row.subscription);
    const details=await generateRequestDetails(sub,payload,{TTL:3600,vapidDetails:{subject:"https://project-76.trekbross.workers.dev",publicKey:env.PUSH_PUBLIC_KEY,privateKey:env.PUSH_PRIVATE_KEY.trim()}});
    const response=await fetch(sub.endpoint,{method:"POST",headers:details.headers,body:details.body,redirect:"error"});
    if(response.status===404||response.status===410)await env.DB.prepare("DELETE FROM push_devices WHERE endpoint=?").bind(sub.endpoint).run();
    else if(!response.ok)console.error("Push delivery status",response.status);
  }));
}
