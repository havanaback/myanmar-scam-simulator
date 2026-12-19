const {ipcRenderer,contextBridge}=require('electron')
contextBridge.exposeInMainWorld('line',{
 call:(op,val)=>ipcRenderer.invoke('switch',op,val),
 on:(name,cb)=>{if(['state','piece','audio','download','config','rejected'].includes(name))ipcRenderer.on(name,(_,data)=>cb(data))}
})
