import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "./supabase";
import {
  ShoppingBag,
  DollarSign,
  LogOut,
  RefreshCw,
  Search,
  LockKeyhole,
  Package,
  Clock,
  CheckCircle,
  Eye,
  EyeOff,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
  Boxes,
} from "lucide-react";

const ADMIN_USER_ID = "b596d812-9410-4ac8-9ac2-0109c5d9e052";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled";

type OrderItem = {
  product_id: number;
  name: string;
  category: string;
  unit_price: number;
  quantity: number;
  line_total: number;
};

type Order = {
  id: number;
  customer_name: string;
  customer_phone: string;
  delivery_location: string;
  order_notes: string | null;
  items: OrderItem[];
  total_amount: number;
  status: OrderStatus;
  created_at: string;
};

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  old_price: number | null;
  rating: number;
  image: string;
  badge: string | null;
  description: string | null;
  stock: number;
  active: boolean;
  created_at: string;
};

type ProductForm = {
  name: string;
  category: string;
  price: string;
  old_price: string;
  rating: string;
  image: string;
  badge: string;
  description: string;
  stock: string;
  active: boolean;
};

const emptyProductForm: ProductForm = {
  name: "",
  category: "Electronics",
  price: "",
  old_price: "",
  rating: "5",
  image: "",
  badge: "",
  description: "",
  stock: "0",
  active: true,
};

const formatPrice = (amount: number) =>
  `KSh ${Number(amount).toLocaleString("en-KE")}`;

const formatDate = (date: string) =>
  new Date(date).toLocaleString("en-KE", {
    dateStyle: "medium",
    timeStyle: "short",
  });

