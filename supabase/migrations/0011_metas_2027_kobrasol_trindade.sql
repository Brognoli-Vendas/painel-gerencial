-- Lançamentos 2027: inclui Kobrasol e Trindade (mesmo sem equipe ativa hoje), valores zerados.
insert into public.metas_regras (ano, chave, equipe_codigo, segmento, nome, anual, sup_pct, modo, ini, fim, pct) values
 (2027,'COL1','COL1','lancamentos','Kobrasol',0,145.45,'igual',0,11,array_fill(8.33333333::numeric,array[12])),
 (2027,'TRL1','TRL1','lancamentos','Trindade',0,145.45,'igual',0,11,array_fill(8.33333333::numeric,array[12]))
on conflict do nothing;
