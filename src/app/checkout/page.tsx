"use client";

import { useCart } from "@/context/CartContext";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { createOrder, applyCoupon } from "../actions/orders";
import { getCurrentUser, getUserAddresses } from "../actions/authActions";
import { 
  createPaymentRecord, 
  updatePaymentStatus, 
  generateOTP, 
  verifyOTP 
} from "../actions/payments";
import { 
  MapPin, 
  CreditCard, 
  ShoppingBag, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle, 
  Loader2, 
  Plus, 
  Minus, 
  Sparkles, 
  Smartphone, 
  ShieldCheck, 
  AlertCircle, 
  QrCode, 
  RefreshCw, 
  Truck, 
  Gift, 
  Building, 
  Home, 
  Briefcase 
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

interface AddressType {
  id: string;
  label: string;
  street: string;
  city: string;
  zipCode: string;
  isDefault: boolean;
}

export default function CheckoutPage() {
  const { cart, cartTotal, clearCart, updateQuantity, removeFromCart } = useCart();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<any>(null);

  // Flow Step: 1 = Info/Address, 2 = Order Review, 3 = OTP & Payment Selection
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Address selection
  const [savedAddresses, setSavedAddresses] = useState<AddressType[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("new");
  const [newAddressNickname, setNewAddressNickname] = useState("Home"); // "Home", "Work", "Hostel"

  // Coupon promo
  const [couponCode, setCouponCode] = useState("");
  const [appliedCouponInfo, setAppliedCouponInfo] = useState<any>(null);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  // OTP Verification States
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [otpVerificationId, setOtpVerificationId] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpTimer, setOtpTimer] = useState(0);
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [otpLoading, setOtpLoading] = useState(false);
  const [showOtpView, setShowOtpView] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Payment Selection States
  const [paymentMethod, setPaymentMethod] = useState("UPI_QR"); // "UPI_QR", "UPI_ID", "CARD", "NETBANKING", "WALLET", "COD"
  const [selectedWallet, setSelectedWallet] = useState("paytm");
  const [selectedBank, setSelectedBank] = useState("sbi");
  const [upiIdInput, setUpiIdInput] = useState("");

  // UPI QR Code States
  const [qrCodeData, setQrCodeData] = useState<string | null>(null);
  const [qrExpirySeconds, setQrExpirySeconds] = useState(600); // 10 minutes
  const [qrExpired, setQrExpired] = useState(false);
  const qrTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Razorpay Gateway Modal States
  const [showRazorpayModal, setShowRazorpayModal] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState("connecting"); // "connecting", "processing", "success", "failed"

  // Inputs
  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    address: "",
    city: "",
    zipCode: "",
    deliveryInstructions: "",
    contactlessDelivery: false,
    cardNumber: "",
    cardExpiry: "",
    cardCvv: "",
  });

  useEffect(() => {
    setMounted(true);
    const fetchUserData = async () => {
      const activeUser = await getCurrentUser();
      if (activeUser) {
        setUser(activeUser);
        setFormData((prev) => ({
          ...prev,
          customerName: activeUser.name,
          customerEmail: activeUser.email,
          customerPhone: activeUser.phone || "",
        }));
        const addrs = await getUserAddresses();
        setSavedAddresses(addrs);
        const def = addrs.find((a) => a.isDefault);
        if (def) {
          setSelectedAddressId(def.id);
          setFormData((prev) => ({
            ...prev,
            address: def.street,
            city: def.city,
            zipCode: def.zipCode,
          }));
        }
      }
    };
    fetchUserData();
  }, []);

  // OTP Timer Countdown Effect
  useEffect(() => {
    if (otpTimer > 0) {
      timerRef.current = setTimeout(() => {
        setOtpTimer((prev) => prev - 1);
      }, 1000);
    } else {
      if (timerRef.current) clearTimeout(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [otpTimer]);

  // QR Code Expiry Countdown Effect
  useEffect(() => {
    if (qrCodeData && qrExpirySeconds > 0 && !qrExpired) {
      qrTimerRef.current = setTimeout(() => {
        setQrExpirySeconds((prev) => {
          if (prev <= 1) {
            setQrExpired(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (qrTimerRef.current) clearTimeout(qrTimerRef.current);
    };
  }, [qrCodeData, qrExpirySeconds, qrExpired]);

  if (!mounted) return null;

  if (cart.length === 0 && step !== 4) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 flex-1 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Your Gourmet Cart is Empty</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Choose some delicious meals from our kitchen before checking out.
          </p>
        </div>
        <Link
          href="/menu"
          className="bg-primary hover:bg-primary-hover text-white text-sm font-semibold h-11 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10"
        >
          View Menu
        </Link>
      </div>
    );
  }

  // Multi-step calculations
  const deliveryFee = 50;
  const packagingFee = 15;
  const tax = cartTotal * 0.05;
  const discount = appliedCouponInfo ? appliedCouponInfo.discountAmount : 0;
  const grandTotal = cartTotal + deliveryFee + packagingFee + tax - discount;

  const maxPrepTime = cart.reduce((max, item) => (item.prepTime > max ? item.prepTime : max), 15);
  const estimatedDeliveryTime = maxPrepTime + 20;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleAddressSelect = (addrId: string) => {
    setSelectedAddressId(addrId);
    if (addrId === "new") {
      setFormData((prev) => ({
        ...prev,
        address: "",
        city: "",
        zipCode: "",
      }));
    } else {
      const addr = savedAddresses.find((a) => a.id === addrId);
      if (addr) {
        setFormData((prev) => ({
          ...prev,
          address: addr.street,
          city: addr.city,
          zipCode: addr.zipCode,
        }));
      }
    }
  };

  const handleApplyCoupon = async () => {
    setCouponError("");
    setAppliedCouponInfo(null);
    if (!couponCode.trim()) return;

    setCouponLoading(true);
    const res = await applyCoupon(couponCode, cartTotal);
    setCouponLoading(false);

    if (res.success) {
      setAppliedCouponInfo(res);
    } else {
      setCouponError(res.error || "Failed to validate coupon");
    }
  };

  // Form input validation checks
  const validateStep1 = () => {
    const errors: Record<string, string> = {};
    if (!formData.customerName.trim()) errors.customerName = "Full Name is required";
    if (!formData.customerEmail.trim()) {
      errors.customerEmail = "Email Address is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.customerEmail)) {
      errors.customerEmail = "Invalid email format";
    }
    if (!formData.customerPhone.trim()) {
      errors.customerPhone = "Mobile Number is required";
    } else if (formData.customerPhone.replace(/\D/g, "").length < 10) {
      errors.customerPhone = "Enter a valid 10-digit mobile number";
    }
    if (!formData.address.trim()) errors.address = "Street address is required";
    if (!formData.city.trim()) errors.city = "City is required";
    if (!formData.zipCode.trim()) errors.zipCode = "ZIP / Postal Code is required";

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateCardInputs = () => {
    const errors: Record<string, string> = {};
    if (!formData.cardNumber.trim()) {
      errors.cardNumber = "Card Number is required";
    } else if (formData.cardNumber.replace(/\s/g, "").length < 16) {
      errors.cardNumber = "Card number must be 16 digits";
    }
    if (!formData.cardExpiry.trim()) {
      errors.cardExpiry = "Expiry Date is required";
    } else if (!/^(0[1-9]|1[0-2])\/?([0-9]{2})$/.test(formData.cardExpiry)) {
      errors.cardExpiry = "Format must be MM/YY";
    }
    if (!formData.cardCvv.trim()) {
      errors.cardCvv = "CVV code is required";
    } else if (formData.cardCvv.length < 3) {
      errors.cardCvv = "CVV must be 3 or 4 digits";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // OTP triggers
  const handleRequestOtp = async () => {
    setOtpError("");
    setOtpLoading(true);
    const res = await generateOTP(formData.customerPhone);
    setOtpLoading(false);

    if (res.success) {
      setOtpSent(true);
      setShowOtpView(true);
      setOtpTimer(30);
      setOtpAttempts(0);
      if (res.mockCode) {
        console.log(`[MOCK SCREEN INFO] The verification code is: ${res.mockCode}`);
      }
    } else {
      setOtpError(res.error || "Failed to trigger OTP verification.");
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.length < 6) return;

    setOtpError("");
    setOtpLoading(true);
    const res = await verifyOTP(formData.customerPhone, otpCode);
    setOtpLoading(false);

    if (res.success) {
      setIsPhoneVerified(true);
      setShowOtpView(false);
      // Unlock Step 3
    } else {
      setOtpAttempts((a) => a + 1);
      if (otpAttempts >= 2) {
        setOtpError("Maximum OTP attempts exceeded. Please generate a new code.");
        setOtpSent(false);
      } else {
        setOtpError(res.error || "Invalid OTP code. Please retry.");
      }
    }
  };

  // UPI dynamic QR generation
  const handleSelectPaymentMethod = (method: string) => {
    setPaymentMethod(method);
    if (method === "UPI_QR") {
      generateUpiQrCode();
    } else {
      setQrCodeData(null);
      if (qrTimerRef.current) clearTimeout(qrTimerRef.current);
    }
  };

  const generateUpiQrCode = () => {
    setQrExpired(false);
    setQrExpirySeconds(600); // 10 minutes
    const orderRef = `OR-${Date.now().toString().slice(-6)}`;
    // Replicates UPI dynamic intent schema
    const upiUri = `upi://pay?pa=spicecraft@sbi&pn=SpiceCraft&am=${grandTotal.toFixed(2)}&tr=${orderRef}&cu=INR&tn=SpiceCraftOrder`;
    setQrCodeData(upiUri);

    // Auto-approve simulated sandbox UPI transaction after 6 seconds
    setTimeout(async () => {
      if (paymentMethod === "UPI_QR" && !qrExpired && step === 3) {
        console.log("[UPI SIMULATOR] Dynamic QR code payment capturing capture success...");
        setGatewayStatus("processing");
        setShowRazorpayModal(true);

        const paymentRes = await createPaymentRecord({
          orderId: "TEMP_QR_PAY",
          amount: grandTotal,
          method: "UPI",
          gateway: "RAZORPAY",
        });

        if (paymentRes.success && paymentRes.paymentId) {
          setTimeout(async () => {
            const updateRes = await updatePaymentStatus({
              paymentId: paymentRes.paymentId!,
              status: "SUCCESS",
              transactionId: `pay_upi_${Math.random().toString(36).substring(2, 12)}`,
            });

            if (updateRes.success) {
              setGatewayStatus("success");
              setTimeout(() => {
                setShowRazorpayModal(false);
                submitOrderTransaction(paymentRes.paymentId!, "pay_upi_" + Date.now().toString(), "SUCCESS");
              }, 1200);
            } else {
              setGatewayStatus("failed");
            }
          }, 2000);
        }
      }
    }, 6000);
  };

  // Place order triggers
  const handleProceedToPayment = () => {
    if (paymentMethod === "CARD" && !validateCardInputs()) {
      return;
    }
    if (paymentMethod === "UPI_ID" && !upiIdInput.includes("@")) {
      alert("Please enter a valid UPI ID (e.g. name@okhdfcbank)");
      return;
    }

    setGatewayStatus("connecting");
    setShowRazorpayModal(true);

    setTimeout(async () => {
      setGatewayStatus("processing");
      
      // Replicate Razorpay Order Transaction record creation
      const paymentRes = await createPaymentRecord({
        orderId: "TEMP_CHECKOUT",
        amount: grandTotal,
        method: paymentMethod === "COD" ? "COD" : "ONLINE",
        gateway: paymentMethod === "COD" ? "COD" : "RAZORPAY",
        customerId: user?.id,
      });

      if (paymentRes.success && paymentRes.paymentId) {
        setTimeout(async () => {
          const randomHex = (size: number) => [...Array(size)].map(() => Math.floor(Math.random() * 16).toString(16)).join("");
          const payId = "pay_" + randomHex(14);
          const txnId = "txn_" + randomHex(18);

          const statusUpdateRes = await updatePaymentStatus({
            paymentId: paymentRes.paymentId!,
            status: paymentMethod === "COD" ? "PENDING" : "SUCCESS",
            transactionId: payId,
            payload: { notes: { order_id: "Captured Checkout" } },
          });

          if (statusUpdateRes.success) {
            setGatewayStatus("success");
            setTimeout(() => {
              setShowRazorpayModal(false);
              submitOrderTransaction(paymentRes.paymentId!, txnId, paymentMethod === "COD" ? "PENDING" : "SUCCESS");
            }, 1000);
          } else {
            setGatewayStatus("failed");
          }
        }, 2200);
      } else {
        setGatewayStatus("failed");
      }
    }, 1500);
  };

  const submitOrderTransaction = async (payId: string, txnId: string, payStatus: string) => {
    setLoading(true);
    const orderItems = cart.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
      price: item.price,
    }));

    const result = await createOrder(
      {
        customerName: formData.customerName,
        customerEmail: formData.customerEmail,
        customerPhone: formData.customerPhone,
        address: `${formData.address} (${selectedAddressId === "new" ? newAddressNickname : "Saved Address"})`,
        city: formData.city,
        zipCode: formData.zipCode,
        paymentMethod: paymentMethod,
        userId: user?.id,
        deliveryInstructions: formData.deliveryInstructions + (formData.contactlessDelivery ? "\n[CONTACTLESS DELIVERY REQUIRED]" : ""),
        couponCode: appliedCouponInfo?.code,
        discountAmount: discount,
        deliveryFee,
        taxAmount: tax,
        paymentId: payId,
        transactionId: txnId,
        paymentStatus: payStatus,
      },
      orderItems
    );

    setLoading(false);

    if (result.success && result.orderId) {
      clearCart();
      router.push(`/checkout/success/${result.orderId}`);
    } else {
      alert(result.error || "Failed to commit order transaction. Please try again.");
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 flex flex-col md:flex-row gap-8 items-start relative">
      
      {/* Left Column: Multistep Checkout Sections */}
      <div className="flex-1 w-full space-y-6">
        
        {/* Swiggy-Style Step Progress Header */}
        <div className="bg-card border border-border/40 p-5 rounded-3xl flex items-center justify-between shadow-sm">
          {[
            { num: 1, label: "Customer Info", icon: MapPin },
            { num: 2, label: "Order Review", icon: ShoppingBag },
            { num: 3, label: "Verify & Pay", icon: CreditCard },
          ].map((item) => {
            const isCurrent = step === item.num;
            const isDone = step > item.num;
            return (
              <div key={item.num} className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-xl font-bold flex items-center justify-center transition-all ${
                    isCurrent
                      ? "bg-primary text-white scale-110 shadow-md shadow-orange-500/20"
                      : isDone
                      ? "bg-emerald-500 text-white"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isDone ? <CheckCircle className="w-4 h-4" /> : <item.icon className="w-4 h-4" />}
                </div>
                <span
                  className={`text-xs font-bold uppercase tracking-wider hidden sm:inline ${
                    isCurrent ? "text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {item.label}
                </span>
                {item.num < 3 && <div className="h-px bg-border w-8 sm:w-16 mx-1" />}
              </div>
            );
          })}
        </div>

        {/* Step Modules */}
        <div className="bg-card border border-border/40 p-6 sm:p-8 rounded-3xl shadow-sm">
          
          {/* STEP 1: Delivery Information & Addresses */}
          {step === 1 && (
            <div className="space-y-5">
              <div className="flex justify-between items-center border-b border-border/40 pb-3">
                <h2 className="text-lg font-black flex items-center gap-2 text-foreground">
                  <MapPin className="w-5 h-5 text-primary" /> Delivery & Billing Address
                </h2>
                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Step 1 of 3</span>
              </div>

              {/* Saved Addresses list */}
              {user && savedAddresses.length > 0 && (
                <div className="space-y-3">
                  <label className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block">
                    Choose Delivery Destination
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => handleAddressSelect(addr.id)}
                        className={`p-4 text-left border rounded-2xl flex flex-col gap-1.5 transition-all ${
                          selectedAddressId === addr.id
                            ? "border-primary bg-orange-500/[0.02]"
                            : "border-border hover:border-foreground/35"
                        }`}
                      >
                        <div className="flex gap-1.5 items-center">
                          {addr.label.toLowerCase() === "home" && <Home className="w-3.5 h-3.5 text-primary" />}
                          {addr.label.toLowerCase() === "work" && <Briefcase className="w-3.5 h-3.5 text-primary" />}
                          {addr.label.toLowerCase() === "hostel" && <Building className="w-3.5 h-3.5 text-primary" />}
                          <span className="text-[9px] font-extrabold uppercase bg-muted text-foreground px-2 py-0.5 rounded">
                            {addr.label}
                          </span>
                        </div>
                        <p className="text-xs font-bold mt-1 text-foreground leading-normal">{addr.street}</p>
                        <p className="text-[10px] text-muted-foreground">{addr.city}, {addr.zipCode}</p>
                      </button>
                    ))}
                    
                    <button
                      type="button"
                      onClick={() => handleAddressSelect("new")}
                      className={`p-4 border border-dashed rounded-2xl flex items-center justify-center gap-2 text-xs font-bold transition-all ${
                        selectedAddressId === "new"
                          ? "border-primary bg-orange-500/[0.02] text-primary"
                          : "border-border hover:border-foreground/30 text-muted-foreground"
                      }`}
                    >
                      <Plus className="w-4 h-4" /> Ship to new address
                    </button>
                  </div>
                </div>
              )}

              {/* Form Input fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Full Name</label>
                  <input
                    type="text"
                    name="customerName"
                    value={formData.customerName}
                    onChange={handleInputChange}
                    className="w-full bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-sm"
                    placeholder="e.g. John Doe"
                  />
                  {formErrors.customerName && <p className="text-[10px] text-destructive font-bold">{formErrors.customerName}</p>}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Email Address</label>
                  <input
                    type="email"
                    name="customerEmail"
                    value={formData.customerEmail}
                    onChange={handleInputChange}
                    className="w-full bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-sm"
                    placeholder="john@example.com"
                  />
                  {formErrors.customerEmail && <p className="text-[10px] text-destructive font-bold">{formErrors.customerEmail}</p>}
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Mobile Phone</label>
                  <input
                    type="text"
                    name="customerPhone"
                    value={formData.customerPhone}
                    onChange={handleInputChange}
                    className="w-full bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-sm"
                    placeholder="e.g. 9876543210"
                  />
                  {formErrors.customerPhone && <p className="text-[10px] text-destructive font-bold">{formErrors.customerPhone}</p>}
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Street Address</label>
                  <input
                    type="text"
                    name="address"
                    disabled={selectedAddressId !== "new"}
                    value={formData.address}
                    onChange={handleInputChange}
                    className="w-full bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-sm disabled:opacity-75 disabled:cursor-not-allowed"
                    placeholder="123 Delicious Lane, App. 4B"
                  />
                  {formErrors.address && <p className="text-[10px] text-destructive font-bold">{formErrors.address}</p>}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">City</label>
                  <input
                    type="text"
                    name="city"
                    disabled={selectedAddressId !== "new"}
                    value={formData.city}
                    onChange={handleInputChange}
                    className="w-full bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-sm disabled:opacity-75 disabled:cursor-not-allowed"
                    placeholder="Gourmetville"
                  />
                  {formErrors.city && <p className="text-[10px] text-destructive font-bold">{formErrors.city}</p>}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">ZIP / Postal Code</label>
                  <input
                    type="text"
                    name="zipCode"
                    disabled={selectedAddressId !== "new"}
                    value={formData.zipCode}
                    onChange={handleInputChange}
                    className="w-full bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-sm disabled:opacity-75 disabled:cursor-not-allowed"
                    placeholder="400001"
                  />
                  {formErrors.zipCode && <p className="text-[10px] text-destructive font-bold">{formErrors.zipCode}</p>}
                </div>

                {selectedAddressId === "new" && (
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground block">Address Tag (Nickname)</label>
                    <div className="flex gap-2">
                      {["Home", "Work", "Hostel"].map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => setNewAddressNickname(tag)}
                          className={`flex items-center gap-1 text-xs font-bold py-2 px-4 rounded-xl border transition-all ${
                            newAddressNickname === tag
                              ? "border-primary bg-orange-500/5 text-primary"
                              : "border-border hover:border-foreground/30 text-muted-foreground"
                          }`}
                        >
                          {tag === "Home" && <Home className="w-3.5 h-3.5" />}
                          {tag === "Work" && <Briefcase className="w-3.5 h-3.5" />}
                          {tag === "Hostel" && <Building className="w-3.5 h-3.5" />}
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Delivery Instructions */}
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-[10px] font-bold uppercase text-muted-foreground">Delivery Instructions</label>
                  <textarea
                    name="deliveryInstructions"
                    value={formData.deliveryInstructions}
                    onChange={handleInputChange}
                    rows={2}
                    className="w-full bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-sm resize-none"
                    placeholder="e.g. Leave package by the door, ring bell, deliver to gate post..."
                  />
                </div>

                {/* Contactless Delivery toggle */}
                <div className="sm:col-span-2 p-3 bg-primary/5 rounded-2xl border border-primary/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs font-bold text-foreground">Contactless Delivery</p>
                      <p className="text-[9px] text-muted-foreground">Rider will leave package at your doorstep</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={formData.contactlessDelivery}
                    onChange={(e) => setFormData((prev) => ({ ...prev, contactlessDelivery: e.target.checked }))}
                    className="accent-primary w-4 h-4 rounded cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2 border-t border-border/40 mt-3">
                <button
                  onClick={() => {
                    if (validateStep1()) setStep(2);
                  }}
                  className="flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase h-11 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10"
                >
                  Review Order Items <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Order Review & Editing */}
          {step === 2 && (
            <div className="space-y-5">
              <div className="flex justify-between items-center border-b border-border/40 pb-3">
                <h2 className="text-lg font-black flex items-center gap-2 text-foreground">
                  <ShoppingBag className="w-5 h-5 text-primary" /> Review & Edit Gourmet Cart
                </h2>
                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Step 2 of 3</span>
              </div>

              {/* Cart Items list */}
              <div className="space-y-3">
                {cart.map((item) => (
                  <div 
                    key={item.id} 
                    className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center p-3 border border-border/40 rounded-2xl bg-muted/10"
                  >
                    <div className="flex gap-3 items-center">
                      <div className="relative w-14 h-14 rounded-xl overflow-hidden bg-muted flex-shrink-0">
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-foreground leading-tight">{item.name}</h4>
                        <p className="text-[10px] text-muted-foreground mt-0.5">₹{item.price.toFixed(0)} each</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 justify-between w-full sm:w-auto">
                      {/* Increment / Decrement controls */}
                      <div className="flex items-center gap-2 bg-muted/60 border border-border rounded-xl px-2 py-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (item.quantity > 1) {
                              updateQuantity(item.id, item.quantity - 1);
                            } else {
                              removeFromCart(item.id);
                            }
                          }}
                          className="text-muted-foreground hover:text-primary transition-colors p-1"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-xs font-bold px-1.5 text-foreground">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="text-muted-foreground hover:text-primary transition-colors p-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-xs font-extrabold text-foreground min-w-[60px] text-right">
                        ₹{(item.price * item.quantity).toFixed(0)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pricing Breakout Summary in step 2 */}
              <div className="border border-border/40 rounded-2xl p-4 bg-muted/10 text-xs font-semibold space-y-2">
                <p className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider border-b border-border/40 pb-1">Price Details</p>
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>₹{cartTotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery Charges</span>
                  <span>₹{deliveryFee.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Flat Packaging Charges</span>
                  <span>₹{packagingFee.toFixed(0)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>GST (5%)</span>
                  <span>₹{tax.toFixed(0)}</span>
                </div>
                {appliedCouponInfo && (
                  <div className="flex justify-between text-emerald-500 font-bold">
                    <span>Coupon Discount</span>
                    <span>-₹{discount.toFixed(0)}</span>
                  </div>
                )}
                <div className="flex justify-between font-black text-sm text-foreground pt-2 border-t border-dashed border-border">
                  <span>Grand Total</span>
                  <span className="text-primary text-base">₹{grandTotal.toFixed(0)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/40 mt-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex items-center justify-center gap-1 text-xs font-bold uppercase text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="w-4 h-4" /> Customer Info
                </button>
                <button
                  onClick={() => setStep(3)}
                  className="flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase h-11 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10"
                >
                  Verify & Pay <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Verification & Professional Payment selection */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="flex justify-between items-center border-b border-border/40 pb-3">
                <h2 className="text-lg font-black flex items-center gap-2 text-foreground">
                  <CreditCard className="w-5 h-5 text-primary" /> Verify Mobile & Select Payment
                </h2>
                <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest">Step 3 of 3</span>
              </div>

              {/* Sub-step 3.1: OTP verification (Must verify before payment selection is unlocked) */}
              {!isPhoneVerified ? (
                <div className="space-y-4 py-3 border border-border/40 p-5 rounded-2xl bg-muted/10 animate-scale-up">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-foreground uppercase tracking-wider">SMS OTP Authentication</h4>
                      <p className="text-[10px] text-muted-foreground mt-0.5">Please authorize the verification code sent to +91 {formData.customerPhone}</p>
                    </div>
                  </div>

                  {otpError && (
                    <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs font-bold rounded-xl flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{otpError}</span>
                    </div>
                  )}

                  {!otpSent ? (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={handleRequestOtp}
                        disabled={otpLoading}
                        className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider h-11 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10"
                      >
                        {otpLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        Generate 6-Digit OTP
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleVerifyOtp} className="space-y-4">
                      <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Enter OTP Code</label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                          className="w-full bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-center font-mono font-bold tracking-widest text-lg h-12"
                          placeholder="123456"
                        />
                      </div>

                      <div className="flex items-center justify-between text-xs font-bold">
                        {otpTimer > 0 ? (
                          <span className="text-muted-foreground">Resend code in {otpTimer}s</span>
                        ) : (
                          <button
                            type="button"
                            onClick={handleRequestOtp}
                            className="text-primary hover:underline"
                          >
                            Resend Verification OTP
                          </button>
                        )}
                        <span className="text-muted-foreground text-[10px]">Attempts: {otpAttempts}/3</span>
                      </div>

                      <button
                        type="submit"
                        disabled={otpLoading || otpCode.length < 6}
                        className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider h-11 rounded-xl shadow-md shadow-orange-500/10 flex items-center justify-center gap-2"
                      >
                        {otpLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        Verify & Unlock Payment Options
                      </button>
                    </form>
                  )}
                </div>
              ) : (
                /* Sub-step 3.2: Mobile is verified, show Swiggy-style payment selection options */
                <div className="space-y-6 animate-scale-up">
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs font-bold rounded-2xl flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 shrink-0" />
                    <span>Mobile number (+91 {formData.customerPhone}) verified successfully!</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* Payment methods navigation sidebar (5 columns) */}
                    <div className="md:col-span-5 space-y-2 border-r border-border/40 pr-2">
                      <label className="text-[10px] font-extrabold uppercase text-muted-foreground tracking-wider block mb-1">Select Payment Mode</label>
                      
                      {[
                        { id: "UPI_QR", label: "Scan UPI QR Code", sub: "Pay via GPay, PhonePe, Paytm QR" },
                        { id: "UPI_ID", label: "Enter UPI ID / VPA", sub: "GPay, BHIM, PhonePe, Paytm VPA" },
                        { id: "CARD", label: "Credit / Debit Card", sub: "Visa, Mastercard, RuPay, Amex" },
                        { id: "NETBANKING", label: "Net Banking", sub: "SBI, HDFC, ICICI, Axis, Kotak" },
                        { id: "WALLET", label: "Wallets / Paytm", sub: "Paytm, PhonePe Wallet, Amazon Pay" },
                        { id: "COD", label: "Cash on Delivery", sub: "Pay on delivery using cash/UPI" },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectPaymentMethod(item.id)}
                          className={`w-full text-left p-3 border rounded-2xl flex flex-col gap-0.5 transition-all ${
                            paymentMethod === item.id
                              ? "border-primary bg-orange-500/[0.02]"
                              : "border-border hover:border-foreground/30"
                          }`}
                        >
                          <span className="text-xs font-bold text-foreground">{item.label}</span>
                          <span className="text-[9px] text-muted-foreground">{item.sub}</span>
                        </button>
                      ))}
                    </div>

                    {/* Active payment fields (7 columns) */}
                    <div className="md:col-span-7 bg-muted/10 p-5 border border-border/40 rounded-3xl min-h-[250px] flex flex-col justify-between">
                      
                      {/* UPI QR Option */}
                      {paymentMethod === "UPI_QR" && (
                        <div className="space-y-4 text-center flex flex-col items-center justify-center my-auto">
                          <p className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1">
                            <QrCode className="w-4 h-4 text-primary" /> Scan Dynamic UPI QR Code
                          </p>
                          
                          {qrCodeData ? (
                            <div className="space-y-3 flex flex-col items-center">
                              {/* Mock QR graphic */}
                              <div className="w-40 h-40 bg-white border-2 border-primary/20 rounded-2xl flex items-center justify-center relative p-3 shadow-lg shadow-orange-500/5 animate-scale-up">
                                <div className="absolute inset-0 bg-[radial-gradient(#f97316_1px,transparent_1px)] [background-size:16px_16px] opacity-20" />
                                <div className="z-10 w-full h-full border border-orange-500/20 bg-orange-500/5 flex flex-col items-center justify-center text-primary gap-1">
                                  <QrCode className="w-12 h-12" />
                                  <span className="text-[8px] uppercase font-bold tracking-widest opacity-85">SpiceCraft QR</span>
                                </div>
                              </div>

                              <div className="text-[10px] text-muted-foreground font-medium space-y-1">
                                <p className="text-orange-600 font-bold">Expires in: {formatTime(qrExpirySeconds)}</p>
                                <p>Amount: ₹{grandTotal.toFixed(0)}</p>
                              </div>

                              {qrExpired ? (
                                <div className="space-y-2">
                                  <p className="text-xs text-destructive font-bold">QR Code Expired!</p>
                                  <button
                                    type="button"
                                    onClick={generateUpiQrCode}
                                    className="flex items-center gap-1 text-[10px] bg-primary text-white font-bold px-3 py-1.5 rounded-lg"
                                  >
                                    <RefreshCw className="w-3 h-3" /> Refresh QR Code
                                  </button>
                                </div>
                              ) : (
                                <p className="text-[9px] text-muted-foreground animate-pulse">Waiting for sandbox captures from mobile...</p>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={generateUpiQrCode}
                              className="bg-primary hover:bg-primary-hover text-white text-xs font-bold py-2.5 px-5 rounded-xl transition-all shadow-md shadow-orange-500/10"
                            >
                              Generate Dynamic QR
                            </button>
                          )}
                        </div>
                      )}

                      {/* UPI ID / VPA Option */}
                      {paymentMethod === "UPI_ID" && (
                        <div className="space-y-4 my-auto">
                          <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block">Enter UPI Address (VPA)</label>
                          <div className="relative flex items-center bg-card border border-border rounded-xl focus-within:border-primary transition-colors">
                            <Smartphone className="w-4 h-4 text-muted-foreground absolute left-4" />
                            <input
                              type="text"
                              value={upiIdInput}
                              onChange={(e) => setUpiIdInput(e.target.value)}
                              placeholder="e.g. name@okhdfcbank"
                              className="w-full bg-transparent pl-11 pr-4 py-2.5 outline-none text-xs text-foreground"
                            />
                          </div>
                          <p className="text-[9px] text-muted-foreground leading-normal">Enter your virtual payment address. We will trigger a simulated push payment collect request.</p>
                          
                          <button
                            type="button"
                            onClick={handleProceedToPayment}
                            className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase h-11 rounded-xl transition-all shadow-md shadow-orange-500/10"
                          >
                            Verify & Pay ₹{grandTotal.toFixed(0)}
                          </button>
                        </div>
                      )}

                      {/* Credit/Debit Cards Option */}
                      {paymentMethod === "CARD" && (
                        <div className="space-y-3">
                          <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1.5 col-span-3">
                              <label className="text-[10px] font-bold uppercase text-muted-foreground">Card Number</label>
                              <input
                                type="text"
                                name="cardNumber"
                                value={formData.cardNumber}
                                onChange={handleInputChange}
                                className="w-full bg-card border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-xs font-medium"
                                placeholder="4111 2222 3333 4444"
                              />
                              {formErrors.cardNumber && <p className="text-[8px] text-destructive font-bold">{formErrors.cardNumber}</p>}
                            </div>

                            <div className="space-y-1.5 col-span-2">
                              <label className="text-[10px] font-bold uppercase text-muted-foreground">Expiry Date</label>
                              <input
                                type="text"
                                name="cardExpiry"
                                value={formData.cardExpiry}
                                onChange={handleInputChange}
                                className="w-full bg-card border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-xs font-medium"
                                placeholder="MM/YY"
                              />
                              {formErrors.cardExpiry && <p className="text-[8px] text-destructive font-bold">{formErrors.cardExpiry}</p>}
                            </div>

                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold uppercase text-muted-foreground">CVV</label>
                              <input
                                type="password"
                                name="cardCvv"
                                value={formData.cardCvv}
                                onChange={handleInputChange}
                                className="w-full bg-card border border-border rounded-xl px-3 py-2 outline-none focus:border-primary text-xs font-medium"
                                placeholder="123"
                              />
                              {formErrors.cardCvv && <p className="text-[8px] text-destructive font-bold">{formErrors.cardCvv}</p>}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleProceedToPayment}
                            className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase h-11 rounded-xl transition-all shadow-md shadow-orange-500/10 mt-2"
                          >
                            Authorize Card Payment
                          </button>
                        </div>
                      )}

                      {/* Net Banking Option */}
                      {paymentMethod === "NETBANKING" && (
                        <div className="space-y-4 my-auto">
                          <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block">Choose Bank Register</label>
                          <select
                            value={selectedBank}
                            onChange={(e) => setSelectedBank(e.target.value)}
                            className="w-full bg-card border border-border rounded-xl px-3 py-2.5 outline-none focus:border-primary text-xs cursor-pointer text-foreground font-bold"
                          >
                            <option value="sbi">State Bank of India (SBI)</option>
                            <option value="hdfc">HDFC Bank</option>
                            <option value="icici">ICICI Bank</option>
                            <option value="axis">Axis Bank</option>
                            <option value="kotak">Kotak Mahindra Bank</option>
                          </select>

                          <button
                            type="button"
                            onClick={handleProceedToPayment}
                            className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase h-11 rounded-xl transition-all shadow-md shadow-orange-500/10"
                          >
                            Proceed to Netbanking
                          </button>
                        </div>
                      )}

                      {/* Wallets Option */}
                      {paymentMethod === "WALLET" && (
                        <div className="space-y-4 my-auto">
                          <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block">Choose Active Wallet</label>
                          <div className="grid grid-cols-3 gap-2">
                            {["paytm", "phonepe", "amazonpay"].map((wallet) => (
                              <button
                                key={wallet}
                                type="button"
                                onClick={() => setSelectedWallet(wallet)}
                                className={`py-2 text-[10px] uppercase font-bold border rounded-xl transition-all ${
                                  selectedWallet === wallet
                                    ? "border-primary bg-orange-500/5 text-primary"
                                    : "border-border text-muted-foreground"
                                }`}
                              >
                                {wallet}
                              </button>
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={handleProceedToPayment}
                            className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase h-11 rounded-xl transition-all shadow-md shadow-orange-500/10"
                          >
                            Link Wallet & Pay
                          </button>
                        </div>
                      )}

                      {/* Cash on Delivery Option */}
                      {paymentMethod === "COD" && (
                        <div className="space-y-4 text-center my-auto flex flex-col items-center">
                          <Truck className="w-8 h-8 text-primary animate-bounce" />
                          <div>
                            <p className="text-xs font-extrabold text-foreground uppercase tracking-wider">Cash on Delivery</p>
                            <p className="text-[10px] text-muted-foreground mt-1 max-w-xs mx-auto leading-normal">
                              No online transaction needed. Pay with Cash or UPI directly to our delivery rider upon arrival.
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={handleProceedToPayment}
                            className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase h-11 rounded-xl transition-all shadow-md shadow-orange-500/10"
                          >
                            Place Cash Order
                          </button>
                        </div>
                      )}

                    </div>
                  </div>

                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-border/40 mt-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex items-center justify-center gap-1 text-xs font-bold uppercase text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="w-4 h-4" /> Order Review
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Right Column: Order Pricing Breakout Panel */}
      <div className="w-full md:w-80 bg-card border border-border/40 rounded-3xl p-6 shadow-sm sticky top-24 shrink-0 space-y-5">
        <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3 flex items-center justify-between">
          <span>Checkout Details</span>
          <span className="bg-muted text-foreground text-xs font-extrabold px-2 py-0.5 rounded-full">{cart.length}</span>
        </h3>

        {/* Scrollable list */}
        <div className="max-h-52 overflow-y-auto space-y-3 pr-1">
          {cart.map((item) => (
            <div key={item.id} className="flex gap-3 items-center">
              <div className="relative w-10 h-10 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                <Image src={item.image} alt={item.name} fill className="object-cover" />
              </div>
              <div className="flex-1 min-w-0 font-medium">
                <h4 className="font-bold text-[11px] text-foreground line-clamp-1 leading-snug">{item.name}</h4>
                <p className="text-[9px] text-muted-foreground mt-0.5">
                  {item.quantity} × ₹{item.price.toFixed(0)}
                </p>
              </div>
              <span className="text-xs font-bold text-foreground">₹{(item.price * item.quantity).toFixed(0)}</span>
            </div>
          ))}
        </div>

        {/* Coupon validation */}
        <div className="border-t border-border/40 pt-4 space-y-2">
          <label className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider block">Apply Coupon</label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g. SAVE10"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              className="flex-1 bg-muted/40 border border-border rounded-xl px-3 text-xs outline-none focus:border-primary h-9 uppercase"
            />
            <button
              type="button"
              onClick={handleApplyCoupon}
              disabled={couponLoading}
              className="bg-primary/10 hover:bg-primary hover:text-white text-primary text-xs font-bold px-3 rounded-xl transition-all h-9"
            >
              {couponLoading ? "..." : "Apply"}
            </button>
          </div>
          {couponError && <p className="text-[9px] text-destructive font-semibold">{couponError}</p>}
          {appliedCouponInfo && (
            <p className="text-[9px] text-emerald-500 font-bold flex items-center gap-0.5">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500/10" /> Coupon "{appliedCouponInfo.code}" Applied! (-₹{discount})
            </p>
          )}
        </div>

        {/* Pricing Summary */}
        <div className="border-t border-border/40 pt-4 space-y-2 text-xs font-semibold">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span>₹{cartTotal.toFixed(0)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Delivery Fee</span>
            <span>₹{deliveryFee.toFixed(0)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Packaging Fee</span>
            <span>₹{packagingFee.toFixed(0)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>GST (5%)</span>
            <span>₹{tax.toFixed(0)}</span>
          </div>
          {appliedCouponInfo && (
            <div className="flex justify-between text-emerald-500 font-bold">
              <span>Discount</span>
              <span>-₹{discount.toFixed(0)}</span>
            </div>
          )}
          
          <div className="flex justify-between text-[10px] text-orange-600 bg-orange-500/5 p-2 rounded-xl border border-orange-500/10 font-bold">
            <span>Delivery Time ETA:</span>
            <span>{estimatedDeliveryTime} Mins</span>
          </div>

          <div className="flex justify-between font-extrabold text-sm text-foreground pt-3 border-t border-dashed border-border">
            <span>Grand Total</span>
            <span className="text-primary text-base">₹{grandTotal.toFixed(0)}</span>
          </div>
        </div>
      </div>

      {/* RAZORPAY SECURE SANDBOX MODAL */}
      {showRazorpayModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative z-10 w-full max-w-sm bg-card border border-border/40 rounded-3xl p-6 shadow-2xl glass text-center animate-scale-up space-y-6">
            
            <div className="space-y-1">
              <span className="text-[9px] font-extrabold bg-primary/10 text-primary px-3 py-1 rounded-full uppercase tracking-wider">
                Razorpay Checkout Secure
              </span>
              <h3 className="font-extrabold text-base text-foreground">Processing Gateway Payment</h3>
            </div>

            {/* Connecting */}
            {gatewayStatus === "connecting" && (
              <div className="py-6 space-y-3">
                <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" />
                <p className="text-xs font-semibold text-muted-foreground">Contacting banking authorization channels...</p>
              </div>
            )}

            {/* Processing */}
            {gatewayStatus === "processing" && (
              <div className="py-6 space-y-3">
                <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto" />
                <p className="text-xs font-semibold text-muted-foreground">Reconciling signatures with Razorpay hooks...</p>
              </div>
            )}

            {/* Success */}
            {gatewayStatus === "success" && (
              <div className="py-6 space-y-3 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto shadow-md">
                  <CheckCircle className="w-7 h-7 animate-pulse" />
                </div>
                <p className="text-xs font-bold text-emerald-500">Secure Payment Authorized Successfully!</p>
              </div>
            )}

            {/* Failed */}
            {gatewayStatus === "failed" && (
              <div className="py-6 space-y-3 text-center">
                <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-7 h-7" />
                </div>
                <p className="text-xs font-bold text-red-500">Transaction Failed or Cancelled</p>
                <button
                  type="button"
                  onClick={() => setShowRazorpayModal(false)}
                  className="mt-3 text-[10px] font-bold uppercase text-primary border border-primary/20 bg-orange-500/5 px-3 py-1.5 rounded-lg"
                >
                  Retry Checkout
                </button>
              </div>
            )}

            <p className="text-[9px] text-muted-foreground leading-normal">
              This simulated sandbox gateway replicates the complete Razorpay checkout callbacks, generating dynamic receipts on capture.
            </p>
          </div>
        </div>
      )}

    </div>
  );
}
