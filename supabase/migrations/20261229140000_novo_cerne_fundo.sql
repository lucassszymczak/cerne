-- Novo Cerne (Etapa 1): fundo escolhido à mão. Vazio = o fundo do tema.
-- Só o Novo Cerne usa; o Antigo ignora. Aditivo: nada que existe muda.
alter table public.preferencias
  add column fundo text check (fundo in ('campos', 'bruma', 'cidade', 'janela', 'cachoeira', 'lago', 'mar', 'estrada', 'mesa', 'sala'));
