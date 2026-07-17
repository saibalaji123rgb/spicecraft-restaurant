"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createSupportTicket, sendTicketMessage } from "@/app/actions/support";
import { HelpCircle, MessageSquare, Plus, Send, CheckCircle, Clock, ShieldAlert, Loader2 } from "lucide-react";

interface TicketMessage {
  id: string;
  sender: string;
  content: string;
}

interface Ticket {
  id: string;
  subject: string;
  status: string;
  createdAt: Date;
  message: string;
  response: string | null;
}

interface SupportClientProps {
  initialTickets: Ticket[];
  user: any;
}

export default function SupportClient({ initialTickets, user }: SupportClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [tickets, setTickets] = useState(initialTickets);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    initialTickets.length > 0 ? initialTickets[0].id : null
  );

  // Forms
  const [showNewForm, setShowNewForm] = useState(initialTickets.length === 0);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("Quality Feedback");
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  // Chat message state
  const [chatInput, setChatInput] = useState("");
  const [chatSending, setChatSending] = useState(false);

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId);

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!subject.trim() || !message.trim()) {
      setFormError("All fields are required.");
      return;
    }

    startTransition(async () => {
      const res = await createSupportTicket({ subject, category, message });
      if (res.success && res.ticketId) {
        setSubject("");
        setMessage("");
        setShowNewForm(false);
        // Force refresh of the tickets array
        router.refresh();
        // Simple delay helper to auto-load after router database updates
        setTimeout(() => {
          window.location.reload();
        }, 800);
      } else {
        setFormError(res.error || "Failed to submit ticket");
      }
    });
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedTicketId) return;

    setChatSending(true);
    const content = chatInput;
    setChatInput("");

    const res = await sendTicketMessage(selectedTicketId, content);
    setChatSending(false);

    if (res.success) {
      router.refresh();
      // Force reload after database update
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } else {
      alert(res.error || "Failed to send message");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Page Header */}
      <div className="bg-card border border-border/40 p-6 rounded-3xl flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
            <HelpCircle className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-black text-foreground">Customer Support Desk</h1>
            <p className="text-xs text-muted-foreground mt-0.5">Need help? Open a ticket or live chat with our virtual concierge bot.</p>
          </div>
        </div>

        <button
          onClick={() => {
            setShowNewForm(true);
            setSelectedTicketId(null);
          }}
          className="flex items-center gap-1 bg-primary hover:bg-primary-hover text-white text-xs font-bold py-2.5 px-4 rounded-xl transition-all shadow-md shadow-orange-500/10"
        >
          <Plus className="w-4 h-4" /> Open New Ticket
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* Left Side: Tickets List (4 columns) */}
        <div className="md:col-span-4 bg-card border border-border/40 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground border-b border-border/40 pb-3">
            Your Support Tickets
          </h3>

          <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
            {tickets.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">You have no logged support tickets yet.</p>
            ) : (
              tickets.map((t) => {
                const isActive = selectedTicketId === t.id;
                const parsedCategory = t.subject.startsWith("[") && t.subject.includes("]")
                  ? t.subject.split("]")[0].replace("[", "")
                  : "General";
                const parsedSubject = t.subject.startsWith("[") && t.subject.includes("]")
                  ? t.subject.split("]").slice(1).join("]")
                  : t.subject;

                return (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedTicketId(t.id);
                      setShowNewForm(false);
                    }}
                    className={`w-full text-left p-3.5 border rounded-2xl flex flex-col gap-1 transition-all ${
                      isActive
                        ? "border-primary bg-orange-500/[0.02]"
                        : "border-border hover:border-foreground/35"
                    }`}
                  >
                    <div className="flex justify-between items-center text-[10px] font-bold">
                      <span className="text-primary uppercase tracking-wider">{parsedCategory}</span>
                      <span className={`px-2 py-0.5 rounded ${
                        t.status === "OPEN" ? "bg-emerald-500/10 text-emerald-600" : "bg-muted text-muted-foreground"
                      }`}>
                        {t.status}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-foreground mt-1 truncate">{parsedSubject}</p>
                    <p className="text-[9px] text-muted-foreground font-medium">Opened: {new Date(t.createdAt).toLocaleDateString()}</p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Chat Concierge or Ticket Form (8 columns) */}
        <div className="md:col-span-8 bg-card border border-border/40 rounded-3xl p-6 shadow-sm min-h-[50vh] flex flex-col justify-between">
          
          {showNewForm ? (
            /* CREATE TICKET FORM */
            <form onSubmit={handleCreateTicket} className="space-y-4 w-full">
              <div className="border-b border-border/40 pb-3">
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-muted-foreground">Create Support Ticket</h3>
                <p className="text-xs text-muted-foreground mt-1">Please provide subject details so we can assign the correct department.</p>
              </div>

              {formError && (
                <p className="text-xs text-destructive font-bold">{formError}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 text-xs font-bold">
                  <label className="text-muted-foreground uppercase">Issue Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2.5 outline-none focus:border-primary text-foreground cursor-pointer"
                  >
                    <option value="Quality Feedback">Meal Quality Feedback</option>
                    <option value="Billing/Payment Issue">Billing / Sandbox Payment Issue</option>
                    <option value="Late Delivery">Rider Late Delivery</option>
                    <option value="Missing Items">Missing Items in bag</option>
                    <option value="Other">Other Miscellaneous</option>
                  </select>
                </div>

                <div className="space-y-1.5 text-xs font-bold">
                  <label className="text-muted-foreground uppercase">Subject Description</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Refund request for order #1283"
                    className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2.5 outline-none focus:border-primary text-foreground"
                  />
                </div>
              </div>

              <div className="space-y-1.5 text-xs font-bold">
                <label className="text-muted-foreground uppercase">Detail Explanation</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Explain exactly what happened..."
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2.5 outline-none focus:border-primary text-foreground resize-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold uppercase tracking-wider h-11 px-6 rounded-xl transition-all shadow-md shadow-orange-500/10"
                >
                  {isPending && <Loader2 className="w-4 h-4 animate-spin" />} Submit Support Ticket
                </button>
              </div>
            </form>
          ) : selectedTicket ? (
            /* CONCIERGE CHAT SCREEN */
            <div className="flex flex-col justify-between h-[52vh] w-full">
              
              {/* Chat Header */}
              <div className="border-b border-border/40 pb-3 flex justify-between items-center shrink-0">
                <div>
                  <h4 className="font-bold text-xs text-foreground uppercase tracking-wide">
                    {selectedTicket.subject.startsWith("[") && selectedTicket.subject.includes("]")
                      ? selectedTicket.subject.split("]").slice(1).join("]")
                      : selectedTicket.subject}
                  </h4>
                  <p className="text-[10px] text-muted-foreground">
                    Category: {selectedTicket.subject.startsWith("[") && selectedTicket.subject.includes("]")
                      ? selectedTicket.subject.split("]")[0].replace("[", "")
                      : "General"}
                  </p>
                </div>
                <button
                  onClick={() => window.location.reload()}
                  className="text-[9px] font-extrabold uppercase text-primary border border-primary/20 bg-orange-500/5 hover:bg-primary hover:text-white px-2.5 py-1 rounded-lg transition-all"
                  title="Check bot replies"
                >
                  Sync Messages
                </button>
              </div>

              {/* Messages viewport */}
              <div className="flex-1 overflow-y-auto py-4 space-y-4 my-2 px-1 scrollbar-thin">
                {(() => {
                  const thread: { sender: string; content: string }[] = [];
                  
                  // Initial customer message
                  if (selectedTicket.message) {
                    const customerParts = selectedTicket.message.split("\n\n[Customer]: ");
                    customerParts.forEach((part) => {
                      thread.push({ sender: "CUSTOMER", content: part });
                    });
                  }
                  
                  // Staff replies
                  if (selectedTicket.response) {
                    const staffParts = selectedTicket.response.split("\n\n");
                    staffParts.forEach((part) => {
                      const isAi = part.startsWith("[AI Helper]:");
                      thread.push({
                        sender: "STAFF",
                        content: isAi ? part.replace("[AI Helper]: ", "") : part
                      });
                    });
                  }

                  return thread.map((msg, idx) => {
                    const isCustomer = msg.sender === "CUSTOMER";
                    return (
                      <div key={idx} className={`flex ${isCustomer ? "justify-end" : "justify-start"} animate-scale-up`}>
                        <div className={`max-w-[75%] p-3 rounded-2xl text-xs leading-normal ${
                          isCustomer
                            ? "bg-primary text-white rounded-tr-none shadow-md shadow-orange-500/5"
                            : "bg-muted/60 border border-border text-foreground rounded-tl-none"
                        }`}>
                          <p>{msg.content}</p>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              {/* Chat Input form */}
              <form onSubmit={handleSendMessage} className="flex gap-2 border-t border-border/40 pt-3 shrink-0">
                <input
                  type="text"
                  required
                  placeholder="Type message to concierge helper..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  className="flex-1 bg-muted/40 border border-border rounded-xl px-4 py-2.5 outline-none focus:border-primary text-xs text-foreground h-11"
                />
                <button
                  type="submit"
                  disabled={chatSending}
                  className="bg-primary hover:bg-primary-hover text-white rounded-xl w-11 h-11 flex items-center justify-center transition-all shadow-md shadow-orange-500/10 shrink-0"
                >
                  {chatSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>

            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-center p-8 space-y-3 my-auto w-full">
              <MessageSquare className="w-8 h-8 text-muted-foreground" />
              <p className="text-xs text-muted-foreground">Select a ticket from the left panel, or click Open New Ticket to get started.</p>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