function AdminDashboard() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loginLoading, setLoginLoading] = useState(false);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [activeTab, setActiveTab] = useState<"orders" | "products">("orders");

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [productForm, setProductForm] = useState<ProductForm>(emptyProductForm);

  // FETCH ORDERS
  const fetchOrders = async () => {
    setOrdersLoading(true);

    try {
      const { data, error: fetchError } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setOrders((data ?? []) as Order[]);
    } catch (fetchError) {
      console.error("Could not fetch orders:", fetchError);
      setError("Could not load orders. Please refresh and try again.");
    } finally {
      setOrdersLoading(false);
    }
  };

  // FETCH PRODUCTS
  const fetchProducts = async () => {
    setProductsLoading(true);

    try {
      const { data, error: fetchError } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setProducts((data ?? []) as Product[]);
    } catch (fetchError) {
      console.error("Could not fetch products:", fetchError);
      setError("Could not load products. Please refresh and try again.");
    } finally {
      setProductsLoading(false);
    }
  };

  // CHECK ADMIN SESSION
  useEffect(() => {
    let mounted = true;

    const checkExistingSession = async () => {
      try {
        const { data, error: sessionError } =
          await supabase.auth.getSession();

        if (!mounted) return;

        if (sessionError) {
          setError("Could not verify your login session.");
          return;
        }

        if (data.session?.user.id === ADMIN_USER_ID) {
          setAdminAuthenticated(true);
          await Promise.all([fetchOrders(), fetchProducts()]);
        } else {
          setAdminAuthenticated(false);
        }
      } catch (sessionError) {
        console.error("Session verification failed:", sessionError);

        if (mounted) {
          setError("Could not verify your login session.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    void checkExistingSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;

      if (session?.user.id === ADMIN_USER_ID) {
        setAdminAuthenticated(true);
        void fetchOrders();
        void fetchProducts();
      } else {
        setAdminAuthenticated(false);
        setOrders([]);
        setProducts([]);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // ADMIN LOGIN
  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoginLoading(true);

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

      if (loginError) {
        setError("Login failed. Please check your email and password.");
        return;
      }

      if (data.user?.id !== ADMIN_USER_ID) {
        await supabase.auth.signOut();
        setError("Access denied. This account is not an administrator.");
        return;
      }

      setAdminAuthenticated(true);
      await Promise.all([fetchOrders(), fetchProducts()]);
    } catch (loginError) {
      console.error("Admin login failed:", loginError);
      setError("An unexpected login error occurred. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  };

  // ADMIN LOGOUT
  const handleLogout = async () => {
    setError("");

    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      console.error("Logout failed:", logoutError);
      setError("Could not log out. Please try again.");
      return;
    }

    setAdminAuthenticated(false);
    setOrders([]);
    setProducts([]);
    setEmail("");
    setPassword("");
    setShowPassword(false);
  };

  // UPDATE ORDER STATUS
  const updateOrderStatus = async (
    orderId: number,
    newStatus: OrderStatus,
  ) => {
    setError("");
    setSuccess("");

    const { error: updateError } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (updateError) {
      console.error("Order update failed:", updateError);
      setError("Could not update this order. Please try again.");
      return;
    }

    setOrders((previous) =>
      previous.map((order) =>
        order.id === orderId
          ? { ...order, status: newStatus }
          : order,
      ),
    );

    setSuccess(`Order #${orderId} updated successfully.`);
  };

  // OPEN ADD PRODUCT FORM
  const openAddProduct = () => {
    setEditingProductId(null);
    setProductForm(emptyProductForm);
    setError("");
    setSuccess("");
    setShowProductForm(true);
  };

  // OPEN EDIT PRODUCT FORM
  const openEditProduct = (product: Product) => {
    setEditingProductId(product.id);

    setProductForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      old_price: product.old_price == null ? "" : String(product.old_price),
      rating: String(product.rating),
      image: product.image,
      badge: product.badge ?? "",
      description: product.description ?? "",
      stock: String(product.stock),
      active: product.active,
    });

    setError("");
    setSuccess("");
    setShowProductForm(true);
  };

  // SAVE PRODUCT
  const handleSaveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const price = Number(productForm.price);
    const oldPrice =
      productForm.old_price.trim() === ""
        ? null
        : Number(productForm.old_price);

    const rating = Number(productForm.rating);
    const stock = Number(productForm.stock);

    if (
      !productForm.name.trim() ||
      !productForm.image.trim() ||
      !productForm.category.trim()
    ) {
      setError("Please complete all required product fields.");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      setError("Please enter a valid product price.");
      return;
    }

    if (
      oldPrice !== null &&
      (!Number.isFinite(oldPrice) || oldPrice < 0)
    ) {
      setError("Please enter a valid old price.");
      return;
    }

    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      setError("Rating must be between 0 and 5.");
      return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a whole number of zero or more.");
      return;
    }

    const productData = {
      name: productForm.name.trim(),
      category: productForm.category,
      price,
      old_price: oldPrice,
      rating,
      image: productForm.image.trim(),
      badge: productForm.badge.trim() || null,
      description: productForm.description.trim() || null,
      stock,
      active: productForm.active,
    };

    setSavingProduct(true);

    try {
      if (editingProductId !== null) {
        const { error: updateError } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingProductId);

        if (updateError) throw updateError;

        setSuccess("Product updated successfully!");
      } else {
        const { error: insertError } = await supabase
          .from("products")
          .insert(productData);

        if (insertError) throw insertError;

        setSuccess("New product added successfully!");
      }

      setShowProductForm(false);
      setEditingProductId(null);
      setProductForm(emptyProductForm);

      await fetchProducts();
    } catch (saveError) {
      console.error("Product save failed:", saveError);
      setError("Could not save the product. Please try again.");
    } finally {
      setSavingProduct(false);
    }
  };

  // DELETE PRODUCT
  const deleteProduct = async (product: Product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`,
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (deleteError) {
      console.error("Product deletion failed:", deleteError);
      setError("Could not delete this product. Please try again.");
      return;
    }

    setProducts((previous) =>
      previous.filter((item) => item.id !== product.id),
    );

    setSuccess("Product deleted successfully.");
  };

  // FILTER ORDERS
  const filteredOrders = orders.filter((order) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      order.customer_name.toLowerCase().includes(searchText) ||
      order.customer_phone.toLowerCase().includes(searchText) ||
      String(order.id).includes(searchText);

    const matchesStatus =
      statusFilter === "all" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const totalSales = orders
    .filter((order) => order.status !== "cancelled")
    .reduce(
      (total, order) => total + Number(order.total_amount),
      0,
    );

  const pendingOrders = orders.filter(
    (order) => order.status === "pending",
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "delivered",
  ).length;

  // LOADING SCREEN
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100">
        <p className="font-semibold text-gray-600">
          Loading administrator dashboard...
        </p>
      </div>
    );
  }

  // LOGIN SCREEN
  if (!adminAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100 px-5 py-10">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl">
          <div className="mb-7 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-100">
              <LockKeyhole size={30} className="text-orange-500" />
            </div>

            <h1 className="mt-5 text-3xl font-black">
              MAHIR<span className="text-orange-500">.</span>
            </h1>

            <h2 className="mt-2 text-xl font-bold">Admin Login</h2>

            <p className="mt-2 text-sm text-gray-500">
              Sign in to manage your store.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                Email Address
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your admin email"
                autoComplete="username"
                className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full rounded-xl border px-4 py-3 pr-12 outline-none focus:border-orange-500"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((previous) => !previous)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 transition hover:text-orange-500"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-xl bg-gray-950 py-4 font-bold text-white transition hover:bg-orange-500 disabled:opacity-60"
            >
              {loginLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-400">
            Mahir Store secure administration
          </p>
        </div>
      </div>
    );
  }

  // ADMIN DASHBOARD
  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-gray-950 px-5 py-5 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">
              MAHIR<span className="text-orange-500">.</span>
            </h1>

            <p className="mt-1 text-sm text-gray-400">
              Store Administration
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold hover:bg-red-500"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-8">
        <div className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-widest text-orange-500">
            Store Management
          </p>

          <h2 className="mt-2 text-3xl font-black">
            Admin Dashboard
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Manage your customers, orders and products.
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-600">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {success && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            <span>{success}</span>
            <button type="button" onClick={() => setSuccess("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {/* DASHBOARD TABS */}
        <div className="mb-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveTab("orders");
              setShowProductForm(false);
            }}
            className={`flex items-center gap-2 rounded-xl px-5 py-3 font-bold transition ${
              activeTab === "orders"
                ? "bg-gray-950 text-white"
                : "bg-white text-gray-600 hover:bg-gray-200"
            }`}
          >
            <ShoppingBag size={18} />
            Orders
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("products");
              setShowProductForm(false);
            }}
            className={`flex items-center gap-2 rounded-xl px-5 py-3 font-bold transition ${
              activeTab === "products"
                ? "bg-gray-950 text-white"
                : "bg-white text-gray-600 hover:bg-gray-200"
            }`}
          >
            <Package size={18} />
            Products
          </button>
        </div>

        {/* ORDERS TAB */}
        {activeTab === "orders" && (
          <>
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <h3 className="text-xl font-black">Orders Overview</h3>

              <button
                type="button"
                onClick={fetchOrders}
                disabled={ordersLoading}
                className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold shadow-sm hover:bg-gray-50 disabled:opacity-60"
              >
                <RefreshCw
                  size={17}
                  className={ordersLoading ? "animate-spin" : ""}
                />
                Refresh Orders
              </button>
            </div>

            <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <ShoppingBag className="text-orange-500" />
                <p className="mt-5 text-3xl font-black">{orders.length}</p>
                <p className="mt-1 text-sm text-gray-500">Total Orders</p>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <DollarSign className="text-green-600" />
                <p className="mt-5 text-2xl font-black">
                  {formatPrice(totalSales)}
                </p>
                <p className="mt-1 text-sm text-gray-500">Order Value</p>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <Clock className="text-yellow-600" />
                <p className="mt-5 text-3xl font-black">{pendingOrders}</p>
                <p className="mt-1 text-sm text-gray-500">Pending Orders</p>
              </div>

              <div className="rounded-2xl bg-white p-6 shadow-sm">
                <CheckCircle className="text-blue-600" />
                <p className="mt-5 text-3xl font-black">{completedOrders}</p>
                <p className="mt-1 text-sm text-gray-500">Delivered Orders</p>
              </div>
            </div>

            <section className="rounded-2xl bg-white p-5 shadow-sm md:p-7">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-black">Customer Orders</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    View and manage orders submitted by customers.
                  </p>
                </div>

                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                  <label className="flex items-center gap-2 rounded-xl border px-4 py-3">
                    <Search size={17} className="text-gray-400" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search orders..."
                      className="w-full outline-none sm:w-48"
                    />
                  </label>

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="rounded-xl border px-4 py-3 outline-none"
                  >
                    <option value="all">All statuses</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {ordersLoading ? (
                <div className="py-12 text-center text-gray-500">
                  Loading orders...
                </div>
              ) : filteredOrders.length === 0 ? (
                <div className="py-12 text-center">
                  <Package size={42} className="mx-auto text-gray-300" />
                  <h4 className="mt-4 font-bold">No orders found</h4>
                  <p className="mt-2 text-sm text-gray-500">
                    Customer orders will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-5">
                  {filteredOrders.map((order) => (
                    <article
                      key={order.id}
                      className="rounded-2xl border border-gray-200 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-orange-500">
                            Order #{order.id}
                          </p>
                          <h4 className="mt-2 text-lg font-black">
                            {order.customer_name}
                          </h4>
                          <p className="mt-1 text-sm text-gray-500">
                            {formatDate(order.created_at)}
                          </p>
                        </div>

                        <div className="min-w-40">
                          <label className="mb-2 block text-xs font-bold uppercase text-gray-400">
                            Order status
                          </label>

                          <select
                            value={order.status}
                            onChange={(event) =>
                              updateOrderStatus(
                                order.id,
                                event.target.value as OrderStatus,
                              )
                            }
                            className="w-full rounded-xl border px-3 py-2 text-sm font-semibold outline-none focus:border-orange-500"
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>

                      <div className="my-5 grid gap-4 border-y py-5 text-sm sm:grid-cols-2">
                        <div>
                          <p className="font-semibold text-gray-400">
                            Phone Number
                          </p>
                          <a
                            href={`tel:${order.customer_phone}`}
                            className="mt-1 inline-block font-semibold text-gray-800 hover:text-orange-500"
                          >
                            {order.customer_phone}
                          </a>
                        </div>

                        <div>
                          <p className="font-semibold text-gray-400">
                            Delivery Location
                          </p>
                          <p className="mt-1 font-semibold">
                            {order.delivery_location}
                          </p>
                        </div>
                      </div>

                      <h5 className="mb-3 font-bold">Products Ordered</h5>

                      <div className="space-y-3">
                        {(Array.isArray(order.items) ? order.items : []).map(
                          (item, index) => (
                            <div
                              key={`${order.id}-${item.product_id}-${index}`}
                              className="flex flex-wrap justify-between gap-2 text-sm"
                            >
                              <span className="text-gray-700">
                                {item.name} × {item.quantity}
                              </span>
                              <span className="font-semibold">
                                {formatPrice(item.line_total)}
                              </span>
                            </div>
                          ),
                        )}
                      </div>

                      {order.order_notes && (
                        <div className="mt-4 rounded-xl bg-gray-50 p-4 text-sm">
                          <p className="font-bold">Customer Notes</p>
                          <p className="mt-1 text-gray-600">
                            {order.order_notes}
                          </p>
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                        <span className="font-bold text-gray-500">
                          Order Total
                        </span>
                        <span className="text-xl font-black">
                          {formatPrice(Number(order.total_amount))}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <section className="rounded-2xl bg-white p-5 shadow-sm md:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-widest text-orange-500">
                  Inventory
                </p>
                <h3 className="mt-2 text-2xl font-black">
                  Product Management
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Add, edit and manage your store products.
                </p>
              </div>

              <button
                type="button"
                onClick={openAddProduct}
                className="flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-3 font-bold text-white transition hover:bg-orange-600"
              >
                <Plus size={19} />
                Add Product
              </button>
            </div>

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-gray-50 p-4">
                <Boxes className="text-orange-500" />
                <p className="mt-3 text-2xl font-black">{products.length}</p>
                <p className="text-sm text-gray-500">Total Products</p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <CheckCircle className="text-green-600" />
                <p className="mt-3 text-2xl font-black">
                  {products.filter((product) => product.active).length}
                </p>
                <p className="text-sm text-gray-500">Active Products</p>
              </div>

              <div className="rounded-xl bg-gray-50 p-4">
                <Package className="text-blue-600" />
                <p className="mt-3 text-2xl font-black">
                  {products.reduce(
                    (total, product) => total + Number(product.stock),
                    0,
                  )}
                </p>
                <p className="text-sm text-gray-500">Total Stock</p>
              </div>
            </div>

            <div className="mb-5 flex justify-end">
              <button
                type="button"
                onClick={fetchProducts}
                disabled={productsLoading}
                className="flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold hover:bg-gray-50 disabled:opacity-60"
              >
                <RefreshCw
                  size={16}
                  className={productsLoading ? "animate-spin" : ""}
                />
                Refresh Products
              </button>
            </div>

            {productsLoading ? (
              <div className="py-12 text-center text-gray-500">
                Loading products...
              </div>
            ) : products.length === 0 ? (
              <div className="py-12 text-center">
                <Package size={42} className="mx-auto text-gray-300" />
                <h4 className="mt-4 font-bold">No products found</h4>
                <p className="mt-2 text-sm text-gray-500">
                  Add your first product to get started.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product) => (
                  <article
                    key={product.id}
                    className="overflow-hidden rounded-2xl border border-gray-200"
                  >
                    <div className="relative h-48 bg-gray-100">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />

                      <span
                        className={`absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-bold ${
                          product.active
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {product.active ? "Active" : "Hidden"}
                      </span>
                    </div>

                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-orange-500">
                        {product.category}
                      </p>

                      <h4 className="mt-2 text-lg font-black">
                        {product.name}
                      </h4>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="text-lg font-black">
                          {formatPrice(Number(product.price))}
                        </span>

                        {product.old_price !== null && (
                          <span className="text-sm text-gray-400 line-through">
                            {formatPrice(Number(product.old_price))}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
                        <span>Stock: {product.stock}</span>
                        <span>Rating: {product.rating}/5</span>
                      </div>

                      {product.badge && (
                        <p className="mt-2 text-xs font-semibold text-orange-500">
                          {product.badge}
                        </p>
                      )}

                      <div className="mt-5 flex gap-3 border-t pt-4">
                        <button
                          type="button"
                          onClick={() => openEditProduct(product)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gray-100 px-3 py-3 text-sm font-bold hover:bg-orange-100 hover:text-orange-600"
                        >
                          <Pencil size={16} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteProduct(product)}
                          className="flex items-center justify-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-100"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* ADD / EDIT PRODUCT FORM */}
      {showProductForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4">
          <div className="my-auto w-full max-w-2xl rounded-3xl bg-white p-6 shadow-2xl md:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-2xl font-black">
                  {editingProductId !== null ? "Edit Product" : "Add Product"}
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Enter your product information below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                className="rounded-full bg-gray-100 p-2 hover:bg-gray-200"
                aria-label="Close product form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Name *
                </label>
                <input
                  required
                  value={productForm.name}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      name: event.target.value,
                    })
                  }
                  placeholder="Enter product name"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Category *
                  </label>
                  <select
                    value={productForm.category}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        category: event.target.value,
                      })
                    }
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                  >
                    <option>Electronics</option>
                    <option>Fashion</option>
                    <option>Accessories</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Stock Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={productForm.stock}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        stock: event.target.value,
                      })
                    }
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Price (KSh) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={productForm.price}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        price: event.target.value,
                      })
                    }
                    placeholder="2499"
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Old Price
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={productForm.old_price}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        old_price: event.target.value,
                      })
                    }
                    placeholder="3499"
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold">
                    Rating (0–5)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={productForm.rating}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        rating: event.target.value,
                      })
                    }
                    className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Image URL *
                </label>
                <input
                  type="url"
                  required
                  value={productForm.image}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      image: event.target.value,
                    })
                  }
                  placeholder="https://example.com/product-image.jpg"
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Product Badge
                </label>
                <input
                  value={productForm.badge}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      badge: event.target.value,
                    })
                  }
                  placeholder="Best Seller, New, Popular..."
                  className="w-full rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={productForm.description}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      description: event.target.value,
                    })
                  }
                  placeholder="Describe your product..."
                  className="w-full resize-y rounded-xl border px-4 py-3 outline-none focus:border-orange-500"
                />
              </div>

              <label className="flex items-center gap-3 rounded-xl bg-gray-50 p-4">
                <input
                  type="checkbox"
                  checked={productForm.active}
                  onChange={(event) =>
                    setProductForm({
                      ...productForm,
                      active: event.target.checked,
                    })
                  }
                  className="h-5 w-5 accent-orange-500"
                />
                <span className="text-sm font-semibold">
                  Make this product visible in the store
                </span>
              </label>

              <div className="flex flex-wrap gap-3 pt-3">
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-4 font-bold text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  <Save size={18} />
                  {savingProduct
                    ? "Saving..."
                    : editingProductId !== null
                      ? "Update Product"
                      : "Save Product"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowProductForm(false)}
                  className="rounded-xl bg-gray-100 px-5 py-4 font-bold text-gray-700 hover:bg-gray-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminDashboard;