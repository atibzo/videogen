import express from "express";
import fs from "fs";
import path from "path";
import OpenAI from "openai";

const app = express();
const PORT = 5000;
const outputsDir = path.resolve("outputs");
if (!fs.existsSync(outputsDir)) fs.mkdirSync(outputsDir);

app.use(express.json({ limit: "20mb" }));
app.use("/outputs", express.static(outputsDir));

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// === MAIN GENERATE FUNCTION ===
async function generateVideoFromJSON(body) {
  const prompt =
    body.prompt || body.scene?.prompt || body.description || body.text;

  if (!prompt) throw new Error("Missing required field 'prompt'.");

  console.log("🎬 Generating video with prompt:", prompt);

  // Correct v4 call — videos are generated through the beta.videos namespace
  const result = await client.beta.videos.generate({
    model: body.model || "gpt-4o-mini-tts", // Replace with actual Sora model when available
    prompt,
    duration: body.duration || "15s",
    aspect_ratio: body.aspect_ratio || "16:9",
    fps: body.fps || 24,
  });

  // The SDK returns a file-like stream; write to outputs/final.mp4
  const finalPath = path.join(outputsDir, "final.mp4");
  const file = await result.arrayBuffer();
  fs.writeFileSync(finalPath, Buffer.from(file));
  console.log("✅ Saved:", finalPath);
  return "/outputs/final.mp4";
}

// === API ENDPOINT ===
app.post("/api/render", async (req, res) => {
  try {
    const out = await generateVideoFromJSON(req.body);
    res.json({ success: true, output: out });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// === FRONTEND DASHBOARD ===
app.get("/", (req, res) => {
  res.send(`
<html>
<head>
<title>Sora Runner</title>
<style>
  body{background:#0b0b0b;color:#f1f1f1;font-family:monospace;padding:40px;text-align:center;}
  textarea{width:90%;height:220px;background:#111;color:#0f0;border:1px solid #333;
           border-radius:6px;padding:10px;font-size:13px;}
  button{background:#00b050;color:white;border:none;border-radius:6px;
         padding:10px 25px;margin-top:15px;cursor:pointer;font-weight:bold;}
  video{width:80%;margin-top:25px;border-radius:12px;}
  #status{margin-top:15px;color:#ccc;}
</style>
</head>
<body>
  <h2>🎥 Sora Runner Dashboard</h2>
  <p>Paste your JSON prompt below and click Generate.</p>
  <textarea id="jsonInput"
    placeholder='{"prompt": "Cinematic drone shot over the Taj Mahal at sunrise", "duration": "15s"}'></textarea>
  <br><button onclick="submitJSON()">Generate</button>
  <div id="status"></div>
  <video id="video" controls autoplay loop style="display:none;"></video>
<script>
async function submitJSON(){
  const txt=document.getElementById("jsonInput").value;
  try{
    const data=JSON.parse(txt);
    document.getElementById("status").innerText="⏳ Rendering...";
    const res=await fetch("/api/render",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify(data)
    });
    const result=await res.json();
    if(result.success){
      const v=document.getElementById("video");
      v.src=result.output+"?t="+Date.now();
      v.style.display="block";
      document.getElementById("status").innerText="✅ Done";
    }else{
      document.getElementById("status").innerText="❌ "+result.error;
    }
  }catch(e){
    document.getElementById("status").innerText="❌ Invalid JSON";
  }
}
</script>
</body>
</html>`);
});

app.listen(PORT, () =>
  console.log(`✅ Open in browser → http://localhost:${PORT}`)
);
