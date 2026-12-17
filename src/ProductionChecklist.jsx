import { useMemo, useState } from "react";

const STORAGE_KEY = "classework-production-checklist-v1";

const ITEMS = [
  { id: "auth", category: "Acesso e segurança", label: "Registrar, entrar e sair da conta" },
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
  const [dark, setDark] = useState(() => localStorage.getItem("classework-checklist-theme") === "dark");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const groups = useMemo(() => ITEMS.reduce((result, item) => {
    if (filter !== "all" && (statuses[item.id] || "pending") !== filter) return result;
    if (search && !`${item.category} ${item.label}`.toLowerCase().includes(search.toLowerCase())) return result;
    (result[item.category] ||= []).push(item);
    return result;
  }, {}), [filter, search, statuses]);
  const counts = ITEMS.reduce((result, item) => {
    result[statuses[item.id] || "pending"] += 1;
    return result;
  }, { validated: 0, issue: 0, pending: 0 });
  const progress = Math.round((counts.validated / ITEMS.length) * 100);

  function update(id, status) {
    const next = { ...statuses, [id]: status };
    setStatuses(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function reset() {
    if (!window.confirm("Limpar todas as marcações da homologação?")) return;
    setStatuses({});
    localStorage.removeItem(STORAGE_KEY);
  }

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("classework-checklist-theme", next ? "dark" : "light");
  }

  return <main className={`production-checklist ${dark ? "dark" : ""}`}>
    <header className="checklist-hero">
      <div>
        <p className="eyebrow">HOMOLOGAÇÃO EM PRODUÇÃO</p>
        <h1>Checklist geral do Classework</h1>
        <p>Valide cada fluxo real da aplicação e registre o que foi aprovado ou precisa de correção.</p>
      </div>
      <div className="checklist-header-actions"><button className="theme-toggle" onClick={toggleTheme} aria-label="Alternar modo escuro">{dark ? "☀️ Modo claro" : "🌙 Modo escuro"}</button><button className="checklist-reset" onClick={reset}>Limpar progresso</button></div>
    </header>
    <section className="checklist-progress" aria-label={`Progresso: ${progress}%`}>
      <div className="progress-top"><strong>{progress}% validado</strong><span>{counts.validated} de {ITEMS.length} itens aprovados</span></div>
      <div className="progress-track"><div style={{ width: `${progress}%` }} /></div>
      <div className="checklist-summary"><span className="status-validated">● {counts.validated} validados</span><span className="status-issue">● {counts.issue} para corrigir</span><span className="status-pending">● {counts.pending} pendentes</span></div>
    </section>
    <section className="checklist-toolbar">
      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar funcionalidade..." aria-label="Buscar funcionalidade" />
      <div className="checklist-filters">{[["all", "Todos"], ["pending", "Pendentes"], ["validated", "Validados"], ["issue", "Corrigir"]].map(([value, label]) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>)}</div>
    </section>
    <div className="checklist-groups">{Object.entries(groups).map(([category, items]) => <section className="checklist-group" key={category}><h2>{category}</h2>{items.map((item) => { const status = statuses[item.id] || "pending"; return <article className={`checklist-item ${status}`} key={item.id}><div><strong>{item.label}</strong><small>{status === "validated" ? "Fluxo aprovado em produção" : status === "issue" ? "Registrar correção necessária" : "Ainda não validado"}</small></div><div className="checklist-actions"><button className={status === "validated" ? "selected" : ""} onClick={() => update(item.id, status === "validated" ? "pending" : "validated")}>✓ Validado</button><button className={status === "issue" ? "selected issue-button" : ""} onClick={() => update(item.id, status === "issue" ? "pending" : "issue")}>! Corrigir</button><button className={status === "pending" ? "selected pending-button" : ""} onClick={() => update(item.id, "pending")}>○ Pendente</button></div></article>; })}</section>)}</div>
    {!Object.keys(groups).length && <p className="checklist-empty">Nenhum item encontrado.</p>}
  </main>;
}
