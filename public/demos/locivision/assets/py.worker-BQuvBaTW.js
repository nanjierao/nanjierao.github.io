const e=new URL(`/demos/locivision/`,self.location.href).href,t=[`fastapi`,`sqlalchemy`,`numpy`,`pillow`,`httpx`],n=[`py/python_multipart-0.0.34-py3-none-any.whl`,`py/python_dotenv-1.2.4-py3-none-any.whl`];let r,i,a=null;const o=self,s=(e,t=[])=>o.postMessage(e,t),c=e=>s({kind:`progress`,step:e});async function l(t){let n=await fetch(e+t);if(!n.ok)throw Error(`${t}: HTTP ${n.status}`);return new Uint8Array(await n.arrayBuffer())}function u(e){return new Promise((t,n)=>r.FS.syncfs(e,e=>e?n(e):t()))}function d(e){for(let t of r.FS.readdir(e)){if(t===`.`||t===`..`)continue;let n=`${e}/${t}`;r.FS.isDir(r.FS.stat(n).mode)?(d(n),r.FS.rmdir(n)):r.FS.unlink(n)}}async function f(){r.unpackArchive(await l(`state.zip`),`zip`,{extractDir:`/data`}),await u(!1)}async function p(){c(`runtime`),r=await(await import(
/* @vite-ignore */
`${e}pyodide/pyodide.mjs`)).loadPyodide({indexURL:`${e}pyodide/`}),c(`packages`),await r.loadPackage([...t,...n.map(t=>e+t)],{messageCallback:()=>{}}),c(`app`),r.unpackArchive(await l(`pylib.zip`),`zip`,{extractDir:`/lib/lv`}),r.FS.mkdirTree(`/data`),r.FS.mount(r.FS.filesystems.IDBFS,{},`/data`),await u(!0),r.FS.analyzePath(`/data/locivision.db`).exists||await f(),r.runPython(`# Runs inside Pyodide (demo build only). Starts the unchanged LociVision backend in mock mode on the
# visitor's own copy of the made-up home (/data, kept in IndexedDB) and answers requests without a server.
import os
import sys
import types

os.environ.update({
    "RAPIDFUZZ_IMPLEMENTATION": "python",
    "LOCIVISION_DATA_DIR": "/data",
    "LOCIVISION_SEED_DIR": "/nonexistent-seed",
    "LOCIVISION_MOCK": "1",
    "LOCIVISION_AUTO_SEED": "0",
    "LOCIVISION_FRONTEND_DIST": "/nonexistent-dist",
    "ANTHROPIC_API_KEY": "",
})
if "/lib/lv" not in sys.path:
    sys.path.insert(0, "/lib/lv")
sys.modules.setdefault("anthropic", types.ModuleType("anthropic"))

import anyio.to_thread  # noqa: E402


async def _run_sync(func, *args, abandon_on_cancel=False, cancellable=None, limiter=None):
    return func(*args)


anyio.to_thread.run_sync = _run_sync

from app.config import load_settings  # noqa: E402
from app.db import Base  # noqa: E402
from app.main import create_app  # noqa: E402
from app.storage import ensure_dirs  # noqa: E402

_settings = load_settings(dict(os.environ), use_dotenv=False)
_app = create_app(_settings)
ensure_dirs(_settings)
Base.metadata.create_all(_app.state.engine)


async def handle(method, path, query, headers, body):
    """One HTTP request through the ASGI app. Returns (status, [[name, value], ...], body bytes)."""
    raw = bytes(body) if body is not None else b""
    hdrs = [(str(k).lower().encode("latin-1"), str(v).encode("latin-1")) for k, v in headers]
    hdrs.append((b"content-length", str(len(raw)).encode()))
    scope = {
        "type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1", "method": method, "scheme": "http",
        "path": path, "raw_path": path.encode(), "root_path": "", "query_string": query.encode(),
        "headers": hdrs, "client": ("127.0.0.1", 0), "server": ("demo", 80), "state": {},
    }
    sent = False

    async def receive():
        nonlocal sent
        if sent:
            return {"type": "http.disconnect"}
        sent = True
        return {"type": "http.request", "body": raw, "more_body": False}

    status = 500
    out_headers = []
    chunks = []

    async def send(message):
        nonlocal status, out_headers
        if message["type"] == "http.response.start":
            status = message["status"]
            out_headers = [[k.decode("latin-1"), v.decode("latin-1")] for k, v in message.get("headers", [])]
        elif message["type"] == "http.response.body":
            chunks.append(message.get("body", b""))

    await _app(scope, receive, send)
    return status, out_headers, b"".join(chunks)


def dispose():
    _app.state.engine.dispose()
`),i=r.globals.get(`handle`),c(`ready`)}let m;function h(){clearTimeout(m),m=setTimeout(()=>{u(!1).catch(()=>{})},300)}self.onmessage=async e=>{let t=e.data;if(t.kind===`init`){a??=p();try{await a,s({kind:`ready`})}catch(e){s({kind:`failed`,error:String(e)})}}else{try{await(a??=p())}catch(e){s({kind:`res`,id:t.id,status:0,headers:[],body:null,error:String(e)});return}if(t.kind===`reset`)r.runPython(`dispose()`),d(`/data`),await f(),s({kind:`res`,id:t.id,status:204,headers:[],body:null});else try{let e=t.body?new Uint8Array(t.body):/* @__PURE__ */ new Uint8Array,n=await i(t.method,t.path,t.query,t.headers,e),[r,a,o]=n.toJs({create_proxies:!1});n.destroy();let c=o.slice().buffer;s({kind:`res`,id:t.id,status:r,headers:a,body:c},[c]),t.method!==`GET`&&h()}catch(e){s({kind:`res`,id:t.id,status:500,headers:[],body:null,error:String(e)})}}};