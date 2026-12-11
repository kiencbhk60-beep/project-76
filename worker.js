import {notifyCompletion,pushSettings} from "./push.js";
import {gameState} from "./game.js";
const json = (v, status = 200, headers = {}) =>
  Response.json(v, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
const hex = (b) =>
  Array.from(new Uint8Array(b), (n) => n.toString(16).padStart(2, "0")).join(
    "",
  );
async function hash(password, salt) {
  const enc = new TextEncoder(),
    k = await crypto.subtle.importKey(
      "raw",
      enc.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: enc.encode(salt),
        iterations: 100000,
      },
      k,
      256,
    ),
  );
}
export default {
  async scheduled(event,env,ctx) {
    ctx.waitUntil(gameState(env,"cin"));
  },
  async fetch(req, env, ctx) {
    const u = new URL(req.url),
      shared = u.pathname.startsWith("/api/shared/"),
      p = shared ? "/api/" + u.pathname.slice("/api/shared/".length) : u.pathname,
      db = env.DB;
    if (!p.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (shared && !["/api/session","/api/profile","/api/entry","/api/progress","/api/game"].includes(p) && !/^\/api\/photo\/(?:[0-9]|[1-6][0-9]|7[0-5])$/.test(p)) return json({},404);
    if (
      req.method === "POST" &&
      req.headers.get("Origin") &&
      req.headers.get("Origin") !== u.origin
    )
      return json({}, 403);
    const cookie =
        req.headers.get("Cookie")?.match(/(?:^|; )p76=([a-f0-9-]+)/)?.[1] || "",
      flags =
        "; HttpOnly; SameSite=Strict; Path=/" +
        (u.protocol === "https:" ? "; Secure" : "");
    try {
      if (p === "/api/push") return await pushSettings(req,env);
      if (
        req.method === "POST" &&
        ["/api/login", "/api/register"].includes(p)
      ) {
        const f = await req.json(),
          email = String(f.email).trim().toLowerCase();
        if (
          !/^\S+@\S+\.\S+$/.test(email) ||
          email.length > 254 ||
          typeof f.password !== "string" ||
          f.password.length < 10 ||
          f.password.length > 256
        )
          return json({}, 400);
        let row = await db
          .prepare("SELECT * FROM users WHERE email=?")
          .bind(email)
          .first();
        if (p.endsWith("register")) {
          if (row) return json({}, 409);
          let salt = crypto.randomUUID();
          await db
            .prepare("INSERT INTO users VALUES(?,?,?)")
            .bind(email, salt, await hash(f.password, salt))
            .run();
        } else if (!row || row.hash !== (await hash(f.password, row.salt)))
          return json({}, 401);
        let token = crypto.randomUUID() + crypto.randomUUID();
        await db
          .prepare("INSERT INTO sessions VALUES(?,?,?)")
          .bind(token, email, Date.now() + 2592000000)
          .run();
        return json({}, 200, {
          "Set-Cookie": "p76=" + token + flags + "; Max-Age=2592000",
        });
      }
      let session = shared ? {email:"PUBLIC JOURNEY"} : await db
        .prepare("SELECT email FROM sessions WHERE token=? AND expires>?")
        .bind(cookie, Date.now())
        .first();
      if (!session) return json({}, 401);
      const role = u.searchParams.get("profile") || "cin";
      if (!["cin","hin"].includes(role)) return json({},400);
      const email = role === "hin" ? "HIN " + session.email : session.email;
      if(shared && p==="/api/game"){
        try{return json(await gameState(env,role,req.method==="POST"?await req.json():null));}
        catch(error){return json({error:error.message},400);}
      }
      if (shared && p === "/api/progress") {
        const index=u.searchParams.get("day");
        if (!/^(?:[0-9]|[1-6][0-9]|7[0-5])$/.test(index)) return json({},400);
        const row=await db.prepare("SELECT baseline,(SELECT value FROM entries WHERE email=owner AND day=? AND kind='tasks') AS tasks FROM profiles WHERE owner=?").bind(Number(index),email).first();
        if (!row) return json(null);
        const total=role==="cin"?8:JSON.parse(row.baseline).goals.length;
        const tasks=JSON.parse(row.tasks)||{};
        return json({total,done:Array.from({length:total},(_,i)=>tasks[i]?.done===true).filter(Boolean).length});
      }
      if (p === "/api/profile" && req.method === "POST") {
        const f = await req.json();
        if (typeof f.name !== "string" || !f.name.trim() || f.name.length > 80 ||
            !Number.isFinite(f.height) || f.height <= 0 || f.height > 300 ||
            !Number.isFinite(f.kg) || f.kg <= 0 || f.kg > 500 ||
            !Array.isArray(f.goals) || f.goals.length > 20 || (role === "hin" && !f.goals.length) ||
            f.goals.some(g => typeof g !== "string" || !g.trim() || g.length > 160)) return json({},400);
        const baseline = {name:f.name.trim(),height:f.height,kg:f.kg,goals:f.goals,created:new Date().toISOString()};
        const result = await db.prepare("INSERT OR IGNORE INTO profiles(owner,baseline) VALUES(?,?)").bind(email,JSON.stringify(baseline)).run();
        return result.meta.changes ? json(baseline) : json({},409);
      }
      if (p === "/api/logout" && req.method === "POST") {
        await db
          .prepare("DELETE FROM sessions WHERE token=?")
          .bind(cookie)
          .run();
        return json({}, 200, { "Set-Cookie": "p76=" + flags + "; Max-Age=0" });
      }
      if (p === "/api/session") {
        let rows = await db
            .prepare("SELECT * FROM entries WHERE email=?")
            .bind(email)
            .all(),
          data = {};
        for (let r of rows.results) {
          data[r.day] ??= {};
          data[r.day][r.kind] = JSON.parse(r.value);
        }
        const profile = await db.prepare("SELECT baseline,final FROM profiles WHERE owner=?").bind(email).first();
        return json({ email:session.email, data, baseline:profile && JSON.parse(profile.baseline), final:profile && JSON.parse(profile.final) });
      }
      if (p === "/api/entry" && req.method === "POST") {
        let { i, key, value } = await req.json();
        if (
          !Number.isInteger(i) ||
          i < 0 ||
          i > 75 ||
          !["tasks", "log"].includes(key) ||
          !value ||
          typeof value !== "object"
        )
          return json({}, 400);
        if (
          key === "log" &&
          value.photo?.startsWith("data:image/jpeg;base64,")
        ) {
          const bytes = Uint8Array.from(atob(value.photo.slice(23)), (c) =>
            c.charCodeAt(0),
          );
          if (bytes.length > 700000) return json({}, 413);
          await env.PHOTOS.put(email + "/" + i, bytes);
          value.photo = (shared ? "/api/shared/photo/" : "/api/photo/") + i + (role === "hin" ? "?profile=hin" : "");
        }
        if (JSON.stringify(value).length > 20000) return json({}, 413);
        if(shared && key==="tasks")await gameState(env,role);
        const write = db
          .prepare(
            "INSERT INTO entries VALUES(?,?,?,?) ON CONFLICT(email,day,kind) DO UPDATE SET value=excluded.value",
          )
          .bind(email, i, key, JSON.stringify(value));
        if (i === 75) {
          await db.batch([write,db.prepare("UPDATE profiles SET final=json_object('baseline',json(baseline),'updated',CURRENT_TIMESTAMP,'entries',json((SELECT json_group_array(json_object('day',day,'kind',kind,'value',json(value))) FROM entries WHERE email=?))) WHERE owner=?").bind(email,email)]);
        } else await write.run();
        const rewards=shared && key==="tasks" ? (await gameState(env,role)).rewardedTasks : [];
        if (shared && key === "tasks") ctx.waitUntil(notifyCompletion(env,role,i,value));
        return json({rewardedTasks:rewards});
      }
      if (/^\/api\/photo\/\d+$/.test(p)) {
        let obj = await env.PHOTOS.get(email + "/" + p.split("/").pop());
        return obj
          ? new Response(obj.body, {
              headers: {
                "Content-Type": "image/jpeg",
                "Cache-Control": "private,no-store",
              },
            })
          : json({}, 404);
      }
      return json({}, 404);
    } catch {
      return json({}, 400);
    }
  },
};
