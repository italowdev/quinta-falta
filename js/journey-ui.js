window.FM = window.FM || {};

(function () {
  const ic = (name, cls) => (window.FM.Icons ? window.FM.Icons.get(name, cls) : "");
  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function JD() { return window.FM.JourneyData; }
  function JE() { return window.FM.JourneyEngine; }
  function toast(msg) {
    if (window.FM.UI && window.FM.UI.showToast) window.FM.UI.showToast(msg);
  }

  function clubLogo(club, size) {
    const s = size || 24;
    if (club && club.logo) {
      return `<img class="club-logo" src="${esc(club.logo)}" width="${s}" height="${s}" alt="" onerror="this.style.display='none'" />`;
    }
    return `<span class="team-dot" style="width:${Math.max(12, s - 6)}px;height:${Math.max(12, s - 6)}px;background:${(club && club.color) || "#22c55e"}"></span>`;
  }

  const jApp = {
    active: false,
    state: null,
    tab: "carreira", // carreira | partida | atleta | mercado | vida
    proSub: "extras", // extras | contratos | empresario | transferencias
    perSub: "financas", // financas | bens | patrocinios | noticias | calendario
    playRafId: null,
    createForm: {
      firstName: "Lucas",
      lastName: "Mendes",
      nickname: "Luquinhas",
      age: 17,
      state: "PE",
      city: "Recife",
      pos: "ALA",
      foot: "Direito",
      shirtNumber: 10,
      style: "liso",
      skin: "#d69e74",
      hair: "#1c1917",
      hairStyle: "curto"
    },

    open(forceNew) {
      this.active = true;
      const saved = forceNew ? null : JD().loadJourney();
      this.state = saved || null;
      this.tab = "carreira";
      const shell = document.getElementById("app-shell");
      const sidebar = document.getElementById("mgr-sidebar");
      const topbar = document.getElementById("app-topbar");
      if (shell) shell.classList.remove("mgr-mode");
      if (sidebar) sidebar.classList.add("hidden");
      if (topbar) topbar.classList.add("hidden");
      this.render();
    },

    exitToManager() {
      this.active = false;
      if (window.FM.App) {
        window.FM.App.showStartScreen = true;
        window.FM.App.render();
      }
    },

    renderCreator() {
      const D = JD();
      const f = this.createForm;
      const styles = D.PLAY_STYLES[f.pos] || [];
      if (!styles.some((s) => s.id === f.style) && styles[0]) f.style = styles[0].id;
      const previewAthlete = {
        shirtNumber: f.shirtNumber,
        appearance: { skin: f.skin, hair: f.hair, hairStyle: f.hairStyle }
      };

      return `
        <div class="journey-shell">
          <div class="card journey-creator-hero">
            <div class="card-header">
              <div>
                <span class="pos-badge pos-ALA" style="margin-bottom:6px;display:inline-block">NOVO MODO · 100% FUTSAL BRASILEIRO</span>
                <h2 class="card-title" style="font-size:1.35rem">QUINTA FALTA — MINHA JORNADA</h2>
                <p class="muted" style="margin-top:4px">"Você começa jogando por um extra na quadra do bairro. Seu talento abre portas, seus contratos trazem responsabilidades e suas escolhas definem sua história."</p>
              </div>
              <button class="btn btn-sm" id="j-btn-exit">Voltar ao Menu</button>
            </div>

            <div class="grid-2" style="margin-top:12px">
              <div class="card" style="background:rgba(7,12,24,0.72)">
                <h3 style="font-size:0.95rem;color:var(--accent);margin-bottom:10px">Dados do Atleta</h3>
                <div class="tactic-box">
                  <div class="field"><label>Nome</label><input type="text" id="jc-first" value="${esc(f.firstName)}" /></div>
                  <div class="field"><label>Sobrenome</label><input type="text" id="jc-last" value="${esc(f.lastName)}" /></div>
                </div>
                <div class="tactic-box" style="margin-top:8px">
                  <div class="field"><label>Apelido Esportivo</label><input type="text" id="jc-nick" value="${esc(f.nickname)}" /></div>
                  <div class="field">
                    <label>Idade Inicial</label>
                    <select id="jc-age">
                      <option value="16" ${Number(f.age) === 16 ? "selected" : ""}>16 anos (Base)</option>
                      <option value="17" ${Number(f.age) === 17 ? "selected" : ""}>17 anos (Sub-18)</option>
                      <option value="18" ${Number(f.age) === 18 ? "selected" : ""}>18 anos (Transição)</option>
                    </select>
                  </div>
                </div>
                <div class="tactic-box" style="margin-top:8px">
                  <div class="field">
                    <label>Estado de Origem (Brasil)</label>
                    <select id="jc-state">
                      ${D.BR_STATES.map((s) => `<option value="${s.uf}" ${f.state === s.uf ? "selected" : ""}>${s.name} (${s.uf})</option>`).join("")}
                    </select>
                  </div>
                  <div class="field"><label>Cidade de Origem</label><input type="text" id="jc-city" value="${esc(f.city)}" /></div>
                </div>
                <div class="tactic-box" style="margin-top:8px">
                  <div class="field">
                    <label>Posição</label>
                    <select id="jc-pos">
                      <option value="GK" ${f.pos === "GK" ? "selected" : ""}>Goleiro (GK)</option>
                      <option value="FIXO" ${f.pos === "FIXO" ? "selected" : ""}>Fixo</option>
                      <option value="ALA" ${f.pos === "ALA" ? "selected" : ""}>Ala</option>
                      <option value="PIVO" ${f.pos === "PIVO" ? "selected" : ""}>Pivô</option>
                    </select>
                  </div>
                  <div class="field">
                    <label>Estilo de Jogo</label>
                    <select id="jc-style">
                      ${styles.map((s) => `<option value="${s.id}" ${f.style === s.id ? "selected" : ""}>${esc(s.name)}</option>`).join("")}
                    </select>
                  </div>
                </div>
                <div class="tactic-box" style="margin-top:8px">
                  <div class="field">
                    <label>Pé Dominante</label>
                    <select id="jc-foot">
                      <option value="Direito" ${f.foot === "Direito" ? "selected" : ""}>Direito</option>
                      <option value="Esquerdo" ${f.foot === "Esquerdo" ? "selected" : ""}>Esquerdo</option>
                      <option value="Ambidestro" ${f.foot === "Ambidestro" ? "selected" : ""}>Ambidestro</option>
                    </select>
                  </div>
                  <div class="field"><label>Número da Camisa</label><input type="number" min="1" max="99" id="jc-num" value="${f.shirtNumber}" /></div>
                </div>
              </div>

              <div class="card" style="background:rgba(7,12,24,0.72);display:flex;flex-direction:column;justify-content:space-between">
                <div>
                  <h3 style="font-size:0.95rem;color:var(--gold);margin-bottom:10px">Aparência &amp; Preview</h3>
                  <div style="display:flex;align-items:center;gap:16px;margin-bottom:14px">
                    ${D.renderAvatarSVG(previewAthlete, "#22c55e", 104)}
                    <div>
                      <div style="font-family:var(--font-display);font-size:1.25rem;font-weight:700">${esc(f.nickname || f.firstName)} #${f.shirtNumber}</div>
                      <div class="muted">${esc(f.firstName)} ${esc(f.lastName)} · ${f.age} anos</div>
                      <div class="muted">${ic("flag-br", "qf-green")} ${esc(f.city)} - ${esc(f.state)} · ${f.pos} (${f.foot})</div>
                    </div>
                  </div>
                  <div class="tactic-box">
                    <div class="field">
                      <label>Tom de Pele</label>
                      <select id="jc-skin">
                        <option value="#f3c6a5" ${f.skin === "#f3c6a5" ? "selected" : ""}>Claro</option>
                        <option value="#d69e74" ${f.skin === "#d69e74" ? "selected" : ""}>Pardo</option>
                        <option value="#a46941" ${f.skin === "#a46941" ? "selected" : ""}>Moreno</option>
                        <option value="#6e3f24" ${f.skin === "#6e3f24" ? "selected" : ""}>Retinto</option>
                      </select>
                    </div>
                    <div class="field">
                      <label>Cor do Cabelo</label>
                      <select id="jc-hair">
                        <option value="#1c1917" ${f.hair === "#1c1917" ? "selected" : ""}>Preto</option>
                        <option value="#5c3a21" ${f.hair === "#5c3a21" ? "selected" : ""}>Castanho</option>
                        <option value="#d4a017" ${f.hair === "#d4a017" ? "selected" : ""}>Loiro / Nevou</option>
                        <option value="#e5e7eb" ${f.hair === "#e5e7eb" ? "selected" : ""}>Platinado</option>
                      </select>
                    </div>
                  </div>
                  <div class="field" style="margin-top:8px">
                    <label>Corte de Cabelo</label>
                    <select id="jc-hairstyle">
                      <option value="curto" ${f.hairStyle === "curto" ? "selected" : ""}>Social / Degradê</option>
                      <option value="raspado" ${f.hairStyle === "raspado" ? "selected" : ""}>Raspado na Máquina</option>
                      <option value="cacheado" ${f.hairStyle === "cacheado" ? "selected" : ""}>Cacheado / Black</option>
                      <option value="moicano" ${f.hairStyle === "moicano" ? "selected" : ""}>Moicano</option>
                    </select>
                  </div>
                </div>
                <button class="btn btn-primary" id="jc-start-btn" style="width:100%;margin-top:16px;padding:13px;font-size:1rem">
                  ${ic("rocket")} Começar Minha Jornada no Futsal Brasileiro
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    renderDashboard() {
      const D = JD();
      const s = this.state;
      const a = s.athlete;
      const nextFx = s.fixtures.find((f) => !f.played);
      const trained = Boolean(s.preMatchTrained);
      const playedCount = s.fixtures.filter((f) => f.played).length;
      const avgRating = s.stats.seasonMatches > 0 ? (s.stats.seasonRatingSum / s.stats.seasonMatches).toFixed(1) : "-";
      const topExtra = (s.extrasInvites || [])[0] || null;
      const stars = Math.max(1, Math.min(5, Math.round((a.ovr - 52) / 8)));
      const starsHtml = Array.from({ length: 5 })
        .map((_, i) => `${ic("star", i < stars ? "qf-star-filled" : "qf-star-empty")}`)
        .join("");

      return `
        <div class="mgr-dashboard">
          ${
            s.selecaoCallup
              ? `<div class="card" style="border-color:#EABF53;background:linear-gradient(105deg,rgba(234,191,83,0.18),#19283B)">
                  <div class="card-header" style="margin-bottom:0">
                    <div>
                      <h3 style="color:#EABF53">${ic("flag-br", "qf-green")} CONVOCADO PARA A SELEÇÃO BRASILEIRA!</h3>
                      <p class="muted">Amistoso contra <strong>${esc(s.selecaoCallup.opponent)}</strong> liberado para jogar!</p>
                    </div>
                    <button class="btn btn-amber" id="j-play-selecao">Jogar pela Seleção ${ic("flag-br", "qf-green")}</button>
                  </div>
                </div>`
              : ""
          }
          ${
            s.transferWindowOpen
              ? `<div class="card" style="border-color:#EABF53;background:linear-gradient(105deg,rgba(234,191,83,0.16),#19283B)">
                  <div class="card-header" style="margin-bottom:8px">
                    <div>
                      <h3 style="color:#EABF53">${ic("transfer")} JANELA DE FIM DE TEMPORADA ${s.season} ABERTA!</h3>
                      <p class="muted">3 clubes brasileiros demonstraram interesse (fixos nesta janela). Escolha um destino ou fique no ${esc(s.club.name)}!</p>
                    </div>
                    <div class="btn-group">
                      <button class="btn btn-amber btn-sm" id="j-open-window-offers">Ver 3 Clubes Interessados</button>
                      <button class="btn btn-primary btn-sm" id="j-stay-club">Ficar no ${esc(s.club.short)} (Temp. ${s.season + 1})</button>
                    </div>
                  </div>
                </div>`
              : ""
          }
          ${
            s.pendingEvent
              ? `<div class="card" style="border-color:#19C37D;background:rgba(25,195,125,0.1)">
                  <h3 style="color:#19C37D;margin-bottom:4px">${ic("chat", "qf-green")} ${esc(s.pendingEvent.title)}</h3>
                  <p class="muted" style="margin-bottom:10px">${esc(s.pendingEvent.desc)}</p>
                  <div class="btn-group">
                    ${s.pendingEvent.choices
                      .map((c) => `<button class="btn btn-sm btn-blue" data-j-event-choice="${c.id}">${esc(c.label)}</button>`)
                      .join("")}
                  </div>
                </div>`
              : ""
          }

          <!-- Linha 1: Banner do Atleta + Treino/Próximo Jogo -->
          <div class="dash-row-top">
            <div class="dash-club-banner" style="--club-accent:${esc(s.club.color || "#19C37D")}">
              <div class="dash-banner-left">
                ${D.renderAvatarSVG(a, s.club.color, 86)}
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <h2 class="dash-club-name" style="margin:0">${esc(a.nickname)} #${a.shirtNumber}</h2>
                    <span class="pos-badge pos-${a.pos}">${a.pos}</span>
                    ${s.streak >= 2 ? `<span class="pos-badge pos-GK">${ic("flame", "qf-amber")} Embalado x${s.streak}</span>` : ""}
                  </div>
                  <p class="dash-club-sub">${esc(s.club.name)} (${esc(a.roleStatus)}) · ${a.age} anos · ${ic("flag-br", "qf-green")} ${esc(a.city)} (${a.state})</p>
                  <div class="dash-stars">${starsHtml} <span class="muted" style="font-size:0.78rem;margin-left:6px">OVR <strong style="color:#EABF53">${a.ovr}</strong> / POT ${a.pot}</span></div>
                </div>
              </div>
              <div class="dash-slogan">DA VÁRZEA<br />ATÉ A<br />SELEÇÃO!</div>
            </div>

            <div class="card dash-next-match">
              <div class="dash-card-head">
                <span class="dash-card-title">${s.transferWindowOpen ? `${ic("transfer")} Fim de Temporada` : trained ? `${ic("trophy", "qf-gold")} Passo 2: Dia de Jogo!` : `${ic("dumbbell")} Passo 1: Treino Obrigatório`}</span>
                <span class="muted" style="font-size:0.75rem">${playedCount}/${s.fixtures.length} jogos</span>
              </div>

              ${
                a.injuredDays > 0
                  ? `<div class="fatigue-alert-banner">${ic("medical", "qf-red")} Lesionado (${a.injuredDays} dia(s)). Avance para recuperar!</div>
                     <button class="btn btn-amber" id="j-adv-day" style="width:100%">${ic("medical", "qf-red")} Descansar +1 Dia</button>`
                  : s.transferWindowOpen || !nextFx
                  ? `<p class="muted" style="margin:10px 0">Todas as rodadas foram concluídas! Escolha entre os 3 clubes interessados ou renove no clube atual.</p>
                     <div class="btn-group">
                       <button class="btn btn-amber" id="j-open-window-offers" style="flex:1">Ver 3 Clubes</button>
                       <button class="btn btn-primary" id="j-stay-club" style="flex:1">Ficar (Temp. ${s.season + 1})</button>
                     </div>`
                  : `
                    <div class="dash-versus" style="margin:4px 0 8px">
                      <div class="dash-vs-team">${clubLogo(s.club, 40)}<span>${esc(s.club.short)}</span></div>
                      <span class="dash-vs-x">X</span>
                      <div class="dash-vs-team">${clubLogo({ logo: nextFx.opponentLogo, color: nextFx.opponentColor }, 40)}<span>${esc(nextFx.opponentShort)}</span></div>
                    </div>
                    ${
                      !trained
                        ? `
                          <div class="j-drill-grid" style="margin-bottom:8px">
                            ${D.TRAINING_DRILLS.slice(0, 5)
                              .map(
                                (d) => `
                              <button class="btn btn-sm j-drill-btn" data-j-train="${d.id}" title="${esc(d.desc)}">
                                <span>${esc(d.name.split(" ")[0])}</span>
                                <span class="muted" style="font-size:0.68rem">-${d.energyCost}%</span>
                              </button>`
                              )
                              .join("")}
                            <button class="btn btn-sm btn-amber j-drill-btn" data-j-train="recuperacao">
                              <span>${ic("spa")} Recup.</span><span style="font-size:0.68rem">+Físico</span>
                            </button>
                          </div>
                          <button class="btn" disabled style="width:100%">${ic("lock", "qf-amber")} Treine acima para liberar o jogo</button>
                        `
                        : `<button class="btn btn-primary" id="j-start-match" style="width:100%">▶ Jogar Partida (Rodada ${nextFx.round})</button>`
                    }
                  `
              }
            </div>
          </div>

          <!-- Linha 2: Números da Temporada + Reputação & Objetivos + Extra em Destaque -->
          <div class="dash-row-mid">
            <div class="card dash-card">
              <div class="dash-card-head">
                <span class="dash-card-title">${ic("chart-up", "qf-green")} Temporada ${s.season} em Números</span>
                <button class="dash-link" data-j-tab="atleta">Ver Atleta →</button>
              </div>
              <div class="dash-ved-grid">
                <div class="dash-ved-box"><strong>${s.stats.seasonGoals}</strong><span>Gols</span></div>
                <div class="dash-ved-box"><strong>${s.stats.seasonAssists}</strong><span>Assist.</span></div>
                <div class="dash-ved-box"><strong style="color:#EABF53">${avgRating}</strong><span>Nota Média</span></div>
              </div>
              <div style="margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;font-size:0.76rem;margin-bottom:4px">
                  <span class="muted">Confiança do Treinador (${esc(a.roleStatus)})</span><strong>${a.coachTrust}%</strong>
                </div>
                <div class="j-bar"><span style="width:${a.coachTrust}%;background:#19C37D"></span></div>
              </div>
              <div class="j-rep-grid">
                <div class="j-rep-box">
                  <div class="muted" style="font-size:0.7rem">Rep. Profissional</div>
                  <div class="j-bar"><span style="width:${s.reputation.pro}%;background:#19C37D"></span></div>
                  <strong>${s.reputation.pro}/100</strong>
                </div>
                <div class="j-rep-box">
                  <div class="muted" style="font-size:0.7rem">Rep. na Várzea</div>
                  <div class="j-bar"><span style="width:${s.reputation.varzea}%;background:#EABF53"></span></div>
                  <strong>${s.reputation.varzea}/100</strong>
                </div>
              </div>
            </div>

            <div class="card dash-card">
              <div class="dash-card-head">
                <span class="dash-card-title">${ic("target")} Objetivos da Temporada</span>
              </div>
              <div class="sub-list">
                ${s.goals.map((g) => `<div class="sub-row" style="font-size:0.8rem"><span>${g.done ? `${ic("check-circle", "qf-green")}` : "⬜"} ${esc(g.text)}</span></div>`).join("")}
              </div>
            </div>

            <div class="card dash-card">
              <div class="dash-card-head">
                <span class="dash-card-title">${ic("flame", "qf-amber")} Convite de Extra (Várzea)</span>
                <button class="dash-link" data-j-tab="mercado">Ver Extras →</button>
              </div>
              ${
                topExtra
                  ? `
                    <div class="dash-market-row" style="flex-direction:column;align-items:stretch;gap:8px">
                      <div style="display:flex;justify-content:space-between;align-items:center">
                        <span class="pos-badge pos-ALA">${JE().formatMoney(topExtra.fee)}</span>
                        <span class="j-risk-badge j-risk-${topExtra.risk.cls}">Risco: ${esc(topExtra.risk.label)}</span>
                      </div>
                      <strong style="font-size:0.86rem">${esc(topExtra.title)}</strong>
                      <button class="btn btn-sm ${topExtra.risk.pct >= 48 ? "btn-red" : "btn-amber"}" data-j-play-extra="${topExtra.id}" style="width:100%">
                        ${topExtra.risk.pct > 0 ? "Jogar Escondido" : "Jogar Extra"} (-${topExtra.energyCost}% Físico)
                      </button>
                    </div>
                  `
                  : `<p class="muted">Sem convites de várzea no momento.</p>`
              }
            </div>
          </div>

          <!-- Linha 3: Contrato + Últimas Notícias -->
          <div class="grid-2">
            <div class="card dash-card">
              <div class="dash-card-head">
                <span class="dash-card-title">${ic("file")} Contrato &amp; Empresário</span>
                <button class="dash-link" data-j-tab="mercado">Gerenciar →</button>
              </div>
              <div class="dash-ved-grid" style="margin-bottom:0">
                <div class="dash-ved-box"><strong>${s.contract.type.toUpperCase()}</strong><span>Vínculo</span></div>
                <div class="dash-ved-box"><strong style="color:#19C37D">${JE().formatMoney(s.contract.salary)}</strong><span>Salário/Mês</span></div>
                <div class="dash-ved-box"><strong>${esc(s.agent.name.split(" ")[0])}</strong><span>Empresário</span></div>
              </div>
            </div>

            <div class="card dash-card">
              <div class="dash-card-head">
                <span class="dash-card-title">${ic("news")} Últimas Notícias</span>
                <button class="dash-link" data-j-tab="vida">Ver Mais →</button>
              </div>
              <div class="dash-news-list">
                ${s.news
                  .slice(0, 2)
                  .map(
                    (n) => `
                  <div class="dash-news-item">
                    <strong>${esc(n.title)}</strong>
                    <p class="muted">${esc(n.body)}</p>
                  </div>`
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </div>
      `;
    },

    renderPlayerTab() {
      const D = JD();
      const s = this.state;
      const a = s.athlete;
      const avgRating = s.stats.seasonMatches > 0 ? (s.stats.seasonRatingSum / s.stats.seasonMatches).toFixed(1) : "-";

      return `
        <div class="grid-2">
          <div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Atributos Individuais (12)</h2>
                <p class="muted">Estilo: <strong>${esc(a.styleName)}</strong> · Pé ${esc(a.foot)} · OVR <strong>${a.ovr}</strong> / POT <strong>${a.pot}</strong></p>
              </div>
              <span class="pos-badge pos-ALA">${a.skillPoints || 0} pts hab.</span>
            </div>
            ${(() => {
              const lvl = a.level || 1;
              const xpNeed = 100 + (lvl - 1) * 40;
              const xpCur = a.xp || 0;
              const xpPct = Math.min(100, Math.round((xpCur / xpNeed) * 100));
              return `<div style="margin-bottom:12px">
                <div style="display:flex;justify-content:space-between;font-size:0.76rem;margin-bottom:4px">
                  <span><strong>Nível ${lvl}</strong> · +25 pts ao subir</span>
                  <span class="muted">${xpCur} / ${xpNeed} XP</span>
                </div>
                <div class="j-bar"><span style="width:${xpPct}%;background:var(--accent)"></span></div>
              </div>`;
            })()}
            <div class="j-attr-grid">
              ${D.ATTR_META.map((m) => {
                const v = a.attrs[m.key] || 50;
                const col = v >= 80 ? "#22c55e" : v >= 68 ? "#38bdf8" : "#f59e0b";
                const cost = JE().getAttrUpgradeCost ? JE().getAttrUpgradeCost(v) : 20;
                const maxCap = Math.min(99, a.pot || 95);
                const canUp = v < maxCap && (a.skillPoints || 0) >= cost;
                return `
                  <div class="j-attr-row">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.8rem;gap:6px;margin-bottom:3px">
                      <span>${m.label}</span>
                      <span style="display:flex;align-items:center;gap:6px">
                        <strong>${v}</strong>
                        <button type="button" class="btn btn-sm ${canUp ? "btn-primary" : ""}" data-j-upgrade-attr="${m.key}" ${canUp ? "" : "disabled"} style="padding:2px 7px;font-size:0.68rem" title="${v >= maxCap ? "Potencial máximo" : `Evoluir +1 por ${cost} pts`}">
                          ${v >= maxCap ? "MAX" : `+1 (${cost})`}
                        </button>
                      </span>
                    </div>
                    <div class="j-bar"><span style="width:${v}%;background:${col}"></span></div>
                  </div>`;
              }).join("")}
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Habilidades Especiais &amp; Estatísticas</h2>
            </div>
            <div class="sub-list" style="margin-bottom:14px">
              ${D.SPECIAL_SKILLS.map((sk) => {
                const has = a.skills.includes(sk.id);
                const curAttrVal = a.attrs[sk.reqAttr] || 0;
                const attrOk = curAttrVal >= sk.reqVal;
                const ptsOk = (a.skillPoints || 0) >= sk.xpCost;
                const can = !has && attrOk && ptsOk;
                const lockHint = !attrOk
                  ? `Falta ${sk.reqAttr.toUpperCase()} ${sk.reqVal} (atual ${curAttrVal})`
                  : !ptsOk
                  ? `Falta ${sk.xpCost - (a.skillPoints || 0)} pts`
                  : "Pronta!";
                return `
                  <div class="sub-row">
                    <div>
                      <strong>${has ? `${ic("star", "qf-gold")} ` : ""}${esc(sk.name)}</strong>
                      <div class="muted" style="font-size:0.74rem">${esc(sk.desc)} · Req: ${sk.reqAttr.toUpperCase()} ${sk.reqVal} · ${sk.xpCost} pts</div>
                      ${!has ? `<div style="font-size:0.7rem;color:${can ? "#19C37D" : "#94a3b8"}">${esc(lockHint)}</div>` : ""}
                    </div>
                    ${
                      has
                        ? `<span class="pos-badge pos-ALA">Ativa</span>`
                        : `<button class="btn btn-sm ${can ? "btn-primary" : "btn-blue"}" data-j-unlock-skill="${sk.id}" ${can ? "" : "disabled"}>Desbloquear</button>`
                    }
                  </div>`;
              }).join("")}
            </div>

            <h3 style="font-size:0.88rem;color:var(--gold);margin-bottom:8px">Estatísticas da Carreira</h3>
            <div class="stats-grid" style="margin-bottom:14px">
              <div class="stat-box"><div class="val">${s.stats.careerMatches}</div><div class="lbl">Jogos Oficiais</div></div>
              <div class="stat-box"><div class="val">${s.stats.careerGoals}G / ${s.stats.careerAssists}A</div><div class="lbl">Gols / Assist.</div></div>
              <div class="stat-box"><div class="val">${avgRating}</div><div class="lbl">Nota Média</div></div>
              <div class="stat-box"><div class="val">${s.stats.extrasPlayed}</div><div class="lbl">Jogos Extras</div></div>
              <div class="stat-box"><div class="val">${JE().formatMoney(s.stats.extrasEarned)}</div><div class="lbl">Cachês Várzea</div></div>
              <div class="stat-box"><div class="val">${ic("flag-br", "qf-green")} ${s.stats.selecaoCaps} (${s.stats.selecaoGoals}G)</div><div class="lbl">Seleção BR</div></div>
            </div>

            <h3 style="font-size:0.88rem;color:var(--accent);margin-bottom:8px">${ic("trophy", "qf-gold")} Momentos Marcantes da Carreira</h3>
            ${
              Array.isArray(s.milestones) && s.milestones.length > 0
                ? `<div class="sub-list" style="max-height:220px;overflow-y:auto">
                    ${s.milestones
                      .slice(0, 10)
                      .map(
                        (ms) => `
                      <div class="sub-row" style="flex-direction:column;align-items:flex-start;gap:2px">
                        <div style="display:flex;justify-content:space-between;width:100%;gap:8px">
                          <strong style="font-size:0.84rem">${esc(ms.title)}</strong>
                          <span class="muted" style="font-size:0.72rem">Temp. ${ms.season}</span>
                        </div>
                        <span class="muted" style="font-size:0.76rem">${esc(ms.detail)}</span>
                      </div>`
                      )
                      .join("")}
                  </div>`
                : `<p class="muted" style="font-size:0.82rem">Jogue partidas oficiais para registrar estreias, primeiros gols, hat-tricks e jogos históricos na sua linha do tempo!</p>`
            }
          </div>
        </div>
      `;
    },

    drawMomentCourt(canvas, match, play, progress) {
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const W = canvas.width;
      const H = canvas.height;
      const pad = 14;
      const cw = W - pad * 2;
      const ch = H - pad * 2;

      // Quadra de futsal azul-escura com listras sutis
      ctx.fillStyle = "#08142a";
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#123466" : "#153d75";
        ctx.fillRect(pad + (cw / 8) * i, pad, cw / 8, ch);
      }

      // Linhas da quadra
      ctx.strokeStyle = "rgba(255,255,255,0.8)";
      ctx.lineWidth = 2;
      ctx.strokeRect(pad, pad, cw, ch);
      ctx.beginPath();
      ctx.moveTo(W / 2, pad);
      ctx.lineTo(W / 2, H - pad);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 26, 0, Math.PI * 2);
      ctx.stroke();
      // Áreas
      ctx.beginPath();
      ctx.arc(pad, H / 2, 46, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W - pad, H / 2, 46, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.stroke();
      // Balizas
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(pad - 6, H / 2 - 22, 6, 44);
      ctx.fillRect(W - pad, H / 2 - 22, 6, 44);

      const p = Math.max(0, Math.min(1, progress || 0));
      const lerp = (a, b, t) => a + (b - a) * t;
      const num = (this.state && this.state.athlete && this.state.athlete.shirtNumber) || 10;
      const myColor = (this.state && this.state.club && this.state.club.color) || "#22c55e";

      const drawToken = (nx, ny, col, label, highlight) => {
        const x = pad + nx * cw;
        const y = pad + ny * ch;
        if (highlight) {
          ctx.beginPath();
          ctx.arc(x, y, 17, 0, Math.PI * 2);
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 9.5px 'Chakra Petch', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(label), x, y + 0.5);
      };

      let meX = 0.55, meY = 0.35;
      let mateX = 0.72, mateY = 0.74;
      let defX = 0.70, defY = 0.40;
      let gkX = 0.94, gkY = 0.50;
      let ballX = 0.57, ballY = 0.36;
      let trail = [];

      if (play) {
        if (play.kind === "goal") {
          const tMove = Math.min(1, p * 2.2);
          const tShot = Math.max(0, (p - 0.42) / 0.58);
          meX = lerp(0.52, 0.73, tMove);
          meY = lerp(0.30, 0.46, tMove);
          defX = lerp(0.68, play.success ? 0.62 : 0.76, tMove);
          defY = lerp(0.40, play.success ? 0.28 : 0.48, tMove);
          gkY = lerp(0.50, play.success ? 0.62 : 0.42, tShot);
          const endX = play.success ? 0.99 : play.counterGoal ? 0.10 : 0.93;
          const endY = play.success ? 0.40 : play.counterGoal ? 0.50 : 0.22;
          ballX = tShot > 0 ? lerp(meX, endX, tShot) : meX + 0.02;
          ballY = tShot > 0 ? lerp(meY, endY, tShot) : meY;
          if (tShot > 0) trail = [{ x: meX, y: meY }, { x: ballX, y: ballY }];
        } else if (play.kind === "assist") {
          const tPass = Math.min(1, p * 2.1);
          const tFinish = Math.max(0, (p - 0.48) / 0.52);
          meX = lerp(0.52, 0.64, tPass);
          meY = 0.26;
          mateX = lerp(0.68, 0.84, p);
          mateY = lerp(0.76, 0.58, p);
          defX = lerp(0.70, play.success ? 0.68 : 0.76, tPass);
          defY = lerp(0.45, play.success ? 0.38 : 0.48, tPass);
          if (tFinish <= 0) {
            ballX = lerp(meX, play.success ? mateX : defX, tPass);
            ballY = lerp(meY, play.success ? mateY : defY, tPass);
            trail = [{ x: meX, y: meY }, { x: ballX, y: ballY }];
          } else if (play.success) {
            ballX = lerp(mateX, 0.99, tFinish);
            ballY = lerp(mateY, 0.46, tFinish);
            trail = [{ x: mateX, y: mateY }, { x: ballX, y: ballY }];
          } else {
            ballX = defX;
            ballY = defY;
          }
        } else if (play.kind === "tackle") {
          defX = lerp(0.32, play.success ? 0.52 : 0.84, p);
          defY = 0.52;
          meX = lerp(0.62, 0.50, Math.min(1, p * 1.5));
          meY = lerp(0.36, 0.52, Math.min(1, p * 1.5));
          gkX = 0.06;
          ballX = play.success ? lerp(defX, 0.75, Math.max(0, (p - 0.5) * 2)) : lerp(defX, 0.02, Math.max(0, (p - 0.55) * 2.2));
          ballY = 0.52;
        } else if (play.kind === "save") {
          gkX = 0.94;
          meX = 0.08;
          meY = lerp(0.50, play.success ? 0.42 : 0.62, p);
          defX = 0.34;
          defY = 0.42;
          const endX = play.success ? 0.25 : 0.01;
          const endY = play.success ? 0.20 : 0.44;
          ballX = p < 0.55 ? lerp(defX, 0.08, p / 0.55) : lerp(0.08, endX, (p - 0.55) / 0.45);
          ballY = p < 0.55 ? lerp(defY, 0.44, p / 0.55) : lerp(0.44, endY, (p - 0.55) / 0.45);
          trail = [{ x: defX, y: defY }, { x: ballX, y: ballY }];
        } else {
          meX = lerp(0.50, 0.64, p);
          meY = lerp(0.50, 0.42, p);
          ballX = meX + 0.02;
          ballY = meY;
        }
      }

      // Desenha jogadores
      drawToken(gkX, gkY, "#f59e0b", "GK", false);
      drawToken(defX, defY, "#ef4444", "ADV", false);
      if (play && play.kind !== "save") {
        drawToken(mateX, mateY, myColor, "CO", false);
      }
      drawToken(meX, meY, myColor, num, true);

      // Rastro da bola
      if (trail.length === 2) {
        ctx.beginPath();
        ctx.moveTo(pad + trail[0].x * cw, pad + trail[0].y * ch);
        ctx.lineTo(pad + trail[1].x * cw, pad + trail[1].y * ch);
        ctx.strokeStyle = play && play.kind === "goal" ? "rgba(249,115,22,0.75)" : "rgba(250,204,21,0.75)";
        ctx.lineWidth = 4;
        ctx.stroke();
      }

      // Bola
      const bx = pad + ballX * cw;
      const by = pad + ballY * ch;
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fillStyle = "#fef08a";
      ctx.fill();
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Banner + confetes na mini-quadra quando sai gol/assistência
      if (play && p >= 0.65 && play.success && (play.kind === "goal" || play.kind === "assist")) {
        const cols = ["#19C37D", "#EABF53", "#F1F5F9"];
        for (let i = 0; i < 16; i++) {
          const ang = (i / 16) * Math.PI * 2;
          const dist = (p - 0.65) * 140;
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(W - pad - 18 + Math.cos(ang) * dist, H / 2 + Math.sin(ang) * dist, 4, 4);
        }
      }
      if (play && p >= 0.72) {
        const bw = 250;
        const bh = 38;
        ctx.fillStyle = play.success ? "rgba(16, 27, 45, 0.94)" : "rgba(42, 10, 14, 0.94)";
        ctx.fillRect(W / 2 - bw / 2, H / 2 - bh / 2, bw, bh);
        ctx.strokeStyle = play.success ? "#19C37D" : "#ef4444";
        ctx.lineWidth = 2;
        ctx.strokeRect(W / 2 - bw / 2, H / 2 - bh / 2, bw, bh);
        ctx.fillStyle = play.success ? "#19C37D" : "#fca5a5";
        ctx.font = "800 15px 'Archivo', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(play.banner || "", W / 2, H / 2 + 1);
      }
    },

    runPlayAnimation() {
      if (this.playRafId) cancelAnimationFrame(this.playRafId);
      const canvas = document.getElementById("j-moment-court");
      const m = this.state && this.state.liveMatch;
      if (!canvas || !m) return;

      const useV2Court = m.engineVersion === 2 && window.FM.JourneyCourt && window.FM.JourneyCourt.drawTacticalCourt;
      if (useV2Court) {
        if (m.showingReplay && m.lastPlay) {
          const start = performance.now();
          const duration = 950;
          const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            window.FM.JourneyCourt.drawTacticalCourt(canvas, this.state, m, m.lastPlay, p);
            if (p < 1) this.playRafId = requestAnimationFrame(step);
            else this.playRafId = null;
          };
          this.playRafId = requestAnimationFrame(step);
          return;
        }
        if (m.moveAnimPending && m.selectedMove) {
          const start = performance.now();
          const duration = 420;
          const step = (now) => {
            const p = Math.min(1, (now - start) / duration);
            window.FM.JourneyCourt.drawTacticalCourt(canvas, this.state, m, null, p);
            if (p < 1) {
              this.playRafId = requestAnimationFrame(step);
            } else {
              m.moveAnimPending = false;
              this.playRafId = null;
            }
          };
          this.playRafId = requestAnimationFrame(step);
          return;
        }
        window.FM.JourneyCourt.drawTacticalCourt(canvas, this.state, m, null, 1);
        return;
      }

      if (!m.showingReplay || !m.lastPlay) {
        this.drawMomentCourt(canvas, m, null, 0);
        return;
      }
      const start = performance.now();
      const duration = 950;
      const step = (now) => {
        const p = Math.min(1, (now - start) / duration);
        this.drawMomentCourt(canvas, m, m.lastPlay, p);
        if (p < 1) {
          this.playRafId = requestAnimationFrame(step);
        } else {
          this.playRafId = null;
        }
      };
      this.playRafId = requestAnimationFrame(step);
    },

    renderMatchTab() {
      const s = this.state;
      const m = s.liveMatch;
      if (m && !m.finished) {
        const isV2 = m.engineVersion === 2 && m.currentSituation;
        const mom = isV2 ? m.currentSituation : m.moments[m.momentIdx];
        const totalMoments = isV2 ? m.targetMoments : m.moments.length;
        const curNum = isV2 ? Math.min(totalMoments, m.momentsPlayed + (m.showingReplay ? 0 : 1)) : m.momentIdx + 1;
        const clockMin = isV2 ? m.minute : mom.min;
        const halfLabel = isV2 ? `${m.half}ºT` : "JOGO";
        const staminaVal = isV2 ? m.stamina : s.athlete.fitness;
        const st = m.stats || {};

        return `
          <div class="card">
            <div class="scoreboard">
              <div class="score-team"><div class="score-team-name">${clubLogo({ logo: m.myTeamLogo, color: s.club.color }, 26)} <span>${esc(m.myTeamName)}</span></div></div>
              <div class="score-center">
                <div class="score-digits">${m.myScore} - ${m.oppScore}</div>
                <div class="match-clock">${halfLabel} · ${clockMin}' · LANCE ${curNum}/${totalMoments}</div>
              </div>
              <div class="score-team right"><div class="score-team-name"><span>${esc(m.oppName)}</span> ${clubLogo({ logo: m.oppLogo, color: "#ef4444" }, 26)}</div></div>
            </div>

            ${
              isV2
                ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:0.78rem">
                    <div style="display:flex;gap:6px;flex-wrap:wrap">
                      <span class="pos-badge ${m.possession === "my" ? "pos-ALA" : "pos-GK"}">Posse: ${m.possession === "my" ? "Seu Time" : esc(m.oppName)}</span>
                      <span class="pos-badge ${m.oppFouls >= 5 || m.myFouls >= 5 ? "pos-PIVO" : "pos-FIXO"}">Faltas: ${m.myFouls} x ${m.oppFouls}</span>
                      <span class="pos-badge ${staminaVal < 45 ? "pos-PIVO" : "pos-FIXO"}">Fôlego: ${staminaVal}%</span>
                      <span class="pos-badge pos-FIXO">Modo: ${esc(m.modeLabel || "Casual")}</span>
                    </div>
                    <button class="btn btn-sm" id="j-sim-rest" title="Simular automaticamente o restante da partida">Simular Restante</button>
                  </div>`
                : ""
            }

            <div class="court-wrap" style="margin-bottom:10px">
              <canvas id="j-moment-court" width="560" height="260" style="width:100%;height:auto;display:block;border-radius:10px"></canvas>
            </div>

            ${
              isV2 && m.activeEvent
                ? `<div style="background:rgba(250,204,21,0.12);border:1px solid rgba(250,204,21,0.42);border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:0.8rem">
                    ${ic("bolt", "qf-amber")} <strong style="color:#fde68a">${esc(m.activeEvent.title)}</strong> <span class="muted">${esc(m.activeEvent.desc)}</span>
                  </div>`
                : ""
            }

            ${
              isV2 && !m.showingReplay && window.FM.JourneyMatch
                ? (() => {
                    const moves = window.FM.JourneyMatch.getTacticalMovesForSituation(mom, s.athlete);
                    if (moves.length === 0) return "";
                    if (m.selectedMove && m.moveMeta) {
                      return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;background:rgba(25,195,125,0.12);border:1px solid rgba(25,195,125,0.38);border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:0.8rem">
                        <span>${ic("target", "qf-green")} <strong>Movimentação ativa:</strong> ${esc(m.moveMeta.label)}</span>
                        <span class="pos-badge pos-ALA">${esc(m.moveMeta.effect)}</span>
                      </div>`;
                    }
                    return `<div style="margin-bottom:10px">
                      <div class="muted" style="font-size:0.75rem;margin-bottom:6px">${ic("target")} Movimentação tática na quadra (opcional antes da ação):</div>
                      <div class="btn-group" style="gap:6px;flex-wrap:wrap">
                        ${moves
                          .map(
                            (mv) => `<button type="button" class="btn btn-sm" data-j-tact-move="${mv.id}" style="flex:1 1 130px;justify-content:space-between;display:flex;gap:6px">
                              <span>${esc(mv.label)}</span>
                              <span style="opacity:0.78;font-size:0.7rem">${esc(mv.effect)}</span>
                            </button>`
                          )
                          .join("")}
                      </div>
                    </div>`;
                  })()
                : ""
            }

            <div class="stats-grid" style="margin-bottom:12px">
              <div class="stat-box"><div class="val" style="color:var(--gold)">${m.rating.toFixed(1)}</div><div class="lbl">Sua Nota</div></div>
              <div class="stat-box"><div class="val">${m.goals}G / ${m.assists}A</div><div class="lbl">Gols / Assist.</div></div>
              <div class="stat-box"><div class="val">${m.tackles + m.saves}</div><div class="lbl">Defesas/Desarmes</div></div>
              ${
                isV2
                  ? `<div class="stat-box"><div class="val">${st.passesCompleted || 0}/${st.passesAttempted || 0}</div><div class="lbl">Passes / Dribles (${st.dribblesWon || 0})</div></div>`
                  : ""
              }
            </div>

            ${
              m.showingReplay && m.lastPlay
                ? `
                  <div class="card j-moment-card" style="text-align:center">
                    <span class="pos-badge ${m.lastPlay.success ? "pos-ALA" : "pos-PIVO"}" style="margin-bottom:6px;display:inline-block">${esc(m.lastPlay.banner)}</span>
                    <p style="font-size:0.9rem;margin-bottom:12px">${esc(m.logs[0] || "")}</p>
                    <button class="btn btn-primary" id="j-next-moment" style="width:100%">
                      ${
                        m.pendingFinish
                          ? "Encerrar Partida & Ver Nota Final ▶"
                          : m.nextChain
                          ? "Continuar Sequência da Jogada ▶"
                          : "Próximo Momento da Partida ▶"
                      }
                    </button>
                  </div>
                `
                : `
                  <div class="card j-moment-card">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
                      <span class="pos-badge ${mom.isChain ? "pos-ALA" : "pos-PIVO"}">${esc(mom.tag || `MOMENTO DECISIVO — ${clockMin}'`)}</span>
                      ${isV2 ? `<span class="muted" style="font-size:0.75rem">Pressão: <strong>${esc(mom.pressure || m.pressure)}</strong> · Pé: ${esc(s.athlete.foot)}</span>` : ""}
                    </div>
                    <h2 class="card-title" style="font-size:1.12rem;margin-bottom:4px">${esc(mom.title)}</h2>
                    <p class="muted" style="margin-bottom:10px;font-size:0.86rem">${esc(mom.desc)}</p>
                    ${
                      isV2 && mom.defenseCue
                        ? `<div style="background:rgba(56,189,248,0.10);border:1px solid rgba(56,189,248,0.34);border-radius:9px;padding:7px 10px;margin-bottom:10px;font-size:0.79rem;color:#bae6fd">
                            ${ic("search", "qf-blue")} ${esc(mom.defenseCue.text)}
                          </div>`
                        : ""
                    }
                    <div class="btn-group" style="flex-direction:column">
                      ${mom.options
                        .map((o) => {
                          const attrKey = o.primary || o.attr;
                          const hasSkill = o.skill && s.athlete.skills.includes(o.skill);
                          const riskTag = o.risk === "alto" ? "Alto risco" : o.risk === "baixo" ? "Seguro" : "Equilibrado";
                          return `<button class="btn btn-primary" data-j-moment-opt="${o.id}" style="width:100%;justify-content:space-between;display:flex;gap:8px">
                            <span>${ic("bolt", "qf-amber")} ${esc(o.label)}</span>
                            <span style="opacity:0.88;font-size:0.75rem;white-space:nowrap">${attrKey.toUpperCase()} ${s.athlete.attrs[attrKey] || 58}${isV2 ? ` · ${riskTag}` : ""}${hasSkill ? ` · ${ic("star", "qf-gold")}` : ""}</span>
                          </button>`;
                        })
                        .join("")}
                    </div>
                  </div>
                `
            }

            <div class="commentary-log" style="margin-top:12px;height:135px">
              ${m.logs.map((l) => `<div class="log-item info">${esc(l)}</div>`).join("")}
            </div>
          </div>
        `;
      }

      const rep = s.lastMatchReport;
      const nextFx = s.fixtures.find((f) => !f.played);
      const selectedMode = s.preferredMatchMode || "casual";
      const modes = window.FM.JourneyMatch ? Object.values(window.FM.JourneyMatch.MODES) : [];

      return `
        <div class="grid-2">
          <div class="card">
            <h2 class="card-title" style="margin-bottom:8px">Próxima Partida Oficial</h2>
            ${
              nextFx
                ? `<div class="sub-row" style="margin-bottom:12px">
                    <span class="club-inline">${clubLogo(s.club, 26)} <strong>${esc(s.club.name)}</strong> x <strong>${esc(nextFx.opponentName)}</strong> ${clubLogo({ logo: nextFx.opponentLogo, color: nextFx.opponentColor }, 26)}</span>
                    <span class="muted">${JE().formatDateBR(nextFx.date)}</span>
                  </div>
                  ${
                    modes.length > 0
                      ? `<div style="margin-bottom:12px">
                          <div class="muted" style="font-size:0.76rem;margin-bottom:6px">Estilo de participação na partida:</div>
                          <div class="btn-group" style="gap:6px">
                            ${modes
                              .map(
                                (md) => `
                              <button type="button" class="btn btn-sm ${selectedMode === md.id ? "btn-primary" : ""}" data-j-match-mode="${md.id}" title="${esc(md.desc)}" style="flex:1">
                                ${esc(md.label)}
                              </button>`
                              )
                              .join("")}
                          </div>
                          <div class="muted" style="font-size:0.74rem;margin-top:4px">${esc((window.FM.JourneyMatch.getModeConfig(selectedMode) || {}).desc || "")}</div>
                        </div>`
                      : ""
                  }
                  ${
                    s.preMatchTrained
                      ? `<button class="btn btn-primary" id="j-start-match" style="width:100%">${ic("futsal-ball")} Entrar em Quadra (${esc((window.FM.JourneyMatch ? window.FM.JourneyMatch.getModeConfig(selectedMode).label : "Casual"))})</button>`
                      : `<button class="btn btn-amber" data-j-tab="carreira" style="width:100%">${ic("dumbbell")} Ir fazer o Treino Obrigatório primeiro</button>`
                  }`
                : `<p class="muted">Sem partidas agendadas no momento.</p>`
            }
          </div>

          <div class="card">
            <h2 class="card-title" style="margin-bottom:8px">Relatório da Última Partida</h2>
            ${
              rep
                ? `
                <div class="stats-grid" style="margin-bottom:10px">
                  <div class="stat-box"><div class="val" style="color:var(--gold)">${rep.rating.toFixed(1)}</div><div class="lbl">Nota (0-10)</div></div>
                  <div class="stat-box"><div class="val">${rep.myScore} x ${rep.oppScore}</div><div class="lbl">Placar</div></div>
                  <div class="stat-box"><div class="val">${rep.minutes}'</div><div class="lbl">Minutos</div></div>
                </div>
                <p style="font-size:0.86rem;margin-bottom:6px"><strong>vs ${esc(rep.oppName)}</strong> · ${rep.goals} gol(s), ${rep.assists} assist., ${rep.tackles + rep.saves} ações defensivas${rep.stats ? `, ${rep.stats.dribblesWon || 0} drible(s), ${rep.stats.passesCompleted || 0}/${rep.stats.passesAttempted || 0} passes` : ""}.</p>
                <p class="muted"><strong>Avaliação do Treinador (${rep.trustDelta >= 0 ? "+" : ""}${rep.trustDelta} confiança):</strong> ${esc(rep.coachEval)}</p>`
                : `<p class="muted">Você ainda não disputou uma partida oficial.</p>`
            }
          </div>
        </div>
      `;
    },

    renderTrainingTab() {
      const D = JD();
      const s = this.state;
      const a = s.athlete;
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Treinamento Individual</h2>
              <p class="muted">Condicionamento atual: <strong>${a.fitness}%</strong> · Treinar abaixo de 40% aumenta muito o risco de lesão!</p>
            </div>
            <button class="btn btn-amber" id="j-quick-rest">Descansar (+Físico)</button>
          </div>
          <div class="comp-grid">
            ${D.TRAINING_DRILLS.map(
              (d) => `
              <div class="comp-card" style="cursor:default">
                <h3>${esc(d.name)}</h3>
                <p class="muted" style="margin:4px 0 8px">${esc(d.desc)}</p>
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <span class="pos-badge pos-PIVO">-${d.energyCost}% Energia</span>
                  <button class="btn btn-sm btn-primary" data-j-train="${d.id}" ${a.injuredDays > 0 ? "disabled" : ""}>Treinar</button>
                </div>
              </div>`
            ).join("")}
          </div>
        </div>
      `;
    },

    renderCalendarTab() {
      const s = this.state;
      return `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Calendário da Temporada ${s.season}</h2>
              <p class="muted">Hoje: <strong>${JE().formatDateBR(s.currentDate)}</strong> · Clube: ${esc(s.club.name)}</p>
            </div>
            <div class="btn-group">
              <button class="btn btn-sm btn-blue" id="j-adv-day">+1 Dia</button>
              <button class="btn btn-sm btn-primary" id="j-adv-next">Próximo Jogo</button>
            </div>
          </div>
          <div class="sub-list">
            ${s.fixtures
              .map(
                (fx) => `
              <div class="sub-row ${!fx.played && fx.date === s.currentDate ? "selected" : ""}">
                <span class="club-inline">
                  <strong>R${fx.round}</strong>
                  <span class="muted">${JE().formatDateBR(fx.date)}</span>
                  ${clubLogo({ logo: fx.opponentLogo, color: fx.opponentColor }, 20)}
                  <span>${fx.isHome ? "Casa" : "Fora"} vs <strong>${esc(fx.opponentName)}</strong></span>
                </span>
                <span>
                  ${
                    fx.played
                      ? `<strong>${fx.myScore} x ${fx.oppScore}</strong> ${fx.rating ? `<span class="pos-badge pos-ALA">Nota ${fx.rating}</span>` : ""}`
                      : `<span class="muted">Agendado</span>`
                  }
                </span>
              </div>`
              )
              .join("")}
          </div>
        </div>
      `;
    },

    renderProfissionalTab() {
      const D = JD();
      const s = this.state;
      const subNav = `
        <div class="btn-group" style="margin-bottom:14px">
          <button class="btn btn-sm ${this.proSub === "extras" ? "btn-amber" : ""}" data-j-prosub="extras">${ic("flame", "qf-amber")} Jogos Extras (Várzea)</button>
          <button class="btn btn-sm ${this.proSub === "contratos" ? "btn-primary" : ""}" data-j-prosub="contratos">${ic("file")} Contratos</button>
          <button class="btn btn-sm ${this.proSub === "empresario" ? "btn-blue" : ""}" data-j-prosub="empresario">${ic("briefcase")} Empresário</button>
          <button class="btn btn-sm ${this.proSub === "transferencias" ? "btn-primary" : ""}" data-j-prosub="transferencias">${ic("transfer")} Transferências (${s.transferOffers.length})</button>
        </div>`;

      if (this.proSub === "extras") {
        const ruleNote =
          s.contract.type === "amador"
            ? "Contrato AMADOR: você pode disputar jogos extras livremente (0% risco)."
            : s.contract.extraPermission
            ? `${ic("check-circle", "qf-green")} LIBERAÇÃO ATIVA: seu empresário conseguiu autorização do clube para o próximo extra!`
            : `Contrato ${s.contract.type.toUpperCase()}: jogar sem autorização é ESCONDIDO e traz risco real de descoberta e punição!`;
        return (
          subNav +
          `<div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">${ic("flame", "qf-amber")} Jogos Extras — Várzea Brasileira</h2>
                <p class="muted">${ruleNote}</p>
              </div>
              <div class="btn-group">
                <button class="btn btn-sm btn-blue" data-j-agent-act="permission">Pedir Liberação ao Clube</button>
                <button class="btn btn-sm" data-j-agent-act="extras">Buscar Mais Extras</button>
              </div>
            </div>
            <div class="comp-grid">
              ${s.extrasInvites
                .map(
                  (inv) => `
                <div class="comp-card" style="cursor:default">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                    <span class="pos-badge pos-ALA">Cachê: ${JE().formatMoney(inv.fee)}</span>
                    <span class="j-risk-badge j-risk-${inv.risk.cls}">Risco: ${esc(inv.risk.label)}${inv.risk.pct > 0 ? ` (${inv.risk.pct}%)` : ""}</span>
                  </div>
                  <h3 style="font-size:0.98rem">${esc(inv.title)}</h3>
                  <p class="muted" style="margin:4px 0 8px;font-size:0.78rem">${esc(inv.desc)} ${inv.hasStream ? `${ic("video")} Com transmissão/fotos.` : ""}</p>
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <span class="muted" style="font-size:0.74rem">-${inv.energyCost}% Físico · +${inv.varzeaGain} Várzea</span>
                    <button class="btn btn-sm ${inv.risk.pct >= 48 ? "btn-red" : "btn-amber"}" data-j-play-extra="${inv.id}">
                      ${inv.risk.pct > 0 ? "Jogar Escondido" : "Jogar Extra"}
                    </button>
                  </div>
                </div>`
                )
                .join("")}
            </div>
          </div>`
        );
      }

      if (this.proSub === "contratos") {
        return (
          subNav +
          `<div class="grid-2">
            <div class="card">
              <h2 class="card-title" style="margin-bottom:10px">Contrato Atual — ${esc(s.club.name)}</h2>
              <div class="stats-grid" style="margin-bottom:12px">
                <div class="stat-box"><div class="val">${s.contract.type.toUpperCase()}</div><div class="lbl">Vínculo</div></div>
                <div class="stat-box"><div class="val">${JE().formatMoney(s.contract.salary)}</div><div class="lbl">Salário/Mês</div></div>
                <div class="stat-box"><div class="val">${s.contract.monthsLeft}m</div><div class="lbl">Duração</div></div>
              </div>
              <p class="muted" style="margin-bottom:12px">Cláusula de Extras: <strong>${s.contract.extrasRule.toUpperCase()}</strong> · Multa rescisória: <strong>${JE().formatMoney(s.contract.buyout)}</strong></p>
              <button class="btn btn-primary" id="j-renew-contract" ${s.contract.renewalNegotiatedSeason === s.season ? "disabled" : ""}>
                ${s.contract.renewalNegotiatedSeason === s.season ? `${ic("lock", "qf-amber")} Já negociado nesta temporada` : "Pedir Aumento / Renovação (1x por temporada)"}
              </button>
            </div>
            <div class="card">
              <h2 class="card-title" style="margin-bottom:10px">Histórico Disciplinar (${s.disciplinary.infractions} infração(ões))</h2>
              ${
                s.disciplinary.history.length === 0
                  ? `<p class="muted">Ficha limpa! Nenhuma punição registrada.</p>`
                  : `<div class="sub-list">${s.disciplinary.history.map((h) => `<div class="sub-row" style="flex-direction:column;align-items:flex-start"><strong>${JE().formatDateBR(h.date)} — ${esc(h.reason)}</strong><span class="muted" style="font-size:0.76rem">${esc(h.penalty)}</span></div>`).join("")}</div>`
              }
            </div>
          </div>`
        );
      }

      if (this.proSub === "empresario") {
        return (
          subNav +
          `<div class="grid-2">
            <div class="card">
              <h2 class="card-title" style="margin-bottom:6px">Seu Empresário: ${esc(s.agent.name)}</h2>
              <p class="muted" style="margin-bottom:12px">${esc(s.agent.desc)} · Qualidade: <strong>${s.agent.quality}/100</strong> · Custo: ${JE().formatMoney(s.agent.monthlyCost)}/mês</p>
              <div class="btn-group" style="flex-direction:column">
                <button class="btn btn-primary" data-j-agent-act="clubs" style="width:100%">${ic("search")} Buscar Propostas de Clubes Brasileiros</button>
                <button class="btn btn-blue" data-j-agent-act="sponsor" style="width:100%">${ic("handshake", "qf-green")} Procurar Novo Patrocinador</button>
                <button class="btn btn-amber" data-j-agent-act="permission" style="width:100%">${ic("clipboard")} Negociar Liberação de Extra com o Clube</button>
                <button class="btn" data-j-agent-act="extras" style="width:100%">${ic("flame", "qf-amber")} Encontrar Novos Jogos Extras na Várzea</button>
              </div>
            </div>
            <div class="card">
              <h2 class="card-title" style="margin-bottom:10px">Trocar de Empresário</h2>
              <div class="sub-list">
                ${D.AGENTS_CATALOG.map(
                  (ag) => `
                  <div class="sub-row">
                    <div>
                      <strong>${esc(ag.name)}</strong> <span class="pos-badge pos-FIXO">Qual. ${ag.quality}</span>
                      <div class="muted" style="font-size:0.74rem">${JE().formatMoney(ag.monthlyCost)}/mês · ${esc(ag.desc)}</div>
                    </div>
                    ${
                      s.agent.id === ag.id
                        ? `<span class="pos-badge pos-ALA">Atual</span>`
                        : `<button class="btn btn-sm btn-blue" data-j-hire-agent="${ag.id}">Contratar</button>`
                    }
                  </div>`
                ).join("")}
              </div>
            </div>
          </div>`
        );
      }

      // Transferências nacionais (somente no fim da temporada + 3 clubes travados!)
      const remainingGames = (s.fixtures || []).filter((f) => !f.played).length;
      return (
        subNav +
        `<div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Transferências Nacionais (100% Brasil)</h2>
              <p class="muted">
                ${
                  s.transferWindowOpen
                    ? `${ic("unlock", "qf-green")} Janela de Fim de Temporada ABERTA! Apenas estes 3 clubes interessados estão disponíveis nesta janela (novos clubes só na próxima janela).`
                    : `${ic("lock", "qf-amber")} Janela FECHADA durante a temporada. Faltam ${remainingGames} partida(s) para abrir a janela de transferências.`
                }
              </p>
            </div>
            ${
              s.transferWindowOpen
                ? `<button class="btn btn-sm btn-primary" id="j-stay-club">Ficar no ${esc(s.club.short)} (Temp. ${s.season + 1})</button>`
                : `<span class="pos-badge pos-PIVO">JANELA FECHADA</span>`
            }
          </div>
          ${
            !s.transferWindowOpen
              ? `<p class="muted">Continue atuando bem pelo ${esc(s.club.name)}! Ao encerrar a última rodada, 3 clubes brasileiros interessados farão proposta oficial.</p>`
              : `<div class="comp-grid">
                  ${s.transferOffers
                    .slice(0, 3)
                    .map(
                      (o) => `
                    <div class="comp-card" style="cursor:default">
                      <div class="club-inline" style="margin-bottom:6px">${clubLogo(o.club, 28)} <strong>${esc(o.club.name)}</strong></div>
                      <p class="muted" style="font-size:0.8rem">${esc(o.club.compName)} · ${o.isLoan ? "Empréstimo Nacional" : `Contrato ${o.contractType}`}</p>
                      <p style="margin:6px 0;font-weight:700;color:#19C37D">${JE().formatMoney(o.salary)} / mês (${o.months} meses)</p>
                      <p class="muted" style="font-size:0.74rem;margin-bottom:8px">Cláusula de Extras: ${o.extrasRule.toUpperCase()}</p>
                      <button class="btn btn-sm btn-primary" data-j-accept-transfer="${o.id}" style="width:100%">Assinar para Temp. ${s.season + 1}</button>
                    </div>`
                    )
                    .join("")}
                </div>`
          }
        </div>`
      );
    },

    renderPessoalTab() {
      const D = JD();
      const s = this.state;
      const subNav = `
        <div class="btn-group" style="margin-bottom:14px">
          <button class="btn btn-sm ${this.perSub === "financas" ? "btn-primary" : ""}" data-j-persub="financas">${ic("money", "qf-green")} Finanças</button>
          <button class="btn btn-sm ${this.perSub === "bens" ? "btn-blue" : ""}" data-j-persub="bens">${ic("home")} Bens &amp; Família</button>
          <button class="btn btn-sm ${this.perSub === "patrocinios" ? "btn-amber" : ""}" data-j-persub="patrocinios">${ic("handshake", "qf-green")} Patrocínios (${s.finances.sponsors.length})</button>
          <button class="btn btn-sm ${this.perSub === "noticias" ? "btn-primary" : ""}" data-j-persub="noticias">${ic("news")} Notícias</button>
          <button class="btn btn-sm ${this.perSub === "calendario" ? "btn-blue" : ""}" data-j-persub="calendario">${ic("calendar")} Calendário</button>
        </div>`;

      if (this.perSub === "noticias") return subNav + this.renderNewsTab();
      if (this.perSub === "calendario") return subNav + this.renderCalendarTab();

      if (this.perSub === "bens") {
        return (
          subNav +
          `<div class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Bens, Família &amp; Preparação Particular</h2>
                <p class="muted">Saldo disponível: <strong>${JE().formatMoney(s.finances.balance)}</strong></p>
              </div>
              <button class="btn btn-sm btn-amber" id="j-help-family">${ic("heart", "qf-red")} Ajudar Família (+Moral)</button>
            </div>
            <div class="comp-grid">
              ${D.LIFESTYLE_ITEMS.map((it) => {
                const owned = s.finances.ownedItems.includes(it.id);
                return `
                  <div class="comp-card" style="cursor:default">
                    <span class="pos-badge pos-FIXO" style="margin-bottom:4px;display:inline-block">${it.category.toUpperCase()}</span>
                    <h3 style="font-size:0.95rem">${esc(it.name)}</h3>
                    <p class="muted" style="font-size:0.76rem;margin:4px 0 8px">Custo mensal: ${JE().formatMoney(it.monthlyCost)} · +${it.moraleBonus} Moral${it.recoveryBonus ? ` · +${it.recoveryBonus}% Recup.` : ""}</p>
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <strong>${it.price > 0 ? JE().formatMoney(it.price) : "Inicial"}</strong>
                      ${
                        owned
                          ? `<span class="pos-badge pos-ALA">Adquirido</span>`
                          : `<button class="btn btn-sm btn-primary" data-j-buy-item="${it.id}" ${s.finances.balance >= it.price ? "" : "disabled"}>Comprar</button>`
                      }
                    </div>
                  </div>`;
              }).join("")}
            </div>
          </div>`
        );
      }

      if (this.perSub === "patrocinios") {
        return (
          subNav +
          `<div class="card">
            <div class="card-header">
              <h2 class="card-title">Patrocinadores Ativos</h2>
              <button class="btn btn-sm btn-blue" data-j-agent-act="sponsor">Buscar Patrocinador</button>
            </div>
            ${
              s.finances.sponsors.length === 0
                ? `<p class="muted">Você ainda não possui patrocinadores. Peça ao seu empresário para procurar acordos!</p>`
                : `<div class="sub-list">${s.finances.sponsors.map((sp) => `<div class="sub-row"><strong>${esc(sp.name)}</strong><span style="color:var(--accent);font-weight:700">+ ${JE().formatMoney(sp.monthlyPay)}/mês</span></div>`).join("")}</div>`
            }
          </div>`
        );
      }

      return (
        subNav +
        `<div class="card">
          <div class="card-header">
            <h2 class="card-title">Extrato Financeiro Pessoal</h2>
            <span class="pos-badge pos-ALA">Saldo: ${JE().formatMoney(s.finances.balance)}</span>
          </div>
          <div class="sub-list">
            ${s.finances.history
              .slice(0, 25)
              .map(
                (h) => `
              <div class="sub-row">
                <span><span class="muted">${JE().formatDateBR(h.date)}</span> · ${esc(h.label)}</span>
                <strong style="color:${h.amount >= 0 ? "#4ade80" : "#f87171"}">${h.amount >= 0 ? "+" : ""}${JE().formatMoney(h.amount)}</strong>
              </div>`
              )
              .join("")}
          </div>
        </div>`
      );
    },

    renderNewsTab() {
      const s = this.state;
      return `
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">Notícias da Sua Carreira</h2>
            <span class="muted">100% vinculadas aos seus jogos, extras e contratos</span>
          </div>
          <div class="sub-list">
            ${s.news
              .map(
                (n) => `
              <div class="sub-row" style="flex-direction:column;align-items:flex-start;gap:4px">
                <div style="display:flex;justify-content:space-between;width:100%">
                  <span class="pos-badge pos-FIXO">${esc(n.category)}</span>
                  <span class="muted" style="font-size:0.74rem">${JE().formatDateBR(n.date)}</span>
                </div>
                <strong>${esc(n.title)}</strong>
                <p class="muted" style="font-size:0.8rem">${esc(n.body)}</p>
              </div>`
              )
              .join("")}
          </div>
        </div>
      `;
    },

    render() {
      const main = document.getElementById("main-content");
      if (!main) return;
      if (!this.state) {
        main.innerHTML = this.renderCreator();
        this.bindCreatorEvents();
        return;
      }

      const s = this.state;
      let bodyHtml = "";
      if (this.tab === "carreira") bodyHtml = this.renderDashboard();
      else if (this.tab === "partida") bodyHtml = this.renderMatchTab();
      else if (this.tab === "atleta") bodyHtml = this.renderPlayerTab();
      else if (this.tab === "mercado") bodyHtml = this.renderProfissionalTab();
      else if (this.tab === "vida") bodyHtml = this.renderPessoalTab();
      else bodyHtml = this.renderDashboard();

      main.innerHTML = `
        <div class="j-layout">
          <aside class="mgr-sidebar j-sidebar">
            <div class="mgr-sidebar-brand">
              <img class="brand-logo-img" src="assets/logo-quinta-falta.png" alt="5F" />
              <div>
                <div class="mgr-brand-title">MINHA</div>
                <div class="mgr-brand-sub">JORNADA</div>
              </div>
            </div>
            <nav class="nav-tabs mgr-nav">
              <button class="nav-btn ${this.tab === "carreira" ? "active" : ""}" data-j-tab="carreira"><span class="nav-ic">${ic("home")}</span><span>Início</span></button>
              <button class="nav-btn ${this.tab === "partida" ? "active" : ""}" data-j-tab="partida"><span class="nav-ic">${ic("futsal-ball")}</span><span>Partida</span></button>
              <button class="nav-btn ${this.tab === "atleta" ? "active" : ""}" data-j-tab="atleta"><span class="nav-ic">${ic("star", "qf-gold")}</span><span>Atleta</span></button>
              <button class="nav-btn ${this.tab === "mercado" ? "active" : ""}" data-j-tab="mercado"><span class="nav-ic">${ic("flame", "qf-amber")}</span><span>Extras &amp; Pro</span></button>
              <button class="nav-btn ${this.tab === "vida" ? "active" : ""}" data-j-tab="vida"><span class="nav-ic">${ic("money", "qf-green")}</span><span>Vida &amp; News</span></button>
              <button class="nav-btn" id="j-btn-exit" type="button"><span class="nav-ic">${ic("logout")}</span><span>Sair p/ Menu</span></button>
            </nav>
            <div class="sidebar-promo-card">
              <div class="sidebar-promo-icon">${ic("flag-br", "qf-green")}</div>
              <strong>Da Várzea à Seleção!</strong>
              <p>Evolua nos treinos, decida jogos e conquiste o futsal brasileiro!</p>
            </div>
          </aside>

          <div class="mgr-workspace">
            <header class="topbar mgr-topbar">
              <div class="mgr-top-club">
                <span class="mgr-club-display club-inline">
                  ${clubLogo(s.club, 24)}
                  <strong>${esc(s.athlete.nickname)}</strong>
                  <span class="pos-badge pos-${s.athlete.pos}">${s.athlete.pos}</span>
                  <span class="muted">· ${esc(s.club.short)}</span>
                </span>
                <span class="subtitle">OVR ${s.athlete.ovr} · ${esc(s.club.compName)} · Temp. ${s.season}</span>
              </div>
              <div class="mgr-top-metrics">
                <div class="mgr-metric-item">
                  <span class="mgr-metric-ic">${ic("money", "qf-green")}</span>
                  <div>
                    <div class="mgr-metric-val" style="color:#19C37D">${JE().formatMoney(s.finances.balance)}</div>
                    <div class="mgr-metric-lbl">Saldo Pessoal</div>
                  </div>
                </div>
                <div class="mgr-metric-item">
                  <span class="mgr-metric-ic">${ic("bolt", "qf-amber")}</span>
                  <div>
                    <div class="mgr-metric-val" style="color:${s.athlete.fitness < 45 ? "#ef4444" : "#EABF53"}">${s.athlete.fitness}%</div>
                    <div class="mgr-metric-lbl">Físico</div>
                  </div>
                </div>
                <div class="mgr-metric-item">
                  <span class="mgr-metric-ic">${ic("calendar")}</span>
                  <div>
                    <div class="mgr-metric-val">${JE().formatDateBR(s.currentDate)}</div>
                    <div class="mgr-metric-lbl">${s.transferWindowOpen ? "Janela Aberta" : "Em Temporada"}</div>
                  </div>
                </div>
              </div>
            </header>

            <div>${bodyHtml}</div>
          </div>
        </div>
      `;

      this.bindEvents();
      if (this.tab === "partida" && this.state.liveMatch && !this.state.liveMatch.finished) {
        this.runPlayAnimation();
      }
    },

    bindCreatorEvents() {
      const bindExit = document.getElementById("j-btn-exit");
      if (bindExit) bindExit.addEventListener("click", () => this.exitToManager());

      const sync = (id, key, rerender) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener(el.tagName === "SELECT" ? "change" : "input", (e) => {
          this.createForm[key] = e.target.value;
          if (key === "state") {
            const st = JD().BR_STATES.find((x) => x.uf === e.target.value);
            if (st) this.createForm.city = st.capital;
          }
          if (rerender) this.render();
        });
      };

      sync("jc-first", "firstName", false);
      sync("jc-last", "lastName", false);
      sync("jc-nick", "nickname", false);
      sync("jc-age", "age", false);
      sync("jc-state", "state", true);
      sync("jc-city", "city", false);
      sync("jc-pos", "pos", true);
      sync("jc-style", "style", false);
      sync("jc-foot", "foot", false);
      sync("jc-num", "shirtNumber", true);
      sync("jc-skin", "skin", true);
      sync("jc-hair", "hair", true);
      sync("jc-hairstyle", "hairStyle", true);

      const startBtn = document.getElementById("jc-start-btn");
      if (startBtn) {
        startBtn.addEventListener("click", () => {
          this.state = JE().createNewJourney(this.createForm);
          this.tab = "carreira";
          toast(`Bem-vindo à Minha Jornada! Você começa no ${this.state.club.name}!`);
          this.render();
        });
      }
    },

    bindEvents() {
      const exitBtn = document.getElementById("j-btn-exit");
      if (exitBtn) exitBtn.addEventListener("click", () => this.exitToManager());

      document.querySelectorAll("[data-j-tab]").forEach((b) =>
        b.addEventListener("click", () => {
          this.tab = b.dataset.jTab;
          this.render();
        })
      );

      document.querySelectorAll("[data-j-prosub]").forEach((b) =>
        b.addEventListener("click", () => {
          this.proSub = b.dataset.jProsub;
          this.render();
        })
      );

      document.querySelectorAll("[data-j-persub]").forEach((b) =>
        b.addEventListener("click", () => {
          this.perSub = b.dataset.jPersub;
          this.render();
        })
      );

      const advDay = document.getElementById("j-adv-day");
      if (advDay) advDay.addEventListener("click", () => { JE().advanceDay(this.state); this.render(); });

      const advNext = document.getElementById("j-adv-next");
      if (advNext) advNext.addEventListener("click", () => { JE().advanceToNextFixture(this.state); this.render(); });

      const quickRest = document.getElementById("j-quick-rest");
      if (quickRest) quickRest.addEventListener("click", () => { toast(JE().doRest(this.state)); this.render(); });

      document.querySelectorAll("[data-j-match-mode]").forEach((b) =>
        b.addEventListener("click", () => {
          this.state.preferredMatchMode = b.dataset.jMatchMode;
          JD().saveJourney(this.state);
          this.render();
        })
      );

      const startMatch = document.getElementById("j-start-match");
      if (startMatch) {
        startMatch.addEventListener("click", () => {
          const res = JE().startOfficialMatch(this.state, false, this.state.preferredMatchMode);
          if (!res.ok) toast(res.msg);
          else this.tab = "partida";
          this.render();
        });
      }

      const simRest = document.getElementById("j-sim-rest");
      if (simRest) {
        simRest.addEventListener("click", () => {
          JE().simulateRestOfOfficialMatch(this.state);
          this.render();
        });
      }

      const playSelecao = document.getElementById("j-play-selecao");
      if (playSelecao) {
        playSelecao.addEventListener("click", () => {
          const res = JE().startOfficialMatch(this.state, true);
          if (!res.ok) toast(res.msg);
          else this.tab = "partida";
          this.render();
        });
      }

      document.querySelectorAll("[data-j-tact-move]").forEach((b) =>
        b.addEventListener("click", () => {
          JE().applyMatchTacticalMove(this.state, b.dataset.jTactMove);
          this.render();
        })
      );

      document.querySelectorAll("[data-j-moment-opt]").forEach((b) =>
        b.addEventListener("click", () => {
          const optId = b.dataset.jMomentOpt;
          const m = this.state && this.state.liveMatch;
          const sit = m && m.engineVersion === 2 ? m.currentSituation : null;
          const opt = sit && sit.options ? sit.options.find((o) => o.id === optId) : null;
          const MG = window.FM.JourneyMinigames;

          if (m && sit && opt && MG && MG.shouldTriggerMinigame(m, sit, opt)) {
            const type = MG.getMinigameType(opt);
            const attrKey = opt.primary || opt.attr || "finalizacao";
            const attrVal = (this.state.athlete && this.state.athlete.attrs && this.state.athlete.attrs[attrKey]) || 65;
            MG.launch(
              {
                type,
                attrVal,
                stamina: m.stamina || 80,
                title: opt.label,
                subtitle: sit.title
              },
              (mgResult) => {
                JE().resolveMatchMoment(this.state, optId, mgResult);
                this.render();
              }
            );
            return;
          }

          JE().resolveMatchMoment(this.state, optId);
          this.render();
        })
      );

      const nextMomentBtn = document.getElementById("j-next-moment");
      if (nextMomentBtn) {
        nextMomentBtn.addEventListener("click", () => {
          JE().advanceMatchMoment(this.state);
          this.render();
        });
      }

      document.querySelectorAll("[data-j-train]").forEach((b) =>
        b.addEventListener("click", () => {
          const res = JE().doTraining(this.state, b.dataset.jTrain);
          toast(res.msg);
          this.render();
        })
      );

      document.querySelectorAll("[data-j-upgrade-attr]").forEach((b) =>
        b.addEventListener("click", () => {
          const res = JE().upgradeAttribute(this.state, b.dataset.jUpgradeAttr);
          toast(res.msg);
          this.render();
        })
      );

      document.querySelectorAll("[data-j-unlock-skill]").forEach((b) =>
        b.addEventListener("click", () => {
          const res = JE().unlockSkill(this.state, b.dataset.jUnlockSkill);
          toast(res.msg);
          this.render();
        })
      );

      document.querySelectorAll("[data-j-play-extra]").forEach((b) =>
        b.addEventListener("click", () => {
          const res = JE().playExtraMatch(this.state, b.dataset.jPlayExtra);
          toast(res.msg);
          this.render();
        })
      );

      document.querySelectorAll("[data-j-agent-act]").forEach((b) =>
        b.addEventListener("click", () => {
          toast(JE().requestAgentSearch(this.state, b.dataset.jAgentAct));
          if (b.dataset.jAgentAct === "clubs") { this.tab = "mercado"; this.proSub = "transferencias"; }
          this.render();
        })
      );

      document.querySelectorAll("[data-j-accept-transfer]").forEach((b) =>
        b.addEventListener("click", () => {
          const res = JE().acceptTransferOffer(this.state, b.dataset.jAcceptTransfer);
          toast(res.msg);
          this.render();
        })
      );

      const renewBtn = document.getElementById("j-renew-contract");
      if (renewBtn) renewBtn.addEventListener("click", () => { toast(JE().negotiateRenewal(this.state)); this.render(); });

      document.querySelectorAll("#j-open-window-offers").forEach((b) =>
        b.addEventListener("click", () => {
          this.tab = "mercado";
          this.proSub = "transferencias";
          this.render();
        })
      );

      document.querySelectorAll("#j-stay-club").forEach((b) =>
        b.addEventListener("click", () => {
          toast(JE().stayAtClubAndStartNewSeason(this.state));
          this.tab = "carreira";
          this.render();
        })
      );

      document.querySelectorAll("[data-j-hire-agent]").forEach((b) =>
        b.addEventListener("click", () => { toast(JE().hireAgent(this.state, b.dataset.jHireAgent)); this.render(); })
      );

      document.querySelectorAll("[data-j-buy-item]").forEach((b) =>
        b.addEventListener("click", () => { toast(JE().buyLifestyleItem(this.state, b.dataset.jBuyItem)); this.render(); })
      );

      const familyBtn = document.getElementById("j-help-family");
      if (familyBtn) familyBtn.addEventListener("click", () => { toast(JE().helpFamily(this.state)); this.render(); });

      document.querySelectorAll("[data-j-event-choice]").forEach((b) =>
        b.addEventListener("click", () => { toast(JE().resolveLifeEvent(this.state, b.dataset.jEventChoice)); this.render(); })
      );
    }
  };

  window.FM.JourneyUI = jApp;
})();
