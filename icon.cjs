const fs=require('fs'),R=require('resedit')
const ico='assets/icon.ico'
if(require.main===module){
 const sizes=[16,24,32,48,64,128,256],chunks=[]
 const b=Buffer.alloc(6+16*sizes.length)
 b.writeUInt16LE(1,2);b.writeUInt16LE(sizes.length,4)
 let p=b.length
 sizes.forEach((w,i)=>{
 const a=new (require('@resvg/resvg-js').Resvg)(fs.readFileSync('assets/logo.svg'),{fitTo:{mode:'width',value:w}}).render().asPng()
 const o=6+i*16;b[o]=b[o+1]=w%256;b.writeUInt16LE(1,o+4);b.writeUInt16LE(32,o+6)
 b.writeUInt32LE(a.length,o+8);b.writeUInt32LE(p,o+12);chunks.push(a);p+=a.length
 })
 fs.writeFileSync(ico,Buffer.concat([b,...chunks]))
}
module.exports=async ctx=>{
 const bin=ctx.appOutDir+'/'+ctx.packager.appInfo.productFilename+'.exe'
 const exe=R.NtExecutable.from(fs.readFileSync(bin),{ignoreCert:true}), res=R.NtExecutableResource.from(exe)
 const icons=R.Data.IconFile.from(fs.readFileSync(ico)).icons.map(i=>i.data)
 for(const g of res.entries.filter(e=>e.type===14))R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,icons)
 for(const v of R.Resource.VersionInfo.fromEntries(res.entries)){
 v.setFileVersion(1,5,0,0);v.setProductVersion(1,5,0,0)
 for(const lang of v.getAvailableLanguages())v.setStringValues(lang,{ProductName:'缅甸诈骗器',FileDescription:'缅甸诈骗器',CompanyName:'Midnight Switchboard',OriginalFilename:'缅甸诈骗器.exe'})
 v.outputToResourceEntries(res.entries)
 }
 res.outputResource(exe);fs.writeFileSync(bin,Buffer.from(exe.generate()))
}
