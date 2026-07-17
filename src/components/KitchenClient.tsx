"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatus } from "@/app/actions/orders";
import { CookingPot, Check, AlertTriangle, Clock, Play, CheckSquare, RefreshCw } from "lucide-react";

interface OrderItem {
  id: string;
  quantity: number;
  price: number;
  product: {
    name: string;
    prepTime: number;
  };
}

interface Order {
  id: string;
  customerName: string;
  status: string;
  createdAt: Date;
  deliveryInstructions: string | null;
  tableNumber: number | null;
  items: OrderItem[];
}

interface KitchenClientProps {
  orders: Order[];
  staff: {
    name: string;
    email: string;
  };
}

export default function KitchenClient({ orders: initialOrders, staff }: KitchenClientProps) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [isPending, startTransition] = useTransition();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Checkbox state for cooked items checklist
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  // Keep current time ticking for timer accuracy
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleStatusChange = (orderId: string, status: string) => {
    startTransition(async () => {
      const res = await updateOrderStatus(orderId, status);
      if (res.success && res.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? (res.order as any) : o))
        );
        router.refresh();
      }
    });
  };

  const getElapsedTime = (createdAt: Date) => {
    const created = new Date(createdAt);
    const diffMs = currentTime.getTime() - created.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffSecs = Math.floor((diffMs % 60000) / 1000);
    return `${diffMins}m ${diffSecs.toString().padStart(2, "0")}s`;
  };

  const getPriorityInfo = (order: Order) => {
    const created = new Date(order.createdAt);
    const diffMins = Math.floor((currentTime.getTime() - created.getTime()) / 60000);
    
    // Priority is high if order has been pending/preparing for more than 12 minutes
    const maxItemPrepTime = order.items.reduce((max, it) => (it.product?.prepTime > max ? it.product.prepTime : max), 15);
    const limit = maxItemPrepTime;

    if (diffMins >= limit) {
      return { label: "CRITICAL (LATE)", color: "text-red-500 bg-red-500/10 border-red-500/20 animate-pulse" };
    }
    if (diffMins >= limit / 2) {
      return { label: "RUSH ORDER", color: "text-orange-500 bg-orange-500/10 border-orange-500/20" };
    }
    return { label: "NORMAL", color: "text-slate-500 bg-slate-500/10 border-slate-500/20" };
  };

  const toggleCheckItem = (itemId: string) => {
    setCheckedItems((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  // Group orders by columns
  const incoming = orders.filter((o) => o.status === "PENDING");
  const preparing = orders.filter((o) => o.status === "PREPARING");
  const ready = orders.filter((o) => o.status === "READY");

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      
      {/* KDS Header */}
      <div className="bg-card border border-border/40 p-6 rounded-3xl flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-orange-500/10 rounded-2xl flex items-center justify-center text-primary">
            <CookingPot className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Kitchen Display System (KDS)</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Staff Chef: <strong className="text-foreground">{staff.name}</strong></p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => router.refresh()}
            className="p-2 border border-border rounded-xl hover:bg-muted text-muted-foreground transition-colors"
            title="Refresh Orders"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          
          <button
            onClick={() => {
              localStorage.removeItem("spicecraft_admin_logged_in");
              document.cookie = "spicecraft_session=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
              router.push("/login");
            }}
            className="text-xs font-bold text-destructive hover:underline uppercase tracking-wider"
          >
            Exit KDS
          </button>
        </div>
      </div>

      {/* KDS Columns Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Column 1: Incoming Orders */}
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-border/40 pb-2">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              Incoming Orders <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-foreground">{incoming.length}</span>
            </h3>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-[70vh] pr-1">
            {incoming.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-10 bg-card rounded-2xl border border-dashed border-border/40">No incoming orders.</p>
            ) : (
              incoming.map((order) => {
                const priority = getPriorityInfo(order);
                return (
                  <div key={order.id} className="bg-card border border-border/40 p-5 rounded-2xl space-y-4 shadow-sm animate-scale-up">
                    <div className="flex justify-between items-start text-xs border-b border-border/40 pb-2.5">
                      <div>
                        <span className="font-extrabold text-slate-800 dark:text-slate-100">
                          {order.tableNumber ? `Table ${order.tableNumber}` : "Walk-in / Delivery"}
                        </span>
                        <p className="text-[10px] text-muted-foreground mt-0.5">ID: #{order.id.slice(0, 8).toUpperCase()}</p>
                      </div>
                      <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 border rounded-md ${priority.color}`}>
                        {priority.label}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {order.items.map((it) => (
                        <div key={it.id} className="flex justify-between text-xs font-semibold">
                          <span className="text-foreground">{it.quantity} × {it.product.name}</span>
                          <span className="text-muted-foreground text-[10px]">{it.product.prepTime} mins</span>
                        </div>
                      ))}
                    </div>

                    {order.deliveryInstructions && (
                      <div className="p-2 bg-orange-500/5 border border-orange-500/10 rounded-xl text-[10px] text-orange-600 font-medium">
                        Chef Note: "{order.deliveryInstructions}"
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-border/40">
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span>Elapsed: {getElapsedTime(order.createdAt)}</span>
                      </div>
                      
                      <button
                        onClick={() => handleStatusChange(order.id, "PREPARING")}
                        className="flex items-center gap-1 bg-primary hover:bg-primary-hover text-white text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded-lg shadow-sm"
                      >
                        <Play className="w-3 h-3 fill-current" /> Cook Order
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Column 2: Preparing (Active Cooking) */}
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-border/40 pb-2">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              Preparing <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-foreground">{preparing.length}</span>
            </h3>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-[70vh] pr-1">
            {preparing.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-10 bg-card rounded-2xl border border-dashed border-border/40">No active cooking.</p>
            ) : (
              preparing.map((order) => {
                const priority = getPriorityInfo(order);
                return (
                  <div key={order.id} className="bg-card border border-primary/20 p-5 rounded-2xl space-y-4 shadow-sm bg-orange-500/[0.01] animate-scale-up">
                    <div className="flex justify-between items-start text-xs border-b border-border/40 pb-2.5">
                      <div>
                        <span className="font-extrabold text-slate-800 dark:text-slate-100">
                          {order.tableNumber ? `Table ${order.tableNumber}` : "Walk-in / Delivery"}
                        </span>
                        <p className="text-[10px] text-muted-foreground mt-0.5">ID: #{order.id.slice(0, 8).toUpperCase()}</p>
                      </div>
                      <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 border rounded-md ${priority.color}`}>
                        {priority.label}
                      </span>
                    </div>

                    {/* Interactive Ingredients/Items Checklist */}
                    <div className="space-y-2.5">
                      <p className="text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground">Kitchen Checklist:</p>
                      {order.items.map((it) => {
                        const isChecked = checkedItems[it.id] || false;
                        return (
                          <div
                            key={it.id}
                            onClick={() => toggleCheckItem(it.id)}
                            className="flex justify-between items-center text-xs font-semibold cursor-pointer select-none group"
                          >
                            <span className={`flex items-center gap-2 transition-colors ${
                              isChecked ? "line-through text-muted-foreground/60" : "text-foreground group-hover:text-primary"
                            }`}>
                              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
                                isChecked ? "border-emerald-500 bg-emerald-500 text-white" : "border-border"
                              }`}>
                                {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                              </div>
                              {it.quantity} × {it.product.name}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {order.deliveryInstructions && (
                      <div className="p-2 bg-orange-500/5 border border-orange-500/10 rounded-xl text-[10px] text-orange-600 font-medium">
                        Chef Note: "{order.deliveryInstructions}"
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-border/40">
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-muted-foreground">
                        <Clock className="w-3.5 h-3.5 text-primary animate-pulse" />
                        <span>Cooking: {getElapsedTime(order.createdAt)}</span>
                      </div>
                      
                      <button
                        onClick={() => handleStatusChange(order.id, "READY")}
                        className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider py-1.5 px-3 rounded-lg shadow-sm"
                      >
                        <Check className="w-3 h-3 stroke-[3]" /> Set Ready
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Column 3: Ready for Pickup (Completed in Kitchen) */}
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-border/40 pb-2">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
              Ready for Pickup <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-foreground">{ready.length}</span>
            </h3>
          </div>

          <div className="space-y-4 overflow-y-auto max-h-[70vh] pr-1">
            {ready.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-10 bg-card rounded-2xl border border-dashed border-border/40">No orders ready.</p>
            ) : (
              ready.map((order) => (
                <div key={order.id} className="bg-card border border-emerald-500/20 p-5 rounded-2xl space-y-4 shadow-sm bg-emerald-500/[0.01] animate-scale-up">
                  <div className="flex justify-between items-center text-xs border-b border-border/40 pb-2.5">
                    <div>
                      <span className="font-extrabold text-foreground">
                        {order.tableNumber ? `Table ${order.tableNumber}` : "Walk-in / Delivery"}
                      </span>
                      <p className="text-[10px] text-muted-foreground mt-0.5">ID: #{order.id.slice(0, 8).toUpperCase()}</p>
                    </div>
                    <span className="bg-emerald-500/10 text-emerald-600 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-emerald-500/10">
                      READY
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-muted-foreground">
                    {order.items.map((it) => (
                      <p key={it.id} className="font-medium">
                        ✓ {it.quantity} × {it.product.name}
                      </p>
                    ))}
                  </div>

                  <div className="text-[10px] text-muted-foreground flex items-center justify-between border-t border-border/40 pt-2.5">
                    <span>Awaiting rider pickup</span>
                    <button
                      onClick={() => handleStatusChange(order.id, "DELIVERED")}
                      className="text-[10px] font-bold text-primary hover:underline"
                    >
                      Instant Serve (Table/POS)
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
