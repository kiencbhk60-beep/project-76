import {pepLines} from "./pep.js";
import {mountNotifications} from "./notifications.js";
import {mountShop} from "./shop.js";
import {drawPixelScene} from "./pixel-scene.js";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  modal = $("#modal"),
  dialog = $("dialog");
const navs = [
  ["home", "Tổng quan", "layout-dashboard"],
  ["tasks", "Nhiệm vụ", "list-checks"],
  ["calendar", "Lịch trình", "calendar-days"],
  ["reports", "Báo cáo", "chart-no-axes-column"],
];
const groups = [
  [
    "Thể hình",
    "Tăng cân, tăng cơ và duy trì tập luyện",
    "dumbbell",
    "#f5e5cf",
    "#94612e",
  ],
  [
    "Ngoại hình",
    "Skincare đều đặn, chăm sóc bản thân",
    "sparkles",
    "#e1ead9",
    "#62784f",
  ],
  ["Tiếng Anh", "TOEIC L&R 730+ · S&W 270+", "book-open", "#dce9f0", "#476b83"],
  [
    "Kỷ luật",
    "Ngủ đủ giấc và giữ vững thói quen",
    "flame",
    "#f5e0d3",
    "#b35e34",
  ],
];
const defaults = [
  ["Ăn sáng đầy đủ", "07:00", 0, "utensils"],
  ["Skincare buổi sáng", "07:30", 1, "sun"],
  ["Ăn đủ dinh dưỡng để tăng cân", "12:00", 0, "salad"],
  ["Uống thuốc theo chỉ định", "", 1, "pill"],
  ["Tập gym hoặc phục hồi theo lịch", "18:00", 0, "dumbbell"],
  ["Học TOEIC buổi tối", "20:00", 2, "headphones"],
  ["Skincare buổi tối", "21:30", 1, "moon"],
  ["Ngủ đúng giờ", "22:30", 3, "bed-double"],
];
const date = (i) =>
    new Date(Date.UTC(2026, 11, 15 + i)).toLocaleDateString("vi-VN", {
      timeZone: "UTC",
    }),
  now = new Date(),
  raw = Math.floor(
    (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) -
      Date.UTC(2026, 11, 15)) /
      86400000,
  ),
  today = Math.max(0, Math.min(75, raw));
let selected = today,
  role = "", baseline = null, finalCopy = null, loading = false,
  loadError = false,
  data = {},
  queue = Promise.resolve();
const day = (i) => data[i] || {},
  task = (i, j) => ({
    ...{ name: defaults[j][0], time: defaults[j][1], note: "", done: false },
    ...day(i).tasks?.[j],
  }),
  count = (i) => defaults.filter((_, j) => task(i, j).done).length,
  days = Array.from({ length: 76 }, (_, i) => i),
  pct = (n) => Math.round(n * 100),
  total = () => days.reduce((a, i) => a + count(i), 0);
const esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  icon = (n) =>
    '<i class="ico" style="--icon:url(/icons/' +
    n +
    '.svg)" aria-hidden="true"></i>';
const muscle = (i) =>
    [
      "Ngực và tay sau",
      "Lưng và tay trước",
      "Phục hồi",
      "Chân và bụng",
      "Vai và tay",
      "Toàn thân",
      "Phục hồi",
    ][i % 7],
  skill = (i) => ["Nghe", "Đọc", "Nói", "Viết"][i % 4];
