import '../public/map-sync.js';
import '../public/sync-policy.js';

const {digest, documents, shared} = globalThis.mapSync;
const reply = (data,status=200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const conflict = id => reply({error:"GRAPH_VERSION_CONFLICT",id},409);
const validId = id => typeof id === "string" && id.length > 0 && id.length < 256 && !(id in Object.prototype);

function validate(id, doc) {
    const nodes = doc?.data?.nodes;
    if (!validId(id) || doc?.meta?.id !== id || !Array.isArray(nodes)) return false;
    const ids = new Set();
    for (const n of nodes) {
        if (n?.id == null || ids.has(String(n.id))) return false;
        ids.add(String(n.id));
    }
    return true;
}

function describe(row) {
    const c = JSON.parse(row.catalog);
    return {exists:true,protocol:"graphs-v1",updatedAtMs:row.stamp,totalNodes:row.total,
        totalMaps:Object.keys(c.maps).length,activeMapId:c.activeMapId,key:"graph_"+row.seq};
}

// Use text chunks well below D1's row limit, including for image-heavy maps.
async function stage(db, doc, batch) {
    const hash = await digest(doc);
    const json = JSON.stringify(doc);
    for (let i=0,part=0; i<json.length; part++) {
        let end = Math.min(i+200000,json.length);
        if (/[\uD800-\uDBFF]/.test(json[end-1])) end--;
        batch.push(db.prepare("INSERT OR IGNORE INTO graph_parts(digest,part,body) VALUES(?,?,?)")
            .bind(hash,part,json.slice(i,end)));
        i=end;
    }
    return hash;
}

async function readDocs(db, keys) {
    if (!keys.length) return new Map();
    const {results} = await db.prepare("SELECT digest, body FROM graph_parts WHERE digest IN (SELECT value FROM json_each(?)) ORDER BY part")
        .bind(JSON.stringify(keys)).all();
    const parts = new Map();
    for (const r of results) parts.set(r.digest,(parts.get(r.digest)||"")+r.body);
    for (const hash of keys) {
        const doc = JSON.parse(parts.get(hash));
        if (await digest(doc) !== hash) throw Error("Invalid graph revision");
        parts.set(hash,doc);
    }
    return parts;
}

function catalogCopy(c) {
    return {maps:{...c.maps},shared:c.shared,activeMapId:c.activeMapId};
}

async function commit(db, previous, catalog, total, batch, stamp) {
    const seq = (previous?.seq || 0)+1;
    const row = {seq, stamp, total, catalog:JSON.stringify(catalog)};
    batch.push(db.prepare("INSERT INTO graph_commits(seq,stamp,total,catalog) VALUES(?,?,?,?)")
        .bind(seq,stamp,total,row.catalog));
    // Only collect documents after the new catalog exists, in the same transaction.
    if (seq > 15) {
        batch.push(db.prepare(`DELETE FROM graph_commits
            WHERE seq > 1 AND seq <= ?
            AND seq <> (SELECT seq FROM graph_commits ORDER BY total DESC,seq DESC LIMIT 1)`).bind(seq-15));
        batch.push(db.prepare(`DELETE FROM graph_parts WHERE digest NOT IN (
            SELECT json_extract(catalog, '$.shared') FROM graph_commits
            UNION SELECT value FROM graph_commits, json_each(graph_commits.catalog,'$.maps')
        )`));
    }
    // D1 batches roll back on error. Racing commits cannot both claim the same seq.
    await db.batch(batch);
    return row;
}

async function seed(db, bundle) {
    const batch = [];
    const c = {maps:{},activeMapId:bundle.activeMapId};
    let total = 0;
    for (const [id,doc] of documents(bundle)) {
        if (!validate(id,doc)) throw Error("Invalid legacy graph");
        total += doc.data.nodes.length;
        c.maps[id] = await stage(db,doc,batch);
    }
    if (!Object.hasOwn(c.maps,c.activeMapId) ||
        Object.keys(bundle.allMapsData).some(id=>!Object.hasOwn(c.maps,id))) throw Error("Invalid legacy catalog");
    c.shared = await stage(db,shared(bundle),batch);
    return commit(db,null,c,total,batch,bundle.updatedAtMs || Date.now());
}

async function expand(db,row) {
    const c = JSON.parse(row.catalog);
    const docs = await readDocs(db,[c.shared,...Object.values(c.maps)]);
    const mapsManifest = [], allMapsData = {};
    for (const [id,hash] of Object.entries(c.maps)) {
        const {meta,data} = docs.get(hash);
        mapsManifest.push(meta);
        allMapsData[id] = data;
    }
    const {nodes,links,flowStream,inkStrokes} = allMapsData[c.activeMapId];
    return {version:"FlowNotes-MultiMap-4.1.0",...docs.get(c.shared),...describe(row),
        mapsManifest,allMapsData,nodes,links,flowStream,inkStrokes,remote:c};
}

async function changedGraphs(db,row,known) {
    const remote = JSON.parse(row.catalog);
    const changed = Object.entries(remote.maps).filter(([id,hash]) => known?.[id] !== hash);
    const parts = await readDocs(db,[remote.shared, ...changed.map(([,hash]) => hash)]);
    const docs = Object.fromEntries(changed.map(([id,hash]) => [id,parts.get(hash)]));
    return reply({...describe(row),remote,docs,...parts.get(remote.shared)});
}

async function write(db, row, payload) {
    if (payload.protocol !== "graphs-v1" || !Array.isArray(payload.changes)) return conflict("protocol");
    const previous = row ? JSON.parse(row.catalog) : {maps:{},shared:null};
    const next = catalogCopy(previous);
    const touched = new Set();
    const keys = [];
    for (const {id,expected,doc} of payload.changes) {
        if (!validId(id) || touched.has(id) || (doc!==null && !validate(id,doc))) return reply({error:"INVALID_GRAPH"},400);
        if ((previous.maps[id] ?? null) !== expected || (!expected && !doc)) return conflict(id);
        if (expected) keys.push(expected);
        touched.add(id);
    }
    if (payload.shared && payload.shared.expected !== previous.shared) return conflict("shared");
    const prior = await readDocs(db,keys);
    const batch = [];
    const oldMaps = {}, newMaps = {};
    let total = row?.total || 0;
    for (const {id,expected,doc} of payload.changes) {
        if (expected) {
            oldMaps[id] = prior.get(expected).data;
            total -= oldMaps[id].nodes.length;
        }
        if (doc) {
            newMaps[id] = doc.data;
            total += doc.data.nodes.length;
            next.maps[id] = await stage(db,doc,batch);
        } else delete next.maps[id];
    }
    if (payload.shared) {
        if (!payload.shared.doc || typeof payload.shared.doc !== "object") return reply({},400);
        next.shared = await stage(db,shared(payload.shared.doc),batch);
    }
    if (!next.shared || !Object.keys(next.maps).length) return reply({error:"EMPTY_CATALOG"},400);
    next.activeMapId = [payload.activeMapId,previous.activeMapId].find(id=>Object.hasOwn(next.maps,id)) || Object.keys(next.maps)[0];
    const loss = globalThis.flowNotesLoss({allMapsData:oldMaps},{allMapsData:newMaps});
    if (loss.removed>=10 || (row?.total>=8 && total<row.total/2)) {
        const confirmation = await digest([row.seq,next]);
        if (payload.confirmation !== confirmation) return reply({error:"CLOUD_SHRINK_PROTECTED",
            removedNodes:loss.removed,addedNodes:loss.added,existingNodes:row.total,incomingNodes:total,confirmation},409);
    }
    const rebased = (row?.stamp || 0) !== payload.base;
    if (batch.length || touched.size) {
        row = await commit(db,row,next,total,batch,Math.max(Date.now(),(row?.stamp||0)+1));
    }
    return reply({success:true,meta:describe(row),remote:JSON.parse(row.catalog),rebased});
}

export async function graphSync(request,env,post) {
    const db = env.NOTE_DB;
    if (!db) return reply({error:"MISSING_NOTE_DB"},503);
    try {
        let row = await db.prepare("SELECT * FROM graph_commits ORDER BY seq DESC LIMIT 1").first();
        if (!row) {
            const raw = await env.FLOWNOTES_CLIPBOARD?.get("flownotes_latest_backup");
            if (raw) {
                const legacy = JSON.parse(raw);
                if (!post) {
                    const meta = {protocol:"graphs-v1",exists:true,updatedAtMs:legacy.updatedAtMs,
                        totalMaps:legacy.mapsManifest.length,totalNodes:[...documents(legacy).values()].reduce((n,d)=>n+d.data.nodes.length,0)};
                    const params = new URL(request.url).searchParams;
                    if (params.has("history") || params.has("snapshot")) return null;
                    return reply(params.has("meta") ? meta : {...legacy,...meta});
                }
                try {
                    row = await seed(db,legacy);
                } catch (e) {
                    if (!/UNIQUE constraint failed: graph_commits/.test(e.message)) throw e;
                    row = await db.prepare("SELECT * FROM graph_commits ORDER BY seq DESC LIMIT 1").first();
                }
            }
        }
        if (post) {
            const payload = await request.json();
            if (payload.protocol === "graph-read-v1") return row ? await changedGraphs(db,row,payload.known) : conflict("missing");
            try {
                return await write(db,row,payload);
            } catch (e) {
                if (!/UNIQUE constraint failed: graph_commits/.test(e.message)) throw e;
                // Re-evaluate the exact per-map preconditions after another writer wins.
                const latest = await db.prepare("SELECT * FROM graph_commits ORDER BY seq DESC LIMIT 1").first();
                return await write(db,latest,payload);
            }
        }
        const params = new URL(request.url).searchParams;
        if (!row) return reply({exists:false,protocol:"graphs-v1",updatedAtMs:0});
        const peak = await db.prepare("SELECT * FROM graph_commits ORDER BY total DESC,seq DESC LIMIT 1").first();
        if (params.has("history")) {
            const {results} = await db.prepare("SELECT * FROM graph_commits ORDER BY seq DESC LIMIT 15").all();
            return reply({history:results.map(describe),peak:describe(peak)});
        }
        const key = params.get("snapshot");
        if (key === "flownotes_peak_backup") row = peak;
        else if (key && /^graph_\d+$/.test(key)) row = await db.prepare("SELECT * FROM graph_commits WHERE seq=?").bind(Number(key.slice(6))).first();
        else if (key && key !== "flownotes_latest_backup") return null;
        if (!row) return reply({},404);
        if (params.has("meta")) return reply({...describe(row),peakNodes:peak.total});
        return reply(await expand(db,row));
    } catch (e) {
        if (/UNIQUE constraint failed: graph_commits/.test(e.message)) return conflict("retry");
        return reply({error:"GRAPH_STORE_UNAVAILABLE"},503);
    }
}
