"use client";

import { useState } from "react";
import { BarChart3, FileText, Download, CheckCircle, Clock, ShoppingCart, DollarSign, Loader2 } from "lucide-react";

interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  address: string;
  paymentMethod: string;
  status: string;
  total: number;
  createdAt: Date;
}

interface ReportsClientProps {
  orders: Order[];
  manager: {
    name: string;
  };
}

export default function ReportsClient({ orders, manager }: ReportsClientProps) {
  const [loading, setLoading] = useState(false);

  // Calculate Metrics
  const totalSales = orders.reduce((sum, o) => (o.status === "DELIVERED" ? sum + o.total : sum), 0);
  const totalOrdersCount = orders.length;
  const avgOrderValue = totalOrdersCount > 0 ? totalSales / orders.filter(o => o.status === "DELIVERED").length || 1 : 0;

  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const activeCooking = orders.filter((o) => o.status === "PREPARING").length;
  const readyCount = orders.filter((o) => o.status === "READY").length;
  const deliveredCount = orders.filter((o) => o.status === "DELIVERED").length;
  const cancelledCount = orders.filter((o) => o.status === "CANCELLED").length;

  const exportCSV = () => {
    setLoading(true);
    try {
      const headers = ["Order ID", "Date", "Customer Name", "Customer Email", "Address", "Payment Method", "Status", "Grand Total (₹)"];
      const rows = orders.map((o) => [
        o.id,
        new Date(o.createdAt).toLocaleString(),
        o.customerName,
        o.customerEmail,
        o.address.replace(/,/g, " "),
        o.paymentMethod,
        o.status,
        o.total,
      ]);

      const csvContent = [headers, ...rows]
        .map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(","))
        .join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `spicecraft-sales-report-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const exportExcel = () => {
    setLoading(true);
    try {
      const headers = ["Order ID", "Date", "Customer Name", "Customer Email", "Address", "Payment Method", "Status", "Grand Total (₹)"];
      const rows = orders.map((o) => [
        o.id,
        new Date(o.createdAt).toLocaleString(),
        o.customerName,
        o.customerEmail,
        o.address.replace(/\t/g, " "),
        o.paymentMethod,
        o.status,
        o.total,
      ]);

      const tsvContent = [headers, ...rows]
        .map((e) => e.map((val) => String(val)).join("\t"))
        .join("\n");

      const blob = new Blob([tsvContent], { type: "application/vnd.ms-excel;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `spicecraft-sales-report-${new Date().toISOString().slice(0, 10)}.xls`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const exportJSON = () => {
    setLoading(true);
    try {
      const blob = new Blob([JSON.stringify(orders, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `spicecraft-sales-report-${new Date().toISOString().slice(0, 10)}.json`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="bg-card border border-border/40 p-6 rounded-3xl flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Management Reports & Analytics</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Manager Desk: <strong className="text-foreground">{manager.name}</strong></p>
          </div>
        </div>

        <button
          onClick={() => {
            window.print();
          }}
          className="flex items-center gap-1.5 text-xs font-bold text-primary border border-primary/20 bg-orange-500/5 hover:bg-primary hover:text-white px-4 py-2.5 rounded-xl transition-all"
        >
          <FileText className="w-4 h-4" /> Print Overview
        </button>
      </div>

      {/* KPI Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-emerald-500/10 text-emerald-600 rounded-xl flex items-center justify-center"><DollarSign className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Total Delivered Sales</p>
            <p className="text-xl font-black text-foreground mt-1">₹{totalSales.toFixed(0)}</p>
          </div>
        </div>

        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center"><ShoppingCart className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Total Orders Logged</p>
            <p className="text-xl font-black text-foreground mt-1">{totalOrdersCount}</p>
          </div>
        </div>

        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-amber-500/10 text-amber-600 rounded-xl flex items-center justify-center"><CheckCircle className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Average Order Ticket</p>
            <p className="text-xl font-black text-foreground mt-1">₹{avgOrderValue.toFixed(0)}</p>
          </div>
        </div>

        <div className="bg-card border border-border/40 p-6 rounded-3xl shadow-sm flex items-center gap-4">
          <div className="w-10 h-10 bg-blue-500/10 text-blue-600 rounded-xl flex items-center justify-center"><Clock className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Pending / Cooking</p>
            <p className="text-xl font-black text-foreground mt-1">{pendingCount + activeCooking}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Export triggers panel */}
        <div className="lg:col-span-1 bg-card border border-border/40 p-6 rounded-3xl shadow-sm space-y-6">
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3">
            Download Raw Datasets
          </h3>
          <p className="text-xs text-muted-foreground">Select one of the file types below to export the transaction table registers.</p>

          <div className="flex flex-col gap-3 pt-2">
            <button
              onClick={exportCSV}
              disabled={loading}
              className="flex w-full items-center justify-between px-4 py-3 rounded-2xl bg-muted/50 hover:bg-primary hover:text-white border border-border/40 transition-all text-left text-xs font-bold text-foreground"
            >
              <span className="flex items-center gap-2"><Download className="w-4 h-4" /> Comma-Separated Values (CSV)</span>
              <span className="text-[9px] font-extrabold uppercase bg-muted/60 text-muted-foreground px-2 py-0.5 rounded group-hover:bg-primary-hover">.csv</span>
            </button>

            <button
              onClick={exportExcel}
              disabled={loading}
              className="flex w-full items-center justify-between px-4 py-3 rounded-2xl bg-muted/50 hover:bg-primary hover:text-white border border-border/40 transition-all text-left text-xs font-bold text-foreground"
            >
              <span className="flex items-center gap-2"><Download className="w-4 h-4" /> Microsoft Excel Spreadsheet</span>
              <span className="text-[9px] font-extrabold uppercase bg-muted/60 text-muted-foreground px-2 py-0.5 rounded">.xls</span>
            </button>

            <button
              onClick={exportJSON}
              disabled={loading}
              className="flex w-full items-center justify-between px-4 py-3 rounded-2xl bg-muted/50 hover:bg-primary hover:text-white border border-border/40 transition-all text-left text-xs font-bold text-foreground"
            >
              <span className="flex items-center gap-2"><Download className="w-4 h-4" /> Structured JSON Document</span>
              <span className="text-[9px] font-extrabold uppercase bg-muted/60 text-muted-foreground px-2 py-0.5 rounded">.json</span>
            </button>
          </div>
        </div>

        {/* Sales status breakdowns */}
        <div className="lg:col-span-2 bg-card border border-border/40 p-6 rounded-3xl shadow-sm space-y-6">
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3">
            Order Status Volume Distribution
          </h3>

          <div className="space-y-4 pt-2">
            {[
              { label: "Delivered Orders", count: deliveredCount, color: "bg-emerald-500" },
              { label: "Pending/Accepted", count: pendingCount, color: "bg-orange-500" },
              { label: "Cooking in Kitchen", count: activeCooking, color: "bg-amber-500" },
              { label: "Ready for Pickup", count: readyCount, color: "bg-blue-500" },
              { label: "Cancelled Log", count: cancelledCount, color: "bg-red-500" },
            ].map((bar, idx) => {
              const percentage = totalOrdersCount > 0 ? (bar.count / totalOrdersCount) * 100 : 0;
              return (
                <div key={idx} className="space-y-1.5 text-xs">
                  <div className="flex justify-between font-semibold">
                    <span className="text-muted-foreground">{bar.label}</span>
                    <span className="text-foreground">{bar.count} order(s) ({percentage.toFixed(0)}%)</span>
                  </div>
                  <div className="w-full bg-border rounded-full h-2 overflow-hidden">
                    <div className={`${bar.color} h-full rounded-full transition-all duration-700`} style={{ width: `${percentage}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

    </div>
  );
}
