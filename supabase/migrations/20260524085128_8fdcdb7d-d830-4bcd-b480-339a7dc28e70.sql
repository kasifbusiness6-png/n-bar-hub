
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('owner', 'boss', 'worker');
CREATE TYPE public.user_status AS ENUM ('pending', 'active', 'archived');

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT,
  status public.user_status NOT NULL DEFAULT 'pending',
  archived_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  assigned_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- ============ SECURITY DEFINER HELPERS ============
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE OR REPLACE FUNCTION public.is_active_user(_user_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = _user_id AND status = 'active')
$$;

CREATE OR REPLACE FUNCTION public.is_owner_or_boss(_user_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_active_user(_user_id) AND (
    public.has_role(_user_id, 'owner') OR public.has_role(_user_id, 'boss')
  )
$$;

CREATE OR REPLACE FUNCTION public.is_active_staff(_user_id UUID)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_active_user(_user_id) AND (
    public.has_role(_user_id, 'owner')
    OR public.has_role(_user_id, 'boss')
    OR public.has_role(_user_id, 'worker')
  )
$$;

CREATE OR REPLACE FUNCTION public.get_full_name(_user_id UUID)
RETURNS TEXT LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT full_name FROM public.profiles WHERE user_id = _user_id
$$;

-- ============ PROFILE & ROLE POLICIES ============
CREATE POLICY "Users view own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owner/Boss view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (public.is_owner_or_boss(auth.uid()));
CREATE POLICY "Owner/Boss update profiles" ON public.profiles
  FOR UPDATE TO authenticated USING (public.is_owner_or_boss(auth.uid()));
CREATE POLICY "Users update own profile name/phone" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users view own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owner/Boss view all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.is_owner_or_boss(auth.uid()));
CREATE POLICY "Owner/Boss assign roles" ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (public.is_owner_or_boss(auth.uid()));
CREATE POLICY "Owner/Boss delete roles" ON public.user_roles
  FOR DELETE TO authenticated USING (public.is_owner_or_boss(auth.uid()));

-- ============ NEW USER TRIGGER ============
-- First user becomes active Owner; subsequent users are pending with no role
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  existing_users INT;
  is_first BOOLEAN;
  pname TEXT;
BEGIN
  SELECT COUNT(*) INTO existing_users FROM public.profiles;
  is_first := existing_users = 0;
  pname := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));

  INSERT INTO public.profiles (user_id, full_name, phone, status)
  VALUES (
    NEW.id,
    pname,
    NEW.raw_user_meta_data->>'phone',
    CASE WHEN is_first THEN 'active'::public.user_status ELSE 'pending'::public.user_status END
  );

  IF is_first THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'owner');
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ MASTER PRODUCTS ============
CREATE TABLE public.master_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  buying_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  selling_price NUMERIC(12,2) NOT NULL DEFAULT 0,
  comes_in_crates BOOLEAN NOT NULL DEFAULT false,
  bottles_per_crate INTEGER NOT NULL DEFAULT 1,
  returnable_empties BOOLEAN NOT NULL DEFAULT false,
  allow_half_bottle BOOLEAN NOT NULL DEFAULT false,
  low_stock_warning INTEGER NOT NULL DEFAULT 0,
  archived BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.master_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active staff read products" ON public.master_products
  FOR SELECT TO authenticated USING (public.is_active_staff(auth.uid()));
CREATE POLICY "Owner/Boss insert products" ON public.master_products
  FOR INSERT TO authenticated WITH CHECK (public.is_owner_or_boss(auth.uid()));
CREATE POLICY "Owner/Boss update products" ON public.master_products
  FOR UPDATE TO authenticated USING (public.is_owner_or_boss(auth.uid()));
CREATE POLICY "Owner/Boss delete products" ON public.master_products
  FOR DELETE TO authenticated USING (public.is_owner_or_boss(auth.uid()));

-- Public menu view (only name + selling price for non-archived products)
CREATE OR REPLACE VIEW public.public_menu AS
  SELECT id, name, selling_price FROM public.master_products WHERE archived = false
  ORDER BY name;
GRANT SELECT ON public.public_menu TO anon, authenticated;

