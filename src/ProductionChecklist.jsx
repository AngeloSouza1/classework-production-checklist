import { useEffect, useMemo, useState } from "react";
import { configured, neon } from "./neon";
import "./auth.css";

const STORAGE_KEY = "classework-production-checklist-v1";
const CUSTOM_ITEMS_KEY = "classework-production-checklist-custom-v1";
const CUSTOM_CARDS_KEY = "classework-production-checklist-cards-v1";
const CATEGORY_ICONS = { "Acesso e segurança": "🔐", Servidores: "🖥️", Comunicação: "💬", Produtividade: "📋", Integrações: "🔌", "Sr. Atarefado": "🤖", Segurança: "🛡️", Administração: "📊", Produção: "🚀" };

const ITEMS = [
  { id: "auth", category: "Acesso e segurança", icon: "🔑", label: "Registrar, entrar e sair da conta" },
  { id: "reset", category: "Acesso e segurança", label: "Recuperar e redefinir senha" },
  { id: "2fa", category: "Acesso e segurança", label: "Configurar, ativar e desativar 2FA" },
  { id: "servers", category: "Servidores", label: "Criar servidor, editar dados e convidar membros" },
  { id: "permissions", category: "Servidores", label: "Validar cargos, permissões e usuários suspensos" },
  { id: "channels", category: "Comunicação", label: "Criar canais de texto e voz" },
  { id: "messages", category: "Comunicação", label: "Enviar mensagens, anexos, respostas e reações" },
  { id: "dm", category: "Comunicação", label: "Conversar por mensagem direta" },
  { id: "kanban", category: "Produtividade", label: "Criar, mover, editar e excluir cards do quadro" },
  { id: "tasks", category: "Produtividade", label: "Criar tarefas, checklist e lembretes" },
  { id: "docs", category: "Produtividade", label: "Criar e editar documentos/whiteboards" },
  { id: "mail", category: "Integrações", label: "Ler, enviar, responder e agendar e-mails" },
  { id: "calendar", category: "Integrações", label: "Sincronizar calendário e criar eventos" },
  { id: "whatsapp", category: "Integrações", label: "Enviar mensagem pelo WhatsApp" },
  { id: "livekit", category: "Integrações", label: "Entrar em chamada, áudio, vídeo e compartilhamento" },
  { id: "atarefado", category: "Sr. Atarefado", label: "Chat, comandos, alertas e integrações do Sr. Atarefado" },
  { id: "uploads", category: "Segurança", label: "Upload, download autenticado e bloqueio de arquivos proibidos" },
  { id: "webhooks", category: "Segurança", label: "Cadastrar webhook, validar assinatura e testar entrega" },
  { id: "admin", category: "Administração", label: "Painel admin, métricas, auditoria e gestão de usuários" },
  { id: "mobile", category: "Produção", label: "Validar responsividade e experiência em celular" },
  { id: "errors", category: "Produção", label: "Confirmar mensagens de erro e recuperação sem travamento" },
  { id: "backup", category: "Produção", label: "Confirmar backup, restauração e monitoramento" },
];

function loadState() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); } catch { return {}; }
}

