// admin-logic.js — Admin dashboard logic using Firebase

import { db } from "./firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const LISTING_DOC = doc(db, "listings", "main");

let currentMedia = []; // Array of { url, type } objects

// ─── Load current data into form ───────────────────────────────────────────

async function loadAdmin() {
  try {
    const snap = await getDoc(LISTING_DOC);
    if (snap.exists()) {
      const data = snap.data();
      document.getElementById("title").value = data.title || "";
      document.getElementById("location").value = data.location || "";
      document.getElementById("price").value = data.price || "";
      document.getElementById("bedrooms").value = data.bedrooms || "1";
      document.getElementById("bathrooms").value = data.bathrooms || "1";
      document.getElementById("unitsAvailable").value = data.unitsAvailable || "0";
      document.getElementById("description").value = data.description || "";
      currentMedia = data.media || [];
      renderPreviews();
    }
  } catch (err) {
    console.error("Error loading admin data:", err);
  }
}

// ─── Render media previews ─────────────────────────────────────────────────

function renderPreviews() {
  const container = document.getElementById("preview-images");
  if (currentMedia.length === 0) {
    container.innerHTML = `<p style="color:var(--muted); font-size:0.85rem;">No media uploaded yet.</p>`;
    return;
  }
  container.innerHTML = currentMedia
    .map((item, i) => {
      const isVideo = item.type === "video";
      const media = isVideo
        ? `<video src="${item.url}" style="width:100px;height:100px;object-fit:cover;border-radius:8px;" controls></video>`
        : `<img src="${item.url}" alt="media ${i}" style="width:100px;height:100px;object-fit:cover;border-radius:8px;">`;
      return `<div style="position:relative;display:inline-block;">
        ${media}
        <button onclick="removeMedia(${i})" title="Remove" style="position:absolute;top:4px;right:4px;background:rgba(0,0,0,0.6);color:#fff;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:0.75rem;line-height:20px;text-align:center;">✕</button>
      </div>`;
    })
    .join("");
}

// Expose globally for onclick handlers
window.removeMedia = function (index) {
  currentMedia.splice(index, 1);
  renderPreviews();
};

// ─── Compress and Upload Files as Base64 ──────────────────────────────────

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        
        // Compress as JPEG to save space in Firestore
        const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
        resolve({ url: dataUrl, type: "image" });
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

async function uploadFiles(files) {
  const statusEl = document.getElementById("upload-status");
  statusEl.innerText = "Compressing and saving images...";
  statusEl.style.color = "var(--foreground)";

  const validFiles = Array.from(files).filter(f => f.type.startsWith("image/"));
  if (validFiles.length < files.length) {
    alert("Notice: Videos have been disabled. Only images will be uploaded.");
  }

  try {
    const compressions = validFiles.map(file => compressImage(file));
    const results = await Promise.all(compressions);
    
    currentMedia.push(...results);
    renderPreviews();
    
    statusEl.innerText = `✓ ${results.length} image(s) processed. Remember to click "Save Changes"!`;
    statusEl.style.color = "var(--success)";
  } catch (err) {
    console.error("Image processing failed:", err);
    statusEl.innerText = "Failed to process images.";
    statusEl.style.color = "var(--danger)";
  }
}

// ─── Save listing to Firestore ─────────────────────────────────────────────

async function saveListing(e) {
  e.preventDefault();
  const saveBtn = document.getElementById("save-btn");
  saveBtn.disabled = true;
  saveBtn.innerText = "Saving...";

  const data = {
    title: document.getElementById("title").value,
    location: document.getElementById("location").value,
    price: document.getElementById("price").value,
    bedrooms: document.getElementById("bedrooms").value,
    bathrooms: document.getElementById("bathrooms").value,
    unitsAvailable: document.getElementById("unitsAvailable").value,
    description: document.getElementById("description").value,
    media: currentMedia,
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(LISTING_DOC, data);
    saveBtn.innerText = "✓ Saved!";
    setTimeout(() => {
      saveBtn.disabled = false;
      saveBtn.innerText = "Save Changes";
    }, 2000);
  } catch (err) {
    console.error("Save failed:", err);
    saveBtn.innerText = "Error — Try Again";
    saveBtn.disabled = false;
  }
}

// ─── Boot ──────────────────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  loadAdmin();

  document.getElementById("image-upload").addEventListener("change", (e) => {
    if (e.target.files.length > 0) uploadFiles(e.target.files);
  });

  document.getElementById("admin-form").addEventListener("submit", saveListing);
});
