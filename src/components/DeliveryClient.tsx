"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { claimOrder, updateDeliveryStatus } from "@/app/actions/delivery";
import { Truck, MapPin, Navigation, CheckCircle, Package, ArrowRight, Loader2, Compass, Play } from "lucide-react";

interface OrderItem {
  id: string;
  quantity: number;
  product: {
    name: string;
  };
}

interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  zipCode: string;
  status: string;
  total: number;
  createdAt: Date;
  deliveryInstructions: string | null;
  items: OrderItem[];
}

interface DeliveryClientProps {
  assigned: Order[];
  unassigned: Order[];
  rider: {
    id: string;
    name: string;
    email: string;
  };
}

export default function DeliveryClient({ assigned, unassigned, rider }: DeliveryClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Location Simulation State
  const [simulatedProgress, setSimulatedProgress] = useState<Record<string, number>>({});
  const [simulatingRiders, setSimulatingRiders] = useState<Record<string, boolean>>({});

  const handleClaim = (orderId: string) => {
    startTransition(async () => {
      const res = await claimOrder(orderId);
      if (res.success) {
        router.refresh();
      } else {
        alert(res.error || "Failed to claim order");
      }
    });
  };

  const handleStatusChange = (orderId: string, status: string) => {
    startTransition(async () => {
      const res = await updateDeliveryStatus(orderId, status);
      if (res.success) {
        router.refresh();
      } else {
        alert(res.error || "Failed to update status");
      }
    });
  };

  const startLocationSimulation = (orderId: string) => {
    setSimulatingRiders((prev) => ({ ...prev, [orderId]: true }));
    setSimulatedProgress((prev) => ({ ...prev, [orderId]: 0 }));

    const interval = setInterval(() => {
      setSimulatedProgress((prev) => {
        const curr = prev[orderId] ?? 0;
        if (curr >= 100) {
          clearInterval(interval);
          setSimulatingRiders((p) => ({ ...p, [orderId]: false }));
          return { ...prev, [orderId]: 100 };
        }
        return { ...prev, [orderId]: curr + 10 };
      });
    }, 1200);
  };

  const activeOrders = assigned.filter((o) => o.status !== "DELIVERED");
  const completedOrders = assigned.filter((o) => o.status === "DELIVERED");

  return (
    <div className="max-w-6xl mx-auto space-y-8 py-6">
      
      {/* Rider Info Header */}
      <div className="bg-card border border-border/40 p-6 rounded-3xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Delivery Partner Portal</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Logged in: <strong className="text-foreground">{rider.name}</strong> ({rider.email})</p>
          </div>
        </div>

        <button
          onClick={() => {
            localStorage.removeItem("spicecraft_admin_logged_in");
            document.cookie = "spicecraft_session=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
            router.push("/login");
          }}
          className="text-xs font-bold text-destructive hover:underline uppercase tracking-wider self-end md:self-center"
        >
          Sign Out Portal
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left column: Claimed Active Orders */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm space-y-4">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 flex items-center gap-2">
              <Compass className="w-4.5 h-4.5 text-primary" /> Active Claimed Deliveries
            </h3>

            {activeOrders.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                You have no active claimed deliveries. Claim one from the right panel!
              </p>
            ) : (
              <div className="space-y-6">
                {activeOrders.map((order) => {
                  const progress = simulatedProgress[order.id] ?? 0;
                  const isSimulating = simulatingRiders[order.id];

                  return (
                    <div key={order.id} className="p-5 border border-border/50 rounded-2xl space-y-4 bg-muted/10">
                      <div className="flex justify-between items-start text-xs border-b border-border/40 pb-3">
                        <div>
                          <p className="font-bold text-foreground">Order ID: #{order.id.slice(0, 8).toUpperCase()}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">Placed: {new Date(order.createdAt).toLocaleTimeString()}</p>
                        </div>
                        <span className="bg-primary/10 text-primary text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider animate-pulse">
                          {order.status.replace(/_/g, " ")}
                        </span>
                      </div>

                      {/* Customer Address Details */}
                      <div className="space-y-1.5 text-xs text-muted-foreground">
                        <p><strong className="text-foreground">Customer:</strong> {order.customerName}</p>
                        <p><strong className="text-foreground">Phone:</strong> {order.customerPhone}</p>
                        <p className="flex items-start gap-1">
                          <MapPin className="w-4 h-4 text-primary shrink-0" />
                          <span>{order.address}, {order.city} - {order.zipCode}</span>
                        </p>
                        {order.deliveryInstructions && (
                          <p className="text-[10px] text-orange-600 font-medium">Instructions: "{order.deliveryInstructions}"</p>
                        )}
                      </div>

                      {/* Items */}
                      <div className="bg-background border border-border rounded-xl p-3 text-xs space-y-1">
                        <p className="font-bold text-[10px] uppercase text-muted-foreground mb-1">Items Checklist:</p>
                        {order.items.map((it) => (
                          <div key={it.id} className="flex justify-between text-muted-foreground">
                            <span>{it.quantity} × {it.product.name}</span>
                          </div>
                        ))}
                      </div>

                      {/* Map Navigation Link */}
                      <div className="flex flex-wrap gap-3 items-center justify-between">
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.address + ", " + order.city)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-primary text-xs font-bold hover:underline"
                        >
                          <Navigation className="w-4 h-4 text-primary fill-primary/10" /> Open in Google Maps
                        </a>

                        {/* Location simulator */}
                        <div className="flex items-center gap-2">
                          {isSimulating ? (
                            <div className="text-[10px] text-emerald-500 font-bold flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" /> Live Simulating: {progress}%
                            </div>
                          ) : progress === 100 ? (
                            <span className="text-[10px] text-emerald-600 font-bold">Rider arrived at destination!</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => startLocationSimulation(order.id)}
                              className="text-[10px] font-extrabold uppercase bg-emerald-500/10 hover:bg-emerald-500 hover:text-white text-emerald-600 border border-emerald-500/20 py-1.5 px-3 rounded-lg transition-all flex items-center gap-1"
                            >
                              <Play className="w-3 h-3 fill-current" /> Start GPS Simulation
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Progress Line */}
                      {progress > 0 && (
                        <div className="w-full bg-border rounded-full h-1.5 overflow-hidden">
                          <div className="bg-emerald-500 h-full transition-all duration-500" style={{ width: `${progress}%` }} />
                        </div>
                      )}

                      {/* Action status changes */}
                      <div className="flex justify-end gap-3 pt-2 border-t border-border/40">
                        {order.status === "READY" && (
                          <button
                            onClick={() => handleStatusChange(order.id, "OUT_FOR_DELIVERY")}
                            className="bg-primary hover:bg-primary-hover text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all shadow-md shadow-orange-500/10"
                          >
                            Mark: Out for Delivery
                          </button>
                        )}
                        {order.status === "OUT_FOR_DELIVERY" && (
                          <button
                            onClick={() => handleStatusChange(order.id, "DELIVERED")}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all shadow-md"
                          >
                            Mark: Successfully Delivered
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* History of Completed Orders */}
          <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 flex items-center gap-2">
              <CheckCircle className="w-4.5 h-4.5 text-primary" /> Completed Orders Log
            </h3>
            
            {completedOrders.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">No completed deliveries logged yet.</p>
            ) : (
              <div className="space-y-3 pt-3">
                {completedOrders.map((order) => (
                  <div key={order.id} className="flex justify-between items-center text-xs p-3 border border-border/40 rounded-xl">
                    <div>
                      <p className="font-bold text-foreground">Order ID: #{order.id.slice(0, 8).toUpperCase()}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{order.address}, {order.city}</p>
                    </div>
                    <span className="font-bold text-emerald-600 bg-emerald-500/5 px-2.5 py-1 rounded-md">
                      Delivered (₹{order.total})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Claim Ready Orders */}
        <div className="space-y-6">
          <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm space-y-4">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 flex items-center gap-2">
              <Package className="w-4.5 h-4.5 text-primary" /> Unassigned Ready Orders
            </h3>

            {unassigned.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                No orders are currently waiting in the kitchen. Checking for updates...
              </p>
            ) : (
              <div className="space-y-4 pt-2 animate-scale-up">
                {unassigned.map((order) => (
                  <div key={order.id} className="p-4 border border-border rounded-2xl bg-muted/5 space-y-3">
                    <div className="flex justify-between items-center text-[11px] font-bold">
                      <span>ID: #{order.id.slice(0, 8).toUpperCase()}</span>
                      <span className="text-primary font-bold">₹{order.total}</span>
                    </div>
                    
                    <div className="text-[11px] text-muted-foreground leading-normal space-y-1">
                      <p><strong className="text-foreground">Destination:</strong> {order.address}, {order.city}</p>
                      <p><strong className="text-foreground">Prep items:</strong> {order.items.length} items</p>
                    </div>

                    <button
                      onClick={() => handleClaim(order.id)}
                      className="w-full flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-[10px] font-bold uppercase tracking-wider h-9 rounded-xl transition-all shadow-sm"
                    >
                      Accept Delivery Route <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
