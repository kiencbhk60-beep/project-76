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
  user = "",
  data = JSON.parse(localStorage.getItem("p76") || "{}"),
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
function save(i, key, value) {
  data[i] ??= {};
  data[i][key] = value;
  if (!user) {
    try {
      localStorage.setItem("p76", JSON.stringify(data));
    } catch {
      alert(
        "Bộ nhớ thiết bị đã đầy. Hãy sao lưu dữ liệu trước khi đóng trang.",
      );
    }
  }
  if (user) {
    const body = JSON.stringify({ i, key, value });
    queue = queue
      .then(() => api("/entry", "POST", body))
      .catch(() =>
        alert("Đồng bộ thất bại. Hãy kiểm tra kết nối và lưu lại trước khi đóng trang."),
      );
  }
}
async function api(path, method = "GET", body) {
  let r = await fetch("/api" + path, {
    method,
    body,
    headers: { "Content-Type": "application/json" },
  });
  if (!r.ok || !r.headers.get("content-type")?.includes("json"))
    throw Error("Không thể kết nối tài khoản.");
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
        esc(t.name) +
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
  $("#account").innerHTML =
    icon("user-round") +
    "<span>" +
    (user ? "Cá nhân" : "Tài khoản") +
    "</span>";
  if (p === "home") {
    selected = today;
    app.innerHTML =
      '<section class="hero"><div><div class="eyebrow">Hành trình 76 ngày</div><h1>PROJECT 76</h1><div class="slogan">DON’T PROMISE. PROVE IT.</div><div class="date">' +
      icon("calendar-days") +
      '15.12.2026 <span>—</span> 28.02.2027</div></div><div class="stamp">' +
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
        });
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
        let bmp = await createImageBitmap(f.pic),
          c = document.createElement("canvas"),
          scale = Math.min(1, 640 / bmp.width, 640 / bmp.height);
        c.width = bmp.width * scale;
        c.height = bmp.height * scale;
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
        photo = c.toDataURL("image/jpeg", 0.65);
      }
      delete f.pic;
      save(selected, "log", { ...f, photo });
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
          day(i).log.photo === "/api/photo/" + i
            ? '<img width="160" src="' + esc(day(i).log.photo) + '">'
            : ""),
      )
      .join("") +
    '<button class="btn" id="excel">Xuất Excel</button><button class="btn" id="backup">Sao lưu JSON</button>';
  $("#backup").onclick = async () => {
    let snapshot = structuredClone(data);
    for (let d of Object.values(snapshot)) {
      if (d.log?.photo?.startsWith("/api/photo/")) {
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
    a.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot)]));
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
$("#account").onclick = () => {
  open(
    user
      ? "<h2>Tài khoản</h2><p>" +
          esc(user) +
          '</p><button class="btn" id="logout">Đăng xuất</button>'
      : '<h2>Tài khoản cá nhân</h2><form id="auth">' +
          field("Email", "email", "", "email", "required") +
          field(
            "Mật khẩu",
            "password",
            "",
            "password",
            'minlength="10" required',
          ) +
          '<button class="btn" value="login">Đăng nhập</button><button class="btn" value="register">Đăng ký</button><p id="msg"></p></form>',
  );
  if ($("#logout"))
    $("#logout").onclick = async () => {
      await queue;
      await api("/logout", "POST");
      location.reload();
    };
  if ($("#auth"))
    $("#auth").onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api(
          "/" + e.submitter.value,
          "POST",
          JSON.stringify(Object.fromEntries(new FormData(e.target))),
        );
        await session();
        dialog.close();
      } catch {
        $("#msg").textContent =
          "Đăng nhập hoặc đăng ký thất bại. Kiểm tra thông tin và kết nối máy chủ.";
      }
    };
};
async function session() {
  try {
    let s = await api("/session");
    user = s.email;
    data = s.data;
    render();
  } catch {}
}
window.onhashchange = () => {
  render();
  window.scrollTo(0, 0);
};
render();
session();
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js");
