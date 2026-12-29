(function () {
  const data = window.PORTFOLIO;
  const paintings = data.paintings;

  const $ = (sel) => document.querySelector(sel);
  const gallery = $("#gallery");
  const viewer = $("#viewer");
  const viewerImg = $("#viewer-img");

  let currentIndex = -1;
  const tints = []; // average colour per painting, filled in as thumbnails load

  // ---------- Header / footer ----------
  const siteName = data.artist ? `${data.artist}'s art portfolio` : "Art portfolio";
  $("#artist-name").textContent = siteName;
  $("#tagline").textContent = data.tagline || "";
  $("#tagline").hidden = !data.tagline;
  $("#footer-artist").textContent = `© ${new Date().getFullYear()} ${data.artist || ""}`;
  document.title = siteName;

  // ---------- Contact ----------
  const mailto = (subject) => `mailto:${data.contactEmail}?subject=${encodeURIComponent(subject)}`;
  document.querySelectorAll(".contact-link").forEach((a) => {
    a.hidden = !data.contactEmail;
    a.href = mailto("Your paintings");
  });
  $("#footer-email").textContent = data.contactEmail;
  $("#footer-email").href = mailto("Your paintings");

  // ---------- Gallery ----------
  function metaLine(p) {
    return [p.year, p.medium, p.size].filter(Boolean).join(" · ");
  }

  const PER_ROW = 3;
  let row;

  paintings.forEach((p, i) => {
    const item = document.createElement("button");
    item.className = "gallery-item";
    item.type = "button";
    item.setAttribute("aria-label", `Open ${p.title}`);
    // Each painting takes a share of its row in proportion to its shape, so all
    // three in a row come out the same height with nothing cropped.
    item.style.setProperty("--ratio", p.width / p.height);
    item.innerHTML = `
      <img loading="lazy" width="${p.width}" height="${p.height}" src="images/thumb/${p.id}.jpg" alt="${escapeHtml(p.title)}" />
      <figcaption>
        <p class="cap-title">${escapeHtml(p.title)}</p>
        ${metaLine(p) ? `<p class="cap-meta">${escapeHtml(metaLine(p))}</p>` : ""}
      </figcaption>`;
    item.addEventListener("click", () => openViewer(i));
    if (i % PER_ROW === 0) {
      row = document.createElement("div");
      row.className = "gallery-row";
      gallery.appendChild(row);
    }
    row.appendChild(item);

    // Tint each card with the painting's average colour (falls back silently
    // if the browser blocks reading local image pixels, e.g. file:// pages).
    const thumb = item.querySelector("img");
    const applyTint = () => {
      const c = averageColor(thumb);
      if (c) {
        item.style.setProperty("--tint", c);
        tints[i] = c;
      }
    };
    if (thumb.complete && thumb.naturalWidth) applyTint();
    else thumb.addEventListener("load", applyTint);
  });

  function averageColor(img) {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 16, 16);
      const { data } = ctx.getImageData(0, 0, 16, 16);
      let r = 0, g = 0, b = 0, n = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
      }
      // Lighten slightly toward white so the card tint stays readable but bold.
      const mix = (v) => Math.round(v / n * 0.6 + 255 * 0.4);
      return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
    } catch (_) {
      return null;
    }
  }

  // ---------- Viewer ----------
  function openViewer(index) {
    currentIndex = (index + paintings.length) % paintings.length;
    const p = paintings[currentIndex];

    viewerImg.src = `images/full/${p.id}.jpg`;
    viewerImg.alt = p.title;
    $("#viewer-counter").textContent = `${currentIndex + 1} / ${paintings.length}`;
    $("#viewer-title").textContent = p.title;
    $("#viewer-meta").textContent = metaLine(p);
    $("#viewer-meta").hidden = !metaLine(p);
    $("#viewer-desc").textContent = p.description || "";
    $("#viewer-desc").hidden = !p.description;
    $("#viewer-process").textContent = p.process || "";
    $("#viewer-process").hidden = !p.process;

    const enquire = $("#enquire-btn");
    enquire.hidden = !data.contactEmail;
    if (data.contactEmail) {
      enquire.href = mailto(`Your painting: ${p.title}`);
    }

    viewer.style.setProperty("--viewer-tint", tints[currentIndex] || "rgb(255, 90, 54)");
    viewer.hidden = false;
    viewer.scrollTop = 0;
    document.body.style.overflow = "hidden";
  }

  function closeViewer() {
    viewer.hidden = true;
    viewerImg.removeAttribute("src");
    document.body.style.overflow = "";
  }

  function step(dir) {
    if (viewer.hidden) return;
    openViewer(currentIndex + dir);
  }

  viewer.querySelector(".viewer-close").addEventListener("click", closeViewer);
  viewer.querySelector(".viewer-nav.prev").addEventListener("click", () => step(-1));
  viewer.querySelector(".viewer-nav.next").addEventListener("click", () => step(1));
  viewer.addEventListener("click", (e) => {
    // Click on the dark backdrop (not the art or side panel) closes the viewer.
    if (e.target === viewer || e.target.classList.contains("viewer-inner")) closeViewer();
  });

  document.addEventListener("keydown", (e) => {
    if (viewer.hidden) return;
    if (e.key === "Escape") closeViewer();
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  });

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
})();
