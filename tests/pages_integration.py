"""Isolated local Cloudflare Pages, workerd, KV, D1 and two Chromium profiles."""
import json
import os
from pathlib import Path
import secrets
import shutil
import signal
import socket
import subprocess
import tempfile
import time
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
TOKEN = secrets.token_hex(32)
ENV = {**os.environ, "WRANGLER_SEND_METRICS": "false", "NO_COLOR": "1", "WRANGLER_HIDE_BANNER": "true"}


def prepare(work):
    for name in ("public", "functions", "lib", "migrations"):
        shutil.copytree(ROOT / name, work / name)
    (work / "wrangler.toml").write_text("""
name = "flownotes-local-test"
pages_build_output_dir = "public"
compatibility_date = "2024-01-01"
[[kv_namespaces]]
binding = "FLOWNOTES_CLIPBOARD"
id = "00000000000000000000000000000001"
[[d1_databases]]
binding = "NOTE_DB"
database_name = "local-notes"
database_id = "00000000-0000-0000-0000-000000000001"
""")
    (work / ".dev.vars").write_text(f"PER_MAP_SYNC=1\nMAP_CREATE_TOKEN={TOKEN}\n")
    def run(*args):
        subprocess.run(["wrangler", *args, "--local"], cwd=work, env=ENV, check=True,
                       stdout=subprocess.DEVNULL)

    for migration in sorted((work / "migrations").glob("*.sql")):
        run("d1", "execute", "NOTE_DB", "--file", str(migration))
    source = {"activeMapId":"original","updatedAtMs":1000,
              "mapsManifest":[{"id":"original","title":"原图","notebookId":"nb_default","sectionId":"sec_default"}],
              "allMapsData":{"original":{"nodes":[{"id":"first","label":"Old","content":"untouched"}],
                                           "links":[],"inkStrokes":[],"flowStream":[]}}}
    (work / "seed.json").write_text(json.dumps(source))
    run("kv", "key", "put", "--binding", "FLOWNOTES_CLIPBOARD", "flownotes_latest_backup", "--path", "seed.json")


def exercise(site):
    errors = []
    with sync_playwright() as p:
        api = p.request.new_context(base_url=site)
        original = api.get("/api/sync").json()
        assert original["totalNodes"] == 1 and original["protocol"] == "graphs-v1", original.keys()
        tree = {"title":"学习路线","nodes":[{"id":"root","label":"总览"},
                {"id":"step","label":"第一步","content":"first","parentId":"root"}]}
        assert api.post("/api/maps",data=tree).status == 403
        auth = {"Authorization":"Bearer " + TOKEN}
        created = api.post("/api/maps",headers=auth,data=tree)
        assert created.status == 201, created.status
        link = created.json()["url"]
        browser = p.chromium.launch()
        def client(mobile):
            ctx = browser.new_context(viewport={"width":390,"height":844} if mobile else {"width":1366,"height":860},
                                      has_touch=mobile, is_mobile=mobile)
            if os.environ.get("D3_FILE"):
                ctx.route("**/d3.v7.min.js", lambda r: r.fulfill(path=os.environ["D3_FILE"],content_type="application/javascript"))
            ctx.route("https://fonts.**", lambda r: r.abort())
            page=ctx.new_page()
            page.on("pageerror",lambda e: errors.append(str(e)))
            page.set_default_timeout(15000)
            return page

        phone=client(True)
        phone.once("dialog",lambda d: d.accept())
        phone.goto(link,wait_until="domcontentloaded")
        phone.wait_for_function("typeof activeMapId !== 'undefined' && activeMapId.startsWith('inbox_') && !!liveInbox")
        print("PASS phone accepted the new graph",flush=True)
        phone.wait_for_function("!localStorage.getItem(PENDING_CLOUD) && graphBase && Object.keys(graphBase.remote.maps).length===2")
        saved=api.get("/api/sync").json()
        assert saved["totalNodes"]==3
        assert saved["allMapsData"]["original"]==original["allMapsData"]["original"]
        print("PASS first receipt synced without editing the original",flush=True)

        phone.context.grant_permissions(["clipboard-read","clipboard-write"],origin=site)
        phone.evaluate("focusOnNode(nodes[1])")
        phone.locator("#btnTopSync").tap()
        phone.get_by_text("分图同步",exact=True).wait_for()
        phone.locator("#copyCardUrl").tap()
        card=phone.evaluate("navigator.clipboard.readText()")
        assert card == phone.evaluate("mapUrl(activeMapId,nodes[1].id)")
        phone.locator("#closeGhModalBtn").tap()
        print("PASS touch controls copied the selected card URL",flush=True)
        desktop=client(False)
        desktop.goto(card,wait_until="domcontentloaded")
        desktop.wait_for_function("typeof selectedNode !== 'undefined' && selectedNode?.content==='first'")
        print("PASS card URL opened on a clean second device",flush=True)

        patch={"revision":1,"nodes":[{"id":"next","label":"第二步","parentId":"root"}]}
        auth["X-Map-Key"]=link.split("#inbox=")[1]
        response=api.patch("/api/maps",headers=auth,data=patch)
        assert response.status==200,response.status
        assert api.patch("/api/maps",headers=auth,data=patch).status==409
        phone.wait_for_function("nodes.length===3",timeout=25000)
        desktop.wait_for_function("nodes.length===3",timeout=30000)
        current=api.get("/api/sync").json()
        assert current["totalNodes"]==4
        assert current["allMapsData"]["original"]==original["allMapsData"]["original"]
        assert api.get("/api/sync?snapshot=graph_1").json()["allMapsData"]==original["allMapsData"]
        assert not errors, errors
        print("PASS live addition, duplicate protection, cross-device sync and migration snapshot",flush=True)
        browser.close()


def main():
    with tempfile.TemporaryDirectory(prefix="flownotes-local-") as tmp:
        work=Path(tmp)
        prepare(work)
        with socket.socket() as sock:
            sock.bind(("127.0.0.1",0))
            port=sock.getsockname()[1]
        site=f"http://127.0.0.1:{port}"
        with (work/"dev.log").open("w") as log:
            proc=subprocess.Popen(["wrangler","pages","dev","--ip","127.0.0.1","--port",str(port)],
                                  cwd=work,env=ENV,stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
            try:
                for _ in range(80):
                    if proc.poll() is not None:
                        raise RuntimeError("Pages exited")
                    try:
                        with urllib.request.urlopen(site,timeout=1):
                            break
                    except OSError:
                        time.sleep(.25)
                exercise(site)
            except Exception:
                print((work/"dev.log").read_text()[-1800:].replace(TOKEN,"[redacted]"))
                raise
            finally:
                if proc.poll() is None:
                    os.killpg(proc.pid,signal.SIGTERM)
                    proc.wait(timeout=10)


if __name__=="__main__":
    main()
