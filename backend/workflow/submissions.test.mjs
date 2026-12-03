import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('optional approval, unique binding, latest revision, immutable snapshots and submission retries', async () => {
  const directory=mkdtempSync(join(tmpdir(),'workflow-submissions-'));
  const service=spawn(process.execPath,['backend/workflow/server.mjs'],{env:{...process.env,WORKFLOW_LEGACY_ENGINE:'1',WORKFLOW_PORT:'14348',WORKFLOW_DB:join(directory,'test.sqlite')},stdio:'pipe'});
  await new Promise((resolve,reject)=>{service.stdout.once('data',resolve);service.once('error',reject);});
  async function call(path,method='GET',body,status=200){const response=await fetch(`http://127.0.0.1:14348/api/workflow/${path}`,{method,headers:{Authorization:'Bearer mock-token-test','Content-Type':'application/json'},body:body&&JSON.stringify(body)});const data=await response.json();assert.equal(response.status,status,JSON.stringify(data));return data;}
  const binding={platformCode:'opendata',formCode:'task-center'};
  const submit=(requestId)=>({requestId,...binding,context:{formData:{name:requestId,priority:'high',description:''}}});
  const node=id=>({id,kind:'execute',assignment:{mode:'members',ids:['u-admin']},approval:'any'});
  try {
    const direct=await call('submissions','POST',submit('no-workflow'));
    assert.equal(direct.status,'completed');assert.equal(direct.approvalResult,'approved');assert.equal(direct.approvalRequired,false);assert.equal(direct.instance,undefined);
    let definition=await call('definitions','POST',{name:'Task approval',type:'normal',description:'',...binding});
    const disabled=await call('submissions','POST',submit('disabled-workflow'));assert.equal(disabled.status,'completed');
    definition=await call(`definitions/${definition.id}`,'PUT',{...definition,nodes:[node('first')]});
    definition=await call(`definitions/${definition.id}/status`,'PUT',{revision:definition.revision,enabled:true});
    const first=await call('submissions','POST',submit('configured'));
    assert.equal(first.approvalRequired,true);assert.equal(first.status,'running');assert.equal(first.instance.definition.revision,definition.revision);
    assert.deepEqual(await call('submissions','POST',submit('configured')),first);
    assert.equal((await call('submissions','POST',{...submit('configured'),context:{formData:{name:'Changed'}}},422)).code,'conflict');
    // A retry after configuration changes retains the original no-approval decision.
    assert.deepEqual(await call('submissions','POST',submit('no-workflow')),direct);
    let second=await call('definitions','POST',{name:'Duplicate approval',type:'normal',description:'',...binding});
    second=await call(`definitions/${second.id}`,'PUT',{...second,nodes:[node('duplicate')]});
    assert.equal((await call(`definitions/${second.id}/status`,'PUT',{revision:second.revision,enabled:true},422)).code,'bindingConflict');
    definition=await call(`definitions/${definition.id}/status`,'PUT',{revision:definition.revision,enabled:false});
    definition=await call(`definitions/${definition.id}`,'PUT',{...definition,nodes:[node('latest')]});
    definition=await call(`definitions/${definition.id}/status`,'PUT',{revision:definition.revision,enabled:true});
    const latest=await call('submissions','POST',submit('latest'));
    assert.equal(latest.instance.definition.nodes[0].id,'latest');
    assert.ok(latest.instance.definition.revision>first.instance.definition.revision);
    const state=await call('bootstrap');assert.equal(state.instances.length,2);
    assert.equal(state.instances.find(i=>i.id===first.instance.id).definition.nodes[0].id,'first');
  } finally {await new Promise(resolve=>{service.once('exit',resolve);service.kill('SIGTERM');});rmSync(directory,{recursive:true,force:true});}
});
