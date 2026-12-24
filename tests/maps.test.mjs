import test from "node:test";
import assert from "node:assert/strict";
import { onRequestPost, onRequestGet } from "../functions/api/maps.js";

const token = "x".repeat(40);
const tree = {title:"Study", nodes:[{id:"a",label:"Root"}, {id:"b",parentId:"a",label:"Leaf"}]};
const url = "https://example.test/api/maps";
const store = new Map();
const env = {MAP_CREATE_TOKEN:token, FLOWNOTES_CLIPBOARD:{
    async put(key,value) { assert.match(key,/^inbox:[a-f0-9]{64}$/); store.set(key,value); },
    async get(key) { assert.match(key,/^inbox:[a-f0-9]{64}$/); return store.get(key); }
}};
function create(data, auth=token, config=env) {
    return onRequestPost({env:config,request:new Request(url,{method:"POST",
        headers:{Authorization:"Bearer "+auth},body:JSON.stringify(data)})});
}
function read(key) {
    return onRequestGet({env,request:new Request(url,{headers:{"X-Map-Key":key}})});
}
test("missing secret and incorrect authorization cannot create maps",async()=>{
    assert.equal((await create(tree,token,{})).status,503);
    assert.equal((await create(tree,"bad")).status,403);
});
test("reject backups, cycles, duplicate IDs, missing parents and markup",async()=>{
    for(const data of [{...tree,allMapsData:{}},
        {...tree,nodes:[...tree.nodes,{id:"z",label:"x",parentId:"z"}]},
        {...tree,nodes:[...tree.nodes,tree.nodes[1]]},
        {...tree,nodes:[tree.nodes[0],{id:"z",label:"x",parentId:"y"}]},
        {...tree,title:"<b>"}]) assert.equal((await create(data)).status,400);
    assert.equal(store.size,0);
});
test("isolated keys, no access to the backup namespace",async()=>{
    const a=await create(tree), b=await create(tree);
    assert.equal(a.status,201);
    const key=(await a.json()).url.split("#inbox=")[1];
    assert.ok(!(await b.json()).url.endsWith(key));
    assert.equal((await read("flownotes_latest_backup")).status,400);
    assert.equal((await read("0".repeat(64))).status,404);
    assert.equal((await (await read(key)).json()).nodes.length,2);
});

import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { onRequestPatch } from "../functions/api/maps.js";

test("append with revision protects edits, siblings, and simultaneous writes",async()=>{
    const sql = new DatabaseSync(":memory:");
    sql.exec(readFileSync(new URL("../migrations/0001_note_inbox.sql", import.meta.url),"utf8"));
    const db = {prepare(query) {
        const s = sql.prepare(query);
        return {bind:(...args)=>({
            first:async()=>s.get(...args),
            run:async()=>({meta:s.run(...args)})
        })};
    }};
    const config={...env,NOTE_DB:db};
    const send = async()=> (await (await create(tree,token,config)).json()).url.split("#inbox=")[1];
    const a=await send(), b=await send();
    function append(key, id, revision=1) {
        return onRequestPatch({env:config,request:new Request(url,{method:"PATCH",
            headers:{"X-Map-Key":key,Authorization:"Bearer "+token},
            body:JSON.stringify({revision,nodes:[{id,label:id,parentId:"a"}]})})});
    }
    const load = async key => (await onRequestGet({env:config,request:new Request(url,
        {headers:{"X-Map-Key":key}})})).json();
    assert.equal((await append(a,"a")).status,400);
    const pair = await Promise.all([append(a,"c"),append(a,"d")]);
    assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
    assert.equal((await append(a,"e")).status,409);
    assert.equal((await load(a)).nodes.length,3);
    assert.equal((await load(b)).nodes.length,2);
    assert.equal((await append(a,"e",2)).status,200);
    assert.equal((await load(a)).revision,3);
    sql.close();
});
