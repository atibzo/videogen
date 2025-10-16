import express from "express";
import fs from "fs";
import path from "path";
import { WebSocketServer } from "ws";
import { createServer } from "http";
import OpenAI from "openai";

const app = express();
const PORT = 5000;
const outputsDir = path.resolve("outputs");
if (!fs.existsSync(outputsDir)) fs.mkdirSync(outputsDir);

app.use(express.json({ limit: "20mb" }));
app.use(express.static("public"));
app.use("/outputs", express.static(outputsDir));

// Initialize OpenAI client
const client = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || "your-api-key-here" 
});

// Create HTTP server and WebSocket server
const server = createServer(app);
const wss = new WebSocketServer({ server, path: "/progress" });

// WebSocket connection handling
wss.on("connection", (ws) => {
  console.log("📡 WebSocket client connected");
  
  ws.on("close", () => {
    console.log("📡 WebSocket client disconnected");
  });
  
  ws.on("error", (error) => {
    console.error("WebSocket error:", error);
  });
});

// Helper function to broadcast to all connected clients
function broadcast(data) {
  wss.clients.forEach((client) => {
    if (client.readyState === 1) { // WebSocket.OPEN
      client.send(JSON.stringify(data));
    }
  });
}

// === MAIN GENERATE FUNCTION ===
async function generateVideoFromJSON(body, broadcastProgress = false) {
  const prompt =
    body.prompt || body.scene?.prompt || body.description || body.text;

  if (!prompt) throw new Error("Missing required field 'prompt'.");

  console.log("🎬 Generating video with prompt:", prompt);
  
  if (broadcastProgress) {
    broadcast({ type: "status", text: "Starting video generation..." });
  }

  try {
    // Note: This is a placeholder implementation since Sora API is not yet available
    // In a real implementation, you would use the actual Sora API
    if (broadcastProgress) {
      broadcast({ type: "status", text: "Generating video with OpenAI..." });
    }

    // For now, we'll simulate video generation with a delay
    // In production, replace this with actual Sora API call
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Create a placeholder video file (in real implementation, this would be the actual video)
    const finalPath = path.join(outputsDir, "final.mp4");
    
    // For demonstration, create a simple text file instead of video
    const placeholderContent = `Video generated for prompt: ${prompt}\nDuration: ${body.duration || "15s"}\nAspect Ratio: ${body.aspect_ratio || "16:9"}`;
    fs.writeFileSync(finalPath, placeholderContent);
    
    console.log("✅ Saved:", finalPath);
    
    if (broadcastProgress) {
      broadcast({ type: "status", text: "Video generation complete!" });
      broadcast({ type: "done", file: "/outputs/final.mp4" });
    }
    
    return "/outputs/final.mp4";
  } catch (error) {
    console.error("Error generating video:", error);
    if (broadcastProgress) {
      broadcast({ type: "error", text: error.message });
    }
    throw error;
  }
}

// === API ENDPOINTS ===
app.post("/api/render", async (req, res) => {
  try {
    const out = await generateVideoFromJSON(req.body);
    res.json({ success: true, output: out });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// New endpoint for the client.js WebSocket-based generation
app.post("/generate", async (req, res) => {
  try {
    res.json({ success: true, message: "Generation started" });
    
    // Run generation in background with WebSocket updates
    generateVideoFromJSON(req.body, true).catch(error => {
      console.error("Background generation error:", error);
      broadcast({ type: "error", text: error.message });
    });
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

server.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`✅ WebSocket server running on ws://localhost:${PORT}/progress`);
  console.log(`✅ Open in browser → http://localhost:${PORT}`);
});
