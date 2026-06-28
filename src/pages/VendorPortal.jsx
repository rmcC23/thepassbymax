import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Building2, Mail, Phone, MapPin, FileText, CheckCircle2, Clock, AlertCircle, XCircle, Download, Edit2, Search, ArrowRight, Loader2, Save, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const STATUS_CONFIG = {
  Pending:   { color: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30", icon: Clock },
  Approved:  { color: "bg-blue-500/15 text-blue-400 border-blue-500/30", icon: CheckCircle2 },
  Scheduled: { color: "bg-purple-500/15 text-purple-400 border-purple-500/30", icon: Clock },
  Paid:      { color: "bg-green-500/15 text-green-400 border-green-500/30", icon: CheckCircle2 },
  Disputed:  { color: "bg-red-500/15 text-red-400 border-red-500/30", icon: AlertCircle },
  Void:      { color: "bg-muted text-muted-foreground border-border", icon: XCircle },
};

export default function VendorPortal() {
  const [email, setEmail] = useState("");
  const [searching, setSearching] = useState(false);
  const [vendor, setVendor] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const handleLookup = async (e) => {
    e.preventDefault();
    setSearching(true);
    setNotFound(false);
    const vendors = await base44.entities.Vendor.filter({ email: email.trim().toLowerCase() });
    if (!vendors || vendors.length === 0) {
      setNotFound(true);
      setSearching(false);
      return;
    }
    const found = vendors[0];
    setVendor(found);
    setEditForm({ contact_name: found.contact_name || "", phone: found.phone || "", email: found.email || "", address: found.address || "", website: found.website || "" });
    const invs = await base44.entities.Invoice.filter({ vendor: found.name }, "-invoice_date", 100);
    setInvoices(invs || []);
    setSearching(false);
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    setSaving(true);
    await base44.entities.Vendor.update(vendor.id, editForm);
    setVendor(prev => ({ ...prev, ...editForm }));
    toast.success("Contact info updated!");
    setEditMode(false);
    setSaving(false);
  };

  const paidInvoices = invoices.filter(i => i.status === "Paid");
  const pendingInvoices = invoices.filter(i => ["Pending", "Approved", "Scheduled"].includes(i.status));
  const totalOwed = pendingInvoices.reduce((s, i) => s + (i.total_amount || 0), 0);
  const totalPaid = paidInvoices.reduce((s, i) => s + (i.total_amount || 0), 0);

  // ── Lookup Screen ──────────────────────────────────────────────────────────
  if (!vendor) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Building2 className="w-7 h-7 text-primary" />
            </div>
            <h1 className="font-display text-3xl font-bold text-foreground">Vendor Portal</h1>
            <p className="text-muted-foreground text-sm">Enter your email address to access your account, view invoice statuses, and update your contact information.</p>
          </div>

          <form onSubmit={handleLookup} className="bg-card border border-border rounded-2xl p-6 space-y-4">
            <div>
              <Label htmlFor="email">Business Email Address</Label>
              <Input
                id="email"
                type="email"
                required
                className="rounded-xl mt-1"
                placeholder="billing@yourcompany.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setNotFound(false); }}
              />
            </div>
            {notFound && (
              <p className="text-sm text-destructive bg-destructive/10 rounded-xl px-3 py-2">
                No vendor account found for that email. Please contact us directly.
              </p>
            )}
            <Button type="submit" className="w-full rounded-xl gap-2" disabled={searching}>
              {searching ? <><Loader2 className="w-4 h-4 animate-spin" /> Looking up...</> : <><Search className="w-4 h-4" /> Access My Account <ArrowRight className="w-4 h-4" /></>}
            </Button>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            Don't have an account? Contact your account manager to get set up.
          </p>
        </div>
      </div>
    );
  }

  // ── Portal Dashboard ───────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-foreground">{vendor.name}</p>
              <p className="text-xs text-muted-foreground">Vendor Portal</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => { setVendor(null); setInvoices([]); setEmail(""); }}>
            Sign Out
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-6">

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: "Total Invoices", value: invoices.length },
            { label: "Awaiting Payment", value: pendingInvoices.length },
            { label: "Amount Pending", value: `$${totalOwed.toFixed(2)}` },
            { label: "Paid (All Time)", value: `$${totalPaid.toFixed(2)}` },
          ].map(({ label, value }) => (
            <div key={label} className="bg-card border border-border rounded-2xl p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="text-xl font-bold font-display text-foreground mt-1">{value}</p>
            </div>
          ))}
        </div>

        {/* Contact Info */}
        <div className="bg-card border border-border rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-foreground">Contact Information</h2>
            {!editMode && (
              <Button variant="outline" size="sm" className="rounded-xl gap-2" onClick={() => setEditMode(true)}>
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </Button>
            )}
          </div>

          {editMode ? (
            <form onSubmit={handleSaveContact} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Contact Name</Label>
                  <Input className="rounded-xl mt-1" value={editForm.contact_name} onChange={(e) => setEditForm(p => ({ ...p, contact_name: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Phone</Label>
                  <Input className="rounded-xl mt-1" value={editForm.phone} onChange={(e) => setEditForm(p => ({ ...p, phone: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input type="email" className="rounded-xl mt-1" value={editForm.email} onChange={(e) => setEditForm(p => ({ ...p, email: e.target.value }))} />
                </div>
                <div>
                  <Label className="text-xs">Website</Label>
                  <Input className="rounded-xl mt-1" value={editForm.website} onChange={(e) => setEditForm(p => ({ ...p, website: e.target.value }))} />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs">Address</Label>
                  <Input className="rounded-xl mt-1" value={editForm.address} onChange={(e) => setEditForm(p => ({ ...p, address: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <Button type="submit" className="rounded-xl gap-2" disabled={saving}>
                  {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Changes</>}
                </Button>
                <Button type="button" variant="outline" className="rounded-xl" onClick={() => setEditMode(false)}>Cancel</Button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                { icon: Mail, label: "Email", value: vendor.email },
                { icon: Phone, label: "Phone", value: vendor.phone },
                { icon: Building2, label: "Contact", value: vendor.contact_name },
                { icon: MapPin, label: "Address", value: vendor.address },
              ].map(({ icon: Icon, label, value }) => value && (
                <div key={label} className="flex items-start gap-2 text-muted-foreground">
                  <Icon className="w-4 h-4 mt-0.5 shrink-0 text-primary/60" />
                  <div>
                    <span className="text-xs text-muted-foreground/70 block">{label}</span>
                    <span className="text-foreground">{value}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Invoice List */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-foreground">Invoices & Documents</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Track invoice statuses and download payment confirmations</p>
          </div>

          {invoices.length === 0 ? (
            <div className="p-12 text-center">
              <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No invoices on file yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {invoices.map((inv) => {
                const cfg = STATUS_CONFIG[inv.status] || STATUS_CONFIG.Pending;
                const StatusIcon = cfg.icon;
                return (
                  <div key={inv.id} className="flex items-center gap-4 px-5 py-4 hover:bg-muted/20 transition-colors">
                    <FileText className="w-8 h-8 text-muted-foreground/30 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-sm text-foreground">
                          {inv.invoice_number ? `Invoice #${inv.invoice_number}` : "Invoice"}
                        </p>
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${cfg.color}`}>
                          <StatusIcon className="w-3 h-3" />
                          {inv.status}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {inv.invoice_date && `Date: ${inv.invoice_date}`}
                        {inv.due_date && ` · Due: ${inv.due_date}`}
                        {inv.payment_date && ` · Paid: ${inv.payment_date}`}
                      </p>
                      {inv.payment_reference && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Ref: {inv.payment_reference}
                          {inv.payment_method && ` · ${inv.payment_method}`}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-sm text-foreground">${inv.total_amount?.toFixed(2) || "—"}</p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {inv.file_url && (
                        <a href={inv.file_url} target="_blank" rel="noreferrer">
                          <Button variant="outline" size="sm" className="rounded-xl gap-1.5 text-xs h-8">
                            <ExternalLink className="w-3.5 h-3.5" /> View
                          </Button>
                        </a>
                      )}
                      {inv.status === "Paid" && inv.file_url && (
                        <a href={inv.file_url} download>
                          <Button size="sm" className="rounded-xl gap-1.5 text-xs h-8">
                            <Download className="w-3.5 h-3.5" /> Receipt
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground pb-4">
          Questions about a payment? Contact your account manager directly.
        </p>
      </div>
    </div>
  );
}