function save(i, key, value, rewardOrigin) {
  data[i] ??= {};
  data[i][key] = value;
  {
    const body = JSON.stringify({ i, key, value });
    queue = queue
      .then(() => api("/entry", "POST", body))
      .then(result => {
        window.dispatchEvent(new Event("game-updated"));
        if(rewardOrigin && role===rewardOrigin.role && result.rewardedTasks?.includes(rewardOrigin.task))floatCoins(rewardOrigin);
      })
      .catch(() =>
        alert("Đồng bộ thất bại. Hãy kiểm tra kết nối và lưu lại trước khi đóng trang."),
      );
  }
}
function coinOrigin(input,task) {
  if(!input.checked)return;
  const rect=input.getBoundingClientRect();
  return {x:rect.right+12,y:rect.top,task:Number(task),role};
}
function floatCoins(origin) {
  const toast=document.createElement("span");
  toast.className="coin-reward";
  toast.setAttribute("role","status");
  toast.setAttribute("aria-label","Đã nhận 5 xu");
  toast.style.left=Math.min(origin.x,window.innerWidth-100)+"px";
  toast.style.top=Math.max(65,origin.y)+"px";
  toast.innerHTML='<span class="pixel-coin" aria-hidden="true"></span><b aria-hidden="true">+5</b>';
  document.body.append(toast);
  setTimeout(()=>toast.remove(),1500);
}
async function api(path, method = "GET", body) {
  let r = await fetch("/api/shared" + path + "?profile=" + (role || "cin"), {
    method,
    body,
    headers: { "Content-Type": "application/json" },
  });
  if (!r.ok || !r.headers.get("content-type")?.includes("json"))
    throw Error("Không thể tải hồ sơ.");
  return r.json();
}
function streak() {
  let n = 0,
    i = today;
  if (count(i) < 8) i--;
  while (i >= 0 && count(i--) === 8) n++;
  return n;
}
function square(g, n) {
  return (
    '<span class="square" style="--bg:' +
    groups[g][3] +
    ";--fg:" +
    groups[g][4] +
    '">' +
    icon(n) +
    "</span>"
  );
}
function stat(label, n, unit, sub, ic, progress) {
  return (
    '<div class="stat"><div class="head">' +
    label +
    icon(ic) +
    '</div><div class="num">' +
    n +
    " <small>" +
    unit +
    "</small></div>" +
    (progress != null
      ? '<div class="track"><b style="width:' + progress + '%"></b></div>'
      : "") +
    '<div class="sub">' +
    sub +
    "</div></div>"
  );
}
function tasks(i, edit) {
  return defaults
    .map((d, j) => {
      let t = task(i, j);
      return (
        '<div class="task"><input type="checkbox" aria-label="' +
        esc(t.name) +
        '" data-check="' +
        j +
        '" ' +
        (t.done ? "checked" : "") +
        ">" +
        square(d[2], d[3]) +
        "<div><strong>" +
        (d[2] === 2
          ? '<a class="study-link" href="https://penciltest.ai/dashboard" target="_blank" rel="noopener noreferrer">' + esc(t.name) + '</a>'
          : esc(t.name)) +
        "</strong><small>" +
        groups[d[2]][0] +
        (t.note ? " · " + esc(t.note) : "") +
        '</small></div><span class="time">' +
        esc(t.time) +
        "</span>" +
        (edit
          ? '<button data-edit="' +
            j +
            '" aria-label="Chỉnh sửa">' +
            icon("pencil") +
            "</button>"
          : "") +
        "</div>"
      );
    })
    .join("");
}
function title(ic, s) {
  return '<h2 class="row">' + icon(ic) + s + "</h2>";
}
const page = () =>
  navs.find((a) => a[0] === location.hash.slice(1))?.[0] || "home";
