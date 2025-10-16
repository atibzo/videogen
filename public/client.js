const runBtn = document.getElementById("runBtn");
const scenesDiv = document.getElementById("scenes");
const finalDiv = document.getElementById("final");
const statusDiv = document.getElementById("status");

let ws = null;

// WebSocket connection function
function connectWebSocket() {
  try {
    ws = new WebSocket("ws://localhost:5000/progress");
    
    ws.onopen = () => {
      console.log("WebSocket connected");
      statusDiv.innerText = "Connected to server";
      statusDiv.className = "status success";
    };
    
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "status") {
          statusDiv.innerText = msg.text;
          statusDiv.className = "status";
        } else if (msg.type === "sceneDone") {
          const el = document.createElement("div");
          el.className = "scene";
          el.innerHTML = `<h4>${msg.id}</h4><video controls src="${msg.file}" autoplay muted></video>`;
          scenesDiv.appendChild(el);
        } else if (msg.type === "done") {
          finalDiv.innerHTML = `<h3>✅ Final video ready:</h3><video controls src="${msg.file}" autoplay></video>`;
          statusDiv.innerText = "Video generation completed successfully!";
          statusDiv.className = "status success";
        } else if (msg.type === "error") {
          finalDiv.innerHTML = `<p style="color:red">Error: ${msg.text}</p>`;
          statusDiv.innerText = `Error: ${msg.text}`;
          statusDiv.className = "status error";
        }
      } catch (error) {
        console.error("Error parsing WebSocket message:", error);
        finalDiv.innerHTML = `<p style="color:red">Error parsing server message</p>`;
      }
    };
    
    ws.onclose = () => {
      console.log("WebSocket disconnected");
      statusDiv.innerText = "Disconnected from server";
      statusDiv.className = "status error";
    };
    
    ws.onerror = (error) => {
      console.error("WebSocket error:", error);
      statusDiv.innerText = "WebSocket connection error";
      statusDiv.className = "status error";
    };
  } catch (error) {
    console.error("Failed to create WebSocket connection:", error);
    statusDiv.innerText = "Failed to connect to server";
    statusDiv.className = "status error";
  }
}

// Initialize WebSocket connection
connectWebSocket();

runBtn.onclick = async () => {
  try {
    scenesDiv.innerHTML = "";
    finalDiv.innerHTML = "";
    statusDiv.innerText = "Starting...";
    statusDiv.className = "status";
    runBtn.disabled = true;
    runBtn.innerText = "Generating...";
    
    const jsonInput = document.getElementById("jsonInput").value.trim();
    if (!jsonInput) {
      statusDiv.innerText = "Please enter JSON input";
      statusDiv.className = "status error";
      runBtn.disabled = false;
      runBtn.innerText = "Generate Video";
      return;
    }
    
    let json;
    try {
      json = JSON.parse(jsonInput);
    } catch (error) {
      statusDiv.innerText = `Invalid JSON format: ${error.message}`;
      statusDiv.className = "status error";
      runBtn.disabled = false;
      runBtn.innerText = "Generate Video";
      return;
    }
    
    // Ensure we have a valid prompt
    if (!json.prompt && !json.scene?.prompt && !json.description && !json.text) {
      statusDiv.innerText = "JSON must contain a 'prompt' field";
      statusDiv.className = "status error";
      runBtn.disabled = false;
      runBtn.innerText = "Generate Video";
      return;
    }
    
    const response = await fetch("/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(json)
    });
    
    const result = await response.json();
    if (!result.success) {
      statusDiv.innerText = `Server error: ${result.error}`;
      statusDiv.className = "status error";
    } else {
      statusDiv.innerText = "Generation started...";
      statusDiv.className = "status";
    }
    
    runBtn.disabled = false;
    runBtn.innerText = "Generate Video";
  } catch (error) {
    console.error("Error during generation:", error);
    statusDiv.innerText = `Error: ${error.message}`;
    statusDiv.className = "status error";
    runBtn.disabled = false;
    runBtn.innerText = "Generate Video";
  }
};
