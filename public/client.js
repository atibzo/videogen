const runBtn = document.getElementById("runBtn");
const scenesDiv = document.getElementById("scenes");
const finalDiv = document.getElementById("final");

const ws = new WebSocket("ws://localhost:5000/progress");
ws.onmessage = (e) => {
  const msg = JSON.parse(e.data);
  if (msg.type === "status") {
    finalDiv.innerText = msg.text;
  } else if (msg.type === "sceneDone") {
    const el = document.createElement("div");
    el.className = "scene";
    el.innerHTML = `<h4>${msg.id}</h4><video controls src="/${msg.file}" autoplay muted></video>`;
    scenesDiv.appendChild(el);
  } else if (msg.type === "done") {
    finalDiv.innerHTML = `<h3>✅ Final video ready:</h3><video controls src="/${msg.file}" autoplay></video>`;
  } else if (msg.type === "error") {
    finalDiv.innerHTML = `<p style="color:red">Error: ${msg.text}</p>`;
  }
};

runBtn.onclick = async () => {
  scenesDiv.innerHTML = "";
  finalDiv.innerText = "Starting...";
  const json = JSON.parse(document.getElementById("jsonInput").value);
  await fetch("/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(json)
  });
};
