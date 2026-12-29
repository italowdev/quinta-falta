window.FM = window.FM || {};

(function () {
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function getMinigameType(opt) {
    if (!opt) return null;
    const act = opt.action || "";
    if (act === "shoot_placed" || act === "shoot_power" || act === "set_piece") return "finish";
    if (act === "dribble" || act === "dribble_shoot") return "dribble";
    if (act === "pass_key") return "pass";
    if (act === "defend_tackle" || act === "defend_anticipate" || act === "gk_save" || act === "gk_counter") return "defense";
    return null;
  }

  function shouldTriggerMinigame(m, sit, opt) {
    if (!m || !sit || !opt) return false;
    const type = getMinigameType(opt);
    if (!type) return false;

    const mode = m.mode || "casual";
    const lastMg = typeof m.lastMinigameMoment === "number" ? m.lastMinigameMoment : -99;
    const gap = (m.momentsPlayed || 0) - lastMg;

    // Momentos muito importantes sempre têm alta prioridade
    const isKeyMoment =
      sit.zone === "tiro_livre" ||
      sit.id === "one_on_one_gk" ||
      sit.id === "late_crunch_time" ||
      sit.isChain;

    if (mode === "rapida") {
      return isKeyMoment && gap >= 2 && Math.random() < 0.55;
    }
    if (mode === "casual") {
      if (gap < 1 && !sit.isChain) return false;
      return isKeyMoment ? Math.random() < 0.8 : Math.random() < 0.38;
    }
    // Imersiva
    if (isKeyMoment) return Math.random() < 0.9;
    return gap >= 1 ? Math.random() < 0.58 : Math.random() < 0.25;
  }

  function launch(config, onComplete) {
    const old = document.getElementById("j-mg-overlay");
    if (old) old.remove();

    const type = config.type || "finish";
    const attrVal = clamp(config.attrVal || 65, 40, 99);
    const stamina = clamp(config.stamina || 80, 15, 100);
    const title = config.title || "Momento de Habilidade";
    const subtitle = config.subtitle || "";

    // Dificuldade proporcional aos atributos e cansaço
    const skillFactor = (attrVal - 55) / 100; // -0.15 .. +0.44
    const fatigueFactor = stamina < 55 ? (55 - stamina) / 160 : 0;

    const overlay = document.createElement("div");
    overlay.id = "j-mg-overlay";
    overlay.className = "event-overlay";

    let rafId = null;
    let finished = false;
    let keyHandler = null;

    const finish = (result) => {
      if (finished) return;
      finished = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (keyHandler) window.removeEventListener("keydown", keyHandler);
      setTimeout(() => {
        overlay.remove();
        if (typeof onComplete === "function") onComplete(result);
      }, 420);
    };

    // --- MINIGAME 1 & 4: TIMING BAR (FINALIZAÇÃO E DEFESA) ---
    if (type === "finish" || type === "defense") {
      const isFinish = type === "finish";
      const greenWidth = clamp(Math.round(16 + skillFactor * 18 - fatigueFactor * 8), 10, 28);
      const yellowWidth = Math.min(48, greenWidth + 18);
      const targetCenter = isFinish ? 58 + Math.round((Math.random() - 0.5) * 26) : 50 + Math.round((Math.random() - 0.5) * 28);
      const speed = clamp(0.82 - skillFactor * 0.25 + fatigueFactor * 0.35, 0.52, 1.22); // ciclos/seg

      overlay.innerHTML = `
        <div class="event-card j-mg-card">
          <div class="event-kicker">${isFinish ? "MINIGAME · FINALIZAÇÃO" : "MINIGAME · DEFESA & REFLEXO"}</div>
          <h2 class="j-mg-title">${title}</h2>
          <p class="muted j-mg-sub">${subtitle || (isFinish ? "Toque no botão (ou Espaço) quando o indicador cruzar a zona verde!" : "Antecipe o bote/defesa no instante exato na zona verde!")}</p>

          <div class="j-mg-bar-wrap">
            <div class="j-mg-zone-yellow" style="left:${clamp(targetCenter - yellowWidth / 2, 2, 98 - yellowWidth)}%;width:${yellowWidth}%"></div>
            <div class="j-mg-zone-green" style="left:${clamp(targetCenter - greenWidth / 2, 2, 98 - greenWidth)}%;width:${greenWidth}%"></div>
            <div class="j-mg-cursor" id="j-mg-cursor" style="left:0%"></div>
          </div>

          <div class="j-mg-feedback" id="j-mg-feedback">Aguardando execução...</div>

          <div class="btn-group" style="justify-content:center;margin-top:12px">
            <button type="button" class="btn btn-primary j-mg-action-btn" id="j-mg-trigger">
              ${isFinish ? "FINALIZAR AGORA!" : "DAR O BOTE / DEFENDER!"}
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const cursorEl = overlay.querySelector("#j-mg-cursor");
      const fbEl = overlay.querySelector("#j-mg-feedback");
      const btnEl = overlay.querySelector("#j-mg-trigger");

      let pos = 0;
      let dir = 1;
      let lastTs = performance.now();

      const tick = (now) => {
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;
        pos += dir * speed * 100 * dt;
        if (pos >= 100) {
          pos = 100;
          dir = -1;
        } else if (pos <= 0) {
          pos = 0;
          dir = 1;
        }
        cursorEl.style.left = `${pos.toFixed(1)}%`;
        if (!finished) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      const trigger = () => {
        if (finished) return;
        btnEl.disabled = true;
        const dist = Math.abs(pos - targetCenter);
        let res;
        if (dist <= greenWidth / 2) {
          res = { bonus: 0.16, quality: "perfeito", label: isFinish ? "Chute perfeito na gaveta!" : "Tempo de bola impecável!" };
          fbEl.innerHTML = `<strong style="color:#19C37D">PERFEITO!</strong> ${res.label}`;
        } else if (dist <= yellowWidth / 2) {
          res = { bonus: 0.05, quality: "bom", label: isFinish ? "Boa batida!" : "Boa leitura!" };
          fbEl.innerHTML = `<strong style="color:#EABF53">BOM!</strong> ${res.label}`;
        } else {
          res = { bonus: -0.11, quality: "ruim", label: isFinish ? "Pegou torto na bola..." : "Chegou fora de tempo..." };
          fbEl.innerHTML = `<strong style="color:#f87171">FORA DO TEMPO!</strong> ${res.label}`;
        }
        finish(res);
      };

      btnEl.addEventListener("click", trigger);
      keyHandler = (e) => {
        if (e.code === "Space" || e.key === "Enter") {
          e.preventDefault();
          trigger();
        }
      };
      window.addEventListener("keydown", keyHandler);
      return;
    }

    // --- MINIGAME 2: DRIBLE (DIREÇÃO + TEMPO DE EXECUÇÃO) ---
    if (type === "dribble") {
      const dirs = [
        { id: "left", label: "Cortar p/ Esquerda" },
        { id: "center", label: "Elástico / Caneta" },
        { id: "right", label: "Puxar p/ Direita" }
      ];
      const weakIdx = Math.floor(Math.random() * 3);
      const weakDir = dirs[weakIdx].id;
      const hintText =
        weakDir === "left"
          ? "O marcador abriu a perna esquerda — espaço livre pela ESQUERDA!"
          : weakDir === "right"
          ? "O marcador fechou o meio — brecha aberta pela DIREITA!"
          : "O marcador veio seco — brecha no MEIO para o drible curto!";

      const durationMs = clamp(Math.round(2400 + skillFactor * 900 - fatigueFactor * 500), 1700, 3100);

      overlay.innerHTML = `
        <div class="event-card j-mg-card">
          <div class="event-kicker">MINIGAME · DRIBLE 1x1</div>
          <h2 class="j-mg-title">${title}</h2>
          <p class="muted j-mg-sub">${hintText}</p>

          <div class="j-mg-timer-track"><div class="j-mg-timer-fill" id="j-mg-timer"></div></div>
          <div class="j-mg-feedback" id="j-mg-feedback">Escolha a direção antes do marcador travar!</div>

          <div class="btn-group" style="gap:8px;margin-top:12px;flex-wrap:wrap">
            ${dirs
              .map(
                (d) => `<button type="button" class="btn btn-primary" data-mg-dir="${d.id}" style="flex:1 1 115px">${d.label}</button>`
              )
              .join("")}
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const timerEl = overlay.querySelector("#j-mg-timer");
      const fbEl = overlay.querySelector("#j-mg-feedback");
      const startTs = performance.now();

      const tick = (now) => {
        const elapsed = now - startTs;
        const pct = clamp(100 - (elapsed / durationMs) * 100, 0, 100);
        timerEl.style.width = `${pct.toFixed(1)}%`;
        if (elapsed >= durationMs) {
          fbEl.innerHTML = `<strong style="color:#f87171">DEMOROU!</strong> O marcador fechou o espaço.`;
          finish({ bonus: -0.12, quality: "ruim", label: "Demorou na finta" });
          return;
        }
        if (!finished) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      overlay.querySelectorAll("[data-mg-dir]").forEach((b) => {
        b.addEventListener("click", () => {
          if (finished) return;
          const chosen = b.dataset.mgDir;
          const elapsedPct = (performance.now() - startTs) / durationMs;
          if (chosen === weakDir && elapsedPct <= 0.78) {
            fbEl.innerHTML = `<strong style="color:#19C37D">QUEBROU A LINHA!</strong> Finta no tempo exato!`;
            finish({ bonus: 0.16, quality: "perfeito", label: "Drible perfeito na brecha" });
          } else if (chosen === weakDir) {
            fbEl.innerHTML = `<strong style="color:#EABF53">BOA FINTA!</strong> Passou no limite.`;
            finish({ bonus: 0.06, quality: "bom", label: "Boa finta" });
          } else {
            fbEl.innerHTML = `<strong style="color:#f87171">LADO FECHADO!</strong> O marcador esperava essa.`;
            finish({ bonus: -0.1, quality: "ruim", label: "Finta previsível" });
          }
        });
      });
      return;
    }

    // --- MINIGAME 3: PASSE DECISIVO (ESCOLHER COMPANHEIRO LIVRE NO TIMING) ---
    if (type === "pass") {
      const targets = [
        { id: "pivo", name: "Pivô (Parede)" },
        { id: "ala", name: "Ala Oposto" },
        { id: "segundo_pau", name: "2º Pau (Livre)" }
      ];
      let openIdx = Math.floor(Math.random() * 3);
      const switchInterval = clamp(Math.round(880 + skillFactor * 360 - fatigueFactor * 220), 620, 1250);
      const totalMs = 3400;

      overlay.innerHTML = `
        <div class="event-card j-mg-card">
          <div class="event-kicker">MINIGAME · VISÃO DE PASSE</div>
          <h2 class="j-mg-title">${title}</h2>
          <p class="muted j-mg-sub">Toque no companheiro destacado em <strong>VERDE (LIVRE)</strong> antes que a marcação feche!</p>

          <div class="j-mg-timer-track"><div class="j-mg-timer-fill" id="j-mg-timer"></div></div>
          <div class="j-mg-feedback" id="j-mg-feedback">Aguarde a janela abrir e toque no alvo livre!</div>

          <div class="btn-group" style="gap:8px;margin-top:12px;flex-wrap:wrap">
            ${targets
              .map(
                (t, i) => `<button type="button" class="btn j-mg-pass-btn" data-mg-pass="${i}" style="flex:1 1 115px">${t.name}</button>`
              )
              .join("")}
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const timerEl = overlay.querySelector("#j-mg-timer");
      const fbEl = overlay.querySelector("#j-mg-feedback");
      const btns = Array.from(overlay.querySelectorAll("[data-mg-pass]"));
      const startTs = performance.now();
      let lastSwitch = startTs;

      const paintButtons = () => {
        btns.forEach((b, idx) => {
          const isOpen = idx === openIdx;
          b.classList.toggle("btn-primary", isOpen);
          b.textContent = isOpen ? `${targets[idx].name} · LIVRE` : `${targets[idx].name} · Marcado`;
        });
      };
      paintButtons();

      const tick = (now) => {
        const elapsed = now - startTs;
        const pct = clamp(100 - (elapsed / totalMs) * 100, 0, 100);
        timerEl.style.width = `${pct.toFixed(1)}%`;
        if (now - lastSwitch >= switchInterval) {
          lastSwitch = now;
          openIdx = (openIdx + 1 + Math.floor(Math.random() * 2)) % 3;
          paintButtons();
        }
        if (elapsed >= totalMs) {
          fbEl.innerHTML = `<strong style="color:#f87171">LINHA FECHADA!</strong> Demorou para soltar o passe.`;
          finish({ bonus: -0.1, quality: "ruim", label: "Perdeu o tempo do passe" });
          return;
        }
        if (!finished) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);

      btns.forEach((b) => {
        b.addEventListener("click", () => {
          if (finished) return;
          const idx = Number(b.dataset.mgPass);
          if (idx === openIdx) {
            fbEl.innerHTML = `<strong style="color:#19C37D">PASSE AÇUCARADO!</strong> Companheiro encontrado livre!`;
            finish({ bonus: 0.15, quality: "perfeito", label: "Passe perfeito no companheiro livre" });
          } else {
            fbEl.innerHTML = `<strong style="color:#f87171">ALVO MARCADO!</strong> Passe arriscado na linha fechada.`;
            finish({ bonus: -0.1, quality: "ruim", label: "Passe em linha marcada" });
          }
        });
      });
    }
  }

  window.FM.JourneyMinigames = {
    getMinigameType,
    shouldTriggerMinigame,
    launch
  };
})();
