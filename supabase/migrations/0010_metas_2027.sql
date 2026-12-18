-- Cadastro de metas (2027): rascunho por equipe, linhas publicadas por mês e histórico de alterações.
-- Só tabelas novas e funções novas; nada existente é alterado.

create table if not exists public.metas_regras (
  ano smallint not null,
  chave text not null,                 -- id da regra (ex.: CET1, BLB1S, BLB1T)
  equipe_codigo text not null,         -- código da equipe no BI (BLB1 para SPE e Terrenos)
  segmento text not null check (segmento in ('terceiros','lancamentos','spe','terrenos')),
  nome text not null,                  -- nome exibido (só a agência; numerado só quando há mais de uma equipe)
  anual numeric(14,2) not null default 0 check (anual >= 0),
  sup_pct numeric(7,2) not null default 100 check (sup_pct >= 0),
  modo text not null default 'igual' check (modo in ('igual','trim','manual')),
  ini smallint not null default 0 check (ini between 0 and 11),
  fim smallint not null default 11 check (fim between 0 and 11),
  pct numeric[] not null check (array_length(pct, 1) = 12),
  atualizado_por uuid references auth.users(id),
  atualizado_em timestamptz not null default now(),
  primary key (ano, chave)
);

create table if not exists public.metas_linhas (
  ano smallint not null,
  mes smallint not null check (mes between 1 and 12),
  vertical text not null,              -- Terceiros | Lançamentos | Lançamentos SPE | Terrenos de Incorporação
  equipe_codigo text not null,
  chave text not null,
  meta numeric(14,2) not null,
  supermeta numeric(14,2) not null,
  publicado_por uuid references auth.users(id),
  publicado_em timestamptz not null default now(),
  primary key (ano, mes, chave)
);

create table if not exists public.metas_historico (
  id bigint generated always as identity primary key,
  ano smallint not null,
  chave text,
  acao text not null,                  -- salvar | publicar
  antes jsonb,
  depois jsonb,
  usuario_id uuid references auth.users(id),
  em timestamptz not null default now()
);

alter table public.metas_regras enable row level security;
alter table public.metas_linhas enable row level security;
alter table public.metas_historico enable row level security;
-- Sem políticas: ninguém lê nem grava direto. Tudo passa pelas funções abaixo.

create or replace function private.pode_editar_metas()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfis p
    where p.id = (select auth.uid()) and p.ativo
      and (p.admin or (
        p.nivel = 'diretoria'
        and not exists (select 1 from public.permissoes_usuario u where u.usuario_id = p.id and u.chave = 'metas-cadastro' and not u.permitido)
      ))
  );
$$;

-- Estrutura inicial (sem valores): a diretoria preenche. % de SuperMeta inicial = razão atual da planilha.
insert into public.metas_regras (ano, chave, equipe_codigo, segmento, nome, anual, sup_pct, modo, ini, fim, pct) values
 (2027,'CET1','CET1','terceiros','Centro 1',0,126.93,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'CET2','CET2','terceiros','Centro 2',0,126.93,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'COT1','COT1','terceiros','Kobrasol',0,126.93,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'COT3','COT3','terceiros','Estreito',0,127,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'INT2','INT2','terceiros','Ingleses',0,126.93,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'CMT3','CMT3','terceiros','Campeche',0,126.93,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'TRT1','TRT1','terceiros','Trindade',0,127.2,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'CEL1','CEL1','lancamentos','Centro',0,145.45,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'CML1','CML1','lancamentos','Campeche',0,145.45,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'INL1','INL1','lancamentos','Ingleses',0,145.45,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'ESL1','ESL1','lancamentos','Estreito',0,145.45,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'BLB1S','BLB1','spe','Borda',0,120,'trim',0,11,array[0,25,0,0,25,0,0,25,0,0,0,25]::numeric[]),
 (2027,'BLB1T','BLB1','terrenos','Borda',0,120,'trim',0,11,array[0,25,0,0,25,0,0,25,0,0,0,25]::numeric[])
on conflict do nothing;

