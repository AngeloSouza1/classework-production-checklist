import { useEffect, useMemo, useState } from "react";
import { addItem, configured, listItems, removeItem, resetStatuses, setStatus } from "./db";

const STATUS_TEXT = { validated: "Fluxo aprovado em produção", issue: "Registrar correção necessária", pending: "Ainda não validado" };

export default function ProductionChecklist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(configured ? "" : "Banco não configurado (defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY).");
  const [dark, setDark] = useState(() => localStorage.getItem("classework-checklist-theme") === "dark");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState({});
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({ label: "", category: "", icon: "✅" });

  useEffect(() => {
    if (!configured) { setLoading(false); return; }
    listItems().then(setItems).catch((e) => setError(`Falha ao carregar: ${e.message}`)).finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => [...new Set(items.map((item) => item.category))], [items]);
  const counts = items.reduce((r, item) => { r[item.status] += 1; return r; }, { validated: 0, issue: 0, pending: 0 });
  const progress = items.length ? Math.round((counts.validated / items.length) * 100) : 0;
  const groups = useMemo(() => items.reduce((result, item) => {
    if (filter !== "all" && item.status !== filter) return result;
    if (search && !`${item.category} ${item.label}`.toLowerCase().includes(search.toLowerCase())) return result;
    (result[item.category] ||= []).push(item);
    return result;
  }, {}), [items, filter, search]);

  async function run(action, rollback) {
    setError("");
    try { await action(); } catch (e) { rollback?.(); setError(`Não foi possível salvar: ${e.message}`); }
  }

  function update(id, status) {
    const previous = items;
    setItems((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    run(() => setStatus(id, status), () => setItems(previous));
  }

  function create(event) {
    event.preventDefault();
    const label = newItem.label.trim();
    const category = newItem.category.trim();
    if (!label || !category) return;
    const item = { id: `custom-${Date.now()}`, category, label, icon: newItem.icon || "✅", status: "pending", position: Date.now() % 1000000000 };
    const previous = items;
    setItems([...items, item]);
    setNewItem({ label: "", category: "", icon: "✅" });
    setShowAdd(false);
    run(() => addItem(item), () => setItems(previous));
  }

  function remove(id) {
    if (!window.confirm("Excluir este item?")) return;
    const previous = items;
    setItems(items.filter((item) => item.id !== id));
    run(() => removeItem(id), () => setItems(previous));
  }

  function reset() {
    if (!window.confirm("Limpar todas as marcações da homologação?")) return;
    const previous = items;
    setItems(items.map((item) => ({ ...item, status: "pending" })));
    run(resetStatuses, () => setItems(previous));
  }

  function toggleTheme() {
    setDark(!dark);
    localStorage.setItem("classework-checklist-theme", !dark ? "dark" : "light");
  }

  return <main className={`production-checklist ${dark ? "dark" : ""}`}>
    <header className="checklist-hero">
      <div>
        <p className="eyebrow">HOMOLOGAÇÃO EM PRODUÇÃO</p>
        <h1>Checklist geral do Classework</h1>
        <p>Valide cada fluxo real da aplicação e registre o que foi aprovado ou precisa de correção.</p>
      </div>
      <div className="checklist-header-actions"><button className="theme-toggle" onClick={toggleTheme}>{dark ? "☀️ Modo claro" : "🌙 Modo escuro"}</button><button className="checklist-reset" onClick={reset}>Limpar progresso</button></div>
    </header>
    {error && <p className="checklist-empty" role="alert">⚠️ {error}</p>}
    <section className="checklist-progress" aria-label={`Progresso: ${progress}%`}>
      <div className="progress-top"><strong>{progress}% validado</strong><span>{counts.validated} de {items.length} itens aprovados</span></div>
      <div className="progress-track"><div style={{ width: `${progress}%` }} /></div>
      <div className="checklist-summary"><span className="status-validated">● {counts.validated} validados</span><span className="status-issue">● {counts.issue} para corrigir</span><span className="status-pending">● {counts.pending} pendentes</span></div>
    </section>
    <section className="checklist-toolbar">
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar funcionalidade..." aria-label="Buscar funcionalidade" />
      <div className="checklist-filters">{[["all", "Todos"], ["pending", "Pendentes"], ["validated", "Validados"], ["issue", "Corrigir"]].map(([value, label]) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{label}</button>)}<button className="add-item-button" onClick={() => setShowAdd(!showAdd)}>＋ Novo item</button></div>
    </section>
    {showAdd && <form className="add-item-form" onSubmit={create}>
      <input autoFocus value={newItem.label} onChange={(e) => setNewItem({ ...newItem, label: e.target.value })} placeholder="Nome do novo item" required />
      <input list="categories" value={newItem.category} onChange={(e) => setNewItem({ ...newItem, category: e.target.value })} placeholder="Categoria (existente ou nova)" required />
      <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
      <input className="icon-input" value={newItem.icon} onChange={(e) => setNewItem({ ...newItem, icon: e.target.value.slice(0, 4) })} aria-label="Ícone" />
      <button type="submit">Adicionar</button>
    </form>}
    {loading && <p className="checklist-empty">Carregando…</p>}
    <div className="checklist-groups">{Object.entries(groups).map(([category, list]) => {
      const collapsed = !open[category];
      const validated = list.filter((item) => item.status === "validated").length;
      const pct = Math.round((validated / list.length) * 100);
      return <section className={`checklist-group ${collapsed ? "collapsed" : ""}`} key={category}>
        <button className="group-toggle" onClick={() => setOpen({ ...open, [category]: collapsed })} aria-expanded={!collapsed}>
          <div className="group-heading"><h2><span>{list[0].icon}</span>{category}</h2>
            <div className="category-progress"><div className="category-progress-label"><span>{validated}/{list.length} validados</span><span>{pct}%</span></div><div className="category-progress-track"><div style={{ width: `${pct}%` }} /></div></div></div>
          <span className="group-toggle-icon" aria-hidden="true">{collapsed ? "＋" : "−"}</span>
        </button>
        {!collapsed && <div>{list.map((item) => <article className={`checklist-item ${item.status}`} key={item.id}>
          <div className="checklist-item-info"><span className="item-icon">{item.icon}</span><div><strong>{item.label}</strong><small>{STATUS_TEXT[item.status]}</small></div></div>
          <div className="checklist-actions">
            <button className={item.status === "validated" ? "selected" : ""} onClick={() => update(item.id, item.status === "validated" ? "pending" : "validated")}>✓ Validado</button>
            <button className={item.status === "issue" ? "selected issue-button" : ""} onClick={() => update(item.id, item.status === "issue" ? "pending" : "issue")}>! Corrigir</button>
            <button className={item.status === "pending" ? "selected pending-button" : ""} onClick={() => update(item.id, "pending")}>○ Pendente</button>
            {item.id.startsWith("custom-") && <button onClick={() => remove(item.id)} aria-label="Excluir item">🗑</button>}
          </div>
        </article>)}</div>}
      </section>;
    })}</div>
    {!loading && !Object.keys(groups).length && <p className="checklist-empty">Nenhum item encontrado.</p>}
  </main>;
}
