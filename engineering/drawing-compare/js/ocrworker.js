let api,M
onmessage=async e=>{const d=e.data
 try{
  if(d.core){
   if(d.core!=='inside')importScripts(d.core)
   M=await TesseractCore({TesseractProgress(){},print(){},printErr(){}})
   M.FS.writeFile('eng.traineddata',new Uint8Array(d.lang))
   M.FS.writeFile('cfg','load_system_dawg 0\nload_freq_dawg 0\nload_punc_dawg 0\nload_number_dawg 0\n')
   api=new M.TessBaseAPI();const r=api.Init('.','eng',1,'cfg');if(r)throw Error('init '+r)
   api.SetVariable('tessedit_char_blacklist','—–_~|«»“”‘’€¥£©®™§');api.SetVariable('user_defined_dpi','300');api.SetPageSegMode(6)
   postMessage({ok:1})
  }else{
   api.SetPageSegMode(d.mode);M.FS.writeFile('/input',new Uint8Array(d.img));api.SetImageFile(0);api.Recognize(null)
   postMessage({tsv:api.GetTSVText(0)})
  }
 }catch(x){postMessage({err:String(x)})}
}
