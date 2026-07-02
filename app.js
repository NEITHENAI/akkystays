// app.js — Public page logic using Firebase

import { db } from "./firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const LISTING_DOC = doc(db, "listings", "main");

// ─── Render Public Page ────────────────────────────────────────────────────

async function loadPublicPage() {
  if (!document.getElementById("apt-title")) return;

  try {
    const snap = await getDoc(LISTING_DOC);
    const data = snap.exists() ? snap.data() : {};

    document.getElementById("apt-title").innerText = data.title || "AKKY STAYS";
    document.getElementById("apt-location").innerText = data.location || "City Center";
    document.getElementById("apt-price").innerText = data.price || "—";

    if (document.getElementById("apt-rooms-info")) {
      const beds = data.bedrooms || 1;
      const baths = data.bathrooms || 1;
      const bedText = beds == 1 ? "1 bedroom" : `${beds} bedrooms`;
      const bathText = baths == 1 ? "1 bath" : `${baths} baths`;
      document.getElementById("apt-rooms-info").innerText = `${bedText} • ${bathText}`;
    }

    if (document.getElementById("apt-description")) {
      document.getElementById("apt-description").innerHTML = `<p>${data.description || ""}</p>`;
    }

    // Units available
    const unitsEl = document.getElementById("apt-units");
    const reserveBtn = document.getElementById("reserve-btn");
    if (unitsEl) {
      const units = parseInt(data.unitsAvailable) || 0;
      if (units > 0) {
        unitsEl.innerText = `${units} unit${units > 1 ? "s" : ""} available`;
        unitsEl.style.color = "var(--success)";
        reserveBtn.addEventListener("click", () => {
          document.getElementById("contact-footer").scrollIntoView({ behavior: "smooth" });
          setTimeout(() => {
            const cs = document.querySelector(".contact-section");
            cs.style.transition = "transform 0.3s ease";
            cs.style.transform = "scale(1.02)";
            setTimeout(() => (cs.style.transform = "scale(1)"), 300);
          }, 500);
        });
      } else {
        unitsEl.innerText = "Currently unavailable";
        unitsEl.style.color = "var(--danger)";
        reserveBtn.disabled = true;
        reserveBtn.innerText = "Sold Out";
        reserveBtn.style.opacity = "0.5";
        reserveBtn.style.cursor = "not-allowed";
      }
    }

    // Gallery
    const gallery = document.getElementById("image-gallery");
    if (gallery) {
      const media = data.media || [];
      if (media.length === 0) {
        gallery.innerHTML = `<div style="padding:3rem; color:var(--muted); text-align:center; grid-column:1/-1;">No media uploaded yet.</div>`;
      } else {
        gallery.innerHTML = media
          .map((item, i) => {
            const isVideo = item.type === "video" || /\.(mp4|webm|ogg)$/i.test(item.url);
            const cls = `gallery-item${i === 0 ? " gallery-main" : ""}`;
            return isVideo
              ? `<video src="${item.url}" class="${cls}" controls></video>`
              : `<img src="${item.url}" class="${cls}" alt="View ${i}">`;
          })
          .join("");
      }
    }
  } catch (err) {
    console.error("Error loading listing:", err);
  }
}

// ─── Admin Login (embedded in footer) ─────────────────────────────────────

function initAdminLogin() {
  const form = document.getElementById("public-admin-login");
  if (!form) return;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("admin-email").value;
    const password = document.getElementById("admin-password").value;
    if (email === "admin@akky.com" && password === "akkyjinja1$") {
      window.location.href = "admin.html";
    } else {
      document.getElementById("login-error").style.display = "block";
    }
  });
}

// ─── Boot ──────────────────────────────────────────────────────────────────

loadPublicPage();
initAdminLogin();
