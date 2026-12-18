-- Rode este arquivo no SQL Editor do Supabase (uma única vez).
create table if not exists public.checklist_items (
  id         text primary key,
  category   text not null,
  icon       text not null default '✅',
  label      text not null,
  status     text not null default 'pending' check (status in ('pending','validated','issue')),
  position   integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.checklist_items enable row level security;
drop policy if exists "checklist_open" on public.checklist_items;
create policy "checklist_open" on public.checklist_items for all to anon using (true) with check (true);
grant select, insert, update, delete on public.checklist_items to anon;

insert into public.checklist_items (id, category, icon, label, position) values
 ('auth','Acesso e segurança','🔑','Registrar, entrar e sair da conta',1),
 ('reset','Acesso e segurança','🔐','Recuperar e redefinir senha',2),
 ('2fa','Acesso e segurança','🔐','Configurar, ativar e desativar 2FA',3),
 ('servers','Servidores','🖥️','Criar servidor, editar dados e convidar membros',4),
 ('permissions','Servidores','🖥️','Validar cargos, permissões e usuários suspensos',5),
 ('channels','Comunicação','💬','Criar canais de texto e voz',6),
 ('messages','Comunicação','💬','Enviar mensagens, anexos, respostas e reações',7),
 ('dm','Comunicação','💬','Conversar por mensagem direta',8),
 ('kanban','Produtividade','📋','Criar, mover, editar e excluir cards do quadro',9),
 ('tasks','Produtividade','📋','Criar tarefas, checklist e lembretes',10),
 ('docs','Produtividade','📋','Criar e editar documentos/whiteboards',11),
 ('mail','Integrações','🔌','Ler, enviar, responder e agendar e-mails',12),
 ('calendar','Integrações','🔌','Sincronizar calendário e criar eventos',13),
 ('whatsapp','Integrações','🔌','Enviar mensagem pelo WhatsApp',14),
 ('livekit','Integrações','🔌','Entrar em chamada, áudio, vídeo e compartilhamento',15),
 ('atarefado','Sr. Atarefado','🤖','Chat, comandos, alertas e integrações do Sr. Atarefado',16),
 ('uploads','Segurança','🛡️','Upload, download autenticado e bloqueio de arquivos proibidos',17),
 ('webhooks','Segurança','🛡️','Cadastrar webhook, validar assinatura e testar entrega',18),
 ('admin','Administração','📊','Painel admin, métricas, auditoria e gestão de usuários',19),
 ('mobile','Produção','🚀','Validar responsividade e experiência em celular',20),
 ('errors','Produção','🚀','Confirmar mensagens de erro e recuperação sem travamento',21),
 ('backup','Produção','🚀','Confirmar backup, restauração e monitoramento',22)
on conflict (id) do nothing;
