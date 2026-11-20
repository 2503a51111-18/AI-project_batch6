const {DatabaseSync}=require('node:sqlite');
const fs=require('fs'),path=require('path');
const dir=process.env.WANDERLY_DATA_DIR||path.join(__dirname,'data');fs.mkdirSync(dir,{recursive:true});
const db=new DatabaseSync(path.join(dir,'wanderly.sqlite'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
CREATE TABLE IF NOT EXISTS records (kind TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(kind,id));
CREATE TABLE IF NOT EXISTS metadata (id TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, event TEXT NOT NULL, at TEXT NOT NULL, detail TEXT NOT NULL);`);
const get=db.prepare('SELECT data FROM records WHERE kind=? AND id=?');
const put=db.prepare('INSERT INTO records(kind,id,data) VALUES(?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data');
class PersistentMap{
constructor(kind){this.kind=kind;}get(id){const r=get.get(this.kind,String(id));return r?JSON.parse(r.data):undefined;}set(id,value){put.run(this.kind,String(id),JSON.stringify(value));return this;}delete(id){db.prepare('DELETE FROM records WHERE kind=? AND id=?').run(this.kind,String(id));}*[Symbol.iterator](){for(const r of db.prepare('SELECT id,data FROM records WHERE kind=?').all(this.kind))yield[r.id,JSON.parse(r.data)];}}
const state=()=>{const r=db.prepare("SELECT data FROM metadata WHERE id='state'").get();return r?JSON.parse(r.data):null;};
const saveState=s=>db.prepare("INSERT INTO metadata(id,data) VALUES('state',?) ON CONFLICT(id) DO UPDATE SET data=excluded.data").run(JSON.stringify(s));
const audit=(event,detail)=>db.prepare('INSERT INTO audit(event,at,detail) VALUES(?,?,?)').run(event,new Date().toISOString(),JSON.stringify(detail));
function atomic(fn){db.exec('BEGIN IMMEDIATE');try{const v=fn();db.exec('COMMIT');return v;}catch(e){db.exec('ROLLBACK');throw e;}}
module.exports={db,PersistentMap,state,saveState,audit,atomic};
