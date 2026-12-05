(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  document.querySelector("#year").textContent = new Date().getFullYear();

  // Reveal content, with an immediate visible fallback for browsers without IntersectionObserver.
  const revealItems = document.querySelectorAll(".reveal");
  if (!reduced && "IntersectionObserver" in window) {
    document.documentElement.classList.add("js-ready");
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("visible"));
  }

  const menu = document.querySelector(".menu");
  const nav = document.querySelector(".navlinks");
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    nav.classList.toggle("open", open);
  });
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-label", "Open navigation");
  }));

  // Cute little drone buddy follows the pointer with a soft lag.
  if (finePointer && !reduced) {
    const dot = document.querySelector("#cursor-dot");
    const scout = document.querySelector("#cursor-scout");
    let x = innerWidth / 2, y = innerHeight / 2, sx = x, sy = y;
    document.body.classList.add("cursor-on");
    addEventListener("pointermove", event => {
      x = event.clientX; y = event.clientY;
      dot.style.transform = "translate(" + x + "px," + y + "px)";
    }, { passive: true });
    const follow = () => {
      sx += (x - sx) * 0.17;
      sy += (y - sy) * 0.17;
      scout.style.transform = "translate(" + sx + "px," + sy + "px) translate(-50%,-50%)";
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);
    document.addEventListener("pointerover", event => {
      if (event.target.closest("a,button,input,textarea")) document.body.classList.add("scout-hover");
    });
    document.addEventListener("pointerout", event => {
      if (event.target.closest("a,button,input,textarea")) document.body.classList.remove("scout-hover");
    });
    addEventListener("pointerdown", () => {
      scout.classList.remove("boop");
      void scout.offsetWidth;
      scout.classList.add("boop");
    });
  }

  // Gentle perspective tilt on the portrait and project cards.
  if (finePointer && !reduced) {
    document.querySelectorAll(".portrait-card,.project-card,.about-photo").forEach(card => {
      card.addEventListener("pointermove", event => {
        const r = card.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width - 0.5;
        const y = (event.clientY - r.top) / r.height - 0.5;
        if (card.classList.contains("portrait-card")) {
          card.parentElement.style.setProperty("--rx", (x * 7) + "deg");
          card.parentElement.style.setProperty("--ry", (y * -6) + "deg");
        } else {
          card.style.transform = "perspective(900px) rotateY(" + (x * 5) + "deg) rotateX(" + (y * -4) + "deg) translateY(-3px)";
        }
      });
      card.addEventListener("pointerleave", () => {
        if (card.classList.contains("portrait-card")) {
          card.parentElement.style.setProperty("--rx", "0deg");
          card.parentElement.style.setProperty("--ry", "0deg");
        } else card.style.transform = "";
      });
    });
  }

  // Draw a lightweight 3D wireframe drone scene using Canvas only.
  const canvas = document.querySelector("#sky");
  const hero = document.querySelector(".hero");
  const ctx = canvas.getContext("2d");
  const points = Array.from({ length: 48 }, () => ({
    x: Math.random(), y: Math.random(), z: Math.random() * 1.8 + 0.2,
    r: Math.random() * 1.2 + 0.35
  }));
  let width = 0, height = 0, angle = 0, active = true;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    width = hero.clientWidth; height = hero.clientHeight;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = width + "px"; canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const project = (v, cx, cy) => {
    const z = v[2] + 7;
    const f = 260 / z;
    return [cx + v[0] * f, cy + v[1] * f, z];
  };
  const draw = () => {
    requestAnimationFrame(draw);
    if (document.hidden || !active) return;
    ctx.clearRect(0, 0, width, height);
    const small = width < 700;
    const cx = width * (small ? 0.5 : 0.77);
    const cy = height * (small ? 0.39 : 0.49);
    points.forEach(p => {
      const px = (p.x * width + angle * 7 * p.z) % width;
      const py = (p.y * height + angle * 3 * p.z) % height;
      ctx.beginPath(); ctx.arc(px, py, p.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(120,212,202," + (0.12 + 0.28 / p.z) + ")";
      ctx.fill();
    });
    const base = [[-1.6,-.7,0],[1.6,-.7,0],[-1.6,.7,0],[1.6,.7,0],[0,0,0],[0,.7,.1],[0,1,.35]];
    const c = Math.cos(angle * 0.25), s = Math.sin(angle * 0.25);
    const verts = base.map(v => {
      const x = v[0] * c - v[2] * s;
      const z = v[0] * s + v[2] * c;
      return project([x, v[1], z], cx, cy);
    });
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(120,212,202,.22)";
    [[0,1],[0,2],[1,3],[2,3],[0,4],[1,4],[2,4],[3,4],[4,5],[5,6]].forEach(edge => {
      ctx.beginPath(); ctx.moveTo(verts[edge[0]][0], verts[edge[0]][1]); ctx.lineTo(verts[edge[1]][0], verts[edge[1]][1]); ctx.stroke();
    });
    [0,1,2,3].forEach(i => {
      const p = verts[i];
      ctx.beginPath(); ctx.ellipse(p[0], p[1], 25 / p[2], 8 / p[2], angle * .35, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(120,212,202,.24)"; ctx.stroke();
      ctx.beginPath(); ctx.arc(p[0], p[1], 2.4, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(145,239,222,.55)"; ctx.fill();
    });
    angle += reduced ? 0 : 0.006;
  };
  resize();
  addEventListener("resize", resize, { passive: true });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => { active = entries[0].isIntersecting; }).observe(hero);
  }
  requestAnimationFrame(draw);

  document.querySelector("#contact-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = form.elements.name.value;
    const email = form.elements.email.value;
    const message = form.elements.message.value;
    const subject = encodeURIComponent("Portfolio message from " + name);
    const body = encodeURIComponent(message + "\n\n" + name + " (" + email + ")");
    window.location.href = "mailto:deepakmaurya28022006@gmail.com?subject=" + subject + "&body=" + body;
  });
})();
