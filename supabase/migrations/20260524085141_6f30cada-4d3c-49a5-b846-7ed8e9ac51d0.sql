
DROP VIEW IF EXISTS public.public_menu;
CREATE VIEW public.public_menu WITH (security_invoker = true) AS
  SELECT id, name, selling_price FROM public.master_products WHERE archived = false ORDER BY name;
GRANT SELECT ON public.public_menu TO anon, authenticated;

-- Allow anon to read non-archived products name+selling_price via direct policy (for the view)
CREATE POLICY "Anon read product menu" ON public.master_products
  FOR SELECT TO anon USING (archived = false);
