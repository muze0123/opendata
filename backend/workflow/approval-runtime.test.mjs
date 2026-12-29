import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('service tenant isolation, assignment permissions, transfer, copy reads and durable idempotency', async () => {
 const directory=mkdtempSync(join(tmpdir(),'workflow-runtime-'));
 let server;
 const launch=async()=>{
  server=spawn(process.execPath,['backend/workflow/server.mjs'],{env:{...process.env,WARMFLOW_URL:'',WORKFLOW_LEGACY_ENGINE:'1',WORKFLOW_SERVICE_TOKEN:'runtime-test-secret',WORKFLOW_PORT:'14358',WORKFLOW_DB:join(directory,'runtime.sqlite')},stdio:'pipe'});
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(new Error(`Service exited ${code}`)));});
 };
 const stop=()=>new Promise(resolve=>{server.once('exit',resolve);server.kill('SIGTERM');});
 async function call(path,method='GET',body,{actor='a',tenant='T1',mock=false,status=200,headers={}}={}){
  const response=await fetch(`http://127.0.0.1:14358/api/workflow/${path}`,{method,headers:{Authorization:mock?'Bearer mock-token-test':'Bearer runtime-test-secret','Content-Type':'application/json',...(!mock?{'X-Workflow-Actor':actor,'X-Workflow-Tenant':tenant}:{}),...headers},body:body&&JSON.stringify(body)});
  const result=await response.json();assert.equal(response.status,status,JSON.stringify(result));return result;
 }
 const assignment=ids=>({mode:'members',ids});
 try {
  await launch();
  let definition=await call('definitions','POST',{name:'HMG审批运行时',type:'normal',description:'',platformCode:'hmg',formCode:'task-fill-template'},{mock:true});
  definition=await call(`definitions/${definition.id}`,'PUT',{...definition,nodes:[
   {id:'execute',kind:'execute',approval:'all',assignment:assignment(['a','b'])},
   {id:'copy',kind:'cc',assignment:assignment(['c','d'])},
   {id:'review',kind:'review',approval:'all',assignment:assignment(['a','b'])},
  ]},{mock:true});
  definition=await call(`definitions/${definition.id}/status`,'PUT',{revision:definition.revision,enabled:true},{mock:true});
  await call('bootstrap','GET',undefined,{status:403});
  await call('bootstrap','GET',undefined,{mock:true,status:401,headers:{'X-Workflow-Actor':'a','X-Workflow-Tenant':'T1'}});
  const submission={requestId:'submit-1',platformCode:'hmg',formCode:'task-fill-template',context:{}};
  let receipt=await call('submissions','POST',submission);
  let instance=receipt.instance;
  assert.equal(instance.revision,0);
  await call(`instances/${instance.id}`,'GET',undefined,{tenant:'T2',status:404});
  const other=await call('submissions','POST',submission,{tenant:'T2'});
  assert.notEqual(other.instance.id,instance.id);
  let action={revision:instance.revision,taskId:instance.tasks[0].id,action:'submit',requestId:'execute-a'};
  instance=await call(`instances/${instance.id}/action`,'POST',action);
  assert.equal(instance.tasks.length,1);assert.equal(instance.tasks[0].status,'pending');
  assert.deepEqual(await call(`instances/${instance.id}/action`,'POST',action),instance);
  await call(`instances/${instance.id}/action`,'POST',{...action,comment:'changed'},{status:422});
  await call(`instances/${instance.id}/action`,'POST',{...action,revision:instance.revision,requestId:'wrong-user'},{actor:'c',status:403});
  instance=await call(`instances/${instance.id}/action`,'POST',{revision:instance.revision,taskId:instance.tasks[0].id,action:'submit',requestId:'execute-b'},{actor:'b'});
  assert.equal(instance.copies.length,1);
  let task=instance.tasks.at(-1);
  instance=await call(`instances/${instance.id}/action`,'POST',{revision:instance.revision,taskId:task.id,action:'approve',requestId:'review-a'});
  instance=await call(`instances/${instance.id}/action`,'POST',{revision:instance.revision,taskId:task.id,action:'transfer',target:'e',comment:'转法规负责人',requestId:'transfer-b'},{actor:'b'});
  assert.equal(instance.tasks.at(-1).transfers[0].to,'e');
  await call(`instances/${instance.id}/action`,'POST',{revision:instance.revision,taskId:task.id,action:'approve'},{actor:'b',status:403});
  instance=await call(`instances/${instance.id}/action`,'POST',{revision:instance.revision,taskId:task.id,action:'approve',requestId:'review-e'},{actor:'e'});
  assert.equal(instance.status,'completed');
  const read={revision:instance.revision,nodeId:'copy',requestId:'copy-read'};
  instance=await call(`instances/${instance.id}/read`,'POST',read,{actor:'c'});
  assert.equal(instance.copies[0].reads.length,1);
  await call(`instances/${instance.id}/read`,'POST',{revision:instance.revision,nodeId:'copy'},{actor:'a',status:403});
  await stop();await launch();
  assert.deepEqual(await call(`instances/${instance.id}`),instance);
  assert.deepEqual(await call(`instances/${instance.id}/read`,'POST',read,{actor:'c'}),instance);
 } finally {if(server?.exitCode===null)await stop();rmSync(directory,{recursive:true,force:true});}
});
