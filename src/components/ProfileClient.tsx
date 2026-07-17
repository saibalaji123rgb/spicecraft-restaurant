"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { updateProfile } from "@/app/actions/customer";
import {
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
} from "@/app/actions/authActions";
import {
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Heart,
  ShoppingBag,
  Plus,
  Trash2,
  Edit2,
  Check,
  Star,
  FileText,
  Lock,
  Loader2,
  Eye,
  AlertCircle,
} from "lucide-react";

interface AddressType {
  id: string;
  label: string;
  street: string;
  city: string;
  zipCode: string;
  isDefault: boolean;
}

interface OrderType {
  id: string;
  createdAt: Date;
  status: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string | null;
  items: any[];
}

interface ProductType {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  rating: number;
  prepTime: number;
  dietary: string;
}

interface ProfileClientProps {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    emailVerified: boolean;
  };
  initialAddresses: AddressType[];
  orders: OrderType[];
  favorites: ProductType[];
  wishlist: ProductType[];
}

export default function ProfileClient({
  user,
  initialAddresses,
  orders,
  favorites,
  wishlist,
}: ProfileClientProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const [activeTab, setActiveTab] = useState<"profile" | "orders" | "wishlist">("profile");

  // Profile Form States
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone || "");
  const [newPassword, setNewPassword] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profilePending, startProfileTransition] = useTransition();

  // Address Form States
  const [addresses, setAddresses] = useState<AddressType[]>(initialAddresses);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressLabel, setAddressLabel] = useState("Home");
  const [addressStreet, setAddressStreet] = useState("");
  const [addressCity, setAddressCity] = useState("");
  const [addressZip, setAddressZip] = useState("");
  const [addressDefault, setAddressDefault] = useState(false);
  const [addressPending, startAddressTransition] = useTransition();

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess("");
    setProfileError("");

    startProfileTransition(async () => {
      const res = await updateProfile({
        name,
        phone,
        newPassword: newPassword.trim() ? newPassword : undefined,
      });
      if (res.success) {
        setProfileSuccess("Profile settings updated successfully!");
        setNewPassword("");
        router.refresh();
      } else {
        setProfileError(res.error || "Failed to update profile settings.");
      }
    });
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressStreet.trim() || !addressCity.trim() || !addressZip.trim()) return;

    startAddressTransition(async () => {
      if (editingAddressId) {
        const res = await updateAddress(editingAddressId, {
          label: addressLabel,
          street: addressStreet,
          city: addressCity,
          zipCode: addressZip,
          isDefault: addressDefault,
        });
        if (res.success && res.address) {
          setAddresses((prev) =>
            prev.map((addr) =>
              addr.id === editingAddressId ? (res.address as AddressType) : addr
            )
          );
          if (addressDefault) {
            setAddresses((prev) =>
              prev.map((addr) =>
                addr.id !== editingAddressId ? { ...addr, isDefault: false } : addr
              )
            );
          }
          resetAddressForm();
        }
      } else {
        const res = await addAddress({
          label: addressLabel,
          street: addressStreet,
          city: addressCity,
          zipCode: addressZip,
          isDefault: addressDefault,
        });
        if (res.success && res.address) {
          setAddresses((prev) => [res.address as AddressType, ...prev]);
          if (addressDefault || addresses.length === 0) {
            setAddresses((prev) =>
              prev.map((addr) =>
                addr.id !== res.address?.id ? { ...addr, isDefault: false } : addr
              )
            );
          }
          resetAddressForm();
        }
      }
      router.refresh();
    });
  };

  const handleEditAddress = (addr: AddressType) => {
    setEditingAddressId(addr.id);
    setAddressLabel(addr.label);
    setAddressStreet(addr.street);
    setAddressCity(addr.city);
    setAddressZip(addr.zipCode);
    setAddressDefault(addr.isDefault);
    setShowAddressForm(true);
  };

  const handleDeleteAddress = (id: string) => {
    startAddressTransition(async () => {
      const res = await deleteAddress(id);
      if (res.success) {
        setAddresses((prev) => prev.filter((addr) => addr.id !== id));
        router.refresh();
      }
    });
  };

  const handleSetDefaultAddress = (id: string) => {
    startAddressTransition(async () => {
      const res = await setDefaultAddress(id);
      if (res.success) {
        setAddresses((prev) =>
          prev.map((addr) => ({ ...addr, isDefault: addr.id === id }))
        );
        router.refresh();
      }
    });
  };

  const resetAddressForm = () => {
    setEditingAddressId(null);
    setAddressLabel("Home");
    setAddressStreet("");
    setAddressCity("");
    setAddressZip("");
    setAddressDefault(false);
    setShowAddressForm(false);
  };

  const handleLogout = async () => {
    const { logoutUser } = await import("@/app/actions/authActions");
    await logoutUser();
    localStorage.removeItem("spicecraft_admin_logged_in");
    router.push("/login");
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 flex flex-col lg:flex-row gap-8 items-start">
      
      {/* 1. Sidebar Summary Card */}
      <div className="w-full lg:w-80 bg-card border border-border/40 rounded-3xl p-6 shadow-sm space-y-6 shrink-0">
        <div className="text-center space-y-3">
          <div className="w-20 h-20 bg-gradient-to-tr from-orange-500 to-amber-400 rounded-full flex items-center justify-center text-white text-3xl font-black shadow-lg shadow-orange-500/20 mx-auto">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="font-extrabold text-lg text-foreground line-clamp-1">{user.name}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-500 bg-emerald-500/5 px-2.5 py-0.5 rounded-full border border-emerald-500/10 mt-2">
                <Check className="w-3 h-3 stroke-[3]" /> Verified Email
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-amber-500 bg-amber-500/5 px-2.5 py-0.5 rounded-full border border-amber-500/10 mt-2">
                Pending Verification
              </span>
            )}
          </div>
        </div>

        {/* Tab Controls Navigation */}
        <nav className="flex flex-col gap-1.5 border-t border-border/40 pt-5">
          {[
            { id: "profile", label: "My Profile Details", icon: UserIcon },
            { id: "orders", label: "Order History", count: orders.length, icon: ShoppingBag },
            { id: "wishlist", label: "Wishlist & Favorites", count: wishlist.length + favorites.length, icon: Heart },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all text-left ${
                  isActive
                    ? "bg-primary text-white shadow-md shadow-orange-500/10"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" /> {tab.label}
                </span>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      isActive ? "bg-white/20 text-white" : "bg-muted text-foreground"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Logout button */}
        <div className="border-t border-border/40 pt-5">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 border border-destructive/20 hover:bg-destructive/10 text-destructive text-xs font-bold uppercase tracking-wider py-3 rounded-2xl transition-all"
          >
            Sign Out Account
          </button>
        </div>
      </div>

      {/* 2. Main Tab Body */}
      <div className="flex-1 w-full min-w-0">
        
        {/* TAB 1: Profile & Addresses */}
        {activeTab === "profile" && (
          <div className="space-y-6">
            
            {/* Account Settings Forms */}
            <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm space-y-5">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 flex items-center gap-2">
                <UserIcon className="w-4 h-4 text-primary" /> Profile details Settings
              </h3>

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                {profileSuccess && (
                  <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-bold rounded-2xl flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>{profileSuccess}</span>
                  </div>
                )}
                {profileError && (
                  <div className="p-3.5 bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold rounded-2xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{profileError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Full Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-muted/30 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-sm"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Phone Number</label>
                    <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
                      <Phone className="w-4 h-4 text-muted-foreground absolute left-4" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Email Address (Read-Only)</label>
                    <div className="relative flex items-center bg-muted/5 border border-border rounded-xl cursor-not-allowed">
                      <Mail className="w-4 h-4 text-muted-foreground/50 absolute left-4" />
                      <input
                        type="email"
                        disabled
                        value={user.email}
                        className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-muted-foreground/50 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  <div className="space-y-1 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Update Password (Leave blank to keep current)</label>
                    <div className="relative flex items-center bg-muted/30 border border-border rounded-xl focus-within:border-primary transition-colors">
                      <Lock className="w-4 h-4 text-muted-foreground absolute left-4" />
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-sm text-foreground"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={profilePending}
                    className="flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider h-11 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10 disabled:opacity-50"
                  >
                    {profilePending && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Settings
                  </button>
                </div>
              </form>
            </div>

            {/* Address Manager Section */}
            <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-border/40 pb-3">
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" /> Delivery addresses
                </h3>
                {!showAddressForm && (
                  <button
                    onClick={() => {
                      resetAddressForm();
                      setShowAddressForm(true);
                    }}
                    className="flex items-center gap-1 bg-orange-500/10 hover:bg-primary hover:text-white text-primary text-xs font-bold py-1.5 px-3.5 rounded-xl transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Address
                  </button>
                )}
              </div>

              {/* Add/Edit address inline form */}
              {showAddressForm && (
                <form onSubmit={handleSaveAddress} className="p-5 border border-primary/20 rounded-2xl bg-orange-500/[0.02] space-y-4">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-primary">
                    {editingAddressId ? "Modify Address" : "New Address Details"}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold uppercase text-muted-foreground">Label</label>
                      <select
                        value={addressLabel}
                        onChange={(e) => setAddressLabel(e.target.value)}
                        className="w-full bg-muted/30 border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-xs h-10"
                      >
                        <option value="Home">Home</option>
                        <option value="Work">Work</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-[9px] font-bold uppercase text-muted-foreground">Street Address</label>
                      <input
                        type="text"
                        required
                        value={addressStreet}
                        onChange={(e) => setAddressStreet(e.target.value)}
                        className="w-full bg-muted/30 border border-border rounded-xl px-3 h-10 outline-none focus:border-primary text-xs"
                        placeholder="e.g. 123 Delicious Lane, App. 4B"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-bold uppercase text-muted-foreground">City</label>
                      <input
                        type="text"
                        required
                        value={addressCity}
                        onChange={(e) => setAddressCity(e.target.value)}
                        className="w-full bg-muted/30 border border-border rounded-xl px-3 h-10 outline-none focus:border-primary text-xs"
                        placeholder="e.g. Gourmetville"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] font-bold uppercase text-muted-foreground">ZIP / Postal Code</label>
                      <input
                        type="text"
                        required
                        value={addressZip}
                        onChange={(e) => setAddressZip(e.target.value)}
                        className="w-full bg-muted/30 border border-border rounded-xl px-3 h-10 outline-none focus:border-primary text-xs"
                        placeholder="e.g. 90210"
                      />
                    </div>

                    <div className="flex items-center gap-2 select-none pt-6 pl-2">
                      <input
                        type="checkbox"
                        id="default_check"
                        checked={addressDefault}
                        onChange={(e) => setAddressDefault(e.target.checked)}
                        className="accent-primary w-4 h-4 rounded border-border"
                      />
                      <label htmlFor="default_check" className="text-[10px] font-bold uppercase text-muted-foreground cursor-pointer">
                        Set Default Address
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={resetAddressForm}
                      className="border border-border hover:bg-muted text-xs font-bold py-2 px-4 rounded-xl text-muted-foreground transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={addressPending}
                      className="flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold py-2.5 px-5 rounded-xl transition-all"
                    >
                      {addressPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Address
                    </button>
                  </div>
                </form>
              )}

              {/* Addresses List */}
              {addresses.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  No addresses saved yet. Add one to speed up checkout.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                        addr.isDefault
                          ? "border-primary bg-orange-500/[0.01] shadow-sm"
                          : "border-border hover:border-foreground/35 bg-card"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-muted text-foreground">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-orange-500/10 text-primary border border-orange-500/10">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-foreground mt-3 leading-normal">{addr.street}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {addr.city}, {addr.zipCode}
                        </p>
                      </div>

                      <div className="flex items-center justify-between border-t border-border/40 pt-3">
                        {!addr.isDefault ? (
                          <button
                            onClick={() => handleSetDefaultAddress(addr.id)}
                            className="text-[10px] font-bold text-primary hover:underline uppercase tracking-wider"
                          >
                            Set default
                          </button>
                        ) : (
                          <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-0.5 uppercase tracking-wider">
                            <Check className="w-3 h-3 stroke-[3]" /> Default delivery
                          </span>
                        )}

                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleEditAddress(addr)}
                            className="text-muted-foreground hover:text-foreground transition-colors p-1"
                            title="Edit Address"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="text-muted-foreground hover:text-destructive transition-colors p-1"
                            title="Delete Address"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: Order History */}
        {activeTab === "orders" && (
          <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
            <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-primary" /> Previous Orders
            </h3>

            {orders.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground text-sm space-y-4">
                <p>You haven't ordered anything yet.</p>
                <Link href="/menu" className="inline-block bg-primary text-white text-xs font-bold h-10 px-5 rounded-xl flex items-center justify-center max-w-xs mx-auto">
                  Browse Menu & Place First Order
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <div key={order.id} className="p-5 border border-border/60 rounded-2xl space-y-4 hover:border-foreground/20 transition-all bg-card">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/40 pb-3 text-xs">
                      <div>
                        <p className="font-bold text-foreground">
                          Order <span className="font-mono text-muted-foreground">#{order.id.slice(0, 8).toUpperCase()}</span>
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {new Date(order.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-2 self-start sm:self-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider ${
                          order.status === "DELIVERED"
                            ? "bg-emerald-500/10 text-emerald-500"
                            : order.status === "CANCELLED"
                            ? "bg-destructive/10 text-destructive"
                            : "bg-orange-500/10 text-primary animate-pulse"
                        }`}>
                          {order.status.replace(/_/g, " ")}
                        </span>
                        {order.paymentStatus === "SUCCESS" ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-emerald-500/10 text-emerald-600">
                            PAID
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-amber-500/10 text-amber-600">
                            {order.paymentMethod === "COD" ? "COD" : "UNPAID"}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Order Items list preview */}
                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between items-center text-xs">
                          <span className="text-muted-foreground">
                            {item.quantity} × <strong className="text-foreground">{item.product?.name}</strong>
                          </span>
                          <span className="font-bold">₹{(item.price * item.quantity).toFixed(0)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-border/40 text-xs">
                      <p className="font-extrabold text-sm text-foreground">
                        Grand Total: <span className="text-primary">₹{order.total.toFixed(0)}</span>
                      </p>
                      
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/checkout/success/${order.id}`}
                          className="flex items-center gap-1 bg-muted hover:bg-foreground/5 text-foreground text-[10px] font-bold uppercase tracking-wider py-2 px-3.5 rounded-xl border border-border"
                        >
                          <Eye className="w-3.5 h-3.5" /> Track Live
                        </Link>
                        
                        <a
                          href={`/api/invoice?orderId=${order.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 bg-orange-500/10 hover:bg-primary hover:text-white text-primary text-[10px] font-bold uppercase tracking-wider py-2 px-3.5 rounded-xl transition-all"
                        >
                          <FileText className="w-3.5 h-3.5" /> Invoice PDF
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Wishlist & Favorites */}
        {activeTab === "wishlist" && (
          <div className="space-y-6">
            
            {/* Wishlist Box */}
            <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 flex items-center gap-2">
                <Heart className="w-4 h-4 text-primary fill-primary" /> My Wishlist
              </h3>

              {wishlist.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  Your wishlist is empty. Discover items in the menu.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlist.map((item) => (
                    <div key={item.id} className="flex gap-4 p-4 border border-border/60 rounded-2xl bg-card hover:border-foreground/15 transition-all">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      </div>
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-xs line-clamp-1 leading-snug">{item.name}</h4>
                          <span className="text-xs font-bold text-primary mt-1 block">₹{item.price}</span>
                        </div>
                        <button
                          onClick={() => addToCart({ ...item, dietary: item.dietary || "" })}
                          className="self-start text-[9px] font-extrabold uppercase tracking-wider bg-orange-500/10 text-primary py-1 px-2.5 rounded-lg hover:bg-primary hover:text-white transition-all mt-1"
                        >
                          Add to Cart
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Favorite Items Box */}
            <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm space-y-6">
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 flex items-center gap-2">
                <Star className="w-4 h-4 text-primary fill-primary" /> Favorite Dishes
              </h3>

              {favorites.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground text-xs">
                  You haven't favorited any dishes yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {favorites.map((item) => (
                    <div key={item.id} className="flex gap-4 p-4 border border-border/60 rounded-2xl bg-card hover:border-foreground/15 transition-all">
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-muted shrink-0">
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      </div>
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-xs line-clamp-1 leading-snug">{item.name}</h4>
                          <div className="flex items-center gap-1 mt-0.5">
                            <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                            <span className="text-[10px] font-bold text-foreground">{item.rating}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-2">
                          <span className="text-xs font-bold text-primary">₹{item.price}</span>
                          <button
                            onClick={() => addToCart({ ...item, dietary: item.dietary || "" })}
                            className="text-[9px] font-extrabold uppercase tracking-wider bg-primary hover:bg-primary-hover text-white py-1 px-2.5 rounded-lg transition-all animate-fade-in"
                          >
                            Order
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

      </div>

    </div>
  );
}
