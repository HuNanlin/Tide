// 海湾纪念品。管理员核对赞助后在服务器运行，不接受来自浏览器的付款声明。
// node support.cjs issue <订单参考>    首次发码，输出一次，请私发并保密
// node support.cjs rotate <订单参考>   补发，保留编号与纪念品，旧码立即失效
// node support.cjs revoke <订单参考>   永久注销，移除署名及选票，释放位置
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {randomBytes, createHash} = require('node:crypto');

const digest = text => createHash('sha256').update(text).digest('hex');
const slotOK = (n, size) => Number.isInteger(n) && n >= 0 && n < size;
const nameOK = s => typeof s === 'string' && /^[\p{L}\p{N}·_-]{1,8}$/u.test(s) && /[\p{L}\p{N}]/u.test(s);
const normalizeURL = s => typeof s === 'string' && /^https:\/\/afdian\.com\/a\/[a-zA-Z0-9_-]{1,64}\/?$/.test(s)
  ? s.replace(/\/$/,'') : '';
class Problem extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
function check(condition, status, error) { if (!condition) throw new Problem(status, error); }
function outside(dir) {
  const rel = path.relative(__dirname, dir);
  check(path.isAbsolute(rel) || rel === '..' || rel.startsWith('..'+path.sep), 503, 'unsafe_directory');
}
function validData(data) {
  const grantOK = p => p && /^[a-f0-9]{64}$/.test(p.ref) && /^[A-F0-9]{8}$/.test(p.serial) &&
    (p.hash === null || /^[a-f0-9]{64}$/.test(p.hash)) &&
    typeof p.shell === 'boolean' && typeof p.card === 'boolean' &&
    (p.vote === null || slotOK(p.vote,3)) && [p.tree,p.flower].every(g =>
      g === null || (g && slotOK(g.slot,12) && nameOK(g.name)));
  return data && data.format === 1 && Number.isSafeInteger(data.version) && data.version >= 0 &&
    Array.isArray(data.grants) && data.grants.every(grantOK);
}
function display(data) {
  const flowers = [], trees = [], votes = [0,0,0];
  for (const p of data.grants) {
    if (!p.hash) continue;
    if (p.flower) flowers.push({slot:p.flower.slot,name:p.flower.name});
    if (p.tree) trees.push({slot:p.tree.slot,name:p.tree.name});
    if (p.vote !== null) votes[p.vote]++;
  }
  for (const list of [flowers,trees]) list.sort((a,b) => a.slot-b.slot);
  return {version:data.version, flowers, trees, votes};
}
function claim(data, p, msg) {
  const {action,slot} = msg;
  if (action === 'shell' || action === 'card') {
    if (p[action]) return false;
    p[action] = true;
  } else if (action === 'vote') {
    check(slotOK(slot,3),422,'invalid_slot');
    if (p.vote === slot) return false;
    p.vote = slot;
  } else if (action === 'flower' || action === 'tree') {
    check(slotOK(slot,12),422,'invalid_slot');
    const name = typeof msg.name === 'string' ? msg.name.trim().normalize('NFC') : '';
    check(nameOK(name),422,'invalid_name');
    if (p[action]?.slot === slot && p[action].name === name) return false;
    check(!p[action],409,'claimed');
    check(!data.grants.some(g => g.hash && g[action]?.slot === slot),409,'taken');
    p[action] = {slot,name};
  } else throw new Problem(422,'invalid_action');
  return true;
}

