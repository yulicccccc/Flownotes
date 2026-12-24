// Immutable inbox. Never read or replace the user's backup bundle.
function reply(data, status = 200) {
    return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function validateTree({ title, nodes }) {
    if (!Array.isArray(nodes) || !nodes.length || nodes.length > 500) throw Error();
    function plain(value, max) {
        if (typeof value !== "string" || value.length > max || /[<>]|!\[|___/.test(value)) throw Error();
        return value;
    }
    const ids = new Map();
    const tree = nodes.map(({ id, label, content = "", parentId = null, collapsed }, order) => {
        if (typeof id !== "string" || !/^[\w-]{1,80}$/.test(id) || ids.has(id)) throw Error();
        const item = { id, parentId, label: plain(label, 200), content: plain(content, 20000),
                       order, collapsed: collapsed === true };
        if (!item.label.trim()) throw Error();
        ids.set(id, item);
        return item;
    });
    if (tree.filter(n => n.parentId === null).length !== 1) throw Error();
    for (let node of tree) {
        for (let depth = 0; node.parentId !== null; depth++) {
            node = ids.get(node.parentId);
            if (!node || depth >= 40) throw Error();
        }
    }
    if (!plain(title, 120).trim()) throw Error();
    return { title, nodes: tree };
}

export async function onRequestPost({ request, env }) {
    const kv = env.FLOWNOTES_CLIPBOARD;
    if (!kv || !env.MAP_CREATE_TOKEN || env.MAP_CREATE_TOKEN.length < 32) return reply({}, 503);
    if (request.headers.get("Authorization") !== "Bearer " + env.MAP_CREATE_TOKEN) return reply({}, 403);
    const raw = await request.text();
    if (raw.length > 500000) return reply({}, 413);
    let tree;
    try {
        const input = JSON.parse(raw);
        if (Object.keys(input).some(k => !["title", "nodes"].includes(k))) throw Error();
        tree = validateTree(input);
    } catch {
        return reply({ error: "Expected a single title and rooted text tree" }, 400);
    }
    const key = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("");
    await kv.put("inbox:" + key, JSON.stringify(tree), { expirationTtl: 604800 });
    return reply({ url: new URL("/#inbox=" + key, request.url).href }, 201);
}

export async function onRequestGet({ request, env }) {
    const key = request.headers.get("X-Map-Key");
    if (!key || !/^[a-f0-9]{64}$/.test(key)) return reply({}, 400);
    const tree = await env.FLOWNOTES_CLIPBOARD?.get("inbox:" + key);
    return tree ? reply(JSON.parse(tree)) : reply({}, 404);
}
