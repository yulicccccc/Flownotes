import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {onRequestGet,onRequestPost} from '../functions/api/sync.js';

const url = 'https://local.test/api/sync';
const graph = (id,count=1) => ({
    nodes:Array.from({length:count},(_,i)=>({id:"n"+i,label:id,content:"original"})),
    links:[],flowStream:[],inkStrokes:[{points:[[1,2],[3,4]]}]
});
function library() {
    return {activeMapId:"a",updatedAtMs:42, mapsManifest:["a","b"].map(id=>({id,title:id})),
        notebooksManifest:[{id:"notebook"}],sectionsManifest:[],pomoEvidenceLog:[],
        allMapsData:{a:graph("a",22),b:graph("b")}};
}
function setup(t, legacy=library()) {
    const sql=new DatabaseSync(":memory:");
    t.after(()=>sql.close());
    sql.exec(readFileSync(new URL("../migrations/0002_graphs.sql",import.meta.url),"utf8"));
    const db={
        prepare(q) {
            const stmt=sql.prepare(q);
            function bound(...args) {
                return {bind:bound,first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),
                    run:()=>stmt.run(...args)};
            }
            return bound();
        },
        batch(stmts) {
            sql.exec("BEGIN");
            try {for(const s of stmts) s.run(); sql.exec("COMMIT");}
            catch(e){sql.exec("ROLLBACK");throw e;}
        }
    };
    const original = legacy && JSON.stringify(legacy);
    const env={PER_MAP_SYNC:"1",NOTE_DB:db,FLOWNOTES_CLIPBOARD:{
        get:k=>k==="flownotes_latest_backup"?original:null,put:()=>assert.fail("legacy writes are forbidden")
    }};
    const post=delta=>onRequestPost({env,request:new Request(url,{method:"POST",body:JSON.stringify(delta)})});
    const get=async(query="")=>{
        const response=await onRequestGet({env,request:new Request(url+query)});
        assert.equal(response.status,200);
        return response.json();
    };
    return {get,post,sql};
}

test("two devices can edit different maps, then append a new one from an old baseline",async t=>{
    const {get,post,sql}=setup(t);
    const a=await get(), b=await get(), c=await get();
    const base=await mapSync.baseline(a);
    a.allMapsData.a.nodes[0].content="iPad";
    b.allMapsData.b.nodes[0].content="second device";
    const p=await mapSync.prepare(a,base);
    assert.deepEqual(p.delta.changes.map(x=>x.id),["a"]);
    assert.equal((await post(p.delta)).status,200);
    const count=()=>sql.prepare("SELECT count(*) n FROM graph_parts").get().n;
    const n=count();
    const q=await mapSync.prepare(b,base);
    const result=await (await post(q.delta)).json();
    assert.equal(result.rebased,true);
    const ack=mapSync.acknowledge(base,q,result);
    assert.equal(ack.refresh,true);
    assert.equal(ack.remote.maps.a,base.remote.maps.a);
    assert.equal(count(),n+1);
    c.mapsManifest.push({id:"c",title:"new"});
    c.allMapsData.c=graph("c");
    const next=(await mapSync.prepare(c,base)).delta;
    assert.deepEqual(next.changes.map(x=>x.id),["c"]);
    assert.equal((await post(next)).status,200);
    const final=await get();
    assert.equal(final.allMapsData.a.nodes[0].content,"iPad");
    assert.equal(final.allMapsData.b.nodes[0].content,"second device");
    assert.deepEqual(final.allMapsData.c,c.allMapsData.c);
    assert.equal((await get("?meta=1")).totalMaps,3);
    assert.equal((await get("?history=1")).history.length,4);
    assert.deepEqual((await get("?snapshot=graph_1")).allMapsData,library().allMapsData);
});

test("racing writers cannot silently replace the same graph or commit half a patch",async t=>{
    const {get,post}=setup(t);
    const left=await get(), right=await get();
    const base=await mapSync.baseline(left);
    left.allMapsData.a.nodes[0].content="left";
    right.allMapsData.a.nodes[0].content="right";
    const a=(await mapSync.prepare(left,base)).delta;
    const b=(await mapSync.prepare(right,base)).delta;
    const races=await Promise.all([post(a),post(b)]);
    assert.deepEqual(races.map(r=>r.status).sort(),[200,409]);
    right.allMapsData.b.nodes[0].content="uncommitted";
    assert.equal((await post((await mapSync.prepare(right,base)).delta)).status,409);
    assert.equal((await get()).allMapsData.b.nodes[0].content,"original");
    assert.equal((await post(left)).status,409);
});

