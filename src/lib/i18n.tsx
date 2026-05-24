import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "kn";

type Dict = Record<string, string>;

const en: Dict = {
  app_name: "N-Bar Hub",
  tagline: "Smart bar management",
  // nav
  nav_dashboard: "Dashboard",
  nav_products: "Master Products",
  nav_users: "Staff & Roles",
  nav_morning: "Morning Count",
  nav_intake: "Stock Intake",
  nav_debt: "Customer Debt",
  nav_petty: "Petty Cash",
  nav_customers: "Customers",
  nav_overrides: "Stock Override",
  nav_sales: "Sales Report",
  nav_menu: "Public Menu",
  nav_logout: "Sign out",
  nav_theme: "Theme",
  // auth
  auth_boss_title: "Management Portal",
  auth_worker_title: "Staff Portal",
  auth_signin: "Sign in",
  auth_signup: "Create account",
  auth_email: "Email",
  auth_password: "Password",
  auth_full_name: "Full name",
  auth_phone: "Phone (optional)",
  auth_submit_signin: "Sign in",
  auth_submit_signup: "Register",
  auth_have_account: "Have an account? Sign in",
  auth_no_account: "New here? Register",
  auth_pending_title: "Account pending approval",
  auth_pending_body: "Your account is awaiting role assignment by the Owner or a Boss.",
  auth_archived: "This account has been archived. Contact the Owner.",
  auth_no_role: "No role assigned yet.",
  auth_first_owner_hint: "The first registered account becomes the Owner.",
  // common
  save: "Save",
  cancel: "Cancel",
  add: "Add",
  edit: "Edit",
  delete: "Delete",
  archive: "Archive",
  unarchive: "Unarchive",
  approve: "Approve",
  assign: "Assign",
  loading: "Loading…",
  no_data: "No data yet.",
  required: "Required",
  yes: "Yes",
  no: "No",
  date: "Date",
  product: "Product",
  quantity: "Quantity",
  amount: "Amount",
  price: "Price",
  total: "Total",
  by: "By",
  status: "Status",
  role: "Role",
  // roles/status
  role_owner: "Owner",
  role_boss: "Boss",
  role_worker: "Worker",
  status_pending: "Pending",
  status_active: "Active",
  status_archived: "Archived",
  // products
  product_name: "Item name",
  buying_price: "Buying price",
  selling_price: "Selling price",
  comes_in_crates: "Comes in crates",
  bottles_per_crate: "Bottles per crate",
  returnable_empties: "Returnable empties",
  allow_half: "Allow half-bottle sales",
  low_stock: "Low stock warning",
  add_product: "Add product",
  // morning count
  morning_today: "Today's morning count",
  morning_count_label: "Bottles counted",
  saved: "Saved",
  // intake
  intake_new: "Record stock intake",
  // debt
  debt_new: "Log credit sale",
  customer: "Customer",
  settled: "Settled",
  mark_settled: "Mark settled",
  // petty cash
  petty_new: "Log expense",
  description: "Description",
  // overrides
  override_new: "Adjust stock",
  adjustment: "Adjustment (+ / −)",
  justification: "Reason / Justification",
  // sales
  sales_title: "Daily sales (derived)",
  sales_formula: "Sold = (Yesterday's morning + Intake) − Today's morning",
  units_sold: "Units sold",
  revenue: "Revenue",
  profit: "Profit",
  expected_cash: "Expected cash",
  petty_total: "Petty cash out",
  debt_total: "On credit",
  net_cash: "Net cash expected",
  // public menu
  menu_title: "Menu",
  menu_subtitle: "Prices in local currency",
  // users
  users_pending: "Pending approvals",
  users_active: "Active staff",
  users_archived: "Archived",
  // toasts
  err_generic: "Something went wrong.",
  err_signin: "Invalid email or password.",
  ok_registered: "Account created. Awaiting approval.",
  ok_owner_created: "Welcome, Owner! Your account is ready.",
};

