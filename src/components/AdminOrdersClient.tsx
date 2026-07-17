"use client";

import { updateOrderStatus } from "@/app/actions/orders";
import { Search, ChevronDown, ChevronUp, MapPin, Phone, Mail, ShoppingBag, Loader2 } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";

interface AdminOrdersClientProps {
  initialOrders: any[];
}

export default function AdminOrdersClient({ initialOrders }: AdminOrdersClientProps) {
  const [orders, setOrders] = useState(initialOrders);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    startTransition(async () => {
      const res = await updateOrderStatus(orderId, nextStatus);
      if (res.success && res.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, status: res.order.status } : o))
        );
      }
    });
  };

  const toggleExpand = (orderId: string) => {
    setExpandedOrderId(expandedOrderId === orderId ? null : orderId);
  };

  // Client-side search and status tab filtering
  const filteredOrders = orders.filter((order) => {
    const matchesTab = activeTab === "all" || order.status === activeTab;
    
    const term = searchQuery.toLowerCase();
    const matchesSearch =
      order.customerName.toLowerCase().includes(term) ||
      order.customerEmail.toLowerCase().includes(term) ||
      order.id.toLowerCase().includes(term);

    return matchesTab && matchesSearch;
  });

  const tabs = [
    { id: "all", label: "All Orders" },
    { id: "PENDING", label: "Pending" },
    { id: "PREPARING", label: "Preparing" },
    { id: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
    { id: "DELIVERED", label: "Delivered" },
    { id: "CANCELLED", label: "Cancelled" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black tracking-tight text-foreground">Order Management</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review, cook, dispatch, and track orders placed by customers in real-time.
        </p>
      </div>

      {/* Tabs and Search Filters Row */}
      <div className="flex flex-col lg:flex-row items-center justify-between gap-4 bg-card border border-border/40 p-4 rounded-3xl shadow-sm">
        {/* Scrollable Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-2 lg:pb-0 pr-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`text-xs font-bold px-4 py-2.5 rounded-xl transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? "bg-primary text-white shadow-md shadow-orange-500/10"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 bg-muted/50 border border-border/40 px-4 py-2 rounded-2xl w-full lg:max-w-xs focus-within:border-primary transition-colors">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            type="text"
            placeholder="Search by customer / order ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-0 outline-none text-xs w-full text-foreground placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {/* Orders List Container */}
      <div className="bg-card border border-border/40 rounded-3xl overflow-hidden shadow-sm">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-sm">No orders matched filters</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                Try typing a different name or picking another status tab.
              </p>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {filteredOrders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              const itemsCount = order.items.reduce((acc: number, i: any) => acc + i.quantity, 0);

              let statusBadgeColor = "bg-slate-500/10 text-slate-600 dark:text-slate-400";
              if (order.status === "DELIVERED") {
                statusBadgeColor = "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400";
              } else if (order.status === "PREPARING") {
                statusBadgeColor = "bg-amber-500/10 text-amber-600 dark:text-amber-400";
              } else if (order.status === "OUT_FOR_DELIVERY") {
                statusBadgeColor = "bg-blue-500/10 text-blue-600 dark:text-blue-400";
              } else if (order.status === "CANCELLED") {
                statusBadgeColor = "bg-red-500/10 text-red-600 dark:text-red-400";
              }

              return (
                <div key={order.id} className="transition-colors hover:bg-muted/[0.02]">
                  {/* Order Overview Header Row */}
                  <div
                    onClick={() => toggleExpand(order.id)}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4 cursor-pointer select-none"
                  >
                    <div className="flex flex-col sm:flex-row gap-4 sm:items-center flex-1">
                      {/* Expanded Toggle */}
                      <button className="hidden sm:block text-muted-foreground hover:text-foreground">
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </button>

                      {/* ID and Date */}
                      <div className="space-y-0.5">
                        <span className="text-xs font-mono font-bold text-foreground">
                          #{order.id.slice(0, 8)}
                        </span>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(order.createdAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>

                      {/* Customer info */}
                      <div className="space-y-0.5">
                        <p className="text-xs font-black text-foreground">{order.customerName}</p>
                        <p className="text-[10px] text-muted-foreground">{order.customerEmail}</p>
                      </div>

                      {/* Items counter */}
                      <div>
                        <span className="text-[10px] font-bold bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                          {itemsCount} {itemsCount === 1 ? "item" : "items"}
                        </span>
                      </div>
                    </div>

                    {/* Right action controls */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 border-border/20 pt-3 sm:pt-0">
                      {/* Price tag */}
                      <span className="text-sm font-black text-foreground">₹{order.total.toFixed(0)}</span>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        {/* Selector */}
                        <select
                          disabled={isPending}
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className="bg-muted/50 border border-border/40 text-[11px] font-bold h-8 px-2 rounded-xl outline-none focus:border-primary text-foreground cursor-pointer"
                        >
                          <option value="PENDING">Pending</option>
                          <option value="PREPARING">Preparing</option>
                          <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                          <option value="DELIVERED">Delivered</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Order Details Row */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-1 border-t border-border/10 bg-muted/10 animate-fade-in grid grid-cols-1 md:grid-cols-3 gap-6">
                      {/* Products List (2/3 width) */}
                      <div className="md:col-span-2 space-y-3">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Items Breakdown</h4>
                        {order.items.map((item: any) => (
                          <div key={item.id} className="flex gap-3 items-center">
                            <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0 border border-border/30">
                              <Image src={item.product.image} alt={item.product.name} fill className="object-cover" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h5 className="font-bold text-xs text-foreground line-clamp-1 leading-snug">{item.product.name}</h5>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                {item.quantity} × ₹{item.price.toFixed(0)}
                              </p>
                            </div>
                            <span className="text-xs font-bold text-foreground">₹{(item.price * item.quantity).toFixed(0)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Customer Contact Card (1/3 width) */}
                      <div className="space-y-4 border-t md:border-t-0 md:border-l border-border/30 pt-4 md:pt-0 md:pl-6 text-xs text-muted-foreground">
                        <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Delivery Details</h4>
                        
                        <div className="space-y-2">
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold text-foreground">{order.customerName}</p>
                              <p className="leading-relaxed mt-0.5">
                                {order.address}, {order.city}, {order.zipCode}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span>{order.customerPhone}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span className="truncate">{order.customerEmail}</span>
                          </div>
                        </div>

                        <div className="border-t border-border/20 pt-3 text-[10px]">
                          <span className="font-bold uppercase tracking-wider text-foreground">Payment Method:</span>
                          <span className="ml-1.5 font-semibold text-muted-foreground uppercase">{order.paymentMethod}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