export default function ProductionChecklist() {
  const [statuses, setStatuses] = useState(loadState);
  const [customItems, setCustomItems] = useState(() => { try { return JSON.parse(localStorage.getItem(CUSTOM_ITEMS_KEY) || "[]"); } catch { return []; } });
  const [customCards, setCustomCards] = useState(() => { try { return JSON.parse(localStorage.getItem(CUSTOM_CARDS_KEY) || "[]"); } catch { return []; } });
  const [collapsedCategories, setCollapsedCategories] = useState(() => Object.fromEntries(Object.keys(CATEGORY_ICONS).map((category) => [category, true])));
  const [showAdd, setShowAdd] = useState(false);
  const [showAddCard, setShowAddCard] = useState(false);
  const [newCard, setNewCard] = useState({ label: "", icon: "📌" });
  const [newItem, setNewItem] = useState({ label: "", category: "Produção", icon: "✅" });
  const [dark, setDark] = useState(() => localStorage.getItem("classework-checklist-theme") === "dark");
  const [session, setSession] = useState(null);
  const [authChecked, setAuthChecked] = useState(!configured);
  const [authForm, setAuthForm] = useState({ email: "", password: "" });
  const [authMode, setAuthMode] = useState("sign-in");
  const [authError, setAuthError] = useState("");
  const [syncState, setSyncState] = useState(configured ? "loading" : "local");
  const [remoteReady, setRemoteReady] = useState(!configured);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const allItems = [...ITEMS, ...customItems];
  useEffect(() => {
    if (!neon) return;
    neon.auth.getSession().then(({ data }) => setSession(data?.session || data?.user ? data : null)).catch(() => {}).finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!neon || !session) return;
    neon.from("checklist_state").select("data").eq("id", "main").then(({ data, error }) => {
      if (error) { console.error("Neon load:", error.code, error.message, error.details, error.hint); setSyncState("error"); return; }
      const remote = data?.[0]?.data;
      if (remote) {
        if (remote.statuses) { setStatuses(remote.statuses); localStorage.setItem(STORAGE_KEY, JSON.stringify(remote.statuses)); }
        if (remote.customItems) { setCustomItems(remote.customItems); localStorage.setItem(CUSTOM_ITEMS_KEY, JSON.stringify(remote.customItems)); }
        if (remote.customCards) { setCustomCards(remote.customCards); localStorage.setItem(CUSTOM_CARDS_KEY, JSON.stringify(remote.customCards)); }
      }
      setRemoteReady(true);
      setSyncState("saved");
    }).catch((error) => { console.error(error); setSyncState("error"); });
  }, [session]);

  useEffect(() => {
    if (!neon || !session || !remoteReady) return;
    setSyncState("saving");
    const timer = setTimeout(() => {
      neon.from("checklist_state").upsert({ id: "main", data: { statuses, customItems, customCards }, updated_at: new Date().toISOString() }).then(({ error }) => { if (error) console.error("Neon save:", error.code, error.message, error.details, error.hint); setSyncState(error ? "error" : "saved"); }).catch(() => setSyncState("error"));
    }, 400);
    return () => clearTimeout(timer);
  }, [statuses, customItems, customCards, remoteReady, session]);

  const categoryIcons = { ...CATEGORY_ICONS, ...Object.fromEntries(customCards.map((card) => [card.label, card.icon])) };
  const groups = useMemo(() => allItems.reduce((result, item) => {
    if (filter !== "all" && (statuses[item.id] || "pending") !== filter) return result;
    if (search && !`${item.category} ${item.label}`.toLowerCase().includes(search.toLowerCase())) return result;
    (result[item.category] ||= []).push(item);
    return result;
  }, {}), [filter, search, statuses, customItems]);
  const counts = allItems.reduce((result, item) => {
    result[statuses[item.id] || "pending"] += 1;
    return result;
  }, { validated: 0, issue: 0, pending: 0 });
  const progress = Math.round((counts.validated / allItems.length) * 100);

  function update(id, status) {
    const next = { ...statuses, [id]: status };
    setStatuses(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function reset() {
    if (!window.confirm("Limpar todas as marcações da homologação?")) return;
    setStatuses({});
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(CUSTOM_ITEMS_KEY);
    localStorage.removeItem(CUSTOM_CARDS_KEY);
    setCustomItems([]);
    setCustomCards([]);
  }

  function addItem(event) {
    event.preventDefault();
    const label = newItem.label.trim();
    if (!label) return;
    const item = { id: `custom-${Date.now()}`, ...newItem, label };
    const next = [...customItems, item];
    setCustomItems(next);
    localStorage.setItem(CUSTOM_ITEMS_KEY, JSON.stringify(next));
    setNewItem({ label: "", category: "Produção", icon: "✅" });
    setShowAdd(false);
  }

  function addCard(event) {
    event.preventDefault();
    const label = newCard.label.trim();
    if (!label || categoryIcons[label]) return;
    const next = [...customCards, { id: `card-${Date.now()}`, label, icon: newCard.icon }];
    setCustomCards(next);
    localStorage.setItem(CUSTOM_CARDS_KEY, JSON.stringify(next));
    setCollapsedCategories((current) => ({ ...current, [label]: true }));
    setNewCard({ label: "", icon: "📌" });
    setShowAddCard(false);
  }

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("classework-checklist-theme", next ? "dark" : "light");
  }

  function toggleCategory(category) {
    setCollapsedCategories((current) => ({ ...current, [category]: !current[category] }));
  }

  async function signIn(event) {
    event.preventDefault();
    setAuthError("");
    try {
      const result = authMode === "sign-up"
        ? await neon.auth.signUp.email({ ...authForm, name: authForm.email.split("@")[0] })
        : await neon.auth.signIn.email(authForm);
      if (result.error) setAuthError(result.error.message || "Login inválido");
      else { setRemoteReady(false); setSyncState("loading"); setSession(result.data?.session || result.data); }
    } catch (error) {
      setAuthError(error?.message || "Não foi possível entrar");
    }
  }

  async function signOut() { await neon?.auth.signOut(); setSession(null); setRemoteReady(false); }

  if (configured && !authChecked) return <main className={`production-checklist auth-screen ${dark ? "dark" : ""}`}><section className="auth-card"><p>Carregando…</p></section></main>;
  if (configured && !session) return <main className={`production-checklist auth-screen ${dark ? "dark" : ""}`}><section className="auth-card"><p className="eyebrow">CHECKLIST DE HOMOLOGAÇÃO</p><h1>{authMode === "sign-up" ? "Criar conta" : "Entrar"}</h1><p>Use seu usuário para acessar o checklist compartilhado.</p><form onSubmit={signIn}><input type="email" autoComplete="email" placeholder="E-mail" value={authForm.email} onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })} required /><input type="password" autoComplete={authMode === "sign-up" ? "new-password" : "current-password"} placeholder="Senha" value={authForm.password} onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })} required /><button type="submit">{authMode === "sign-up" ? "Criar conta" : "Entrar"}</button></form><button className="auth-switch" type="button" onClick={() => { setAuthMode(authMode === "sign-up" ? "sign-in" : "sign-up"); setAuthError(""); }}>{authMode === "sign-up" ? "Já tenho uma conta" : "Criar uma conta"}</button>{authError && <small className="auth-error">{authError}</small>}</section></main>;

  return <main className={`production-checklist ${dark ? "dark" : ""}`}>
    <header className="checklist-hero">
      <div>
        <p className="eyebrow">HOMOLOGAÇÃO EM PRODUÇÃO</p>
        <h1>Checklist geral do Classework</h1>
        <p>Valide cada fluxo real da aplicação e registre o que foi aprovado ou precisa de correção.</p>
      </div>
      <div className="checklist-header-actions"><span className="admin-user">👤 {session?.user?.email || "local"}</span><span className="admin-user" title="Estado da sincronização com o Neon">{{ local: "💾 Só local", loading: "⏳ Carregando…", saving: "⏳ Salvando…", saved: "☁️ Salvo", error: "⚠️ Falha ao salvar no Neon" }[syncState]}</span><button className="theme-toggle" onClick={toggleTheme} aria-label="Alternar modo escuro">{dark ? "☀️ Modo claro" : "🌙 Modo escuro"}</button><button className="checklist-reset" onClick={reset}>Limpar progresso</button><button className="checklist-reset sign-out-button" onClick={signOut}>Sair</button></div>
    </header>
    <section className="checklist-progress" aria-label={`Progresso: ${progress}%`}>
      <div className="progress-top"><strong>{progress}% validado</strong><span>{counts.validated} de {ITEMS.length} itens aprovados</span></div>
      <div className="progress-track"><div style={{ width: `${progress}%` }} /></div>
      <div className="checklist-summary"><span className="status-validated">● {counts.validated} validados</span><span className="status-issue">● {counts.issue} para corrigir</span><span className="status-pending">● {counts.pending} pendentes</span></div>
    </section>
    <section className="checklist-toolbar">
      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar funcionalidade..." aria-label="Buscar funcionalidade" />
      <div className="checklist-filters">{[["all", "Todos"], ["pending", "Pendentes"], ["validated", "Validados"], ["issue", "Corrigir"]].map(([value, label]) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>)}<button className="add-item-button" onClick={() => setShowAdd(!showAdd)}>＋ Novo item</button><button className="add-card-button" onClick={() => setShowAddCard(!showAddCard)}>＋ Novo card</button></div>
    </section>
    {showAdd && <form className="add-item-form" onSubmit={addItem}><input autoFocus value={newItem.label} onChange={(event) => setNewItem({ ...newItem, label: event.target.value })} placeholder="Nome do novo item" required /><select value={newItem.category} onChange={(event) => setNewItem({ ...newItem, category: event.target.value })}>{Object.keys(CATEGORY_ICONS).map((category) => <option key={category}>{category}</option>)}</select><input className="icon-input" value={newItem.icon} onChange={(event) => setNewItem({ ...newItem, icon: event.target.value.slice(0, 4) })} aria-label="Ícone" /><button type="submit">Adicionar</button></form>}
    {showAddCard && <form className="add-item-form add-card-form" onSubmit={addCard}><input autoFocus value={newCard.label} onChange={(event) => setNewCard({ ...newCard, label: event.target.value })} placeholder="Nome do novo card" required /><input className="icon-input" value={newCard.icon} onChange={(event) => setNewCard({ ...newCard, icon: event.target.value.slice(0, 4) })} aria-label="Ícone do card" /><button type="submit">Adicionar card</button></form>}
    <div className="checklist-groups">{Object.entries(groups).map(([category, items]) => { const collapsed = collapsedCategories[category]; const validated = items.filter((item) => statuses[item.id] === "validated").length; const categoryProgress = Math.round((validated / items.length) * 100); return <section className={`checklist-group ${collapsed ? "collapsed" : ""}`} key={category}><button className="group-toggle" onClick={() => toggleCategory(category)} aria-expanded={!collapsed} aria-controls={`items-${category}`}><div className="group-heading"><h2><span>{categoryIcons[category] || "📌"}</span>{category}</h2><div className="category-progress" aria-label={`${category}: ${validated} de ${items.length} validados`}><div className="category-progress-label"><span>{validated}/{items.length} validados</span><span>{categoryProgress}%</span></div><div className="category-progress-track"><div style={{ width: `${categoryProgress}%` }} /></div></div></div><span className="group-toggle-icon" aria-hidden="true">{collapsed ? "＋" : "−"}</span></button>{!collapsed && <div id={`items-${category}`}>{items.map((item) => { const status = statuses[item.id] || "pending"; return <article className={`checklist-item ${status}`} key={item.id}><div className="checklist-item-info"><span className="item-icon">{item.icon || categoryIcons[item.category] || "📌"}</span><div><strong>{item.label}</strong><small>{status === "validated" ? "Fluxo aprovado em produção" : status === "issue" ? "Registrar correção necessária" : "Ainda não validado"}</small></div></div><div className="checklist-actions"><button className={status === "validated" ? "selected" : ""} onClick={() => update(item.id, status === "validated" ? "pending" : "validated")}>✓ Validado</button><button className={status === "issue" ? "selected issue-button" : ""} onClick={() => update(item.id, status === "issue" ? "pending" : "issue")}>! Corrigir</button><button className={status === "pending" ? "selected pending-button" : ""} onClick={() => update(item.id, "pending")}>○ Pendente</button></div></article>; })}</div>}</section>; })}</div>
    {!Object.keys(groups).length && <p className="checklist-empty">Nenhum item encontrado.</p>}
  </main>;
}