-- ============ CUSTOMERS ============
CREATE TABLE public.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  phone TEXT,
  archived BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active staff read customers" ON public.customers
  FOR SELECT TO authenticated USING (public.is_active_staff(auth.uid()));
CREATE POLICY "Active staff insert customers" ON public.customers
  FOR INSERT TO authenticated WITH CHECK (public.is_active_staff(auth.uid()));
CREATE POLICY "Owner/Boss update customers" ON public.customers
  FOR UPDATE TO authenticated USING (public.is_owner_or_boss(auth.uid()));

-- ============ MORNING COUNTS ============
CREATE TABLE public.morning_counts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE RESTRICT,
  count_date DATE NOT NULL DEFAULT CURRENT_DATE,
  count NUMERIC(12,2) NOT NULL,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  full_name_snapshot TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (product_id, count_date)
);
ALTER TABLE public.morning_counts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active staff read morning counts" ON public.morning_counts
  FOR SELECT TO authenticated USING (public.is_active_staff(auth.uid()));
CREATE POLICY "Active staff insert morning counts" ON public.morning_counts
  FOR INSERT TO authenticated WITH CHECK (public.is_active_staff(auth.uid()) AND auth.uid() = user_id);
CREATE POLICY "Owner/Boss update morning counts" ON public.morning_counts
  FOR UPDATE TO authenticated USING (public.is_owner_or_boss(auth.uid()));

-- ============ STOCK INTAKE ============
CREATE TABLE public.stock_intake (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE RESTRICT,
  intake_date DATE NOT NULL DEFAULT CURRENT_DATE,
  quantity NUMERIC(12,2) NOT NULL,
  note TEXT,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  full_name_snapshot TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.stock_intake ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active staff read intake" ON public.stock_intake
  FOR SELECT TO authenticated USING (public.is_active_staff(auth.uid()));
CREATE POLICY "Active staff insert intake" ON public.stock_intake
  FOR INSERT TO authenticated WITH CHECK (public.is_active_staff(auth.uid()) AND auth.uid() = user_id);

-- ============ DEBT LEDGER (Ideni) ============
CREATE TABLE public.debt_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE RESTRICT,
  quantity NUMERIC(12,2) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  debt_date DATE NOT NULL DEFAULT CURRENT_DATE,
  settled BOOLEAN NOT NULL DEFAULT false,
  settled_at TIMESTAMPTZ,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  full_name_snapshot TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.debt_ledger ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active staff read debt" ON public.debt_ledger
  FOR SELECT TO authenticated USING (public.is_active_staff(auth.uid()));
CREATE POLICY "Active staff insert debt" ON public.debt_ledger
  FOR INSERT TO authenticated WITH CHECK (public.is_active_staff(auth.uid()) AND auth.uid() = user_id);
CREATE POLICY "Owner/Boss update debt" ON public.debt_ledger
  FOR UPDATE TO authenticated USING (public.is_owner_or_boss(auth.uid()));

-- ============ PETTY CASH ============
CREATE TABLE public.petty_cash (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  description TEXT NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  cash_date DATE NOT NULL DEFAULT CURRENT_DATE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  full_name_snapshot TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.petty_cash ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active staff read petty cash" ON public.petty_cash
  FOR SELECT TO authenticated USING (public.is_active_staff(auth.uid()));
CREATE POLICY "Active staff insert petty cash" ON public.petty_cash
  FOR INSERT TO authenticated WITH CHECK (public.is_active_staff(auth.uid()) AND auth.uid() = user_id);

-- ============ STOCK OVERRIDES ============
CREATE TABLE public.stock_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.master_products(id) ON DELETE RESTRICT,
  adjustment NUMERIC(12,2) NOT NULL,
  justification TEXT NOT NULL,
  override_date DATE NOT NULL DEFAULT CURRENT_DATE,
  user_id UUID NOT NULL REFERENCES auth.users(id),
  full_name_snapshot TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.stock_overrides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Active staff read overrides" ON public.stock_overrides
  FOR SELECT TO authenticated USING (public.is_active_staff(auth.uid()));
CREATE POLICY "Owner/Boss insert overrides" ON public.stock_overrides
  FOR INSERT TO authenticated WITH CHECK (public.is_owner_or_boss(auth.uid()) AND auth.uid() = user_id);

-- ============ updated_at trigger ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.master_products
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
