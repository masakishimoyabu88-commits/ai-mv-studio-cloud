import express from "express";
import multer from "multer";
import OpenAI from "openai";

const app = express();
const upload = multer({storage:multer.memoryStorage(), limits:{fileSize:24*1024*1024}});
const openai = new OpenAI({apiKey:process.env.OPENAI_API_KEY});

const norm = s => [...String(s||"").normalize("NFKC").toLowerCase()]
  .filter(c=>!/[\\s、。，．・「」『』（）()［］【】!?！？…ー—-]/u.test(c)).join("");

function alignLines(lyrics, words, duration=0) {
  const chars=[];
  for (const w of words||[]) {
    const token=norm(w.word||w.text||""); if(!token) continue;
    const a=Number(w.start)||0, b=Number(w.end)||a+.2, cs=[...token];
    cs.forEach((ch,i)=>chars.push({ch,start:a+(b-a)*i/cs.length,end:a+(b-a)*(i+1)/cs.length}));
  }
  const transcript=chars.map(x=>x.ch).join(""); let cursor=0,matched=0;
  const result=lyrics.map((text,i)=>{
    const q=norm(text), at=q?transcript.indexOf(q,cursor):-1;
    if(at>=0) {
      const start=chars[at].start,end=chars[at+q.length-1].end; cursor=at+q.length; matched++;
      return {text,start,end:Math.max(start+.15,end),matched:true};
    }
    const step=duration/Math.max(1,lyrics.length),start=step*i;
    return {text,start,end:Math.min(duration||start+3.5,start+step),matched:false};
  });
  return {lines:result,matched};
}

app.post("/api/align",upload.single("audio"),async(req,res)=>{
 try {
  if(!process.env.OPENAI_API_KEY) return res.status(503).json({error:"サーバーにOPENAI_API_KEYが設定されていません。"});
  if(!req.file) return res.status(400).json({error:"音声ファイルがありません。"});
  const lyrics=String(req.body.lyrics||"").split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(!lyrics.length) return res.status(400).json({error:"歌詞がありません。"});
  const transcript=await openai.audio.transcriptions.create({
   file:new File([req.file.buffer],req.file.originalname||"audio.mp3",{type:req.file.mimetype||"audio/mpeg"}),
   model:"whisper-1",response_format:"verbose_json",timestamp_granularities:["word"],language:"ja",
   prompt:lyrics.join("\n").slice(0,800)
  });
  const out=alignLines(lyrics,transcript.words||[],Number(transcript.duration)||0);
  res.json({...out,duration:transcript.duration||null,note:"一致しない歌詞は仮配置です。歌唱・コーラス・長音では誤差が出るため確認してください。"});
 } catch(e) { console.error(e);res.status(500).json({error:e.message||"音声解析に失敗しました。"}); }
});
app.listen(process.env.PORT||3000,()=>console.log("AI MV Studio API ready"));
