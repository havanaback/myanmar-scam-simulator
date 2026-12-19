// Windows can reserve a port even when no process is listening on it.
const net=require('node:net')
function probe(port){
 return new Promise((resolve,reject)=>{
  const socket=net.createServer()
  socket.once('error',reject)
  socket.listen({host:'127.0.0.1',port,exclusive:true},()=>{
   const actual=socket.address().port
   socket.close(()=>resolve(actual))
  })
 })
}
module.exports=async function localPort(preferred){
 try{return await probe(preferred)}
 catch(error){
  if(!['EADDRINUSE','EACCES'].includes(error.code))throw error
  return probe(0)
 }
}
