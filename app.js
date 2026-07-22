/* Pró-Gestão RPPS — app de apoio à certificação institucional.
   Vanilla JS, sem build. Estado persistido em localStorage (roda em file://). */
(function () {
  "use strict";
  const PG = window.PROGESTAO;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const NIVEIS = ["I", "II", "III", "IV"];
  const romano = { 0: "—", 1: "I", 2: "II", 3: "III", 4: "IV" };

  // ── Estado (multi-cliente: uma assessoria atende vários RPPS) ───────────────
  function perfilPadrao() {
    return {
      enteNome: "", uf: "SP", municipio: "", enteCnpj: "",
      rppsNome: "", rppsCnpj: "", respEnte: "", respEnteCargo: "Prefeito(a)",
      respUG: "", respUGCargo: "Diretor(a)-Presidente", site: "",
      presConselhoDelib: "",
      ispNota: "", usaTransicao: false, dispensaComite: false, alvo: 1,
      // ciclo de vida da certificação (supervisão anual + renovação trienal)
      dataAdesao: "", dataCertificacao: "", nivelObtido: "", certificadora: "",
      carteiraValor: "",
    };
  }
  function lerLS(k, def) { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v === null ? def : v; } catch (e) { return def; } }
  let CLIENTES = lerLS("pg_clientes", null);
  if (!CLIENTES || !CLIENTES.length) {
    CLIENTES = ["c1"];
    localStorage.setItem("pg_clientes", JSON.stringify(CLIENTES));
    // migra dados de versão anterior (chaves sem cliente)
    if (localStorage.getItem("pg_perfil")) localStorage.setItem("pg_perfil::c1", localStorage.getItem("pg_perfil"));
    if (localStorage.getItem("pg_diagnostico")) localStorage.setItem("pg_diag::c1", localStorage.getItem("pg_diagnostico"));
  }
  let ATIVO = localStorage.getItem("pg_cliente_ativo") || CLIENTES[0];
  if (CLIENTES.indexOf(ATIVO) < 0) ATIVO = CLIENTES[0];
  localStorage.setItem("pg_cliente_ativo", ATIVO);
  const store = { perfil: null, diag: null };
  function carregarCliente() {
    store.perfil = Object.assign(perfilPadrao(), lerLS("pg_perfil::" + ATIVO, {}));
    store.diag = lerLS("pg_diag::" + ATIVO, {});
  }
  carregarCliente();
  function salvar() {
    store.diag._ts = Date.now(); // carimbo p/ Carteira e aviso de backup
    localStorage.setItem("pg_perfil::" + ATIVO, JSON.stringify(store.perfil));
    localStorage.setItem("pg_diag::" + ATIVO, JSON.stringify(store.diag));
  }
  function nomeCliente(id) {
    const p = lerLS("pg_perfil::" + id, {});
    return p.rppsNome || p.municipio || ("Cliente " + (CLIENTES.indexOf(id) + 1));
  }
  function trocarCliente(id) {
    ATIVO = id; localStorage.setItem("pg_cliente_ativo", id);
    carregarCliente();
    // limpa a área de upload (arquivos/catálogo pertencem ao cliente anterior)
    analiseDocs.arquivos = []; analiseDocs.siteTxt = ""; analiseDocs.siteUrl = ""; analiseDocs.catalogo = null;
    if (typeof comTransicao === "function") comTransicao(() => { renderTudo(); renderClientes(); });
    else { renderTudo(); renderClientes(); }
  }
  function novoCliente() {
    const id = "c" + Date.now();
    CLIENTES.push(id); localStorage.setItem("pg_clientes", JSON.stringify(CLIENTES));
    trocarCliente(id); location.hash = "painel";
    toast("Novo RPPS criado — preencha o perfil.");
  }
  // Apaga os anexos IndexedDB de um cliente (chaves "<id>|…") — silencioso se indisponível.
  async function idbLimparCliente(id) {
    try {
      const db = await idb();
      await new Promise((res, rej) => {
        const t = db.transaction("f", "readwrite");
        const req = t.objectStore("f").openCursor();
        req.onsuccess = () => { const cur = req.result; if (cur) { if (String(cur.key).startsWith(id + "|")) cur.delete(); cur.continue(); } };
        t.oncomplete = res; t.onerror = () => rej(t.error);
      });
    } catch (e) { /* IndexedDB indisponível — nada a limpar */ }
  }
  function removerCliente(id) {
    const nome = nomeCliente(id);
    if (!confirm(`Remover o RPPS "${nome}" e TODOS os seus dados (diagnóstico, plano, evidências e anexos) deste navegador?\n\nEsta ação não pode ser desfeita.`)) return;
    idbLimparCliente(id);
    localStorage.removeItem("pg_perfil::" + id);
    localStorage.removeItem("pg_diag::" + id);
    CLIENTES = CLIENTES.filter((c) => c !== id);
    localStorage.setItem("pg_clientes", JSON.stringify(CLIENTES));
    if (!CLIENTES.length) {
      ATIVO = "c" + Date.now();
      CLIENTES.push(ATIVO); localStorage.setItem("pg_clientes", JSON.stringify(CLIENTES));
    } else if (ATIVO === id) {
      ATIVO = CLIENTES[0];
    }
    localStorage.setItem("pg_cliente_ativo", ATIVO);
    carregarCliente();
    analiseDocs.arquivos = []; analiseDocs.siteTxt = ""; analiseDocs.siteUrl = ""; analiseDocs.catalogo = null;
    renderTudo(); renderClientes();
    toast(`RPPS "${nome}" removido.`);
  }
  function renderClientes() {
    const box = $("#cli-box"); if (!box) return;
    box.innerHTML = `<select id="cli-sel" title="RPPS/cliente ativo">${CLIENTES.map((c) =>
      `<option value="${c}" ${c === ATIVO ? "selected" : ""}>${esc(nomeCliente(c))}</option>`).join("")}</select>
      <button class="ic" id="cli-novo" title="Adicionar RPPS/cliente" aria-label="Adicionar RPPS/cliente">＋</button>
      ${CLIENTES.length > 1 ? `<button class="ic" id="cli-rem" title="Remover o RPPS ativo" aria-label="Remover o RPPS ativo">🗑</button>` : ""}`;
    $("#cli-sel").onchange = (e) => trocarCliente(e.target.value);
    $("#cli-novo").onclick = novoCliente;
    if ($("#cli-rem")) $("#cli-rem").onclick = () => removerCliente(ATIVO);
  }
  const nivelDe = (id) => store.diag[id] || 0;

  // ── Motor de cálculo ──────────────────────────────────────────────────────────
  function limiarPara(L) {
    const p = store.perfil;
    if (p.usaTransicao && (p.ispNota === "A" || p.ispNota === "B")) return PG.transicao[p.ispNota][romano[L]];
    return PG.limiares[romano[L]];
  }
  function essenciaisAtivas() {
    return PG.essenciais.filter((id) => !(store.perfil.dispensaComite && id === "2.7"));
  }
  // Uma ação dispensada (art.280) conta como satisfeita em qualquer nível.
  const nivelEfetivo = (id) => (store.perfil.dispensaComite && id === "2.7") ? 4 : nivelDe(id);

  // Regra por dimensão (item 2.2.3): nos níveis I-III é preciso atingir ao menos
  // 50% das ações de CADA dimensão (Controles Internos / Governança / Educação).
  // No Nível IV o 100% das ações já cobre a exigência. Puro em (perfil, diag).
  function dimsDoNivel(p, d, L) {
    const nEf = (id) => (p.dispensaComite && id === "2.7") ? 4 : (d[id] || 0);
    const dims = {};
    for (const D of Object.keys(PG.dimensoes)) {
      const total = PG.acoes.filter((a) => a.dim === D).length;
      const tem = PG.acoes.filter((a) => a.dim === D && nEf(a.id) >= L).length;
      const req = Math.ceil(total * 0.5);
      dims[D] = { nome: PG.dimensoes[D], total, tem, req, ok: tem >= req };
    }
    const dimFalta = L < 4 ? Object.keys(dims).filter((D) => !dims[D].ok) : [];
    return { dims, dimFalta };
  }
  function avaliaNivel(L) {
    const countGeL = PG.acoes.filter((a) => nivelEfetivo(a.id) >= L).length;
    const limiar = limiarPara(L);
    const essFalta = essenciaisAtivas().filter((id) => nivelEfetivo(id) < L);
    const { dims, dimFalta } = dimsDoNivel(store.perfil, store.diag, L);
    return { L, countGeL, limiar, contagemOk: countGeL >= limiar, essFalta, dims, dimFalta,
      ok: countGeL >= limiar && essFalta.length === 0 && dimFalta.length === 0 };
  }
  function nivelCertificavel() {
    for (let L = 4; L >= 1; L--) if (avaliaNivel(L).ok) return L;
    return 0;
  }
  function lacunasPara(L) {
    const pendentes = PG.acoes.filter((a) => nivelEfetivo(a.id) < L)
      .map((a) => ({ acao: a, de: nivelEfetivo(a.id), req: reqDoNivel(a, L) }));
    return { av: avaliaNivel(L), pendentes };
  }
  function reqDoNivel(a, L) {
    // com requisitos acumulados: mostra o texto do nível L (uniforme usa o I).
    if (a.uniforme) return a.niveis.I;
    return a.niveis[romano[L]] || a.niveis.I;
  }
  // Motor parametrizado — mesmo cálculo do motor acima, mas para qualquer
  // (perfil, diag), permitindo à Carteira avaliar clientes não-ativos.
  function motorDe(p, d) {
    const nEf = (id) => (p.dispensaComite && id === "2.7") ? 4 : (d[id] || 0);
    const limiar = (L) => (p.usaTransicao && (p.ispNota === "A" || p.ispNota === "B"))
      ? PG.transicao[p.ispNota][romano[L]] : PG.limiares[romano[L]];
    const avalia = (L) => {
      const countGeL = PG.acoes.filter((a) => nEf(a.id) >= L).length;
      const essFalta = PG.essenciais.filter((id) => !(p.dispensaComite && id === "2.7") && nEf(id) < L);
      const { dimFalta } = dimsDoNivel(p, d, L);
      return { countGeL, limiar: limiar(L), essFalta, dimFalta, ok: countGeL >= limiar(L) && essFalta.length === 0 && dimFalta.length === 0 };
    };
    const certificavel = () => { for (let L = 4; L >= 1; L--) if (avalia(L).ok) return L; return 0; };
    return { nEf, avalia, certificavel };
  }

  // ── Ciclo de vida da certificação ─────────────────────────────────────────────
  // Marcos derivados das datas do perfil: auditoria de supervisão nos 2 anos
  // seguintes à certificação, renovação trienal (iniciar ≥90 dias antes) e, sem
  // certificação, o prazo de 3 anos do Termo de Adesão.
  function proximoMarco(p) {
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const addAnos = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setFullYear(d.getFullYear() + n); return d; };
    const dias = (d) => Math.round((d - hoje) / 86400000);
    const monta = (t, d, urgAlta) => {
      const dd = dias(d);
      return { tipo: t, data: d.toLocaleDateString("pt-BR"), dias: dd,
        urgencia: dd < 0 ? "vencido" : (dd <= urgAlta ? "alta" : (dd <= urgAlta * 2 ? "media" : "ok")) };
    };
    if (p.dataCertificacao) {
      const cands = [
        { d: addAnos(p.dataCertificacao, 1), t: "Auditoria de supervisão (1º ano)" },
        { d: addAnos(p.dataCertificacao, 2), t: "Auditoria de supervisão (2º ano)" },
        { d: addAnos(p.dataCertificacao, 3), t: "Renovação da certificação (iniciar ≥90 dias antes)" },
      ];
      const m = cands.find((c) => dias(c.d) >= 0) || cands[cands.length - 1];
      return monta(m.t, m.d, 90);
    }
    if (p.dataAdesao) return monta("Prazo para certificar (3 anos da adesão)", addAnos(p.dataAdesao, 3), 180);
    return null;
  }

  // ── Helpers de valor (carteira / CMN 5.272) ───────────────────────────────────
  function numBr(s) {
    s = String(s == null ? "" : s).trim().replace(/[R$\s]/g, "");
    if (!s) return 0;
    if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    return parseFloat(s) || 0;
  }
  const fmtBRL = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

  // ── Índice de prontidão para auditoria (checklist de evidências `_ev_`) ──────
  function indiceProntidao() {
    let prontas = 0, total = 0;
    PG.acoes.forEach((a) => {
      if (store.perfil.dispensaComite && a.id === "2.7") return;
      (PG.evidencias_auditoria[a.id] || []).forEach((e, i) => {
        const st = store.diag["_ev_" + a.id + "_" + i] || "";
        if (st === "na") return;
        total++;
        if (st === "ok") prontas++;
      });
    });
    return { prontas, total, pct: total ? Math.round(prontas / total * 100) : 0 };
  }

  // ── Navegação por abas ────────────────────────────────────────────────────────
  // View Transitions (progressive enhancement): fade suave entre abas quando o
  // navegador suporta; sem suporte, comportamento idêntico ao anterior.
  const comTransicao = (fn) => {
    if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = document.startViewTransition(fn);
      // transição pode ser pulada (aba oculta etc.) — não é erro
      if (t && t.ready) t.ready.catch(() => {});
      if (t && t.finished) t.finished.catch(() => {});
    } else fn();
  };
  function irPara(hash) {
    comTransicao(() => {
      $$(".aba").forEach((b) => b.setAttribute("aria-selected", b.dataset.aba === hash));
      $$(".painel").forEach((p) => (p.hidden = p.id !== "p-" + hash));
    });
    location.hash = hash;
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", () => irPara((location.hash || "#painel").slice(1)));

  // ── Drawer deslizante (superfície única de documento / ajuda / proposta) ──────
  function abrirDrawer(titulo, bodyHtml) {
    const t = $("#drawer-tit"), b = $("#drawer-body"), d = $("#drawer");
    if (!d) return;
    t.textContent = titulo; b.innerHTML = bodyHtml; d.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function fecharDrawer() {
    const d = $("#drawer"); if (d) d.hidden = true;
    document.body.style.overflow = "";
  }
  // Documento único: aberto do Plano e do Dossiê (mesma superfície, no contexto).
  function abrirDocumento(id) {
    const iaMd = store.diag["_ia_md_" + id];
    const md = preencherPerfil(iaMd || gerarArtefato(id));
    const ehAcao = !!PG.acoes.find((x) => x.id === id);
    const titulo = (id === "_termo" || id === "_planotrab") ? docMeta(id).titulo
      : `${id} — ${docMeta(id).titulo}`;
    const podeIA = ehAcao; // só ações primárias têm geração por IA; complementares são determinísticos
    const pronto = temModelo(id);
    const nota = !podeIA ? ""
      : iaMd ? "✅ Versão gerada por IA — revisar (inclusive juridicamente) antes de aprovar."
      : pronto ? "Documento-modelo pronto — preencha os campos [PREENCHER] com os dados do RPPS. Use a IA só se quiser personalizar."
      : "Modelo estruturado do documento — clique em \"Gerar minuta completa (IA)\" para o texto integral.";
    const iaLabel = iaMd ? "🤖 Regenerar com IA"
      : (pronto ? "✨ Adaptar/enriquecer com IA (opcional)" : "🤖 Gerar minuta completa (IA)");
    const body = `${nota ? `<div class="art-nota">${nota}</div>` : ""}
      <div class="cta drawer-cta">
        ${podeIA ? `<button class="btn primario" id="d-ia">${iaLabel}</button>` : ""}
        <button class="btn" id="d-word">${ico("baixar")} Word (.doc)</button>
        <button class="btn" id="d-md">${ico("baixar")} .md</button>
        <button class="btn" id="d-copy">${ico("copiar")} Copiar</button></div>
      <pre class="art-preview" id="d-preview"></pre>`;
    abrirDrawer(titulo, body);
    $("#d-preview").textContent = md;
    const nome = nomeArquivo(id);
    $("#d-copy").onclick = () => navigator.clipboard.writeText(md).then(() => toast("Copiado."));
    $("#d-md").onclick = () => baixar(nome, md);
    $("#d-word").onclick = () => baixarDoc(nome.replace(/\.md$/, ""), md);
    if ($("#d-ia")) $("#d-ia").onclick = () => gerarMinutaIA(id);
  }
  // Ajuda: roteiro de implantação + prazos-chave (antes uma aba inteira).
  function abrirAjuda() {
    const body = `<ol class="roteiro">${PG.roteiro.map((r) => `<li>${r}</li>`).join("")}</ol>
      <div class="card"><h3>Prazos e regras-chave</h3>
        <ul class="regras">
          <li><b>Validade da certificação:</b> 3 anos (renovar ao final).</li>
          <li><b>Auditoria presencial:</b> 2 dias (Níveis I/II) · 3 dias (Níveis III/IV).</li>
          <li><b>Supervisão obrigatória</b> nos 2 anos seguintes — I/II documental remota (13 essenciais); III/IV presencial ≥2 dias.</li>
          <li><b>Renovação:</b> iniciar com ≥90 dias de antecedência.</li>
          <li><b>Adesão sem certificar em 3 anos:</b> exige novo Termo de Adesão.</li>
          <li><b>CRP não é pré-requisito</b> para a certificação (item 2.2.5).</li>
        </ul>
        <div class="cta"><button class="btn primario" id="ajuda-termo">Gerar Termo de Adesão</button></div></div>`;
    abrirDrawer("Como certificar — roteiro e prazos", body);
    $("#ajuda-termo").onclick = () => abrirDocumento("_termo");
  }

  // ── Rota recomendada ─────────────────────────────────────────────────────────
  function rotaRecomendada() {
    const nc = nivelCertificavel();
    if (nc >= 4) return { nc, prox: null };
    const prox = nc + 1;
    const lac = lacunasPara(prox);
    return { nc, prox, pend: lac.pendentes.length, ess: lac.av.essFalta.length };
  }

  // ── Render: Painel (cockpit — progressive disclosure: perfil e configurações
  // vivem em <dialog>; o Painel mostra estado e próximos passos) ───────────────
  function svgGauge(nc) {
    const C = Math.PI * 54; // semicircunferência r=54
    const pct = nc / 4;
    return `<svg viewBox="0 0 140 84" class="kpi-gauge" aria-hidden="true">
      <path d="M16 76 A54 54 0 0 1 124 76" fill="none" stroke="var(--paper-2)" stroke-width="12" stroke-linecap="round"/>
      ${nc ? `<path d="M16 76 A54 54 0 0 1 124 76" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round"
        stroke-dasharray="${(pct * C).toFixed(1)} ${C.toFixed(1)}"/>` : ""}
      <text x="70" y="70" text-anchor="middle" class="kpi-gauge-txt">${nc ? romano[nc] : "—"}</text></svg>`;
  }
  function svgAnel(pct) {
    const C = 2 * Math.PI * 26;
    return `<svg viewBox="0 0 64 64" class="kpi-anel" aria-hidden="true">
      <circle cx="32" cy="32" r="26" fill="none" stroke="var(--paper-2)" stroke-width="7"/>
      <circle cx="32" cy="32" r="26" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"
        stroke-dasharray="${(pct / 100 * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/>
      <text x="32" y="37" text-anchor="middle" class="kpi-anel-txt">${pct}%</text></svg>`;
  }
  function htmlKpis() {
    const nc = nivelCertificavel();
    const ip = indiceProntidao();
    const transpOk = PG.transparencia.filter((t) => store.diag["_tr_" + t.k]).length;
    const marco = proximoMarco(store.perfil);
    return `<div class="kpis">
      <div class="kpi kpi-nivel n${nc}" title="Nível que o RPPS certificaria hoje, pela regra do Manual (limiar + essenciais + 50% por dimensão)">
        ${svgGauge(nc)}<div><b>Nível certificável</b><small>${nc ? "Nível " + romano[nc] + " hoje" : "ainda não certificável"}</small></div></div>
      <div class="kpi kpi-pront" title="Evidências marcadas como prontas na aba Dossiê (N.A. não contam)">
        ${svgAnel(ip.pct)}<div><b>Prontidão p/ auditoria</b><small>${ip.prontas}/${ip.total} evidências prontas</small></div></div>
      <div class="kpi" title="Itens do rol a-r publicados no site (ação 2.8)">
        <div class="kpi-num">${transpOk}<small>/${PG.transparencia.length}</small></div>
        <div><b>Transparência</b><small>itens do rol no site</small></div></div>
      <div class="kpi ${marco ? "urg-" + marco.urgencia : ""}">
        ${ico("calendario")}<div><b>${marco ? esc(marco.tipo) : "Próximo marco"}</b>
        <small>${marco ? marco.data + (marco.dias < 0 ? ` · vencido há ${-marco.dias} d` : ` · em ${marco.dias} d`) : "informe as datas no perfil"}</small></div></div>
    </div>`;
  }
  function renderPainel() {
    const nc = nivelCertificavel();
    const p = store.perfil;
    const respondidas = PG.acoes.filter((a) => nivelEfetivo(a.id) > 0).length;
    const alvo = p.alvo || 1;
    const lac = lacunasPara(alvo);
    const rota = rotaRecomendada();
    const el = $("#p-painel");
    const passoDiag = respondidas === 0 ? 0 : (respondidas < PG.totalAcoes ? 1 : 2);
    el.innerHTML = htmlBackupAviso() + htmlCarteira() + (respondidas === 0 ? `
      <section class="card pil-banner">
        <h2>🚀 Piloto de Certificação</h2>
        <p class="sub">Cliente novo? Cole o site + arraste os PDFs e prepare este RPPS em uma sessão:
        diagnóstico, perfil, transparência com URLs, plano com prazos e kit de documentos — com o seu aceite em cada passo.</p>
        <div class="cta"><button class="btn primario" id="btn-piloto">Iniciar Piloto ▸</button></div>
      </section>` : "") + htmlKpis() + `
      <section class="fluxo card">
        <h2>Como certificar em 4 passos</h2>
        <div class="passos">
          <button class="passo ${passoDiag === 2 ? "feito" : (passoDiag === 1 ? "meio" : "")}" data-vai="diagnostico">
            <b>1</b><span>Diagnóstico</span><small>${respondidas}/${PG.totalAcoes} ações — use o 🧭 Assistente (perguntas simples, sem precisar conhecer o Manual)</small></button>
          <button class="passo" data-vai="plano"><b>2</b><span>Plano de trabalho</span><small>pendências com responsável e prazo</small></button>
          <button class="passo" data-vai="dossie"><b>3</b><span>Documentos</span><small>gere cada entregável (📄 na linha do Dossiê) ou o Kit completo</small></button>
          <button class="passo" data-vai="dossie"><b>4</b><span>Dossiê p/ auditoria</span><small>evidências que a certificadora vai pedir + anexos</small></button>
        </div>
        <div class="rota ${rota.prox ? "" : "rota-max"}">
          ${rota.prox
            ? `<b>Rota recomendada:</b> ${rota.nc ? `você já certifica no <b>Nível ${romano[rota.nc]}</b> — o próximo passo é o` : "comece pelo"} <b>Nível ${romano[rota.prox]}</b>: faltam <b>${rota.pend}</b> ação(ões)${rota.ess ? ` (${rota.ess} essencial/is)` : ""}.
               ${p.alvo !== rota.prox ? `<button class="btn mini" id="btn-adotar">Adotar Nível ${romano[rota.prox]} como alvo</button>` : `<span class="tag ok">alvo atual</span>`}`
            : `<b>🏆 Nível IV pleno</b> — mantenha o monitoramento para a renovação (a cada 3 anos).`}
        </div>
      </section>
      <section class="card destaque">
        <div class="dest-cab"><h2>Rumo ao nível-alvo</h2>
          <div class="alvo">
            <label>Nível-alvo:
              <select id="sel-alvo">${[1,2,3,4].map((L)=>`<option value="${L}" ${alvo===L?"selected":""}>Nível ${romano[L]}</option>`).join("")}</select>
            </label>
            <span class="tag ${lac.av.ok?"ok":"pend"}">${lac.av.ok?"Alvo atingido":`Faltam ${lac.pendentes.length} ação(ões)`}</span>
          </div></div>
        <p class="sub">${respondidas}/${PG.totalAcoes} ações preenchidas no diagnóstico.</p>
        ${barrasNiveis()}
        <p class="sub">Para o Nível ${romano[alvo]}: ${lac.av.countGeL}/${lac.av.limiar} ações no nível${lac.av.essFalta.length?` · ${lac.av.essFalta.length} essencial(is) pendente(s)`:""}${lac.av.dimFalta&&lac.av.dimFalta.length?` · dimensão abaixo de 50%: ${lac.av.dimFalta.map((D)=>PG.dimensoes[D]).join(", ")}`:""}.</p>
        <div class="cta">
          <button class="btn primario" id="btn-assist">${ico("bussola")} Assistente de diagnóstico</button>
          <button class="btn" onclick="location.hash='plano'">Ver Plano de Trabalho</button>
          <button class="btn" id="btn-relexec">${ico("doc")} Relatório executivo (Word)</button>
          <button class="btn" id="btn-perfil">${ico("lapis")} Perfil do RPPS</button>
          <button class="btn" id="btn-config2">⚙ Configurações</button>
        </div>
      </section>`;
    $("#sel-alvo").onchange = (e) => { p.alvo = +e.target.value; salvar(); renderPainel(); };
    $$("[data-vai]", el).forEach((b) => b.onclick = () => { location.hash = b.dataset.vai; });
    if ($("#btn-adotar")) $("#btn-adotar").onclick = () => { p.alvo = rota.prox; salvar(); renderTudo(); };
    if ($("#btn-piloto")) $("#btn-piloto").onclick = abrirPiloto;
    $("#btn-assist").onclick = abrirAssistente;
    $("#btn-relexec").onclick = () => baixarDoc("relatorio-executivo-progestao", gerarRelatorioExec(), "Relatório Executivo — Pró-Gestão RPPS");
    $("#btn-perfil").onclick = abrirPerfilDlg;
    $("#btn-config2").onclick = abrirConfigDlg;
    if ($("#btn-backup-agora")) $("#btn-backup-agora").onclick = exportarTudo;
    $$("[data-cli]", el).forEach((tr) => tr.onclick = () => trocarCliente(tr.dataset.cli));
    $$("[data-rem]", el).forEach((b) => b.onclick = (e) => { e.stopPropagation(); removerCliente(b.dataset.rem); });
  }

  // ── Perfil do RPPS e Configurações (dialogs nativos) ─────────────────────────
  function htmlPerfilForm() {
    return `<div class="form">
      ${campo("enteNome", "Ente federativo")}
      <div class="linha2">${campo("municipio", "Município")}${campo("uf", "UF")}</div>
      ${campo("enteCnpj", "CNPJ do ente")}
      ${campo("rppsNome", "Unidade Gestora (RPPS)")}
      ${campo("rppsCnpj", "CNPJ da UG")}
      <div class="linha2">${campo("respEnte", "Responsável do ente")}${campo("respEnteCargo", "Cargo")}</div>
      <div class="linha2">${campo("respUG", "Responsável da UG")}${campo("respUGCargo", "Cargo")}</div>
      ${campo("presConselhoDelib", "Presidente do Conselho Deliberativo")}
      ${campo("site", "Site do RPPS (URL)")}
      <div class="linha2">
        <label>Nota ISP (Gestão e Transparência)
          <select data-perfil="ispNota">
            <option value="">—</option><option>A</option><option>B</option><option>C</option><option>D</option>
          </select></label>
        <label class="chkline"><input type="checkbox" data-perfil="usaTransicao"> Aplicar regra de transição (2.2.3.1)</label>
      </div>
      <label class="chkline"><input type="checkbox" data-perfil="dispensaComite"> Dispensado do Comitê de Investimentos (art. 280)</label>
      <h3 class="perfil-sub">Ciclo da certificação</h3>
      <div class="linha2">
        <label>Data de adesão (Termo)<input type="date" data-perfil="dataAdesao"></label>
        <label>Data da certificação<input type="date" data-perfil="dataCertificacao"></label>
      </div>
      <div class="linha2">
        <label>Nível obtido
          <select data-perfil="nivelObtido">
            <option value="">— (não certificado)</option>
            ${[1,2,3,4].map((L)=>`<option value="${L}">Nível ${romano[L]}</option>`).join("")}
          </select></label>
        ${campo("certificadora", "Entidade certificadora")}
      </div>
      <label>Carteira de investimentos (R$) — habilita o cálculo CMN 5.272 no Relatório Executivo
        <input data-perfil="carteiraValor" type="text" placeholder="ex.: 150.000.000"></label>
    </div>`;
  }
  function ligarPerfilForm(root) {
    const p = store.perfil;
    $$("[data-perfil]", root).forEach((inp) => {
      const k = inp.dataset.perfil;
      if (inp.type === "checkbox") { inp.checked = !!p[k]; inp.onchange = () => { p[k] = inp.checked; salvar(); }; }
      else { inp.value = p[k] || ""; inp.oninput = () => { p[k] = inp.value; salvar(); }; }
    });
  }
  function htmlFerramentas() {
    const ass = lerLS("pg_assessoria", {}) || {};
    return `<div class="ferr-grid">
      <label>Chave da Claude API (para gerar minutas dentro do app)
        <input type="password" id="inp-apikey" placeholder="sk-ant-…" value="${esc(localStorage.getItem("pg_apikey") || "")}">
        <small>Fica salva só neste navegador. Alternativa sem chave no navegador: gerar o kit em lote com <code>gerador.py</code>.</small></label>
      <div class="ferr-btns">
        <button class="btn" id="btn-exp-diag">${ico("baixar")} Exportar diagnóstico (.json)</button>
        <label class="btn import-lbl">${ico("importar")} Importar diagnóstico<input type="file" id="imp-diag" accept=".json" hidden></label>
        <button class="btn" id="btn-exp-tudo">${ico("salvar")} Exportar tudo (backup)</button>
        <label class="btn import-lbl">${ico("importar")} Importar tudo<input type="file" id="imp-tudo" accept=".json" hidden></label>
        <small>O .json exportado alimenta o <code>gerador.py --diagnostico</code> e leva os dados a outra máquina. "Exportar tudo" salva todos os RPPS da carteira num único backup.</small>
      </div>
    </div>
    <div class="ferr-ass">
      <h3 class="perfil-sub">Marca da assessoria (white-label — sai nos documentos e no portal)</h3>
      <label>Assessoria — nome
        <input id="inp-ass-nome" value="${esc(ass.nome || "")}" placeholder="ex.: XYZ Consultoria Previdenciária"></label>
      <label>Assessoria — contato
        <input id="inp-ass-contato" value="${esc(ass.contato || "")}" placeholder="ex.: contato@xyz.com.br · (13) 99999-0000"></label>
      <div class="linha2">
        <label class="btn import-lbl">🖼 Logo da assessoria<input type="file" id="inp-ass-logo" accept="image/*" hidden></label>
        <span class="sub" id="ass-logo-nome">${ass.logo ? "logo carregada ✓ (clique p/ trocar)" : "opcional — aparece na capa dos documentos"}</span>
      </div>
    </div>`;
  }
  function ligarFerramentas(root) {
    $("#inp-apikey", root).onchange = (e) => { localStorage.setItem("pg_apikey", e.target.value.trim()); toast("Chave salva neste navegador."); };
    $("#btn-exp-diag", root).onclick = () => {
      baixar("diagnostico-" + (store.perfil.rppsNome || "rpps").toLowerCase().replace(/\W+/g, "-") + ".json",
        JSON.stringify({ perfil: store.perfil, diag: store.diag, assessoria: lerLS("pg_assessoria", {}) }, null, 2), "application/json");
      localStorage.setItem("pg_ultimo_export", String(Date.now()));
    };
    $("#btn-exp-tudo", root).onclick = exportarTudo;
    $("#imp-tudo", root).onchange = (e) => importarTudo(e.target.files[0]);
    $("#imp-diag", root).onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      const fr = new FileReader();
      fr.onload = () => {
        let d; try { d = JSON.parse(fr.result); } catch (err) { return alert("JSON inválido."); }
        if (d.perfil) store.perfil = Object.assign(perfilPadrao(), d.perfil);
        if (d.diag) store.diag = d.diag;
        salvar(); renderTudo(); renderClientes(); toast("Diagnóstico importado.");
      };
      fr.readAsText(f);
    };
    ["nome", "contato"].forEach((k) => {
      const inp = $("#inp-ass-" + k, root); if (!inp) return;
      inp.onchange = () => {
        const a = lerLS("pg_assessoria", {}) || {};
        a[k] = inp.value.trim();
        localStorage.setItem("pg_assessoria", JSON.stringify(a));
        toast("Dados da assessoria salvos.");
      };
    });
    $("#inp-ass-logo", root).onchange = (e) => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 500 * 1024) return alert("Logo acima de 500 KB — use uma imagem menor (PNG/JPG).");
      const fr = new FileReader();
      fr.onload = () => {
        const a = lerLS("pg_assessoria", {}) || {};
        a.logo = fr.result; // dataURL
        localStorage.setItem("pg_assessoria", JSON.stringify(a));
        toast("Logo da assessoria salva.");
        const n = $("#ass-logo-nome", root); if (n) n.textContent = "logo carregada ✓ (clique p/ trocar)";
      };
      fr.readAsDataURL(f);
    };
  }
  function abrirDlg(sel, html, ligar) {
    const d = $(sel); if (!d || !d.showModal) return;
    $(".dlg-body", d).innerHTML = html;
    ligar(d);
    d.showModal();
  }
  const abrirPerfilDlg = () => abrirDlg("#dlg-perfil", htmlPerfilForm(), ligarPerfilForm);
  const abrirConfigDlg = () => abrirDlg("#dlg-config", htmlFerramentas(), ligarFerramentas);

  // ── Paleta de comandos (Ctrl/⌘+K): abas, clientes, ações e documentos ────────
  function comandosK() {
    const abas = { painel: "Painel", diagnostico: "Diagnóstico", plano: "Plano de Trabalho", dossie: "Dossiê & Documentos", agenda: "Agenda" };
    const cmds = Object.entries(abas).map(([h, n]) => ({ t: "Ir para: " + n, run: () => irPara(h) }));
    cmds.push({ t: "🚀 Piloto de Certificação", run: abrirPiloto });
    cmds.push({ t: "🧭 Assistente de diagnóstico", run: abrirAssistente });
    cmds.push({ t: "✎ Perfil do RPPS", run: abrirPerfilDlg });
    cmds.push({ t: "⚙ Configurações", run: abrirConfigDlg });
    CLIENTES.forEach((id) => { if (id !== ATIVO) cmds.push({ t: "Trocar para cliente: " + nomeCliente(id), run: () => trocarCliente(id) }); });
    PG.acoes.forEach((a) => cmds.push({ t: `Documento ${a.id} — ${a.artefato.titulo}`, run: () => abrirDocumento(a.id) }));
    return cmds;
  }
  let kSel = 0, kItens = [];
  function renderK(filtro) {
    const q = semAcento((filtro || "").trim());
    kItens = comandosK().filter((c) => !q || semAcento(c.t).indexOf(q) >= 0).slice(0, 12);
    kSel = Math.min(kSel, Math.max(0, kItens.length - 1));
    $("#k-lista").innerHTML = kItens.map((c, i) =>
      `<li class="${i === kSel ? "sel" : ""}" data-k="${i}">${esc(c.t)}</li>`).join("") || '<li class="vazio">nada encontrado</li>';
    $$("#k-lista [data-k]").forEach((li) => li.onclick = () => rodarK(+li.dataset.k));
  }
  function rodarK(i) {
    const c = kItens[i]; if (!c) return;
    $("#dlg-k").close();
    c.run();
  }
  function abrirK() {
    const d = $("#dlg-k"); if (!d || !d.showModal) return;
    kSel = 0;
    const inp = $("#k-inp"); inp.value = "";
    renderK("");
    inp.oninput = () => { kSel = 0; renderK(inp.value); };
    inp.onkeydown = (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); kSel = Math.min(kSel + 1, kItens.length - 1); renderK(inp.value); }
      else if (e.key === "ArrowUp") { e.preventDefault(); kSel = Math.max(kSel - 1, 0); renderK(inp.value); }
      else if (e.key === "Enter") { e.preventDefault(); rodarK(kSel); }
    };
    d.showModal(); inp.focus();
  }

  // ── Painel da Carteira (visão da assessoria: todos os RPPS de uma vez) ───────
  function htmlCarteira() {
    if (CLIENTES.length < 2) return "";
    let somaNc = 0, certificaveis = 0, vencidos = 0;
    const linhas = CLIENTES.map((id) => {
      const p = Object.assign(perfilPadrao(), lerLS("pg_perfil::" + id, {}));
      const d = lerLS("pg_diag::" + id, {});
      const m = motorDe(p, d);
      const nc = m.certificavel();
      const alvo = p.alvo || 1;
      const av = m.avalia(alvo);
      const pend = PG.acoes.filter((a) => m.nEf(a.id) < alvo);
      const concl = pend.filter((x) => (d["_s_" + x.id] || "") === "Concluído").length;
      const marco = proximoMarco(p);
      const ts = d._ts ? Math.round((Date.now() - d._ts) / 86400000) : null;
      somaNc += nc; if (nc >= 1) certificaveis++; if (marco && marco.urgencia === "vencido") vencidos++;
      return `<tr data-cli="${id}" class="${id === ATIVO ? "cli-ativo" : ""}" title="Clique para ativar este RPPS">
        <td><b>${esc(p.rppsNome || p.municipio || nomeCliente(id))}</b>${id === ATIVO ? ' <span class="tag ok">ativo</span>' : ""}</td>
        <td><span class="gauge-mini n${nc}">${nc ? "Nível " + romano[nc] : "—"}</span></td>
        <td>Nível ${romano[alvo]}</td>
        <td>${av.essFalta.length ? `<span class="tag pend">${av.essFalta.length} ⭐</span>` : '<span class="tag ok">ok</span>'}</td>
        <td>${pend.length ? `${concl}/${pend.length} tarefas` : '<span class="tag ok">sem pendências</span>'}</td>
        <td>${marco ? `<span class="marco-mini urg-${marco.urgencia}">${marco.data}</span><br><small>${esc(marco.tipo)}</small>` : "<small>informe as datas no perfil</small>"}</td>
        <td><small>${ts === null ? "—" : (ts === 0 ? "hoje" : "há " + ts + " d")}</small></td>
        <td>${CLIENTES.length > 1 ? `<button class="ic mini-x" data-rem="${id}" title="Remover este RPPS" aria-label="Remover este RPPS">✕</button>` : ""}</td></tr>`;
    }).join("");
    const media = (somaNc / CLIENTES.length);
    return `<section class="card carteira">
      <h2>📇 Carteira da assessoria <small>(${CLIENTES.length} RPPS — clique numa linha para trocar de cliente)</small></h2>
      <p class="sub bench">📊 <b>${certificaveis}/${CLIENTES.length}</b> já certificáveis · nível médio da carteira <b>${media.toFixed(1)}</b>${vencidos ? ` · <span class="urg-vencido">⚠ ${vencidos} com marco vencido</span>` : ""}.</p>
      <table class="tbl carteira-tbl"><thead><tr>
        <th>RPPS</th><th>Certificável hoje</th><th>Alvo</th><th>Essenciais</th><th>Plano concluído</th><th>Próximo marco</th><th>Atualizado</th><th></th>
      </tr></thead><tbody>${linhas}</tbody></table></section>`;
  }

  // ── Aviso de backup (localStorage é frágil — incentivar o export periódico) ──
  function htmlBackupAviso() {
    const ult = +(localStorage.getItem("pg_ultimo_export") || 0);
    let maxTs = 0;
    CLIENTES.forEach((id) => { const d = lerLS("pg_diag::" + id, {}); if (d._ts && d._ts > maxTs) maxTs = d._ts; });
    if (!maxTs || maxTs <= ult) return "";
    if (ult && (Date.now() - ult) < 7 * 86400000) return "";
    return `<div class="aviso-backup">💾 Há alterações não exportadas${ult ? ` (último backup há ${Math.round((Date.now() - ult) / 86400000)} dias)` : " (nenhum backup feito ainda)"} — os dados vivem só neste navegador.
      <button class="btn mini" id="btn-backup-agora">Exportar tudo agora</button></div>`;
  }
  function exportarTudo() {
    const t = { app: "progestao-rpps", exportadoEm: new Date().toISOString(), assessoria: lerLS("pg_assessoria", {}), clientes: {} };
    CLIENTES.forEach((id) => { t.clientes[id] = { perfil: lerLS("pg_perfil::" + id, {}), diag: lerLS("pg_diag::" + id, {}) }; });
    baixar("progestao-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify(t, null, 2), "application/json");
    localStorage.setItem("pg_ultimo_export", String(Date.now()));
    renderPainel();
    toast("Backup completo exportado (" + CLIENTES.length + " RPPS).");
  }
  function importarTudo(file) {
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      let d; try { d = JSON.parse(fr.result); } catch (e) { return alert("JSON inválido."); }
      if (!d || !d.clientes || typeof d.clientes !== "object")
        return alert("Este arquivo não é um backup completo do app (para um RPPS único, use Importar diagnóstico).");
      if (!confirm("Importar o backup vai acrescentar/sobrescrever os RPPS do arquivo neste navegador. Continuar?")) return;
      Object.entries(d.clientes).forEach(([id, c]) => {
        if (CLIENTES.indexOf(id) < 0) CLIENTES.push(id);
        localStorage.setItem("pg_perfil::" + id, JSON.stringify((c && c.perfil) || {}));
        localStorage.setItem("pg_diag::" + id, JSON.stringify((c && c.diag) || {}));
      });
      localStorage.setItem("pg_clientes", JSON.stringify(CLIENTES));
      if (d.assessoria) localStorage.setItem("pg_assessoria", JSON.stringify(d.assessoria));
      carregarCliente(); renderTudo(); renderClientes();
      toast("Backup importado (" + Object.keys(d.clientes).length + " RPPS).");
    };
    fr.readAsText(file);
  }

  // ── Relatório executivo (determinístico, para entregar ao gestor/prefeito) ───
  function gerarRelatorioExec() {
    const p = store.perfil;
    const nc = nivelCertificavel();
    const rota = rotaRecomendada();
    const alvo = rota.prox || 4;
    const lac = lacunasPara(alvo);
    const transpOk = PG.transparencia.filter((t) => store.diag["_tr_" + t.k]).length;
    const hoje = new Date().toLocaleDateString("pt-BR");
    const ass = lerLS("pg_assessoria", {}) || {};
    const pendOrd = lac.pendentes.slice().sort((a, b) =>
      (PG.essenciais.includes(b.acao.id) ? 1 : 0) - (PG.essenciais.includes(a.acao.id) ? 1 : 0));
    let md = capaAssessoria() + `# Relatório Executivo — Certificação Pró-Gestão RPPS\n\n` +
      `**RPPS:** ${p.rppsNome || "[RPPS]"} · **Ente:** ${p.enteNome || "[ENTE]"} — ${p.municipio || ""}/${p.uf}\n` +
      `**Data:** ${hoje} · **Base:** Manual do Pró-Gestão RPPS v${PG.versao}\n` +
      (ass.nome ? `**Elaborado por:** ${ass.nome}${ass.contato ? " — " + ass.contato : ""}\n` : "") + `\n` +
      `## Situação atual\n` +
      `- **Nível certificável hoje:** ${nc ? "Nível " + romano[nc] : "Não certificável"}\n` +
      `- Ações com algum nível atingido: **${PG.acoes.filter((a) => nivelEfetivo(a.id) > 0).length}/${PG.totalAcoes}**\n` +
      `- Transparência (site): **${transpOk}/${PG.transparencia.length}** itens publicados\n\n` +
      `## Rota recomendada\n` +
      (rota.prox
        ? `Buscar o **Nível ${romano[alvo]}**: faltam **${lac.pendentes.length}** ação(ões)` +
          (lac.av.essFalta.length ? `, das quais **${lac.av.essFalta.length}** essenciais (bloqueiam qualquer nível)` : "") + `.\n\n`
        : `O RPPS atinge o Nível IV — manter monitoramento para a renovação trienal.\n\n`);
    // O que a certificação destrava nos investimentos (Resolução CMN 5.272/2025)
    const cart = numBr(p.carteiraValor);
    if (cart > 0) {
      const nivCert = +p.nivelObtido || 0;
      const lim = (N) => (N ? PG.cmn5272.porNivel[N] : PG.cmn5272.semCertificacao);
      const pctTx = (v) => Math.round(v * 100) + "%";
      md += `## O que a certificação destrava (Resolução CMN 5.272/2025)\n\n` +
        `${PG.cmn5272.descricao} — carteira informada: **${fmtBRL(cart)}**.\n\n` +
        `| Situação | Limite CMN | Teto em R$ |\n|---|---|---|\n` +
        `| Sem certificação | ${pctTx(PG.cmn5272.semCertificacao)} | ${fmtBRL(cart * PG.cmn5272.semCertificacao)}${nivCert === 0 ? " **(atual)**" : ""} |\n` +
        [1, 2, 3, 4].map((N) =>
          `| Nível ${romano[N]} | ${pctTx(PG.cmn5272.porNivel[N])} | ${fmtBRL(cart * PG.cmn5272.porNivel[N])}` +
          `${nivCert === N ? " **(atual)**" : ""}${alvo === N ? " **(alvo)**" : ""} |`).join("\n") + "\n\n";
      if (lim(alvo) > lim(nivCert)) {
        const delta = cart * (lim(alvo) - lim(nivCert));
        md += `**Certificando no Nível ${romano[alvo]}, o RPPS destrava ${fmtBRL(delta)} adicionais em capacidade de alocação ` +
          `(${pctTx(lim(nivCert))} → ${pctTx(lim(alvo))} da carteira).**\n\n`;
      }
      md += `> Conferir os percentuais vigentes na Resolução CMN 5.272/2025 e na política de investimentos do RPPS.\n\n`;
    }
    // Prontidão por dimensão (mín. 50% nos níveis I-III)
    const avAlvo = avaliaNivel(alvo);
    md += `## Cobertura por dimensão (Nível-alvo ${romano[alvo]})\n| Dimensão | Ações no nível | Mínimo (50%) | Situação |\n|---|---|---|---|\n`;
    Object.keys(avAlvo.dims).forEach((D) => {
      const d = avAlvo.dims[D];
      md += `| ${d.nome} | ${d.tem}/${d.total} | ${d.req} | ${alvo < 4 && !d.ok ? "⚠ abaixo de 50%" : "✅ ok"} |\n`;
    });
    const ip = indiceProntidao();
    md += `\n**Índice de Prontidão para Auditoria:** ${ip.pct}% (${ip.prontas} de ${ip.total} evidências prontas).\n\n`;
    // Todas as pendências — sem truncar, sem delegar a outro documento
    md += `## O que falta — todas as ${pendOrd.length} ação(ões) pendentes\n| Ação | Essencial | Nível atual | Providência |\n|---|---|---|---|\n`;
    pendOrd.forEach((x) => {
      md += `| ${x.acao.id} ${x.acao.nome} | ${PG.essenciais.includes(x.acao.id) ? "⭐ sim" : "não"} | Nível ${romano[x.de]} | ${x.req.replace(/\n/g, " ")} |\n`;
    });
    if (!pendOrd.length) md += `| — | — | — | Nenhuma pendência — o RPPS já reúne as condições do nível-alvo |\n`;
    // Rol de transparência (a-r) — status completo
    md += `\n## Transparência do site (ação 2.8 — rol a-r)\n`;
    PG.transparencia.forEach((t) => { md += `- [${store.diag["_tr_" + t.k] ? "x" : " "}] ${t.k}) ${t.t}${store.diag["_trurl_" + t.k] ? " — " + store.diag["_trurl_" + t.k] : ""}\n`; });
    md += `\n## Próximos passos\n` +
      `1. Validar este diagnóstico com a equipe (Assistente do app).\n` +
      `2. Assinar o Termo de Adesão (ente + unidade gestora) e enviar pelo Cadprev.\n` +
      `3. Executar o Plano de Trabalho — os documentos-base são gerados pelo app/gerador.\n` +
      `4. Montar o Dossiê de Evidências e contratar a entidade certificadora credenciada.\n` +
      `5. Auditoria de certificação (presencial: 2 dias p/ Níveis I-II; 3 dias p/ III-IV). Validade: 3 anos.\n\n` +
      `> Documento gerado pelo app Pró-Gestão RPPS. Diagnóstico autodeclarado — sujeito à validação da entidade certificadora.\n`;
    return md;
  }
  const campo = (k, label) => `<label>${label}<input data-perfil="${k}" type="text"></label>`;
  function barrasNiveis() {
    return `<div class="barras">${[1,2,3,4].map((L)=>{
      const av = avaliaNivel(L);
      const pct = Math.min(100, Math.round(av.countGeL/av.limiar*100));
      return `<div class="barra" title="${av.countGeL} ação(ões) já no Nível ${romano[L]} — mínimo exigido: ${av.limiar}${av.ok ? " · nível atingível" : ""}"><span>Nível ${romano[L]}</span>
        <div class="track"><i class="${av.ok?"ok":""}" style="width:${pct}%"></i></div>
        <b>${av.countGeL} <small>de ${av.limiar}${av.ok ? " ✓" : ""}</small></b></div>`;
    }).join("")}</div>`;
  }

  // ── Assistente de diagnóstico (perguntas simples, sem precisar do Manual) ────
  let wiz = null;
  function abrirAssistente() {
    wiz = { i: 0, L: 1 };
    if (!$("#wiz")) document.body.insertAdjacentHTML("beforeend", '<div class="wiz-overlay" id="wiz"></div>');
    renderWiz();
  }
  function fecharAssistente(msg) {
    const o = $("#wiz"); if (o) o.remove();
    wiz = null; salvar(); renderTudo();
    if (msg) toast(msg);
  }
  function renderWiz() {
    if (!wiz) return;
    while (wiz.i < PG.acoes.length && store.perfil.dispensaComite && PG.acoes[wiz.i].id === "2.7") wiz.i++;
    if (wiz.i >= PG.acoes.length) {
      fecharAssistente("Diagnóstico concluído! Veja o resultado e a rota no Painel.");
      location.hash = "painel"; return;
    }
    const a = PG.acoes[wiz.i];
    const uni = !!a.uniforme;
    const reqTxt = uni ? a.niveis.I : a.niveis[NIVEIS[wiz.L - 1]];
    $("#wiz").innerHTML = `<div class="wiz">
      <header><span>🧭 Assistente de diagnóstico · ação ${wiz.i + 1} de ${PG.acoes.length}</span>
        <button class="ic" id="wiz-fechar" title="Salvar e sair" aria-label="Salvar e sair">✕</button></header>
      <div class="wiz-corpo">
        <div class="wiz-tit"><b>${a.id}</b> ${a.nome} ${PG.essenciais.includes(a.id) ? '<span title="Ação essencial">⭐</span>' : ""}</div>
        <p class="sub">${a.resumo}</p>
        <div class="wiz-perg">
          <div class="wiz-nivel">${uni ? "Regra única (vale para todos os níveis)" : "Exigência do Nível " + NIVEIS[wiz.L - 1]}</div>
          <p>${esc(reqTxt)}</p>
          <b>O RPPS já atende a isto hoje, com documentos que comprovem?</b>
        </div>
        <div class="wiz-botoes">
          <button class="btn primario" data-r="sim">✅ Sim</button>
          <button class="btn" data-r="nao">❌ Não / ainda não</button>
          <button class="btn" data-r="ns">🤔 Não sei — marcar p/ verificar</button>
          <button class="btn mini" data-r="pular">Pular ação →</button>
        </div>
        <progress max="${PG.acoes.length}" value="${wiz.i}"></progress>
      </div></div>`;
    $("#wiz-fechar").onclick = () => fecharAssistente("Respostas salvas — retome quando quiser.");
    $$("[data-r]", $("#wiz")).forEach((b) => b.onclick = () => responderWiz(b.dataset.r, uni));
  }
  function responderWiz(r, uni) {
    const a = PG.acoes[wiz.i];
    const proxima = () => { wiz.i++; wiz.L = 1; renderWiz(); };
    if (r === "pular") return proxima();
    delete store.diag["_duv_" + a.id];
    if (uni) {
      store.diag[a.id] = r === "sim" ? 4 : 0;
      if (r === "ns") store.diag["_duv_" + a.id] = true;
      salvar(); return proxima();
    }
    if (r === "sim") {
      store.diag[a.id] = wiz.L; salvar();
      if (wiz.L >= 4) return proxima();
      wiz.L++; return renderWiz();
    }
    store.diag[a.id] = wiz.L - 1;
    if (r === "ns") store.diag["_duv_" + a.id] = true;
    salvar(); proxima();
  }

  // ── Análise de documentos DENTRO do app ──────────────────────────────────────
  const analiseDocs = { arquivos: [], siteTxt: "" }; // não persiste (arquivos podem ser grandes)
  const MIME_DOC = { pdf: "application/pdf" };
  const MIME_IMG = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg" };
  const MAX_TOTAL = 20 * 1024 * 1024;

  function lerComoBase64(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(new Error("falha ao ler " + file.name));
      fr.onload = () => { const s = fr.result; res(s.slice(s.indexOf(",") + 1)); };
      fr.readAsDataURL(file);
    });
  }
  function lerComoTexto(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(new Error("falha ao ler " + file.name));
      fr.onload = () => res(fr.result);
      fr.readAsText(file);
    });
  }
  // ── Extração de texto de PDF no navegador (pdf.js via CDN, sob demanda) ─────
  // Texto extraído custa ~1/4 dos tokens de um PDF processado como imagem; PDFs
  // escaneados (quase sem texto) continuam indo como documento (visão da IA).
  let _pdfjs = null;
  function carregarPdfjs() {
    if (_pdfjs) return _pdfjs;
    _pdfjs = new Promise((res, rej) => {
      if (window.pdfjsLib) return res(window.pdfjsLib);
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      s.onload = () => {
        try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; } catch (e) {}
        res(window.pdfjsLib);
      };
      s.onerror = () => { _pdfjs = null; rej(new Error("pdf.js indisponível")); };
      document.head.appendChild(s);
    });
    return _pdfjs;
  }
  async function extrairTextoPdf(file) {
    const pdfjs = await carregarPdfjs();
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    let texto = "";
    for (let p = 1; p <= doc.numPages; p++) {
      const pg = await doc.getPage(p);
      const tc = await pg.getTextContent();
      texto += tc.items.map((it) => it.str).join(" ") + "\n";
    }
    const mediaPorPag = texto.replace(/\s+/g, " ").length / Math.max(doc.numPages, 1);
    try { doc.destroy(); } catch (e) {}
    return mediaPorPag < 200 ? null : texto; // <200 chars/página ≈ escaneado
  }
  function adicionarArquivos(fileList) {
    const aceitos = ["pdf", "png", "jpg", "jpeg", "txt", "md"];
    let total = analiseDocs.arquivos.reduce((s, f) => s + f.tamanho, 0);
    Array.from(fileList).forEach((f) => {
      const ext = (f.name.split(".").pop() || "").toLowerCase();
      if (ext === "json") { carregarCatalogo(f); return; } // catalogo-site.json do coletor.py
      if (aceitos.indexOf(ext) < 0) { toast("Ignorado (formato não suportado): " + f.name); return; }
      total += f.size;
      analiseDocs.arquivos.push({ nome: f.name, tamanho: f.size, ext, file: f });
    });
    if (total > MAX_TOTAL) toast("Atenção: total > 20 MB pode falhar. Considere lotes menores ou o analisador.py.");
    renderDiagnostico();
  }
  function carregarCatalogo(file) {
    lerComoTexto(file).then((txt) => {
      let c; try { c = JSON.parse(txt); } catch (e) { return toast("JSON inválido: " + file.name); }
      if (!c || (!c._transparencia_map && !c.transparencia)) return toast(file.name + " não parece um catálogo do coletor.py.");
      analiseDocs.catalogo = c;
      const tmap = c._transparencia_map || {};
      Object.keys(tmap).forEach((k) => { store.diag["_tr_" + k] = !!tmap[k]; });
      // URL de evidência por item do rol (o coletor já as captura; o auditor
      // confere exatamente por link público — validação contra auditoria real)
      Object.entries(c.transparencia || {}).forEach(([k, v]) => {
        if (v && v.urls && v.urls[0]) store.diag["_trurl_" + k] = v.urls[0];
      });
      salvar(); renderDiagnostico(); renderDossie();
      toast("Catálogo do site aplicado: transparência pré-marcada com URLs (heurística — confira).");
    });
  }
  function ligarUploadDocs(el) {
    const dz = $("#dropzone", el), inp = $("#inp-docs", el);
    if (!dz) return;
    $("#btn-escolher", el).onclick = () => inp.click();
    inp.onchange = () => adicionarArquivos(inp.files);
    ["dragover", "dragenter"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("hover"); }));
    ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("hover"); }));
    dz.addEventListener("drop", (e) => { if (e.dataTransfer && e.dataTransfer.files) adicionarArquivos(e.dataTransfer.files); });
    $$("[data-rm]", el).forEach((b) => b.onclick = () => { analiseDocs.arquivos.splice(+b.dataset.rm, 1); renderDiagnostico(); });
    const st = $("#site-txt", el);
    if (st) st.onchange = () => { analiseDocs.siteTxt = st.value; renderDiagnostico(); };
    const su = $("#site-url", el);
    if (su) su.onchange = () => {
      analiseDocs.siteUrl = su.value.trim();
      const cmd = $("#cmd-coletor"); if (cmd) cmd.textContent = "python coletor.py --site " + (analiseDocs.siteUrl || "https://…");
    };
    const cc = $("#copia-coletor", el);
    if (cc) cc.onclick = () => navigator.clipboard.writeText($("#cmd-coletor").textContent).then(() => toast("Comando copiado."));
    const bb = $("#baixa-bat", el);
    if (bb) bb.onclick = baixarBatColetor;
    const bs = $("#btn-site-ia", el);
    if (bs) bs.onclick = analisarSiteIA;
    const br = $("#baixa-site-rel", el);
    if (br) br.onclick = () => baixar("auditoria-site-rpps.md", store.diag["_site_rel"] || "");
    const ba = $("#btn-analisar", el);
    if (ba) ba.onclick = analisarDocumentos;
  }

  // ── Atalho .bat de varredura do site (dois cliques em vez de terminal) ──────
  function baixarBatColetor() {
    const su = $("#site-url");
    const url = ((su && su.value.trim()) || analiseDocs.siteUrl || store.perfil.site || "").trim();
    if (!url) { toast("Preencha a URL do site do RPPS primeiro."); if (su) su.focus(); return; }
    let host = "site";
    try { host = new URL(/^https?:/.test(url) ? url : "https://" + url).hostname.replace(/^www\./, ""); } catch (e) {}
    const pastaSaida = "coleta-" + host.replace(/[^\w.-]+/g, "-");
    // Se o app roda em file://, sabemos onde o coletor.py está; senão o .bat
    // procura na própria pasta onde foi salvo.
    let dirApp = "";
    if (location.protocol === "file:") {
      const p = decodeURIComponent(location.pathname).replace(/^\/+/, "").replace(/\//g, "\\");
      dirApp = p.slice(0, p.lastIndexOf("\\"));
    }
    const bat = [
      "@echo off",
      "setlocal",
      "rem Varredura gratuita do site do RPPS (Pro-Gestao) - gerado pelo app",
      dirApp ? `set "PASTA=${dirApp}"` : `set "PASTA=%~dp0"`,
      'if not exist "%PASTA%\\coletor.py" set "PASTA=%~dp0"',
      'if not exist "%PASTA%\\coletor.py" (',
      "  echo Nao encontrei coletor.py. Salve este arquivo na pasta pro-gestao do app e rode de novo.",
      "  pause",
      "  exit /b 1",
      ")",
      'cd /d "%PASTA%"',
      "where python >nul 2>nul || (",
      "  echo Python nao encontrado. Instale em https://python.org (marque 'Add to PATH') e rode de novo.",
      "  pause",
      "  exit /b 1",
      ")",
      `echo Varrendo ${url} ... (alguns minutos; zero tokens de IA)`,
      `python coletor.py --site "${url}" --saida "${pastaSaida}"`,
      "echo.",
      `echo Concluido! Arraste no app: ${pastaSaida}\\catalogo-site.json + os PDFs de ${pastaSaida}\\docs-site\\`,
      `start "" explorer "${pastaSaida}"`,
      "pause",
      "",
    ].join("\r\n");
    baixar("varrer-" + pastaSaida + ".bat", bat, "application/octet-stream");
    toast("Atalho baixado — dê dois cliques nele (na pasta Downloads).");
  }

  // ── Auditoria do site com IA (web_fetch server-side — opcional, custa mais) ──
  function promptSiteIA(url) {
    const rol = PG.transparencia.map((t) => `${t.k}) ${t.t}`).join("\n");
    return `Você é auditor do Pró-Gestão RPPS (Manual v${PG.versao}). Visite ${url} — site oficial do RPPS ${store.perfil.rppsNome || ""} — usando a ferramenta web_fetch.

Tarefas:
1. Navegue pelas seções de transparência, legislação, publicações e institucional (busque os links nas páginas que abrir).
2. Verifique ITEM A ITEM o rol de transparência abaixo: publicado? em qual URL? com qual periodicidade aparente?
3. ABRA os documentos publicados mais relevantes (política de investimentos, código de ética, regimentos, atas, avaliação atuarial, relatórios de governança/investimentos, planejamento) e avalie o conteúdo de cada um contra os requisitos do Pró-Gestão: o que o documento evidencia e o que falta ou precisa melhorar.
4. Restrinja-se a páginas oficiais do RPPS/ente e aos documentos nelas linkados.

ROL DE TRANSPARÊNCIA:
${rol}

Produza um RELATÓRIO em Markdown com: (1) tabela do rol a-r → situação/URL/observação; (2) seção por documento aberto → resumo, ações do Pró-Gestão que evidencia, lacunas; (3) achados gerais e o que não foi possível acessar.`;
  }
  // Núcleo reutilizável da auditoria do site (loop pause_turn) — usado pela aba
  // Diagnóstico e pelo Piloto de Certificação. Grava `_site_rel` e retorna o md.
  async function auditarSiteCore(url, setStatus) {
    setStatus("auditando o site com IA… (pode levar alguns minutos)");
    const tools = [{ type: "web_fetch_20260209", name: "web_fetch", max_uses: 15, max_content_tokens: 100000 }];
    // cache_control no prompt: as rodadas de continuação (pause_turn) reenviam a
    // conversa inteira — o prefixo cacheado paga 10% em cada rodada seguinte.
    const msgs = [{ role: "user", content: [{ type: "text", text: promptSiteIA(url), cache_control: { type: "ephemeral" } }] }];
    let rel = "", rodadas = 0;
    for (;;) {
      const res = await chamarClaude(null, (t) => setStatus("auditando… " + t.length + " caracteres do relatório"), { tools, messages: msgs, max_tokens: 16000 });
      rel += res.texto;
      if (res.stop_reason !== "pause_turn" || ++rodadas > 8) break;
      msgs.push({ role: "assistant", content: res.blocos });
      setStatus("continuando a navegação… (etapa " + (rodadas + 1) + ")");
    }
    store.diag["_site_rel"] = rel; salvar();
    return rel;
  }
  async function analisarSiteIA() {
    const chave = (localStorage.getItem("pg_apikey") || "").trim();
    if (!chave) {
      alert("Para auditar o site com IA, salve sua chave da Claude API no Painel (Ferramentas).\n\nAlternativa gratuita: python coletor.py --site <url> (varredura sem IA).");
      location.hash = "painel"; return;
    }
    const su = $("#site-url");
    const url = (su && su.value.trim()) || analiseDocs.siteUrl || store.perfil.site;
    if (!url) return alert("Informe a URL do site do RPPS.");
    if (!confirm("A IA vai navegar o site pelo servidor da Anthropic (até ~15 páginas/documentos) e auditar o rol de transparência e os documentos publicados.\n\nIsto consome mais tokens que o caminho gratuito do coletor.py. Continuar?")) return;
    const st = $("#analise-status");
    const setStatus = (t) => { if (st) st.textContent = t; };
    try {
      await auditarSiteCore(url, setStatus);
      setStatus(""); renderDiagnostico();
      toast("Auditoria do site concluída — clique em Analisar para consolidar no diagnóstico.");
    } catch (e) {
      setStatus("");
      alert("Falha na auditoria do site: " + (e && e.message ? e.message : e) +
        "\n\nAlternativa gratuita: python coletor.py --site " + url);
    }
  }

  function promptAnalise() {
    const rubrica = PG.acoes.map((a) => {
      const ess = PG.essenciais.includes(a.id) ? " (ESSENCIAL)" : "";
      const niv = a.uniforme ? "    Regra uniforme: " + a.niveis.I
        : NIVEIS.map((r) => `    Nível ${r}: ${a.niveis[r]}`).join("\n");
      return `- ${a.id} ${a.nome}${ess}\n${niv}`;
    }).join("\n");
    const transp = PG.transparencia.map((t) => `${t.k}: ${t.t}`).join("\n");
    return `Você é auditor do Pró-Gestão RPPS (Manual v${PG.versao}). Avalie a documentação e o site do RPPS a seguir e determine, para CADA uma das 24 ações, o maior nível de aderência (0 a 4) efetivamente EVIDENCIADO pelo material — não presuma o que não está comprovado.

Regras:
- Requisitos acumulativos: para o Nível N, os anteriores também precisam estar atendidos.
- nivel_sugerido = 0 quando não houver evidência de sequer o Nível I.
- Seja conservador: evidência indireta/ambígua → confianca "media"/"baixa" e explique em lacunas o que falta comprovar.
- Em "evidencias", cite o documento/trecho ou a seção do site que fundamenta o nível.
- Em "lacunas", liste objetivamente o que falta para subir de nível.
- Avalie também cada item do rol de Transparência (a-r) como publicado (true/false) conforme o site.
- Quando o material indicar a URL pública onde um item do rol está publicado, informe-a no campo "url" do item (o auditor confere a evidência pelo link).
- Extraia os dados cadastrais do RPPS no objeto "perfil" — SOMENTE quando explícitos nos documentos/site (nome e CNPJ da unidade gestora e do ente, município/UF, site oficial, responsáveis e cargos, presidente do Conselho Deliberativo). Nunca deduza: campo sem evidência textual fica de fora.

RUBRICA DAS 24 AÇÕES:
${rubrica}

ROL DE TRANSPARÊNCIA (item: descrição):
${transp}

Responda ESTRITAMENTE no schema JSON solicitado.`;
  }
  const SCHEMA_ANALISE = {
    type: "object", additionalProperties: false,
    required: ["acoes", "transparencia"],
    properties: {
      acoes: {
        type: "array", items: {
          type: "object", additionalProperties: false,
          required: ["id", "nivel_sugerido", "confianca", "justificativa", "evidencias", "lacunas"],
          properties: {
            id: { type: "string" },
            nivel_sugerido: { type: "integer", minimum: 0, maximum: 4 },
            confianca: { type: "string", enum: ["alta", "media", "baixa"] },
            justificativa: { type: "string" },
            evidencias: { type: "array", items: { type: "string" } },
            lacunas: { type: "array", items: { type: "string" } },
          },
        },
      },
      transparencia: {
        type: "array", items: {
          type: "object", additionalProperties: false,
          required: ["item", "publicado"],
          properties: { item: { type: "string" }, publicado: { type: "boolean" }, url: { type: "string" } },
        },
      },
      perfil: { // dados cadastrais explícitos no material (opcional; campos = perfilPadrao)
        type: "object", additionalProperties: false,
        properties: {
          rppsNome: { type: "string" }, rppsCnpj: { type: "string" },
          enteNome: { type: "string" }, enteCnpj: { type: "string" },
          municipio: { type: "string" }, uf: { type: "string" }, site: { type: "string" },
          respEnte: { type: "string" }, respEnteCargo: { type: "string" },
          respUG: { type: "string" }, respUGCargo: { type: "string" },
          presConselhoDelib: { type: "string" },
        },
      },
    },
  };
  const CAMPOS_PERFIL_IA = ["rppsNome", "rppsCnpj", "enteNome", "enteCnpj", "municipio", "uf", "site",
    "respEnte", "respEnteCargo", "respUG", "respUGCargo", "presConselhoDelib"];
  const ROTULO_PERFIL = { rppsNome: "Unidade Gestora (RPPS)", rppsCnpj: "CNPJ da UG", enteNome: "Ente federativo",
    enteCnpj: "CNPJ do ente", municipio: "Município", uf: "UF", site: "Site do RPPS",
    respEnte: "Responsável do ente", respEnteCargo: "Cargo (ente)", respUG: "Responsável da UG",
    respUGCargo: "Cargo (UG)", presConselhoDelib: "Presidente do Conselho Deliberativo" };

  // Núcleo da análise documental — monta os blocos a partir de `analiseDocs`,
  // chama a API e retorna o objeto do schema. Não altera estado: o chamador
  // (aba Diagnóstico ou Piloto) aplica via aplicarAnalise e limpa os arquivos.
  async function analisarCore(setStatus) {
    setStatus("lendo arquivos…");
    // Prompt fixo PRIMEIRO e com cache (prefixo estável = 90% de desconto na
    // parte repetida entre chamadas próximas); documentos e contexto variável
    // vêm depois. PDFs com camada de texto vão como texto extraído (mais barato).
    const blocos = [{ type: "text", text: promptAnalise(), cache_control: { type: "ephemeral" } }];
    for (const f of analiseDocs.arquivos) {
      if (MIME_DOC[f.ext]) {
        let txt = null;
        try { setStatus("extraindo texto de " + f.nome + "…"); txt = await extrairTextoPdf(f.file); }
        catch (e) { /* pdf.js indisponível (offline) → envia como documento */ }
        if (txt) blocos.push({ type: "text", text: `### DOCUMENTO (texto extraído): ${f.nome}\n${txt.slice(0, 200000)}` });
        else blocos.push({ type: "document", title: f.nome, source: { type: "base64", media_type: MIME_DOC[f.ext], data: await lerComoBase64(f.file) } });
      }
      else if (MIME_IMG[f.ext]) blocos.push({ type: "image", source: { type: "base64", media_type: MIME_IMG[f.ext], data: await lerComoBase64(f.file) } });
      else { const t = await lerComoTexto(f.file); blocos.push({ type: "text", text: `### DOCUMENTO: ${f.nome}\n${t.slice(0, 60000)}` }); }
    }
    let corpo = "";
    if (analiseDocs.catalogo) {
      const c = analiseDocs.catalogo;
      const resumo = { site: c.site, transparencia: c.transparencia, arquivos: c.arquivos, nao_encontrados: c.nao_encontrados };
      corpo += `\n\n=== CATÁLOGO DA VARREDURA AUTOMÁTICA DO SITE (coletor.py — heurístico, refine com os documentos) ===\n${JSON.stringify(resumo).slice(0, 20000)}`;
    }
    if (store.diag["_site_rel"]) corpo += `\n\n=== AUDITORIA DO SITE (IA server-side) ===\n${store.diag["_site_rel"].slice(0, 30000)}`;
    if ((analiseDocs.siteTxt || "").trim()) corpo += `\n\n=== TEXTO DO SITE DO RPPS (colado) ===\n${analiseDocs.siteTxt.slice(0, 40000)}`;
    if (corpo) blocos.push({ type: "text", text: corpo });

    setStatus(`analisando ${analiseDocs.arquivos.length} documento(s)… (1 a 3 min)`);
    const res = await chamarClaude(blocos, null, {
      max_tokens: 32000,
      output_config: { format: { type: "json_schema", schema: SCHEMA_ANALISE } },
    });
    let obj; try { obj = JSON.parse(res.texto); } catch (e) { throw new Error("resposta não-JSON da API."); }
    return obj;
  }
  async function analisarDocumentos() {
    const chave = (localStorage.getItem("pg_apikey") || "").trim();
    if (!chave) {
      alert("Para analisar dentro do app, salve sua chave da Claude API no Painel (seção Ferramentas).\n\nAlternativa sem chave no navegador: python analisador.py --docs <pasta> --site <url>");
      location.hash = "painel"; return;
    }
    const st = $("#analise-status"), ba = $("#btn-analisar");
    const setStatus = (t) => { if (st) st.textContent = t; };
    ba.disabled = true;
    try {
      const obj = await analisarCore(setStatus);
      const n = aplicarAnalise(obj);
      analiseDocs.arquivos = []; // libera memória
      renderDiagnostico(); renderPainel();
      setStatus("");
      toast(`Análise concluída: ${n} sugestões geradas — revise e aceite no topo do Diagnóstico 🤖.`);
    } catch (e) {
      setStatus("");
      alert("Falha na análise: " + (e && e.message ? e.message : e) +
        "\n\nAlternativa: python analisador.py --docs <pasta> --site <url>");
      ba.disabled = false;
    }
  }

  // ── Render: Diagnóstico ───────────────────────────────────────────────────────
  function renderDiagnostico() {
    const el = $("#p-diagnostico");
    const temIA = PG.acoes.some((a) => store.diag["_j_" + a.id] || store.diag["_sug_" + a.id]);
    const arqs = analiseDocs.arquivos;
    let html = `<div class="topo-aba"><h2>Diagnóstico das 24 ações</h2>
      <p class="sub">Preencha do jeito mais fácil: <b>suba os documentos do RPPS</b> (o app verifica a conformidade), ou responda o <b>Assistente</b> (sim/não), ou marque à mão.</p>
      <div class="upload-box">
        <div class="upload-cab"><b>📎 Analisar documentos do RPPS</b>
          <span class="sub">leis, portarias, políticas, atas, relatórios (PDF, imagem, .txt, .md) + o texto do site — a IA lê tudo e preenche o diagnóstico com conformidade, evidências e lacunas.</span></div>
        <div class="dropzone" id="dropzone">
          <input type="file" id="inp-docs" accept=".pdf,.png,.jpg,.jpeg,.txt,.md" multiple hidden>
          <p>Arraste os arquivos aqui ou <button class="linkbtn" id="btn-escolher">escolher arquivos</button></p>
          ${arqs.length ? `<ul class="arqs">${arqs.map((f, i) => `<li>${esc(f.nome)} <small>(${Math.round(f.tamanho / 1024)} KB)</small> <button class="rm" data-rm="${i}" title="remover">✕</button></li>`).join("")}</ul>` : ""}
        </div>
        <div class="site-linha">
          <label class="site-url-lbl">Site do RPPS
            <input type="url" id="site-url" placeholder="https://iprev.municipio.uf.gov.br" value="${esc(analiseDocs.siteUrl || store.perfil.site || "")}"></label>
          <button class="btn" id="btn-site-ia" title="A IA navega o site pelo servidor da Anthropic e audita o rol a-r + documentos publicados. Consome mais tokens.">🌐 Auditar site com IA <small>(opcional · gasta mais)</small></button>
        </div>
        <p class="sub coleta-dica">💡 <b>Caminho barato (zero tokens):</b>
          <button class="btn mini" id="baixa-bat">▶ Baixar atalho de varredura (.bat)</button>
          — baixe e dê <b>dois cliques</b>: varre o site, cataloga a transparência (a-r) e baixa os PDFs pertinentes; depois arraste aqui o <b>catalogo-site.json</b> + os PDFs de <b>docs-site/</b>.
          <br><small>(equivale a <code id="cmd-coletor">python coletor.py --site ${esc(analiseDocs.siteUrl || store.perfil.site || "https://…")}</code>
          <button class="linkbtn" id="copia-coletor">copiar</button> — o navegador não pode varrer sites de terceiros nem rodar Python, por isso a varredura gratuita roda fora dele)</small></p>
        ${analiseDocs.catalogo ? `<p class="sub">📋 Catálogo do site carregado (${esc(analiseDocs.catalogo.site || "")}): transparência pré-marcada; será usado como contexto na análise.</p>` : ""}
        ${store.diag["_site_rel"] ? `<p class="sub">✅ Auditoria do site pela IA concluída — <button class="linkbtn" id="baixa-site-rel">baixar relatório (.md)</button>; será usada como contexto na análise.</p>` : ""}
        <details class="site-fallback"><summary>ou cole o texto do site (fallback p/ sites que bloqueiam robôs)</summary>
          <textarea id="site-txt" class="site-txt">${esc(analiseDocs.siteTxt || "")}</textarea></details>
        <div class="upload-acoes">
          <button class="btn primario" id="btn-analisar" ${arqs.length || (analiseDocs.siteTxt || "").trim() || analiseDocs.catalogo || store.diag["_site_rel"] ? "" : "disabled"}>${ico("busca")} Analisar e preencher diagnóstico</button>
          <span class="sub" id="analise-status"></span>
        </div>
      </div>
      <div class="import-bar">
        <button class="btn" id="btn-piloto2">🚀 Piloto de Certificação</button>
        <button class="btn" id="btn-assist2">🧭 Responder com o Assistente</button>
        <label class="btn import-lbl">📥 Importar análise (analise.json)
          <input type="file" id="imp-analise" accept="application/json,.json" hidden></label>
        <span class="sub">O <code>analise.json</code> vem do <code>analisador.py</code> (útil p/ muitos PDFs e coleta automática de site).</span>
        ${temIA ? `<button class="btn mini" id="limpa-ia">limpar sugestões da IA</button>` : ""}
      </div></div>`;
    html += htmlSugestoes();
    html += `<div class="filtro-bar">
      <input id="filtro-q" type="search" placeholder="🔎 Buscar ação… (ex.: ouvidoria, comitê)" value="${esc(filtroDiag.q)}">
      <select id="filtro-dim">
        <option value="">Todas as dimensões</option>
        ${Object.entries(PG.dimensoes).map(([k, n]) => `<option value="${k}" ${filtroDiag.dim === k ? "selected" : ""}>${n}</option>`).join("")}
      </select>
      <select id="filtro-st">
        <option value="">Todas as ações</option>
        <option value="ess" ${filtroDiag.st === "ess" ? "selected" : ""}>⭐ Essenciais</option>
        <option value="pend" ${filtroDiag.st === "pend" ? "selected" : ""}>Pendentes p/ o alvo</option>
        <option value="duv" ${filtroDiag.st === "duv" ? "selected" : ""}>🔶 A verificar</option>
        <option value="sug" ${filtroDiag.st === "sug" ? "selected" : ""}>🤖 Com sugestão da IA</option>
      </select>
    </div>`;
    for (const [dk, dnome] of Object.entries(PG.dimensoes)) {
      const doDim = PG.acoes.filter((a) => a.dim === dk);
      html += `<h3 class="dim">${dnome} <small>(${doDim.length} ações)</small></h3>`;
      html += doDim.map(cardAcao).join("");
    }
    el.innerHTML = html;
    $$(".acao", el).forEach(ligarCardAcao);
    ligarUploadDocs(el);
    ligarSugestoes(el);
    $("#filtro-q").oninput = (e) => { filtroDiag.q = e.target.value; aplicarFiltroDiag(); };
    $("#filtro-dim").onchange = (e) => { filtroDiag.dim = e.target.value; aplicarFiltroDiag(); };
    $("#filtro-st").onchange = (e) => { filtroDiag.st = e.target.value; aplicarFiltroDiag(); };
    aplicarFiltroDiag();
    $("#btn-assist2").onclick = abrirAssistente;
    if ($("#btn-piloto2")) $("#btn-piloto2").onclick = abrirPiloto;
    $("#imp-analise").onchange = (e) => importarAnalise(e.target.files[0]);
    if ($("#limpa-ia")) $("#limpa-ia").onclick = () => {
      PG.acoes.forEach((a) => { delete store.diag["_j_" + a.id]; delete store.diag["_sug_" + a.id]; });
      delete store.diag["_sug_perfil"];
      salvar(); renderDiagnostico();
    };
  }
  // ── Busca/filtro das 24 ações (estado sobrevive ao re-render) ────────────────
  const filtroDiag = { q: "", dim: "", st: "" };
  const semAcento = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  function aplicarFiltroDiag() {
    const el = $("#p-diagnostico"); if (!el) return;
    const q = semAcento(filtroDiag.q.trim());
    const alvoL = store.perfil.alvo || 1;
    $$(".acao", el).forEach((card) => {
      const a = PG.acoes.find((x) => x.id === card.dataset.id);
      let vis = true;
      if (q) vis = semAcento(a.id + " " + a.nome + " " + a.resumo).indexOf(q) >= 0;
      if (vis && filtroDiag.dim) vis = a.dim === filtroDiag.dim;
      if (vis && filtroDiag.st === "ess") vis = PG.essenciais.includes(a.id);
      else if (vis && filtroDiag.st === "pend") vis = nivelEfetivo(a.id) < alvoL;
      else if (vis && filtroDiag.st === "duv") vis = !!store.diag["_duv_" + a.id];
      else if (vis && filtroDiag.st === "sug") vis = !!store.diag["_sug_" + a.id];
      card.hidden = !vis;
    });
    // esconde o título da dimensão quando todos os cards dela estão ocultos
    $$("h3.dim", el).forEach((h) => {
      let n = h.nextElementSibling, algum = false;
      while (n && !(n.tagName === "H3" && n.classList.contains("dim"))) {
        if (n.classList && n.classList.contains("acao") && !n.hidden) { algum = true; break; }
        n = n.nextElementSibling;
      }
      h.hidden = !algum;
    });
  }
  function importarAnalise(file) {
    if (!file) return;
    const fr = new FileReader();
    fr.onload = () => {
      let d; try { d = JSON.parse(fr.result); } catch (e) { return alert("JSON inválido."); }
      const n = aplicarAnalise(d);
      renderDiagnostico(); renderPainel();
      toast(`Análise importada: ${n} sugestões pendentes — revise e aceite no topo do Diagnóstico.`);
    };
    fr.readAsText(file);
  }
  // Registra o resultado da análise como SUGESTÕES PENDENTES (`_sug_<id>`) —
  // nada entra no diagnóstico sem o aceite do consultor (painel de revisão no
  // topo da aba Diagnóstico). A transparência (checklist a-r) continua aplicada
  // direto, por ser conferível na própria aba.
  function aplicarAnalise(d) {
    const acoes = (d && d.acoes) || [];
    let n = 0;
    acoes.forEach((x) => {
      if (!x || !x.id || typeof x.nivel_sugerido !== "number") return;
      store.diag["_sug_" + x.id] = {
        nivel: x.nivel_sugerido, confianca: x.confianca || "media",
        justificativa: x.justificativa || "", evidencias: x.evidencias || [], lacunas: x.lacunas || [],
      };
      n++;
    });
    let tmap = (d && d._transparencia_map) || null;
    if (d && Array.isArray(d.transparencia)) { // formato bruto (array item/publicado[/url])
      if (!tmap) tmap = {};
      d.transparencia.forEach((it) => {
        const m = /^\s*([a-r])\b/.exec(it.item || ""); if (!m) return;
        if (!(m[1] in tmap)) tmap[m[1]] = !!it.publicado;
        if (it.url) store.diag["_trurl_" + m[1]] = it.url; // URL de evidência do item
      });
    }
    if (d && d._transparencia_urls) Object.entries(d._transparencia_urls).forEach(([k, u]) => { if (u) store.diag["_trurl_" + k] = u; });
    if (tmap) Object.keys(tmap).forEach((k) => store.diag["_tr_" + k] = !!tmap[k]);
    // Perfil sugerido (camada pendente, mesmo princípio de _sug_<id>): só campos
    // reconhecidos, não-vazios e DIFERENTES do perfil atual — aceite no painel.
    if (d && d.perfil && typeof d.perfil === "object") {
      const sug = {};
      CAMPOS_PERFIL_IA.forEach((k) => {
        const v = (d.perfil[k] || "").toString().trim();
        if (v && v !== (store.perfil[k] || "").toString().trim()) sug[k] = v;
      });
      if (Object.keys(sug).length) store.diag["_sug_perfil"] = sug;
    }
    salvar();
    return n;
  }
  function aceitarSugestao(id) {
    const s = store.diag["_sug_" + id]; if (!s) return;
    store.diag[id] = s.nivel;
    store.diag["_j_" + id] = { confianca: s.confianca, justificativa: s.justificativa, evidencias: s.evidencias, lacunas: s.lacunas };
    if (s.confianca === "baixa") store.diag["_duv_" + id] = true; // 🔶 confirmar com documentos
    else delete store.diag["_duv_" + id];
    delete store.diag["_sug_" + id];
  }
  // Bloco do perfil sugerido pela IA — aceite campo a campo (nunca sobrescreve
  // silenciosamente: campo já preenchido e divergente exige decisão individual).
  function htmlSugestaoPerfil() {
    const sp = store.diag["_sug_perfil"];
    if (!sp || !Object.keys(sp).length) return "";
    const linhas = Object.entries(sp).map(([k, v]) => {
      const atual = (store.perfil[k] || "").toString().trim();
      return `<tr><td>${ROTULO_PERFIL[k] || k}</td><td>${atual ? esc(atual) : "<i>— vazio —</i>"}</td><td><b>${esc(v)}</b></td>
        <td><button class="btn mini primario" data-sugp-ac="${k}" title="Aceitar este campo">✅</button>
        <button class="btn mini" data-sugp-rej="${k}" title="Rejeitar este campo">✕</button></td></tr>`;
    }).join("");
    return `<div class="sug-item">
      <div class="sug-cab">📇 <b>Perfil sugerido pela IA</b> — extraído dos documentos/site</div>
      <table class="tbl"><thead><tr><th>Campo</th><th>Atual</th><th>Sugerido</th><th></th></tr></thead><tbody>${linhas}</tbody></table>
      <div class="cta"><button class="btn mini primario" id="sugp-ac-vazios">✅ Preencher os campos vazios</button>
      <button class="btn mini" id="sugp-rej">✕ Descartar tudo</button></div></div>`;
  }
  function htmlSugestoes() {
    const sugs = PG.acoes.filter((a) => store.diag["_sug_" + a.id]);
    const blocoPerfil = htmlSugestaoPerfil();
    if (!sugs.length && !blocoPerfil) return "";
    const nAlta = sugs.filter((a) => store.diag["_sug_" + a.id].confianca === "alta").length;
    return `<section class="card sug-panel">
      <h2>🤖 Sugestões da IA aguardando revisão <span class="tag pend">${sugs.length + (blocoPerfil ? 1 : 0)}</span></h2>
      <p class="sub">Nada foi gravado no diagnóstico ainda — aceite ou rejeite cada sugestão. Ao aceitar, as de confiança baixa entram marcadas 🔶 verificar.</p>
      ${blocoPerfil}
      ${sugs.length ? `<div class="cta">
        ${nAlta ? `<button class="btn primario" id="sug-ac-alta">✅ Aceitar as ${nAlta} de confiança alta</button>` : ""}
        <button class="btn" id="sug-ac-todas">Aceitar todas</button>
        <button class="btn" id="sug-rej-todas">Descartar todas</button>
      </div>` : ""}
      ${sugs.map((a) => {
        const s = store.diag["_sug_" + a.id];
        const atual = nivelDe(a.id);
        return `<div class="sug-item">
          <div class="sug-cab"><b>${a.id}</b> ${a.nome} ${PG.essenciais.includes(a.id) ? "⭐" : ""}
            <span class="sug-diff">${romano[atual]} → <b>${romano[s.nivel]}</b></span>
            <span class="ia-badge conf-${s.confianca}">confiança ${s.confianca === "media" ? "média" : s.confianca}</span></div>
          <p class="sub">${esc(s.justificativa)}</p>
          ${s.evidencias.length ? `<div class="ia-sub"><b>Evidências:</b> ${s.evidencias.map(esc).join(" · ")}</div>` : ""}
          ${s.lacunas.length ? `<div class="ia-sub lac"><b>Lacunas:</b> ${s.lacunas.map(esc).join(" · ")}</div>` : ""}
          <div class="cta">
            <button class="btn mini primario" data-sug-ac="${a.id}">✅ Aceitar (Nível ${romano[s.nivel]})</button>
            <button class="btn mini" data-sug-rej="${a.id}">✕ Rejeitar</button>
          </div>
        </div>`;
      }).join("")}
    </section>`;
  }
  function aceitarCampoPerfil(k) {
    const sp = store.diag["_sug_perfil"]; if (!sp || !(k in sp)) return;
    store.perfil[k] = sp[k];
    delete sp[k];
    if (!Object.keys(sp).length) delete store.diag["_sug_perfil"];
  }
  // aoMudar (opcional): callback(idsAceitos) usado pelo Piloto para re-renderizar
  // o overlay em vez das abas; sem ele, o comportamento padrão é mantido.
  function ligarSugestoes(el, aoMudar) {
    const depois = (msg, ids) => {
      salvar();
      // A tarefa já nasce ao aceitar (o Plano deriva das lacunas) — aqui ela
      // nasce também COM prazo estimado, sem passo extra do consultor.
      const nP = (ids && ids.length) ? estimarPrazosCore(ids) : 0;
      if (aoMudar) aoMudar(ids || []);
      else { renderDiagnostico(); renderPainel(); renderClientes(); }
      if (msg || nP) toast([msg, nP ? `${nP} prazo(s) estimado(s) no Plano.` : ""].filter(Boolean).join(" "));
    };
    $$("[data-sugp-ac]", el).forEach((b) => b.onclick = () => { aceitarCampoPerfil(b.dataset.sugpAc); depois(); });
    $$("[data-sugp-rej]", el).forEach((b) => b.onclick = () => {
      const sp = store.diag["_sug_perfil"]; if (sp) { delete sp[b.dataset.sugpRej]; if (!Object.keys(sp).length) delete store.diag["_sug_perfil"]; }
      depois();
    });
    if ($("#sugp-ac-vazios", el)) $("#sugp-ac-vazios", el).onclick = () => {
      const sp = store.diag["_sug_perfil"] || {};
      Object.keys(sp).forEach((k) => { if (!(store.perfil[k] || "").toString().trim()) aceitarCampoPerfil(k); });
      depois("Campos vazios preenchidos — os divergentes ficam para decisão campo a campo.");
    };
    if ($("#sugp-rej", el)) $("#sugp-rej", el).onclick = () => { delete store.diag["_sug_perfil"]; depois(); };
    $$("[data-sug-ac]", el).forEach((b) => b.onclick = () => { aceitarSugestao(b.dataset.sugAc); depois(null, [b.dataset.sugAc]); });
    $$("[data-sug-rej]", el).forEach((b) => b.onclick = () => { delete store.diag["_sug_" + b.dataset.sugRej]; depois(); });
    if ($("#sug-ac-alta", el)) $("#sug-ac-alta", el).onclick = () => {
      const ids = [];
      PG.acoes.forEach((a) => { const s = store.diag["_sug_" + a.id]; if (s && s.confianca === "alta") { aceitarSugestao(a.id); ids.push(a.id); } });
      depois("Sugestões de confiança alta aceitas.", ids);
    };
    if ($("#sug-ac-todas", el)) $("#sug-ac-todas", el).onclick = () => {
      const ids = [];
      PG.acoes.forEach((a) => { if (store.diag["_sug_" + a.id]) { aceitarSugestao(a.id); ids.push(a.id); } });
      depois("Todas as sugestões aceitas — as de confiança baixa ficaram 🔶 verificar.", ids);
    };
    if ($("#sug-rej-todas", el)) $("#sug-rej-todas", el).onclick = () => {
      if (!confirm("Descartar todas as sugestões da IA sem aplicar?")) return;
      PG.acoes.forEach((a) => delete store.diag["_sug_" + a.id]);
      depois("Sugestões descartadas.");
    };
  }
  function cardAcao(a) {
    const ess = PG.essenciais.includes(a.id);
    const disp = store.perfil.dispensaComite && a.id === "2.7";
    const nv = nivelDe(a.id);
    const ia = store.diag["_j_" + a.id];
    return `<article class="acao" data-id="${a.id}">
      <header>
        <div class="tit"><b>${a.id}</b> ${a.nome} ${ess?'<span class="ess" title="Ação essencial">⭐</span>':""}
          ${disp?'<span class="badge-disp">dispensada (art. 280)</span>':""}
          ${ia?`<span class="ia-badge conf-${ia.confianca||"media"}" title="Sugestão da IA — revise">🤖 sugere ${romano[store.diag[a.id]||0]}</span>`:""}
          ${store.diag["_sug_"+a.id]?`<span class="ia-badge conf-${store.diag["_sug_"+a.id].confianca||"media"}" title="Sugestão da IA aguardando revisão no topo da aba">🤖 sugestão ${romano[store.diag["_sug_"+a.id].nivel]} pendente</span>`:""}
          ${store.diag["_duv_"+a.id]?'<span class="ia-badge conf-baixa" title="Você respondeu \'não sei\' no Assistente — confirme com documentos">🔶 verificar</span>':""}</div>
        <div class="niv">
          ${[0,1,2,3,4].map((L)=>`<button class="pn ${nv===L?"sel":""}" data-n="${L}" ${disp?"disabled":""}>${romano[L]}</button>`).join("")}
        </div>
      </header>
      <p class="resumo">${a.resumo}</p>
      ${ia?`<div class="ia-box"><b>🤖 Análise (confiança ${ia.confianca||"—"}):</b> ${esc(ia.justificativa||"")}
        ${(ia.evidencias&&ia.evidencias.length)?`<div class="ia-sub"><b>Evidências:</b> ${ia.evidencias.map(esc).join(" · ")}</div>`:""}
        ${(ia.lacunas&&ia.lacunas.length)?`<div class="ia-sub lac"><b>Lacunas:</b> ${ia.lacunas.map(esc).join(" · ")}</div>`:""}</div>`:""}
      <button class="verreq">ver requisitos por nível ▾</button>
      <div class="reqs" hidden>${a.uniforme
        ? `<div class="req"><b>Regra uniforme (todos os níveis):</b> ${a.niveis.I}</div>`
        : NIVEIS.map((r)=>`<div class="req ${nv>=(NIVEIS.indexOf(r)+1)?"feito":""}"><b>Nível ${r}:</b> ${a.niveis[r]}</div>`).join("")}
        ${a.nota?`<div class="req nota">ℹ ${a.nota}</div>`:""}</div>
    </article>`;
  }
  const esc = (s) => (s || "").toString().replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  // Ícone do sprite (index.html) — consistente entre sistemas, herda a cor do texto.
  const ico = (n) => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  function ligarCardAcao(card) {
    const id = card.dataset.id;
    $$(".pn", card).forEach((b) => b.onclick = () => {
      store.diag[id] = +b.dataset.n;
      delete store.diag["_duv_" + id]; // escolha manual resolve a dúvida do Assistente
      salvar();
      renderDiagnostico();
    });
    $(".verreq", card).onclick = (e) => { const r = $(".reqs", card); r.hidden = !r.hidden; e.target.textContent = r.hidden ? "ver requisitos por nível ▾" : "ocultar requisitos ▴"; };
  }

  // ── Render: Nível / lacunas ───────────────────────────────────────────────────
  // Detalhe da regra de certificação por nível — embutido no Plano (recolhível).
  function htmlNivelDetalhe() {
    const nc = nivelCertificavel();
    let html = `<div class="card"><p>Regra (item 2.2.3): a certificação é o <b>nível mais simples</b> dentre os atingidos — vale o maior nível <b>L</b> em que pelo menos o limiar de ações atinge L, todas as 13 ações essenciais atingem L <b>e</b>, nos níveis I-III, cada dimensão (Controles Internos, Governança, Educação) tem ao menos <b>50%</b> de suas ações em L. ${store.perfil.usaTransicao?'<b>Regra de transição aplicada</b> (nota ISP '+(store.perfil.ispNota||"—")+').':""}</p>
      <p class="destaque-linha">Resultado: <span class="gauge-mini n${nc}">${nc?"Nível "+romano[nc]:"Não certificável"}</span></p></div>`;
    for (let L = 1; L <= 4; L++) {
      const av = avaliaNivel(L);
      const lac = lacunasPara(L);
      const dimTxt = L < 4
        ? `<p class="sub">Por dimensão (mín. 50%): ${Object.keys(av.dims).map((D)=>`${av.dims[D].nome} ${av.dims[D].tem}/${av.dims[D].total} <span class="tag ${av.dims[D].ok?"ok":"pend"}">${av.dims[D].ok?"ok":"&lt;50%"}</span>`).join(" · ")}</p>`
        : "";
      html += `<details class="niv-det" ${L===Math.max(1,nc+1)?"open":""}>
        <summary><b>Nível ${romano[L]}</b> — ${av.countGeL}/${av.limiar} ações · ${av.essFalta.length} essencial(is) pendente(s)${av.dimFalta&&av.dimFalta.length?` · ${av.dimFalta.length} dimensão(ões) &lt;50%`:""}
          <span class="tag ${av.ok?"ok":"pend"}">${av.ok?"atingível":"pendente"}</span></summary>
        ${dimTxt}
        ${lac.pendentes.length===0?'<p class="sub">Todas as ações já atingem este nível. ✅</p>':
          `<table class="tbl"><thead><tr><th>Ação</th><th>Atual</th><th>Falta para o Nível ${romano[L]}</th></tr></thead><tbody>
          ${lac.pendentes.map((x)=>`<tr class="${PG.essenciais.includes(x.acao.id)?"is-ess":""}">
            <td><b>${x.acao.id}</b> ${x.acao.nome} ${PG.essenciais.includes(x.acao.id)?"⭐":""}</td>
            <td>${romano[x.de]}</td><td>${x.req}</td></tr>`).join("")}
          </tbody></table>`}
      </details>`;
    }
    return html;
  }

  // ── Render: Plano de Trabalho ─────────────────────────────────────────────────
  function renderPlano() {
    const el = $("#p-plano");
    const L = store.perfil.alvo || 1;
    const lac = lacunasPara(L);
    let html = `<div class="topo-aba"><h2>Plano de Trabalho — Nível ${romano[L]}</h2>
      <p class="sub">Ações pendentes para o nível-alvo (ajuste o alvo no Painel). Preencha responsáveis e prazos, ou deixe o app <b>estimar</b> prazos e exporte.</p>
      <div class="cta"><button class="btn" id="pl-estimar">${ico("calendario")} Estimar prazos automaticamente</button>
      <button class="btn" id="pl-proposta">${ico("doc")} Proposta de serviço (Word)</button>
      <button class="btn" id="exp-plano">${ico("baixar")} Plano (.md)</button>
      <button class="btn" id="exp-csv">${ico("baixar")} Tarefas (.csv)</button></div></div>
      <details class="niv-embed"><summary>Ver a regra de certificação e as lacunas por nível</summary>${htmlNivelDetalhe()}</details>`;
    if (lac.pendentes.length === 0) {
      html += `<div class="card ok-card">✅ Nenhuma pendência para o Nível ${romano[L]}. O RPPS já reúne as condições — avance para a contratação da entidade certificadora (veja o roteiro no "?" da barra superior).</div>`;
    } else {
      // Mini-linha do tempo das datas estimadas/definidas (quando há ≥2 datas)
      const fmtBr = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("pt-BR");
      const datas = lac.pendentes.map((x) => ({ id: x.acao.id, d: store.diag["_p_" + x.acao.id] }))
        .filter((x) => x.d).sort((a, b) => (a.d < b.d ? -1 : 1));
      if (datas.length >= 2) {
        const t0 = new Date(datas[0].d + "T00:00:00").getTime();
        const span = Math.max(new Date(datas[datas.length - 1].d + "T00:00:00").getTime() - t0, 1);
        html += `<div class="card tl"><b class="tl-tit">📍 Linha do tempo dos prazos</b><div class="tl-band">` +
          datas.map((x) => {
            const pct = ((new Date(x.d + "T00:00:00").getTime() - t0) / span * 100).toFixed(1);
            return `<span class="tl-dot" style="left:${pct}%" title="${x.id} — ${fmtBr(x.d)}"><small>${x.id}</small><i></i></span>`;
          }).join("") + `</div>
          <div class="tl-ends"><small>${fmtBr(datas[0].d)}</small><small>${fmtBr(datas[datas.length - 1].d)}</small></div></div>`;
      }
      let n = 0;
      Object.entries(PG.dimensoes).forEach(([dk, dnome]) => {
        const doDim = lac.pendentes.filter((x) => x.acao.dim === dk);
        if (!doDim.length) return;
        html += `<h3 class="dim">${dnome} <small>(${doDim.length} pendente(s))</small></h3><div class="plano-lista">` +
          doDim.map((x) => {
            n++;
            const a = x.acao;
            const j = store.diag["_j_" + a.id];
            const sit = store.diag["_s_" + a.id] || "A iniciar";
            const sitCls = sit === "Concluído" ? "t-ok" : sit === "Em andamento" ? "t-and" : "";
            return `<article class="tarefa ${sitCls}" data-id="${a.id}">
              <div class="t-cab"><span class="t-num">#${n}</span> <b>${a.id}</b> ${a.nome} ${PG.essenciais.includes(a.id)?'<span title="Ação essencial — bloqueia qualquer nível">⭐</span>':""}</div>
              <div class="t-req">${x.req}</div>
              ${j && j.lacunas && j.lacunas.length ? `<div class="t-lac">🤖 <b>O que falta comprovar:</b> ${j.lacunas.map(esc).join(" · ")}</div>` : ""}
              <div class="t-form">
                <label>Responsável <input data-t="resp" data-id="${a.id}" value="${(store.diag["_r_"+a.id]||"")}"></label>
                <label>Prazo <input type="date" data-t="prazo" data-id="${a.id}" value="${(store.diag["_p_"+a.id]||"")}"></label>
                <label>Situação
                  <select data-t="sit" data-id="${a.id}">
                    ${["A iniciar","Em andamento","Concluído"].map((s)=>`<option ${sit===s?"selected":""}>${s}</option>`).join("")}
                  </select></label>
                <button class="btn mini" data-art="${a.id}">📄 Documento ▸</button>
              </div>
            </article>`;
          }).join("") + `</div>`;
      });
    }
    el.innerHTML = html;
    if ($("#pl-estimar")) $("#pl-estimar").onclick = estimarPrazos;
    if ($("#pl-proposta")) $("#pl-proposta").onclick = () => baixarDoc("proposta-servico-progestao", gerarPropostaMd(), "Proposta de Serviço — Certificação Pró-Gestão RPPS");
    $$("[data-t]", el).forEach((inp) => inp.onchange = () => {
      const pre = { resp: "_r_", prazo: "_p_", sit: "_s_" }[inp.dataset.t];
      store.diag[pre + inp.dataset.id] = inp.value; salvar();
      if (inp.dataset.t !== "resp") renderPlano(); // situação muda a borda; prazo muda a linha do tempo
    });
    $$("[data-art]", el).forEach((b) => b.onclick = () => abrirDocumento(b.dataset.art));
    if ($("#exp-plano")) $("#exp-plano").onclick = exportarPlanoMD;
    if ($("#exp-csv")) $("#exp-csv").onclick = exportarPlanoCSV;
  }


  // ── Geração de minuta completa com IA (Claude API direto do navegador) ───────
  const TIPO_INSTRUCAO = {
    lei: "Redija como MINUTA DE ATO NORMATIVO (lei/decreto/resolução/regimento, conforme o caso), em artigos, parágrafos e incisos, com ementa e cláusula de vigência, seguindo a técnica legislativa brasileira (LC 95/1998).",
    politica: "Redija como POLÍTICA INSTITUCIONAL completa, em seções numeradas (finalidade, abrangência, princípios, responsabilidades, procedimentos, publicação e revisão, aprovação).",
    processo: "Redija como MANUAL DE PROCESSOS completo: para CADA área/processo exigido no nível-alvo, produza a ficha completa (objetivo, entradas, etapas sequenciais numeradas com responsável por etapa, saídas, base legal, pontos críticos, indicadores). Inclua fluxo textual passo a passo.",
    controle: "Redija como DOCUMENTO DE CONTROLE operacional completo (modelo de relatório/planilha com todas as colunas e seções, instruções de preenchimento e rotina de atualização).",
    documento: "Redija como DOCUMENTO INSTITUCIONAL completo, em seções numeradas, com todo o conteúdo exigido pela ação.",
    checklist: "Redija como CHECKLIST OPERACIONAL completo, item a item, com instrução prática de como cumprir cada item e onde publicá-lo.",
  };
  function promptMinuta(a) {
    const p = store.perfil;
    const alvo = p.alvo || 1;
    const ia = store.diag["_j_" + a.id] || null;
    const nivTxt = a.uniforme ? a.niveis.I : NIVEIS.map((r) => `- Nível ${r}: ${a.niveis[r]}`).join("\n");
    const ctx = ia ? `\nCONTEXTO JÁ LEVANTADO SOBRE ESTE RPPS (da análise documental):\n- Situação: ${ia.justificativa || ""}\n- Evidências existentes: ${(ia.evidencias || []).join("; ") || "—"}\n- Lacunas apontadas: ${(ia.lacunas || []).join("; ") || "—"}\n` : "";
    const ente = `${p.enteNome || "[ENTE]"} — ${p.municipio || "[MUNICÍPIO]"}/${p.uf || "UF"}`;
    const ug = (p.rppsNome || "[UNIDADE GESTORA DO RPPS]") + (p.rppsCnpj ? ` (CNPJ ${p.rppsCnpj})` : "");
    const esqueleto = (a.artefato && a.artefato.esqueleto) || "";
    return `Você é consultor especialista em certificação Pró-Gestão RPPS (Manual v${PG.versao}) atendendo um RPPS de equipe reduzida e sem capacitação prévia.

Sua tarefa é PRODUZIR O DOCUMENTO OFICIAL FINAL — pronto para revisão e assinatura pelas instâncias do RPPS. NÃO escreva uma descrição do documento, um resumo dos requisitos do Pró-Gestão nem um parecer de consultoria: escreva o PRÓPRIO documento, com o texto integral que ele teria ao ser publicado.

Documento a produzir: ${a.artefato.titulo}
Ação ${a.id} — ${a.nome}. Nível-alvo: ${romano[alvo]}.
RPPS: ${ug}
Ente federativo: ${ente}

ESTRUTURA OBRIGATÓRIA (siga exatamente esta ordem de seções/artigos, expandindo cada uma com texto real):
${esqueleto || TIPO_INSTRUCAO[a.artefato.tipo] || TIPO_INSTRUCAO.documento}

CRITÉRIO DE SUFICIÊNCIA — o documento deve satisfazer estes requisitos do Pró-Gestão até o Nível ${romano[alvo]} (NÃO reproduza nem parafraseie o texto abaixo; instancie o documento real que os cumpre):
${nivTxt}
${ctx}
INSTRUÇÕES DE FORMA:
- Gênero textual: ${TIPO_INSTRUCAO[a.artefato.tipo] || TIPO_INSTRUCAO.documento}
- Português formal do serviço público brasileiro. Texto INTEGRAL — não use placeholders genéricos como "descreva aqui".
- NÃO invente números, valores, nomes ou datas internas: onde depender de dado do RPPS, escreva [PREENCHER: descrição exata do que inserir].
- Cite a base normativa pertinente (Portaria MTP 1.467/2022, Lei 9.717/1998, Resolução CMN 5.272/2025, LC 95/1998 etc.) quando couber.
- Estruture em Markdown (títulos #/##/###, listas, tabelas | quando úteis).
- NÃO acrescente seções de "evidências a anexar" ou "passo a passo de implantação": o entregável é apenas o documento oficial.

Produza apenas o documento, sem comentários fora dele.`;
  }
  // content: string (texto) OU array de blocos (documentos + texto); ou use
  // opts.messages (conversa completa, p/ retomada de pause_turn).
  // opts: { max_tokens, output_config (JSON schema), tools (ex.: web_fetch), messages }
  // Retorna { texto, blocos, stop_reason } — blocos reconstruídos do SSE
  // permitem reenviar a resposta do assistente (retomada de server tools).
  async function chamarClaude(content, onDelta, opts) {
    opts = opts || {};
    const chave = (localStorage.getItem("pg_apikey") || "").trim();
    const body = {
      model: "claude-opus-4-8", max_tokens: opts.max_tokens || 12000, stream: true,
      thinking: { type: "adaptive" },
      messages: opts.messages || [{ role: "user", content: content }],
    };
    if (opts.output_config) body.output_config = opts.output_config;
    if (opts.tools) body.tools = opts.tools;
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": chave,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error("HTTP " + r.status + " — " + (await r.text()).slice(0, 300));
    const reader = r.body.getReader();
    const dec = new TextDecoder();
    let buf = "", texto = "", stop = null;
    const blocos = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const linha = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!linha.startsWith("data:")) continue;
        const d = linha.slice(5).trim();
        if (!d || d === "[DONE]") continue;
        let ev; try { ev = JSON.parse(d); } catch (e) { continue; }
        if (ev.type === "content_block_start") {
          blocos[ev.index] = ev.content_block ? JSON.parse(JSON.stringify(ev.content_block)) : {};
        } else if (ev.type === "content_block_delta" && ev.delta) {
          const b = blocos[ev.index] || (blocos[ev.index] = {});
          const dl = ev.delta;
          if (dl.type === "text_delta") { b.text = (b.text || "") + dl.text; texto += dl.text; if (onDelta) onDelta(texto); }
          else if (dl.type === "input_json_delta") b._pj = (b._pj || "") + (dl.partial_json || "");
          else if (dl.type === "thinking_delta") b.thinking = (b.thinking || "") + (dl.thinking || "");
          else if (dl.type === "signature_delta") b.signature = dl.signature;
        } else if (ev.type === "content_block_stop") {
          const b = blocos[ev.index];
          if (b && b._pj !== undefined) { try { b.input = JSON.parse(b._pj || "{}"); } catch (e) { b.input = {}; } delete b._pj; }
        } else if (ev.type === "message_delta" && ev.delta && ev.delta.stop_reason) {
          stop = ev.delta.stop_reason;
          if (stop === "refusal") throw new Error("A API recusou a solicitação.");
        }
      }
    }
    if (!texto && stop !== "pause_turn") throw new Error("Resposta vazia da API.");
    return { texto, blocos: blocos.filter(Boolean), stop_reason: stop };
  }
  async function gerarMinutaIA(id) {
    const chave = (localStorage.getItem("pg_apikey") || "").trim();
    if (!chave) {
      alert("Para gerar dentro do app, salve sua chave da Claude API no Painel (seção Ferramentas).\n\nAlternativa sem chave no navegador: gerar o kit completo em lote com gerador.py.");
      location.hash = "painel"; return;
    }
    const a = PG.acoes.find((x) => x.id === id);
    if (!a) return;
    const pv = $("#d-preview");
    const bIA = $("#d-ia");
    if (!pv || !bIA) return;
    bIA.disabled = true; bIA.textContent = "🤖 Gerando… (1 a 3 min)";
    pv.textContent = "Gerando a minuta completa com a Claude API…\n";
    try {
      const res = await chamarClaude(promptMinuta(a), (t) => { pv.textContent = t; pv.scrollTop = pv.scrollHeight; }, { max_tokens: 32000 });
      store.diag["_ia_md_" + id] = res.texto; salvar();
      toast("Minuta gerada — revise antes de aprovar.");
    } catch (e) {
      pv.textContent = "Falha ao gerar: " + (e && e.message ? e.message : e) +
        "\n\nAlternativa: python gerador.py --diagnostico diagnostico.json --acao " + id + " (não depende do navegador).";
      bIA.disabled = false; bIA.textContent = "🤖 Tentar novamente";
      return;
    }
    abrirDocumento(id);
    renderDossie(); renderPlano();
  }
  function nomeArquivo(id) {
    if (id === "_termo") return "termo-adesao-progestao.md";
    if (id === "_planotrab") return "plano-de-trabalho-progestao.md";
    return "artefato-" + id + ".md";
  }

  // ── Geradores de conteúdo ─────────────────────────────────────────────────────
  function cab() {
    const p = store.perfil;
    return `> **Ente:** ${p.enteNome || "[ENTE]"} — ${p.municipio || "[MUNICÍPIO]"}/${p.uf}\n` +
      `> **Unidade Gestora (RPPS):** ${p.rppsNome || "[RPPS]"}` + (p.rppsCnpj ? ` (CNPJ ${p.rppsCnpj})` : "") + `\n` +
      `> **Documento gerado pelo app Pró-Gestão RPPS (Manual v${PG.versao}).** Minuta editável — revisar antes de aprovar.\n`;
  }
  // Substitui os tokens [PREENCHER: …] de dados do ente/RPPS pelos valores do
  // perfil, quando preenchidos. Os demais [PREENCHER] permanecem para o usuário.
  function preencherPerfil(md) {
    const p = store.perfil || {};
    const respUG = p.respUG ? `${p.respUG}${p.respUGCargo ? " — " + p.respUGCargo : ""}` : "";
    const respEnte = p.respEnte ? `${p.respEnte}${p.respEnteCargo ? " — " + p.respEnteCargo : ""}` : "";
    const mapa = [
      ["[PREENCHER: nome do RPPS]", p.rppsNome],
      ["[PREENCHER: nome do ente]", p.enteNome],
      ["[PREENCHER: CNPJ do RPPS]", p.rppsCnpj],
      ["[PREENCHER: CNPJ do ente]", p.enteCnpj],
      ["[PREENCHER: município/UF]", (p.municipio && p.uf) ? `${p.municipio}/${p.uf}` : (p.municipio || "")],
      // Tokens presentes nos modelos/*.md que o perfil já resolve:
      ["[PREENCHER: nome e cargo do representante legal da Unidade Gestora]", respUG],
      ["[PREENCHER: nome e cargo do representante legal do ente]", respEnte],
      ["[PREENCHER: nome e cargo do presidente do Conselho Deliberativo]", p.presConselhoDelib],
      ["[PREENCHER: ano]", String(new Date().getFullYear())],
    ];
    let out = md;
    mapa.forEach(([tok, val]) => { if (val) out = out.split(tok).join(val); });
    return out;
  }
  function temModelo(id) { return !!(window.PG_MODELOS && window.PG_MODELOS[id]); }
  // Rótulo curto de um doc complementar (para o chip no Dossiê).
  function rotuloDocComp(docId) {
    if (docId === "ato-aprovacao") return "Ato de aprovação";
    const m = docId.match(/-([a-z\-]+)$/);
    const s = m ? m[1] : docId;
    const mapa = { "ata": "Ata", "ata-dpin": "Ata da DPIN", "regimento": "Regimento", "nomeacao": "Nomeação",
      "designacao": "Designação", "plano": "Plano", "termo": "Termo", "contingencia": "Contingência",
      "edital": "Edital", "planej": "Planej. estratégico", "equacionamento": "Equacionamento",
      "comissao": "Comissão de ética", "relatorio": "Relatório", "raci": "Matriz RACI",
      "declaracoes": "Declarações", "lei": "Minuta de lei", "levantamento": "Levantamento" };
    return mapa[s] || (s.charAt(0).toUpperCase() + s.slice(1));
  }
  // Título/tipo de um documento — ação primária, doc complementar (docsComp) ou especial.
  function docMeta(id) {
    const a = PG.acoes.find((x) => x.id === id);
    if (a) return { titulo: a.artefato.titulo, tipo: a.artefato.tipo };
    const c = (PG.docsComp || {})[id];
    if (c) return { titulo: c.titulo, tipo: c.tipo };
    if (id === "_termo") return { titulo: "Termo de Adesão" };
    if (id === "_planotrab") return { titulo: "Plano de Trabalho (documento)" };
    return { titulo: id };
  }
  function gerarArtefato(id) {
    if (id === "_termo") return gerarTermo();
    if (id === "_planotrab") return gerarPlanoTrabalhoDoc();
    if (temModelo(id)) return preencherPerfil(window.PG_MODELOS[id]); // ação OU doc complementar pronto
    const a = PG.acoes.find((x) => x.id === id);
    if (!a) return "";
    const t = a.artefato.tipo; // fallback: esqueleto-base p/ ações ainda sem template
    if (t === "processo") return gerProcesso(a);
    if (t === "politica") return gerPolitica(a);
    if (t === "lei") return gerLei(a);
    if (t === "checklist") return gerChecklist(a);
    return gerDocumento(a); // documento / controle
  }
  function niveisMd(a) {
    if (a.uniforme) return `**Regra uniforme (todos os níveis):** ${a.niveis.I}\n`;
    return NIVEIS.map((r) => `- **Nível ${r}:** ${a.niveis[r]}`).join("\n") + "\n";
  }
  // Converte o esqueleto concreto do documento (a.artefato.esqueleto) em seções
  // markdown com marcador [PREENCHER: …] — assim o modelo-base offline já mostra
  // a estrutura real do documento, não um placeholder genérico.
  function esqueletoMd(a) {
    const esq = (a.artefato && a.artefato.esqueleto) || "";
    if (!esq) return "";
    let out = "";
    esq.split("\n").forEach((l) => {
      l = l.trim();
      if (!l.startsWith("- ")) return; // ignora a linha "Documento: …"
      const corpo = l.slice(2).trim();
      const idx = corpo.indexOf(":");
      const temTitulo = idx > 0 && idx <= 70;
      const titulo = temTitulo ? corpo.slice(0, idx).trim() : corpo;
      const guia = temTitulo ? corpo.slice(idx + 1).trim() : corpo;
      out += `### ${titulo}\n_[PREENCHER: ${guia}]_\n\n`;
    });
    return out;
  }
  function gerDocumento(a) {
    const corpo = esqueletoMd(a) || "_[Descreva o conteúdo exigido pela ação, conforme o nível-alvo acima.]_\n\n";
    return `# ${a.artefato.titulo}\n### Ação ${a.id} — ${a.nome}\n\n${cab()}\n## Objetivo\n${a.resumo}\n\n` +
      `## Requisitos do Pró-Gestão por nível de aderência\n${niveisMd(a)}\n` +
      `## Situação atual\n- Nível atingido hoje: **${romano[nivelDe(a.id)]}**\n- Nível-alvo: **${romano[store.perfil.alvo||1]}**\n\n` +
      `---\n\n${corpo}## Aprovação\n${assinaturas()}\n`;
  }
  function gerProcesso(a) {
    const areas = a.id === "1.1" ? "mapeamento" : "manualização (POP)";
    return `# ${a.artefato.titulo}\n### Ação ${a.id} — ${a.nome}\n\n${cab()}\n` +
      `## Áreas exigidas por nível\n${niveisMd(a)}\n` +
      `## Modelo de ${areas} — por processo\nPreencher uma ficha por processo de cada área obrigatória (Anexo 7 do Manual):\n\n` +
      `### Ficha de processo\n| Campo | Preenchimento |\n|---|---|\n| Área (Anexo 7) |  |\n| Nome do processo |  |\n| Objetivo |  |\n| Entradas (insumos) |  |\n| Etapas / atividades (sequência) |  |\n| Responsáveis por etapa |  |\n| Saídas (produtos) |  |\n| Base legal / normativa |  |\n| Pontos críticos / riscos |  |\n| Indicadores |  |\n${a.id==="1.2"?"| Padrão de desempenho / prazo |  |\n| Controle de versão / revisão |  |\n":""}\n` +
      `## Áreas a cobrir (marque conforme o nível-alvo)\n- [ ] Benefícios\n- [ ] Arrecadação\n- [ ] Investimentos\n- [ ] Compensação Previdenciária\n- [ ] Atendimento\n- [ ] Financeira\n- [ ] +2 processos de áreas distintas (Administrativa/Atuarial/Jurídica/TI) — Nível IV\n`;
  }
  function gerPolitica(a) {
    const corpo = esqueletoMd(a) ||
      (`## Finalidade e abrangência\n_[PREENCHER: objetivo da política e a quem se aplica.]_\n\n` +
       `## Princípios e diretrizes\n_[PREENCHER: diretrizes gerais, base legal/normativa aplicável.]_\n\n` +
       `## Responsabilidades\n_[PREENCHER: áreas e responsáveis.]_\n\n` +
       `## Procedimentos\n_[PREENCHER: detalhamento operacional conforme o nível-alvo (${romano[store.perfil.alvo||1]}).]_\n\n`);
    return `# ${a.artefato.titulo}\n### Ação ${a.id} — ${a.nome}\n\n${cab()}\n` +
      `## Requisitos por nível\n${niveisMd(a)}\n---\n\n${corpo}` +
      `## Publicação e revisão\n- Publicação no site do RPPS: ${store.perfil.site || "[URL]"}\n- Periodicidade de revisão: _[PREENCHER: definir]_\n\n` +
      `## Aprovação\n${assinaturas()}\n`;
  }
  function gerLei(a) {
    const estrut = esqueletoMd(a);
    return `# MINUTA — ${a.artefato.titulo}\n### Ação ${a.id} — ${a.nome}\n\n${cab()}\n` +
      `> ⚠ Minuta de ato normativo. Adequar à técnica legislativa local e ao ordenamento do ente antes de encaminhar.\n\n` +
      `## Requisitos do Pró-Gestão a contemplar\n${niveisMd(a)}\n` +
      (estrut ? `## Estrutura a contemplar (converter em artigos)\n${estrut}` : "") + `---\n\n` +
      `**PROJETO DE LEI Nº ____/${new Date().getFullYear()}** (ou Decreto/Resolução, conforme o caso)\n\n` +
      `_Dispõe sobre ${a.nome.toLowerCase()} no âmbito do ${store.perfil.rppsNome || "RPPS"} do Município de ${store.perfil.municipio || "[MUNICÍPIO]"}/${store.perfil.uf}._\n\n` +
      `**Art. 1º** Esta norma disciplina ${a.nome.toLowerCase()}, observadas as diretrizes do Pró-Gestão RPPS (Manual v${PG.versao}) e a Portaria MTP nº 1.467/2022.\n\n` +
      `**Art. 2º** _[Composição / atribuições / requisitos — detalhar conforme o nível-alvo ${romano[store.perfil.alvo||1]}.]_\n\n` +
      `**Art. 3º** _[Mandato, recondução, quórum, periodicidade de reuniões, quando aplicável.]_\n\n` +
      `**Art. 4º** Esta norma entra em vigor na data de sua publicação.\n\n${assinaturas()}\n`;
  }
  function gerChecklist(a) {
    if (a.id === "2.8") return `# ${a.artefato.titulo}\n\n${cab()}\n` +
      PG.transparencia.map((t) => `- [${store.diag["_tr_" + t.k] ? "x" : " "}] ${t.k}) ${t.t}${store.diag["_trurl_" + t.k] ? " — " + store.diag["_trurl_" + t.k] : ""}`).join("\n") + "\n";
    return gerDocumento(a);
  }
  function assinaturas() {
    const p = store.perfil;
    return `\n${p.municipio || "[Município]"}/${p.uf}, ____ de __________ de ${new Date().getFullYear()}.\n\n` +
      `______________________________\n${p.respEnte || "[Responsável do ente]"} — ${p.respEnteCargo}\n\n` +
      `______________________________\n${p.respUG || "[Responsável da UG]"} — ${p.respUGCargo}\n`;
  }
  function gerarTermo() {
    const p = store.perfil;
    return `# Termo de Adesão ao Pró-Gestão RPPS (Anexo 2 — Manual v${PG.versao})\n\n` +
      `## Ente Federativo\n- Nome: ${p.enteNome || "[ENTE]"}\n- CNPJ: ${p.enteCnpj || "[CNPJ]"}\n- Município/UF: ${p.municipio || "[MUNICÍPIO]"}/${p.uf}\n- Responsável legal: ${p.respEnte || "[NOME]"} — ${p.respEnteCargo}\n\n` +
      `## Unidade Gestora do RPPS\n- Nome: ${p.rppsNome || "[RPPS]"}\n- CNPJ: ${p.rppsCnpj || "[CNPJ]"}\n- Responsável legal: ${p.respUG || "[NOME]"} — ${p.respUGCargo}\n\n` +
      `Os representantes legais acima resolvem aderir ao Programa de Certificação Institucional e Modernização da Gestão dos RPPS — Pró-Gestão RPPS (art. 236 da Portaria MTP nº 1.467/2022), comprometendo-se a adotar as providências para obtenção da certificação institucional no prazo de até 3 (três) anos.\n\n` +
      `> Após assinado, enviar à SRPC pelo Cadprev (Cadastros → Adesão ao Pró-Gestão → Anexar Termo de Adesão).\n${assinaturas()}`;
  }
  function gerarPlanoTrabalhoDoc() {
    const L = store.perfil.alvo || 1;
    const lac = lacunasPara(L);
    const p = store.perfil;
    let md = `# Plano de Trabalho — Pró-Gestão RPPS (Nível-alvo ${romano[L]})\n\n${cab()}\n` +
      `## Situação atual\n- Nível certificável hoje: **${nivelCertificavel() ? "Nível " + romano[nivelCertificavel()] : "Não certificável"}**\n- Ações no nível-alvo: **${lac.av.countGeL}/${lac.av.limiar}**\n- Ações essenciais pendentes: **${lac.av.essFalta.length}**\n\n` +
      `## Cronograma de ações pendentes\n| # | Ação | Dimensão | O que falta | Responsável | Prazo | Situação |\n|---|---|---|---|---|---|---|\n`;
    lac.pendentes.forEach((x, i) => {
      md += `| ${i + 1} | ${x.acao.id} ${x.acao.nome} | ${PG.dimensoes[x.acao.dim]} | ${x.req.replace(/\n/g, " ")} | ${store.diag["_r_" + x.acao.id] || ""} | ${store.diag["_p_" + x.acao.id] || ""} | ${store.diag["_s_" + x.acao.id] || "A iniciar"} |\n`;
    });
    if (!lac.pendentes.length) md += `| — | Nenhuma pendência | — | — | — | — | Concluído |\n`;
    md += `\n## Roteiro de implantação (item 2.3.1)\n${PG.roteiro.map((r, i) => `${i + 1}. ${r}`).join("\n")}\n`;
    return md;
  }

  // ── Render: Dossiê & Pré-auditoria ───────────────────────────────────────────
  // Cada evidência tem estado próprio no diag (`_ev_<id>_<n>`: "" pendente, "ok"
  // pronta, "na" não se aplica) — daí sai o Índice de Prontidão e o Relatório de
  // Pré-Auditoria (simula a análise documental que a certificadora fará).
  function renderDossie() {
    const el = $("#p-dossie"); if (!el) return;
    const L = store.perfil.alvo || 1;
    const pend = PG.acoes.filter((a) => nivelEfetivo(a.id) < L).length;
    const ip = indiceProntidao();
    const transpOk = PG.transparencia.filter((t) => store.diag["_tr_" + t.k]).length;
    const respondidas = PG.acoes.filter((a) => nivelEfetivo(a.id) > 0).length;
    if (respondidas === 0 && ip.prontas === 0) {
      el.innerHTML = `<div class="vazio-tela card">
        <div class="vazio-ico">${ico("pasta")}</div>
        <h2>Dossiê ainda vazio</h2>
        <p class="sub">O Dossiê nasce do diagnóstico: preencha as 24 ações e volte aqui para gerar os documentos,
        marcar evidências e anexar os arquivos que a certificadora vai pedir.</p>
        <div class="cta"><button class="btn primario" id="vz-piloto">🚀 Rodar o Piloto de Certificação</button>
        <button class="btn" id="vz-assist">🧭 Responder com o Assistente</button></div></div>`;
      $("#vz-piloto").onclick = abrirPiloto;
      $("#vz-assist").onclick = abrirAssistente;
      return;
    }
    el.innerHTML = `<div class="topo-aba"><h2>Dossiê, Documentos &amp; Pré-auditoria — Nível ${romano[L]}</h2>
      <p class="sub">Ação por ação: gere o <b>documento-entregável</b> (📄 na linha), marque cada evidência como <b>✔ pronta</b> / <b>N.A.</b> e <b>📎 anexe</b> o arquivo real. O índice abaixo mostra o quanto o RPPS está preparado. ${pend ? `<b>${pend}</b> ação(ões) ainda pendente(s) para o nível-alvo.` : "Todas as ações no nível — junte os anexos e agende a auditoria."}</p>
      <div class="prontidao"><span class="prontidao-num">${ip.pct}%</span>
        <div><b>Índice de Prontidão para Auditoria</b><br><small>${ip.prontas} de ${ip.total} evidências prontas (as N.A. não contam)</small>
        <div class="track"><i style="width:${ip.pct}%"></i></div></div></div>
      <div class="cta"><button class="btn primario" id="kit-tudo">${ico("kit")} Kit completo (Word, 1 clique)</button>
      <button class="btn" id="pasta-cert" title="Zip com uma pasta por ação: documento + evidências + anexos — o formato que a certificadora consome">${ico("pasta")} Pasta da Certificadora (.zip)</button>
      <button class="btn" id="preaud-doc">${ico("baixar")} Pré-Auditoria (Word)</button>
      <button class="btn" id="dossie-doc">${ico("baixar")} Dossiê (Word)</button>
      <button class="btn" id="portal-cli">${ico("globo")} Portal do cliente (HTML)</button>
      <button class="btn" id="doc-termo">${ico("doc")} Termo de Adesão</button></div></div>` +
      Object.entries(PG.dimensoes).map(([dk, dn]) => {
        const doDim = PG.acoes.filter((a) => a.dim === dk);
        return `<h3 class="dim">${dn}</h3><table class="tbl dossie-tbl"><thead><tr>
          <th>Ação</th><th>Atual</th><th>Status</th><th>Documento</th><th>Evidências a anexar</th></tr></thead><tbody>` +
          doDim.map((a) => {
            const at = nivelEfetivo(a.id), ok = at >= L;
            const disp = store.perfil.dispensaComite && a.id === "2.7";
            const linha28 = a.id === "2.8"
              ? `<tr class="tr-transp"><td colspan="5"><details class="transp-det"><summary><b>Rol de transparência do site (a-r)</b> — ${transpOk}/${PG.transparencia.length} publicados</summary>
                  <div class="check-lista">${PG.transparencia.map((t) => {
                    const u = store.diag["_trurl_" + t.k] || "";
                    return `<span class="check-item"><label class="tr-lbl"><input type="checkbox" data-tr="${t.k}" ${store.diag["_tr_"+t.k]?"checked":""}><span><b>${t.k})</b> ${t.t}</span></label>` +
                      (u ? `<a class="tr-go" href="${esc(u)}" target="_blank" rel="noopener" title="${esc(u)}">🔗</a>` : "") +
                      `<button class="linkbtn" data-trurl="${t.k}" title="${u ? "Editar" : "Informar"} a URL pública da evidência (o auditor confere pelo link)">✎</button></span>`;
                  }).join("")}</div>
                  ${store.diag["_site_rel"] ? `<button class="btn mini" id="transp-site-rel">⬇ Auditoria do site (IA) (.md)</button>` : ""}</details></td></tr>`
              : "";
            return `<tr class="${ok ? "" : "row-pend"}">
              <td><b>${a.id}</b> ${a.nome} ${PG.essenciais.includes(a.id) ? "⭐" : ""}${disp ? " <small>(dispensada)</small>" : ""}</td>
              <td>${romano[Math.min(at, 4)]}</td>
              <td><span class="tag ${ok ? "ok" : "pend"}">${ok ? "OK" : "pendente"}</span></td>
              <td>${disp ? "—" : (() => {
                const comps = (PG.docsPorAcao && PG.docsPorAcao[a.id]) || [];
                if (!comps.length) return `<button class="btn mini" data-art="${a.id}" title="${esc(a.artefato.titulo)}">📄 Documento ▸</button>`;
                return `<details class="doc-menu"><summary class="btn mini" title="Documento principal + ${comps.length} complementar(es)">📄 Documentos (${1 + comps.length}) ▾</summary>
                  <div class="doc-menu-lista">
                    <button class="btn mini" data-art="${a.id}">${esc(a.artefato.titulo)}</button>
                    ${comps.map((docId) => `<button class="btn mini" data-art="${docId}">＋ ${esc(rotuloDocComp(docId))}</button>`).join("")}
                  </div></details>`;
              })()}</td>
              <td><ul class="evid">${(PG.evidencias_auditoria[a.id] || []).map((e, i) => {
                const st = disp ? "na" : (store.diag[`_ev_${a.id}_${i}`] || "");
                const anexo = temAnexo(a.id, i);
                return `<li class="ev-${st || "pend"}"><button class="ev-btn" data-ev="${a.id}|${i}" ${disp ? "disabled" : ""}
                  title="Clique para alternar: pendente → pronta → não se aplica" aria-label="Evidência ${st === "ok" ? "pronta" : st === "na" ? "não se aplica" : "pendente"} — alternar estado">${st === "ok" ? "✔" : st === "na" ? "N.A." : "○"}</button>` +
                  `<button class="ev-clip ${anexo ? "tem" : ""}" data-clip="${a.id}|${i}" ${disp ? "disabled" : ""} title="${anexo ? "Ver/remover anexo" : "Anexar arquivo da evidência"}" aria-label="${anexo ? "Ver ou remover anexo" : "Anexar arquivo da evidência"}">📎</button>` +
                  `<span>${e}</span></li>`;
              }).join("")}</ul></td></tr>${linha28}`;
          }).join("") + `</tbody></table>`;
      }).join("");
    $$("[data-art]", el).forEach((b) => b.onclick = () => {
      const dm = b.closest(".doc-menu"); if (dm) dm.open = false;
      abrirDocumento(b.dataset.art);
    });
    $$("[data-ev]", el).forEach((b) => b.onclick = () => {
      const [id, i] = b.dataset.ev.split("|");
      const k = `_ev_${id}_${i}`;
      const atual = store.diag[k] || "";
      const prox = atual === "" ? "ok" : atual === "ok" ? "na" : "";
      if (prox) store.diag[k] = prox; else delete store.diag[k];
      salvar(); renderDossie(); renderPainel();
    });
    $$("[data-clip]", el).forEach((b) => b.onclick = () => {
      const [id, i] = b.dataset.clip.split("|");
      abrirAnexo(id, +i);
    });
    $$("[data-tr]", el).forEach((c) => c.onchange = () => { store.diag["_tr_" + c.dataset.tr] = c.checked; salvar(); renderDossie(); renderPainel(); });
    $$("[data-trurl]", el).forEach((b) => b.onclick = async () => {
      const k = b.dataset.trurl;
      const u = await dialogInput(`URL pública do item ${k}) do rol de transparência`, store.diag["_trurl_" + k] || "", "https://…");
      if (u === null) return;
      if (u.trim()) store.diag["_trurl_" + k] = u.trim(); else delete store.diag["_trurl_" + k];
      salvar(); renderDossie();
    });
    if ($("#transp-site-rel")) $("#transp-site-rel").onclick = () => baixar("auditoria-site-rpps.md", store.diag["_site_rel"] || "");
    $("#kit-tudo").onclick = () => baixarDoc("kit-certificacao-progestao", gerarKitMd(), "Kit de Certificação — Pró-Gestão RPPS");
    if ($("#pasta-cert")) $("#pasta-cert").onclick = exportarPastaCertificadora;
    $("#preaud-doc").onclick = () => baixarDoc("relatorio-pre-auditoria-progestao", gerarPreAuditoriaMd(), "Relatório de Pré-Auditoria — Pró-Gestão RPPS");
    $("#dossie-doc").onclick = () => baixarDoc("dossie-evidencias-progestao", gerarDossieMd(), "Dossiê de Evidências — Pró-Gestão RPPS");
    $("#portal-cli").onclick = exportarPortalCliente;
    $("#doc-termo").onclick = () => abrirDocumento("_termo");
  }
  function gerarDossieMd() {
    const L = store.perfil.alvo || 1;
    const p = store.perfil;
    let md = `# Dossiê de Evidências — Pró-Gestão RPPS (Nível-alvo ${romano[L]})\n\n` +
      `**RPPS:** ${p.rppsNome || "[RPPS]"} · **Ente:** ${p.enteNome || "[ENTE]"} — ${p.municipio || ""}/${p.uf}\n\n` +
      `| Ação | Dimensão | Atual | Status | Documento | Evidências a anexar |\n|---|---|---|---|---|---|\n`;
    PG.acoes.forEach((a) => {
      const at = nivelEfetivo(a.id);
      const evs = (PG.evidencias_auditoria[a.id] || []).map((e, i) => {
        const st = store.diag[`_ev_${a.id}_${i}`] || "";
        return (st === "ok" ? "[x] " : st === "na" ? "[N.A.] " : "[ ] ") + e;
      });
      md += `| ${a.id} ${a.nome}${PG.essenciais.includes(a.id) ? " ⭐" : ""} | ${PG.dimensoes[a.dim]} | ${romano[Math.min(at, 4)]} | ${at >= L ? "OK" : "PENDENTE"} | ${a.artefato.titulo} | ${evs.join("; ")} |\n`;
    });
    md += `\n## Rol de Transparência (ação 2.8)\n` +
      PG.transparencia.map((t) => `- [${store.diag["_tr_" + t.k] ? "x" : " "}] ${t.k}) ${t.t}${store.diag["_trurl_" + t.k] ? " — " + store.diag["_trurl_" + t.k] : ""}`).join("\n") + "\n";
    return md;
  }
  // Relatório de Pré-Auditoria: espelha a análise documental da certificadora —
  // por ação, nível declarado × alvo, evidências prontas/pendentes e o que falta.
  function gerarPreAuditoriaMd() {
    const L = store.perfil.alvo || 1;
    const p = store.perfil;
    const ip = indiceProntidao();
    const ass = lerLS("pg_assessoria", {}) || {};
    let md = capaAssessoria() + `# Relatório de Pré-Auditoria — Pró-Gestão RPPS\n\n` +
      `**RPPS:** ${p.rppsNome || "[RPPS]"} · **Ente:** ${p.enteNome || "[ENTE]"} — ${p.municipio || ""}/${p.uf}\n` +
      `**Nível-alvo:** ${romano[L]} · **Data:** ${new Date().toLocaleDateString("pt-BR")}` +
      (ass.nome ? `\n**Elaborado por:** ${ass.nome}${ass.contato ? " — " + ass.contato : ""}` : "") + "\n\n" +
      `**Índice de Prontidão para Auditoria: ${ip.pct}%** (${ip.prontas} de ${ip.total} evidências prontas; itens N.A. excluídos do cálculo)\n\n` +
      `Este relatório simula a análise documental que a entidade certificadora fará: para cada uma das 24 ações, ` +
      `o nível declarado no diagnóstico, a situação frente ao nível-alvo e o checklist de evidências que o auditor pedirá.\n\n`;
    Object.entries(PG.dimensoes).forEach(([dk, dn]) => {
      md += `## ${dn}\n\n`;
      PG.acoes.filter((a) => a.dim === dk).forEach((a) => {
        const at = nivelEfetivo(a.id);
        const disp = store.perfil.dispensaComite && a.id === "2.7";
        const evs = PG.evidencias_auditoria[a.id] || [];
        const pendN = disp ? 0 : evs.filter((e, i) => (store.diag[`_ev_${a.id}_${i}`] || "") === "").length;
        md += `### ${a.id} ${a.nome}${PG.essenciais.includes(a.id) ? " ⭐ (essencial)" : ""}\n\n`;
        if (disp) {
          md += `- Dispensada — Comitê de Investimentos não obrigatório (art. 280 da Portaria MTP 1.467/2022).\n\n`;
          return;
        }
        md += `- **Nível declarado:** ${romano[Math.min(at, 4)]} · **Situação p/ o alvo ${romano[L]}:** ${at >= L ? "OK" : "**PENDENTE**"}\n` +
          `- **Documento-entregável:** ${a.artefato.titulo}\n` +
          `- **Evidências** (${pendN ? `${pendN} pendente(s)` : "todas prontas ou N.A."}):\n` +
          evs.map((e, i) => {
            const st = store.diag[`_ev_${a.id}_${i}`] || "";
            return `  - ${st === "ok" ? "[x]" : st === "na" ? "[N.A.]" : "[ ]"} ${e}`;
          }).join("\n") + "\n\n";
      });
    });
    md += `---\n\n*Documento de trabalho da assessoria — não substitui a auditoria oficial da entidade certificadora. ` +
      `Confirme os requisitos vigentes no Manual do Pró-Gestão RPPS v4.1 e nas orientações da certificadora contratada.*\n`;
    return md;
  }

  // ── Exports ───────────────────────────────────────────────────────────────────
  function exportarPlanoMD() { baixar("plano-de-trabalho-progestao.md", gerarPlanoTrabalhoDoc()); }
  function exportarPlanoCSV() {
    const L = store.perfil.alvo || 1;
    const lac = lacunasPara(L);
    const linhas = [["Acao", "Nome", "Dimensao", "Falta", "Responsavel", "Prazo", "Situacao"]];
    lac.pendentes.forEach((x) => linhas.push([x.acao.id, x.acao.nome, PG.dimensoes[x.acao.dim],
      x.req.replace(/"/g, "'"), store.diag["_r_" + x.acao.id] || "", store.diag["_p_" + x.acao.id] || "", store.diag["_s_" + x.acao.id] || "A iniciar"]));
    const csv = "﻿" + linhas.map((l) => l.map((c) => `"${(c || "").toString().replace(/"/g, '""')}"`).join(";")).join("\r\n");
    baixar("tarefas-progestao.csv", csv, "text/csv");
  }
  function baixar(nome, conteudo, mime = "text/markdown") {
    const b = new Blob([conteudo], { type: mime + ";charset=utf-8" });
    const u = URL.createObjectURL(b), a = document.createElement("a");
    a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500);
  }
  // Markdown → HTML simplificado (para exportar em Word .doc sem bibliotecas)
  function mdParaHtml(md) {
    const inline = (s) => esc(s)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/\[PREENCHER[^\]]*\]/g, '<span style="color:#c00000;font-weight:bold">$&</span>');
    const linhas = md.split(/\r?\n/);
    let html = "", lista = null, tab = [];
    const fechaLista = () => { if (lista) { html += "</" + lista + ">"; lista = null; } };
    const fechaTab = () => {
      if (!tab.length) return;
      const rows = tab.filter((l) => !/^\s*\|[\s:\-|]+\|\s*$/.test(l));
      html += '<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse">';
      rows.forEach((l, ri) => {
        const cels = l.trim().replace(/^\||\|$/g, "").split("|");
        html += "<tr>" + cels.map((c) => `<t${ri ? "d" : "h"}>${inline(c.trim())}</t${ri ? "d" : "h"}>`).join("") + "</tr>";
      });
      html += "</table>"; tab = [];
    };
    for (const l of linhas) {
      if (l.trim().startsWith("|")) { fechaLista(); tab.push(l); continue; }
      fechaTab();
      const img = l.match(/^!\[[^\]]*\]\((.+)\)\s*$/);
      if (img) { fechaLista(); html += `<p><img src="${img[1]}" style="max-height:90px"></p>`; continue; }
      const h = l.match(/^(#{1,4})\s+(.*)$/);
      if (h) { fechaLista(); html += `<h${h[1].length}>${inline(h[2].replace(/\*\*/g, ""))}</h${h[1].length}>`; }
      else if (/^\s*[-*]\s+/.test(l)) { if (lista !== "ul") { fechaLista(); html += "<ul>"; lista = "ul"; } html += `<li>${inline(l.replace(/^\s*[-*]\s+/, ""))}</li>`; }
      else if (/^\s*\d+[.)]\s+/.test(l)) { if (lista !== "ol") { fechaLista(); html += "<ol>"; lista = "ol"; } html += `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`; }
      else if (l.trim().startsWith(">")) { fechaLista(); html += `<p style="color:#666;font-style:italic">${inline(l.replace(/^\s*>\s?/, ""))}</p>`; }
      else if (l.trim() === "---") { fechaLista(); html += "<hr>"; }
      else if (l.trim()) { fechaLista(); html += `<p>${inline(l.trim())}</p>`; }
      else fechaLista();
    }
    fechaLista(); fechaTab();
    return html;
  }
  // HTML do documento Word (.doc) — usado no download individual e na Pasta
  // da Certificadora (zip).
  function docHtml(md, titulo) {
    const ass = lerLS("pg_assessoria", {}) || {};
    return '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8">' +
      `<title>${esc(titulo || "Documento")}</title>` +
      "<style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt}h1,h2,h3,h4{font-family:Cambria,Georgia,serif}table{border-collapse:collapse}td,th{border:1pt solid #999;padding:4pt;font-size:10pt;vertical-align:top}th{background:#eee}</style></head><body>" +
      '<p style="color:#b5490a;font-size:9pt"><b>⚠ MINUTA GERADA PELO APP PRÓ-GESTÃO — revisar (inclusive juridicamente) e aprovar pelas instâncias competentes antes de uso oficial.</b></p>' +
      (ass.nome ? `<p style="color:#5d6675;font-size:9pt">Elaborado por ${esc(ass.nome)}${ass.contato ? " — " + esc(ass.contato) : ""}</p>` : "") +
      mdParaHtml(md) + "</body></html>";
  }
  function baixarDoc(nomeBase, md, titulo) {
    baixar(nomeBase + ".doc", docHtml(md, titulo || nomeBase), "application/msword");
  }
  // Toasts com fila (vários avisos seguidos não se atropelam) e tipo opcional.
  function toast(msg, tipo) {
    let box = $("#toasts"); if (!box) { box = document.createElement("div"); box.id = "toasts"; document.body.appendChild(box); }
    const t = document.createElement("div");
    t.className = "toast-item" + (tipo ? " toast-" + tipo : "");
    t.textContent = (tipo === "aviso" ? "⚠ " : tipo === "ok" ? "✓ " : "") + msg;
    box.appendChild(t);
    requestAnimationFrame(() => t.classList.add("show"));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 350); }, 2200);
    while (box.children.length > 3) box.firstChild.remove();
  }
  // Input em dialog (substitui o prompt() nativo) — devolve string ou null.
  function dialogInput(titulo, valor, placeholder) {
    return new Promise((res) => {
      const d = $("#dlg-input"); if (!d || !d.showModal) return res(prompt(titulo, valor || ""));
      $("#dlgi-tit").textContent = titulo;
      const inp = $("#dlgi-val"); inp.value = valor || ""; inp.placeholder = placeholder || "";
      let feito = false;
      const fim = (v) => { if (feito) return; feito = true; d.close(); res(v); };
      $("#dlgi-ok").onclick = () => fim(inp.value);
      $("#dlgi-cancel").onclick = () => fim(null);
      inp.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); fim(inp.value); } };
      d.oncancel = () => { if (!feito) { feito = true; res(null); } };
      d.showModal(); inp.focus(); inp.select();
    });
  }

  // ── Render: Agenda de conformidade recorrente ────────────────────────────────
  // Obrigações anuais do RPPS derivadas do nível (PG.obrigacoes) com status por
  // competência (`_ag_<ano>_<id>_<idx>`) — é o instrumento do serviço de
  // manutenção pós-certificação que a assessoria vende como recorrente.
  const COMPETENCIAS = {
    mensal: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
    trimestral: ["1º tri", "2º tri", "3º tri", "4º tri"],
    semestral: ["1º sem", "2º sem"],
    anual: ["Ano"],
  };
  let agendaAno = new Date().getFullYear();
  function obrigacoesDoNivel() {
    const N = +store.perfil.nivelObtido || store.perfil.alvo || 1;
    return { N, lista: PG.obrigacoes.filter((o) => o.per[N]) };
  }
  function renderAgenda() {
    const el = $("#p-agenda"); if (!el) return;
    const { N, lista } = obrigacoesDoNivel();
    // competência corrente (destaque "agora") — só quando o ano exibido é o atual
    const hoje = new Date();
    const idxAgora = (perKey) => {
      if (agendaAno !== hoje.getFullYear()) return -1;
      if (perKey === "mensal") return hoje.getMonth();
      if (perKey === "trimestral") return Math.floor(hoje.getMonth() / 3);
      if (perKey === "semestral") return hoje.getMonth() < 6 ? 0 : 1;
      return 0;
    };
    let feitas = 0, total = 0;
    const linhas = lista.map((o) => {
      const comps = COMPETENCIAS[o.per[N]] || ["Ano"];
      total += comps.length;
      let feitasLinha = 0;
      const iAgora = idxAgora(o.per[N]);
      const cels = comps.map((c, i) => {
        const k = `_ag_${agendaAno}_${o.id}_${i}`;
        const ok = !!store.diag[k];
        if (ok) { feitas++; feitasLinha++; }
        return `<button class="ag-cel ${ok ? "feito" : ""} ${i === iAgora ? "agora" : ""}" data-ag="${k}"
          title="${o.nome} — ${c}${i === iAgora ? " (competência atual)" : ""}">${ok ? "✔ " : ""}${c}</button>`;
      }).join("");
      return `<div class="ag-linha"><div class="ag-nome"><b>${o.nome}</b><small>${o.ref} · ${o.per[N]}</small></div>
        <div class="ag-cels">${cels}</div>
        <span class="ag-pct ${feitasLinha === comps.length ? "ok" : ""}">${feitasLinha}/${comps.length}</span></div>`;
    }).join("");
    const pct = total ? Math.round((feitas / total) * 100) : 0;
    el.innerHTML = `<div class="topo-aba"><h2>Agenda de conformidade — ${agendaAno}</h2>
      <p class="sub">Obrigações recorrentes do RPPS no <b>Nível ${romano[N]}</b> (${+store.perfil.nivelObtido ? "nível certificado" : "nível-alvo"}), por competência. Marque o que já foi cumprido — é o roteiro do acompanhamento pós-certificação que a assessoria entrega ao cliente.</p>
      <div class="cta">
        <button class="btn mini" id="ag-ant">◀ ${agendaAno - 1}</button>
        <span class="ag-prog"><b>${feitas}/${total}</b> competências cumpridas (${pct}%)</span>
        <button class="btn mini" id="ag-prox">${agendaAno + 1} ▶</button>
        <button class="btn" id="ag-md">${ico("baixar")} Agenda (.md)</button>
        <button class="btn" id="ag-csv">${ico("baixar")} Agenda (.csv)</button>
      </div></div>
      <div class="agenda card">${linhas || "<p class='sub'>Nenhuma obrigação cadastrada para este nível.</p>"}</div>
      <p class="sub">⚠ Periodicidades derivadas do Manual v4.1 e das normas correlatas — confirme os prazos oficiais vigentes (Cadprev, SPREV e certificadora) antes de usar como calendário legal.</p>`;
    $$("[data-ag]", el).forEach((b) => b.onclick = () => {
      const k = b.dataset.ag;
      if (store.diag[k]) delete store.diag[k]; else store.diag[k] = true;
      salvar(); renderAgenda();
    });
    $("#ag-ant").onclick = () => { agendaAno--; renderAgenda(); };
    $("#ag-prox").onclick = () => { agendaAno++; renderAgenda(); };
    $("#ag-md").onclick = () => baixar(`agenda-conformidade-${agendaAno}.md`, gerarAgendaMd(N));
    $("#ag-csv").onclick = () => exportarAgendaCSV(N);
  }
  function gerarAgendaMd(N) {
    const p = store.perfil;
    const lista = PG.obrigacoes.filter((o) => o.per[N]);
    let md = `# Agenda de Conformidade ${agendaAno} — Pró-Gestão RPPS (Nível ${romano[N]})\n\n` +
      `**RPPS:** ${p.rppsNome || "[RPPS]"} · **Ente:** ${p.enteNome || "[ENTE]"} — ${p.municipio || ""}/${p.uf}\n\n` +
      `| Obrigação | Referência | Periodicidade | Competências |\n|---|---|---|---|\n`;
    lista.forEach((o) => {
      const comps = COMPETENCIAS[o.per[N]] || ["Ano"];
      const marcas = comps.map((c, i) => `${store.diag[`_ag_${agendaAno}_${o.id}_${i}`] ? "[x]" : "[ ]"} ${c}`).join(" · ");
      md += `| ${o.nome} | ${o.ref} | ${o.per[N]} | ${marcas} |\n`;
    });
    md += `\n> Confirme os prazos oficiais vigentes (Cadprev, SPREV e certificadora) — este calendário é um roteiro de trabalho da assessoria.\n`;
    return md;
  }
  function exportarAgendaCSV(N) {
    const lista = PG.obrigacoes.filter((o) => o.per[N]);
    const linhas = [["Obrigacao", "Referencia", "Periodicidade", "Competencia", "Status"]];
    lista.forEach((o) => {
      (COMPETENCIAS[o.per[N]] || ["Ano"]).forEach((c, i) => {
        linhas.push([o.nome, o.ref, o.per[N], `${c}/${agendaAno}`,
          store.diag[`_ag_${agendaAno}_${o.id}_${i}`] ? "Cumprida" : "Pendente"]);
      });
    });
    const csv = "﻿" + linhas.map((l) => l.map((c) => `"${(c || "").toString().replace(/"/g, '""')}"`).join(";")).join("\r\n");
    baixar(`agenda-conformidade-${agendaAno}.csv`, csv, "text/csv");
  }

  // ── White-label: capa/cabeçalho da assessoria nos documentos ──────────────────
  function capaAssessoria() {
    const a = lerLS("pg_assessoria", {}) || {};
    if (!a.nome && !a.logo) return "";
    let s = "";
    if (a.logo) s += `![logo](${a.logo})\n\n`;
    if (a.nome) s += `**${a.nome}**${a.contato ? " · " + a.contato : ""}\n\n`;
    return s + "---\n\n";
  }

  // ── Fase C: Kit completo (todos os entregáveis pendentes, 1 clique) ───────────
  function gerarKitMd(soPendentes = true) {
    const L = store.perfil.alvo || 1;
    const partes = [capaAssessoria() + gerarTermo(), gerarPlanoTrabalhoDoc(), gerarDossieMd()];
    PG.acoes.filter((a) => !(store.perfil.dispensaComite && a.id === "2.7"))
      .filter((a) => !soPendentes || nivelEfetivo(a.id) < L)
      .forEach((a) => {
        partes.push(preencherPerfil(store.diag["_ia_md_" + a.id] || gerarArtefato(a.id)));
        (PG.docsPorAcao && PG.docsPorAcao[a.id] || []).forEach((docId) => {
          if (temModelo(docId)) partes.push(preencherPerfil(gerarArtefato(docId)));
        });
      });
    return partes.join("\n\n---\n\n");
  }

  // ── Fase C: Proposta comercial de serviço (determinística) ────────────────────
  const ESFORCO_TIPO = { lei: 3, politica: 3, processo: 5, controle: 2, documento: 2, checklist: 1 };
  function gerarPropostaMd() {
    const p = store.perfil;
    const L = store.perfil.alvo || 1;
    const lac = lacunasPara(L);
    const ass = lerLS("pg_assessoria", {}) || {};
    const nc = nivelCertificavel();
    let horas = 0;
    lac.pendentes.forEach((x) => { horas += (ESFORCO_TIPO[x.acao.artefato.tipo] || 2); });
    const semanas = Math.max(4, Math.ceil(horas / 4));
    let md = capaAssessoria() +
      `# Proposta de Serviço — Certificação Pró-Gestão RPPS\n\n` +
      `**Cliente (RPPS):** ${p.rppsNome || "[RPPS]"} · **Ente:** ${p.enteNome || "[ENTE]"} — ${p.municipio || ""}/${p.uf}\n` +
      `**Data:** ${new Date().toLocaleDateString("pt-BR")}` + (ass.nome ? ` · **Proponente:** ${ass.nome}` : "") + `\n\n` +
      `## 1. Objeto\nAssessoria técnica para a **certificação institucional no Pró-Gestão RPPS** (Manual v${PG.versao}), ` +
      `com foco no **Nível ${romano[L]}**. Situação atual: ${nc ? "Nível " + romano[nc] : "não certificável"} — ` +
      `**${lac.pendentes.length}** ação(ões) a implementar${lac.av.essFalta.length ? ` (${lac.av.essFalta.length} essenciais)` : ""}.\n\n` +
      `## 2. Escopo — ações a implementar\n| # | Ação | Dimensão | Entregável | Esforço rel. |\n|---|---|---|---|---|\n`;
    lac.pendentes.forEach((x, i) => {
      md += `| ${i + 1} | ${x.acao.id} ${x.acao.nome}${PG.essenciais.includes(x.acao.id) ? " ⭐" : ""} | ${PG.dimensoes[x.acao.dim]} | ${x.acao.artefato.titulo} | ${ESFORCO_TIPO[x.acao.artefato.tipo] || 2} |\n`;
    });
    if (!lac.pendentes.length) md += `| — | Nenhuma pendência — RPPS já reúne as condições do nível | | | |\n`;
    md += `\n## 3. Metodologia\n1. Diagnóstico e validação do enquadramento (visita técnica / remoto).\n` +
      `2. Elaboração das minutas e documentos-base de cada ação (entregues prontos para adequação e assinatura).\n` +
      `3. Montagem do Dossiê de Evidências e Relatório de Pré-Auditoria.\n` +
      `4. Acompanhamento até a auditoria da entidade certificadora e plano de manutenção (supervisão anual / renovação trienal).\n\n` +
      `## 4. Prazo estimado\nEsforço relativo total: **${horas} pontos** · prazo sugerido: **${semanas} semanas** ` +
      `(estimativa — ajustar ao ritmo de aprovação interna do RPPS).\n\n` +
      `## 5. Investimento\n- Honorários: **[PREENCHER: valor / condições]**\n- Forma de contratação: **[PREENCHER: contrato / dispensa / inexigibilidade — art. 74/75 da Lei 14.133/2021]**\n- Vigência: **[PREENCHER]**\n\n` +
      `> Proposta gerada a partir do diagnóstico Pró-Gestão RPPS. Valores e condições comerciais a preencher pela assessoria.\n`;
    return md;
  }

  // ── Fase D: estimativa automática de prazos no Plano ──────────────────────────
  // Núcleo da estimativa — preenche apenas `_p_` vazios das pendências do alvo
  // (opcionalmente restrito a idsFiltro). Sem confirm/toast/render: reutilizado
  // pelo aceite de sugestões e pelo Piloto. Retorna o nº de prazos preenchidos.
  // Modelo: trilhas PARALELAS por dimensão (CI/GC/EP andam juntas no RPPS);
  // dentro de cada trilha, ações que dependem de LEI do ente entram primeiro e
  // com fator maior (trâmite legislativo — a NC típica em auditoria real).
  function estimarPrazosCore(idsFiltro) {
    const L = store.perfil.alvo || 1;
    const lac = lacunasPara(L);
    if (!lac.pendentes.length) return 0;
    const base = new Date(); base.setHours(0, 0, 0, 0);
    const ehLei = (x) => x.acao.artefato.tipo === "lei" || x.acao.id === "2.15";
    let n = 0;
    Object.keys(PG.dimensoes).forEach((D) => {
      let acc = 0;
      lac.pendentes.filter((x) => x.acao.dim === D)
        .sort((a, b) => (ehLei(b) ? 1 : 0) - (ehLei(a) ? 1 : 0))
        .forEach((x) => {
          acc += (ESFORCO_TIPO[x.acao.artefato.tipo] || 2) * (ehLei(x) ? 7 : 3); // dias/ponto
          const k = "_p_" + x.acao.id;
          if (store.diag[k]) return;
          if (idsFiltro && idsFiltro.indexOf(x.acao.id) < 0) return;
          const d = new Date(base); d.setDate(d.getDate() + acc);
          store.diag[k] = d.toISOString().slice(0, 10); n++;
        });
    });
    if (n) salvar();
    return n;
  }
  function estimarPrazos() {
    const lac = lacunasPara(store.perfil.alvo || 1);
    if (!lac.pendentes.length) { toast("Sem pendências para estimar."); return; }
    if (!confirm("Preencher prazos vazios com uma estimativa (mais esforço = mais tarde)? Prazos já preenchidos serão mantidos.")) return;
    estimarPrazosCore(null);
    renderPlano(); toast("Prazos estimados nas tarefas sem data.");
  }

  // ── Fase D: cofre de evidências (anexos reais em IndexedDB) ───────────────────
  let _idb = null;
  function idb() {
    if (_idb) return _idb;
    _idb = new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error("IndexedDB indisponível"));
      const req = indexedDB.open("pg_anexos", 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("f")) req.result.createObjectStore("f"); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return _idb;
  }
  function anexoKey(id, i) { return `${ATIVO}|${id}|${i}`; }
  function temAnexo(id, i) { return !!store.diag[`_anx_${id}_${i}`]; }
  async function idbPut(k, v) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction("f", "readwrite"); t.objectStore("f").put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
  async function idbGet(k) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction("f", "readonly"); const r = t.objectStore("f").get(k); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function idbDel(k) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction("f", "readwrite"); t.objectStore("f").delete(k); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
  function abrirAnexo(id, i) {
    const meta = store.diag[`_anx_${id}_${i}`];
    const k = anexoKey(id, i);
    if (meta) {
      const body = `<p class="sub">Evidência da ação <b>${id}</b>. Arquivo anexado: <b>${esc(meta.nome)}</b> (${Math.round((meta.tam || 0) / 1024)} KB).</p>
        <div class="cta"><button class="btn primario" id="anx-baixar">⬇ Baixar arquivo</button>
        <button class="btn" id="anx-trocar">Substituir</button>
        <button class="btn" id="anx-remover">Remover anexo</button></div>`;
      abrirDrawer("Anexo da evidência", body);
      $("#anx-baixar").onclick = async () => {
        try { const blob = await idbGet(k); if (!blob) return toast("Anexo não encontrado."); const u = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = u; a.download = meta.nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500); }
        catch (e) { toast("Falha ao abrir anexo."); }
      };
      $("#anx-trocar").onclick = () => pedirAnexo(id, i);
      $("#anx-remover").onclick = async () => { try { await idbDel(k); } catch (e) {} delete store.diag[`_anx_${id}_${i}`]; if ((store.diag[`_ev_${id}_${i}`] || "") === "ok") { /* mantém */ } salvar(); fecharDrawer(); renderDossie(); toast("Anexo removido."); };
    } else {
      pedirAnexo(id, i);
    }
  }
  function pedirAnexo(id, i) {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = ".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.txt,.md";
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      if (f.size > 15 * 1024 * 1024) return alert("Arquivo acima de 15 MB — anexe uma versão menor.");
      try {
        await idbPut(anexoKey(id, i), f);
        store.diag[`_anx_${id}_${i}`] = { nome: f.name, tam: f.size };
        if (!store.diag[`_ev_${id}_${i}`]) store.diag[`_ev_${id}_${i}`] = "ok"; // anexou = pronta
        salvar(); fecharDrawer(); renderDossie(); renderPainel(); toast("Anexo salvo neste navegador.");
      } catch (e) { alert("Não foi possível salvar o anexo (IndexedDB indisponível): " + (e && e.message || e)); }
    };
    inp.click();
  }

  // ── Fase E: portal do cliente (HTML autocontido, read-only) ───────────────────
  // Herda a linguagem visual do app (tokens, gauge, anel) — é a peça que o RPPS
  // vê; cartão de visitas da assessoria.
  function exportarPortalCliente() {
    const p = store.perfil;
    const nc = nivelCertificavel();
    const L = p.alvo || 1;
    const lac = lacunasPara(L);
    const ip = indiceProntidao();
    const transpOk = PG.transparencia.filter((t) => store.diag["_tr_" + t.k]).length;
    const ass = lerLS("pg_assessoria", {}) || {};
    const sitCor = { "Concluído": "ok", "Em andamento": "and" };
    const linhasPend = lac.pendentes.map((x) => {
      const s = store.diag["_s_" + x.acao.id] || "A iniciar";
      return `<tr><td><b>${x.acao.id}</b></td><td>${esc(x.acao.nome)}</td><td>${PG.dimensoes[x.acao.dim]}</td><td><span class="sit sit-${sitCor[s] || "ini"}">${esc(s)}</span></td></tr>`;
    }).join("");
    const html = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Acompanhamento Pró-Gestão — ${esc(p.rppsNome || "RPPS")}</title>
<style>
:root{--navy:#0c1b30;--gold:#c9a84c;--paper:#f4f1e9;--paper-2:#ebe6da;--card:#fffdf8;--ink:#0c1626;--muted:#5d6675;--line:#e2dccd;--ok:#1c7a4a}
body{font-family:system-ui,"Segoe UI",Arial,sans-serif;max-width:940px;margin:0 auto;padding:0 16px 40px;color:var(--ink);background:var(--paper)}
h1,h2,h3{font-family:Cambria,Georgia,serif}
.topo{background:var(--navy);color:#fff;margin:0 -16px;padding:22px 24px;border-bottom:3px solid var(--gold)}
.topo h1{margin:0;font-size:1.4rem}.topo small{color:#b9c2d0}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 20px;margin:14px 0;box-shadow:0 1px 2px rgb(6 14 26/.05),0 2px 8px rgb(6 14 26/.05)}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:14px 0}
@media(max-width:640px){.kpis{grid-template-columns:1fr}}
.kpi{display:flex;align-items:center;gap:12px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.kpi b{display:block;font-size:.86rem}.kpi small{color:var(--muted);font-size:.76rem}
.kpi-gauge{width:86px}.kpi-anel{width:58px;color:var(--gold)}
.kpi-gauge-txt{font-size:32px;font-weight:800;fill:var(--ink);font-family:Cambria,Georgia,serif}
.kpi-anel-txt{font-size:15px;font-weight:700;fill:var(--ink)}
.n1{color:#1e40af}.n2{color:#0f766e}.n3{color:#92600a}.n4{color:#6b21a8}.n0{color:var(--muted)}
table{border-collapse:collapse;width:100%}td,th{border:1px solid var(--line);padding:7px 9px;text-align:left;font-size:.9rem}th{background:var(--paper-2)}
.sit{border-radius:999px;padding:2px 10px;font-size:.78rem;font-weight:600;background:var(--paper-2);color:var(--muted)}
.sit-and{background:#fef3d6;color:#92600a}.sit-ok{background:#e0f7ee;color:var(--ok)}
small{color:var(--muted)}
</style></head>
<body>
<div class="topo"><h1>Acompanhamento da Certificação Pró-Gestão RPPS</h1>
<small>${esc(p.rppsNome || "[RPPS]")} — ${esc(p.enteNome || "")} · ${esc(p.municipio || "")}/${esc(p.uf || "")}
· gerado em ${new Date().toLocaleDateString("pt-BR")}${ass.nome ? " por " + esc(ass.nome) : ""}${ass.contato ? " · " + esc(ass.contato) : ""}</small></div>
<div class="kpis">
  <div class="kpi n${nc}">${svgGauge(nc)}<div><b>Nível certificável hoje</b><small>${nc ? "Nível " + romano[nc] : "ainda não certificável"} · alvo: Nível ${romano[L]}</small></div></div>
  <div class="kpi">${svgAnel(ip.pct)}<div><b>Prontidão p/ auditoria</b><small>${ip.prontas} de ${ip.total} evidências prontas</small></div></div>
  <div class="kpi"><div style="font-family:Cambria,Georgia,serif;font-size:1.9rem;font-weight:800">${transpOk}<small style="font-size:.95rem">/${PG.transparencia.length}</small></div><div><b>Transparência</b><small>itens do rol no site</small></div></div>
</div>
<div class="card"><h3>Ações pendentes para o Nível ${romano[L]} (${lac.pendentes.length})</h3>
<table><tr><th>Ação</th><th>Nome</th><th>Dimensão</th><th>Situação</th></tr>${linhasPend || '<tr><td colspan="4">Nenhuma pendência 🎉 — o RPPS reúne as condições do nível-alvo.</td></tr>'}</table></div>
<p><small>Documento de acompanhamento somente leitura. Diagnóstico autodeclarado — sujeito à validação da entidade certificadora. Base: Manual do Pró-Gestão RPPS v${PG.versao}.</small></p>
</body></html>`;
    baixar(`portal-${(p.rppsNome || "rpps").toLowerCase().replace(/\W+/g, "-")}.html`, html, "text/html");
    toast("Portal do cliente gerado — envie o HTML ao RPPS.", "ok");
  }

  // ── Pasta da Certificadora: .zip com uma pasta por ação (documento + docs
  // complementares + evidencias.md + anexos reais do cofre) — o formato exato
  // que a certificadora consome via nuvem (validação contra auditoria real).
  // ZIP método STORE (sem compressão), em JS puro: Explorer e nuvens leem nativo.
  const _crcTab = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = _crcTab[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  // entradas: [{nome, dados: Uint8Array}] — nomes em UTF-8 (bit 11 do flag)
  function zipStore(entradas) {
    const enc = new TextEncoder();
    const u16 = (v) => new Uint8Array([v & 255, (v >> 8) & 255]);
    const u32 = (v) => new Uint8Array([v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]);
    const agora = new Date();
    const dosTime = ((agora.getHours() << 11) | (agora.getMinutes() << 5) | (agora.getSeconds() >> 1)) & 0xFFFF;
    const dosDate = (((agora.getFullYear() - 1980) << 9) | ((agora.getMonth() + 1) << 5) | agora.getDate()) & 0xFFFF;
    const partes = [], centrais = [];
    let offset = 0;
    const tamanho = (arr) => arr.reduce((s, a) => s + a.length, 0);
    entradas.forEach((e) => {
      const nome = enc.encode(e.nome);
      const crc = crc32(e.dados);
      const cab = [u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate),
        u32(crc), u32(e.dados.length), u32(e.dados.length), u16(nome.length), u16(0)];
      partes.push(...cab, nome, e.dados);
      centrais.push({ nome, crc, tam: e.dados.length, offset });
      offset += tamanho(cab) + nome.length + e.dados.length;
    });
    const iniCentral = offset;
    centrais.forEach((c) => {
      const cab = [u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate),
        u32(c.crc), u32(c.tam), u32(c.tam), u16(c.nome.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(c.offset)];
      partes.push(...cab, c.nome);
      offset += tamanho(cab) + c.nome.length;
    });
    partes.push(u32(0x06054b50), u16(0), u16(0), u16(centrais.length), u16(centrais.length), u32(offset - iniCentral), u32(iniCentral), u16(0));
    return new Blob(partes, { type: "application/zip" });
  }
  const slugArq = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\w]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
  async function exportarPastaCertificadora() {
    const enc = new TextEncoder();
    const md2doc = (md, titulo) => enc.encode(docHtml(md, titulo));
    try {
      toast("Montando a Pasta da Certificadora…");
      const entradas = [
        { nome: "00-DOSSIE-EVIDENCIAS.doc", dados: md2doc(gerarDossieMd(), "Dossiê de Evidências") },
        { nome: "00-PRE-AUDITORIA.doc", dados: md2doc(gerarPreAuditoriaMd(), "Relatório de Pré-Auditoria") },
        { nome: "00-PLANO-DE-TRABALHO.doc", dados: md2doc(gerarPlanoTrabalhoDoc(), "Plano de Trabalho") },
        { nome: "00-RELATORIO-EXECUTIVO.doc", dados: md2doc(gerarRelatorioExec(), "Relatório Executivo") },
        { nome: "00-TERMO-DE-ADESAO.doc", dados: md2doc(preencherPerfil(gerarTermo()), "Termo de Adesão") },
      ];
      let n = 0;
      for (const a of PG.acoes) {
        if (store.perfil.dispensaComite && a.id === "2.7") continue;
        n++;
        const pasta = `${String(n).padStart(2, "0")}-${a.id}-${slugArq(a.nome)}/`;
        const md = preencherPerfil(store.diag["_ia_md_" + a.id] || gerarArtefato(a.id));
        entradas.push({ nome: pasta + "documento-" + slugArq(a.artefato.titulo) + ".doc", dados: md2doc(md, a.artefato.titulo) });
        (PG.docsPorAcao && PG.docsPorAcao[a.id] || []).forEach((docId) => {
          if (temModelo(docId)) entradas.push({ nome: pasta + slugArq(docId) + ".doc", dados: md2doc(preencherPerfil(gerarArtefato(docId)), docMeta(docId).titulo) });
        });
        const evsLista = PG.evidencias_auditoria[a.id] || [];
        const j = store.diag["_j_" + a.id];
        let evMd = `# ${a.id} ${a.nome} — evidências\n\n` + evsLista.map((e, i) => {
          const st = store.diag[`_ev_${a.id}_${i}`] || "";
          return `- ${st === "ok" ? "[x]" : st === "na" ? "[N.A.]" : "[ ]"} ${e}`;
        }).join("\n") + "\n";
        if (j && j.evidencias && j.evidencias.length) evMd += `\n## Evidências apontadas na análise\n` + j.evidencias.map((e) => `- ${e}`).join("\n") + "\n";
        if (a.id === "2.8") evMd += `\n## Rol de transparência (URLs de evidência)\n` + PG.transparencia.map((t) =>
          `- [${store.diag["_tr_" + t.k] ? "x" : " "}] ${t.k}) ${t.t}${store.diag["_trurl_" + t.k] ? " — " + store.diag["_trurl_" + t.k] : ""}`).join("\n") + "\n";
        entradas.push({ nome: pasta + "evidencias.md", dados: enc.encode(evMd) });
        for (let i = 0; i < evsLista.length; i++) {
          const meta = store.diag[`_anx_${a.id}_${i}`];
          if (!meta) continue;
          try {
            const blob = await idbGet(anexoKey(a.id, i));
            if (blob) entradas.push({ nome: pasta + "anexos/" + String(i + 1).padStart(2, "0") + "-" + (meta.nome || "anexo").replace(/[\\/:*?"<>|]+/g, "_"),
              dados: new Uint8Array(await blob.arrayBuffer()) });
          } catch (e) { /* anexo indisponível — segue sem ele */ }
        }
      }
      const blob = zipStore(entradas);
      const u = URL.createObjectURL(blob), aEl = document.createElement("a");
      aEl.href = u; aEl.download = `pasta-certificadora-${slugArq(store.perfil.rppsNome || "rpps") || "rpps"}.zip`; aEl.click();
      setTimeout(() => URL.revokeObjectURL(u), 3000);
      toast(`Pasta da Certificadora gerada — ${entradas.length} arquivo(s) em ${n} pastas de ação.`);
    } catch (e) {
      alert("Falha ao montar a Pasta da Certificadora: " + (e && e.message ? e.message : e));
    }
  }

  // ── Piloto de Certificação: fluxo único guiado (site + PDFs → RPPS pronto) ───
  // Encadeia auditoria do site → análise → revisão (_sug_) → prazos → resumo.
  // Princípio mantido: a IA só SUGERE; nada entra no diagnóstico sem aceite.
  let pil = null;
  const PIL_ETAPAS = ["Entrada", "Site", "Análise", "Revisão", "Resumo"];
  function temSugPendentes() {
    return !!store.diag["_sug_perfil"] || PG.acoes.some((a) => store.diag["_sug_" + a.id]);
  }
  function abrirPiloto() {
    pil = { etapa: temSugPendentes() ? 4 : 1, url: analiseDocs.siteUrl || store.perfil.site || "",
      rodando: false, erro: "", semIA: !(localStorage.getItem("pg_apikey") || "").trim(), prazosNovos: 0 };
    if (!$("#piloto")) document.body.insertAdjacentHTML("beforeend", '<div class="wiz-overlay" id="piloto"></div>');
    renderPiloto();
    if (pil.etapa === 4) toast("Há sugestões pendentes de revisão — retomando o Piloto na revisão.");
  }
  function fecharPiloto() {
    const o = $("#piloto"); if (o) o.remove();
    pil = null;
    renderTudo(); renderClientes();
  }
  function pilStatus(t) { const s = $("#pil-status"); if (s) s.textContent = t; }
  async function pilRodarSite() {
    pil.etapa = 2; pil.erro = "";
    if (pil.semIA || !pil.url) return pilRodarAnalise();
    pil.rodando = true; renderPiloto();
    try {
      await auditarSiteCore(pil.url, pilStatus);
      if (!pil) return; // overlay fechado no meio
      pil.rodando = false;
      pilRodarAnalise();
    } catch (e) {
      if (!pil) return;
      pil.rodando = false;
      pil.erro = "Falha na auditoria do site: " + (e && e.message ? e.message : e);
      renderPiloto();
    }
  }
  async function pilRodarAnalise() {
    pil.etapa = 3; pil.erro = "";
    const temMaterial = analiseDocs.arquivos.length || analiseDocs.catalogo || (analiseDocs.siteTxt || "").trim() || store.diag["_site_rel"];
    if (pil.semIA || !temMaterial) { pil.etapa = 4; return renderPiloto(); }
    pil.rodando = true; renderPiloto();
    try {
      const obj = await analisarCore(pilStatus);
      if (!pil) return;
      aplicarAnalise(obj);
      analiseDocs.arquivos = []; // libera memória
      pil.rodando = false; pil.etapa = 4;
      renderPiloto();
      renderDiagnostico(); renderPainel();
    } catch (e) {
      if (!pil) return;
      pil.rodando = false;
      pil.erro = "Falha na análise: " + (e && e.message ? e.message : e);
      renderPiloto();
    }
  }
  function renderPiloto() {
    const o = $("#piloto"); if (!pil || !o) return;
    const chave = !pil.semIA;
    const arqs = analiseDocs.arquivos;
    const temMaterial = arqs.length || analiseDocs.catalogo || (analiseDocs.siteTxt || "").trim() || store.diag["_site_rel"];
    let corpo = "";
    if (pil.etapa === 1) {
      corpo = `<p class="sub">Cole o site do RPPS e arraste os PDFs institucionais (leis, portarias, políticas, atas, relatórios).
        O Piloto lê tudo e devolve: diagnóstico e perfil como <b>sugestões</b> (nada entra sem o seu aceite),
        transparência com URLs de evidência, plano com prazos e o kit de documentos.</p>
        <label>Site do RPPS<input type="url" id="pil-url" value="${esc(pil.url)}" placeholder="https://iprev.municipio.uf.gov.br"></label>
        <p><label class="btn import-lbl">📎 Adicionar documentos<input type="file" id="pil-docs" accept=".pdf,.png,.jpg,.jpeg,.txt,.md,.json" multiple hidden></label>
          <span class="sub">${arqs.length ? `${arqs.length} arquivo(s): ` + arqs.map((f) => esc(f.nome)).join(", ") : "nenhum arquivo ainda"}${analiseDocs.catalogo ? " · 📋 catálogo do site carregado" : ""}${store.diag["_site_rel"] ? " · ✅ auditoria de site anterior disponível" : ""}</span></p>
        ${chave ? "" : `<div class="pil-aviso">🔑 Sem chave de API neste navegador — o Piloto segue pelo <b>caminho gratuito</b>:
          baixe o atalho de varredura, dê dois cliques nele e arraste aqui o <code>catalogo-site.json</code> + os PDFs de <code>docs-site/</code>;
          depois responda o diagnóstico com o 🧭 Assistente.
          <div class="cta"><button class="btn mini" id="pil-bat">▶ Baixar atalho de varredura (.bat)</button></div></div>`}
        <div class="cta">
          <button class="btn primario" id="pil-iniciar" ${(temMaterial || (chave && pil.url)) ? "" : "disabled"}>Iniciar ▸</button>
        </div>`;
    } else if (pil.etapa === 2 || pil.etapa === 3) {
      const nomeEtapa = pil.etapa === 2 ? "Auditoria do site" : "Análise dos documentos";
      corpo = `<p><b>${nomeEtapa}</b></p>
        ${pil.erro ? `<div class="pil-aviso">⚠ ${esc(pil.erro)}<br><small>Alternativa gratuita: coletor.py / analisador.py fora do navegador.</small></div>` : ""}
        <p class="pil-status" id="pil-status">${pil.rodando ? "processando…" : ""}</p>
        <div class="cta">
          ${pil.erro ? `<button class="btn primario" id="pil-retry">↻ Tentar de novo</button>` : ""}
          ${pil.rodando ? "" : `<button class="btn" id="pil-pular">Pular esta etapa ▸</button>`}
        </div>`;
    } else if (pil.etapa === 4) {
      const sugsHtml = htmlSugestoes();
      const nS = PG.acoes.filter((a) => store.diag["_sug_" + a.id]).length;
      const nPf = Object.keys(store.diag["_sug_perfil"] || {}).length;
      const nU = PG.transparencia.filter((t) => store.diag["_trurl_" + t.k]).length;
      corpo = sugsHtml
        ? `<p class="sub">A IA encontrou: <b>${nS}</b> sugestão(ões) de nível${nPf ? ` · <b>${nPf}</b> campo(s) de perfil` : ""}${nU ? ` · <b>${nU}</b> URL(s) de evidência do rol` : ""} — nada foi gravado ainda. Ao concluir, os prazos das pendências são estimados automaticamente (lei do ente primeiro).</p>
           <div id="pil-sugs">${sugsHtml}</div>
           <div class="cta"><button class="btn primario" id="pil-concluir">Concluir revisão ▸</button></div>`
        : `<p class="sub">Nenhuma sugestão pendente de revisão.${pil.semIA ? " No caminho gratuito, responda o diagnóstico com o 🧭 Assistente (perguntas simples de sim/não)." : ""}</p>
           <div class="cta">${pil.semIA ? `<button class="btn" id="pil-assist">🧭 Abrir Assistente</button>` : ""}
           <button class="btn primario" id="pil-concluir">Continuar ▸</button></div>`;
    } else {
      const nc = nivelCertificavel();
      const rota = rotaRecomendada();
      const L = store.perfil.alvo || 1;
      const lac = lacunasPara(L);
      const ip = indiceProntidao();
      const transpOk = PG.transparencia.filter((t) => store.diag["_tr_" + t.k]).length;
      const transpUrl = PG.transparencia.filter((t) => store.diag["_trurl_" + t.k]).length;
      const prazos = lac.pendentes.map((x) => store.diag["_p_" + x.acao.id]).filter(Boolean).sort();
      const horizonte = prazos.length ? new Date(prazos[prazos.length - 1] + "T00:00:00").toLocaleDateString("pt-BR") : null;
      corpo = `<div class="pil-resumo">
          <p><b>Nível certificável hoje:</b> <span class="gauge-mini n${nc}">${nc ? "Nível " + romano[nc] : "Não certificável"}</span>
            ${rota.prox ? ` · próximo passo: <b>Nível ${romano[rota.prox]}</b> — ${rota.pend} pendência(s)${rota.ess ? ` (${rota.ess} essencial/is)` : ""}` : " · 🏆 Nível IV pleno"}</p>
          <p><b>Plano de trabalho:</b> ${lac.pendentes.length} tarefa(s) para o Nível ${romano[L]}${horizonte ? ` · horizonte estimado: <b>${horizonte}</b>` : ""}${pil.prazosNovos ? ` · ${pil.prazosNovos} prazo(s) estimado(s) agora` : ""}</p>
          <p><b>Transparência (2.8):</b> ${transpOk}/${PG.transparencia.length} itens no site · ${transpUrl} com URL de evidência</p>
          <p><b>Prontidão para auditoria:</b> ${ip.pct}% (${ip.prontas}/${ip.total} evidências prontas)</p>
        </div>
        <div class="cta">
          <button class="btn primario" id="pil-kit">${ico("kit")} Kit dos documentos faltantes (Word)</button>
          <button class="btn" id="pil-pasta">${ico("pasta")} Pasta da Certificadora (.zip)</button>
          <button class="btn" id="pil-preaud">${ico("baixar")} Pré-Auditoria (Word)</button>
          <button class="btn" id="pil-relexec">${ico("doc")} Relatório Executivo (Word)</button>
          <button class="btn" id="pil-fim">Concluir ✓</button>
        </div>
        <p class="sub">Continue nas abas: <b>Diagnóstico</b> (ajustes finos), <b>Plano</b> (responsáveis), <b>Dossiê</b> (evidências e anexos).</p>`;
    }
    const passos = PIL_ETAPAS.map((n, i) => `<span class="pil-passo ${i + 1 === pil.etapa ? "sel" : (i + 1 < pil.etapa ? "feito" : "")}">${i + 1}. ${n}</span>`).join("");
    o.innerHTML = `<div class="wiz piloto-box">
      <header><span>🚀 Piloto de Certificação — ${esc(store.perfil.rppsNome || nomeCliente(ATIVO))}</span>
        <button class="ic" id="pil-fechar" title="Salvar e sair" aria-label="Salvar e sair">✕</button></header>
      <div class="wiz-corpo"><div class="pil-passos">${passos}</div>${corpo}</div></div>`;
    $("#pil-fechar").onclick = fecharPiloto;
    if ($("#pil-url")) $("#pil-url").onchange = (e) => {
      pil.url = e.target.value.trim(); analiseDocs.siteUrl = pil.url;
      const su = $("#site-url"); if (su) su.value = pil.url;
    };
    if ($("#pil-docs")) $("#pil-docs").onchange = (e) => { adicionarArquivos(e.target.files); renderPiloto(); };
    if ($("#pil-bat")) $("#pil-bat").onclick = () => { const su = $("#site-url"); if (su) su.value = pil.url; analiseDocs.siteUrl = pil.url; baixarBatColetor(); };
    if ($("#pil-iniciar")) $("#pil-iniciar").onclick = pilRodarSite;
    if ($("#pil-retry")) $("#pil-retry").onclick = () => (pil.etapa === 2 ? pilRodarSite() : pilRodarAnalise());
    if ($("#pil-pular")) $("#pil-pular").onclick = () => (pil.etapa === 2 ? pilRodarAnalise() : (pil.etapa = 4, renderPiloto()));
    if ($("#pil-sugs")) ligarSugestoes($("#pil-sugs"), () => { renderPiloto(); renderDiagnostico(); renderPainel(); renderClientes(); });
    if ($("#pil-concluir")) $("#pil-concluir").onclick = () => {
      pil.prazosNovos += estimarPrazosCore(null); // tarefas restantes ganham prazo
      pil.etapa = 5; renderPiloto(); renderPlano();
    };
    if ($("#pil-assist")) $("#pil-assist").onclick = () => { fecharPiloto(); abrirAssistente(); };
    if ($("#pil-kit")) $("#pil-kit").onclick = () => baixarDoc("kit-certificacao-progestao", gerarKitMd(), "Kit de Certificação — Pró-Gestão RPPS");
    if ($("#pil-pasta")) $("#pil-pasta").onclick = exportarPastaCertificadora;
    if ($("#pil-preaud")) $("#pil-preaud").onclick = () => baixarDoc("relatorio-pre-auditoria-progestao", gerarPreAuditoriaMd(), "Relatório de Pré-Auditoria — Pró-Gestão RPPS");
    if ($("#pil-relexec")) $("#pil-relexec").onclick = () => baixarDoc("relatorio-executivo-progestao", gerarRelatorioExec(), "Relatório Executivo — Pró-Gestão RPPS");
    if ($("#pil-fim")) $("#pil-fim").onclick = fecharPiloto;
  }

  // ── Boot ──────────────────────────────────────────────────────────────────────
  function renderTudo() {
    renderPainel(); renderDiagnostico(); renderPlano(); renderDossie(); renderAgenda();
  }
  document.addEventListener("DOMContentLoaded", () => {
    $$(".aba").forEach((b) => b.onclick = () => irPara(b.dataset.aba));
    // re-render abas dinâmicas ao navegar (dados podem ter mudado em outra aba)
    window.addEventListener("hashchange", () => {
      const h = (location.hash || "#painel").slice(1);
      const fn = { painel: renderPainel, plano: renderPlano, dossie: renderDossie, agenda: renderAgenda, diagnostico: renderDiagnostico }[h];
      if (fn) fn();
    });
    // drawer: fechar por X, backdrop e Esc
    $("#drawer-x").onclick = fecharDrawer;
    $("#drawer-back").onclick = fecharDrawer;
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#drawer").hidden) fecharDrawer(); });
    document.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); abrirK(); }
    });
    $("#btn-ajuda").onclick = abrirAjuda;
    if ($("#btn-config")) $("#btn-config").onclick = abrirConfigDlg;
    // dialogs: fechar no ✕ e re-renderizar o Painel ao fechar (dados podem ter mudado)
    $$("dialog .dlg-x").forEach((b) => b.onclick = () => b.closest("dialog").close());
    $$("dialog.dlg").forEach((d) => d.addEventListener("close", () => { renderPainel(); renderClientes(); }));
    // reset (só o RPPS/cliente ativo)
    $("#btn-reset").onclick = () => {
      if (!confirm(`Limpar todos os dados de "${nomeCliente(ATIVO)}" neste navegador?`)) return;
      localStorage.removeItem("pg_perfil::" + ATIVO); localStorage.removeItem("pg_diag::" + ATIVO);
      carregarCliente(); renderTudo(); renderClientes(); toast("Dados do RPPS ativo limpos.");
    };
    renderClientes();
    // tema
    $("#btn-tema").onclick = () => { const e = document.documentElement.getAttribute("data-tema") === "escuro"; document.documentElement.setAttribute("data-tema", e ? "claro" : "escuro"); localStorage.setItem("pg_tema", e ? "claro" : "escuro"); };
    renderTudo();
    irPara((location.hash || "#painel").slice(1));
  });
})();
