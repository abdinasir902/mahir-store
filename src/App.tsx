import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabase";
import AdminDashboard from "./AdminDashboard";
import {
  ShoppingCart, Search, Menu, Heart, UserRound, Star,
  ArrowRight, Truck, ShieldCheck, Headphones, X,
  Plus, Minus, Trash2, MapPin, Phone, User,
} from "lucide-react";
import "./App.css";

const WHATSAPP_NUMBER = "254722423092";

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  old_price: number | null;
  rating: number | null;
  image: string;
  badge: string | null;
  description: string | null;
  stock: number;
  active: boolean;
};

const formatPrice = (price: number) =>
  `KSh ${price.toLocaleString("en-KE")}`;

function Storefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [productError, setProductError] = useState("");

  const [cart, setCart] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [orderNotes, setOrderNotes] = useState("");

  // LOAD ACTIVE PRODUCTS FROM SUPABASE
  const fetchProducts = async () => {
    setLoading(true);
    setProductError("");

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("active", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Storefront product error:", error);
      setProductError(error.message);
      setProducts([]);
    } else {
      setProducts((data ?? []) as Product[]);
    }

    setLoading(false);
  };

  useEffect(() => {
    void fetchProducts();
  }, []);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(products.map((p) => p.category)))],
    [products],
  );

  const filteredProducts = useMemo(
    () =>
      products.filter((product) => {
        const matchesCategory =
          category === "All" || product.category === category;
        const matchesSearch =
          product.name.toLowerCase().includes(search.toLowerCase());

        return matchesCategory && matchesSearch;
      }),
    [products, category, search],
  );

  const cartItems = products
    .map((product) => ({
      ...product,
      quantity: cart.filter((id) => id === product.id).length,
    }))
    .filter((product) => product.quantity > 0);

  const cartTotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  const addToCart = (id: number) => {
    const product = products.find((item) => item.id === id);
    if (!product) return;

    setCart((previous) => [...previous, id]);
    setMessage(`${product.name} added to cart!`);
  };

  const removeOne = (id: number) => {
    setCart((previous) => {
      const index = previous.indexOf(id);
      if (index === -1) return previous;
      return previous.filter((_, i) => i !== index);
    });
  };

  const removeAll = (id: number) => {
    setCart((previous) => previous.filter((item) => item !== id));
  };

  const toggleFavorite = (id: number) => {
    setFavorites((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    );
  };

  const orderOnWhatsApp = async () => {
    if (isSubmitting) return;

    if (cartItems.length === 0) {
      setMessage("Your cart is empty. Please add products first.");
      return;
    }

    if (
      !customerName.trim() ||
      !customerPhone.trim() ||
      !deliveryLocation.trim()
    ) {
      setMessage("Please complete all required customer details.");
      return;
    }

    const whatsappWindow = window.open("about:blank", "_blank");

    if (whatsappWindow) whatsappWindow.opener = null;

    setIsSubmitting(true);
    setMessage("Saving your order. Please wait...");

    try {
      const orderItems = cartItems.map((item) => ({
        product_id: item.id,
        name: item.name,
        category: item.category,
        unit_price: item.price,
        quantity: item.quantity,
        line_total: item.price * item.quantity,
      }));

      const { error } = await supabase.from("orders").insert({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        delivery_location: deliveryLocation.trim(),
        order_notes: orderNotes.trim() || null,
        items: orderItems,
        total_amount: cartTotal,
        status: "pending",
      });

      if (error) throw error;

      const orderDetails = cartItems
        .map(
          (item) =>
            `${item.name} x ${item.quantity} - ${formatPrice(
              item.price * item.quantity,
            )}`,
        )
        .join("\n");

      const whatsappMessage =
        `Hello Mahir Store! I would like to place an order.\n\n` +
        `CUSTOMER DETAILS\n` +
        `Name: ${customerName.trim()}\n` +
        `Phone: ${customerPhone.trim()}\n` +
        `Delivery location: ${deliveryLocation.trim()}\n\n` +
        `ORDER DETAILS\n${orderDetails}\n\n` +
        `Total: ${formatPrice(cartTotal)}\n\n` +
        `Additional notes: ${orderNotes.trim() || "None"}\n\n` +
        `Please confirm my order. Thank you!`;

      const whatsappUrl =
        `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
          whatsappMessage,
        )}`;

      if (whatsappWindow && !whatsappWindow.closed) {
        whatsappWindow.location.href = whatsappUrl;
        setMessage("Order saved successfully! Continue in WhatsApp.");
      } else {
        setMessage(
          "Order saved, but your browser blocked WhatsApp. Please allow pop-ups.",
        );
      }

      setCart([]);
    } catch (error) {
      console.error("Order submission error:", error);

      if (whatsappWindow) whatsappWindow.close();

      setMessage(
        error instanceof Error
          ? `Order could not be saved: ${error.message}`
          : "An unexpected error occurred.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <div className="bg-gray-950 px-4 py-2 text-center text-sm text-white">
        Free delivery on orders above KSh 5,000
      </div>

      <header className="sticky top-0 z-50 border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
          <a href="#" className="text-2xl font-black">
            MAHIR<span className="text-orange-500">.</span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium md:flex">
            <a href="#">Home</a>
            <a href="#products">Shop</a>
            <a href="#categories">Categories</a>
            <a href="#about">About</a>
          </nav>

          <div className="hidden items-center gap-4 md:flex">
            <label className="flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2">
              <Search size={17} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products..."
                className="w-36 bg-transparent text-sm outline-none"
              />
            </label>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative rounded-full p-2 hover:bg-gray-100"
              aria-label="Open cart"
            >
              <ShoppingCart size={23} />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-xs text-white">
                {cart.length}
              </span>
            </button>

            <a
              href="/admin"
              aria-label="Admin Login"
              title="Admin Login"
              className="rounded-full p-2 transition hover:bg-orange-100 hover:text-orange-500"
            >
              <UserRound size={22} />
            </a>
          </div>

          <div className="flex items-center gap-4 md:hidden">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative rounded-full p-2"
              aria-label="Open cart"
            >
              <ShoppingCart size={23} />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-xs text-white">
                {cart.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenu(!mobileMenu)}
              aria-label="Toggle menu"
            >
              {mobileMenu ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="flex flex-col gap-4 border-t px-6 py-5 md:hidden">
            <a href="#" onClick={() => setMobileMenu(false)}>Home</a>
            <a href="#products" onClick={() => setMobileMenu(false)}>Shop</a>
            <a href="#categories" onClick={() => setMobileMenu(false)}>Categories</a>
            <a href="#about" onClick={() => setMobileMenu(false)}>About</a>
            <a href="/admin">Admin Login</a>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="rounded-lg bg-gray-100 p-3 outline-none"
            />
          </div>
        )}
      </header>

      {message && (
        <div className="fixed right-4 top-24 z-[110] flex max-w-[calc(100%-2rem)] items-center gap-3 rounded-xl bg-gray-950 px-5 py-4 text-sm font-semibold text-white shadow-xl">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            <X size={17} />
          </button>
        </div>
      )}

      <section className="bg-[#f5f4f0]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-2 md:py-24">
          <div>
            <span className="mb-5 inline-block rounded-full bg-orange-100 px-4 py-2 text-xs font-bold uppercase text-orange-700">
              Welcome to Mahir Store
            </span>

            <h1 className="max-w-xl text-4xl font-black leading-tight md:text-6xl">
              Discover Your{" "}
              <span className="text-orange-500">Perfect Style.</span>
            </h1>

            <p className="mt-6 max-w-lg leading-7 text-gray-600">
              Explore quality products, amazing deals and everyday essentials.
              Everything you need, all in one place.
            </p>

            <a
              href="#products"
              className="mt-8 inline-flex items-center gap-3 rounded-full bg-gray-950 px-7 py-4 font-semibold text-white hover:bg-orange-500"
            >
              Shop Now <ArrowRight size={19} />
            </a>

            <div className="mt-10 flex flex-wrap gap-8">
              <div>
                <p className="text-2xl font-black">500+</p>
                <p className="text-sm text-gray-500">Products</p>
              </div>
              <div>
                <p className="text-2xl font-black">2K+</p>
                <p className="text-sm text-gray-500">Happy customers</p>
              </div>
              <div>
                <p className="text-2xl font-black">4.9/5</p>
                <p className="text-sm text-gray-500">Customer rating</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200"
              alt="Modern shopping store"
              className="h-[350px] w-full rounded-3xl object-cover shadow-xl md:h-[480px]"
            />
            <div className="absolute bottom-6 left-6 rounded-2xl bg-white p-5 shadow-lg">
              <p className="text-xs text-gray-500">Special collection</p>
              <p className="mt-1 text-lg font-bold">Shop the latest trends</p>
            </div>
          </div>
        </div>
      </section>

      <section id="about" className="border-b border-gray-100">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-3">
          <div className="flex items-center gap-4">
            <Truck className="text-orange-500" size={30} />
            <div>
              <h3 className="font-bold">Fast Delivery</h3>
              <p className="text-sm text-gray-500">Convenient delivery service</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <ShieldCheck className="text-orange-500" size={30} />
            <div>
              <h3 className="font-bold">Secure Shopping</h3>
              <p className="text-sm text-gray-500">Shop with confidence</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Headphones className="text-orange-500" size={30} />
            <div>
              <h3 className="font-bold">Customer Support</h3>
              <p className="text-sm text-gray-500">We're here to help</p>
            </div>
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-5 py-16">
        <p className="text-sm font-bold uppercase tracking-widest text-orange-500">
          Explore
        </p>
        <h2 className="mt-2 text-3xl font-black">Shop by Category</h2>

        <div className="mt-8 flex flex-wrap gap-3">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`rounded-full px-6 py-3 text-sm font-semibold ${
                category === item
                  ? "bg-gray-950 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-orange-100"
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-5 pb-20">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-orange-500">
              Our collection
            </p>
            <h2 className="mt-2 text-3xl font-black">Featured Products</h2>
          </div>
          <p className="text-sm text-gray-500">
            {filteredProducts.length} products available
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center">
            <p className="text-lg font-semibold">Loading products...</p>
          </div>
        ) : productError ? (
          <div className="rounded-2xl bg-red-50 p-8 text-center">
            <p className="font-semibold text-red-700">
              We couldn't load the products.
            </p>
            <p className="mt-2 text-sm text-red-600">{productError}</p>
            <button
              type="button"
              onClick={() => void fetchProducts()}
              className="mt-5 rounded-full bg-gray-950 px-6 py-3 text-white"
            >
              Try Again
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product) => (
                <article
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-gray-100 bg-white transition hover:-translate-y-1 hover:shadow-xl"
                >
                  <div className="relative overflow-hidden bg-gray-100">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-64 w-full object-cover transition duration-500 group-hover:scale-105"
                    />

                    {product.badge && (
                      <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-2 text-xs font-bold">
                        {product.badge}
                      </span>
                    )}

                    <button
                      type="button"
                      aria-label="Toggle favorite"
                      onClick={() => toggleFavorite(product.id)}
                      className="absolute right-4 top-4 rounded-full bg-white p-2 shadow"
                    >
                      <Heart
                        size={19}
                        className={
                          favorites.includes(product.id)
                            ? "fill-red-500 text-red-500"
                            : "text-gray-700"
                        }
                      />
                    </button>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      {product.category}
                    </p>
                    <h3 className="mt-2 text-lg font-bold">{product.name}</h3>

                    <div className="mt-2 flex items-center gap-2">
                      <Star size={16} className="fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-semibold">
                        {product.rating ?? 5}
                      </span>
                      <span className="text-xs text-gray-400">
                        (Customer rating)
                      </span>
                    </div>

                    <div className="mt-5 flex items-center justify-between">
                      <div>
                        <p className="text-lg font-black">
                          {formatPrice(Number(product.price))}
                        </p>
                        {product.old_price !== null && (
                          <p className="text-sm text-gray-400 line-through">
                            {formatPrice(Number(product.old_price))}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => addToCart(product.id)}
                        disabled={product.stock <= 0}
                        className="flex items-center gap-2 rounded-full bg-gray-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:bg-gray-400"
                      >
                        <Plus size={17} />
                        {product.stock > 0 ? "Add" : "Out of stock"}
                      </button>
                    </div>
                    <p className="mt-3 text-xs text-gray-400">
                      {product.stock > 0
                        ? `${product.stock} in stock`
                        : "Currently unavailable"}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <div className="py-16 text-center">
                <Search className="mx-auto mb-4 text-gray-400" size={35} />
                <h3 className="text-xl font-bold">No products found</h3>
                <p className="mt-2 text-gray-500">
                  Try another search or category.
                </p>
              </div>
            )}
          </>
        )}
      </section>

      {cartOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <button
            type="button"
            aria-label="Close cart overlay"
            className="absolute inset-0 bg-black/50"
            onClick={() => setCartOpen(false)}
          />

          <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-xl font-black">Your Shopping Cart</h2>
                <p className="mt-1 text-sm text-gray-500">
                  {cart.length} item(s) in your cart
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
              >
                <X size={22} />
              </button>
            </div>

            {cartItems.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                <ShoppingCart size={55} className="text-gray-300" />
                <h3 className="mt-5 text-xl font-bold">Your cart is empty</h3>
                <p className="mt-2 text-gray-500">
                  Add some products and they will appear here.
                </p>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="mt-6 rounded-full bg-gray-950 px-6 py-3 font-semibold text-white hover:bg-orange-500"
                >
                  Continue Shopping
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-5 overflow-y-auto p-5">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex gap-4 border-b pb-5">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-24 w-24 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold">{item.name}</h3>
                        <p className="mt-1 text-sm font-semibold">
                          {formatPrice(item.price)}
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => removeOne(item.id)}
                              aria-label="Decrease quantity"
                              className="rounded-full border p-1"
                            >
                              <Minus size={15} />
                            </button>
                            <span className="text-sm font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => addToCart(item.id)}
                              aria-label="Increase quantity"
                              className="rounded-full border p-1"
                            >
                              <Plus size={15} />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeAll(item.id)}
                            aria-label="Remove product"
                            className="text-red-500"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="max-h-[55vh] overflow-y-auto border-t p-5">
                  <h3 className="mb-4 text-lg font-black">
                    Customer Information
                  </h3>

                  <div className="space-y-4">
                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Full Name *
                      </label>
                      <div className="flex items-center gap-3 rounded-xl border px-4">
                        <User size={18} className="text-gray-400" />
                        <input
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Enter your full name"
                          className="w-full py-3 outline-none"
                          autoComplete="name"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Phone Number *
                      </label>
                      <div className="flex items-center gap-3 rounded-xl border px-4">
                        <Phone size={18} className="text-gray-400" />
                        <input
                          type="tel"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          placeholder="+254..."
                          className="w-full py-3 outline-none"
                          autoComplete="tel"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Delivery Location *
                      </label>
                      <div className="flex items-center gap-3 rounded-xl border px-4">
                        <MapPin size={18} className="text-gray-400" />
                        <input
                          type="text"
                          value={deliveryLocation}
                          onChange={(e) => setDeliveryLocation(e.target.value)}
                          placeholder="Enter your delivery address"
                          className="w-full py-3 outline-none"
                          autoComplete="street-address"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold">
                        Additional Notes (Optional)
                      </label>
                      <textarea
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="Any special delivery instructions?"
                        rows={3}
                        className="w-full rounded-xl border p-4 outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-gray-500">
                    * Required information
                  </p>

                  <div className="my-5 border-t pt-4">
                    <div className="mb-2 flex justify-between text-sm text-gray-500">
                      <span>Subtotal</span>
                      <span>{formatPrice(cartTotal)}</span>
                    </div>
                    <div className="mb-5 flex justify-between text-lg font-black">
                      <span>Total</span>
                      <span>{formatPrice(cartTotal)}</span>
                    </div>

                    <button
                      type="button"
                      onClick={orderOnWhatsApp}
                      disabled={isSubmitting}
                      className="w-full rounded-full bg-green-600 px-6 py-4 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? "Saving Order..." : "Order via WhatsApp"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCartOpen(false)}
                      className="mt-3 w-full rounded-full border px-6 py-3 font-semibold"
                    >
                      Continue Shopping
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <section className="bg-orange-50 px-5 py-16 text-center">
        <div className="mx-auto max-w-2xl">
          <h2 className="text-3xl font-black">Stay Updated</h2>
          <p className="mt-3 text-gray-600">
            Discover new arrivals, exclusive offers and exciting deals.
          </p>
          <form
            className="mx-auto mt-7 flex max-w-lg gap-2 rounded-full bg-white p-2 shadow-sm"
            onSubmit={(event) => {
              event.preventDefault();
              alert("Thank you for subscribing!");
            }}
          >
            <input
              type="email"
              required
              placeholder="Enter your email address"
              className="min-w-0 flex-1 bg-transparent px-4 outline-none"
            />
            <button
              type="submit"
              className="rounded-full bg-gray-950 px-6 py-3 text-sm font-bold text-white hover:bg-orange-500"
            >
              Subscribe
            </button>
          </form>
        </div>
      </section>

      <footer className="bg-gray-950 px-5 py-12 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-3">
          <div>
            <h2 className="text-2xl font-black">
              MAHIR<span className="text-orange-500">.</span>
            </h2>
            <p className="mt-4 max-w-xs text-sm leading-6 text-gray-400">
              Your trusted destination for quality products and a better
              shopping experience.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Quick Links</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-gray-400">
              <a href="#">Home</a>
              <a href="#products">Shop</a>
              <a href="#categories">Categories</a>
              <a href="#about">About Us</a>
            </div>
          </div>

          <div>
            <h3 className="font-bold">Contact</h3>
            <div className="mt-4 flex flex-col gap-3 text-sm text-gray-400">
              <p>
                Phone:{" "}
                <a href="tel:+254722423092" className="hover:text-orange-500">
                  +254722423092
                </a>
              </p>
              <p>
                WhatsApp:{" "}
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-orange-500"
                >
                  +254722423092
                </a>
              </p>
              <p>
                Email:{" "}
                <a
                  href="mailto:mahirsayga7@gmail.com"
                  className="hover:text-orange-500"
                >
                  mahirsayga7@gmail.com
                </a>
              </p>
              <p>Location: Nairobi, Kenya</p>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-gray-800 pt-6 text-center text-sm text-gray-500">
          © {new Date().getFullYear()} Mahir Store. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

function App() {
  const isAdminPage = window.location.pathname === "/admin";
  return isAdminPage ? <AdminDashboard /> : <Storefront />;
}

export default App;