// Adapted from 3D Lab · QSOL-IMC, site/src/archive.js at
// 870b2ccfacd05aa6c5648a1d7191ae7381a9c019. Copyright 2026 Trent Slade
// and contributors. Apache-2.0. Integrated into WMF's inline module,
// with a Foundry-specific error. See docs/WMF-R008.md and LICENSE.
// A deliberately small ZIP profile for 3D Lab projects. Stored entries only,
// fixed timestamps, generated ASCII paths, no ZIP64, descriptors or extra fields.
// The reader checks the local headers and directory against the same layout.
const encode=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  for(let bit=0;bit<8;bit++)i=(i>>>1)^((i&1)?0xedb88320:0);
  return i;
});
function crc32(bytes){
  let c=0xffffffff;
  for(let i=0;i<bytes.length;i++)c=crcTable[(c^bytes[i])&255]^(c>>>8);
  return (c^0xffffffff)>>>0;
}
function header(name,data,offset){
  const path=encode.encode(name),size=data.length;
  const local=new Uint8Array(30+path.length),v=new DataView(local.buffer);
  v.setUint32(0,0x04034b50,true);
  v.setUint16(4,20,true);
  v.setUint16(12,33,true); // 1980-01-01
  v.setUint32(14,crc32(data),true);
  v.setUint32(18,size,true);
  v.setUint32(22,size,true);
  v.setUint16(26,path.length,true);
  local.set(path,30);
  const directory=new Uint8Array(46+path.length),d=new DataView(directory.buffer);
  d.setUint32(0,0x02014b50,true);
  d.setUint16(4,20,true);
  directory.set(local.subarray(4,30),6);
  d.setUint32(42,offset,true);
  directory.set(path,46);
  return {local,directory};
}
function footer(count,size,offset){
  const bytes=new Uint8Array(22),d=new DataView(bytes.buffer);
  d.setUint32(0,0x06054b50,true);
  d.setUint16(8,count,true);d.setUint16(10,count,true);
  d.setUint32(12,size,true);d.setUint32(16,offset,true);
  return bytes;
}
function writeArchive(entries){
  const parts=[],directory=[];
  let offset=0,size=0;
  for(const [path,data] of entries){
    const h=header(path,data,offset);
    parts.push(h.local,data);directory.push(h.directory);
    size+=h.directory.length;offset+=h.local.length+data.length;
  }
  return new Blob([...parts,...directory,footer(entries.length,size,offset)],{type:'application/zip'});
}
function readArchive(bytes,paths){
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  function check(ok){if(!ok)throw Error('Damaged or unsupported ZIP. Open the original downloaded archive.');}
  let offset=0;
  function match(expected){
    check(expected.every((value,i)=>bytes[offset+i]===value));
    offset+=expected.length;
  }
  const end=bytes.length-22;
  check(end>=0&&v.getUint32(end,true)===0x06054b50);
  const count=v.getUint16(end+10,true);
  check(count>=2&&count<=paths.length);
  const files=[],directory=[];
  for(const [name,limit] of paths.slice(0,count)){
    check(offset+30<=end);
    const size=v.getUint32(offset+18,true),start=offset+30+name.length;
    check(size>0&&size<=limit&&start+size<=end);
    const data=bytes.subarray(start,start+size);
    const h=header(name,data,offset);
    match(h.local);offset+=size;
    directory.push(h.directory);files.push(data);
  }
  const start=offset;
  for(const entry of directory)match(entry);
  check(offset===end);
  match(footer(count,end-start,start));
  return files;
}
