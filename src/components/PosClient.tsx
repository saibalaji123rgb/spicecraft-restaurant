"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createOrder } from "@/app/actions/orders";
import { ShoppingCart, User, Table, CreditCard, DollarSign, QrCode, Printer, Plus, Minus, Trash2, Loader2, Check } from "lucide-react";

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  prepTime: number;
  dietary: string;
  isAvailable: boolean;
}

interface PosClientProps {
  products: Product[];
  cashier: {
    name: string;
    email: string;
  };
}

export default function PosClient({ products, cashier }: PosClientProps) {
  const router = useRouter();
  const printRef = useRef<HTMLDivElement>(null);

  // Cashier Cart State
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);

  // Customer Info
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [customerPhone, setCustomerPhone] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [serveInstantly, setServeInstantly] = useState(true);

  // Split Payment State
  const [splitPayment, setSplitPayment] = useState(false);
  const [cashAmount, setCashAmount] = useState(0);
  const [cardAmount, setCardAmount] = useState(0);
  const [upiAmount, setUpiAmount] = useState(0);
  const [singleMethod, setSingleMethod] = useState("CASH");

  // State after successful checkout
  const [checkedOutOrder, setCheckedOutOrder] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const tax = cartTotal * 0.05;
  const total = cartTotal + tax;

  const handleAddToCart = (product: Product) => {
    if (!product.isAvailable) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const nextQty = item.quantity + delta;
            return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemove = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClear = () => {
    setCart([]);
    setCheckedOutOrder(null);
  };

  // Payment Breakdown Summary
  const totalPaid = splitPayment ? cashAmount + cardAmount + upiAmount : total;
  const remainingBalance = total - totalPaid;

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    if (splitPayment && Math.abs(remainingBalance) > 0.01) {
      alert(`Split payment mismatch: remaining balance of ₹${remainingBalance.toFixed(0)} must be zero.`);
      return;
    }

    setLoading(true);

    const orderItems = cart.map((item) => ({
      productId: item.product.id,
      quantity: item.quantity,
      price: item.product.price,
    }));

    // Method description mapping
    let paymentMethod = singleMethod;
    if (splitPayment) {
      paymentMethod = `SPLIT (Cash: ₹${cashAmount}, Card: ₹${cardAmount}, UPI: ₹${upiAmount})`;
    }

    const res = await createOrder(
      {
        customerName,
        customerEmail: "walkin@spicecraft.com",
        customerPhone: customerPhone || "9999999999",
        address: tableNumber ? `Table ${tableNumber}` : "POS Counter",
        city: "Restaurant Front POS",
        zipCode: "000000",
        paymentMethod,
        tableNumber: tableNumber ? parseInt(tableNumber, 10) : undefined,
        deliveryFee: 0,
        taxAmount: tax,
        discountAmount: 0,
        paymentStatus: "SUCCESS",
      },
      orderItems
    );

    setLoading(false);

    if (res.success && res.orderId) {
      const orderDetails = {
        id: res.orderId,
        customerName,
        customerPhone: customerPhone || "N/A",
        tableNumber: tableNumber || "N/A",
        items: cart,
        total,
        tax,
        paymentMethod,
        date: new Date(),
      };
      
      // Update order status instantly if served
      if (serveInstantly) {
        const { updateOrderStatus } = await import("@/app/actions/orders");
        await updateOrderStatus(res.orderId, "DELIVERED");
      } else {
        const { updateOrderStatus } = await import("@/app/actions/orders");
        await updateOrderStatus(res.orderId, "PREPARING");
      }

      setCheckedOutOrder(orderDetails);
      setCart([]);
      setCashAmount(0);
      setCardAmount(0);
      setUpiAmount(0);
      setCustomerName("Walk-in Customer");
      setCustomerPhone("");
      setTableNumber("");
      router.refresh();
    } else {
      alert(res.error || "Failed to process POS checkout");
    }
  };

  const handlePrint = () => {
    const printContent = printRef.current?.innerHTML;
    const originalContent = document.body.innerHTML;
    if (printContent) {
      document.body.innerHTML = printContent;
      window.print();
      document.body.innerHTML = originalContent;
      // Re-bind routing hooks by forcing location refresh
      window.location.reload();
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* POS Topbar */}
      <div className="bg-card border border-border/40 p-6 rounded-3xl flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Cashier POS Register</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Terminal: <strong className="text-foreground">{cashier.name}</strong></p>
          </div>
        </div>

        <button
          onClick={() => {
            localStorage.removeItem("spicecraft_admin_logged_in");
            document.cookie = "spicecraft_session=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
            router.push("/login");
          }}
          className="text-xs font-bold text-destructive hover:underline uppercase tracking-wider"
        >
          Exit Register
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left column: Product Selection grid */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex justify-between items-center border-b border-border/40 pb-2">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground">Select Menu Items</h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 overflow-y-auto max-h-[68vh] pr-1">
            {products.map((prod) => (
              <div
                key={prod.id}
                onClick={() => handleAddToCart(prod)}
                className={`p-3 border rounded-2xl flex flex-col justify-between gap-3 bg-card cursor-pointer transition-all ${
                  prod.isAvailable
                    ? "border-border/40 hover:border-primary shadow-sm hover:scale-[1.02]"
                    : "border-border/20 opacity-50 cursor-not-allowed"
                }`}
              >
                <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-muted">
                  <Image src={prod.image} alt={prod.name} fill className="object-cover" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-foreground line-clamp-1 leading-snug">{prod.name}</h4>
                  <span className="text-xs font-extrabold text-primary block mt-1">₹{prod.price}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: Cashier Bag & Billing */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Cashier bag items list */}
          <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm space-y-5">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3">
              Register Bag ({cart.length})
            </h3>

            {cart.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">Bag is currently empty. Click menu items to add.</p>
            ) : (
              <div className="space-y-4 max-h-[22vh] overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.product.id} className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-foreground truncate">{item.product.name}</h4>
                      <p className="text-[10px] text-muted-foreground mt-0.5">₹{item.product.price} each</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center border border-border bg-background rounded-lg px-1.5 h-8">
                        <button onClick={() => handleUpdateQty(item.product.id, -1)} className="p-0.5 text-muted-foreground hover:text-primary"><Minus className="w-3.5 h-3.5" /></button>
                        <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                        <button onClick={() => handleUpdateQty(item.product.id, 1)} className="p-0.5 text-muted-foreground hover:text-primary"><Plus className="w-3.5 h-3.5" /></button>
                      </div>
                      
                      <button
                        onClick={() => handleRemove(item.product.id)}
                        className="text-muted-foreground hover:text-destructive p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Customer Details Form */}
            <div className="border-t border-border/40 pt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-muted-foreground">Customer Name</label>
                  <div className="relative flex items-center bg-muted/40 border border-border rounded-xl">
                    <User className="w-3.5 h-3.5 text-muted-foreground absolute left-3" />
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full bg-transparent pl-9 pr-3 py-1.5 outline-none text-xs text-foreground"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-muted-foreground">Table Assignment</label>
                  <div className="relative flex items-center bg-muted/40 border border-border rounded-xl">
                    <Table className="w-3.5 h-3.5 text-muted-foreground absolute left-3" />
                    <input
                      type="text"
                      placeholder="e.g. 5 (Optional)"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value.replace(/\D/g, ""))}
                      className="w-full bg-transparent pl-9 pr-3 py-1.5 outline-none text-xs text-foreground"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-muted-foreground">Phone Number</label>
                <input
                  type="text"
                  placeholder="Optional phone number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-1.5 outline-none text-xs text-foreground"
                />
              </div>

              {/* Status workflow selection */}
              <div className="flex items-center gap-2 select-none pt-1">
                <input
                  type="checkbox"
                  id="serve_instantly"
                  checked={serveInstantly}
                  onChange={(e) => setServeInstantly(e.target.checked)}
                  className="accent-primary w-4 h-4"
                />
                <label htmlFor="serve_instantly" className="text-[10px] font-bold uppercase text-muted-foreground cursor-pointer">
                  Serve Instantly (Bypass Kitchen KDS)
                </label>
              </div>
            </div>

            {/* Split Payment selection */}
            <div className="border-t border-border/40 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-muted-foreground">Payment Setup:</span>
                <button
                  type="button"
                  onClick={() => setSplitPayment(!splitPayment)}
                  className={`text-[9px] font-extrabold uppercase px-2.5 py-1 rounded-lg border transition-all ${
                    splitPayment
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  {splitPayment ? "Split Enabled" : "Enable Split Payment"}
                </button>
              </div>

              {!splitPayment ? (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "CASH", label: "Cash", icon: DollarSign },
                    { id: "CARD", label: "Card", icon: CreditCard },
                    { id: "UPI", label: "UPI", icon: QrCode },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setSingleMethod(mode.id)}
                      className={`p-2 border rounded-xl flex items-center justify-center gap-1.5 transition-all text-[10px] font-bold ${
                        singleMethod === mode.id
                          ? "border-primary bg-orange-500/5 text-primary"
                          : "border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <mode.icon className="w-3.5 h-3.5" /> {mode.label}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-2 bg-muted/20 p-3 rounded-2xl border border-border/40 animate-scale-up">
                  <div className="grid grid-cols-3 gap-2 text-[10px]">
                    <div className="space-y-1">
                      <label className="font-bold text-muted-foreground uppercase">Cash Amount</label>
                      <input
                        type="text"
                        value={cashAmount || ""}
                        onChange={(e) => setCashAmount(parseFloat(e.target.value) || 0)}
                        className="w-full bg-background border border-border rounded-lg px-2 py-1 outline-none text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-muted-foreground uppercase">Card Amount</label>
                      <input
                        type="text"
                        value={cardAmount || ""}
                        onChange={(e) => setCardAmount(parseFloat(e.target.value) || 0)}
                        className="w-full bg-background border border-border rounded-lg px-2 py-1 outline-none text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-muted-foreground uppercase">UPI Amount</label>
                      <input
                        type="text"
                        value={upiAmount || ""}
                        onChange={(e) => setUpiAmount(parseFloat(e.target.value) || 0)}
                        className="w-full bg-background border border-border rounded-lg px-2 py-1 outline-none text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-[10px] font-bold border-t border-border/40 pt-2 mt-2">
                    <span className="text-muted-foreground">Total Paid: ₹{totalPaid.toFixed(0)}</span>
                    <span className={remainingBalance === 0 ? "text-emerald-500" : "text-destructive"}>
                      Remaining: ₹{remainingBalance.toFixed(0)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Calculations totals list */}
            <div className="border-t border-border/40 pt-4 space-y-2 text-xs font-semibold">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>₹{cartTotal.toFixed(0)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>GST (5%)</span>
                <span>₹{tax.toFixed(0)}</span>
              </div>
              <div className="flex justify-between font-extrabold text-sm text-foreground pt-2.5 border-t border-dashed border-border">
                <span>Grand Total Due</span>
                <span className="text-primary text-base">₹{total.toFixed(0)}</span>
              </div>
            </div>

            {/* Checkout CTA */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleClear}
                className="flex-1 border border-border hover:bg-muted text-xs font-bold uppercase tracking-wider py-3 rounded-2xl text-muted-foreground"
              >
                Clear Cart
              </button>
              <button
                type="button"
                disabled={loading || cart.length === 0}
                onClick={handleCheckout}
                className="flex-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider py-3 rounded-2xl transition-all shadow-md shadow-orange-500/10 flex items-center justify-center gap-1.5"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Verify & Checkout"}
              </button>
            </div>

          </div>

          {/* POS Print Bill receipt Preview (Slides in upon checkout) */}
          {checkedOutOrder && (
            <div className="bg-card border border-emerald-500/20 p-6 rounded-3xl shadow-lg bg-emerald-500/[0.01] space-y-5 animate-scale-up">
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <span className="text-xs font-extrabold text-emerald-500 flex items-center gap-1">
                  <Check className="w-4 h-4 stroke-[3]" /> Billing Completed
                </span>
                
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary border border-primary/20 bg-orange-500/5 hover:bg-primary hover:text-white px-3 py-1.5 rounded-xl transition-all"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Receipt
                </button>
              </div>

              {/* Styled POS receipt preview layout */}
              <div className="p-4 bg-background border border-border rounded-2xl text-xs font-mono space-y-3" ref={printRef}>
                <div className="text-center space-y-0.5">
                  <h4 className="font-bold text-sm">🍛 SPICECRAFT RESTAURANT</h4>
                  <p className="text-[10px] text-muted-foreground">123 Delicious Lane, Gourmetville</p>
                  <p className="text-[9px] text-muted-foreground">Front Cash Desk Terminal</p>
                </div>
                
                <div className="border-t border-dashed border-border pt-2 text-[10px] space-y-0.5">
                  <p>Order Reference: {checkedOutOrder.id.slice(0, 10).toUpperCase()}</p>
                  <p>Customer: {checkedOutOrder.customerName}</p>
                  <p>Table: {checkedOutOrder.tableNumber}</p>
                  <p>Phone: {checkedOutOrder.customerPhone}</p>
                  <p>Cashier: {cashier.name}</p>
                  <p>Date: {checkedOutOrder.date.toLocaleString()}</p>
                </div>

                <div className="border-t border-dashed border-border py-2 text-[10px] space-y-1">
                  {checkedOutOrder.items.map((item: any, idx: number) => (
                    <div key={idx} className="flex justify-between">
                      <span>{item.quantity} x {item.product.name}</span>
                      <span>₹{(item.product.price * item.quantity).toFixed(0)}</span>
                    </div>
                  ))}
                </div>

                <div className="border-t border-dashed border-border pt-2 text-[10px] space-y-1 text-right">
                  <p>Subtotal: ₹{(checkedOutOrder.total - checkedOutOrder.tax).toFixed(0)}</p>
                  <p>GST (5%): ₹{checkedOutOrder.tax.toFixed(0)}</p>
                  <p className="font-bold text-xs text-foreground">GRAND TOTAL PAID: ₹{checkedOutOrder.total.toFixed(0)}</p>
                  <p className="text-[9px] text-muted-foreground uppercase pt-1 mt-1 font-bold">Method: {checkedOutOrder.paymentMethod}</p>
                </div>

                <div className="border-t border-dashed border-border pt-3 text-center text-[10px] text-muted-foreground">
                  <p>Thank you for dining at SpiceCraft!</p>
                  <p>Scan the Table QR to review your meal.</p>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

    </div>
  );
}