function createSupport({dir=process.env.TIDE_SUPPORT_DIR || path.join(os.homedir(),'.tide'),
                        url=process.env.TIDE_AFDIAN_URL, onChange, onRevision} = {}) {
  const home = path.resolve(dir), file = path.join(home,'support-v1.json'), lock = file+'.lock';
  const profile = normalizeURL(url);
  let cache, lastView;
  // The public GET on an unconfigured host leaves the filesystem untouched.
  function load() {
    outside(home);
    const info = fs.lstatSync(file,{throwIfNoEntry:false,bigint:true});
    if (!info) {
      check(!cache,503,'unavailable');
      return {format:1,version:0,grants:[]};
    }
    outside(fs.realpathSync(home));
    check(info.isFile(),503,'unavailable');
    const key = [info.ino, info.mtimeNs, info.size].join(':');
    if (cache?.key === key) return cache.data;
    const data = JSON.parse(fs.readFileSync(file,'utf8'));
    check(validData(data),503,'unavailable');
    cache = {key,data};
    return data;
  }
  function publish(data) {
    if ((!onChange && !onRevision) || lastView?.version === data.version) return;
    const view = display(data), previous = lastView;
    lastView = view;
    if (previous && ['flowers','trees','votes'].some(k => JSON.stringify(previous[k]) !== JSON.stringify(view[k]))) {
      try { onChange?.(view); } catch { /* A missed push is recoverable via GET. */ }
    } else if(previous) {
      // An opaque revision wakes other devices even if a rotation or
      // revocation didn't affect the public plots. No identities go to SSE.
      try { onRevision?.(data.version); } catch {}
    }
  }
  // Re-check the file for a separate operator process revoking a code.
  const refresh = () => { try { publish(load()); } catch { /* HTTP fails closed if unavailable. */ } };
  if (onChange || onRevision) refresh();
  const monitor = onChange || onRevision ? setInterval(refresh,3000).unref() : null;
  // Serialize a CLI and a running room. An interrupted write leaves the old
  // snapshot intact. Remove a stale .lock only with all writers stopped.
  function transaction(change) {
    outside(home);
    fs.mkdirSync(home,{recursive:true,mode:0o700});
    outside(fs.realpathSync(home));
    let fd;
    try { fd = fs.openSync(lock,'wx',0o600); }
    catch (error) { if (error.code === 'EEXIST') throw new Problem(503,'busy'); throw error; }
    let data, committed = false;
    try {
      data = structuredClone(load());
      if (change(data)) {
        data.version++;
        fs.writeFileSync(fd,JSON.stringify(data));
        fs.fsyncSync(fd);
        fs.closeSync(fd);
        fd = undefined;
        fs.renameSync(lock,file);
        committed = true;
        cache = null;
      }
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
      if (!committed) fs.unlinkSync(lock);
    }
    publish(data);
    return data;
  }

  // Trusted administration only. A future provider adapter calls issue()
  // after server-side verification, using the provider's stable order ID.
  function admin(action, order) {
    check(typeof order === 'string' && /^[a-zA-Z0-9_.:-]{1,128}$/.test(order),422,'invalid_reference');
    const ref = digest('order:'+order);
    let result;
    transaction(data => {
      let p = data.grants.find(g => g.ref === ref);
      if (action === 'issue') {
        check(!p,409,'duplicate_order');
        let serial;
        do { serial = randomBytes(4).toString('hex').toUpperCase(); }
        while (data.grants.some(g => g.serial === serial));
        p = {ref,serial,shell:false,card:false,flower:null,tree:null,vote:null};
        data.grants.push(p);
      }
      check(p && (action === 'issue' || p.hash),404,'not_active');
      result = {serial:p.serial};
      if (action === 'revoke') {
        Object.assign(p,{hash:null,flower:null,tree:null,vote:null,shell:false,card:false});
      } else {
        result.code = 'tide_'+randomBytes(24).toString('base64url');
        p.hash = digest(result.code);
      }
      return true;
    });
    return result;
  }
  function respond(data, hash) {
    const p = hash ? data.grants.find(g => g.hash === hash) : null;
    check(!hash || p,401,'invalid_code');
    return {...display(data), url:profile, me:p ? {
      serial:p.serial,shell:p.shell,card:p.card,flower:p.flower?.slot ?? null,
      tree:p.tree?.slot ?? null,vote:p.vote
    } : null};
  }
  const limits = new Map();
  function bucket(key) {
    const now = Date.now();
    let b = limits.get(key);
    if (!b || now >= b.end) {
      if (limits.size >= 4096) {
        for (const [id,v] of limits) if (now >= v.end) limits.delete(id);
        check(limits.size < 4096,429,'rate_limited');
      }
      b = {end:now+60000,count:0};
      limits.set(key,b);
    }
    return b;
  }
  function handle(req,res) {
    function send(status,body) {
      if (res.writableEnded || res.destroyed) return;
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',
        'X-Content-Type-Options':'nosniff','Vary':'Authorization'});
      res.end(JSON.stringify(body));
    }
    function fail(e) {
      if (e instanceof Problem) send(e.status,{error:e.message});
      else send(503,{error:'unavailable'});
    }
    try {
      const post = req.method === 'POST';
      check(post || req.method === 'GET',405,'method');
      const {authorization,origin,host} = req.headers;
      if (origin) {
        let peer;
        try { peer = new URL(origin); } catch {}
        check(peer && ['https:','http:'].includes(peer.protocol) && peer.host === host,403,'cross_origin');
      }
      const data = load();
      let hash;
      if (post || authorization !== undefined) {
        const match = /^Bearer (tide_[\w-]{32})$/.exec(authorization || '');
        if (match) hash = digest(match[1]);
        if (!hash || !data.grants.some(g => g.hash === hash)) {
          check(++bucket('ip:'+req.socket.remoteAddress).count <= 30,429,'rate_limited');
          throw new Problem(401,'invalid_code');
        }
      }
      if (!post) return send(200,respond(data,hash));
      check(++bucket(hash).count <= 90,429,'rate_limited');
      check(/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || ''),415,'json_required');
      let body = '', size = 0;
      req.setEncoding('utf8');
      req.on('data', chunk => { size += Buffer.byteLength(chunk); if (size <= 1024) body += chunk; });
      req.on('error',() => send(400,{error:'invalid_body'}));
      req.on('end',() => {
        if (res.destroyed || res.writableEnded) return;
        try {
          check(size <= 1024,413,'too_large');
          let msg;
          try { msg = JSON.parse(body); } catch {}
          check(msg && typeof msg === 'object' && !Array.isArray(msg),400,'invalid_body');
          const saved = transaction(draft => {
            // The credential may have changed while the request was arriving.
            const p = draft.grants.find(g => g.hash === hash);
            check(p,401,'invalid_code');
            return claim(draft,p,msg);
          });
          send(200,respond(saved,hash));
        } catch (error) { fail(error); }
      });
    } catch (error) { fail(error); }
  }
  return {handle,close:() => clearInterval(monitor),issue:o => admin('issue',o),
    rotate:o => admin('rotate',o),revoke:o => admin('revoke',o)};
}
module.exports = {createSupport};

if (require.main === module) {
  const [action,order] = process.argv.slice(2);
  if (!['issue','rotate','revoke'].includes(action) || process.argv.length !== 4) {
    console.error('用法  node support.cjs issue|rotate|revoke <订单参考>');
    process.exitCode = 1;
  } else {
    try { console.log(JSON.stringify(createSupport()[action](order))); }
    catch (e) { console.error(e instanceof Problem ? e.message : 'storage_error'); process.exitCode = 1; }
  }
}