test("missing ten nodes is gated and a confirmed deletion retains its peak snapshot",async t=>{
    const {get,post}=setup(t);
    const data=await get(),base=await mapSync.baseline(data);
    data.allMapsData.a.nodes.splice(0,10);
    const {delta}=await mapSync.prepare(data,base);
    const blocked=await post(delta);
    assert.equal(blocked.status,409);
    const info=await blocked.json();
    assert.equal(info.removedNodes,10);
    assert.equal((await get()).totalNodes,23);
    assert.equal((await post({...delta,confirmation:info.confirmation})).status,200);
    assert.equal((await get()).totalNodes,13);
    assert.equal((await get("?snapshot=flownotes_peak_backup")).totalNodes,23);
});

test("a new database and >5MB of embedded imagery round-trip across D1 chunk boundaries",async t=>{
    const {get,post,sql}=setup(t,null);
    const data=library();
    data.allMapsData.b.nodes[0].content="图".repeat(1000)+"🦷".repeat(1310721);
    assert.equal((await get("?meta=1")).exists,false);
    const {delta}=await mapSync.prepare(data,null);
    assert.equal((await post(delta)).status,200);
    const stored=await get();
    assert.ok(stored.allMapsData.b.nodes[0].content===data.allMapsData.b.nodes[0].content);
    assert.ok(sql.prepare("SELECT max(part) n FROM graph_parts").get().n>1);
    sql.exec("DELETE FROM graph_parts WHERE part=2");
    await assert.rejects(get());
});

test("incremental pull preserves A locally and only fetches B", async t => {
    const {get,post}=setup(t);
    const local=await get(),base=await mapSync.baseline(local);
    const remote=await get();
    remote.allMapsData.b.nodes[0].content="B changed";
    await post((await mapSync.prepare(remote,base)).delta);
    const response=await post({protocol:"graph-read-v1",known:base.remote.maps});
    assert.equal(response.status,200);
    const delta=await response.json();
    assert.deepEqual(Object.keys(delta.docs),["b"]);
    const next=mapSync.merge(local,delta);
    assert.equal(next.allMapsData.b.nodes[0].content,"B changed");
    assert.equal(next.allMapsData.a,local.allMapsData.a);
    assert.equal((await get("?history=1")).history.length,2);
});

test("a concurrent first save to separate maps retries against the winning catalog",async t=>{
    const {get,post}=setup(t);
    const a=await get(),b=await get();
    const base=await mapSync.baseline(a);
    a.allMapsData.a.nodes[0].label="new A";
    b.allMapsData.b.nodes[0].label="new B";
    const p=await mapSync.prepare(a,base),q=await mapSync.prepare(b,base);
    const results=await Promise.all([post(p.delta),post(q.delta)]);
    assert.deepEqual(results.map(r=>r.status),[200,200]);
    const merged=await get();
    assert.equal(merged.allMapsData.a.nodes[0].label,"new A");
    assert.equal(merged.allMapsData.b.nodes[0].label,"new B");
});

test("retention preserves original, peak and recent snapshots and releases orphan documents",async t=>{
    const {get,post,sql}=setup(t);
    for(let i=0;i<30;i++){
        const snapshot=await get();
        const base=await mapSync.baseline(snapshot);
        snapshot.allMapsData.a.nodes[0].label="version "+i;
        snapshot.allMapsData.b=graph("b",i===1?7:1);
        assert.equal((await post((await mapSync.prepare(snapshot,base)).delta)).status,200);
    }
    assert.equal((await get("?snapshot=graph_1")).totalNodes,23);
    assert.equal((await get("?snapshot=flownotes_peak_backup")).totalNodes,29);
    const history=(await get("?history=1")).history;
    assert.equal(history.length,15);
    for(const snap of history) assert.equal((await get("?snapshot="+snap.key)).totalNodes,23);
    assert.ok(sql.prepare("SELECT count(*) n FROM graph_parts").get().n<30);
});
