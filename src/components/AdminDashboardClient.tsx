"use client";

import { useState } from "react";
import { IndianRupee, ShoppingBag, TrendingUp, Users, ArrowUpRight, ArrowDownRight } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

interface StatItem {
  date: string;
  revenue: number;
  orders: number;
}

interface CategoryItem {
  name: string;
  value: number;
  count: number;
}

interface PopularItem {
  name: string;
  category: string;
  count: number;
  revenue: number;
  image: string;
}

interface AdminDashboardClientProps {
  stats: {
    kpis: {
      totalRevenue: number;
      totalOrders: number;
      averageOrderValue: number;
      activeCustomers: number;
    };
    charts: {
      trend: StatItem[];
      category: CategoryItem[];
      popular: PopularItem[];
    };
  };
  recentOrders: any[];
}

export default function AdminDashboardClient({ stats, recentOrders }: AdminDashboardClientProps) {
  const { kpis, charts } = stats;
  const [hoveredTrendIndex, setHoveredTrendIndex] = useState<number | null>(null);

  // SVG Chart Dimensions
  const chartWidth = 600;
  const chartHeight = 250;
  const chartPadding = { top: 30, right: 20, bottom: 40, left: 60 };

  // Calculate scales for Trend line chart
  const maxRevenue = charts.trend.length > 0
    ? Math.max(...charts.trend.map((t) => t.revenue), 10)
    : 10;
  
  // Y-axis ticks
  const yTicks = 4;
  const yTickValues = Array.from({ length: yTicks + 1 }, (_, i) => (maxRevenue / yTicks) * i);

  const getCoordinates = (index: number, value: number) => {
    if (charts.trend.length <= 1) return { x: 0, y: 0 };
    const x = chartPadding.left + (index / (charts.trend.length - 1)) * (chartWidth - chartPadding.left - chartPadding.right);
    const y = chartHeight - chartPadding.bottom - (value / maxRevenue) * (chartHeight - chartPadding.top - chartPadding.bottom);
    return { x, y };
  };

  // Generate SVG Path for Line and Area
  let linePath = "";
  let areaPath = "";

  if (charts.trend.length > 0) {
    const points = charts.trend.map((t, idx) => getCoordinates(idx, t.revenue));
    
    // Line Path
    linePath = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(" ");
    
    // Area Path (Close the shape to the bottom of chart)
    const startX = points[0].x;
    const startY = chartHeight - chartPadding.bottom;
    const endX = points[points.length - 1].x;
    const endY = chartHeight - chartPadding.bottom;
    areaPath = `${linePath} L ${endX} ${endY} L ${startX} ${startY} Z`;
  }

  // Calculate scales for Category Horizontal Bar Chart
  const maxCategorySales = charts.category.length > 0
    ? Math.max(...charts.category.map((c) => c.value), 10)
    : 10;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-black tracking-tight text-foreground">Operational Overview</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor your restaurant's sales performance, orders, and popular catalog menu items.
        </p>
      </div>

      {/* 1. KPIs Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Revenue */}
        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Revenue</span>
            <p className="text-2xl font-black text-foreground">₹{kpis.totalRevenue.toLocaleString()}</p>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+14.2% vs last week</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <IndianRupee className="w-6 h-6" />
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Orders</span>
            <p className="text-2xl font-black text-foreground">{kpis.totalOrders}</p>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+8.4% vs last week</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>

        {/* Average Order Value */}
        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Average Ticket</span>
            <p className="text-2xl font-black text-foreground">₹{kpis.averageOrderValue.toFixed(0)}</p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground font-bold mt-1">
              <span>Stable relative to month avg</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Active Customers */}
        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Active Customers</span>
            <p className="text-2xl font-black text-foreground">{kpis.activeCustomers}</p>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-bold mt-1">
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>+18.7% new accounts</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 2. Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Trend line chart (2/3 width) */}
        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground">Sales Trend (Last 7 Days)</h3>
            {hoveredTrendIndex !== null && charts.trend[hoveredTrendIndex] && (
              <span className="bg-primary/10 text-primary text-xs font-extrabold px-3 py-1 rounded-full">
                {charts.trend[hoveredTrendIndex].date}: ₹{charts.trend[hoveredTrendIndex].revenue.toFixed(0)} ({charts.trend[hoveredTrendIndex].orders} orders)
              </span>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-auto text-muted-foreground font-semibold text-[10px]"
            >
              {/* Gradients */}
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid lines & Y-axis labels */}
              {yTickValues.map((val, idx) => {
                const y = chartHeight - chartPadding.bottom - (val / maxRevenue) * (chartHeight - chartPadding.top - chartPadding.bottom);
                return (
                  <g key={idx} className="opacity-40">
                    <line
                      x1={chartPadding.left}
                      y1={y}
                      x2={chartWidth - chartPadding.right}
                      y2={y}
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                    />
                    <text x={chartPadding.left - 10} y={y + 3} textAnchor="end">
                      ₹{val.toFixed(0)}
                    </text>
                  </g>
                );
              })}

              {charts.trend.length > 0 && (
                <>
                  {/* Fill Area underneath */}
                  <path d={areaPath} fill="url(#areaGrad)" />

                  {/* Polyline Line */}
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#f97316"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Marker Circles */}
                  {charts.trend.map((t, idx) => {
                    const { x, y } = getCoordinates(idx, t.revenue);
                    const isHovered = hoveredTrendIndex === idx;
                    return (
                      <circle
                        key={idx}
                        cx={x}
                        cy={y}
                        r={isHovered ? 6 : 4}
                        fill={isHovered ? "#ea580c" : "#f97316"}
                        stroke="#ffffff"
                        strokeWidth={isHovered ? 2.5 : 1.5}
                        className="cursor-pointer transition-all duration-150"
                        onMouseEnter={() => setHoveredTrendIndex(idx)}
                        onMouseLeave={() => setHoveredTrendIndex(null)}
                      />
                    );
                  })}
                </>
              )}

              {/* X-Axis labels */}
              {charts.trend.map((t, idx) => {
                const x = chartPadding.left + (idx / (charts.trend.length - 1)) * (chartWidth - chartPadding.left - chartPadding.right);
                return (
                  <text
                    key={idx}
                    x={x}
                    y={chartHeight - chartPadding.bottom + 18}
                    textAnchor="middle"
                    className="opacity-70 font-semibold"
                  >
                    {t.date}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Category Breakdown (1/3 width) */}
        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground">Category Distribution</h3>
          
          <div className="space-y-4 pt-2">
            {charts.category.length === 0 ? (
              <div className="text-center py-12 text-xs text-muted-foreground">
                No menu items ordered yet.
              </div>
            ) : (
              charts.category.map((cat, idx) => {
                const percentage = maxCategorySales > 0 ? (cat.value / maxCategorySales) * 100 : 0;
                return (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs font-bold">
                      <span className="text-foreground">{cat.name}</span>
                      <span className="text-muted-foreground">
                        ₹{cat.value.toFixed(0)} ({cat.count} sold)
                      </span>
                    </div>
                    {/* Horizontal Bar */}
                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 3. Operational Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Orders Table (2/3 width) */}
        <div className="bg-card border border-border/40 rounded-3xl p-6 shadow-sm lg:col-span-2 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground">Recent Orders</h3>
            <Link
              href="/admin/orders"
              className="text-xs font-extrabold text-primary hover:underline"
            >
              Manage All Orders →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border/40 text-muted-foreground font-extrabold uppercase tracking-wider">
                  <th className="pb-3">Order ID</th>
                  <th className="pb-3">Customer</th>
                  <th className="pb-3">Items Count</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/20">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      No orders placed yet.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => {
                    const qty = order.items.reduce((acc: number, i: any) => acc + i.quantity, 0);
                    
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
                      <tr key={order.id} className="hover:bg-muted/10">
                        <td className="py-3 font-mono font-semibold text-foreground">
                          {order.id.slice(0, 8)}...
                        </td>
                        <td className="py-3">
                          <p className="font-bold text-foreground">{order.customerName}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{order.customerEmail}</p>
                        </td>
                        <td className="py-3 font-semibold text-muted-foreground">
                          {qty} {qty === 1 ? "item" : "items"}
                        </td>
                        <td className="py-3">
                          <span className={`inline-block text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${statusBadgeColor}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="py-3 text-right font-bold text-foreground">
                          ₹{order.total.toFixed(0)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Performing gourmet Items (1/3 width) */}
        <div className="bg-card border border-border/40 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3">Top Selling Dishes</h3>
          <div className="space-y-4">
            {charts.popular.length === 0 ? (
              <div className="text-center py-12 text-xs text-muted-foreground">
                No orders compiled yet.
              </div>
            ) : (
              charts.popular.map((item, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className="relative w-10 h-10 rounded-xl overflow-hidden bg-muted shrink-0 border border-border/40">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-foreground line-clamp-1 leading-snug">{item.name}</h4>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-0.5">{item.category}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-black text-foreground">{item.count} sold</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">₹{item.revenue.toFixed(0)}</p>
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
