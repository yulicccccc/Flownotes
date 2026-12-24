import test from 'node:test';
import assert from 'node:assert/strict';
import {onRequestPost} from '../functions/api/sync.js';

function bundle(ids, updatedAtMs = 1) {
    return {updatedAtMs, mapsManifest:[{id:'a'},{id:'b'}],allMapsData:{
        a:{nodes:ids.map(id=>({id}))},b:{nodes:[{id:'shared'}]}
    }};
}
const ids = Array.from({length:30},(_,i)=>'n'+i);
function vault() {
    const data = new Map();
    const env = {FLOWNOTES_CLIPBOARD:{
        get: async key=>data.get(key),put:async(k,v)=>data.set(k,v),delete:async k=>data.delete(k)
    }};
    return async payload=>onRequestPost({env,request:new Request('https://example.test/api/sync',
        {method:'POST',body:JSON.stringify(payload)})});
}
test('9 removals pass, 10 require confirmation even when 20 are added',async()=>{
    for (const [removed, added, status] of [[0,100,200],[9,0,200],[10,0,409],[10,20,409],[11,11,409]]) {
        const send=vault();
        assert.equal((await send(bundle(ids))).status,200);
        const after=ids.slice(removed).concat(Array.from({length:added},(_,i)=>'new'+i));
        const res=await send(bundle(after,2));
        assert.equal(res.status,status,`removed ${removed}, added ${added}`);
        if(status===409) assert.equal((await res.json()).removedNodes,removed);
    }
});
test('confirmation is tied to the cloud snapshot and removal set',async()=>{
    const send=vault();
    await send(bundle(ids));
    const next=bundle(ids.slice(10),2);
    const denied=await send({...next,forceOverwrite:true});
    assert.equal(denied.status,409);
    const {confirmation}=await denied.json();
    assert.ok(confirmation);
    assert.equal((await send({...bundle(ids.slice(12),2),confirmation})).status,409);
    assert.equal((await send({...next,confirmation})).status,200);
});
test('a delayed device must not replace newer cloud edits to an existing card',async()=>{
    const send=vault();
    await send(bundle(ids,20));
    const res=await send({...bundle(ids,30),baseUpdatedAtMs:10});
    assert.equal(res.status,409);
    assert.equal((await res.json()).error,'STALE_CLOUD_VERSION');
});
test('the relative protection still applies to small maps',async()=>{
    const send=vault();
    await send(bundle(ids.slice(0,9)));
    assert.equal((await send(bundle(ids.slice(0,2),2))).status,409);
});