const kn: Dict = {
  app_name: "N-Bar Hub",
  tagline: "Imicungire y'akabari",
  nav_dashboard: "Ikibaho",
  nav_products: "Ibicuruzwa",
  nav_users: "Abakozi n'inshingano",
  nav_morning: "Kubara mu gitondo",
  nav_intake: "Kwakira stock",
  nav_debt: "Ideni ry'abakiriya",
  nav_petty: "Amafaranga mato",
  nav_customers: "Abakiriya",
  nav_overrides: "Guhindura stock",
  nav_sales: "Raporo y'igurisha",
  nav_menu: "Menu rusange",
  nav_logout: "Sohoka",
  nav_theme: "Ikibara",
  auth_boss_title: "Aho ubuyobozi bwinjirira",
  auth_worker_title: "Aho abakozi binjirira",
  auth_signin: "Injira",
  auth_signup: "Iyandikishe",
  auth_email: "Imeri",
  auth_password: "Ijambo ry'ibanga",
  auth_full_name: "Amazina yawe yose",
  auth_phone: "Telefone (si itegeko)",
  auth_submit_signin: "Injira",
  auth_submit_signup: "Iyandikishe",
  auth_have_account: "Usanzwe ufite konti? Injira",
  auth_no_account: "Uri mushya? Iyandikishe",
  auth_pending_title: "Konti irategereje kwemezwa",
  auth_pending_body: "Konti yawe itegereje guhabwa inshingano na Nyir'ibwite cyangwa Patron.",
  auth_archived: "Iyi konti yarafunzwe. Vugana na Nyir'ibwite.",
  auth_no_role: "Nta nshingano uhabwa.",
  auth_first_owner_hint: "Uwa mbere wiyandikishije aba Nyir'ibwite.",
  save: "Bika",
  cancel: "Bireke",
  add: "Ongeraho",
  edit: "Hindura",
  delete: "Siba",
  archive: "Fungira",
  unarchive: "Fungura",
  approve: "Emeza",
  assign: "Tanga inshingano",
  loading: "Birapakira…",
  no_data: "Nta makuru arahari.",
  required: "Birakenewe",
  yes: "Yego",
  no: "Oya",
  date: "Itariki",
  product: "Igicuruzwa",
  quantity: "Ingano",
  amount: "Igiteranyo",
  price: "Igiciro",
  total: "Igiteranyo",
  by: "Wabikoze",
  status: "Imiterere",
  role: "Inshingano",
  role_owner: "Nyir'ibwite",
  role_boss: "Patron",
  role_worker: "Umukozi",
  status_pending: "Bitegereje",
  status_active: "Bikora",
  status_archived: "Byafunzwe",
  product_name: "Izina ry'igicuruzwa",
  buying_price: "Igiciro cyo kugura",
  selling_price: "Igiciro cyo kugurisha",
  comes_in_crates: "Biza mu makasiye",
  bottles_per_crate: "Amacupa kuri kasiye",
  returnable_empties: "Amacupa agarurwa",
  allow_half: "Emera kugurisha igice cy'icupa",
  low_stock: "Iburira iyo stock igabanutse",
  add_product: "Ongeraho igicuruzwa",
  morning_today: "Kubara kw'iki gitondo",
  morning_count_label: "Amacupa abazwe",
  saved: "Byabitswe",
  intake_new: "Andika stock yinjiye",
  debt_new: "Andika ku ideni",
  customer: "Umukiriya",
  settled: "Yishyuye",
  mark_settled: "Andika ko yishyuye",
  petty_new: "Andika ikiguzi",
  description: "Sobanura",
  override_new: "Hindura stock",
  adjustment: "Guhindura (+ / −)",
  justification: "Impamvu",
  sales_title: "Igurisha rya buri munsi",
  sales_formula: "Byagurishijwe = (Kubara kwa hier + Stock yinjiye) − Kubara kw'uyu munsi",
  units_sold: "Byagurishijwe",
  revenue: "Amafaranga yinjiye",
  profit: "Inyungu",
  expected_cash: "Amafaranga ategerejwe",
  petty_total: "Amafaranga yasohotse",
  debt_total: "Ku ideni",
  net_cash: "Amafaranga nyayo ategerejwe",
  menu_title: "Menu",
  menu_subtitle: "Ibiciro mu mafaranga yo mu gihugu",
  users_pending: "Bategereje kwemezwa",
  users_active: "Abakozi bakora",
  users_archived: "Abafunzwe",
  err_generic: "Habayeho ikosa.",
  err_signin: "Imeri cyangwa ijambo ry'ibanga ntibyo.",
  ok_registered: "Konti yakozwe. Tegereza kwemezwa.",
  ok_owner_created: "Murakaza neza, Nyir'ibwite! Konti yawe iteguye.",
};

const dicts: Record<Lang, Dict> = { en, kn };

type Ctx = { lang: Lang; t: (k: string) => string; setLang: (l: Lang) => void };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = localStorage.getItem("nbar.lang") as Lang | null;
    if (stored === "en" || stored === "kn") setLangState(stored);
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem("nbar.lang", l);
  };
  const t = (k: string) => dicts[lang][k] ?? dicts.en[k] ?? k;
  return <I18nContext.Provider value={{ lang, t, setLang }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
