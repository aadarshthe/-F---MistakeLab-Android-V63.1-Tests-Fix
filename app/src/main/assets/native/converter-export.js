/* Isolated converter export adapter. No Android JS interface is exposed. */
(() => {
  if(window.__mlExport)return;
  let queue=null,busy=false,epoch=0;
  const max=15*1024*1024;
  const clear=()=>{epoch++;queue=null;busy=false;};
  async function capture(raw,name){
    if(busy||queue)return;
    let u;try{u=new URL(raw,location.href);}catch(_){return;}
    if(!['blob:','data:'].includes(u.protocol)&&!(u.origin===location.origin&&u.pathname.startsWith('/MistakeLab-PYQ-Converter/')))return;
    const ticket=++epoch;busy=true;
    try{
      const response=await fetch(u.href,{redirect:'error',credentials:'same-origin'});
      if(!response.ok)throw Error('Export could not be read.');
      const stated=Number(response.headers.get('content-length')||0);
      if(stated>max)throw Error('Export exceeds the 15 MB limit.');
      let blob;
      if(response.body?.getReader){
        const stream=response.body.getReader(),parts=[];let size=0;
        while(true){const {done,value}=await stream.read();if(done)break;size+=value.byteLength;
          if(size>max){await stream.cancel();throw Error('Export exceeds the 15 MB limit.');}parts.push(value);}
        blob=new Blob(parts,{type:response.headers.get('content-type')||'application/octet-stream'});
      }else blob=await response.blob();
      if(blob.size>max)throw Error('Export exceeds the 15 MB limit.');
      const reader=new FileReader();
      reader.onload=()=>{if(ticket===epoch)queue={name:name||'mistakelab-export',mime:blob.type||'application/octet-stream',data:String(reader.result).split(',')[1]};};
      reader.onerror=()=>{if(ticket===epoch)queue={error:'Could not read the export.'};};
      reader.readAsDataURL(blob);
    }catch(e){if(ticket===epoch)queue={error:String(e.message||'Could not read the export.')};}
  }
  function intercept(a){
    const href=a.href;
    if(!href||(!a.hasAttribute('download')&&!(href.startsWith('blob:')||href.startsWith('data:'))))return false;
    if(!href.startsWith('blob:')&&!href.startsWith('data:')&&!(a.origin===location.origin&&a.pathname.startsWith('/MistakeLab-PYQ-Converter/')))return false;
    capture(href,a.download||'mistakelab-export');return true;
  }
  const click=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(intercept(this))return;return click.call(this);};
  document.addEventListener('click',e=>{const a=e.target.closest?.('a');if(a&&intercept(a))e.preventDefault();},true);
  window.__mlExport=Object.freeze({capture,clear,info:()=>queue?(queue.error?{error:queue.error}:{name:queue.name,mime:queue.mime,length:queue.data.length}):null,chunk:(a,b)=>queue?.data?.slice(a,b)||''});
})();
