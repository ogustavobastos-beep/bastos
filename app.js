"use strict";
/* BASTOS: inteligência para o dia a dia. Sem bibliotecas externas, exceto jsQR (leitura de QR code), que fica junto do app. */

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cent = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const reais = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const redondo = (n) => Number(n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const curto = (n) => n >= 1000 ? (n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " mil" : String(Math.round(n));
const qtd = (n) => Number(n || 0).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const norm = (s) => String(s).trim().replace(/\s+/g, " ").toLowerCase();
const semAcento = (s) => norm(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
const doisD = (n) => String(n).padStart(2, "0");
const dataLocal = (d = new Date()) => `${d.getFullYear()}-${doisD(d.getMonth() + 1)}-${doisD(d.getDate())}`;
const mesSoma = (m, n) => { const [a, b] = m.split("-").map(Number); return dataLocal(new Date(a, b - 1 + n, 1)).slice(0, 7); };
const mesNome = (m, o = { month: "long", year: "numeric" }) => { const [a, b] = m.split("-").map(Number); return new Date(a, b - 1, 1).toLocaleDateString("pt-BR", o); };
function lerNumero(s) {
  s = String(s).replace(/[^\d.,]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  return cent3(parseFloat(s));
}
const cent3 = (n) => Number.isFinite(n) ? Math.round(n * 1000) / 1000 : NaN;
const paraCampo = (n) => n == null || n === "" ? "" : Number(n).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const mesCurto = (m) => maiuscula(mesNome(m, { month: "long" })) + "/" + m.slice(2, 4);
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const CATEGORIAS = ["Mercado", "Casa", "Contas", "Restaurantes", "Transporte", "Saúde", "Educação", "Lazer", "Roupas", "Pets", "Cartão de crédito", "Outros"];
const UNIDADES = ["un", "kg", "g", "l", "ml", "pct", "cx"];
const ic = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  painel: ic('<path d="M3 11.5L12 4l9 7.5M5.5 9.5V20h13V9.5"/><path d="M10 20v-6h4v6"/>'),
  balanco: ic('<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-2.5 6.5h5zM19 7l-2.5 6.5h5z"/>'),
  barras: ic('<path d="M4 20h16M6.5 16v-4M12 16V5M17.5 16V9"/>'), pizza: ic('<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M16 3.8A9 9 0 0 1 20.2 8H16z"/>'),
  despesas: ic('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9.5 8h5M9.5 12h5"/>'),
  despensa: ic('<path d="M4 3h16v18H4zM4 9h16M4 15h16"/><path d="M8 6v3M13 5v4M9 12v3M15 12v3"/>'),
  compras: ic('<path d="M3 4h2.5l2 11h10l2-8H6.3"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="16.5" cy="19.5" r="1.3"/>'),
  mais: ic('<path d="M12 5v14M5 12h14"/>'), fechar: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
  ant: ic('<path d="M15 5l-7 7 7 7"/>'), prox: ic('<path d="M9 5l7 7-7 7"/>'),
  contas: ic('<path d="M4 5h16v15H4zM4 10h16M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/>'), futuro: ic('<path d="M4 17l5-5 4 3 7-8M15 7h5v5"/>'), certo: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  qr: ic('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2"/>'),
  ajustes: ic('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.6"/><path stroke-width="3.2" stroke-linecap="butt" d="M12 5.6V2.6M12 18.4v3M5.6 12h-3M18.4 12h3M7.5 7.5L5.3 5.3M16.5 16.5l2.2 2.2M7.5 16.5l-2.2 2.2M16.5 7.5l2.2-2.2"/>'),
};

// Contas mais comuns, para cadastrar com poucos toques. Este arquivo é público: não ponha nomes de pessoas aqui.
const icL = {
  luz: ic('<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>'), agua: ic('<path d="M12 3.5c3.5 4.2 6 7.2 6 10.5a6 6 0 0 1-12 0c0-3.300 2.500-6.300 6-10.500z"/>'), rede: ic('<path d="M3.500 9.500a12 12 0 0 1 17 0M6.500 13a7.600 7.600 0 0 1 11 0M9.500 16.300a3.500 3.500 0 0 1 5 0"/><path d="M12 19.500h.01"/>'),
  escudo: ic('<path d="M12 3l7.500 3v5.500c0 4.600-3 7.800-7.500 9.500-4.500-1.700-7.500-4.900-7.500-9.500V6z"/>'), saude: ic('<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>'), livro: ic('<path d="M12 6.500C10 5 7 4.500 4 4.500v13c3 0 6 .5 8 2 2-1.500 5-2 8-2v-13c-3 0-6 .5-8 2zM12 6.500v13"/>'),
  peso: ic('<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>'), carro: ic('<path d="M4 16v-3.500L6 7h12l2 5.500V16zM4 12.500h16"/><circle cx="7.500" cy="17" r="1.800"/><circle cx="16.500" cy="17" r="1.800"/>'),
};
const SUGESTOES = [
  ["Luz", "Contas", icL.luz], ["Água", "Contas", icL.agua], ["Internet e celular", "Contas", icL.rede], ["Prestação", "Casa", IC.painel], ["Cartão Zaffari", "Mercado", IC.compras, { fatura: true }],
  ["Plano de saúde", "Saúde", icL.saude], ["Escola", "Educação", icL.livro], ["Contraturno", "Educação", icL.livro], ["Ginástica", "Saúde", icL.peso], ["IPTU", "Casa", IC.painel, { meses: [] }],
  ["Seguro casa", "Casa", icL.escudo], ["IPVA", "Transporte", icL.carro, { meses: [] }], ["Seguro carro", "Transporte", icL.escudo], ["Cartão conjunto", "Cartão de crédito", IC.contas, { fatura: true }],
];
const OCULTAS = "bastos-sugestoes-ocultas";
const ocultas = { ler() { try { return localStorage.getItem(OCULTAS) === "sim"; } catch { return false; } }, gravar(v) { try { v ? localStorage.setItem(OCULTAS, "sim") : localStorage.removeItem(OCULTAS); } catch { /* sem armazenamento */ } } };

let tAviso;
function avisar(m) { const a = $("#aviso"); a.textContent = m; a.classList.add("on"); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove("on"), 3500); }

// ---------- estado ----------
const TABELAS = ["membros", "notas", "despesas", "acertos", "produtos", "itens_nota", "contas", "cobrancas", "depositos"];
const vazio = () => ({ casa: null, membros: [], notas: [], despesas: [], acertos: [], produtos: [], itens_nota: [], contas: [], cobrancas: [], depositos: [] });
// base: o que o servidor confirmou. fila: o que falta enviar. S = base + fila, e é o que a tela mostra.
// atencao: o que o servidor recusou ou que mudou em outro celular, esperando uma decisão.
let S = vazio(), base = vazio(), versoes = {}, fila = [], atencao = [], euId = null, deOutros = 0;
let ui = { aba: "painel", mes: dataLocal().slice(0, 7), pessoa: "", cat: "", busca: "", estoque: "", sub: "mes", outros: {} };
let conexao = "ok"; // ok | fora | servico | banco (falta rodar o banco.sql novo)

const membro = (id) => S.membros.find((m) => m.user_id === id);
const nome = (id) => membro(id)?.nome || "";
const cor = (id) => !id ? "pc" : membro(id)?.ordem === 2 ? "p2" : "p1";
// Em despesas e contas, pago_por vazio quer dizer conta conjunta.
const CONJ = "conjunta";
const pagador = (id) => id ? nome(id) : "Conta conjunta";
const dupla = () => [1, 2].map((o) => S.membros.find((m) => m.ordem === o));

// ---------- memória do celular (IndexedDB) ----------
const disco = {
  db: null,
  abrir() {
    return this.db ||= new Promise((ok, no) => {
      const r = indexedDB.open("bastos", 2);
      r.onupgradeneeded = () => {
        const d = r.result, tem = (n) => d.objectStoreNames.contains(n);
        if (!tem("kv")) d.createObjectStore("kv");
        if (!tem("fila")) d.createObjectStore("fila", { keyPath: "n" }); // um registro por alteração: duas janelas não se atropelam
        if (!tem("atencao")) d.createObjectStore("atencao", { keyPath: "id" });
      };
      r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); this.db = null; }; ok(r.result); };
      r.onerror = () => { this.db = null; no(r.error); };
    });
  },
  // Só devolve depois que o celular confirmou a gravação. Em caso de falha, devolve undefined.
  async op(modo, lojas, f) {
    try {
      const db = await this.abrir();
      return await new Promise((ok, no) => {
        const t = db.transaction(lojas, modo), r = f(...lojas.map((l) => t.objectStore(l)));
        t.oncomplete = () => ok(modo === "readonly" ? r.result : true); t.onerror = t.onabort = () => no(t.error);
      });
    } catch { return undefined; }
  },
  ler(k) { return this.op("readonly", ["kv"], (s) => s.get(k)); },
  todos(loja) { return this.op("readonly", [loja], (s) => s.getAll()); },
  gravar(k, v) { return this.op("readwrite", ["kv"], (s) => s.put(v, k)); },
};
const guardar = () => remoto ? disco.gravar("estado", { euId, base, versoes }) : null;

// ---------- servidor ----------
const CFG = window.CONFIG || {};
const remoto = !!(CFG.url && CFG.chave);
class Erro extends Error { constructor(m, status) { super(m); this.status = status; } }
const semRede = (e) => !(e instanceof Erro) || e.status >= 500 || e.status === 429;
// Falha do serviço, e não do lançamento: espera e tenta de novo (402 = cota do plano, 404 = banco não instalado).
const servicoFora = (e) => semRede(e) || [401, 402, 404, 408].includes(e.status);

