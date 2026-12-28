// A directly opened HTML file makes no requests. The optional localhost
// edition writes exports next to the studio, independent of Downloads.
const key=document.querySelector('meta[name="forma-local"]')?.content
export async function save(blob,name){
   const extension=name.split('.').pop().toLowerCase()
   if(key&&location.protocol==='http:'&&location.hostname==='127.0.0.1'&&['png','webm','mp4','json'].includes(extension)){
     try{
       const response=await fetch('/save/'+extension,{method:'POST',body:blob,headers:{'X-Forma-Save':key},redirect:'error',credentials:'omit'})
       if(response.status===201){
          const receipt=await response.json()
          return '已保存到 '+receipt.path
       }
     }catch{}
   }
   const a=document.createElement('a'),url=URL.createObjectURL(blob)
   a.href=url;a.download=name
   const target=document.querySelector('dialog[open]')||document.body
   target.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(url),45000)
   return '已请求浏览器保存 '+extension.toUpperCase()+' 文件'
}
