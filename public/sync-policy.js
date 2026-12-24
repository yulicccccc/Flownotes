// Shared by the browser and the Cloudflare Pages function. Count missing
// identities, not just the net difference. A card ID is scoped to its map.
globalThis.flowNotesLoss = function flowNotesLoss(before, after) {
    function inventory(bundle) {
        const ids = new Set();
        const maps = bundle.allMapsData || {};
        const manifest = Array.isArray(bundle.mapsManifest) ? bundle.mapsManifest : [];
        const keys = manifest.length ? manifest.map(m => m.id) : Object.keys(maps);
        if (!keys.length) keys.push(bundle.activeMapId || "map_default");
        for (const key of keys) {
            const list = maps[key]?.nodes ?? (key === bundle.activeMapId || keys.length === 1 ? bundle.nodes : null);
            if (!Array.isArray(list)) continue;
            for (const n of list) {
                if (n?.id != null) ids.add(JSON.stringify([String(key), String(n.id)]));
            }
        }
        return ids;
    }
    const prior = inventory(before);
    const next = inventory(after);
    const missing = [...prior].filter(id => !next.has(id));
    return {
        missing, removed:missing.length, added:next.size - prior.size + missing.length,
        protected: missing.length >= 10 || (prior.size >= 8 && next.size < prior.size / 2)
    };
};