const SESSAO = "bastos-sessao";
const sessao = {
  ler() { try { return JSON.parse(localStorage.getItem(SESSAO)); } catch { return null; } },
  gravar(s) { try { s ? localStorage.setItem(SESSAO, JSON.stringify(s)) : localStorage.removeItem(SESSAO); } catch { /* sem armazenamento */ } },
};
async function auth(caminho, corpo, token, metodo = "POST") {
  const r = await fetch(CFG.url + "/auth/v1/" + caminho, {
    method: metodo,
    headers: { apikey: CFG.chave, "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Erro(j.msg || j.error_description || j.message || "Falha no login", r.status);
  return j;
}
const montarSessao = (j) => ({ acesso: j.access_token, renova: j.refresh_token, ate: Date.now() + (j.expires_in - 60) * 1000, id: j.user.id });
let renovando = null;
function token(forcar) {
  const s = sessao.ler();
  if (!s) return Promise.reject(new Erro("login", 401));
  if (!forcar && s.ate > Date.now()) return Promise.resolve(s.acesso);
  return renovando ||= (async () => {
    const fazer = async () => {
      const atual = sessao.ler(); // outra aba pode já ter renovado
      if (!atual) throw new Erro("login", 401);
      if (atual.acesso !== s.acesso && atual.ate > Date.now()) return atual.acesso;
      try {
        const nova = montarSessao(await auth("token?grant_type=refresh_token", { refresh_token: atual.renova }));
        sessao.gravar(nova);
        return nova.acesso;
      } catch (e) {
        if (!semRede(e)) { sessao.gravar(null); desenhar(); throw new Erro("login", 401); }
        throw e;
      }
    };
    return navigator.locks ? navigator.locks.request("bastos-renova", fazer) : fazer();
  })().finally(() => { renovando = null; });
}
async function pedir(caminho, { metodo = "GET", corpo, cabecalhos } = {}, denovo = true) {
  const t = await token();
  const r = await fetch(CFG.url + caminho, {
    method: metodo, signal: AbortSignal.timeout ? AbortSignal.timeout(30000) : undefined,
    headers: { apikey: CFG.chave, Authorization: "Bearer " + t, "Content-Type": "application/json", ...cabecalhos },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (r.status === 401 && denovo) { await token(true); return pedir(caminho, { metodo, corpo, cabecalhos }, false); }
  const j = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Erro(j?.message || "Erro " + r.status, r.status), { codigo: j?.code });
  return j;
}
const rpc = (f, corpo) => pedir("/rest/v1/rpc/" + f, { metodo: "POST", corpo });
async function baixarTabela(t) {
  const chave = { membros: "user_id", apelidos: "nome_norm" }[t] || "id", tudo = [];
  for (let de = 0; ; ) {
    const parte = await pedir(`/rest/v1/${t}?select=*&order=${chave}&limit=1000&offset=${de}`);
    tudo.push(...parte); de += parte.length;
    if (!parte.length || (parte.length < 1000 && parte.length % 100)) return tudo;
  }
}

// ---------- sincronização ----------
// Toda alteração vale na hora no celular e entra numa fila que sobe quando houver sinal.
// A fila guarda o que a pessoa fez, e não uma cópia do registro inteiro. Tipos:
//   inserir  registro novo
//   alterar  só os campos mudados. Com "versao", o servidor só aceita se ninguém mudou antes
//   remover  exclusão, também com "versao"
//   mover    entrada ou saída da despensa (delta) ou contagem
//   cupom    exclui o cupom, a despesa e os produtos escolhidos
const copia = (e) => ({ ...e, ...Object.fromEntries(TABELAS.map((t) => [t, [...e[t]]])) });
function aplicar(E, op) {
  const l = E[op.t], i = l ? l.findIndex((x) => x.id === op.id) : -1;
  const mudarQtd = (id, f) => {
    const k = E.produtos.findIndex((p) => p.id === id); if (k < 0) return;
    const p = { ...E.produtos[k] }; f(p); // mesma regra de recalcular_produto, no banco
    if (p.quantidade === 0) p.status = "acabou"; else if (p.status === "acabou") p.status = "tem";
    E.produtos[k] = p;
  };
  if (op.tipo === "inserir" && i < 0) l.push({ versao: 1, ...op.linha, ...(op.t === "produtos" && { quantidade: 0, status: "acabou" }) });
  if (op.tipo === "alterar" && i >= 0) l[i] = { ...l[i], ...op.campos };
  if (op.tipo === "remover" && i >= 0) l.splice(i, 1);
  if (op.tipo === "mover") mudarQtd(op.linha.produto_id, (p) => { p.quantidade = cent3(Math.max(0, op.linha.contagem ?? Number(p.quantidade) + Number(op.linha.delta || 0))); p.status = op.linha.status || p.status; });
  if (op.tipo === "cupom") {
    for (const x of E.itens_nota) if (x.nota_id === op.id && x.na_despensa && op.tirar.includes(x.produto_id)) mudarQtd(x.produto_id, (p) => { p.quantidade = cent3(Math.max(0, Number(p.quantidade) - Number(x.quantidade))); });
    E.notas = E.notas.filter((n) => n.id !== op.id);
    E.despesas = E.despesas.filter((d) => d.nota_id !== op.id);
    E.itens_nota = E.itens_nota.filter((x) => x.nota_id !== op.id);
  }
}
const refazer = () => { if (remoto) { S = copia(base); fila.forEach((o) => aplicar(S, o)); } };

const inserir = (t, linha) => ({ t, tipo: "inserir", id: linha.id, alvo: linha.id, linha });
const alterar = (t, antes, campos, conferir = true) => ({ t, tipo: "alterar", id: antes.id, alvo: antes.id, campos, antes, ...(conferir && { versao: antes.versao }) });
const remover = (t, antes) => ({ t, tipo: "remover", id: antes.id, alvo: antes.id, antes, ...(t === "despesas" && { versao: antes.versao }) });
const mover = (produto_id, m) => ({ tipo: "mover", id: uuid(), alvo: produto_id, linha: { produto_id, tipo: "ajuste", feito_em: new Date().toISOString(), ...m } });

let ultimaOrdem = 0; const gravando = new Set();
// Só responde "true" quando a alteração está gravada no celular.
async function registrar(...ops) {
  for (const op of ops) { op.n = uuid(); op.eu = euId; op.ordem = ultimaOrdem = Math.max(ultimaOrdem + 1, Date.now()); aplicar(S, op); }
  if (!remoto) { desenhar(); return true; }
  fila.push(...ops); ops.forEach((o) => gravando.add(o.n)); desenhar();
  const ok = await disco.op("readwrite", ["fila"], (f) => ops.forEach((o) => f.put(o)));
  if (ok) ops.forEach((o) => gravando.delete(o.n));
  else avisar("Não consegui gravar neste celular. Deixe o app aberto até aparecer “Tudo salvo”.");
  sincronizar();
  return !!ok;
}
const avisarSe = async (gravou, m) => { if (await gravou) avisar(m); };
async function lerPendencias() {
  const f = await disco.todos("fila"), a = await disco.todos("atencao");
  const ord = (x, y) => x.ordem - y.ordem;
  if (f) { fila = [...f.filter((o) => o.eu === euId), ...fila.filter((o) => gravando.has(o.n) && !f.some((x) => x.n === o.n))].sort(ord); }
  if (a) atencao = a.filter((x) => x.eu === euId).sort(ord);
  if (f && a) deOutros = f.filter((o) => o.eu !== euId).length + a.filter((x) => x.eu !== euId).length;
}
const tirarDaFila = async (ops) => {
  fila = fila.filter((o) => !ops.includes(o));
  ops.forEach((o) => gravando.delete(o.n));
  await disco.op("readwrite", ["fila"], (f) => ops.forEach((o) => f.delete(o.n)));
};

const buscarLinha = async (t, id) => (await pedir(`/rest/v1/${t}?id=eq.${id}&select=*`))[0] || null;
const chato = (v) => v && typeof v === "object" && !Array.isArray(v) ? JSON.stringify(Object.entries(v).map(([k, n]) => [k, Number(n)]).sort()) : String(v ?? "");
const igual = (a, b) => chato(a) === chato(b);
// Envia uma alteração. Devolve { linha } quando deu certo ou { motivo, servidor } quando a pessoa precisa decidir.
async function enviar(op) {
  const devolver = { Prefer: "return=representation" }, ver = op.versao == null ? "" : "&versao=eq." + op.versao;
  if (op.tipo === "inserir") {
    const [linha] = await pedir(`/rest/v1/${op.t}?on_conflict=id`, { metodo: "POST", corpo: op.linha, cabecalhos: { Prefer: "resolution=ignore-duplicates,return=representation" } });
    const servidor = linha || await buscarLinha(op.t, op.id);
    // Os dois lançaram a mesma conta do mês sem sinal: se os dados diferem, a pessoa escolhe.
    if (!linha && servidor && ["cobrancas", "depositos"].includes(op.t)) {
      const campos = Object.fromEntries((op.t === "depositos" ? ["base", "valor", "feito_em"] : ["valor", "vencimento", "pago_em", "pago_por"]).filter((c) => ["valor", "base"].includes(c) ? cent(op.linha[c]) !== cent(servidor[c]) : !igual(op.linha[c], servidor[c])).map((c) => [c, op.linha[c] ?? null]));
      if (Object.keys(campos).length) { Object.assign(op, { tipo: "alterar", campos, antes: servidor, versao: 0 }); return { motivo: "conflito", servidor }; }
    }
    return { linha: servidor };
  }
  if (op.tipo === "mover") {
    await pedir("/rest/v1/movimentos?on_conflict=id", { metodo: "POST", corpo: { id: op.id, ...op.linha }, cabecalhos: { Prefer: "resolution=ignore-duplicates,return=minimal" } });
    return {};
  }
  if (op.tipo === "cupom") {
    if (await rpc("excluir_cupom", { p_nota: op.id, p_versao: op.versao, p_tirar: op.tirar }) === "ok") return {};
    const servidor = await buscarLinha("despesas", op.alvo);
    return servidor ? { motivo: "conflito", servidor } : {};
  }
  if (op.tipo === "alterar") {
    const [linha] = await pedir(`/rest/v1/${op.t}?id=eq.${op.id}${ver}`, { metodo: "PATCH", corpo: op.campos, cabecalhos: devolver });
    if (linha || op.versao == null) return { linha };
    const servidor = await buscarLinha(op.t, op.id);
    if (!servidor) return { motivo: "excluida", servidor };
    // Já está como eu quero: a resposta de um envio anterior tinha se perdido.
    if (Object.keys(op.campos).every((c) => igual(op.campos[c], servidor[c]))) return { linha: servidor };
    return { motivo: "conflito", servidor };
  }
  const [foi] = await pedir(`/rest/v1/${op.t}?id=eq.${op.id}${ver}`, { metodo: "DELETE", cabecalhos: devolver });
  const servidor = foi ? null : await buscarLinha(op.t, op.id);
  return servidor ? { motivo: "conflito", servidor } : {};
}
// Os dois cadastraram o mesmo produto sem sinal: o que eu fiz passa a valer para o que já existe.
async function usarProdutoExistente(op) {
  const nn = norm(op.linha.nome), ja = (await baixarTabela("produtos")).find((p) => p.nome_norm === nn);
  if (!ja) return false;
  const meus = fila.filter((o) => o !== op && o.alvo === op.id);
  for (const o of meus) { o.alvo = ja.id; if (o.tipo === "mover") o.linha.produto_id = ja.id; else { o.id = ja.id; if (o.versao != null) o.versao = ja.versao; } }
  await disco.op("readwrite", ["fila"], (f) => { f.delete(op.n); meus.forEach((o) => f.put(o)); });
  fila = fila.filter((o) => o !== op);
  if (!base.produtos.some((p) => p.id === ja.id)) base.produtos.push(ja);
  return true;
}
// Tira da fila, sem apagar, tudo o que diz respeito ao mesmo registro. Fica em "Precisa de atenção".
async function separar(op, motivo, servidor, msg = "") {
  const ops = fila.filter((o) => o.alvo === op.alvo);
  const x = { id: uuid(), eu: euId, ordem: op.ordem, motivo, servidor: servidor || null, msg, ops };
  const ok = await disco.op("readwrite", ["fila", "atencao"], (f, a) => { a.put(x); ops.forEach((o) => f.delete(o.n)); });
  if (!ok) throw new Error("disco"); // sem gravar, a fila continua como está
  fila = fila.filter((o) => !ops.includes(o)); atencao.push(x); novaAtencao = true;
}

let subindo = null, denovo = false, novaAtencao = false;
function sincronizar() {
  if (!remoto || !sessao.ler()) return Promise.resolve();
  if (subindo) { denovo = true; return subindo; }
  // Com duas janelas abertas, só uma envia por vez.
  const vez = (f) => navigator.locks ? navigator.locks.request("bastos-envio", f) : f();
  return subindo = (async () => {
    do { denovo = false; await vez(sincronizarJa); } while (denovo && conexao === "ok");
  })().finally(() => { subindo = null; });
}
async function sincronizarJa() {
  try {
    await lerPendencias();
    while (fila.length) {
      const op = fila[0];
      let r;
      try { r = await enviar(op); }
      catch (e) {
        if (servicoFora(e) || e.message === "login") throw e;
        if (e.codigo === "23505" && op.tipo === "inserir" && op.t === "produtos" && await usarProdutoExistente(op)) continue;
        const m = e.codigo === "23503" && op.t === "contas" ? "Esta conta já tem lançamentos. Use “Encerrar” em vez de excluir." : e.codigo !== "23505" ? e.message : op.t === "produtos" ? "Já existe um produto com esse nome. Abra um deles e use “Juntar produtos”." : "Esta compra já foi lançada a partir do mesmo cupom.";
        await separar(op, e.codigo === "23505" && op.t === "despesas" ? "repetida" : "recusado", null, m); continue;
      }
      if (r.motivo) {
        // Quem ia excluir não precisa decidir nada se o registro já não existe.
        if (r.motivo === "excluida" && fila.some((o) => o.alvo === op.alvo && ["remover", "cupom"].includes(o.tipo))) await tirarDaFila(fila.filter((o) => o.alvo === op.alvo));
        else await separar(op, r.motivo, r.servidor);
        continue;
      }
      aplicar(base, op);
      if (r.linha) {
        const i = base[op.t].findIndex((x) => x.id === op.id);
        if (i >= 0) base[op.t][i] = r.linha;
        // As minhas próximas alterações do mesmo registro partem desta versão.
        const depois = fila.filter((o) => o !== op && o.alvo === op.alvo && o.versao != null && o.versao === (op.versao ?? 1));
        depois.forEach((o) => { o.versao = r.linha.versao; });
        if (depois.length) await disco.op("readwrite", ["fila"], (f) => depois.forEach((o) => f.put(o)));
      }
      await tirarDaFila([op]);
    }
    if (!base.casa) {
      base.casa = (await pedir("/rest/v1/casas?select=*"))[0] || null;
      if (!base.casa) { conexao = "ok"; semCasa = true; desenhar(); return; }
    }
    semCasa = false;
    const servidor = Object.fromEntries((await pedir("/rest/v1/versoes?select=tabela,versao")).map((v) => [v.tabela, v.versao]));
    const mudou = TABELAS.filter((t) => (servidor[t] || 0) !== versoes[t]);
    const novas = await Promise.all(mudou.map(baixarTabela));
    mudou.forEach((t, i) => { base[t] = novas[i]; versoes[t] = servidor[t] || 0; });
    conexao = "ok";
  } catch (e) {
    if (e.message === "login") return;
    conexao = !(e instanceof Erro) ? "fora" : e.status === 404 && /contas|cobrancas|depositos/.test(e.message) ? "banco" : "servico";
  } finally {
    refazer(); await guardar();
    if (sessao.ler() && !semCasa) { if (quadro !== situacaoAtual()) desenhar(); if (novaAtencao && !folha.innerHTML) { novaAtencao = false; folhaAtencao(); } }
  }
}
let semCasa = false;

// ---------- demonstração (dados inventados, só na memória) ----------
const demo = {
  iniciar() {
    const A = "a", B = "b", hoje = new Date();
    S.casa = { nome: "Nossa casa" };
    S.membros = [{ user_id: A, nome: "Ana", ordem: 1, cota: 50 }, { user_id: B, nome: "Bruno", ordem: 2, cota: 50 }];
    euId = B;
    const d = (m, dia, descricao, valor, categoria, pago_por, dono = null) => {
      const dt = new Date(hoje.getFullYear(), hoje.getMonth() - m, dia);
      if (dt <= hoje) S.despesas.push({ id: uuid(), data: dataLocal(dt), descricao, valor, categoria, pago_por, dono, divisao: { [A]: 50, [B]: 50 }, versao: 1, nota_id: null });
    };
    for (let m = 0; m < 6; m++) {
      const f = 1 + ((m * 37) % 11) / 40;
      d(m, 2, "Compras da semana", cent(412.35 * f), "Mercado", B);
      d(m, 7, "Escola", 1150, "Educação", B);
      d(m, 9, "Compras da semana", cent(356.7 * f), "Mercado", A);
      d(m, 11, "Combustível", cent(231.2 * f), "Transporte", B);
      d(m, 13, "Farmácia", cent(87.65 * f), "Saúde", A);
      d(m, 15, "Pizzaria", cent(142 * f), "Restaurantes", B);
      d(m, 17, "Compras da semana", cent(389.1 * f), "Mercado", B);
      if (m % 2) d(m, 19, "Tênis", 329.9, "Roupas", A);
      d(m, 21, "Cinema", 96, "Lazer", A);
    }
    const mh = mesHoje(), daqui2 = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 2).getDate();
    [["Condomínio", "Casa", 1, 780, null, false], ["Energia", "Contas", 4, 268.4, B, false], ["Cartão conjunto", "Cartão de crédito", 8, 1450, null, true], ["Cartão do mercado", "Mercado", 12, 620, null, true], ["Internet", "Contas", daqui2, 119.9, A, false]].forEach(([nm, categoria, dia, valor_previsto, pago_por, fatura]) => {
      const ct = { id: uuid(), nome: nm, categoria, dia, valor_previsto, pago_por, fatura, inicio: mesSoma(mh, -5) + "-01", fim: null, versao: 1 }; S.contas.push(ct);
      for (let m = -5; m <= 0; m++) { const mes = mesSoma(mh, m), v = vence(ct, mes); if (v <= dataLocal()) S.cobrancas.push({ id: idCobranca(ct, mes), conta_id: ct.id, mes: mes + "-01", valor: cent(valor_previsto * (nm === "Energia" ? 1 + ((-m * 37) % 11) / 40 : 1)), vencimento: v, pago_em: v, pago_por, divisao: { [A]: 50, [B]: 50 }, versao: 1 }); }
    });
    const compra = (descricao, valor, categoria, cartao, parcelas, inicio) => { const ct = S.contas.find((c) => c.nome === cartao); S.despesas.push({ id: uuid(), data: mesSoma(mh, inicio - 1) + "-12", descricao, valor, categoria, pago_por: ct ? null : cartao, fatura_id: ct?.id || null, dono: null, divisao: { [A]: 50, [B]: 50 }, versao: 1, nota_id: null, cartao: true, parcelas, primeira_fatura: mesSoma(mh, inicio) + "-01" }); };
    compra("Televisão", 2990, "Casa", "Cartão conjunto", 10, -2); compra("Passagens", 1800, "Lazer", B, 6, 0); compra("Farmácia", 64.3, "Saúde", "Cartão conjunto", 1, 1); compra("Rancho do mês", 318.75, "Mercado", "Cartão do mercado", 1, 1);
    S.membros.forEach((p) => { p.casa_id = "c0000000-0000-4000-8000-000000000000"; });
    [[A, 1450, 1350, 0], [B, 1450, 1550, 0], [A, 1630.25, 1630.25, -1], [B, 1630.25, 1630.25, -1]].forEach(([p, base, valor, n]) => S.depositos.push({ id: uuid(), mes: mesSoma(mh, n) + "-01", tipo: "deposito", pessoa: p, base, valor, feito_em: mesSoma(mh, n) + "-01", versao: 1 }));
    S.depositos.push({ id: uuid(), mes: mesSoma(mh, -1) + "-01", tipo: "fechamento", pessoa: null, base: 410.5, valor: 410.5, feito_em: mh + "-01", versao: 1 });
    S.acertos.push({ id: uuid(), data: dataLocal(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), de: A, para: B, valor: 3200 });
    const devendo = -saldo() - 180; if (devendo > 0) S.acertos[0].valor = cent(3200 + devendo); // deixa uma dívida pequena para o próximo depósito
    const p = (nome, unidade, quantidade, status = "tem") => { const x = { id: uuid(), nome, unidade, quantidade, status, qtd_comprar: 1, versao: 1 }; S.produtos.push(x); return x; };
    const cafe = p("Café 500 g", "un", 1, "pouco"), leite = p("Leite integral 1 L", "un", 0, "acabou");
    p("Arroz 5 kg", "un", 1); p("Banana", "kg", 1.2); p("Detergente", "un", 3); p("Feijão preto 1 kg", "un", 2); p("Ovos", "cx", 0, "acabou"); p("Papel higiênico", "pct", 1, "pouco");
    [["Mercado do Bairro", 40, 24.9, 5.49], ["Atacado Sul", 22, 19.8, 4.79], ["Mercado do Bairro", 8, 26.5, 5.69]].forEach(([loja, dias, vc, vl]) => {
      const n = { id: uuid(), loja, emitida_em: new Date(hoje - dias * 864e5).toISOString() };
      S.notas.push(n);
      S.itens_nota.push({ id: uuid(), nota_id: n.id, produto_id: cafe.id, nome: "CAFE 500G", quantidade: 1, unidade: "un", valor: vc }, { id: uuid(), nota_id: n.id, produto_id: leite.id, nome: "LEITE INT 1L", quantidade: 6, unidade: "un", valor: cent(vl * 6) });
    });
  },
  cupom: () => ({
    chave: String(Date.now()).padEnd(44, "0"), loja: "Atacado Sul", valor: 94.13, desconto: 5, diferenca: 0, itens_faltando: 0, emitida_em: new Date().toISOString(),
    itens: [["LEITE INT 1L", 6, "un", 28.74], ["CAFE 500G", 1, "un", 19.8], ["BANANA PRATA KG", 1.145, "kg", 7.99], ["QUEIJO MUSSARELA FAT", 0.412, "kg", 18.5], ["SABAO LIQ 3L", 1, "un", 24.1]]
      .map(([nome, quantidade, unidade, valor]) => ({ nome, codigo: "", quantidade, unidade, valor })),
  }),
  importar(nota, despesa, itens) {
    const n = { id: uuid(), ...nota }; S.notas.push(n);
    const ja = S.despesas.find((d) => d.id === despesa.completar);
    if (ja) Object.assign(ja, { nota_id: n.id, chave_cupom: nota.chave, valor: despesa.valor, data: despesa.data });
    else S.despesas.push({ id: uuid(), versao: 1, divisao: divisaoAtual(), ...despesa, nota_id: n.id, chave_cupom: nota.chave });
    for (const i of itens) {
      let p = S.produtos.find((x) => x.id === S.itens_nota.find((y) => y.produto_id && norm(y.nome) === norm(i.nome))?.produto_id) || S.produtos.find((x) => norm(x.nome) === norm(i.nome));
      if (i.despensa) {
        if (!p) S.produtos.push(p = { id: uuid(), nome: i.nome, unidade: i.unidade, quantidade: 0, qtd_comprar: 1, versao: 1 });
        p.quantidade = cent3(Number(p.quantidade) + i.quantidade);
        Object.assign(p, { status: "tem", qtd_comprar: 1 });
      }
      S.itens_nota.push({ id: uuid(), nota_id: n.id, produto_id: p?.id || null, na_despensa: i.despensa, ...i });
    }
  },
  juntar(de, para) {
    const a = S.produtos.find((p) => p.id === de), b = S.produtos.find((p) => p.id === para);
    b.quantidade = cent3(b.quantidade + a.quantidade); if (b.quantidade > 0 && b.status === "acabou") b.status = "tem";
    S.itens_nota.forEach((i) => { if (i.produto_id === de) i.produto_id = para; });
    S.produtos.splice(S.produtos.indexOf(a), 1);
  },
};

// ---------- contas ----------
const mesHoje = () => dataLocal().slice(0, 7);
// Uma compra parcelada é um registro só. Aqui ela vira uma fatia por mês; os centavos que sobram vão na primeira.
function fatias(d) {
  const n = Number(d.parcelas) || 1;
  if (n < 2) return [{ ...d, mes: d.data.slice(0, 7) }];
  const total = Math.round(Number(d.valor) * 100), parte = Math.floor(total / n), m0 = d.primeira_fatura.slice(0, 7);
  return Array.from({ length: n }, (_, i) => ({ ...d, valor: (parte + (i ? 0 : total - parte * n)) / 100, total: Number(d.valor), parcela: i + 1, mes: mesSoma(m0, i) }));
}
const parceladas = () => S.despesas.filter((d) => d.parcelas > 1);
// Cartão com fatura cadastrada em Contas (conjunto, de loja...): vale a fatura. A compra fica só para controle.
const soControle = (d) => !!d.fatura_id;
const cartoes = () => S.contas.filter((c) => c.fatura && !c.fim).sort(porNome);
const nomeCartao = (d) => d.fatura_id ? conta(d.fatura_id)?.nome || "Cartão" : "Cartão de " + nome(d.pago_por);
const porQuem = (d) => d.fatura_id ? nomeCartao(d) : pagador(d.pago_por);
const comprasDaFatura = (id, m) => S.despesas.filter((d) => d.fatura_id === id).flatMap((d) => d.parcelas > 1 ? fatias(d).filter((x) => x.mes === m) : d.primeira_fatura.startsWith(m) ? [d] : []);
// Conta paga, vista como despesa, sempre pelo valor inteiro.
function comoDespesa(c) {
  const ct = conta(c.conta_id) || {};
  return { id: c.id, cobranca: c, data: c.pago_em, mes: c.pago_em.slice(0, 7), descricao: ct.nome || "Conta do mês", categoria: ct.categoria || "Contas", pago_por: c.pago_por, valor: Number(c.valor), criado_em: c.criado_em };
}
const pagasComoDespesa = (f = () => true) => S.cobrancas.filter((c) => c.pago_em && f(c)).map(comoDespesa).filter((x) => x.valor > 0);
const doMes = (m) => [...S.despesas.filter((d) => !soControle(d)).flatMap((d) => d.parcelas > 1 ? fatias(d).filter((x) => x.mes === m) : d.data.startsWith(m) ? [d] : []), ...pagasComoDespesa((c) => c.pago_em.startsWith(m))];
const somar = (l) => cent(l.reduce((s, d) => s + Number(d.valor), 0));
const pagos = (l) => dupla().map((p) => somar(l.filter((d) => d.pago_por === p.user_id)));
const divisaoAtual = () => Object.fromEntries(S.membros.map((m) => [m.user_id, Number(m.cota)]));
// Quanto cada pessoa tem a receber (+) ou a pagar (-). Serve para qualquer número de pessoas.
function saldos() {
  const s = Object.fromEntries(S.membros.map((m) => [m.user_id, 0])), ordem = Object.fromEntries(S.membros.map((m) => [m.user_id, m.ordem]));
  const lancar = (d) => {
    if (!d.pago_por) return; // conta conjunta: não muda quem deve a quem
    const v = Number(d.valor); s[d.pago_por] += v;
    if (d.dono) { s[d.dono] -= v; return; }
    const partes = Object.entries(d.divisao || divisaoAtual()).filter(([, c]) => Number(c) > 0).sort((a, b) => ordem[a[0]] - ordem[b[0]]);
    let resta = v; // a última pessoa fica com a sobra do arredondamento, para sempre fechar o total
    partes.forEach(([p, c], i) => { const x = i === partes.length - 1 ? resta : cent(v * Number(c) / 100); s[p] -= x; resta = cent(resta - x); });
  };
  const hoje = mesHoje();
  // Compra parcelada: a dívida cresce mês a mês, conforme as parcelas chegam.
  for (const d of S.despesas) if (d.parcelas > 1) fatias(d).filter((x) => x.mes <= hoje).forEach(lancar); else lancar(d);
  for (const c of S.cobrancas) if (c.pago_em) lancar(c); // quem pagou a fatura do conjunto do próprio bolso pagou tudo
  // Quem depositou mais que a sua parte na conta conjunta, e o outro menos, acerta a dívida.
  const [p1, p2] = dupla();
  for (const m of new Set(S.depositos.map((x) => x.mes.slice(0, 7)))) { const x = acertoNoDeposito(m); if (x) { s[p1.user_id] += x; s[p2.user_id] -= x; } }
  for (const x of S.acertos) { s[x.de] += Number(x.valor); s[x.para] -= Number(x.valor); }
  for (const p in s) s[p] = cent(s[p]);
  return s;
}
// Entre duas pessoas. Positivo: a pessoa 2 deve à pessoa 1. Negativo: o contrário.
const saldo = () => saldos()[dupla()[0].user_id];

// ---------- contas fixas ----------
const conta = (id) => S.contas.find((c) => c.id === id);
// O mesmo identificador nos dois celulares: a conta de um mês nunca nasce duas vezes.
const idCobranca = (ct, m) => ct.id.slice(0, 30) + m.replace("-", "");
const vence = (ct, m) => { const [a, b] = m.split("-").map(Number); return m + "-" + doisD(Math.min(ct.dia, new Date(a, b, 0).getDate())); };
const previsto = (ct) => {
  if (ct.valor_previsto) return Number(ct.valor_previsto);
  const u = S.cobrancas.filter((c) => c.conta_id === ct.id && c.valor > 0).sort((a, b) => b.mes.localeCompare(a.mes)).slice(0, 3);
  return u.length ? cent(somar(u) / u.length) : null;
};
function contasDoMes(m) {
  return S.contas.map((ct) => {
    const c = S.cobrancas.find((x) => x.conta_id === ct.id && x.mes.startsWith(m));
    if (!c && !(ct.inicio.slice(0, 7) <= m && (!ct.fim || m < ct.fim.slice(0, 7)) && (!ct.meses || ct.meses.includes(Number(m.slice(5)))))) return null;
    return { ct, c, mes: m, valor: c ? Number(c.valor) : previsto(ct), vencimento: c?.vencimento || vence(ct, m), paga: !!c?.pago_em };
  }).filter(Boolean).sort((a, b) => a.vencimento.localeCompare(b.vencimento) || porNome(a.ct, b.ct));
}
const diasAte = (d) => Math.round((new Date(d + "T12:00") - new Date(dataLocal() + "T12:00")) / 864e5);
const quando = (d) => { const n = diasAte(d); return n < -1 ? `venceu há ${-n} dias` : n === -1 ? "venceu ontem" : n === 0 ? "vence hoje" : n === 1 ? "vence amanhã" : n <= AVISO_DIAS ? `vence em ${n} dias` : `vence em ${dataBR(d).slice(0, 5)}`; };
const AVISO_DIAS = 5;
// Contas ainda não pagas até o mês indicado, da mais antiga para a mais nova.
function abertas(ate) {
  const l = [], ini = S.contas.reduce((m, c) => c.inicio.slice(0, 7) < m ? c.inicio.slice(0, 7) : m, ate);
  for (let m = ini; m <= ate; m = mesSoma(m, 1)) l.push(...contasDoMes(m).filter((x) => !x.paga));
  return l;
}
const aVencer = () => abertas(mesSoma(mesHoje(), 1)).filter((x) => diasAte(x.vencimento) <= AVISO_DIAS);
// O que vai sair do bolso em um mês futuro: contas do mês (com a fatura inteira) e parcelas nos cartões de cada um.
function previsao(m) {
  const todas = contasDoMes(m), cs = todas.filter((x) => !x.paga), ps = parceladas().filter((d) => !soControle(d)).flatMap(fatias).filter((x) => x.mes === m);
  for (const ct of S.contas.filter((c) => c.fatura)) {
    const l = somar(comprasDaFatura(ct.id, m)), x = cs.find((y) => y.ct === ct);
    if (x) x.valor = Math.max(x.valor || 0, l) || null;
    else if (l && !todas.some((y) => y.ct === ct)) cs.push({ ct, valor: l }); // cartão encerrado ou que só começa depois
  }
  const parcelas = somar(ps), total = cent(cs.reduce((t, x) => t + (x.valor || 0), 0) + parcelas);
  return { m, cs, ps, parcelas, total, semValor: cs.filter((x) => !x.valor).length };
}

// ---------- conta conjunta ----------
// Todo mês: os dois depositam, a conta paga as despesas e, no fim, a sobra vai para o investimento.
const idDeposito = (pessoa, m) => (pessoa || dupla()[0].casa_id || uuid()).slice(0, 30) + m.replace("-", "");
const depositosDe = (m) => dupla().map((p) => S.depositos.find((x) => x.tipo === "deposito" && x.pessoa === p.user_id && x.mes.startsWith(m)));
const fechamentoDe = (m) => S.depositos.find((x) => x.tipo === "fechamento" && x.mes.startsWith(m));
// Quanto os depósitos do mês mudam a dívida, a favor da pessoa 1. Só vale quando os dois depositaram.
function acertoNoDeposito(m, combinado = false) {
  const [a, b] = depositosDe(m);
  if (!a || !b || (!combinado && !(a.feito_em && b.feito_em))) return 0;
  return cent(((a.valor - a.base) - (b.valor - b.base)) / 2);
}
// Saldo que veio do mês anterior. Com a conta zerada no fechamento, é zero; negativo, é falta.
const saldoAnterior = (m) => { const f = fechamentoDe(mesSoma(m, -1)); return f ? cent(f.base - f.valor) : 0; };
function contaConjunta(m) {
  const vem = saldoAnterior(m), ds = depositosDe(m).filter(Boolean), entrou = somar(ds.filter((d) => d.feito_em)), saiu = somar(doMes(m).filter((d) => !d.pago_por));
  const abertasConj = (m === mesHoje() ? abertas(m) : contasDoMes(m).filter((x) => !x.paga)).filter((x) => !(x.c ? x.c.pago_por : x.ct.pago_por));
  const falta = cent(abertasConj.reduce((t, x) => t + (x.valor || 0), 0)), pendente = somar(ds.filter((d) => !d.feito_em)), saldo = cent(vem + entrou - saiu);
  return { vem, entrou, saiu, saldo, falta, pendente, fim: cent(saldo + pendente - falta) };
}
// Quanto cada um precisa depositar para cobrir o mês.
function calcularDeposito(m) {
  const [a, b] = dupla(), casa = divisaoAtual(), linhas = [], parte = (v, d) => { const x = cent(v * Number(d[a.user_id]) / 100); return [x, cent(v - x)]; };
  const cs = previsao(m).cs, todas = contasDoMes(m).map((x) => cs.find((y) => y.ct === x.ct) || x).filter((x) => !(x.c ? x.c.pago_por : x.ct.pago_por));
  let resto = 0, sem = 0;
  for (const x of todas) { if (!x.valor) { if (!x.paga) sem++; } else if (x.ct.divisao) linhas.push([x.ct.nome, ...parte(x.valor, x.ct.divisao)]); else resto = cent(resto + x.valor); }
  if (resto) linhas.push([linhas.length ? "Outras contas fixas" : "Contas fixas", ...parte(resto, casa)]);
  const antes = mesSoma(m, -1), outros = ui.outros[m] ?? somar(doMes(antes).filter((d) => !d.pago_por && !d.cobranca));
  if (outros) linhas.push(["Outros gastos", ...parte(outros, casa)]);
  const falta = Math.max(0, -saldoAnterior(m)); if (falta) linhas.push([`Falta de ${mesNome(antes, { month: "long" })}`, ...parte(falta, casa)]);
  const base = [1, 2].map((i) => cent(linhas.reduce((t, l) => t + l[i], 0)));
  // Dívida de hoje, já contando depósitos combinados em outros meses que ainda não foram feitos.
  const pend = [...new Set(S.depositos.map((x) => x.mes.slice(0, 7)))].filter((x) => x !== m).reduce((t, x) => t + acertoNoDeposito(x, true) - acertoNoDeposito(x), 0);
  const divida = cent(saldo() + pend - acertoNoDeposito(m)), acerto = divida > 0 ? Math.min(divida, base[0]) : Math.max(divida, -base[1]);
  return { linhas, base, acerto, resta: cent(Math.abs(divida - acerto)), valores: [cent(base[0] - acerto), cent(base[1] + acerto)], outros, sem, foraDaConta: contasDoMes(m).filter((x) => x.c ? x.c.pago_por : x.ct.pago_por).length };
}

// ---------- marca ----------
// Desenhos vetorizados a partir de IDV-ICONE.png e IDV-BASTOS.png: ficam nítidos em qualquer tamanho.
const SIMBOLO = `<svg class="simbolo" viewBox="0 0 391 462" aria-hidden="true"><defs><linearGradient id="gSimbolo" gradientUnits="userSpaceOnUse" x1="40" y1="462" x2="371" y2="90"><stop stop-color="#0077ff"/><stop offset=".5" stop-color="#00e5ee"/><stop offset="1" stop-color="#00ff88"/></linearGradient></defs><path fill="url(#gSimbolo)" fill-rule="evenodd" d="M52.4 462.2C40.7 460.5 32.4 451.6 31.5 439.8C31.2 435.9 31.3 328.4 31.6 327.7C31.9 327 32.4 327 33.5 327.7C37.1 329.7 47.2 334.2 52.5 336.2C53.7 336.7 54.9 337.3 55.2 337.5C55.6 338 55.6 341 55.7 387.2L55.8 436.4L56.2 437C56.5 437.3 56.9 437.8 57.3 437.9C58 438.3 249.6 438.6 259 438.3C303.4 436.6 342.3 410.5 360.4 370.1C380.1 326.3 365.3 274.1 325 245.2C321.8 242.9 321.6 242.9 320.9 245.8C315.3 267.7 296 285.4 273.6 288.9C256.8 291.5 243.1 288.3 226 277.7C219.3 273.5 217.9 272.4 205.1 262C196.7 255 197.1 255.9 200.6 252.8C201.6 251.9 204.6 248.9 207.3 246.1C213.3 239.9 212.9 239.9 218.5 245.1C235.6 261.1 250.1 268.2 264.9 267.7C300.8 266.6 312.9 221.3 282.3 202.9C265.9 193 245.4 197.4 223.6 215.5C215.9 222 209.7 227.4 202.8 234C200.5 236.1 197.7 238.7 196.5 239.8C195.3 240.8 192.1 243.7 189.4 246.3C186.6 248.8 182.6 252.4 180.5 254.3C178.3 256.2 175.6 258.6 174.6 259.6C167.1 266.4 157.1 274.9 150.6 279.8C149.5 280.7 148.9 280.5 146.8 278.4C143.4 275.1 138.6 271.7 134.6 269.5C131.1 267.7 131 267.8 142.2 258.5C144.7 256.5 147.5 254.1 148.5 253.1C149.5 252.2 152.3 249.8 154.6 247.8C160.5 242.7 163 240.5 167.6 236.1C169.8 234 173.1 231 174.9 229.5C176.7 227.9 180 224.8 182.4 222.6C184.7 220.4 187.8 217.6 189.2 216.4C190.7 215.1 193.3 212.7 195.2 211C209.5 197.3 227 185 238.6 180.4C269.3 168.2 301.7 180.1 316.1 208.7C318.3 213.1 317.9 213.1 323.1 207.9C347.3 183.8 358.5 151.5 354 119C353.2 113.5 352.7 110.9 351.2 105.6C341.3 70.1 314 41 280.1 30C276.1 28.7 275.1 28.4 271.5 27.5C265.7 26.1 262.9 25.6 253.9 24.7C250.1 24.4 59 24.1 57.9 24.5C57.4 24.6 56.8 25.1 56.5 25.4L55.9 26L55.7 80.8L55.6 135.5L55.1 136C54.8 136.2 51.9 137.5 48.6 138.9C45.3 140.2 40.4 142.4 37.6 143.8C32.2 146.4 31.9 146.5 31.6 145.8C31.3 145.2 31.2 27.8 31.5 23.6C32.3 12.1 39.3 3.6 50.2 0.8L53.1 0.1L152.4 0.1L251.6 0.1L256.5 0.7C312.3 7.3 354.4 41 372.1 93.2C381.3 120.3 380.3 151.4 369.4 179.1C363.6 194 354 208.7 342.1 220.8C339.4 223.5 337.2 225.8 337.2 225.9C337.2 226.4 338 227.1 339.8 228.3C358.9 240.7 378 267 385.8 291.6C402.4 344.1 382.1 402.9 335.9 436C313 452.4 288.1 461.1 260.5 462.2C254 462.5 54.3 462.5 52.4 462.2zM164.2 429C151.8 426.9 147.3 411.5 156.5 402.9C163.9 396.1 176.2 398.4 180.5 407.3C186 418.8 176.7 431.1 164.2 429zM238.3 428.2C221.7 423.9 225.1 400.4 242.4 400.4L245.9 400.4L248.1 401.5C263.3 408.9 254.8 432.3 238.3 428.2zM152.4 388.6C147.9 387.5 145.4 384.8 144.3 379.9C144 378.6 143.5 376.7 143.1 375.5C142.8 374.3 141.9 371.1 141.1 368.4C140.4 365.6 139.3 361.8 138.8 359.9C138.2 357.9 137.4 355.1 137 353.5C136.6 351.9 135.6 348.7 135 346.2C134 342.8 127.6 319.2 126.8 315.9C123.6 303.4 123.6 303.4 118.7 302.8C107.4 301.2 106.1 300.9 103.8 299.4C96.9 294.8 99.7 283.4 108.1 282.2C111.8 281.7 130.9 284.9 134.4 286.6C138.1 288.5 138.7 289.4 141.4 299.4C142 301.6 143 305.3 143.7 307.8C144.9 311.6 147.2 320 147.7 322.1C147.8 322.5 148.2 323.7 148.5 324.6C148.9 326.2 151.7 336 152.8 340C153 340.9 153.7 343.5 154.4 345.9C155 348.2 155.6 350.5 155.8 350.9C156.1 352.4 157.8 358.5 158.8 362C160.7 368.6 161.3 370.5 161.8 371L162.2 371.5L173.3 371.5C179.4 371.5 184.6 371.6 184.9 371.6C186.6 372 247.6 371.8 247.9 371.4C248.5 370.8 249.9 366.6 252.8 356.1C253.3 354.1 254.1 351.2 254.5 349.9C255 348.5 255.7 346 256.2 344.4C256.6 342.7 257.3 340.4 257.7 339.1C260.3 331.3 260.3 330.9 259.4 330.5C258.9 330.3 241.9 330.3 212.3 330.3C173.5 330.3 165.9 330.2 165.6 329.9C165.4 329.7 164.4 327 163.5 323.7C162.5 320.5 161.4 316.8 161 315.4C160.3 313.3 160.2 312.9 160.5 312.6C161.1 312.1 273.1 312.1 274.9 312.6C276.5 313.1 278.6 314.5 279.5 315.8C281.8 319 281.6 322.3 278.1 334.8C274.4 348.3 270.9 360 267.6 370.1C266.7 373 265.5 376.9 264.9 378.8C263.1 385 261.2 387.2 256.6 388.4C254.5 388.9 154.6 389.2 152.4 388.6zM69.8 314.6C0.3 307.2 -25 217.8 30.1 174.9C63.6 148.8 104.6 152.5 146.6 185.4C147.9 186.4 150.4 188.3 152.2 189.8C154.1 191.2 158 194.4 160.9 196.9C163.8 199.4 167.9 202.9 170.1 204.8C177.9 211.4 177.6 210.5 173.3 214.3C171.6 215.8 168.9 218.2 167.4 219.6C159.4 227 161 227.2 149.8 217C106.8 178.2 69.1 171.3 40.7 196.9C18.7 216.7 18 254 39.1 275.1C50.4 286.3 62.6 291.3 79.7 291.4C87.9 291.5 87.4 291.4 87.6 293.2C88.5 299.3 91.2 305.4 95.1 310.4C96.7 312.4 96.5 312.9 93.4 313.5C87 314.8 76.3 315.3 69.8 314.6zM174.1 162.1L173.5 161.7L173.5 153.1L173.5 144.5L174 144.3C174.7 143.9 191.1 143.9 191.4 144.3C191.7 144.5 191.8 146.8 191.8 153.2L191.8 161.7L191.2 162.1C190.7 162.4 189.5 162.5 182.6 162.5C175.8 162.5 174.5 162.4 174.1 162.1zM208.7 162.3C204 162.3 202.2 162.2 202.1 161.9C201.6 161.4 201.5 145.1 201.9 144.5L202.3 144L210.9 144C221.4 144 220.1 142.7 220 153.2C220 163.6 221.4 162.4 208.7 162.3zM302.9 149.3C301.3 148.9 298.5 147.2 294.9 144.3C292.8 142.8 290.4 140.9 289.5 140.3C288.6 139.7 286.5 138.1 284.9 136.8C280.8 133.6 270.3 125.6 245 106.7C225.6 92.2 220.8 88.6 211 81.3C209.1 80 205.5 77.1 202.9 75C197.5 70.7 196.8 70.2 196 70.8C195.8 71 192.9 73.2 189.6 75.6C186.4 78.1 183 80.6 182.2 81.2C180.2 82.6 153.4 102.7 150.4 105.1C149.1 106 145.2 109 141.6 111.7C138.1 114.4 132.7 118.5 129.6 120.8C126.6 123 121.5 126.9 118.2 129.2C115 131.6 110.9 134.8 109 136.2C102.1 141.7 99.9 143.1 96.9 143.9C89.6 145.8 81.6 139.8 82.4 132.9C82.9 128.7 84.6 126.9 96.9 118.1C99.3 116.3 104.4 112.5 108.1 109.6C111.8 106.8 117.2 102.7 120 100.7C124.5 97.3 135.3 89.2 148 79.6C191.2 47.1 192.4 46.3 196.5 46.2C200 46.2 201.3 47 213 55.8C232.4 70.2 235.5 72.6 239 75.3C241.1 76.9 244.1 79.2 245.8 80.4C247.5 81.7 251.9 85 255.6 87.8C259.3 90.6 262.6 93 262.8 93.1C263.7 93.4 263.8 92.9 263.8 81.1L263.8 69.5L264.2 69L264.8 68.5L274.4 68.5C282.8 68.5 284 68.5 284.4 68.9C284.8 69.3 284.8 68.2 284.8 94.6C284.7 111.8 284 109.3 290.4 113.9C304.8 124.5 313.4 131.3 315 133.6C320.1 141.2 312.1 151.7 302.9 149.3zM173.9 134.2C173.3 133.9 173.3 117 173.9 116.5C174.5 116 191.2 116 191.5 116.5C192 117.2 191.8 133.6 191.4 134.1C190.9 134.6 174.7 134.7 173.9 134.2zM202.2 134.2C201.8 134 201.8 133.3 201.8 125.2C201.8 117.2 201.8 116.5 202.2 116.3C203 115.9 218.8 115.9 219.4 116.4L220 116.8L220 125.4L220 134L219.5 134.2C218.9 134.6 202.8 134.6 202.2 134.2z"/></svg>`;
const LETREIRO = `<h1><svg class="letreiro" viewBox="0 0 854 183" role="img" aria-label="BASTOS"><defs><linearGradient id="gLetreiro"><stop stop-color="#00f0ff"/><stop offset=".25" stop-color="#00c8ff"/><stop offset=".6" stop-color="#00ffb4"/><stop offset="1" stop-color="#00ff88"/></linearGradient></defs><path fill="url(#gLetreiro)" fill-rule="evenodd" d="M365 183.3C359.5 183.1 360 183.9 359.9 175.5C359.9 167.5 360.1 168 357.3 167.7C338.5 165.8 323.4 155.7 317 140.9C316.4 139.4 314.7 133.7 314.3 131.6C313.3 126.7 312.9 127 320.3 127L326.2 127L326.6 127.6C326.8 127.9 327.2 128.9 327.4 129.8C330.3 143.6 344 155.3 357.8 155.8L359.6 155.9L359.8 152.2C360.2 144.5 359.9 96.8 359.5 96.4C359.2 96.1 356.7 95.2 353.8 94.2C351 93.3 348.2 92.3 347.8 92.1C347.3 91.9 346.1 91.5 345.2 91.2C324 83 314.2 67.7 318.1 48.9C321.4 33 331.9 22.5 349.5 17.4C350.9 17 354 16.5 357.3 16C359.9 15.6 359.8 16.2 359.8 8.1C359.8 -0.8 359.1 0.1 365.4 0.2C371.6 0.3 371 -0.5 371 6.6C371 9.8 371.1 13.1 371.2 14L371.4 15.6L372.2 15.8C372.7 15.9 374.4 16.2 376 16.5C378.8 17 379.6 17.3 383 18.3C392.4 21.2 400.4 26.8 405.6 34.1C407.4 36.6 410.5 42.4 410.5 43.2C410.5 43.3 410.7 43.9 410.9 44.3C411.9 46.8 413.4 53.7 413.1 54.7C412.9 55.4 412.8 55.4 406.6 55.6C400.2 55.8 400.6 56 399.9 53.1C396.5 39.7 388.1 31.6 374.4 28.4C370.6 27.5 371 24.4 371 56.8C371 89.5 370.1 85.1 377.2 87.3C400 94.2 410.5 102 414.8 115.2C423.2 140.7 404.7 164.9 374.7 168C370.7 168.4 371 167.8 371 176L371 182.7L370.4 183.1C370.1 183.3 369.7 183.5 369.5 183.4C369.3 183.4 367.3 183.3 365 183.3zM617.7 170.2C607.8 166.6 606.8 152.9 616.2 148.4L617.9 147.6L621.2 147.6L624.6 147.6L626.3 148.4C639 154.4 630.9 174.8 617.7 170.2zM670.2 170.2C662.9 167.5 659.6 159.5 663.3 153.2C669.4 142.9 684.9 147.1 685.1 159C685.1 166.8 677.2 172.7 670.2 170.2zM797.9 169.9C781.8 168.3 768.4 160.3 761.1 148C760 146.2 759.8 146 758.9 145.7C745.4 142.1 742.4 125.5 754.1 119.4C768 112.2 780.5 128.2 770.9 140.8C769.8 142.3 770.1 143.1 772.9 146.6C787.7 164.6 824.1 163.6 836.7 144.9C847.3 129.1 840.4 111.3 820.8 103.7C816.7 102.1 813.9 101.2 813.2 101.2C813 101.3 812.1 101.9 811.3 102.6C802.4 110.3 791 106.6 786.8 94.5C786.3 93 786.3 93 782 91.4C760.6 83.6 751.3 72.3 751.3 54C751.2 32 769 15.5 794.6 13.7C798.9 13.4 804.6 13.6 807.6 14.2C808.7 14.4 810.3 14.6 811.1 14.8C818.1 16 826.3 19.9 832.3 25.2C834.9 27.3 838 31.2 840 34.5C841.9 37.7 842.4 38.2 843.6 38.5C861.3 42.9 856.5 68.8 838.5 65.8C828.4 64.1 823.8 50.9 830.6 43.2C832.1 41.6 832 41.3 830.3 38.8C813.9 14.3 767.2 21.6 762.2 49.3C759.7 63.7 767.4 75.3 783.4 81C789.4 83.1 789.6 83.1 791.4 81.5C799.5 74.1 815.5 79.5 815.5 89.7C815.5 90.4 816.5 91.1 818.8 92C819.9 92.4 821.4 93 822.1 93.3C822.7 93.5 823.8 94 824.6 94.3C841 101 849.6 110.6 851.6 124.5C855.6 151.5 830.1 173 797.9 169.9zM638 168.9C637.7 168.6 637.7 168.2 638.1 166.8C638.3 165.9 638.5 164.3 638.6 163.3C638.7 162.3 639 161.3 639.2 161.1C639.6 160.7 655.1 160.6 655.4 161C655.6 161.3 655.8 162.7 656.3 166.3C656.5 168 656.5 168.6 656.3 168.9C655.8 169.4 638.5 169.4 638 168.9zM250.8 168.8C230.8 168.8 228.6 168.7 228.3 168.4C228.1 168 228 162.3 228 145.3L228 122.6L227.5 122.2C226.7 121.6 204.6 121.6 203.9 122.2C203.5 122.5 203.5 124.5 203.5 145.4C203.5 162.8 203.4 168.2 203.2 168.4C202.8 168.9 153.2 168.9 152.8 168.5C152.4 168 152.4 111.5 152.8 110.7C153 110.4 154.8 108.3 156.9 106C158.9 103.7 161.1 101.3 161.7 100.6C163.6 98.3 163.5 96.1 163.5 128.4C163.5 150.4 163.6 157.2 163.8 157.5C164.3 158 192.6 157.9 193.1 157.4C193.5 157 193.5 154.6 193.5 134.9C193.5 122.7 193.6 112.6 193.7 112.4C193.8 112 195.9 112 215.5 112L237.2 112L237.5 112.5C237.7 112.8 237.8 120.3 237.8 134.9C237.8 148.3 237.9 157 238 157.2C238.4 157.9 266.9 157.9 267.5 157.3L268 156.9L268 128.3C268 97.5 267.9 98.8 269.3 100.3C272.6 103.7 278.2 109.9 278.6 110.6C279.2 111.7 279.2 168 278.6 168.5C278.1 168.9 278.2 168.9 250.8 168.8zM0.4 168.4C-0.2 167.8 -0.2 107.4 0.4 106.6L0.8 106L5.7 106C9.6 106 10.8 106.1 11.1 106.4L11.6 106.7L11.7 131.7L11.8 156.8L12.4 157C13.4 157.4 73 157.2 76.1 156.8C96.9 154.4 109.7 138.5 106 119.5C102.9 103.2 91.2 95.2 70.5 95.2C53.2 95.2 54.6 94.1 60.4 103.2C61.8 105.5 63.6 108.4 64.4 109.8C65.2 111.1 66.2 112.7 66.6 113.4C67.1 114.1 68.6 116.5 70 118.9C71.4 121.2 72.7 123.3 72.9 123.5C73.4 124.1 73.3 124.7 72.8 124.8C71.7 125.2 36.3 124.9 36 124.6C35.7 124.3 36.2 123.5 42 114.4C47.2 106.2 53.1 96.4 53.1 95.9C53.1 95.1 52.2 95.1 25.5 95C6.7 95 0.8 94.9 0.6 94.7C0.1 94.3 0.1 85 0.5 84.6C0.8 84.3 8.8 84.2 35.1 84.2C63 84.2 70 84.2 72.6 83.9C90.1 82 99.9 69.1 97.6 51.2C96 38.4 87.3 30 73.2 27.4L70.1 26.9L41.4 26.9C17.3 26.9 12.5 26.9 12.2 27.2C11.8 27.5 11.8 29.4 11.8 49.9C11.7 67.3 11.7 72.2 11.4 72.6C11 73.1 0.9 73.3 0.4 72.8C-0 72.3 -0 16.5 0.5 15.9C0.8 15.5 68 15.3 73.8 15.7C83 16.4 92.9 20.9 99.1 27.1C115.7 43.7 113.6 74.5 95.1 86C93.1 87.2 92.8 87.9 94 88.4C114.4 98 123.4 118.2 116.7 139.2C113 150.6 103.2 160.9 92.2 164.9C87.6 166.5 85.8 167 81.1 167.9L77.6 168.6L39.2 168.7C4.2 168.8 0.8 168.7 0.4 168.4zM490.3 168.4C490.1 168.2 490 161.4 490 139.1C490 111.8 490 110.1 489.6 109.7C489.2 109.4 488.3 109.3 485.4 109.2C478.9 109 478 108 478 100.4C478 94.7 479 95.2 469.6 95.2L461.9 95.3L460 97.2C453.6 103.8 444.4 100.6 444.4 91.8C444.4 83.2 453.7 80.3 460 86.8L462 88.8L469.7 88.8C479 88.8 478 89.4 478 83.5C478 75.5 478.7 74.7 486.5 74.6C492.7 74.4 492 75.5 492 65.4C492 56.2 492.2 57 489.7 54.5C483.9 48.7 487.5 39.7 495.5 39.7C503.7 39.7 507.1 48.7 501.2 54.6C500.2 55.6 499.4 56.6 499.2 57C498.9 57.7 498.9 73 499.2 73.9L499.5 74.5L503.7 74.5C512.2 74.5 513 75.3 513 83.5C513 89.3 512.1 88.7 521.2 88.8C529.4 88.8 529 88.8 530 87.3C535.1 79.8 546.4 82.9 546.4 91.8C546.3 100.2 537.1 103.5 531 97.3L529.2 95.4L527.4 95.2C524.2 94.9 514.1 95 513.7 95.3C513.3 95.6 513.2 96.3 513.1 100.2C512.9 108.3 512.1 109.2 505.4 109.2L501.8 109.2L501.3 109.9C500.9 110.5 500.9 112.6 501.1 139.3C501.2 161.6 501.2 168.2 501 168.4C500.5 168.9 490.7 168.9 490.3 168.4zM623.7 163.4C626.9 161.7 627.1 157.1 624.1 154.8C619.1 151.1 613.2 158.9 618 162.8C619.5 164 622 164.3 623.7 163.4zM676.2 163.3C680.3 160.4 678.5 153.9 673.6 153.9C668.2 153.9 666.4 161.7 671.2 163.7C672.4 164.2 675.3 163.9 676.2 163.3zM374.8 155.9C405.9 151.5 414.8 118.2 388.4 105.1C384 102.9 372.7 98.8 371.6 99L371.1 99.1L371.1 127.2C371 153.1 371 155.4 371.4 155.8C371.9 156.3 371.6 156.3 374.8 155.9zM601.1 153.4C596.6 150.3 589.2 142.9 585.2 137.5C579.3 129.4 575.4 120.8 572.1 108.5C571.7 107.1 571.1 103.5 570.7 100.9C570 95.9 570.3 84.6 571.1 80C571.3 78.8 571.7 76.9 571.9 75.8C572.1 74.6 572.5 73.4 572.7 73L573 72.5L576.6 72.6C581.2 72.9 581 72.5 580.2 77.7C578.7 86.9 578.8 96.6 580.3 104.1C581.2 108.5 582.3 112.1 584.3 117.1C584.6 117.8 584.9 118.7 585.1 119.1C588.4 127.4 597.3 139.2 604.7 145.2C607 146.9 607 147.1 605.9 148.8C605.5 149.5 604.6 151 604.1 152C602.9 154.2 602.6 154.3 601.1 153.4zM692.5 153.7C692.2 153.6 691.4 152.4 690.6 151.1C689.8 149.8 688.9 148.4 688.7 148C688.1 147.1 688.2 146.9 690.6 144.8C726.2 114.8 723 59.3 684.1 33.3C656.3 14.7 617.4 20.4 596.6 46.1C594.2 49 594.7 48.8 589.7 48.6C583.6 48.4 583.7 48.4 585.7 45.4C595.1 31 611.9 19.4 629.4 15.3C633.8 14.2 635.2 14 638.6 13.6C656.6 11.6 674.4 15.8 689.3 25.7C701.9 34 713.8 48.7 718.6 61.8C731.4 96.3 722.5 130.7 695 152.5C693.5 153.8 692.9 154 692.5 153.7zM618 141.5C610.8 140.5 606.9 133 610.3 126.5C610.6 125.9 610.8 125.1 610.8 124.6C610.8 124.1 601 93.8 599.1 88.8C598.9 88.3 597.4 83.5 595.6 78.2C591.2 64.7 591.1 64.5 589.4 64.1C589 64 585.2 63.9 581.1 63.8C574.3 63.6 573.5 63.5 572.6 63.1C569.7 61.6 569.3 58.3 571.8 56.5L572.9 55.7L578.4 55.8C592.1 56.2 595.8 57 597.8 60.2C598.6 61.5 602.4 72.4 608 89.8C609.4 94.1 611 98.9 611.5 100.5C612 102.1 612.9 104.9 613.5 106.8C614.1 108.6 615 111.4 615.5 113C616 114.6 616.5 116.2 616.6 116.5C617 118.2 617.9 118.3 625.2 117.4C626.8 117.2 629.6 116.9 631.5 116.7C633.4 116.6 635.7 116.4 636.6 116.2C637.6 116.1 640 115.9 642 115.7C644 115.6 646.3 115.4 647.1 115.3C648 115.1 650.2 114.9 652.1 114.8C654 114.6 656.3 114.4 657.1 114.3C658 114.1 659.6 114 660.9 113.9C662.1 113.8 664.6 113.6 666.4 113.4C668.2 113.2 671.3 112.9 673.3 112.8C677.6 112.5 678.1 112.3 678.8 110.8C679.2 109.7 681.7 102.3 683 98.2C684.4 93.6 686.6 86.6 687.3 84.5C688.5 81 693.3 81.4 649.5 81.2L611.8 81.1L611.3 80.6C610.2 79.5 608.9 74.6 609.5 73.5L609.8 73L651.7 73L693.6 73L694.9 73.6C698.2 75.1 698.4 77.6 695.9 85.1C695.7 85.7 695.2 87.1 694.9 88.4C694.5 89.6 694 91.1 693.9 91.6C693.7 92.2 693.1 94.1 692.5 96C689.5 105.5 685.7 116.5 685 117.6C683.8 119.3 680.5 120.3 675.4 120.6C673.9 120.7 671.3 120.9 669.8 121.1C668.2 121.3 665.5 121.6 663.8 121.7C662 121.9 660 122.1 659.1 122.2C658.3 122.4 656 122.6 654.1 122.7C652.2 122.9 650 123.1 649.1 123.2C648.3 123.4 646.6 123.5 645.4 123.6C644.1 123.7 641.9 123.9 640.4 124.1C638.9 124.3 636 124.6 634.1 124.7C632.2 124.9 629.8 125.1 628.9 125.2C627.9 125.4 625.4 125.6 623.4 125.8C618.3 126.1 615.6 128.9 617.3 132.2C618.1 133.7 615.6 133.6 650.7 133.8L682.9 133.9L683.8 134.5C686.3 136.3 686.2 139.4 683.5 141L682.6 141.6L651 141.7C633.6 141.7 618.8 141.6 618 141.5zM763.6 137.1C769.5 133.4 766.3 124.3 759.6 125.5C754 126.6 753 134.1 758 137.1C759.6 138 762.1 138 763.6 137.1zM138.9 102.8C134.9 99.1 134.9 99.3 137.2 96.8C141.6 91.7 151.6 81 156 76.4C157.3 75 160.5 71.6 163 68.9C168.1 63.4 176.7 54.1 180 50.6C186.3 44 191.3 38.6 197.6 31.8C200 29.2 203.4 25.6 205.2 23.6C207.1 21.7 210.1 18.5 212 16.6C216 12.3 215.3 12.3 218.8 16C220.4 17.7 223.3 20.9 225.4 23.1C227.5 25.3 231.1 29.2 233.4 31.7C245.5 44.9 244.5 44.6 244.5 34.9C244.5 30.2 244.6 27.3 244.8 27L245 26.5L257 26.5C265.9 26.5 269 26.6 269.2 26.8C269.4 27 269.5 32.2 269.5 48.5L269.5 70L271.3 72.1C273.4 74.4 281 82.7 283.5 85.4C291.6 94 296 98.8 296 99.3C296 99.5 290 105.5 289.4 105.8C288.9 106.1 288.2 105.5 275.9 92.4C271.2 87.4 265.2 81.1 262.6 78.4C258.3 73.8 251.9 67 243.5 58C241.8 56.2 238.1 52.2 235.2 49.3C232.4 46.3 227 40.5 223.2 36.3C215.4 27.9 215.9 28.3 214.1 30.1C209.2 35.2 201.5 43.2 198.6 46.4C195.1 50.2 183.7 62.5 180.1 66.2C179 67.4 176.1 70.5 173.6 73.1C171.1 75.7 167.5 79.6 165.6 81.6C163.7 83.7 160.7 86.9 159 88.8C157.3 90.6 154.1 94 152 96.2C141.5 107.5 143 106.7 138.9 102.8zM803.9 98.2C806.3 97 807.7 94.7 807.7 91.9C807.8 84.3 797.3 83 794.9 90.3C793.1 95.5 798.8 100.5 803.9 98.2zM359.7 82C360.2 81.2 360.1 29.6 359.7 28.7C358.6 26.7 348 29.7 341.8 33.8C328.7 42.6 326.5 62.2 337.5 72.1C341.6 75.7 346.4 78.3 354.6 81.2C358.8 82.6 359.4 82.7 359.7 82zM843.5 58C847.8 56 848.6 50.4 845 47.5C840.6 44 834.9 47.1 835.3 52.8C835.6 57 839.8 59.6 843.5 58zM439.2 26.5C438.7 26.2 438.5 15.9 439 15.6C439.3 15.4 551.7 15.4 552 15.6C552.4 15.9 552.3 26.1 551.9 26.5C551.6 26.8 439.9 26.9 439.2 26.5z"/></svg></h1><p class="slogan">Inteligência para o dia a dia</p>`;

// ---------- telas ----------
const app = $("#app");
let quadro = ""; // o que a tela mostra agora, para só redesenhar quando algo mudou
const situacaoAtual = () => [conexao, deOutros, fila.map((o) => o.n), atencao.map((x) => x.id), JSON.stringify(versoes)].join("|");
function desenhar() {
  quadro = situacaoAtual();
  if (remoto && !sessao.ler()) return telaEntrar();
  if (!S.casa || S.membros.length < 2) {
    app.innerHTML = `<div class="entrar">${LETREIRO}<p class="fraco">${semCasa ? "Seu login funciona, mas ainda não está ligado a uma casa. Siga o passo “Ligar os dois logins” do guia de instalação." : conexao !== "ok" ? "Sem conexão com o servidor. É preciso internet no primeiro acesso." : "Buscando os dados da casa…"}</p>
      <button class="btn leve cheio" data-a="recarregar">Tentar de novo</button><button class="btn perigo cheio" data-a="sair">Sair</button></div>`;
    return;
  }
  const foco = document.activeElement?.id, pos = document.activeElement?.selectionStart;
  const pend = fila.length;
  const situacao = !remoto ? "" : conexao === "banco" ? "Falta atualizar o banco de dados" : pend && conexao === "ok" ? "Salvando…" : pend ? `${pend} ${pend === 1 ? "alteração espera" : "alterações esperam"} ${conexao === "servico" ? "o servidor voltar" : "conexão"}` : conexao === "servico" ? "O servidor não respondeu" : conexao === "fora" ? "Sem conexão" : "Tudo salvo";
  const faltam = S.produtos.filter((p) => p.status !== "tem").length, vencendo = aVencer().length;
  const botao = (id, rot, sel = "") => `<button data-a="aba" data-v="${id}" ${ui.aba === id ? 'aria-current="page"' : ""}>${IC[id]}${rot}${sel}</button>`;
  app.innerHTML = `<header>${SIMBOLO}<div class="t"><h1>BASTOS</h1><p class="slogan">Inteligência para o dia a dia</p></div>
      <button class="redondo" data-a="ajustes" aria-label="Ajustes">${IC.ajustes}</button></header>
    <p class="situacao"><span>${esc(S.casa.nome)}</span>${situacao ? `<span class="${situacao === "Tudo salvo" ? "ok" : situacao === "Salvando…" ? "" : "alerta"}">${situacao}</span>` : ""}</p>
    ${remoto ? "" : `<div class="demo">Demonstração com dados inventados. Pode mexer à vontade: nada é salvo.</div>`}
    ${atencao.length ? `<button class="demo atencao" data-a="atencao"><b>${atencao.length} ${atencao.length === 1 ? "alteração precisa" : "alterações precisam"} da sua decisão</b><span>Ver</span></button>` : ""}
    ${deOutros ? `<div class="demo">${deOutros} ${deOutros === 1 ? "alteração" : "alterações"} de outra pessoa ${deOutros === 1 ? "espera" : "esperam"} neste celular. ${deOutros === 1 ? "Só sobe" : "Só sobem"} quando ela entrar aqui com o próprio login.</div>` : ""}
    <main>${{ painel: telaPainel, despesas: telaDespesas, contas: telaContas, despensa: telaDespensa, compras: telaCompras }[ui.aba]()}</main>
    <nav><div>${botao("painel", "Painel")}${botao("despesas", "Despesas")}${botao("contas", "Contas", vencendo ? `<span class="sel">${vencendo}</span>` : "")}
      <button class="mais" data-a="mais" aria-label="Adicionar"><span>${IC.mais}</span></button>
      ${botao("despensa", "Despensa")}${botao("compras", "Compras", faltam ? `<span class="sel">${faltam}</span>` : "")}</div></nav>`;
  const viga = $(".viga"); // a gangorra parte da posição anterior e se inclina até a nova
  if (viga) { viga.getBoundingClientRect(); incAntes = viga.dataset.inc; viga.style.transform = `rotate(${incAntes}deg)`; document.querySelectorAll(".prato").forEach((p) => { p.style.transform = `rotate(${-incAntes}deg)`; }); } // os pratos giram ao contrário para ficar na horizontal
  if (foco && ["busca", "novoItem"].includes(foco)) { const e = document.getElementById(foco); e?.focus(); try { e.setSelectionRange(pos, pos); } catch { /* campo sem seleção */ } }
}
function telaEntrar(erro = "") {
  app.innerHTML = `<form class="entrar" id="fEntrar">${LETREIRO}
    <label class="campo">E-mail<input id="eEmail" type="email" autocomplete="username" required></label>
    <label class="campo">Senha<input id="eSenha" type="password" autocomplete="current-password" required></label>
    ${erro ? `<div class="nota-erro">${esc(erro)}</div>` : ""}<button class="btn cheio">Entrar</button></form>`;
}
const seletorMes = () => `<div class="mes"><button class="redondo" data-a="mes" data-v="${mesSoma(ui.mes, -1)}" aria-label="Mês anterior">${IC.ant}</button><h2>${maiuscula(mesNome(ui.mes))}</h2>
  <button class="redondo" data-a="mes" data-v="${mesSoma(ui.mes, 1)}" aria-label="Próximo mês">${IC.prox}</button></div>`;

let incAntes = 0;
function telaPainel() {
  const [a, b] = dupla(), mes = doMes(ui.mes), total = somar(mes), [pa, pb] = pagos(mes);
  const dois = cent(pa + pb), conj = cent(total - dois);
  const inclina = dois ? Math.max(-11, Math.min(11, (pb - pa) / dois * 14)) : 0;
  const raio = (v) => dois ? 13 + 15 * Math.sqrt(v / dois) : 18; // o círculo cresce com o valor pago
  const prato = (p, v, x, n) => { const rr = raio(v); return `<g class="prato c${n}" style="transform-origin:${x}px 92px;transform:rotate(${-incAntes}deg)"><path d="M${x} 92v-9"/><path class="cuia" d="M${x - 36} 73h72l-7 10h-58z"/><circle class="pessoa" cx="${x}" cy="${71 - rr}" r="${rr}"/><text x="${x}" y="${71 - rr}" dy=".36em" font-size="${(rr * .95).toFixed(1)}">${esc(p.nome.trim().charAt(0).toUpperCase())}</text><circle class="eixo" cx="${x}" cy="92" r="4.5"/></g>`; };
  const dif = cent(Math.abs(pa - pb));
  const s = saldo(), deve = s > 0 ? b : a, recebe = s > 0 ? a : b;

  const ant = doMes(mesSoma(ui.mes, -1)), parcial = ui.mes === dataLocal().slice(0, 7), nAnt = mesNome(mesSoma(ui.mes, -1), { month: "long" });
  const cats = Object.entries(mes.reduce((o, d) => (o[d.categoria] = (o[d.categoria] || 0) + Number(d.valor), o), {})).sort((x, y) => y[1] - x[1]);
  const maior = cats[0]?.[1] || 1;
  const comp = (c, v) => {
    const x = somar(ant.filter((d) => d.categoria === c)), d = cent(v - x);
    if (!x) return "";
    return `<small>${parcial ? `${maiuscula(nAnt)} fechou em ${redondo(x)}` : Math.abs(d) < 1 ? `Igual a ${nAnt}` : `${redondo(Math.abs(d))} a ${d > 0 ? "mais" : "menos"} que em ${nAnt}`}</small>`;
  };
  const meses = [-5, -4, -3, -2, -1, 0].map((n) => { const m = mesSoma(ui.mes, n), l = doMes(m); return { m, p: pagos(l), t: somar(l) }; }), temConj = meses.some((x) => x.t - x.p[0] - x.p[1] > .01);
  const futuro = [1, 2, 3, 4, 5, 6].map((n) => previsao(mesSoma(mesHoje(), n))), teto = Math.max(...futuro.map((x) => x.total), 1), avisos = aVencer(), semDeposito = depositosDe(mesHoje()).filter((d) => d && !d.feito_em);
  const topo = Math.max(...meses.map((m) => m.t), 1), faltam = S.produtos.filter((p) => p.status !== "tem").length;

  return `${avisos.length || semDeposito.length ? `<section class="vencendo">${semDeposito.map((d) => `<button data-a="verConjunta" data-v="${mesHoje()}"><span><b>Depósito de ${esc(nome(d.pessoa))}</b> na conta conjunta</span><span class="num">${reais(d.valor)}</span></button>`).join("")}${avisos.slice(0, 3).map((x) => `<button data-a="cobranca" data-v="${x.ct.id}|${x.mes}"><span><b>${esc(x.ct.nome)}</b> ${quando(x.vencimento)}</span><span class="num">${x.valor ? reais(x.valor) : ""}</span></button>`).join("")}${avisos.length > 3 ? `<button data-a="aba" data-v="contas"><span>E mais ${avisos.length - 3}</span><span>Ver contas</span></button>` : ""}</section>` : ""}
  ${seletorMes()}
  <section class="bloco gang"><h2 class="tit">${IC.balanco}Balanço do casal</h2><div class="total num">${reais(total)}</div><p class="fraco">gastos no mês</p>
    <svg viewBox="0 -4 360 150" role="img" aria-label="Balança: ${esc(a.nome)} pagou ${reais(pa)}, ${esc(b.nome)} pagou ${reais(pb)}">
      <g class="viga" data-inc="${inclina.toFixed(2)}" style="transform:rotate(${incAntes}deg)"><path class="haste" d="M66 89.5L180 84l114 5.5v5L180 100 66 94.5z"/>${prato(a, pa, 66, 1)}${prato(b, pb, 294, 2)}</g>
      <path class="base" d="M171 90a9 9 0 0 1 18 0l9 44h-36z"/><rect class="base" x="146" y="134" width="68" height="8" rx="3"/><circle class="eixo" cx="180" cy="92" r="4"/></svg>
    <div class="pesos">${[[a, pa], [b, pb]].map(([p, v]) => `<button data-a="verPessoa" data-v="${p.user_id}"><i class="ponto ${cor(p.user_id)}"></i>${esc(p.nome)} pagou<span class="num">${reais(v)}</span></button>`).join("")}</div>
    ${conj > 0 ? `<button class="conjunta" data-a="verPessoa" data-v="${CONJ}"><i class="ponto pc"></i>Conta conjunta pagou <b class="num">${reais(conj)}</b></button>` : ""}
    <p style="margin-top:8px">${!total ? "Nenhuma despesa neste mês." : !dois ? "Neste mês, só a conta conjunta pagou." : dif < .01 ? "Os dois desembolsaram o mesmo valor." : `<b>${esc((pa > pb ? a : b).nome)}</b> desembolsou ${reais(dif)} a mais.`}</p></section>

  <section class="bloco acerto"><div>${Math.abs(s) < .01 ? `<span class="num">Vocês estão quites</span><span class="fraco">Somando todos os meses</span>`
    : `<span class="num">${esc(deve.nome)} deve ${reais(Math.abs(s))} a ${esc(recebe.nome)}</span><span class="fraco">Somando todos os meses, já descontados os acertos</span>`}</div>
    <button class="btn ${Math.abs(s) < .01 ? "leve" : ""} menor" data-a="acertos">${Math.abs(s) < .01 ? "Ver acertos" : "Acertar"}</button></section>

  <section class="bloco"><h2 class="tit">${IC.barras}Despesas por mês</h2><div class="legenda">${[a, b].map((p) => `<span><i class="ponto ${cor(p.user_id)}"></i>${esc(p.nome)}</span>`).join("")}${temConj ? `<span><i class="ponto pc"></i>Conta conjunta</span>` : ""}</div>
    <div class="meses">${meses.map((x) => { const h = (v) => Math.round(v / topo * 104), c = cent(x.t - x.p[0] - x.p[1]); const r = `${mesNome(x.m)}: ${a.nome} ${reais(x.p[0])}, ${b.nome} ${reais(x.p[1])}${c > 0 ? `, conta conjunta ${reais(c)}` : ""}`;
      return `<button data-a="mes" data-v="${x.m}" aria-pressed="${x.m === ui.mes}" title="${esc(r)}" aria-label="${esc(r)}"><span class="topo">${x.t ? curto(x.t) : ""}</span>
      <span class="pilha">${c > 0 ? `<i class="pc" style="height:${h(c)}px"></i>` : ""}${x.p[1] ? `<i class="p2" style="height:${h(x.p[1])}px"></i>` : ""}${x.p[0] ? `<i class="p1" style="height:${h(x.p[0])}px"></i>` : ""}</span><span class="nm">${mesNome(x.m, { month: "short" }).replace(".", "")}</span></button>`; }).join("")}</div>
    <p class="fraco" style="margin-top:8px">Valores em reais. Toque em um mês para abrir.</p></section>

  <section class="bloco"><h2 class="tit">${IC.futuro}Próximos meses</h2>${futuro.some((x) => x.total || x.semValor) ? `<div class="legenda"><span><i class="ponto fx"></i>Contas do mês</span><span><i class="ponto pr"></i>Parcelas nos cartões individuais</span></div>
    <div class="meses">${futuro.map((x) => { const h = (v) => Math.round(v / teto * 104), f = cent(x.total - x.parcelas), r = `${mesNome(x.m)}: contas do mês ${reais(f)}, parcelas nos cartões individuais ${reais(x.parcelas)}`;
      return `<button data-a="futuro" data-v="${x.m}" title="${esc(r)}" aria-label="${esc(r)}"><span class="topo">${x.total ? curto(x.total) : ""}</span><span class="pilha">${x.parcelas ? `<i class="pr" style="height:${h(x.parcelas)}px"></i>` : ""}${f > 0 ? `<i class="fx" style="height:${h(f)}px"></i>` : ""}</span><span class="nm">${mesNome(x.m, { month: "short" }).replace(".", "")}</span></button>`; }).join("")}</div>
    <p class="fraco" style="margin-top:8px">Estimativa pelo que já está lançado. Toque em um mês para ver os itens.</p>` : `<p class="fraco">Cadastre as contas do mês e lance as compras parceladas para ver aqui o que vem pela frente.</p><button class="btn leve menor" style="margin-top:10px" data-a="aba" data-v="contas">Ir para Contas</button>`}</section>

  <button class="bloco leitor" data-a="cupom"><span class="tit">${IC.qr}Leitor de cupom</span><span class="visor"><span class="qr">${IC.qr}</span><i class="feixe"></i></span><span class="fraco">Escaneie o QR code da nota fiscal</span></button>

  <section class="bloco"><h2 class="tit">${IC.despensa}Despensa e compras</h2><div class="niveis">${[["pouco", "Tá pouco"], ["acabou", "Acabou"]].map(([st, rot]) => { const n = S.produtos.filter((p) => p.status === st).length;
      return `<button data-a="verEstoque" data-v="${st}"><span class="l"><span>${rot}</span><b>${n}</b></span><span class="tr ${st}"><i style="width:${S.produtos.length ? (n / S.produtos.length * 100).toFixed(1) : 0}%"></i></span><small>de ${S.produtos.length} ${S.produtos.length === 1 ? "produto" : "produtos"}</small></button>`; }).join("")}</div>
    <button class="atalho" data-a="aba" data-v="compras">${IC.compras}<span><b>Lista de compras</b><small>${faltam ? `${faltam} ${faltam === 1 ? "item" : "itens"} para comprar` : "Nada para comprar"}</small></span>${IC.prox}</button></section>

  <section class="bloco"><h2 class="tit">${IC.pizza}Para onde foi</h2>${cats.map(([c, v]) => `<button class="cat" data-a="verCat" data-v="${esc(c)}"><span class="l"><span>${esc(c)}</span><span class="v">${reais(v)}</span></span>
    <span class="tr"><i style="clip-path:inset(0 ${Math.min(99, 100 - v / maior * 100).toFixed(1)}% 0 0 round 0 4px 4px 0)"></i></span>${comp(c, v)}</button>`).join("") || `<p class="fraco">As categorias aparecem quando houver despesas.</p>`}</section>`;
}

function telaDespesas() {
  const b = semAcento(ui.busca), dia = (d) => d.parcela ? "parcelas" : d.data; // as parcelas do mês ficam juntas, no alto
  const cats = [...new Set([...doMes(ui.mes).map((d) => d.categoria), ...(ui.cat ? [ui.cat] : [])])].sort();
  const l = doMes(ui.mes).filter((d) => (!ui.pessoa || (d.pago_por || CONJ) === ui.pessoa) && (!ui.cat || d.categoria === ui.cat) && (!b || semAcento(d.descricao).includes(b)))
    .sort((x, y) => dia(y).localeCompare(dia(x)) || String(y.criado_em || "").localeCompare(String(x.criado_em || "")));
  const cj = S.despesas.filter((d) => soControle(d) && d.data.startsWith(ui.mes) && !ui.pessoa && (!ui.cat || d.categoria === ui.cat) && (!b || semAcento(d.descricao).includes(b))).sort((x, y) => y.data.localeCompare(x.data));
  const dias = l.reduce((m, d) => m.set(dia(d), [...(m.get(dia(d)) || []), d]), new Map());
  const chip = (a, v, rot, on) => `<button class="chip" data-a="${a}" data-v="${esc(v)}" aria-pressed="${on}">${rot}</button>`;
  return `${seletorMes()}<input id="busca" type="search" placeholder="Buscar despesa" aria-label="Buscar despesa" value="${esc(ui.busca)}">
    <div class="chips">${dupla().map((p) => chip("fPessoa", p.user_id, `<i class="ponto ${cor(p.user_id)}"></i>${esc(p.nome)}`, ui.pessoa === p.user_id)).join("")}${chip("fPessoa", CONJ, `<i class="ponto pc"></i>Conta conjunta`, ui.pessoa === CONJ)}${cats.map((c) => chip("fCat", c, esc(c), ui.cat === c)).join("")}</div>
    <p><b class="num">${reais(somar(l))}</b> <span class="fraco">em ${l.length} ${l.length === 1 ? "despesa" : "despesas"}</span></p>
    ${[...dias].map(([d, ds]) => `<div class="dia"><span>${d === "parcelas" ? "Parcelas do mês" : new Date(d + "T12:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</span><span>${reais(somar(ds))}</span></div>
      <div class="lista">${ds.map((x) => `<button class="linha" ${x.cobranca ? `data-a="cobranca" data-v="${x.cobranca.conta_id}|${x.cobranca.mes.slice(0, 7)}"` : `data-a="editar" data-v="${x.id}"`}><span class="m"><b>${esc(x.descricao)}</b><span><i class="ponto ${cor(x.pago_por)}"></i>${esc(pagador(x.pago_por))}${x.parcela ? `, parcela ${x.parcela} de ${x.parcelas}` : " pagou"}, ${esc(x.categoria)}${x.dono ? `, só de ${esc(nome(x.dono))}` : ""}</span>
        ${conexao !== "ok" && fila.some((o) => o.id === x.id) ? `<span class="espera"><br>Esperando conexão</span>` : ""}</span><span class="v">${reais(x.valor)}</span></button>`).join("")}</div>`).join("")
      || (cj.length ? "" : `<div class="vazio">Nenhuma despesa aqui.<br><button class="btn" data-a="mais">Adicionar despesa</button></div>`)}
    ${cj.length ? `<div class="dia"><span>Compras em cartão com fatura</span></div><div class="lista">${cj.map((x) => `<button class="linha controle" data-a="editar" data-v="${x.id}"><span class="m"><b>${esc(x.descricao)}</b><span>${dataBR(x.data).slice(0, 5)}, ${esc(nomeCartao(x))}, ${x.parcelas > 1 ? `${x.parcelas} parcelas` : "à vista"}, ${esc(x.categoria)}</span></span><span class="v">${reais(x.valor)}</span></button>`).join("")}</div>
      <p class="fraco" style="margin:6px 2px 0">Só para controle: não somam no total. O gasto conta quando a fatura for paga.</p>` : ""}`;
}

function telaContas() {
  const op = (v, r) => `<button type="button" data-a="sub" data-v="${v}" aria-pressed="${ui.sub === v}">${r}</button>`;
  return `<div class="seg duplo">${op("mes", "Contas do mês")}${op("parc", "Parceladas")}${op("conj", "Conta conjunta")}</div>${{ parc: telaParceladas, conj: telaConjunta, mes: telaContasMes }[ui.sub]()}`;
}
function telaConjunta() {
  const m = ui.mes, ps = dupla(), ds = depositosDe(m), f = fechamentoDe(m), x = contaConjunta(m), nm = mesNome(m, { month: "long" }), prox = mesSoma(mesHoje(), 1);
  const investido = somar(S.depositos.filter((d) => d.tipo === "fechamento")), pronto = ds.every(Boolean);
  const combinar = () => { const c = calcularDeposito(m), sinal = (v) => v < 0 ? "−" + reais(-v) : "+" + reais(v);
    return `<section class="bloco"><h2>Quanto depositar em ${nm}</h2>
      <label class="campo">Outros gastos previstos, além das contas fixas<input id="cjOutros" inputmode="decimal" placeholder="0,00" value="${c.outros ? paraCampo(c.outros) : ""}"></label>
      <p class="fraco" style="margin:6px 0 10px">${ui.outros[m] != null ? "Valor que você informou." : c.outros ? `É o que a conta conjunta gastou em ${mesNome(mesSoma(m, -1), { month: "long" })}. Ajuste se precisar.` : "Mercado à vista, farmácia, lazer e o que mais sair da conta conjunta."}</p>
      <table class="comparar valores"><tr><th></th>${ps.map((p) => `<th>${esc(p.nome)}</th>`).join("")}</tr>${c.linhas.map((l) => `<tr><th>${esc(l[0])}</th><td>${reais(l[1])}</td><td>${reais(l[2])}</td></tr>`).join("")}
      ${c.acerto ? `<tr><th>Acerto da dívida</th><td>${sinal(-c.acerto)}</td><td>${sinal(c.acerto)}</td></tr>` : ""}<tr class="soma"><th>Depositar</th><td>${reais(c.valores[0])}</td><td>${reais(c.valores[1])}</td></tr></table>
      <p class="fraco">Total de ${reais(c.valores[0] + c.valores[1])}.</p>
      ${c.resta ? `<div class="nota-aviso">A dívida é maior que um depósito. Ainda ficam ${reais(c.resta)} para acertar depois.</div>` : ""}
      ${c.sem ? `<div class="nota-aviso">${c.sem === 1 ? "Uma conta fixa está" : c.sem + " contas fixas estão"} sem valor e não ${c.sem === 1 ? "entrou" : "entraram"} no cálculo.</div>` : ""}
      ${c.foraDaConta ? `<p class="fraco" style="margin-top:8px">${c.foraDaConta === 1 ? "Uma conta fixa é paga" : c.foraDaConta + " contas fixas são pagas"} por um de vocês e ${c.foraDaConta === 1 ? "ficou" : "ficaram"} de fora.</p>` : ""}
      <button class="btn cheio" style="margin-top:14px" data-a="combinar">Confirmar valores</button></section>`; };
  const linha = (d, p) => { const e = cent(d.valor - d.base);
    return `<div class="conta"><button class="marca" data-a="depositou" data-v="${d.id}" aria-pressed="${!!d.feito_em}" aria-label="${d.feito_em ? "Desfazer depósito de" : "Marcar depósito de"} ${esc(p.nome)}">${IC.certo}</button>
      <button class="linha" data-a="deposito" data-v="${d.id}"><span class="m"><b>${esc(p.nome)}</b><span>${d.feito_em ? `Depositou em ${dataBR(d.feito_em).slice(0, 5)}` : "Ainda não depositou"}${e ? `<br>${reais(d.base)} da parte ${e > 0 ? "+" : "−"} ${reais(Math.abs(e))} de acerto` : ""}</span></span><span class="v">${reais(d.valor)}</span></button></div>`; };
  const item = (r, v, c = "") => `<div class="item"><span class="m">${r}</span><span class="v ${c}">${reais(v)}</span></div>`;
  return `${seletorMes()}
    ${m === mesHoje() && new Date().getDate() >= 20 && !depositosDe(prox).every(Boolean) ? `<button class="btn leve cheio" style="margin-bottom:4px" data-a="mes" data-v="${prox}">Calcular depósitos de ${mesNome(prox, { month: "long" })}</button>` : ""}
    ${pronto ? `<div class="dia"><span>Depósitos de ${nm}</span>${ds.some((d) => d.feito_em) ? "" : `<button data-a="recalcular">Recalcular</button>`}</div><div class="lista">${ds.map((d, i) => linha(d, ps[i])).join("")}</div>
      ${acertoNoDeposito(m, true) && !ds.every((d) => d.feito_em) ? `<p class="fraco" style="margin:6px 2px 0">A dívida é acertada quando os dois depositarem.</p>` : ""}` : f ? "" : m < mesHoje() ? `<p class="fraco" style="margin:12px 2px">Nenhum depósito registrado neste mês.</p>` : combinar()}
    ${x.entrou || x.vem || f ? `<div class="dia"><span>Movimento de ${nm}</span></div><div class="lista">${x.vem ? item(x.vem < 0 ? "Falta do mês anterior" : "Saldo do mês anterior", x.vem) : ""}${item("Depósitos feitos", x.entrou)}${item("Despesas pagas pela conta", -x.saiu)}${item("<b>Saldo calculado</b>", x.saldo, "forte")}
      ${f ? "" : `${x.pendente ? item("Depósitos que faltam", x.pendente) : ""}${x.falta ? item("Contas fixas a pagar", -x.falta) : ""}${x.pendente || x.falta ? item(`<b>${x.fim < 0 ? "Deve faltar" : "Deve sobrar"}</b><small>Se não houver outros gastos</small>`, x.fim, x.fim < 0 ? "atrasada" : "forte") : ""}`}</div>` : ""}
    ${f ? `<section class="bloco pagar"><div><span class="fraco">${f.base < 0 ? "Faltou no mês" : "Sobrou no mês"}</span><span class="num">${reais(Math.abs(f.base))}</span></div><div><span class="fraco">Foi para o investimento</span><span class="num">${reais(f.valor)}</span></div></section><button class="btn leve cheio" style="margin-top:10px" data-a="fecharMes">Corrigir fechamento</button>`
      : x.entrou && m <= mesHoje() ? `<button class="btn leve cheio" style="margin-top:14px" data-a="fecharMes">Fechar ${nm}</button>` : ""}
    ${investido ? `<p class="fraco" style="margin:14px 2px 0">Transferido para o investimento até hoje: <b class="num">${reais(investido)}</b>, sem contar rendimento.</p>` : ""}`;
}
// Controle das compras parceladas, de todos os cartões, a partir do mês atual.
function telaParceladas() {
  const h = mesHoje(), l = parceladas().map((d) => ({ d, f: fatias(d) })).sort((x, y) => x.f.at(-1).mes.localeCompare(y.f.at(-1).mes)), vivas = l.filter((x) => x.f.at(-1).mes >= h), fim = l.filter((x) => x.f.at(-1).mes < h).reverse();
  const [a, b] = dupla(), todas = vivas.flatMap((x) => x.f), quem = [null, b.user_id, a.user_id], comFatura = [...new Set(vivas.filter((x) => soControle(x.d)).map((x) => nomeCartao(x.d)))], rot = (id) => id ? "Cartão de " + nome(id) : comFatura.length === 1 ? comFatura[0] : "Cartões com fatura";
  const ms = [0, 1, 2, 3, 4, 5].map((n) => { const m = mesSoma(h, n), k = todas.filter((x) => x.mes === m); return { m, t: somar(k), p: quem.map((q) => somar(k.filter((x) => (x.pago_por || null) === q))) }; }), topo = Math.max(...ms.map((x) => x.t), 1);
  const linha = ({ d, f }) => { const at = f.find((x) => x.mes === h), feitas = f.filter((x) => x.mes <= h).length, resta = somar(f.filter((x) => x.mes > h)), acabou = f.at(-1).mes < h;
    return `<button class="linha" data-a="editar" data-v="${d.id}"><span class="m"><b>${esc(d.descricao)}</b><span><i class="ponto ${cor(d.pago_por)}"></i>${esc(nomeCartao(d))}</span><br>
      <span>${acabou ? `Terminou em ${mesCurto(f.at(-1).mes).toLowerCase()}` : at ? `Parcela ${at.parcela} de ${d.parcelas}, termina em ${mesCurto(f.at(-1).mes).toLowerCase()}` : `${d.parcelas} parcelas, começa em ${mesCurto(f[0].mes).toLowerCase()}`}</span>
      ${acabou ? "" : `<span class="andou"><i style="width:${(feitas / d.parcelas * 100).toFixed(1)}%"></i></span><span>${resta ? `Depois deste mês faltam ${reais(resta)}` : "É a última"}</span>`}</span><span class="v">${reais((at || f[0]).valor)}</span></button>`; };
  return `${vivas.length ? `<section class="bloco pagar"><div><span class="fraco">Parcelas deste mês</span><span class="num">${reais(ms[0].t)}</span></div><div><span class="fraco">Faltam depois</span><span class="num">${reais(somar(todas.filter((x) => x.mes > h)))}</span></div></section>
    <section class="bloco"><h2 class="tit">${IC.barras}Parcelas por mês</h2><div class="legenda">${[a.user_id, b.user_id, null].filter((q) => todas.some((x) => (x.pago_por || null) === q)).map((q) => `<span><i class="ponto ${cor(q)}"></i>${esc(rot(q))}</span>`).join("")}</div>
    <div class="meses parado">${ms.map((x) => `<div role="img" aria-label="${mesNome(x.m)}: ${reais(x.t)}"><span class="topo">${x.t ? curto(x.t) : ""}</span><span class="pilha">${x.p.map((v, i) => v ? `<i class="${cor(quem[i])}" style="height:${Math.round(v / topo * 104)}px"></i>` : "").join("")}</span><span class="nm">${mesNome(x.m, { month: "short" }).replace(".", "")}</span></div>`).join("")}</div></section>
    <div class="dia"><span>Em andamento</span></div><div class="lista">${vivas.map(linha).join("")}</div>` : `<div class="vazio">Nenhuma compra parcelada em andamento.</div>`}
    <button class="btn ${vivas.length ? "leve" : ""} cheio" style="margin-top:14px" data-a="novaParcelada">Nova compra parcelada</button>
    ${fim.length ? `<div class="dia"><span>Terminadas</span></div><div class="lista">${fim.map(linha).join("")}</div>` : ""}`;
}
function telaContasMes() {
  const l = contasDoMes(ui.mes), atual = ui.mes === mesHoje(), velhas = atual ? abertas(mesSoma(ui.mes, -1)) : [];
  const falta = [...velhas, ...l].filter((x) => !x.paga), pagas = l.filter((x) => x.paga);
  const linha = (x) => { const n = diasAte(x.vencimento), v = x.valor, sit = x.paga ? (x.valor ? `Paga em ${dataBR(x.c.pago_em).slice(0, 5)}, ${pagador(x.c.pago_por)}` : "Sem conta neste mês") : maiuscula(quando(x.vencimento));
    return `<div class="conta"><button class="marca" data-a="pagar" data-v="${x.ct.id}|${x.mes}" aria-pressed="${x.paga}" aria-label="${x.paga ? "Desfazer pagamento de" : "Marcar como paga:"} ${esc(x.ct.nome)}">${IC.certo}</button>
      <button class="linha" data-a="cobranca" data-v="${x.ct.id}|${x.mes}"><span class="m"><b>${esc(x.ct.nome)}</b><span class="${x.paga ? "" : n < 0 ? "atrasada" : n <= AVISO_DIAS ? "perto" : ""}">${esc(sit)}</span></span><span class="v">${x.c ? (v ? reais(v) : "") : v ? `<small>previsto</small>${reais(v)}` : `<small>sem valor</small>`}</span></button></div>`; };
  const grupo = (t, g) => g.length ? `<div class="dia"><span>${t}</span></div><div class="lista">${g.map(linha).join("")}</div>` : "";
  const fim = S.contas.filter((c) => c.fim && c.fim.slice(0, 7) <= mesHoje()).sort(porNome);
  const sug = SUGESTOES.map((x, i) => [x, i]).filter(([x]) => !S.contas.some((c) => semAcento(c.nome) === semAcento(x[0]))), some = ocultas.ler();
  const carrossel = !sug.length || some ? "" : `<div class="dia"><span>Cadastrar contas fixas</span><button data-a="sugestoes" data-v="sim">Ocultar</button></div>
    <div class="carrossel"><button class="nova" data-a="novaConta">${IC.mais}<span>Outra conta</span></button>${sug.map(([x, i]) => `<button data-a="sugerida" data-v="${i}">${x[2]}<span>${esc(x[0])}</span></button>`).join("")}</div>`;
  return `${carrossel}${seletorMes()}
    ${l.length || velhas.length ? `<section class="bloco pagar"><div><span class="fraco">Falta pagar</span><span class="num">${reais(falta.reduce((t, x) => t + (x.valor || 0), 0))}</span></div><div><span class="fraco">Já pago</span><span class="num">${reais(pagas.reduce((t, x) => t + x.valor, 0))}</span></div></section>` : ""}
    ${grupo("Atrasadas de outros meses", velhas)}${grupo("A pagar", l.filter((x) => !x.paga))}${grupo("Pagas", pagas)}
    ${S.contas.length ? "" : `<div class="vazio">Cadastre água, luz, internet, as faturas de cartão e outras contas que voltam todo mês. O app avisa ${AVISO_DIAS} dias antes de cada vencimento.</div>`}
    ${carrossel ? "" : `<button class="btn leve cheio" style="margin-top:14px" data-a="novaConta">${IC.mais.replace("<svg", '<svg width="20" height="20"')}Nova conta fixa</button>${sug.length ? `<button class="btn perigo cheio" data-a="sugestoes">Mostrar sugestões de contas</button>` : ""}`}
    ${fim.length ? `<div class="dia"><span>Encerradas</span></div><div class="lista">${fim.map((c) => `<button class="linha" data-a="editarConta" data-v="${c.id}"><span class="m"><b>${esc(c.nome)}</b></span></button>`).join("")}</div>` : ""}`;
}

const ordemEstoque = { acabou: 0, pouco: 1, tem: 2 };
const porNome = (a, b) => a.nome.localeCompare(b.nome, "pt-BR");
function telaDespensa() {
  const b = semAcento(ui.busca);
  const l = S.produtos.filter((p) => (!ui.estoque || p.status === ui.estoque) && (!b || semAcento(p.nome).includes(b))).sort((x, y) => ordemEstoque[x.status] - ordemEstoque[y.status] || porNome(x, y));
  return `<h2 style="margin:4px 0 10px">Despensa</h2><input id="busca" type="search" placeholder="Buscar produto" aria-label="Buscar produto" value="${esc(ui.busca)}">
    <div class="chips">${[["acabou", "Acabou"], ["pouco", "Tá pouco"], ["tem", "Tem"]].map(([v, r]) => `<button class="chip" data-a="fEstoque" data-v="${v}" aria-pressed="${ui.estoque === v}">${r} (${S.produtos.filter((p) => p.status === v).length})</button>`).join("")}</div>
    ${l.length ? `<div class="lista">${l.map((p) => `<div class="prod ${p.status}"><button class="n" data-a="produto" data-v="${p.id}">${esc(p.nome)}</button>
      <div class="a"><div class="passo"><button data-a="qtd" data-v="${p.id}" data-n="-1" aria-label="Diminuir ${esc(p.nome)}">−</button><span>${qtd(p.quantidade)} ${esc(p.unidade)}</span><button data-a="qtd" data-v="${p.id}" data-n="1" aria-label="Aumentar ${esc(p.nome)}">+</button></div>
      <button class="est e-pouco" data-a="status" data-v="${p.id}" data-n="pouco" aria-pressed="${p.status === "pouco"}">Tá pouco</button><button class="est e-acabou" data-a="status" data-v="${p.id}" data-n="acabou" aria-pressed="${p.status === "acabou"}">Acabou</button></div></div>`).join("")}</div>`
    : `<div class="vazio">${S.produtos.length ? "Nenhum produto com esse filtro." : `A despensa se enche com os cupons do mercado.<br><button class="btn" data-a="cupom">Ler um cupom</button>`}</div>`}`;
}
function telaCompras() {
  const l = S.produtos.filter((p) => p.status !== "tem").sort(porNome);
  const grupo = (st, t) => { const g = l.filter((p) => p.status === st); return g.length ? `<div class="dia"><span>${t}</span></div><div class="lista">${g.map((p) => { const m = precos(p.id)[0];
    return `<div class="prod"><button class="n" data-a="produto" data-v="${p.id}">${esc(p.nome)}${m ? `<span>${reais(m.unit)} no ${esc(m.loja)}</span>` : ""}</button>
    <div class="a"><div class="passo"><button data-a="qtdComprar" data-v="${p.id}" data-n="-1" aria-label="Comprar menos ${esc(p.nome)}">−</button><span>${qtd(p.qtd_comprar)} ${esc(p.unidade)}</span><button data-a="qtdComprar" data-v="${p.id}" data-n="1" aria-label="Comprar mais ${esc(p.nome)}">+</button></div>
    <button class="btn menor" data-a="comprei" data-v="${p.id}">Comprei</button></div></div>`; }).join("")}</div>` : ""; };
  return `<h2 style="margin:4px 0 0">Lista de compras</h2><form class="adiciona" id="fComprar"><input id="novoItem" placeholder="Adicionar item" aria-label="Adicionar item à lista" autocomplete="off" enterkeyhint="done"><button class="btn">Adicionar</button></form>
    ${grupo("acabou", "Acabou")}${grupo("pouco", "Tá pouco")}
    ${l.length ? `<button class="btn leve cheio" style="margin-top:16px" data-a="compartilhar">Enviar lista</button>` : `<div class="vazio">Nada para comprar. O que você marcar como “Acabou” ou “Tá pouco” na despensa aparece aqui.</div>`}`;
}
// Menor preço unitário já pago em cada loja, no preço mais recente de cada uma.
function precos(id) {
  const notas = new Map(S.notas.map((n) => [n.id, n])), lojas = new Map();
  for (const i of S.itens_nota) {
    if (i.produto_id !== id || !(i.quantidade > 0)) continue;
    const n = notas.get(i.nota_id); if (!n) continue;
    const x = { loja: n.loja || "Loja sem nome", em: n.emitida_em || n.criado_em, unit: cent(i.valor / i.quantidade), un: i.unidade };
    if (!lojas.has(x.loja) || new Date(lojas.get(x.loja).em) < new Date(x.em)) lojas.set(x.loja, x);
  }
  return [...lojas.values()].sort((a, b) => a.unit - b.unit);
}

// ---------- folhas (janelas de baixo) ----------
const folha = $("#folha");
let voltaFoco = null;
function abrir(titulo, corpo, pe = "") {
  if (!folha.innerHTML) voltaFoco = document.activeElement;
  pararCamera();
  folha.innerHTML = `<div class="veu" data-a="veu"><div class="caixa" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="cab"><h2>${esc(titulo)}</h2><button class="redondo" data-a="fechar" aria-label="Fechar">${IC.fechar}</button></div>
    <div class="corpo">${corpo}</div>${pe ? `<div class="pe">${pe}</div>` : ""}</div></div>`;
  document.body.style.overflow = "hidden";
}
function fechar() { pararCamera(); passoCupom++; folha.innerHTML = ""; F = null; document.body.style.overflow = ""; voltaFoco?.isConnected && voltaFoco.focus(); }
let F = null; // formulário aberto
let passoCupom = 0;

const seg = (campo, ops, cls = "") => `<div class="seg ${cls}">${ops.map(([v, r]) => `<button type="button" data-a="seg" data-c="${campo}" data-v="${v ?? ""}" aria-pressed="${(F[campo] ?? "") === (v ?? "")}">${r}</button>`).join("")}</div>`;
const escolherPagador = (rot) => `<label class="campo">${rot}</label>${seg("pago_por", [...dupla().map((p) => [p.user_id, `<i class="ponto ${cor(p.user_id)}"></i>${esc(p.nome)}`]), [null, `<i class="ponto pc"></i>Conta conjunta`]])}`;
// Toda despesa nova é da casa. "De quem é" só aparece ao editar uma despesa antiga marcada como de uma pessoa.
// "card": vazio = não foi no cartão; f:conta = cartão com fatura; p:pessoa = cartão de um dos dois.
const camposPessoa = () => { const ct = F.antes?.fatura_id && conta(F.antes.fatura_id), cs = cartoes(); if (ct && !cs.includes(ct)) cs.push(ct);
  return `<label class="campo">Foi no cartão de crédito?</label>${seg("card", [[null, "Não"], ...cs.map((c) => ["f:" + c.id, `<i class="ponto pc"></i>${esc(c.nome)}`]), ...dupla().map((p) => ["p:" + p.user_id, `<i class="ponto ${cor(p.user_id)}"></i>Cartão de ${esc(p.nome)}`])], "varios")}
  ${F.dica ? `<p class="fraco" style="margin-top:6px">${F.dica}</p>` : ""}${cs.length ? "" : `<p class="fraco" style="margin-top:6px">Cartão conjunto ou de loja aparece aqui depois que você cadastra a fatura em Contas do mês.</p>`}
  <div id="quemPagou">${escolherPagador("Quem pagou")}</div><div id="noCartao"></div>
  ${F.antes?.dono ? `<label class="campo">De quem é a despesa</label>${seg("dono", [[null, "Da casa"], [F.antes.dono, "Só de " + esc(nome(F.antes.dono))]])}` : ""}`; };
const cartaoDe = (d) => d.fatura_id ? "f:" + d.fatura_id : d.cartao ? "p:" + d.pago_por : null;
const faturaEscolhida = () => F.card?.startsWith("f:") ? F.card.slice(2) : null;
// Em qual fatura a compra deve cair. Cartões costumam fechar uns 7 dias antes de vencer.
function faturaProvavel(data) {
  const ct = conta(faturaEscolhida()), m = data.slice(0, 7);
  if (!ct) return mesSoma(m, 1);
  const folga = dataLocal(new Date(new Date(data + "T12:00").getTime() + 7 * 864e5));
  return [0, 1, 2].map((n) => mesSoma(m, n)).find((x) => vence(ct, x) > folga);
}
function mostrarCartao() {
  const e = $("#noCartao"); if (!e) return;
  $("#quemPagou").hidden = !!F.card;
  if (!F.card) { e.innerHTML = ""; return; }
  const n = F.parcelas || 1, data = $("#dData")?.value || F.data || dataLocal(), mes = F.fatura || faturaProvavel(data), v = cent(lerNumero($("#dValor").value));
  const ns = [...new Set([...Array.from({ length: 24 }, (_, i) => i + 1), n])].sort((a, b) => a - b), ms = [...new Set([0, 1, 2, 3].map((x) => mesSoma(data.slice(0, 7), x)).concat(mes))].sort();
  const ct = conta(faturaEscolhida()), pedeMes = n > 1 || !!ct; F.mesFatura = pedeMes ? mes : null;
  e.innerHTML = `<div class="duas"><label class="campo">Parcelas<select id="dParc">${ns.map((x) => `<option value="${x}" ${x === n ? "selected" : ""}>${x === 1 ? "À vista" : x + " vezes"}</option>`).join("")}</select></label>
    ${pedeMes ? `<label class="campo">${n > 1 ? "Primeira na fatura de" : "Na fatura de"}<select id="dFat">${ms.map((x) => `<option value="${x}" ${x === mes ? "selected" : ""}>${mesCurto(x)}</option>`).join("")}</select></label>` : ""}</div>
    ${ct ? `<div class="nota-info">Fica só para controle: o gasto conta quando a fatura deste cartão for paga.</div>` : ""}
    ${n > 1 && v > 0 ? `<p class="fraco" style="margin-top:6px">${n} parcelas de ${reais(fatias({ data, valor: v, parcelas: n, primeira_fatura: mes + "-01" })[1].valor)}, de ${mesNome(mes)} a ${mesNome(mesSoma(mes, n - 1))}. No campo Valor vai o total da compra.</p>` : ""}`;
}
const campoCat = () => `<label class="campo">Categoria<select id="dCat">${[...new Set([...CATEGORIAS, F.categoria])].map((c) => `<option ${c === F.categoria ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></label>`;

// Mesmo valor, com até um dia de diferença: pode ser a mesma compra lançada duas vezes.
const parecida = (valor, data, fora) => S.despesas.find((d) => d.id !== fora && cent(d.valor) === cent(valor) && Math.abs(new Date(d.data) - new Date(data)) <= 864e5);
const dataBR = (d) => d.split("-").reverse().join("/");
function folhaDespesa(d, chave_cupom = null, parcelada = false) {
  F = d ? { ...d, antes: { cartao: false, parcelas: 1, primeira_fatura: null, fatura_id: null, ...d }, card: cartaoDe(d), fatura: d.primeira_fatura?.slice(0, 7) } : { id: uuid(), data: dataLocal(), descricao: "", valor: "", categoria: "Mercado", pago_por: euId, dono: null, chave_cupom, novo: true, ...(parcelada && { card: cartoes()[0] ? "f:" + cartoes()[0].id : "p:" + euId, parcelas: 2, categoria: "Casa" }) };
  const itens = F.nota_id ? S.itens_nota.filter((i) => i.nota_id === F.nota_id) : [];
  abrir(d ? "Editar despesa" : parcelada ? "Nova compra parcelada" : "Nova despesa", `<label class="campo">${parcelada ? "Valor total da compra" : "Valor"}<input id="dValor" class="valorzao" inputmode="decimal" placeholder="0,00" autocomplete="off" value="${paraCampo(F.valor)}"></label>
    <label class="campo">Descrição<input id="dDesc" maxlength="200" autocomplete="off" placeholder="Ex.: ${parcelada ? "geladeira" : "padaria"}" value="${esc(F.descricao)}"></label>${camposPessoa()}
    <div class="duas">${campoCat()}<label class="campo">Data<input id="dData" type="date" value="${F.data}"></label></div>
    ${itens.length ? `<h3 style="margin:20px 0 8px">Itens do cupom</h3><div class="lista">${itens.map((i) => `<div class="item"><span class="m">${esc(i.nome)}<small>${qtd(i.quantidade)} ${esc(i.unidade)}</small></span><span class="v">${reais(i.valor)}</span></div>`).join("")}</div>` : ""}`,
    `${d ? `<button class="btn perigo" data-a="excluirDespesa">Excluir</button>` : ""}<button class="btn" data-a="salvarDespesa">Salvar despesa</button>`);
  mostrarCartao();
  if (!d) $("#dValor").focus();
}
// Mês em que o lançamento aparece em Despesas: o da compra ou o da primeira parcela.
const mesDe = (d) => (d.parcelas > 1 && !soControle(d) ? d.primeira_fatura : d.data).slice(0, 7);
function lerDespesa() {
  const valor = cent(lerNumero($("#dValor").value));
  if (!(valor > 0)) { avisar("Informe o valor da despesa."); $("#dValor").focus(); return null; }
  const descricao = $("#dDesc").value.trim() || $("#dCat").value, data = $("#dData").value;
  if (!data) { avisar("Informe a data."); return null; }
  return { data, descricao, valor, categoria: $("#dCat").value, pago_por: F.card ? (F.card.startsWith("p:") ? F.card.slice(2) : null) : F.pago_por, dono: F.dono || null, cartao: !!F.card, parcelas: F.card ? F.parcelas || 1 : 1, primeira_fatura: F.card && F.mesFatura ? F.mesFatura + "-01" : null, fatura_id: faturaEscolhida() };
}

const textoDivisao = (d) => dupla().map((p) => `${nome(p.user_id)} ${qtd(d[p.user_id])}%`).join(" e ");
// A conta de um mês: valor, vencimento e se já foi paga.
function folhaCobranca(v, pagando) {
  const [id, m] = v.split("|"), x = contasDoMes(m).find((y) => y.ct.id === id); if (!x) return;
  const { ct, c } = x, sem = x.paga && !x.valor;
  F = { ct, c, mes: m, pago_por: c ? c.pago_por : ct.pago_por, paga: x.paga || pagando ? "sim" : null };
  abrir(ct.nome, `<p class="fraco">${maiuscula(mesNome(m))}</p>${sem ? `<div class="nota-aviso">Marcada como “sem conta neste mês”.</div>` : ""}
    <label class="campo">Valor<input id="cValor" class="valorzao" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${sem ? "" : paraCampo(x.valor)}"></label>
    ${!c && x.valor ? `<p class="fraco" style="text-align:center;margin-top:4px">Valor previsto. Confira com a conta.</p>` : ""}<div id="cFatura"></div>
    <label class="campo">Vencimento<input id="cVence" type="date" value="${x.vencimento}"></label>
    <label class="campo">Situação</label>${seg("paga", [[null, "A pagar"], ["sim", "Paga"]])}
    <div id="cPago" ${F.paga ? "" : "hidden"}><label class="campo">Data do pagamento<input id="cData" type="date" value="${c?.pago_em || dataLocal()}"></label></div>
    ${escolherPagador("Quem paga")}
    ${ct.divisao || c?.divisao ? `<p class="fraco" style="margin-top:8px">Divisão desta conta: ${esc(textoDivisao(c?.divisao || ct.divisao))}.</p>` : ""}
    <div class="duas" style="margin-top:18px"><button class="btn leve" data-a="semConta">Não teve conta neste mês</button><button class="btn leve" data-a="editarConta" data-v="${ct.id}">Editar esta conta</button></div>`,
    `<button class="btn" data-a="salvarCobranca">Salvar</button>`);
  mostrarFatura();
  if (!x.valor && !sem) $("#cValor").focus();
}
function mostrarFatura() {
  const e = $("#cFatura"); if (!e || !F.ct.fatura) return;
  const cs = comprasDaFatura(F.ct.id, F.mes), l = somar(cs), v = cent(lerNumero($("#cValor").value)) || 0, d = cent(v - l);
  e.innerHTML = !cs.length ? "" : `<div class="${v && d < 0 ? "nota-aviso" : "nota-info"}">Compras lançadas nesta fatura: <b>${reais(l)}</b>${v && d >= 0 ? ` de ${reais(v)}` : ""}.${v && d < 0 ? ` É ${reais(-d)} a mais que a fatura. Veja se alguma foi lançada no mês errado.` : ""}</div>
    <div class="lista" style="margin-top:8px">${cs.map((x) => `<div class="item"><span class="m">${esc(x.descricao)}<small>${x.parcela ? `Parcela ${x.parcela} de ${x.parcelas}` : `À vista, ${dataBR(x.data).slice(0, 5)}`}</small></span><span class="v">${reais(x.valor)}</span></div>`).join("")}</div>`;
}
function gravarCobranca(d) {
  const { ct, c, mes } = F; if (d.pago_em && !c?.pago_em) d.divisao = ct.divisao || divisaoAtual();
  if (!c) return registrar(inserir("cobrancas", { id: idCobranca(ct, mes), conta_id: ct.id, mes: mes + "-01", ...d, criado_em: new Date().toISOString() }));
  const campos = Object.fromEntries(Object.entries(d).filter(([k, v]) => k === "valor" ? cent(v) !== cent(c[k]) : !igual(v, c[k])));
  return Object.keys(campos).length ? registrar(alterar("cobrancas", c, campos)) : Promise.resolve(true);
}
const MESES = Array.from({ length: 12 }, (_, i) => new Date(2026, i, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""));
function mostrarMeses() {
  $("#fMeses").innerHTML = !F.meses ? "" : `<p class="fraco" style="margin:12px 0 6px">Toque nos meses em que esta conta vence.</p><div class="grade">${MESES.map((r, i) => `<button type="button" class="chip" data-a="mesConta" data-v="${i + 1}" aria-pressed="${F.meses.includes(i + 1)}">${r}</button>`).join("")}</div>`;
}
function mostrarPartes() {
  const d = F.divisao || divisaoAtual();
  $("#fPartes").innerHTML = !$("#fDivide").value ? "" : `<div class="duas">${dupla().map((p) => `<label class="campo">${esc(p.nome)}, em %<input data-parte="${p.user_id}" inputmode="decimal" autocomplete="off" value="${qtd(d[p.user_id])}"></label>`).join("")}</div>
    <p class="fraco" style="margin-top:6px">Vale para os próximos pagamentos. Só muda quem deve a quem quando um de vocês paga; pela conta conjunta, não.</p>`;
}
// Devolve null (divisão da casa), a divisão digitada ou false, se não fecha em 100%.
function lerPartes() {
  if (!$("#fDivide").value) return null;
  const v = [...document.querySelectorAll("[data-parte]")].map((e) => [e.dataset.parte, cent(lerNumero(e.value))]);
  return v.every(([, n]) => n >= 0 && n <= 100) && cent(v.reduce((t, [, n]) => t + n, 0)) === 100 ? Object.fromEntries(v) : false;
}
function folhaConta(ct, sug) {
  F = ct ? { ...ct, antes: ct } : { id: uuid(), nome: "", categoria: "Contas", dia: "", valor_previsto: null, pago_por: null, fatura: false, meses: null, novo: true, ...(sug && { nome: sug[0], categoria: sug[1], ...sug[3] }) };
  if (F.meses) F.meses = [...F.meses];
  const enc = ct?.fim, usada = ct && (S.cobrancas.some((c) => c.conta_id === ct.id) || S.despesas.some((d) => d.fatura_id === ct.id));
  abrir(ct ? "Editar conta" : "Nova conta fixa", `<label class="campo">Nome<input id="fNome" maxlength="80" autocomplete="off" placeholder="Ex.: luz, internet, cartão da loja" value="${esc(F.nome)}"></label>
    <div class="duas"><label class="campo">Dia do vencimento<input id="fDia" inputmode="numeric" maxlength="2" placeholder="1 a 31" value="${F.dia}"></label>
    <label class="campo">Valor habitual<input id="fValor" inputmode="decimal" placeholder="Opcional" value="${paraCampo(F.valor_previsto)}"></label></div>
    ${escolherPagador("Quem costuma pagar")}
    <div class="duas">${campoCat()}${ct ? "" : `<label class="campo">Começar em<select id="fInicio">${[0, 1].map((n) => { const m = mesSoma(mesHoje(), n); return `<option value="${m}">${mesCurto(m)}</option>`; }).join("")}</select></label>`}</div>
    <label class="campo">Quando vem<select id="fQuando"><option value="">Todo mês</option><option value="alguns" ${F.meses ? "selected" : ""}>Só em alguns meses</option></select></label><div id="fMeses"></div>
    <label class="campo">Como dividir<select id="fDivide"><option value="">Como as outras despesas (${dupla().map((p) => qtd(p.cota)).join("/")})</option><option value="propria" ${F.divisao ? "selected" : ""}>Divisão só desta conta</option></select></label><div id="fPartes"></div>
    <label class="item" style="padding:16px 0 0;border:0"><input type="checkbox" id="fFatura" ${F.fatura ? "checked" : ""}><span class="m">É fatura de cartão de crédito<small>O cartão passa a aparecer nas compras. O gasto é a fatura inteira; as compras ficam só para conferir.</small></span></label>
    ${ct ? `<button class="btn leve cheio" style="margin-top:18px" data-a="${enc ? "reabrirConta" : "encerrarConta"}">${enc ? "Voltar a cobrar todo mês" : "Encerrar esta conta"}</button>` : ""}`,
    `${ct && !usada ? `<button class="btn perigo" data-a="excluirConta">Excluir</button>` : ""}<button class="btn" data-a="salvarConta">Salvar conta</button>`);
  mostrarMeses(); mostrarPartes();
  if (!ct) $(sug ? "#fDia" : "#fNome").focus();
}
// ---------- folhas da conta conjunta ----------
function folhaDeposito(id) {
  const d = S.depositos.find((x) => x.id === id); F = { d, feito: d.feito_em ? "sim" : null };
  abrir(`Depósito de ${nome(d.pessoa)}`, `<p class="fraco">${maiuscula(mesNome(d.mes.slice(0, 7)))}. A parte de ${esc(nome(d.pessoa))} é ${reais(d.base)}.</p>
    <label class="campo">Valor do depósito<input id="jValor" class="valorzao" inputmode="decimal" autocomplete="off" value="${paraCampo(d.valor)}"></label>
    <p class="fraco" style="margin-top:6px">Se depositar mais ou menos que o combinado, a diferença entra no acerto entre vocês.</p>
    <label class="campo">Situação</label>${seg("feito", [[null, "Ainda não depositou"], ["sim", "Depositou"]])}
    <div id="jData" ${F.feito ? "" : "hidden"}><label class="campo">Data do depósito<input id="jFeito" type="date" value="${d.feito_em || dataLocal()}"></label></div>`, `<button class="btn" data-a="salvarDeposito">Salvar</button>`);
}
function folhaFechar() {
  const m = ui.mes, f = fechamentoDe(m), x = contaConjunta(m), s = f ? Number(f.base) : x.saldo; F = { mes: m, f, calc: x.saldo };
  abrir(`Fechar ${mesNome(m, { month: "long" })}`, `${!f && x.falta ? `<div class="nota-aviso">Ainda há ${reais(x.falta)} em contas fixas a pagar pela conta conjunta.</div>` : ""}
    <label class="campo">Saldo da conta conjunta no banco<input id="zSaldo" class="valorzao" inputmode="text" autocomplete="off" value="${s < 0 ? "-" : ""}${paraCampo(Math.abs(s))}"></label><div id="zDif"></div>
    <label class="campo">Transferir para o investimento<input id="zInv" inputmode="decimal" autocomplete="off" value="${paraCampo(f ? f.valor : Math.max(0, s))}"></label>
    <label class="campo">Data<input id="zData" type="date" value="${f?.feito_em || dataLocal()}"></label>
    <p class="fraco" style="margin-top:10px">O app só registra: a transferência é feita no banco. Se faltou dinheiro, use o sinal de menos no saldo. A falta entra no próximo depósito.</p>`, `<button class="btn" data-a="salvarFechamento">Fechar o mês</button>`);
  mostrarDiferenca();
}
const lerSaldo = () => { const t = $("#zSaldo").value.trim(), v = cent(lerNumero(t)); return /^[-−]/.test(t) ? -v : v; };
function mostrarDiferenca() {
  const d = cent(lerSaldo() - F.calc);
  $("#zDif").innerHTML = !d || Number.isNaN(d) ? "" : `<div class="nota-aviso">O app calcula ${reais(F.calc)}. ${d < 0 ? `Há ${reais(-d)} a menos no banco: pode faltar lançar alguma despesa.` : `Há ${reais(d)} a mais no banco: pode haver despesa lançada a mais ou depósito sem registro.`}</div>`;
}
function folhaFuturo(m) {
  const x = previsao(m);
  const linha = (t, sub, v) => `<div class="item"><span class="m">${esc(t)}<small>${sub}</small></span><span class="v">${v ? reais(v) : "sem valor"}</span></div>`;
  abrir(maiuscula(mesNome(m)), `<p><b class="num" style="font-size:24px">${reais(x.total)}</b> <span class="fraco">previstos</span></p>
    ${x.semValor ? `<div class="nota-aviso">${x.semValor === 1 ? "Uma conta está" : `${x.semValor} contas estão`} sem valor habitual e não ${x.semValor === 1 ? "entrou" : "entraram"} na soma.</div>` : ""}
    ${x.cs.length ? `<h3 style="margin:20px 0 8px">Contas do mês</h3><div class="lista">${x.cs.map((c) => linha(c.ct.nome, c.vencimento ? `Vence em ${dataBR(c.vencimento).slice(0, 5)}` : "Compras já lançadas neste cartão", c.valor)).join("")}</div>` : ""}
    ${x.ps.length ? `<h3 style="margin:20px 0 8px">Parcelas nos cartões individuais</h3><div class="lista">${x.ps.map((d) => linha(d.descricao, `${esc(pagador(d.pago_por))}, ${d.parcela} de ${d.parcelas}`, d.valor)).join("")}</div>` : ""}`);
}

function folhaAcertos() {
  const s = saldo(), [a, b] = dupla(), deve = s > 0 ? b : a, recebe = s > 0 ? a : b;
  F = { de: deve.user_id, para: recebe.user_id };
  abrir("Acertos entre vocês", `${Math.abs(s) >= .01 ? `<p>${esc(deve.nome)} transfere para ${esc(recebe.nome)} e registra aqui. O app não movimenta dinheiro.</p><button class="btn leve cheio" style="margin-top:12px" data-a="verConjunta" data-v="${mesSoma(mesHoje(), 1)}">Acertar no próximo depósito</button>
    <label class="campo">Valor transferido<input id="aValor" class="valorzao" inputmode="decimal" value="${paraCampo(Math.abs(s))}"></label><button class="btn cheio" style="margin-top:12px" data-a="salvarAcerto">Registrar acerto</button>` : `<p>Vocês estão quites.</p>`}
    ${S.acertos.length ? `<h3 style="margin:20px 0 8px">Já registrados</h3><div class="lista">${[...S.acertos].sort((x, y) => y.data.localeCompare(x.data)).map((x) => `<div class="item"><span class="m">${esc(nome(x.de))} para ${esc(nome(x.para))}<small>${new Date(x.data + "T12:00").toLocaleDateString("pt-BR")}</small></span><span class="v">${reais(x.valor)}</span><button class="redondo" data-a="excluirAcerto" data-v="${x.id}" aria-label="Excluir acerto">${IC.fechar}</button></div>`).join("")}</div>` : ""}`);
}

function folhaProduto(p, status = "tem") {
  F = p ? { ...p } : { id: uuid(), nome: "", unidade: "un", quantidade: 1, status, qtd_comprar: 1, novo: true };
  const pr = p ? precos(p.id) : [], outros = S.produtos.filter((x) => x.id !== F.id).sort(porNome);
  abrir(p ? "Produto" : "Novo produto", `<label class="campo">Nome<input id="pNome" maxlength="160" autocomplete="off" value="${esc(F.nome)}"></label>
    <div class="duas"><label class="campo">Quantidade em casa<input id="pQtd" inputmode="decimal" value="${qtd(F.quantidade)}"></label>
    <label class="campo">Unidade<select id="pUn">${[...new Set([...UNIDADES, F.unidade])].map((u) => `<option ${u === F.unidade ? "selected" : ""}>${esc(u)}</option>`).join("")}</select></label></div>
    ${pr.length ? `<h3 style="margin:20px 0 8px">Quanto vocês já pagaram</h3><div class="lista">${pr.map((x) => `<div class="item"><span class="m">${esc(x.loja)}<small>${new Date(x.em).toLocaleDateString("pt-BR")}</small></span><span class="v">${reais(x.unit)} / ${esc(x.un)}</span></div>`).join("")}</div>` : ""}
    ${p && outros.length ? `<label class="campo">É o mesmo que outro produto? Junte os dois.<select id="pJuntar"><option value="">Escolher produto</option>${outros.map((x) => `<option value="${x.id}">${esc(x.nome)}</option>`).join("")}</select></label><button class="btn leve cheio" style="margin-top:8px" data-a="juntar">Juntar produtos</button>` : ""}`,
    `${p ? `<button class="btn perigo" data-a="excluirProduto">Excluir</button>` : ""}<button class="btn" data-a="salvarProduto">Salvar produto</button>`);
  if (!p) $("#pNome").focus();
}

function folhaAjustes() {
  const [a, b] = dupla();
  abrir("Ajustes", `<section class="bloco"><h2>Divisão das despesas da casa</h2><div class="acerto"><div>${esc(a.nome)}<span class="num" id="cA">${qtd(a.cota)}%</span></div><div style="text-align:right">${esc(b.nome)}<span class="num" id="cB">${qtd(b.cota)}%</span></div></div>
    <input type="range" id="cota" min="0" max="100" step="5" value="${a.cota}" aria-label="Parte de ${esc(a.nome)}"><p class="fraco">Vale para as próximas despesas. As já lançadas mantêm a divisão antiga.</p><button class="btn leve cheio" style="margin-top:10px" data-a="salvarCota">Salvar divisão</button></section>
    <section class="bloco"><h2>Seus dados</h2><p class="fraco">Baixa todas as despesas em um arquivo que abre no Excel ou no Google Planilhas.</p><button class="btn leve cheio" style="margin-top:10px" data-a="exportar">Baixar despesas</button></section>
    <section class="bloco"><h2>Cópia de segurança</h2><p class="fraco">Guarda tudo em um arquivo: despesas, contas, acertos, cupons e despensa. Baixe uma vez por mês e guarde fora do celular.</p><p class="fraco" id="ultimaCopia" style="margin-top:6px"></p>
      <button class="btn leve cheio" style="margin-top:10px" data-a="baixarCopia">Baixar cópia completa</button>${remoto ? `<label class="btn perigo cheio" style="margin-top:4px">Restaurar uma cópia<input type="file" id="arqCopia" accept=".json,application/json" hidden></label>` : ""}</section>
    ${remoto ? `<form class="bloco" id="fSenha"><h2>Trocar minha senha</h2><label class="campo">Nova senha, com pelo menos 10 caracteres<input id="nSenha" type="password" minlength="10" required autocomplete="new-password"></label><button class="btn leve cheio" style="margin-top:10px">Trocar senha</button></form>
    <button class="btn perigo cheio" style="margin-top:12px" data-a="sair">Sair deste celular</button>` : ""}`);
  disco.ler("ultimaCopia").then((d) => { const e = $("#ultimaCopia"); if (e) e.textContent = d ? `Última cópia neste celular: ${dataBR(d)}.` : "Nenhuma cópia baixada neste celular."; });
}

// ---------- cópia de segurança ----------
const TABELAS_COPIA = [...TABELAS, "movimentos", "apelidos", "excluidos"];
function baixarArquivo(nomeArq, partes, tipo) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(partes, { type: tipo }));
  a.download = nomeArq; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function montarCopia() {
  let dados;
  if (!remoto) dados = Object.fromEntries(TABELAS_COPIA.map((t) => [t, S[t] || []]));
  else {
    await sincronizar();
    if (conexao !== "ok") throw new TypeError("rede");
    if (fila.length || atencao.length) throw new Erro("Há alterações neste celular que ainda não subiram. Resolva antes de continuar.", 409);
    const marca = async () => JSON.stringify((await pedir("/rest/v1/versoes?select=tabela,versao")).map((v) => v.tabela + v.versao).sort());
    for (let i = 0; ; i++) { // se o outro celular gravar no meio, baixa de novo
      const antes = await marca(), l = await Promise.all(TABELAS_COPIA.map(baixarTabela));
      dados = Object.fromEntries(TABELAS_COPIA.map((t, k) => [t, l[k]]));
      if (await marca() === antes) break;
      if (i === 3) throw new Erro("O outro celular está gravando agora. Tente de novo em um minuto.", 409);
    }
  }
  return { formato: "bastos-copia", versao: 1, criada_em: new Date().toISOString(), casa: S.casa.nome, dados };
}
const falhaCopia = (e) => avisar(semRede(e) ? "Sem conexão com o servidor. A cópia precisa de internet." : e.message);
async function abrirCopia(arq) {
  let c; try { c = JSON.parse(await arq.text()); } catch { /* não é JSON */ }
  if (c?.formato !== "bastos-copia" || !Array.isArray(c.dados?.despesas)) return avisar("Este arquivo não é uma cópia de segurança do BASTOS.");
  F = { copia: c };
  const n = [["despesas", "Despesas"], ["contas", "Contas do mês"], ["cobrancas", "Meses lançados"], ["depositos", "Depósitos"], ["acertos", "Acertos"], ["notas", "Cupons"], ["produtos", "Produtos"]];
  abrir("Restaurar cópia", `<p>Cópia de <b>${new Date(c.criada_em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</b>.</p>
    <table class="comparar"><tr><th></th><th>Na cópia</th><th>Hoje no app</th></tr>${n.map(([t, r]) => `<tr><th>${r}</th><td>${(c.dados[t] || []).length}</td><td>${(S[t] || []).length}</td></tr>`).join("")}</table>
    <div class="nota-erro">Tudo o que está no app será trocado pelo que está na cópia, para os dois. O que foi lançado depois dela some. Antes da troca, o app baixa uma cópia de como está agora.</div>`,
    `<button class="btn leve" data-a="fechar">Cancelar</button><button class="btn" data-a="restaurarCopia">Trocar tudo pela cópia</button>`);
}

// Excluir uma despesa com cupom: escolher o que sai da despensa. Tudo começa marcado.
function folhaExcluirCupom(d) {
  const l = new Map();
  for (const i of S.itens_nota) if (i.nota_id === d.nota_id && i.na_despensa && produto(i.produto_id)) l.set(i.produto_id, cent3((l.get(i.produto_id) || 0) + Number(i.quantidade)));
  F = { despesa: d };
  abrir("Excluir despesa", `<p>A despesa <b>${esc(d.descricao)}</b>, de ${reais(d.valor)}, e o cupom serão excluídos para os dois.</p>
    ${l.size ? `<h3 style="margin:20px 0 8px">Tirar da despensa os produtos desta compra?</h3><div class="lista"><label class="item"><input type="checkbox" id="tirarTodos" checked><span class="m"><b>Sim, tirar todos</b></span></label>
    ${[...l].map(([id, q]) => { const p = produto(id); return `<label class="item"><input type="checkbox" data-tirar="${id}" checked><span class="m">${esc(p.nome)}<small>Tem ${qtd(p.quantidade)} ${esc(p.unidade)}, vai ficar ${qtd(Math.max(0, cent3(p.quantidade - q)))}</small></span><span class="v">−${qtd(q)}</span></label>`; }).join("")}</div>
    <p class="fraco" style="margin-top:8px">Desmarque o que continua em casa.</p>` : ""}`,
    `<button class="btn leve" data-a="fechar">Cancelar</button><button class="btn" data-a="excluirCupom">Excluir despesa</button>`);
}

// O que o servidor recusou ou que os dois mudaram. Nada é descartado sem a pessoa escolher.
const CAMPOS = { valor: ["Valor", reais], data: ["Data", dataBR], descricao: ["Descrição", String], categoria: ["Categoria", String], pago_por: ["Quem pagou", pagador], cartao: ["Cartão de crédito", (v) => v ? "Sim" : "Não"], parcelas: ["Parcelas", String], primeira_fatura: ["Primeira parcela ou fatura", (v) => v ? mesNome(v.slice(0, 7)) : "—"],
  base: ["Parte ou saldo", reais], feito_em: ["Data", (v) => v ? dataBR(v) : "Ainda não"], divisao: ["Divisão", (v) => v ? textoDivisao(v) : "Da casa"], meses: ["Meses", (v) => v ? v.map((m) => MESES[m - 1]).join(", ") : "Todos"], fatura_id: ["Fatura de", (v) => v ? conta(v)?.nome || "Cartão" : "—"], vencimento: ["Vencimento", (v) => dataBR(v)], pago_em: ["Pagamento", (v) => v ? "Paga em " + dataBR(v) : "A pagar"], dia: ["Dia do vencimento", String], valor_previsto: ["Valor habitual", (v) => v ? reais(v) : "—"], fatura: ["Fatura do cartão", (v) => v ? "Sim" : "Não"], fim: ["Encerrada", (v) => v ? "Sim" : "Não"], dono: ["De quem é", (v) => v ? "Só de " + nome(v) : "Da casa"], nome: ["Nome", String], unidade: ["Unidade", String] };
// A divisão só entra na comparação das contas fixas; nas despesas e nos pagamentos o banco cuida dela.
const diferentes = (m, s) => Object.keys(CAMPOS).filter((c) => c in s && c in m && (c !== "divisao" || "dia" in s) && !igual(m[c], s[c]));
const juntarCampos = (x) => Object.assign({}, ...x.ops.filter((o) => o.tipo === "alterar").map((o) => o.campos));
const vaiExcluir = (x) => x.ops.find((o) => o.tipo === "remover" || o.tipo === "cupom");
const tituloDe = (l) => l.tipo === "fechamento" ? `Fechamento de ${mesNome(l.mes.slice(0, 7))}` : l.tipo === "deposito" ? `Depósito de ${nome(l.pessoa)}, ${mesNome(l.mes.slice(0, 7))}` : l.conta_id ? `${conta(l.conta_id)?.nome || "Conta"} de ${mesNome(l.mes.slice(0, 7))}` : l.descricao || l.nome || "";
function descreverOp(o) {
  if (o.tipo === "mover") { const p = produto(o.linha.produto_id)?.nome || "Produto", m = o.linha; return `${p}: ${m.contagem != null ? "contagem de " + qtd(m.contagem) : m.delta ? (m.delta > 0 ? "+" : "−") + qtd(Math.abs(m.delta)) : m.status === "pouco" ? "tá pouco" : "tem"}`; }
  const l = { ...o.antes, ...o.linha, ...o.campos }, v = o.tipo === "alterar" ? "Alterar " : o.tipo === "inserir" ? "" : "Excluir ";
  if (o.t === "depositos") return `${v}${tituloDe(l)}, ${reais(l.valor)}`;
  if (o.t === "cobrancas") return `${v}${tituloDe(l)}, ${reais(l.valor)}, ${l.pago_em ? "paga em " + dataBR(l.pago_em) : "a pagar"}`;
  return v + (o.t === "acertos" ? `Acerto de ${nome(l.de)} para ${nome(l.para)}, ${reais(l.valor)}, ${dataBR(l.data)}` : l.valor != null ? `${l.descricao}, ${reais(l.valor)}, ${dataBR(l.data)}, ${l.fatura_id ? nomeCartao(l) : pagador(l.pago_por) + " pagou"}` : l.nome || "produto");
}
function folhaAtencao() {
  novaAtencao = false; $("#aviso").classList.remove("on"); // o aviso cobriria os botões
  if (!atencao.length) return fechar();
  const bt = (a, x, r, c = "leve") => `<button class="btn ${c} cheio" style="margin-top:8px" data-a="resolver" data-v="${x.id}" data-n="${a}">${r}</button>`;
  abrir("Precisa da sua decisão", atencao.map((x) => {
    const antes = x.ops.find((o) => o.antes)?.antes || {}, s = x.servidor, quem = nome(s?.alterado_por) || "outro celular", titulo = esc(tituloDe(antes));
    if (x.motivo === "conflito" && vaiExcluir(x)) return `<section class="bloco"><h2>${titulo}</h2><p>Você excluiu, mas esta despesa foi alterada por ${esc(quem)} antes. Agora está assim: ${esc(s.descricao)}, ${reais(s.valor)}, em ${dataBR(s.data)}.</p>${bt("minha", x, "Excluir mesmo assim")}${bt("outra", x, "Manter a despesa")}</section>`;
    if (x.motivo === "conflito") {
      const minha = { ...antes, ...juntarCampos(x) }, dif = diferentes(minha, s);
      return `<section class="bloco"><h2>Qual versão vale?</h2><p><b>${titulo}</b> foi alterado nos dois celulares.</p>
        <table class="comparar"><tr><th></th><th>A sua</th><th>${esc(maiuscula(quem))}</th></tr>${dif.map((c) => `<tr><th>${CAMPOS[c][0]}</th><td>${esc(CAMPOS[c][1](minha[c]))}</td><td>${esc(CAMPOS[c][1](s[c]))}</td></tr>`).join("")}</table>
        ${bt("minha", x, "Vale a minha")}${bt("outra", x, s.alterado_por ? `Vale a de ${esc(quem)}` : "Vale a outra")}</section>`;
    }
    if (x.motivo === "excluida") return `<section class="bloco"><h2>${titulo}</h2><p>${antes.descricao ? "Esta despesa foi excluída em outro celular enquanto você a alterava." : "Este registro foi excluído ou juntado a outro no outro celular enquanto você o alterava."}</p>
      ${antes.descricao ? bt("minha", x, "Lançar de novo com as minhas mudanças") + bt("outra", x, "Deixar excluída") : bt("outra", x, "Entendi")}</section>`;
    return `<section class="bloco"><h2>Não foi salvo</h2>${x.ops.map((o) => `<p>${esc(descreverOp(o))}</p>`).join("")}<p class="fraco" style="margin-top:6px">${esc(x.msg)}</p>
      ${x.motivo === "repetida" ? bt("minha", x, "É outra compra, lançar") : bt("minha", x, "Tentar de novo")}${bt("descartar", x, "Descartar", "perigo")}</section>`;
  }).join(""));
}
// Devolve à fila (ou descarta) conforme a escolha.
async function resolver(id, escolha) {
  const x = atencao.find((y) => y.id === id); if (!x) return;
  let ops = [];
  if (escolha === "minha") {
    const antes = x.ops.find((o) => o.antes)?.antes, fim = vaiExcluir(x);
    if (x.motivo === "conflito" && fim) ops = [{ ...fim, versao: x.servidor.versao, antes: x.servidor }];
    else if (x.motivo === "conflito") {
      const m = { ...antes, ...juntarCampos(x) }, l = x.ops.find((o) => o.versao != null).t;
      const campos = Object.fromEntries(diferentes(m, x.servidor).map((c) => [c, m[c]]));
      ops = [...(Object.keys(campos).length ? [alterar(l, x.servidor, campos)] : []), ...x.ops.filter((o) => o.tipo === "mover" || (o.tipo === "alterar" && o.versao == null))];
    } else if (x.motivo === "excluida") {
      const m = { ...antes, ...juntarCampos(x) };
      ops = [inserir("despesas", { ...Object.fromEntries(COLUNAS_DESPESA.map((c) => [c, m[c] ?? ({ cartao: false, parcelas: 1 })[c] ?? null])), id: uuid(), divisao: antes.divisao, criado_em: antes.criado_em })];
    } else ops = x.ops.map((o) => x.motivo === "repetida" && o.linha ? { ...o, linha: { ...o.linha, chave_cupom: null } } : o);
  }
  ops = ops.map((o) => ({ ...o, n: uuid(), eu: euId, ordem: ultimaOrdem = Math.max(ultimaOrdem + 1, Date.now()) }));
  const ok = await disco.op("readwrite", ["fila", "atencao"], (f, a) => { a.delete(id); ops.forEach((o) => f.put(o)); });
  if (!ok) return avisar("Não consegui gravar a escolha neste celular. Tente de novo.");
  atencao = atencao.filter((y) => y !== x); fila.push(...ops); refazer(); desenhar(); folhaAtencao(); sincronizar();
}

// ---------- cupom ----------
let video = null, laco = null;
function pararCamera() { clearTimeout(laco); video?.getTracks().forEach((t) => t.stop()); video = null; }
let carregandoQR;
const jsqr = () => window.jsQR ? Promise.resolve(window.jsQR) : carregandoQR ||= new Promise((ok, no) => {
  const s = document.createElement("script"); s.src = "jsQR.js"; s.onload = () => ok(window.jsQR); s.onerror = () => { carregandoQR = null; no(new Error("leitor")); }; document.head.append(s);
});
async function acharQR(fonte, w, h) {
  if (window.BarcodeDetector) {
    try { const r = await new BarcodeDetector({ formats: ["qr_code"] }).detect(fonte); if (r[0]) return r[0].rawValue; } catch { /* usa o jsQR */ }
  }
  const e = Math.min(1, 1400 / Math.max(w, h)), c = document.createElement("canvas");
  c.width = w * e; c.height = h * e;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(fonte, 0, 0, c.width, c.height);
  return (await jsqr())(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height)?.data || null;
}
async function folhaCupom() {
  const manual = `<label class="btn leve cheio" style="margin-top:12px">Usar uma foto do cupom<input type="file" id="fotoCupom" accept="image/*" hidden></label>
    <label class="campo">Ou cole o link do QR code, ou o texto da página da nota<textarea id="colar" rows="3"></textarea></label><button class="btn leve cheio" style="margin-top:8px" data-a="lerColado">Ler o que colei</button>`;
  if (!remoto) {
    return abrir("Ler cupom", `<p>Na demonstração, a câmera fica desligada. Veja o que aparece depois de ler um cupom:</p><button class="btn cheio" style="margin-top:14px" data-a="cupomDemo">Usar cupom de exemplo</button>`);
  }
  abrir("Ler cupom", `<div class="visor camera"><video id="cam" playsinline muted></video><i class="feixe"></i></div><p class="fraco" id="camMsg" style="margin-top:8px">Aponte para o QR code no fim do cupom.</p>${manual}`);
  const passo = ++passoCupom;
  try {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } } });
    if (passo !== passoCupom || !$("#cam")) return st.getTracks().forEach((t) => t.stop());
    video = st; const v = $("#cam"); v.srcObject = st; await v.play();
    const olhar = async () => {
      if (passo !== passoCupom || !video) return;
      const q = v.videoWidth ? await acharQR(v, v.videoWidth, v.videoHeight).catch(() => null) : null;
      if (passo !== passoCupom || !video) return;
      if (q && /^https?:\/\/\S*\d{44}/i.test(q)) { navigator.vibrate?.(40); return lerCupom({ url: q }); }
      if (q) $("#camMsg").textContent = "Este QR code não é de cupom fiscal. Procure o do fim da nota.";
      laco = setTimeout(olhar, 250);
    };
    olhar();
  } catch {
    if (passo !== passoCupom) return;
    $(".visor.camera")?.remove(); const m = $("#camMsg"); if (m) m.textContent = "A câmera não abriu. Libere o acesso nas configurações do navegador ou use uma das opções abaixo.";
  }
}
const ERROS = { sem_itens: "O portal abriu, mas não mostrou os itens da nota.", portal_nao_permitido: "Este link não é de um portal de cupom fiscal que o app conhece.", link_invalido: "Este link não é de um cupom fiscal." };
// Texto colado sem a chave: o próprio conteúdo identifica a nota, e colar de novo não duplica.
async function chaveDoConteudo(n) {
  const t = JSON.stringify([n.loja, n.emitida_em, n.valor, n.itens.map((i) => [i.nome, i.quantidade, i.valor])]);
  return "sem-chave-" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function lerCupom(corpo) {
  const passo = ++passoCupom;
  if (corpo.url) corpo.url = corpo.url.replace(/^http:/i, "https:");
  const chave = corpo.url?.match(/\d{44}/)?.[0] || corpo.chave; delete corpo.chave;
  if (chave && S.notas.some((n) => n.chave === chave)) { fechar(); return avisar("Este cupom já foi lançado."); }
  abrir("Lendo o cupom", `<p>Buscando os itens no portal da Sefaz. Pode levar alguns segundos.</p>`);
  let r;
  try { r = await pedir("/functions/v1/ler-cupom", { metodo: "POST", corpo }); } catch (e) { r = { erro: semRede(e) ? "rede" : e.status === 404 ? "sem_funcao" : "portal" }; }
  if (passo !== passoCupom) return;
  if (r?.nota) return conferirCupom({ ...r.nota, chave: r.nota.chave || chave || await chaveDoConteudo(r.nota) });
  const link = corpo.url && /^https:\/\//.test(corpo.url) ? corpo.url : "";
  abrir("Não consegui ler o cupom", `<p>${r?.erro === "rede" ? "Sem conexão com o servidor. Tente de novo quando houver sinal." : r?.erro === "sem_funcao" ? "A função “ler-cupom” ainda não foi publicada no Supabase. Veja o guia de instalação." : ERROS[r?.erro] || "O portal da Sefaz não respondeu."}</p>
    ${link ? `<button class="btn cheio" style="margin-top:14px" data-a="tentarCupom" data-v="${esc(link)}">Tentar de novo</button>
    <h3 style="margin:22px 0 6px">Se continuar falhando</h3><p>Abra a nota no portal, copie todo o texto da página e cole aqui.</p><a class="btn leve cheio" style="margin-top:10px" href="${esc(link)}" target="_blank" rel="noopener noreferrer">Abrir a nota no portal</a>` : ""}
    <label class="campo">Texto da nota<textarea id="colar" rows="4"></textarea></label><button class="btn leve cheio" style="margin-top:8px" data-a="lerColado" data-v="${chave || ""}">Ler o que colei</button>
    <button class="btn perigo cheio" style="margin-top:8px" data-a="manual" data-v="${chave || ""}">Lançar só o valor, sem os itens</button>`);
}
function conferirCupom(n) {
  if (S.notas.some((x) => x.chave === n.chave)) { fechar(); return avisar("Este cupom já foi lançado."); }
  const data = n.emitida_em ? dataLocal(new Date(n.emitida_em)) : dataLocal();
  const certa = S.despesas.find((d) => d.chave_cupom === n.chave), talvez = !certa && S.despesas.find((d) => !d.nota_id && d === parecida(n.valor, data, null)) || null;
  const x = certa || talvez;
  F = { nota: n, pago_por: euId, dono: null, categoria: "Mercado", certa, talvez, mesma: certa ? "sim" : null };
  const lojas = new Map(S.notas.filter((x) => x.loja && n.loja && norm(x.loja) === norm(n.loja)).map((x) => [x.id, x]));
  const ult = S.despesas.filter((d) => lojas.has(d.nota_id)).sort((p, q) => q.data.localeCompare(p.data))[0];
  if (ult?.cartao && (!ult.fatura_id || cartoes().some((c) => c.id === ult.fatura_id))) { F.card = cartaoDe(ult); F.dica = "Sugerido pela última compra nesta loja."; }
  const avisos = [];
  if (n.itens_faltando > 0) avisos.push(`A nota informa ${n.itens_faltando} ${n.itens_faltando === 1 ? "item" : "itens"} a mais do que o app conseguiu ler.`);
  if (Math.abs(n.diferenca) >= .02) avisos.push(`A soma dos itens difere do valor pago em ${reais(Math.abs(n.diferenca))}.`);
  abrir("Conferir cupom", `${avisos.length ? `<div class="nota-aviso">${avisos.join(" ")} Confira o valor antes de salvar.</div>` : ""}
    ${x ? `<div class="nota-aviso">${certa ? "Esta compra já foi lançada só pelo valor" : "Já existe uma despesa com o mesmo valor"}: <b>${esc(x.descricao)}</b>, ${reais(x.valor)}, em ${dataBR(x.data)}, ${x.fatura_id ? "no cartão" : "paga por"} ${esc(porQuem(x))}. ${certa ? "Os itens vão completar essa despesa. Quem pagou, a categoria e a divisão continuam como estão." : "Se for a mesma compra, os itens completam essa despesa, sem lançar outra."}</div>${talvez ? seg("mesma", [["sim", "É a mesma compra"], ["nao", "É outra compra"]]) : ""}` : ""}
    <label class="campo">Valor pago<input id="dValor" class="valorzao" inputmode="decimal" value="${paraCampo(n.valor)}"></label>${n.desconto ? `<p class="fraco" style="text-align:center;margin-top:4px">Com ${reais(n.desconto)} de desconto</p>` : ""}
    <label class="campo">Descrição<input id="dDesc" maxlength="200" value="${esc(n.loja || "Mercado")}"></label>${camposPessoa()}
    <div class="duas">${campoCat()}<label class="campo">Data<input id="dData" type="date" value="${data}"></label></div>
    <h3 style="margin:20px 0 2px">${n.itens.length} ${n.itens.length === 1 ? "item" : "itens"}</h3><p class="fraco" style="margin-bottom:8px">Os marcados também entram na despensa.</p>
    <div class="lista">${n.itens.map((i, k) => `<label class="item"><input type="checkbox" data-item="${k}" checked><span class="m">${esc(i.nome)}<small>${qtd(i.quantidade)} ${esc(i.unidade)}</small></span><span class="v">${reais(i.valor)}</span></label>`).join("")}</div>`,
    `<button class="btn" data-a="salvarCupom">Salvar despesa</button>`);
  mostrarCartao();
}
async function salvarCupom(bt) {
  const d = lerDespesa(); if (!d) return;
  if (F.talvez && !F.mesma) return avisar("Diga se é a mesma compra ou outra.");
  if (F.mesma === "sim") d.completar = (F.certa || F.talvez).id;
  const n = F.nota, itens = n.itens.map((i, k) => ({ ...i, despensa: $(`[data-item="${k}"]`).checked }));
  const nota = { chave: n.chave, loja: n.loja, emitida_em: n.emitida_em, desconto: n.desconto, feito_em: new Date().toISOString() };
  if (!remoto) demo.importar({ ...nota, valor: d.valor }, d, itens);
  else {
    bt.disabled = true; bt.textContent = "Salvando…";
    let falha = null;
    if (d.completar) await sincronizar(); // a despesa a completar precisa já estar no servidor
    try { if (fila.some((o) => o.alvo === d.completar)) throw new TypeError("rede"); await rpc("importar_nota", { p_nota: nota, p_despesa: d, p_itens: itens }); } catch (e) { falha = e; }
    await sincronizar();
    // A conexão pode ter caído depois de o servidor gravar: quem responde é a lista de cupons.
    if (falha && !(semRede(falha) && S.notas.some((x) => x.chave === n.chave))) {
      bt.disabled = false; bt.textContent = "Salvar despesa";
      return avisar(semRede(falha) ? "Sem conexão, e não deu para confirmar. Tente de novo: o cupom não será lançado duas vezes." : falha.message);
    }
  }
  ui.aba = "despesas"; ui.mes = mesDe(d); ui.cat = ui.pessoa = ui.busca = "";
  fechar(); desenhar(); avisar(d.fatura_id && !d.completar ? `Itens na despensa. O valor fica na fatura: ${nomeCartao(d)}.` : "Despesa salva, com os itens do cupom.");
}

// ---------- ações ----------
const produto = (id) => S.produtos.find((p) => p.id === id);
const novoProduto = (l) => inserir("produtos", { id: l.id || uuid(), nome: l.nome, unidade: l.unidade || "un", qtd_comprar: 1 });
const antesDeAcabar = new Map(); // para desfazer um toque em "Acabou" por engano
const COLUNAS_DESPESA = ["id", "data", "descricao", "valor", "categoria", "pago_por", "dono", "cartao", "parcelas", "primeira_fatura", "fatura_id"];
const acoes = {
  sub: (v) => { ui.sub = v; desenhar(); },
  verConjunta: (v) => { Object.assign(ui, { aba: "contas", sub: "conj", mes: v }); fechar(); desenhar(); scrollTo(0, 0); },
  combinar: () => {
    const m = ui.mes, c = calcularDeposito(m); if (!(c.valores[0] + c.valores[1] > 0)) return avisar("Cadastre as contas fixas ou informe os outros gastos.");
    const ja = depositosDe(m);
    return avisarSe(registrar(...dupla().map((p, i) => ja[i] ? alterar("depositos", ja[i], { base: c.base[i], valor: c.valores[i] }) : inserir("depositos", { id: idDeposito(p.user_id, m), mes: m + "-01", tipo: "deposito", pessoa: p.user_id, base: c.base[i], valor: c.valores[i], feito_em: null, criado_em: new Date().toISOString() }))), "Valores combinados.");
  },
  recalcular: () => {
    const m = ui.mes, c = calcularDeposito(m), ds = depositosDe(m);
    if (ds.every((d, i) => cent(d.valor) === c.valores[i] && cent(d.base) === c.base[i])) return avisar("Os valores continuam os mesmos.");
    if (confirm(`Com os dados de hoje: ${dupla().map((p, i) => `${p.nome} ${reais(c.valores[i])}`).join(" e ")}. Trocar os valores combinados?`)) return acoes.combinar();
  },
  deposito: folhaDeposito,
  depositou: (v) => {
    const d = S.depositos.find((x) => x.id === v), n = nome(d.pessoa);
    if (d.feito_em && !confirm(`Desfazer o depósito de ${n}?`)) return;
    return avisarSe(registrar(alterar("depositos", d, { feito_em: d.feito_em ? null : dataLocal() })), d.feito_em ? "Depósito desfeito." : `Depósito de ${n} registrado.`);
  },
  salvarDeposito: () => {
    const { d } = F, valor = cent(lerNumero($("#jValor").value)), feito_em = F.feito ? $("#jFeito").value : null;
    if (!(valor >= 0)) return avisar("Informe o valor do depósito."); if (feito_em === "") return avisar("Informe a data.");
    const campos = { ...(valor !== cent(d.valor) && { valor }), ...(!igual(feito_em, d.feito_em) && { feito_em }) }; fechar();
    if (Object.keys(campos).length) return avisarSe(registrar(alterar("depositos", d, campos)), "Depósito salvo.");
  },
  fecharMes: folhaFechar,
  salvarFechamento: () => {
    const { mes, f } = F, base = lerSaldo(), valor = cent(lerNumero($("#zInv").value || "0")), feito_em = $("#zData").value;
    if (Number.isNaN(base)) return avisar("Informe o saldo da conta."); if (!(valor >= 0)) return avisar("Confira o valor do investimento."); if (!feito_em) return avisar("Informe a data.");
    if (valor > Math.max(0, base)) return avisar("O investimento não pode ser maior que o saldo.");
    if (base > valor && !confirm(`Vão ficar ${reais(base - valor)} na conta conjunta para o mês seguinte. Está certo?`)) return;
    const campos = Object.fromEntries(Object.entries({ base, valor, feito_em }).filter(([k, v]) => !f || (k === "feito_em" ? v !== f[k] : v !== cent(f[k])))); fechar();
    if (Object.keys(campos).length) return avisarSe(registrar(f ? alterar("depositos", f, campos) : inserir("depositos", { id: idDeposito(null, mes), mes: mes + "-01", tipo: "fechamento", pessoa: null, base, valor, feito_em, criado_em: new Date().toISOString() })), "Mês fechado.");
  }, novaParcelada: () => folhaDespesa(null, null, true),
  aba: (v) => { if (ui.aba !== v) { ui.busca = ""; ui.sub = "mes"; } ui.aba = v; desenhar(); scrollTo(0, 0); },
  mes: (v) => { ui.mes = v; desenhar(); },
  verPessoa: (v) => { Object.assign(ui, { aba: "despesas", pessoa: v, cat: "", busca: "" }); desenhar(); scrollTo(0, 0); },
  verCat: (v) => { Object.assign(ui, { aba: "despesas", cat: v, pessoa: "", busca: "" }); desenhar(); scrollTo(0, 0); },
  fPessoa: (v) => { ui.pessoa = ui.pessoa === v ? "" : v; desenhar(); },
  fCat: (v) => { ui.cat = ui.cat === v ? "" : v; desenhar(); },
  verEstoque: (v) => { Object.assign(ui, { aba: "despensa", estoque: v, busca: "" }); desenhar(); scrollTo(0, 0); },
  fEstoque: (v) => { ui.estoque = ui.estoque === v ? "" : v; desenhar(); },
  mais: () => abrir("Adicionar", [["cupom", IC.qr, "Ler cupom fiscal", "Lança a despesa e abastece a despensa"], ["manual", IC.despesas, "Despesa manual", "Serviços e compras sem cupom"], ["novaConta", IC.contas, "Conta fixa", "Luz, água, internet, faturas de cartão"], ["novaParcelada", IC.futuro, "Compra parcelada", "Em qualquer cartão de crédito"], ["novoProduto", IC.despensa, "Produto na despensa", "Algo que já está em casa"]]
    .map(([a, i, t, d]) => `<button class="opcao" data-a="${a}">${i}<span><b>${t}</b><span class="fraco">${d}</span></span></button>`).join("")),
  manual: (v) => { const d = v && S.despesas.find((x) => x.chave_cupom === v); if (d) { fechar(); return avisar("Esta compra já foi lançada em " + dataBR(d.data) + "."); } folhaDespesa(null, v || null); }, cupom: folhaCupom, novoProduto: () => folhaProduto(),
  cupomDemo: () => conferirCupom(demo.cupom()),
  tentarCupom: (v) => lerCupom({ url: v }),
  lerColado: (v) => { const t = $("#colar").value.trim(); if (!t) return avisar("Cole o link ou o texto da nota."); lerCupom(/^https?:\/\/\S+$/i.test(t) ? { url: t } : /^[\d\s]{44,60}$/.test(t) && t.replace(/\D/g, "").length === 44 ? { url: "https://dfe-portal.svrs.rs.gov.br/Dfe/QrCodeNFce?p=" + t.replace(/\D/g, "") + "|3|1" } : { texto: t, ...(v && { chave: v }) }); },
  salvarCupom: (_, bt) => salvarCupom(bt),
  editar: (v) => folhaDespesa(S.despesas.find((d) => d.id === v)),
  seg: (v, bt) => { F[bt.dataset.c] = v || null; bt.parentNode.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === bt)); if (bt.dataset.c === "card") { F.fatura = null; mostrarCartao(); } if (bt.dataset.c === "feito") $("#jData").hidden = !v; if (bt.dataset.c === "paga") $("#cPago").hidden = !v; },
  cobranca: (v) => folhaCobranca(v), futuro: folhaFuturo, novaConta: () => folhaConta(), sugerida: (v) => folhaConta(null, SUGESTOES[v]), sugestoes: (v) => { ocultas.gravar(!!v); desenhar(); scrollTo(0, 0); },
  mesConta: (v, bt) => { const n = Number(v); F.meses = F.meses.includes(n) ? F.meses.filter((x) => x !== n) : [...F.meses, n].sort((a, b) => a - b); bt.setAttribute("aria-pressed", F.meses.includes(n)); }, editarConta: (v) => folhaConta(conta(v)),
  pagar: (v) => {
    const [id, m] = v.split("|"), x = contasDoMes(m).find((y) => y.ct.id === id); if (!x) return;
    if (x.paga) { if (confirm(`Desfazer o pagamento de ${x.ct.nome}?`)) return avisarSe(registrar(alterar("cobrancas", x.c, { pago_em: null })), "Voltou para “A pagar”."); return; }
    if (!x.c || !x.valor) return folhaCobranca(v, true); // valor ainda não confirmado
    F = { ct: x.ct, c: x.c, mes: m }; const g = gravarCobranca({ pago_em: dataLocal() }); F = null;
    return avisarSe(g, `${x.ct.nome}: paga hoje, ${pagador(x.c.pago_por)}.`);
  },
  salvarCobranca: () => {
    const valor = cent(lerNumero($("#cValor").value)), vencimento = $("#cVence").value, pago_em = F.paga ? $("#cData").value : null;
    if (!(valor > 0)) { avisar("Informe o valor da conta."); return $("#cValor").focus(); }
    if (!vencimento || pago_em === "") return avisar("Informe a data.");
    if (pago_em > dataLocal()) return avisar("A data do pagamento ainda não chegou.");
    const g = gravarCobranca({ valor, vencimento, pago_em, pago_por: F.pago_por }); fechar(); return avisarSe(g, pago_em ? "Conta paga." : "Conta salva.");
  },
  semConta: () => { const g = gravarCobranca({ valor: 0, vencimento: $("#cVence").value || vence(F.ct, F.mes), pago_em: dataLocal(), pago_por: F.pago_por }); fechar(); return avisarSe(g, "Marcada como sem conta neste mês."); },
  salvarConta: () => {
    const n = $("#fNome").value.trim(), dia = Number($("#fDia").value), v = $("#fValor").value.trim(), valor_previsto = v ? cent(lerNumero(v)) : null, fatura = $("#fFatura").checked;
    if (!n) return avisar("Informe o nome da conta.");
    if (!(Number.isInteger(dia) && dia >= 1 && dia <= 31)) return avisar("O dia do vencimento vai de 1 a 31.");
    if (v && !(valor_previsto > 0)) return avisar("Confira o valor habitual.");
    if (!fatura && S.despesas.some((d) => d.fatura_id === F.id)) return avisar("Há compras lançadas neste cartão. Ela precisa continuar como fatura.");
    if (F.meses && !F.meses.length) return avisar("Escolha em que meses a conta vence.");
    const divisao = lerPartes(); if (divisao === false) return avisar("As duas partes precisam somar 100%.");
    const d = { nome: n, dia, valor_previsto, fatura, divisao, meses: F.meses?.length === 12 ? null : F.meses, categoria: $("#dCat").value, pago_por: F.pago_por };
    let op;
    if (F.novo) ["meses", "divisao"].forEach((c) => { if (!d[c]) delete d[c]; });
    if (F.novo) op = inserir("contas", { id: F.id, ...d, inicio: $("#fInicio").value + "-01", criado_em: new Date().toISOString() });
    else { const campos = Object.fromEntries(Object.entries(d).filter(([k, x]) => k === "valor_previsto" ? (cent(x) || 0) !== (cent(F.antes[k]) || 0) : !igual(x, F.antes[k]))); if (!Object.keys(campos).length) return fechar(); op = alterar("contas", F.antes, campos); }
    ui.aba = "contas"; ui.sub = "mes"; if (F.novo) ui.mes = mesHoje(); fechar(); return avisarSe(registrar(op), "Conta salva.");
  },
  encerrarConta: () => {
    if (!confirm(`Encerrar “${F.antes.nome}”? Ela deixa de aparecer nos próximos meses. O histórico continua.`)) return;
    const ct = F.antes, h = mesHoje(), fim = (S.cobrancas.some((c) => c.conta_id === ct.id && c.mes.startsWith(h)) ? mesSoma(h, 1) : h) + "-01"; fechar(); return avisarSe(registrar(alterar("contas", ct, { fim })), "Conta encerrada.");
  },
  reabrirConta: () => { const ct = F.antes; fechar(); return avisarSe(registrar(alterar("contas", ct, { fim: null, inicio: mesHoje() + "-01" })), "Conta de volta."); },
  excluirConta: () => { if (!confirm("Excluir esta conta?")) return; const ct = F.antes; fechar(); return avisarSe(registrar(remover("contas", ct)), "Conta excluída."); },
  baixarCopia: async (_, bt) => {
    bt.disabled = true;
    try { baixarArquivo(`bastos-copia-${dataLocal()}.json`, [JSON.stringify(await montarCopia())], "application/json"); await disco.gravar("ultimaCopia", dataLocal()); const e = $("#ultimaCopia"); if (e) e.textContent = `Última cópia neste celular: ${dataBR(dataLocal())}.`; avisar("Cópia baixada."); }
    catch (e) { falhaCopia(e); } finally { bt.disabled = false; }
  },
  restaurarCopia: async (_, bt) => {
    const c = F.copia; bt.disabled = true; bt.textContent = "Trocando…";
    try {
      baixarArquivo(`bastos-antes-de-restaurar-${dataLocal()}.json`, [JSON.stringify(await montarCopia())], "application/json");
      await rpc("restaurar_copia", { p_copia: c }); versoes = {}; await sincronizar(); fechar(); desenhar(); avisar("Cópia restaurada.");
    } catch (e) { bt.disabled = false; bt.textContent = "Trocar tudo pela cópia"; semRede(e) ? avisar("Sem conexão. Confira no app se a troca foi feita antes de repetir.") : avisar(e.message); }
  },
  salvarDespesa: () => {
    const d = lerDespesa(); if (!d) return;
    let op;
    if (F.novo) {
      const p = parecida(d.valor, d.data, F.id);
      if (p && !confirm(`Já existe uma despesa de ${reais(p.valor)} em ${dataBR(p.data)}: “${p.descricao}”, ${p.fatura_id ? "no cartão" : "paga por"} ${porQuem(p)}. É outra compra? Toque em OK para lançar mesmo assim.`)) return;
      // A divisão vai junto: vale a deste momento, mesmo que só suba depois.
      if (!d.cartao) ["cartao", "parcelas", "primeira_fatura", "fatura_id"].forEach((c) => delete d[c]);
      op = inserir("despesas", { id: F.id, ...d, divisao: divisaoAtual(), criado_em: new Date().toISOString(), ...(F.chave_cupom && { chave_cupom: F.chave_cupom }) });
    } else {
      const campos = Object.fromEntries(Object.entries(d).filter(([k, v]) => !igual(v, F.antes[k])));
      if (!Object.keys(campos).length) return fechar();
      op = alterar("despesas", F.antes, campos); // a versão de quando o formulário foi aberto
    }
    ui.mes = ui.aba === "despesas" ? mesDe(d) : d.data.slice(0, 7); fechar();
    return avisarSe(registrar(op), d.parcelas > 1 ? `Compra salva: ${d.parcelas} parcelas a partir de ${mesNome(d.primeira_fatura.slice(0, 7))}.` : soControle(d) ? `Guardada na fatura: ${nomeCartao(d)}.` : "Despesa salva.");
  },
  excluirDespesa: () => {
    const d = F.antes;
    if (d.nota_id) return folhaExcluirCupom(d);
    if (!confirm("Excluir esta despesa?")) return;
    fechar(); return avisarSe(registrar(remover("despesas", d)), "Despesa excluída.");
  },
  excluirCupom: () => {
    const d = F.despesa, tirar = [...document.querySelectorAll("[data-tirar]:checked")].map((e) => e.dataset.tirar);
    fechar(); return avisarSe(registrar({ tipo: "cupom", t: "notas", id: d.nota_id, alvo: d.id, versao: d.versao, tirar, antes: d }), "Despesa excluída.");
  },
  atencao: () => folhaAtencao(),
  resolver: (v, bt) => { if (bt.dataset.n !== "descartar" || confirm("Descartar de vez? Isto não será lançado.")) return resolver(v, bt.dataset.n); },
  acertos: folhaAcertos,
  salvarAcerto: () => { const v = cent(lerNumero($("#aValor").value)); if (!(v > 0)) return avisar("Informe o valor transferido."); const a = { id: uuid(), data: dataLocal(), de: F.de, para: F.para, valor: v }; fechar(); return avisarSe(registrar(inserir("acertos", a)), "Acerto registrado."); },
  excluirAcerto: (v) => { if (confirm("Excluir este acerto?")) { registrar(remover("acertos", S.acertos.find((a) => a.id === v))); folhaAcertos(); } },
  produto: (v) => folhaProduto(produto(v)),
  salvarProduto: () => {
    const n = $("#pNome").value.trim(), q = lerNumero($("#pQtd").value);
    if (!n) return avisar("Informe o nome do produto.");
    if (!(q >= 0)) return avisar("Informe a quantidade.");
    if (S.produtos.some((p) => p.id !== F.id && norm(p.nome) === norm(n))) return avisar("Já existe um produto com esse nome. Use “Juntar produtos”.");
    const f = F, unidade = $("#pUn").value, ops = []; fechar();
    if (f.novo) ops.push(novoProduto({ id: f.id, nome: n, unidade }));
    else if (n !== f.nome || unidade !== f.unidade) ops.push(alterar("produtos", f, { ...(n !== f.nome && { nome: n }), ...(unidade !== f.unidade && { unidade }) }));
    if (f.novo ? q > 0 : qtd(q) !== qtd(f.quantidade)) ops.push(mover(f.id, { tipo: "contagem", contagem: q }));
    if (ops.length) return avisarSe(registrar(...ops), "Produto salvo.");
  },
  excluirProduto: () => { if (!confirm("Excluir este produto da despensa?")) return; const f = F; fechar(); return avisarSe(registrar(remover("produtos", f)), "Produto excluído."); },
  juntar: async (_, bt) => {
    const para = $("#pJuntar").value, de = F.id; if (!para) return avisar("Escolha o outro produto.");
    if (!confirm(`Juntar “${F.nome}” em “${produto(para).nome}”? Os próximos cupons vão reconhecer os dois nomes.`)) return;
    if (!remoto) demo.juntar(de, para);
    else {
      bt.disabled = true;
      try { await sincronizar(); if (fila.length) throw new TypeError("rede"); await rpc("juntar_produtos", { p_de: de, p_para: para }); await sincronizar(); }
      catch (e) { bt.disabled = false; return avisar(semRede(e) ? "Sem conexão. Tente de novo quando houver sinal." : e.message); }
    }
    fechar(); desenhar(); avisar("Produtos juntados.");
  },
  qtd: (v, bt) => registrar(mover(v, { delta: Number(bt.dataset.n) })),
  status: (v, bt) => {
    const p = produto(v), n = bt.dataset.n, desfaz = p.status === n, a = antesDeAcabar.get(v);
    if (n === "acabou" && !desfaz) { antesDeAcabar.set(v, p); return registrar(mover(v, { tipo: "contagem", contagem: 0 })); }
    if (n === "acabou") return registrar(mover(v, { tipo: "contagem", contagem: Number(a?.quantidade) || 1, status: a?.status === "pouco" ? "pouco" : "tem" }));
    return registrar(mover(v, { status: desfaz ? "tem" : "pouco", ...(p.status === "acabou" && { tipo: "contagem", contagem: 1 }) }));
  },
  qtdComprar: (v, bt) => { const p = produto(v); return registrar(alterar("produtos", p, { qtd_comprar: Math.max(1, Number(p.qtd_comprar) + Number(bt.dataset.n)) }, false)); },
  comprei: (v) => {
    const p = produto(v), q = Number(p.qtd_comprar);
    return avisarSe(registrar(mover(v, { tipo: "comprei", delta: q, status: "tem" }), ...(q !== 1 ? [alterar("produtos", p, { qtd_comprar: 1 }, false)] : [])), p.nome + " voltou para a despensa.");
  },
  compartilhar: async () => {
    const l = S.produtos.filter((p) => p.status !== "tem").sort(porNome), t = "Lista de compras\n" + l.map((p) => `• ${p.nome}: ${qtd(p.qtd_comprar)} ${p.unidade}`).join("\n");
    if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e.name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(t); avisar("Lista copiada. Cole no WhatsApp."); } catch { avisar("Este navegador não deixou copiar a lista."); }
  },
  ajustes: folhaAjustes,
  salvarCota: async (_, bt) => {
    const c = Number($("#cota").value);
    if (remoto) { bt.disabled = true; try { await rpc("definir_divisao", { p_divisao: Object.fromEntries(dupla().map((p, i) => [p.user_id, i ? 100 - c : c])) }); await sincronizar(); } catch (e) { bt.disabled = false; return avisar(semRede(e) ? "Sem conexão. A divisão não mudou." : e.message); } }
    else { const [a, b] = dupla(); a.cota = c; b.cota = 100 - c; }
    fechar(); desenhar(); avisar("Divisão salva.");
  },
  exportar: () => {
    // Aspas e apóstrofo inicial evitam que uma descrição vire fórmula na planilha.
    const c = (v) => `"${String(v ?? "").replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""')}"`;
    // Uma linha por parcela e por conta paga: a soma por mês das que somam no gasto bate com o painel.
    const tudo = [...S.despesas.flatMap(fatias), ...pagasComoDespesa()].sort((a, b) => a.mes.localeCompare(b.mes) || a.data.localeCompare(b.data));
    const l = [["Mês", "Data", "Descrição", "Categoria", "Valor", "Parcela", "Quem pagou", "Soma no gasto"], ...tudo.map((d) => [d.mes.split("-").reverse().join("/"), dataBR(d.data), d.descricao, d.categoria, paraCampo(d.valor), d.parcela ? `${d.parcela} de ${d.parcelas}` : "", porQuem(d), soControle(d) ? "Não, conta na fatura" : "Sim"])];
    baixarArquivo(`despesas-${dataLocal()}.csv`, ["\ufeff" + l.map((x) => x.map(c).join(";")).join("\r\n")], "text/csv");
  },
  sair: async () => {
    await lerPendencias(); const n = fila.length + atencao.length;
    if (n && !confirm(`${n} ${n === 1 ? "alteração ainda não foi enviada e será perdida" : "alterações ainda não foram enviadas e serão perdidas"}. Sair mesmo assim?`)) return;
    const s = sessao.ler(); if (s) auth("logout?scope=local", {}, s.acesso).catch(() => {});
    const meus = [fila, atencao]; sessao.gravar(null);
    await disco.op("readwrite", ["fila", "atencao"], (f, a) => { meus[0].forEach((o) => f.delete(o.n)); meus[1].forEach((x) => a.delete(x.id)); });
    await limparTudo(); fechar(); desenhar();
  },
  recarregar: () => sincronizar(),
  fechar, veu: (_, el, ev) => { if (ev.target === el) fechar(); },
};
// Apaga a cópia dos dados. O que outra pessoa ainda não enviou continua guardado, separado por login.
async function limparTudo() { S = vazio(); base = vazio(); versoes = {}; fila = []; atencao = []; gravando.clear(); euId = null; semCasa = false; await disco.gravar("estado", null); }

document.addEventListener("click", (ev) => { const el = ev.target.closest("[data-a]"); if (el) acoes[el.dataset.a]?.(el.dataset.v, el, ev); });
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && folha.innerHTML) fechar(); });
document.addEventListener("input", (ev) => {
  if (ev.target.id === "busca") { ui.busca = ev.target.value; desenhar(); }
  if (ev.target.id === "dValor") mostrarCartao();
  if (ev.target.id === "cValor") mostrarFatura();
  if (ev.target.id === "zSaldo") { const v = lerSaldo(); if (!Number.isNaN(v)) $("#zInv").value = paraCampo(Math.max(0, v)); mostrarDiferenca(); }
  if (ev.target.dataset.parte) { // completa a parte da outra pessoa
    const n = lerNumero(ev.target.value), o = [...document.querySelectorAll("[data-parte]")].find((e) => e !== ev.target);
    if (n >= 0 && n <= 100) o.value = qtd(cent(100 - n));
  }
  if (ev.target.id === "cota") { $("#cA").textContent = ev.target.value + "%"; $("#cB").textContent = 100 - ev.target.value + "%"; }
});
document.addEventListener("change", async (ev) => {
  if (ev.target.id === "tirarTodos") document.querySelectorAll("[data-tirar]").forEach((e) => { e.checked = ev.target.checked; });
  if (ev.target.dataset.tirar) $("#tirarTodos").checked = !$("[data-tirar]:not(:checked)");
  if (ev.target.id === "dParc") { F.parcelas = Number(ev.target.value); mostrarCartao(); }
  if (ev.target.id === "dFat") { F.fatura = ev.target.value; mostrarCartao(); }
  if (ev.target.id === "dData") mostrarCartao();
  if (ev.target.id === "cjOutros") { const v = ev.target.value.trim(), n = cent(lerNumero(v)); ui.outros[ui.mes] = v ? (n >= 0 ? n : 0) : 0; desenhar(); }
  if (ev.target.id === "fDivide") mostrarPartes();
  if (ev.target.id === "fQuando") { F.meses = ev.target.value ? F.antes?.meses || [] : null; mostrarMeses(); }
  if (ev.target.id === "fFatura") { const c = $("#dCat"); if (ev.target.checked && c.value === "Contas") c.value = "Cartão de crédito"; }
  if (ev.target.id === "fDia") { const i = $("#fInicio"); if (i) i.selectedIndex = Number(ev.target.value) < new Date().getDate() ? 1 : 0; } // já venceu neste mês
  if (ev.target.id === "arqCopia" && ev.target.files[0]) { await abrirCopia(ev.target.files[0]); return; }
  if (ev.target.id !== "fotoCupom" || !ev.target.files[0]) return;
  const img = new Image(), u = URL.createObjectURL(ev.target.files[0]);
  try { img.src = u; await img.decode(); const q = await acharQR(img, img.naturalWidth, img.naturalHeight); q && /\d{44}/.test(q) ? lerCupom({ url: q }) : avisar("Não achei o QR code. Tire a foto mais de perto e com boa luz."); }
  catch { avisar("Não consegui abrir essa foto."); } finally { URL.revokeObjectURL(u); ev.target.value = ""; }
});
document.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  if (ev.target.id === "fComprar") {
    const n = $("#novoItem").value.trim(); if (!n) return;
    const p = S.produtos.find((x) => norm(x.nome) === norm(n)); $("#novoItem").value = "";
    if (p) { p.status === "tem" ? registrar(mover(p.id, { status: "pouco" })) : avisar("Já está na lista."); }
    else registrar(novoProduto({ nome: n }));
  }
  if (ev.target.id === "fEntrar") {
    const bt = $("button", ev.target), email = $("#eEmail").value.trim(); bt.disabled = true; bt.textContent = "Entrando…";
    try {
      const s = montarSessao(await auth("token?grant_type=password", { email, password: $("#eSenha").value }));
      if (euId && euId !== s.id) await limparTudo();
      sessao.gravar(s); euId = s.id; await lerPendencias(); refazer(); desenhar(); sincronizar();
    } catch (e) { telaEntrar(semRede(e) ? "Sem conexão com o servidor, ou o endereço no config.js está errado." : /invalid login/i.test(e.message) ? "E-mail ou senha não conferem." : e.message); $("#eEmail").value = email; }
  }
  if (ev.target.id === "fSenha") {
    try { await auth("user", { password: $("#nSenha").value }, await token(), "PUT"); fechar(); avisar("Senha trocada."); }
    catch (e) { avisar(semRede(e) ? "Sem conexão. A senha não mudou." : "A senha não mudou: " + e.message); }
  }
});

// ---------- início ----------
(async () => {
  if (!remoto) { demo.iniciar(); return desenhar(); }
  const g = await disco.ler("estado"), s = sessao.ler();
  if (g?.base && (!s || g.euId === s.id)) { ({ euId, base, versoes } = g); base = { ...vazio(), ...base }; }
  if (s) euId = s.id;
  await lerPendencias(); refazer();
  desenhar(); sincronizar();
  const ver = () => { if (document.visibilityState === "visible") sincronizar(); };
  setInterval(ver, 20000); document.addEventListener("visibilitychange", ver); addEventListener("online", ver);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
