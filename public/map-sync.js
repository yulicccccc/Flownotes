// The browser tracks what it saw locally separately from the stored document
// revision. Rendering and switching cards must not dirty an unrelated graph.
globalThis.mapSync = (() => {
    const digest = async value => {
        const bytes = new TextEncoder().encode(JSON.stringify(value));
        const result = await crypto.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(result), x => x.toString(16).padStart(2,"0")).join("");
    };
    function documents(bundle) {
        const docs = new Map();
        for (const meta of bundle.mapsManifest) {
            const data = bundle.allMapsData[meta.id];
            if (!Array.isArray(data?.nodes) || docs.has(meta.id)) throw Error("图谱不完整或编号重复，已暂停同步");
            docs.set(meta.id, {meta,data});
        }
        return docs;
    }
    function shared(bundle) {
        const {notebooksManifest,sectionsManifest,pomoEvidenceLog,pomoSettings} = bundle;
        return {notebooksManifest,sectionsManifest,pomoEvidenceLog,pomoSettings};
    }
    function fingerprint(meta,data) {
        const {updatedAt,nodeCount,...info} = meta;
        const {pomoEvidenceLog,pomoSettings,...graph} = data;
        graph.nodes = graph.nodes.map(n => {
            const {index,vx,vy,_targetX,_targetY,_cardW,_cardH,...card} = n;
            return card;
        });
        return digest([info,graph]);
    }
    async function fingerprints(bundle) {
        const maps = {};
        for (const [id,{meta,data}] of documents(bundle)) {
            maps[id] = await fingerprint(meta,data);
        }
        return {maps, shared:await digest(shared(bundle))};
    }
    async function prepare(bundle, base) {
        const local = await fingerprints(bundle);
        const changes = [];
        for (const [id,doc] of documents(bundle)) {
            if (base?.local.maps[id] !== local.maps[id]) {
                changes.push({id, expected:base?.remote.maps[id] ?? null, doc});
            }
        }
        for (const id of Object.keys(base?.local.maps || {})) {
            if (!Object.hasOwn(local.maps,id)) changes.push({id,expected:base.remote.maps[id],doc:null});
        }
        const delta = {protocol:"graphs-v1", base:base?.stamp || 0, changes, activeMapId:bundle.activeMapId};
        if (local.shared !== base?.local.shared) {
            delta.shared = {expected:base?.remote.shared ?? null, doc:shared(bundle)};
        }
        return {delta,local};
    }
    async function baseline(bundle) {
        const remote = bundle.remote || {maps:{},shared:await digest(shared(bundle))};
        if (!bundle.remote) {
            for (const [id,doc] of documents(bundle)) remote.maps[id] = await digest(doc);
        }
        return {stamp:bundle.updatedAtMs,local:await fingerprints(bundle),remote};
    }
    // Keep the old revision for untouched graphs until the matching data is downloaded.
    function acknowledge(base, sent, result) {
        const maps = {...base?.remote.maps};
        for (const {id,doc} of sent.delta.changes) {
            if (doc) maps[id] = result.remote.maps[id];
            else delete maps[id];
        }
        const shared = sent.delta.shared ? result.remote.shared : base.remote.shared;
        const refresh = JSON.stringify(maps) !== JSON.stringify(result.remote.maps) || shared !== result.remote.shared;
        return {stamp:result.meta.updatedAtMs, local:sent.local, remote:{maps,shared},refresh};
    }
    function merge(local, packet) {
        const cached = documents(local);
        const mapsManifest = [], allMapsData = {};
        for (const id of Object.keys(packet.remote.maps)) {
            const doc = packet.docs[id] || cached.get(id);
            if (!doc || doc.meta.id !== id) throw Error("本机缺少图谱，请拉取完整备份");
            mapsManifest.push(doc.meta);
            allMapsData[id] = doc.data;
        }
        return {...packet,mapsManifest,allMapsData};
    }
    return {digest,documents,shared,fingerprint,fingerprints,prepare,baseline,acknowledge,merge};
})();
