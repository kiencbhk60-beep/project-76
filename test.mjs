import test from 'node:test';
import assert from 'node:assert/strict';
const base=process.env.TEST_ORIGIN||'http://127.0.0.1:8787';
test('Cloudflare local: authentication, persistent checklist and private photo',async()=>{
const email=crypto.randomUUID()+'@example.invalid',password=crypto.randomUUID();
let cookie='';
async function post(path,body){return fetch(base+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie},body:JSON.stringify(body)})}
let r=await post('register',{email,password});assert.equal(r.status,200);
cookie=r.headers.get('set-cookie').split(';')[0];
assert.equal((await post('entry',{i:75,key:'tasks',value:{2:{done:true}}})).status,200);
assert.equal((await post('entry',{i:76,key:'tasks',value:{}})).status,400);
assert.equal((await post('entry',{i:75,key:'log',value:{photo:'data:image/jpeg;base64,/9j/2Q=='}})).status,200);
assert.equal((await fetch(base+'/api/photo/75')).status,401);
assert.equal((await fetch(base+'/api/photo/75',{headers:{Cookie:cookie}})).status,200);
await post('logout',{});assert.equal((await fetch(base+'/api/session',{headers:{Cookie:cookie}})).status,401);
r=await post('login',{email,password});assert.equal(r.status,200);
cookie=r.headers.get('set-cookie').split(';')[0];const state=await (await fetch(base+'/api/session',{headers:{Cookie:cookie}})).json();
assert.equal(state.data[75].tasks[2].done,true);assert.equal(state.data[75].log.photo,'/api/photo/75');
});