function render() {
  if (!role || loadError || !baseline || loading) return profileGate();
  if (role === "hin") return hinPage();
  const p = page(),
    rate = pct(total() / 608);
  $("nav").innerHTML = navs
    .map(
      ([k, t, ic]) =>
        '<a class="' +
        (p === k ? "active" : "") +
        '" href="#' +
        k +
        '">' +
        icon(ic) +
        t +
        "</a>",
    )
    .join("");
  $("#account").innerHTML = icon("user-round") + " Đổi người";
  if (p === "home") {
    selected = today;
    app.innerHTML =
      '<section class="hero"><div><div class="eyebrow">Hành trình 76 ngày</div><h1>PROJECT 76</h1><div class="slogan">DON’T PROMISE. PROVE IT.</div><div class="date">' +
      icon("calendar-days") +
      '15.12.2026 <span>—</span> 28.02.2027</div><button class="gym-launch" id="gym-launch">' + icon("camera") + ' Nhật ký ảnh gym</button></div><div class="stamp">' +
      icon("mountain") +
      ' &nbsp; REBUILD YOURSELF</div></section><div class="stats">' +
      stat(
        "Ngày hành trình",
        Math.min(76, Math.max(0, raw + 1)),
        "/ 76",
        "15.12.2026 – 28.02.2027",
        "calendar-days",
      ) +
      stat(
        "Đếm ngược",
        Math.max(0, 76 - raw),
        "ngày",
        "Đến ngày 01.03.2027",
        "hourglass",
      ) +
      stat("Tiến độ tổng thể", rate + "%", "", "", "target", rate) +
      stat("Chuỗi kỷ luật", streak(), "ngày", "Hoàn thành liên tiếp", "flame") +
      '</div><div class="content"><section class="panel"><div class="section">' +
      title("list-checks", raw < 0 ? "Nhiệm vụ ngày đầu" : "Nhiệm vụ hôm nay") +
      '<button class="link" data-go="tasks">Xem tất cả →</button></div><div class="sub">' +
      date(today) +
      " &nbsp; · &nbsp; " +
      count(today) +
      "/8 hoàn thành</div>" +
      tasks(today, false) +
      '</section><section class="goals"><div class="section">' +
      title("flag", "Bốn mục tiêu chính") +
      "</div>" +
      groups
        .map((g, j) => {
          let ids = defaults
            .map((d, k) => (d[2] === j ? k : -1))
            .filter((k) => k >= 0);
          return (
            '<div class="goal">' +
            square(j, g[2]) +
            "<div><strong>" +
            g[0] +
            "</strong><small>" +
            g[1] +
            "</small></div><b>" +
            pct(
              days.reduce(
                (a, i) => a + ids.filter((k) => task(i, k).done).length,
                0,
              ) /
                (76 * ids.length),
            ) +
            "%</b></div>"
          );
        })
        .join("") +
      "</section></div>";
  }
  if ($("#gym-launch")) $("#gym-launch").onclick = () => gymJournal(today);
  if (p === "tasks")
    app.innerHTML =
      '<div class="page"><h1>Nhiệm vụ hằng ngày</h1></div><div class="panel"><div class="section"><h2>Ngày ' +
      (selected + 1) +
      '/76</h2><select id="pick">' +
      days
        .map(
          (i) =>
            '<option value="' +
            i +
            '" ' +
            (i === selected ? "selected" : "") +
            ">" +
            date(i) +
            "</option>",
        )
        .join("") +
      "</select></div><p>" +
      muscle(selected) +
      " · TOEIC buổi tối: " +
      skill(selected) +
      "</p>" +
      tasks(selected, true) +
      '<button class="btn" id="record">Ghi kết quả và nhật ký</button></div>';
  if (p === "calendar")
    app.innerHTML =
      '<div class="page"><h1>Lịch trình 76 ngày</h1></div><p>🟢 Hoàn thành　🟡 Một phần　🔴 Bỏ lỡ　⚪ Chưa đến</p>' +
      [12, 1, 2]
        .map(
          (m) =>
            "<h2>Tháng " +
            m +
            '</h2><div class="grid">' +
            days
              .filter((i) => +date(i).split("/")[1] === m)
              .map(
                (i) =>
                  '<button data-day="' +
                  i +
                  '" class="tile ' +
                  (count(i) === 8
                    ? "green"
                    : count(i)
                      ? "yellow"
                      : i < raw
                        ? "red"
                        : "gray") +
                  '"><b>' +
                  date(i).split("/")[0] +
                  '</b><small style="display:block">' +
                  skill(i) +
                  "</small></button>",
              )
              .join("") +
            "</div>",
        )
        .join("");
  if (p === "reports") report();
  document.querySelectorAll("[data-check]").forEach(
    (e) =>
      (e.onchange = () => {
        let j = e.dataset.check;
        save(selected, "tasks", {
          ...day(selected).tasks,
          [j]: { ...task(selected, j), done: e.checked },
        }, coinOrigin(e,j));
        render();
      }),
  );
  document
    .querySelectorAll("[data-edit]")
    .forEach((e) => (e.onclick = () => edit(+e.dataset.edit)));
  document.querySelectorAll("[data-day]").forEach(
    (e) =>
      (e.onclick = () => {
        selected = +e.dataset.day;
        location.hash = "tasks";
      }),
  );
  if ($("#pick"))
    $("#pick").onchange = (e) => {
      selected = +e.target.value;
      render();
    };
  if ($("#record")) $("#record").onclick = record;
  if ($("[data-go]")) $("[data-go]").onclick = () => (location.hash = "tasks");
  profileBar();
}
async function chooseProfile(next) {
  loading = true; render();
  await queue;
  role = next; selected = today; loadError = false; baseline = null; data = {}; finalCopy = null;
  if (location.hash !== "#home") history.replaceState(null,"","#home");
  if (role) await session(); else {loading=false;render();}
}
function profileGate() {
  $("nav").innerHTML = "";
  $("#account").hidden = !role;
  $("#account").style.visibility = role ? "" : "hidden";
  $("#account").innerHTML = icon("user-round") + " Đổi người";
  if (loading) {app.innerHTML='<p role="status">Đang mở hồ sơ…</p>';return;}
  app.innerHTML='<section class="hero"><div><div class="eyebrow">Hành trình 76 ngày</div><h1>PROJECT 76</h1><div class="slogan">DON’T PROMISE. PROVE IT.</div></div></section><section class="panel onboard"><h2>'+
    (!role?'Ai đang vào hành trình?':loadError?'Hành trình của '+(role==='cin'?'Cin':'Hìn'):'Điểm xuất phát của '+(role==='cin'?'Cin':'Hìn'))+'</h2><div id="gate-body"></div></section>';
  drawPixelScene($(".hero"));
  const body=$("#gate-body");
  if (!role) {
    body.innerHTML='<p>Ai có đường dẫn đều có thể xem và cập nhật hai hành trình, bao gồm số đo và ảnh.</p><div class="pair"><button data-role="cin"><b>Cin</b><span>Vào hành trình →</span></button><button data-role="hin"><b>Hìn</b><span>Vào hành trình →</span></button></div>';
    body.querySelectorAll('button').forEach(b=>b.onclick=()=>chooseProfile(b.dataset.role));mountNotifications(body);return;
  }
  if (loadError) {
    body.innerHTML='<p>Chưa tải được hồ sơ. Kiểm tra kết nối rồi thử lại.</p><button id="retry" class="btn">Thử lại</button>';
    $("#retry").onclick=()=>chooseProfile(role);
  } else {
    body.innerHTML='<form id="setup">'+field("Tên của bạn","name",role==="cin"?"Cin":"Hìn","text",'required maxlength="80"')+
      field("Chiều cao ban đầu (cm)","height","","number",'required min="1" max="300" step="0.1"')+
      field("Cân nặng ban đầu (kg)","kg","","number",'required min="1" max="500" step="0.1"')+
      (role==="hin"?'<label class="field">Mục tiêu hằng ngày của Hìn (mỗi dòng một mục tiêu)<textarea required name="goals" rows="4" placeholder="Ví dụ: Đi bộ 20 phút"></textarea></label>':'')+
      '<p class="sub">Số đo này sẽ được giữ làm mốc so sánh vào ngày cuối.</p><button class="btn">Lưu và bắt đầu</button><p role="status"></p></form>';
    $("#setup").onsubmit=async e=>{e.preventDefault();const el=e.currentTarget,f=Object.fromEntries(new FormData(el));el.querySelector("button").disabled=true;
      try {await api("/profile","POST",JSON.stringify({...f,kg:Number(f.kg),height:Number(f.height),goals:(f.goals||"").split(/\r?\n/).map(g=>g.trim()).filter(Boolean)}));await session();}
      catch {el.querySelector('[role=status]').textContent='Chưa lưu được hồ sơ. Kiểm tra kết nối và nhập tối đa 20 mục tiêu, mỗi mục tiêu tối đa 160 ký tự.';el.querySelector("button").disabled=false;}};
  }
  body.insertAdjacentHTML('beforeend','<button class="link" id="other-person">← Chọn lại người dùng</button>');
  $("#other-person").onclick=()=>chooseProfile("");
}
function profileBar() {
  if($(".hero"))drawPixelScene($(".hero"));
  mountShop(app,role);
  app.insertAdjacentHTML("afterbegin",'<div class="profile-strip"><strong>'+esc(baseline.name)+'</strong><span>'+baseline.height+' cm · '+baseline.kg+' kg ban đầu</span><button class="link" id="finish">Tổng kết ngày 76</button><button class="link" id="switch-person">Đổi hồ sơ</button></div>');
  $("#switch-person").onclick=()=>chooseProfile("");
  $("#finish").onclick=finalDay;
  $(".profile-strip").insertAdjacentHTML("beforeend",'<button class="link" id="notify-settings">Thông báo</button>');
  $("#notify-settings").onclick=()=>{open("");mountNotifications(modal);};
  if(page()==="home"){
    $(".profile-strip").insertAdjacentHTML("afterend",'<aside class="pep-note"><span aria-hidden="true">✦</span><p></p><button type="button" aria-label="Đổi lời cổ vũ" title="Đổi câu">↻</button></aside>');
    const note=$(".pep-note");
    note.querySelector("button").onclick=()=>refreshPep(note);
    refreshPep(note);
  }
}
let previousPep="";
async function refreshPep(note){
  const now=new Date();
  const i=(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())-Date.UTC(2026,11,15))/86400000;
  const total=role==="cin"?defaults.length:baseline.goals.length;
  const own=Array.from({length:total},(_,j)=>day(i).tasks?.[j]?.done===true).filter(Boolean).length;
  const button=note.querySelector("button");button.disabled=true;
  let peer=null;
  if(i>=0 && i<76){
    try{
      const res=await fetch("/api/shared/progress?day="+i+"&profile="+(role==="cin"?"hin":"cin"),{signal:AbortSignal.timeout(4000)});
      if(res.ok)peer=await res.json();
    }catch{}
  }
  if(!note.isConnected)return;
  const choices=pepLines(role,i,own,total,peer).filter(line=>line!==previousPep);
  previousPep=choices[Math.floor(Math.random()*choices.length)];
  note.querySelector("p").textContent=previousPep;button.disabled=false;
}
async function finalDay(){
  await queue;
  const snapshot=(await api("/session")).final;
  const last=day(75).log||{};
  form('Tổng kết ngày 28/02/2027','<p>'+esc(baseline.name)+' · Ban đầu: '+baseline.height+' cm, '+baseline.kg+' kg</p>'+
    (snapshot?'<p>Đã sao lưu ngày cuối · '+esc(snapshot.updated)+' UTC</p><button type="button" class="link" id="download-final">Tải bản sao cuối kỳ ↓</button>':'')+
    field('Chiều cao cuối kỳ (cm)','height',last.height,'number','required min="1" max="300" step="0.1"')+
    field('Cân nặng cuối kỳ (kg)','kg',last.kg,'number','required min="1" max="500" step="0.1"')+
    '<p class="sub">Khi lưu, hệ thống sao lưu hồ sơ ban đầu và nhật ký 76 ngày vào hồ sơ chung.</p>',
    async f=>{await queue; const value={...day(75).log,...f};await api('/entry','POST',JSON.stringify({i:75,key:'log',value}));await session();});
  if(snapshot) $("#download-final").onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="project-76-"+role+"-tong-ket.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
}
function hinPage(){
  const p=page(), goals=baseline.goals;
  $("nav").innerHTML=navs.map(([k,t,ic])=>'<a href="#'+k+'" class="'+(p===k?'active':'')+'">'+icon(ic)+t+'</a>').join('');
  $("#account").innerHTML=icon("user-round")+" Đổi người";
  const done=i=>goals.filter((_,j)=>day(i).tasks?.[j]?.done).length;
  app.innerHTML='<div class="page"><div class="eyebrow">PROJECT 76 · HÌN</div><h1>'+esc(p==='home'?'Hành trình của '+baseline.name:navs.find(n=>n[0]===p)[1])+'</h1></div>';
  if(p==='calendar'){
    app.insertAdjacentHTML('beforeend','<div class="grid">'+days.map(i=>'<button data-hday="'+i+'" class="tile '+(done(i)===goals.length?'green':done(i)?'yellow':i<raw?'red':'gray')+'">'+date(i)+'</button>').join('')+'</div>');
    app.querySelectorAll('[data-hday]').forEach(b=>b.onclick=()=>{selected=+b.dataset.hday;location.hash='tasks'}); 
  } else if(p==='reports'){
    app.insertAdjacentHTML('beforeend','<section class="panel"><h2>Mục tiêu của Hìn</h2>'+goals.map((g,j)=>'<p>'+esc(g)+' · '+days.filter(i=>day(i).tasks?.[j]?.done).length+'/76 ngày</p>').join('')+
      '<h3>Cân nặng đã ghi nhận</h3><p>Ban đầu · '+baseline.kg+' kg</p>'+days.filter(i=>day(i).log?.kg).map(i=>'<p>'+date(i)+' · '+esc(day(i).log.kg)+' kg</p>').join('')+'</section>');
  } else {
    if(p==='home')selected=today;
    app.insertAdjacentHTML('beforeend','<section class="panel"><div class="section"><h2>Mục tiêu của Hìn</h2><select id="hin-date">'+days.map(i=>'<option value="'+i+'" '+(i===selected?'selected':'')+'>'+date(i)+'</option>').join('')+'</select></div>'+
      goals.map((g,j)=>'<label class="task"><input type="checkbox" data-hgoal="'+j+'" '+(day(selected).tasks?.[j]?.done?'checked':'')+'>'+esc(g)+'</label>').join('')+
      '<button class="btn" id="hin-weight">Ghi cân nặng</button><button class="btn" id="hin-photo">Nhật ký ảnh</button></section>');
    $("#hin-date").onchange=e=>{selected=+e.target.value;if(p==='home')location.hash='tasks';else render();};
    app.querySelectorAll('[data-hgoal]').forEach(c=>c.onchange=()=>{save(selected,'tasks',{...day(selected).tasks,[c.dataset.hgoal]:{done:c.checked}},coinOrigin(c,c.dataset.hgoal));render();});
    $("#hin-photo").onclick=()=>gymJournal(selected);
    $("#hin-weight").onclick=()=>form('Cân nặng ngày '+date(selected),field('Cân nặng (kg)','kg',day(selected).log?.kg,'number','required min="1" max="500" step="0.1"'),f=>save(selected,'log',{...day(selected).log,...f}));
  }
  profileBar();
}
function open(html) {
  modal.innerHTML = html;
  if (!dialog.open) dialog.showModal();
}
function field(label, key, value = "", type = "text", attrs = "") {
  return (
    '<label class="field">' +
    label +
    '<input name="' +
    key +
    '" type="' +
    type +
    '" value="' +
    esc(value) +
    '" ' +
    attrs +
    "></label>"
  );
}
function form(title, fields, submit) {
  open(
    "<h2>" +
      title +
      '</h2><form id="entry">' +
      fields +
      '<button class="btn">Lưu</button></form>',
  );
  $("#entry").onsubmit = async (e) => {
    e.preventDefault();
    await submit(Object.fromEntries(new FormData(e.target)));
    dialog.close();
    render();
  };
}
function edit(j) {
  let t = task(selected, j);
  form(
    "Chỉnh sửa nhiệm vụ",
    field("Nhiệm vụ", "name", t.name, "text", "required") +
      field("Thời gian", "time", t.time, "time", j === 5 ? 'min="17:00"' : "") +
      field("Ghi chú", "note", t.note),
    (v) =>
      save(selected, "tasks", { ...day(selected).tasks, [j]: { ...t, ...v } }),
  );
}
const metrics = [
  ["kg", "Cân nặng (kg)", 250],
  ["min", "Thời gian học thực tế (phút)", 1440],
  ["L", "Điểm Nghe", 495],
  ["R", "Điểm Đọc", 495],
  ["S", "Điểm Nói", 200],
  ["W", "Điểm Viết", 200],
];
async function resizePhoto(file) {
  const bmp = await createImageBitmap(file);
  try {
    const c = document.createElement("canvas");
    const scale = Math.min(1, 800 / bmp.width, 800 / bmp.height);
    c.width = Math.max(1, Math.round(bmp.width * scale));
    c.height = Math.max(1, Math.round(bmp.height * scale));
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.72);
  } finally { bmp.close(); }
}
function gymJournal(i) {
  const log = day(i).log || {};
  function source(index) {
    const url = day(index).log?.photo || "";
    return url.startsWith("data:image/jpeg;base64,") || url === "/api/shared/photo/" + index + (role === "hin" ? "?profile=hin" : "") ? url : "";
  }
  const history = days.filter(index => source(index)).reverse();
  open('<h2>Nhật ký ảnh gym</h2><form id="gym-form"><label class="field">Ngày ghi hình<select id="gym-day">' +
    days.map(index => '<option value="' + index + '"' + (index === i ? ' selected' : '') + '>' + date(index) + '</option>').join('') +
    '</select></label><div class="gym-frame"><img id="gym-preview" alt="Ảnh tập gym ngày ' + date(i) + '"' +
    (source(i) ? ' src="' + esc(source(i)) + '"' : ' hidden') + '><span id="gym-empty"' + (source(i) ? ' hidden' : '') + '>' + icon("camera") +
    ' Chưa có ảnh ngày này</span></div><div class="gym-actions"><button type="button" id="take">Chụp ảnh</button><button type="button" id="choose">Chọn từ thư viện</button></div>' +
    '<input type="file" id="camera" accept="image/*" capture="user" hidden><input type="file" id="library" accept="image/*" hidden>' +
    field('Cảm nhận sau buổi tập', 'caption', log.caption || '', 'text', 'maxlength="240"') +
    '<p role="status" id="gym-status">' + 'Ảnh được chia sẻ với mọi người có đường dẫn.' +
    '</p><button class="btn" id="gym-save">' + (source(i) ? 'Cập nhật ngày này' : 'Lưu ảnh') + '</button></form>' +
    (history.length ? '<h3>Những ngày đã ghi lại</h3><div class="gym-history">' + history.map(index =>
      '<button type="button" data-photo-day="' + index + '"><img loading="lazy" alt="" src="' + esc(source(index)) + '"><span>' + date(index) + '</span></button>').join('') + '</div>' : ''));
  let image = source(i), busy = false;
  const form = $("#gym-form"), status = $("#gym-status"), preview = $("#gym-preview");
  function lock(value) {
    busy = value;
    form.querySelectorAll('button,select').forEach(el => el.disabled = value);
  }
  $("#gym-day").onchange = e => gymJournal(Number(e.target.value));
  modal.querySelectorAll('[data-photo-day]').forEach(el => el.onclick = () => { if (!busy) gymJournal(Number(el.dataset.photoDay)); });
  $("#take").onclick = () => $("#camera").click();
  $("#choose").onclick = () => $("#library").click();
  form.querySelectorAll('input[type=file]').forEach(input => input.onchange = async () => {
    if (!input.files.length) return;
    lock(true);
    try {
      image = await resizePhoto(input.files[0]);
      preview.src = image;
      preview.hidden = false;
      form.querySelector('#gym-empty').hidden = true;
      status.textContent = 'Ảnh đã sẵn sàng. Nhấn lưu để ghi lại.';
    } catch { status.textContent = 'Không đọc được ảnh. Hãy chọn ảnh JPEG hoặc PNG.'; }
    finally { lock(false); }
  });
  form.onsubmit = async e => {
    e.preventDefault();
    if (!image || busy) { status.textContent = 'Hãy chụp hoặc chọn một ảnh.'; return; }
    lock(true);
    const value = { ...day(i).log, caption: form.elements.caption.value.trim(), photo: image };
    try {
      { await queue; await api('/entry','POST', JSON.stringify({i,key:'log',value})); }
      const next = {...data, [i]: {...day(i), log:value}};
      data = next;
      gymJournal(i);
      $("#gym-status").textContent = 'Đã đồng bộ ảnh.';
    } catch { status.textContent = 'Chưa lưu được ảnh. Kiểm tra kết nối hoặc dung lượng rồi thử lại.'; lock(false); }
  };
}
function record() {
  let v = day(selected).log || {};
  form(
    "Kết quả ngày " + date(selected),
    metrics
      .map(([k, l, max]) =>
        field(
          l,
          k,
          v[k],
          "number",
          'min="0" max="' + max + '" step="' + (k === "kg" ? "0.1" : "1") + '"',
        ),
      )
      .join("") +
      field("Nhật ký", "note", v.note) +
      field("Ảnh ngoại hình", "pic", "", "file", 'accept="image/*"'),
    async (f) => {
      let photo = v.photo;
      if (f.pic.size) {
        photo = await resizePhoto(f.pic);
      }
      delete f.pic;
      save(selected, "log", { ...v, ...f, photo });
    },
  );
}
function report() {
  const logs = days.filter((i) => day(i).log),
    chart = (title, values, max) =>
      '<section class="panel"><h3>' +
      title +
      "</h3>" +
      (values.length ? "" : '<p class="sub">Chưa có kết quả ghi nhận.</p>') +
      '<div class="chart">' +
      values
        .map(
          ([l, v]) =>
            '<i title="' +
            esc(l) +
            ": " +
            v +
            '" style="height:' +
            (100 * v) / max +
            '%"></i>',
        )
        .join("") +
      "</div></section>";
  app.innerHTML =
    '<div class="page"><h1>Báo cáo hành trình</h1></div><div class="stats">' +
    stat(
      "Buổi tập gym",
      days.filter((i) => task(i, 4).done && muscle(i) !== "Phục hồi").length,
      "buổi",
      "Theo lịch tập",
      "dumbbell",
    ) +
    stat(
      "Học tiếng Anh",
      logs.reduce((s, i) => s + Number(day(i).log.min), 0),
      "phút",
      "Thời gian ghi nhận",
      "book-open",
    ) +
    stat(
      "Duy trì skincare",
      pct(
        days.reduce(
          (s, i) => s + Number(task(i, 1).done) + Number(task(i, 6).done),
          0,
        ) / 152,
      ) + "%",
      "",
      "Trên toàn hành trình",
      "sparkles",
    ) +
    stat("Chuỗi kỷ luật", streak(), "ngày", "Liên tiếp", "flame") +
    "</div><p>Hoàn thành toàn hành trình: " +
    pct(total() / 608) +
    "%</p>" +
    chart(
      "Kỷ luật theo ngày",
      days.map((i) => [date(i), pct(count(i) / 8)]),
      100,
    ) +
    chart(
      "So sánh theo tuần",
      days
        .filter((i) => i % 7 === 0)
        .map((i) => [
          "Tuần " + (i / 7 + 1),
          pct(
            days.slice(i, i + 7).reduce((s, j) => s + count(j), 0) /
              (8 * Math.min(7, 76 - i)),
          ),
        ]),
      100,
    ) +
    '<h2 style="margin:24px 0">Kết quả thực tế</h2>' +
    metrics
      .filter((m) => m[0] !== "min")
      .map(([k, l, max]) =>
        chart(
          l,
          logs
            .filter((i) => day(i).log[k])
            .map((i) => [date(i), +day(i).log[k]]),
          max,
        ),
      )
      .join("") +
    "<h2>Nhật ký ngoại hình</h2>" +
    logs
      .map(
        (i) =>
          "<p>" +
          date(i) +
          " · " +
          esc(day(i).log.note) +
          "</p>" +
          (day(i).log.photo?.startsWith("data:image/jpeg;base64,") ||
          day(i).log.photo === "/api/shared/photo/" + i
            ? '<img width="160" src="' + esc(day(i).log.photo) + '">'
            : ""),
      )
      .join("") +
    '<button class="btn" id="excel">Xuất Excel</button><button class="btn" id="backup">Sao lưu JSON</button>';
  $("#backup").onclick = async () => {
    let snapshot = structuredClone(data);
    for (let d of Object.values(snapshot)) {
      if (d.log?.photo?.startsWith("/api/shared/photo/")) {
        let r = await fetch(d.log.photo);
        if (!r.ok) {
          alert("Không tải được ảnh để sao lưu.");
          return;
        }
        let bytes = new Uint8Array(await r.arrayBuffer());
        d.log.photo =
          "data:image/jpeg;base64," +
          btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
      }
    }
    let a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify({baseline, final: (await api("/session")).final, days:snapshot})]));
    a.download = "project76.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $("#excel").onclick = async () => {
    let x = await import("xlsx"),
      b = x.utils.book_new();
    x.utils.book_append_sheet(
      b,
      x.utils.json_to_sheet(
        days.map((i) =>
          Object.fromEntries([
            ["Ngày", date(i)],
            ["Hoàn thành (%)", pct(count(i) / 8)],
            ...defaults.map((d, j) => [
              task(i, j).name,
              task(i, j).done ? "Xong" : "",
            ]),
            ...metrics.map(([k, l]) => [l, day(i).log?.[k] || ""]),
            ["Nhật ký", day(i).log?.note || ""],
          ]),
        ),
      ),
      "Hành trình",
    );
    x.writeFile(b, "PROJECT-76.xlsx");
  };
}
$("#account").onclick = () => chooseProfile("");
async function session() {
  try {
    let s = await api("/session");
    loadError = false;
    data = s.data;
    baseline = s.baseline;
    finalCopy = s.final;
  } catch { loadError=true; data={}; baseline=null; finalCopy=null; }
  loading=false;
  render();
}
window.onhashchange = () => {
  render();
  window.scrollTo(0, 0);
};
render();
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js");
