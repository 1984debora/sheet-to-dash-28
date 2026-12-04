ALTER TABLE public.setores ADD COLUMN IF NOT EXISTS endereco text;
COMMENT ON COLUMN public.setores.endereco IS 'Endereço do setor, loja ou franquia, opcional no cadastro.';