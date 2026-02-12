lucide.createIcons();
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

let faceBase64 = "";
let qrcodeInstance = null;

function handleImage(input) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        faceBase64 = e.target.result;
        document.getElementById('facePreview').src = faceBase64;
        document.getElementById('facePreview').classList.remove('hidden');
        document.getElementById('imagePlaceholder').classList.add('hidden');
    };
    reader.readAsDataURL(file);
}

async function handlePDF(input) {
    const file = input.files[0];
    if (!file) return;
    document.getElementById('pdfStatus').innerText = "Reading PDF...";
    const reader = new FileReader();
    reader.onload = async function() {
        const typedarray = new Uint8Array(this.result);
        const pdf = await pdfjsLib.getDocument(typedarray).promise;
        let fullText = "";
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const content = await page.getTextContent();
            fullText += content.items.map(item => item.str).join(" ") + "\n";
        }
        document.getElementById('extractedText').value = fullText;
        document.getElementById('pdfStatus').innerText = "✅ PDF Loaded";
    };
    reader.readAsArrayBuffer(file);
}

async function generatePortfolio() {
    const text = document.getElementById('extractedText').value;
    if (!text || !faceBase64) return alert("Please upload both Portrait and Resume.");

    const btn = document.getElementById('genBtn');
    const loader = document.getElementById('loader');
    const icon = document.getElementById('btnIcon');

    btn.disabled = true;
    loader.style.display = "block";
    icon.style.display = "none";

    const sysPrompt = `Act as a Senior Web Architect. Generate a COMPLETE, RESPONSIVE 1-page portfolio. 
    Requirements:
    - Navbar must have a working 4-line mobile menu.
    - Profile image: Use src="USER_PORTRAIT".
    - Dark theme: #030712.
    - Mention skills, name, education, and projects from the data.
    - Output ONLY valid HTML/Tailwind.`;

    try {
        const response = await fetch("/.netlify/functions/generate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: text, prompt: sysPrompt })
        });

        const data = await response.json();
        let code = data.choices[0].message.content;
        const match = code.match(/<!DOCTYPE html>([\s\S]*?)<\/html>/i);
        if (match) code = match[0];

        code = code.replace(/USER_PORTRAIT/g, faceBase64);
        document.getElementById('preview').srcdoc = code;
        window.lastCode = code;

        updateQRCode(code);
    } catch (err) {
        alert("Generation Error. Make sure you linked GitHub to Netlify.");
    } finally {
        btn.disabled = false;
        loader.style.display = "none";
        icon.style.display = "block";
    }
}

function updateQRCode(code) {
    const qrContainer = document.getElementById('qrcode');
    qrContainer.innerHTML = "";
    document.getElementById('qrSection').classList.remove('hidden');
    qrContainer.style.display = "inline-block";
    const blob = new Blob([code], {type: 'text/html'});
    const url = URL.createObjectURL(blob);
    new QRCode(qrContainer, { text: url, width: 100, height: 100 });
}

function setDevice(type) {
    const iframe = document.getElementById('preview');
    if(type === 'mobile') iframe.classList.add('mobile-view');
    else iframe.classList.remove('mobile-view');
}

function downloadCode() {
    if(!window.lastCode) return alert("Generate first.");
    const blob = new Blob([window.lastCode], {type: 'text/html'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = "portfolio.html";
    a.click();
}