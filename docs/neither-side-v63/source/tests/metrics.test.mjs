import assert from 'node:assert/strict';
import {test} from 'node:test';
import { readFileSync } from 'node:fs';
import {runInNewContext} from 'node:vm';
import {metrics} from '../worker/metrics.mjs';
const origin = 'https://neither.example';
const endpoint = origin + '/api/gallery-interaction';
test('the write-only receiver accepts allowlisted counters and respects opt-outs', async () => {
  const writes=[];
  const env={GALLERY_METRICS:{prepare:sql=>({bind:(...values)=>({run:async()=>writes.push({sql,values})})})}};
  const post=(body, headers={})=>metrics(new Request(endpoint,{method:'POST',body,headers:{origin,'content-type':'application/json',...headers}}),env);
  assert.equal((await post('["gallery","inquiry","human"]')).status,204);
  assert.equal((await post('["gallery","instagram","human"]')).status,204);
  assert.deepEqual(writes[0].values.slice(1),['gallery','inquiry','human']);
  assert.match(writes[0].sql,/taps=taps\+1/);
  assert.equal((await post('["machine","offer","dont"]',{'sec-gpc':'1'})).status,204);
  assert.equal((await post('["gallery","inquiry","human"]',{origin:'https://unrelated.example'})).status,403);
  assert.equal((await post('["gallery","other","human"]')).status,400);
  assert.equal((await post('["gallery","like","human","visitor@example.com"]')).status,400);
  assert.equal((await post('x'.repeat(129))).status,413);
  assert.equal((await metrics(new Request(endpoint),env)).status,405);
  assert.equal((await metrics(new Request(origin+'/'),env)),null);
  assert.equal(writes.length,2);
});
test('real activations are classified before state changes and honor browser privacy settings',()=>{
  const source=readFileSync(new URL('../public/interaction-metrics.js',import.meta.url),'utf8');
  const requests=[];
  let listener;
  class Element {
    id='like'; dataset={}; disabled=false; hidden=false;
    closest(){return this;}
    getAttribute(){return this.pressed;}
  }
  const window={};
  const navigator={};
  runInNewContext(source,{window,navigator,Element,document:{addEventListener:(n,fn,opts)=>{assert.equal(opts.capture,true);listener=fn;}},fetch:(...v)=>{requests.push(v);return Promise.resolve();}});
  window.installGalleryMetrics({page:'gallery',buttons:{like:'like'},work:()=>'morality'});
  const target=new Element();
  listener({isTrusted:false,target});
  listener({isTrusted:true,target});
  target.pressed='true';
  listener({isTrusted:true,target});
  assert.deepEqual(requests.map(([,opts])=>[JSON.parse(opts.body),opts.credentials,opts.referrerPolicy]),[
    [['gallery','like','morality'],'omit','no-referrer'],
    [['gallery','unlike','morality'],'omit','no-referrer'],
  ]);
  listener=null;
  navigator.globalPrivacyControl=true;
  window.installGalleryMetrics({page:'gallery',buttons:{},work:()=>'-'});
  assert.equal(listener,null);
});

test('both approved hosts write to the same counters without credentials', async () => {
  const hosted = 'https://bright-cliff-cn26.here.now';
  const writes = [];
  const env = {GALLERY_METRICS:{prepare:() => ({bind:(...values) => ({run:async () => writes.push(values)})})}};
  const reply = await metrics(new Request(endpoint,{method:'OPTIONS',headers:{
    origin:hosted,'access-control-request-method':'POST','access-control-request-headers':'content-type',
  }}),env);
  assert.equal(reply.status,204);
  assert.equal(reply.headers.get('access-control-allow-origin'),hosted);
  assert.equal(reply.headers.get('access-control-allow-methods'),'POST');
  assert.equal(reply.headers.get('access-control-allow-credentials'),null);
  const post=(from, extra={})=>metrics(new Request(endpoint,{method:'POST',body:'["gallery","close","-"]',headers:{
    origin:from,'content-type':'application/json',...extra,
  }}),env);
  assert.equal((await post(origin)).status,204);
  assert.equal((await post(hosted,{'sec-fetch-site':'cross-site'})).status,204);
  assert.equal((await post(hosted,{'sec-fetch-site':'cross-site','sec-gpc':'1'})).status,204);
  const rejected=await post('https://another.here.now',{'sec-fetch-site':'cross-site'});
  assert.equal(rejected.status,403);
  assert.equal(rejected.headers.get('access-control-allow-origin'),null);
  assert.deepEqual(writes.map(row=>row.slice(1)),[['gallery','close','-'],['gallery','close','-']]);
});
