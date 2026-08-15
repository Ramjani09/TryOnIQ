export function generateTryOnImage({ photo, outfit, accessory, opacity = 0.90, offsetY = 0, scale = 1.0 }) {
  return new Promise((resolve) => {
    if (!photo || typeof window === "undefined") return resolve(photo || "");

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");

        canvas.width = img.naturalWidth || 800;
        canvas.height = img.naturalHeight || 1200;

        const w = canvas.width;
        const h = canvas.height;

        // 1. Draw base standing photo
        ctx.drawImage(img, 0, 0, w, h);

        // 2. Photorealistic Garment Fitting Pass
        if (outfit) {
          ctx.save();

          const hex = outfit.hex || "#2C4A7A";
          const category = outfit.category || "shirt";

          const topY = h * 0.22 + (offsetY * (h / 600));
          const torsoH = h * 0.50 * scale;
          const torsoW = w * 0.74 * scale;
          const startX = (w - torsoW) / 2;

          const neckW = torsoW * 0.28;
          const neckX = startX + (torsoW - neckW) / 2;
          const neckY = topY;

          // Define fitted garment path
          ctx.beginPath();
          ctx.moveTo(neckX, neckY);
          ctx.quadraticCurveTo(w / 2, neckY + (torsoH * 0.11), neckX + neckW, neckY);
          
          // Right downward shoulder & sleeve
          ctx.quadraticCurveTo(startX + torsoW * 0.82, neckY + (torsoH * 0.08), startX + torsoW * 0.98, topY + (torsoH * 0.36));
          ctx.lineTo(startX + torsoW * 0.84, topY + (torsoH * 0.42));
          ctx.lineTo(startX + torsoW * 0.76, topY + (torsoH * 0.32));
          
          // Right torso waist down to hem
          ctx.lineTo(startX + torsoW * 0.76, topY + torsoH);
          ctx.lineTo(startX + torsoW * 0.24, topY + torsoH);

          // Left torso waist up to armhole
          ctx.lineTo(startX + torsoW * 0.24, topY + (torsoH * 0.32));
          ctx.lineTo(startX + torsoW * 0.16, topY + (torsoH * 0.42));
          ctx.lineTo(startX + torsoW * 0.02, topY + (torsoH * 0.36));
          
          // Left downward shoulder up to neck
          ctx.quadraticCurveTo(startX + torsoW * 0.18, neckY + (torsoH * 0.08), neckX, neckY);
          ctx.closePath();

          // Pass 1: Solid Fabric Color Cover (source-over for clean color replacement)
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = Math.min(0.96, opacity + 0.1);
          ctx.fillStyle = hex;
          ctx.fill();

          // Pass 2: Fabric Gradient & Lighting (adds 3D fabric depth)
          const grad = ctx.createLinearGradient(startX, topY, startX + torsoW, topY + torsoH);
          grad.addColorStop(0, "rgba(255, 255, 255, 0.25)");
          grad.addColorStop(0.3, "rgba(0, 0, 0, 0.0)");
          grad.addColorStop(0.85, "rgba(0, 0, 0, 0.25)");
          grad.addColorStop(1, "rgba(0, 0, 0, 0.45)");

          ctx.fillStyle = grad;
          ctx.fill();

          // Pass 3: Soft Fabric Seam Contour Lines
          ctx.strokeStyle = "rgba(22, 21, 19, 0.4)";
          ctx.lineWidth = Math.max(2, w * 0.003);
          ctx.stroke();

          // Pass 4: Neckline, Collar & Placket Details
          if (category === "kurti") {
            // V-Neck Gold/Silver Neckline Trim
            ctx.beginPath();
            ctx.moveTo(neckX, neckY);
            ctx.quadraticCurveTo(w / 2, neckY + (torsoH * 0.18), neckX + neckW, neckY);
            ctx.strokeStyle = "#D4AF37";
            ctx.lineWidth = Math.max(3, w * 0.004);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(w / 2, neckY + (torsoH * 0.18));
            ctx.lineTo(w / 2, topY + torsoH);
            ctx.strokeStyle = "rgba(0,0,0,0.3)";
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
          } else if (category === "tshirt") {
            // Ribbed Crewneck Collar Ring
            ctx.beginPath();
            ctx.moveTo(neckX, neckY);
            ctx.quadraticCurveTo(w / 2, neckY + (torsoH * 0.12), neckX + neckW, neckY);
            ctx.strokeStyle = "rgba(0,0,0,0.45)";
            ctx.lineWidth = Math.max(4, w * 0.006);
            ctx.stroke();
          } else {
            // Shirt Collar Lapels
            ctx.beginPath();
            ctx.moveTo(neckX, neckY);
            ctx.lineTo(w / 2 - (neckW * 0.25), neckY + (torsoH * 0.15));
            ctx.lineTo(w / 2, neckY + (torsoH * 0.08));
            ctx.lineTo(w / 2 + (neckW * 0.25), neckY + (torsoH * 0.15));
            ctx.lineTo(neckX + neckW, neckY);
            ctx.fillStyle = "rgba(255,255,255,0.2)";
            ctx.fill();
            ctx.strokeStyle = "rgba(0,0,0,0.6)";
            ctx.lineWidth = Math.max(2, w * 0.003);
            ctx.stroke();

            // Placket Seam
            ctx.beginPath();
            ctx.moveTo(w / 2, neckY + (torsoH * 0.08));
            ctx.lineTo(w / 2, topY + torsoH);
            ctx.strokeStyle = "rgba(0,0,0,0.35)";
            ctx.lineWidth = Math.max(2, w * 0.0025);
            ctx.stroke();

            // Shirt Buttons
            for (let i = 1; i <= 4; i++) {
              const btnY = neckY + (torsoH * 0.14) + (i * (torsoH * 0.17));
              ctx.beginPath();
              ctx.arc(w / 2, btnY, Math.max(3, w * 0.005), 0, Math.PI * 2);
              ctx.fillStyle = "#FFFFFF";
              ctx.fill();
              ctx.strokeStyle = "#161513";
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          ctx.restore();
        }

        // 3. Render Selected Accessory on Body
        if (accessory) {
          ctx.save();
          ctx.globalCompositeOperation = "source-over";
          const id = accessory.id;

          if (id === "watch") {
            // Wristwatch on Wrist
            const watchX = w * 0.76;
            const watchY = h * 0.70;
            const radius = Math.max(16, w * 0.045);

            ctx.fillStyle = "#2C2C2C";
            ctx.fillRect(watchX - radius * 0.45, watchY - radius * 1.5, radius * 0.9, radius * 3.0);

            ctx.beginPath();
            ctx.arc(watchX, watchY, radius, 0, Math.PI * 2);
            ctx.fillStyle = "#D4AF37";
            ctx.fill();
            ctx.strokeStyle = "#161513";
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(watchX, watchY, radius * 0.8, 0, Math.PI * 2);
            ctx.fillStyle = "#1C1C1C";
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(watchX, watchY);
            ctx.lineTo(watchX, watchY - radius * 0.5);
            ctx.lineTo(watchX + radius * 0.4, watchY);
            ctx.strokeStyle = "#FFFFFF";
            ctx.lineWidth = 2;
            ctx.stroke();
          } else if (id === "bag") {
            // Leather Canvas Tote Bag on Arm
            const bagX = w * 0.72;
            const bagY = h * 0.40;
            const bagW = Math.max(80, w * 0.22);
            const bagH = Math.max(90, h * 0.20);

            ctx.beginPath();
            ctx.moveTo(bagX + bagW * 0.25, bagY - 45);
            ctx.lineTo(bagX + bagW * 0.25, bagY);
            ctx.moveTo(bagX + bagW * 0.75, bagY - 45);
            ctx.lineTo(bagX + bagW * 0.75, bagY);
            ctx.strokeStyle = "#5A3A1A";
            ctx.lineWidth = 4;
            ctx.stroke();

            ctx.fillStyle = "#C4B59A";
            ctx.fillRect(bagX, bagY, bagW, bagH);
            ctx.strokeStyle = "#161513";
            ctx.lineWidth = 2;
            ctx.strokeRect(bagX, bagY, bagW, bagH);

            ctx.fillStyle = "#5A3A1A";
            ctx.fillRect(bagX + bagW * 0.2, bagY + bagH * 0.35, bagW * 0.6, bagH * 0.3);
            ctx.fillStyle = "#FFFFFF";
            ctx.font = "bold 11px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("AURA TOTE", bagX + bagW * 0.5, bagY + bagH * 0.5 + 4);
          } else if (id === "sneakers") {
            // Court Sneakers on Feet
            const footY = h * 0.88;
            const footX = w * 0.25;
            const sneakerW = Math.max(110, w * 0.28);
            const sneakerH = Math.max(40, h * 0.08);

            ctx.fillStyle = "#FFFFFF";
            ctx.beginPath();
            ctx.roundRect(footX, footY, sneakerW, sneakerH, 12);
            ctx.fill();
            ctx.strokeStyle = "#161513";
            ctx.lineWidth = 2.5;
            ctx.stroke();

            ctx.fillStyle = "#161513";
            ctx.font = "bold 11px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("👟 COURT SNEAKERS", footX + sneakerW / 2, footY + sneakerH / 2 + 4);
          }

          ctx.restore();
        }

        resolve(canvas.toDataURL("image/jpeg", 0.94));
      } catch (err) {
        console.error("Canvas try-on generation error:", err);
        resolve(photo);
      }
    };

    img.onerror = () => resolve(photo);
    img.src = photo;
  });
}