-- Lê as regras do ano (rascunho) e as linhas publicadas.
create or replace function public.metas_ler(p_ano int)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select private.pode_editar_metas()) then raise exception 'Acesso restrito à diretoria.'; end if;
  return jsonb_build_object(
    'regras', coalesce((select jsonb_agg(to_jsonb(r) - 'atualizado_por' order by r.segmento, r.chave) from public.metas_regras r where r.ano = p_ano), '[]'::jsonb),
    'publicado_em', (select max(publicado_em) from public.metas_linhas where ano = p_ano),
    'publicadas', (select count(*) from public.metas_linhas where ano = p_ano)
  );
end $$;

-- Salva o rascunho (todas as regras enviadas). Valida cada regra.
create or replace function public.metas_salvar(p_ano int, p_regras jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare r jsonb; v_antes jsonb; v_depois jsonb; v_pct numeric[]; i int;
begin
  if not (select private.pode_editar_metas()) then raise exception 'Acesso restrito à diretoria.'; end if;
  if jsonb_typeof(p_regras) <> 'array' then raise exception 'Pedido inválido.'; end if;
  for r in select * from jsonb_array_elements(p_regras) loop
    select array_agg((x)::numeric) into v_pct from jsonb_array_elements_text(r->'pct') x;
    if v_pct is null or array_length(v_pct,1) <> 12 then raise exception 'Distribuição mensal inválida.'; end if;
    for i in 1..12 loop if v_pct[i] < 0 then raise exception 'Percentual negativo.'; end if; end loop;
    select to_jsonb(m) into v_antes from public.metas_regras m where m.ano = p_ano and m.chave = r->>'chave';
    if v_antes is null then raise exception 'Equipe desconhecida: %', r->>'chave'; end if;
    update public.metas_regras set
      anual = (r->>'anual')::numeric, sup_pct = (r->>'sup_pct')::numeric, modo = r->>'modo',
      ini = (r->>'ini')::smallint, fim = (r->>'fim')::smallint, pct = v_pct,
      atualizado_por = (select auth.uid()), atualizado_em = now()
    where ano = p_ano and chave = r->>'chave'
      and (anual, sup_pct, modo, ini, fim, pct) is distinct from ((r->>'anual')::numeric, (r->>'sup_pct')::numeric, r->>'modo', (r->>'ini')::smallint, (r->>'fim')::smallint, v_pct);
    if found then
      select to_jsonb(m) - 'atualizado_por' into v_depois from public.metas_regras m where m.ano = p_ano and m.chave = r->>'chave';
      insert into public.metas_historico (ano, chave, acao, antes, depois, usuario_id)
      values (p_ano, r->>'chave', 'salvar', v_antes - 'atualizado_por', v_depois, (select auth.uid()));
    end if;
  end loop;
end $$;

-- Publica: gera uma linha por mês e equipe (formato da planilha: Data, Vertical, Equipe, Meta, SuperMeta).
create or replace function public.metas_publicar(p_ano int)
returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not (select private.pode_editar_metas()) then raise exception 'Acesso restrito à diretoria.'; end if;
  delete from public.metas_linhas where ano = p_ano;
  insert into public.metas_linhas (ano, mes, vertical, equipe_codigo, chave, meta, supermeta, publicado_por)
  select r.ano, m, case r.segmento when 'terceiros' then 'Terceiros' when 'lancamentos' then 'Lançamentos' when 'spe' then 'Lançamentos SPE' else 'Terrenos de Incorporação' end,
         r.equipe_codigo, r.chave,
         round(r.anual * r.pct[m] / 100, 2), round(r.anual * r.pct[m] / 100 * r.sup_pct / 100, 2), (select auth.uid())
  from public.metas_regras r, generate_series(1,12) m
  where r.ano = p_ano and m-1 between r.ini and r.fim and r.anual > 0 and r.pct[m] > 0;
  get diagnostics n = row_count;
  insert into public.metas_historico (ano, acao, depois, usuario_id) values (p_ano, 'publicar', jsonb_build_object('linhas', n), (select auth.uid()));
  return n;
end $$;

revoke all on function public.metas_ler(int), public.metas_salvar(int, jsonb), public.metas_publicar(int) from public, anon;
grant execute on function public.metas_ler(int), public.metas_salvar(int, jsonb), public.metas_publicar(int) to authenticated;
revoke all on function private.pode_editar_metas() from public, anon;
