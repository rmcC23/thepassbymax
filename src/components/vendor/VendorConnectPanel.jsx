import { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import {
  Upload, Link2, Mail, FileText, Plus, Check, Loader2, X, Building2
} from "lucide-react";

const CONNECT_METHODS = [
  { id: "csv",  label: "CSV Upload",      icon: Upload,   color: "#4ADE80",  desc: "Upload price sheets as CSV or Excel files" },
  { id: "pdf",  label: "PDF Price Sheet", icon: FileText, color: "#FACC15",  desc: "Upload vendor PDF invoices or price lists" },
  { id: "api",  label: "API Integration", icon: Link2,    color: "#00E5FF",  desc: "Connect directly to vendor ordering platforms" },
  { id: "email",label: "Email Invoices",  icon: Mail,     color: "#A78BFA",  desc: "Forward invoices to auto-parse pricing" },
];

const KNOWN_VENDORS = [
  "Sysco", "US Foods", "Performance Food Group", "Gordon Food Service",
  "Restaurant Depot", "Baldor Specialty Foods", "Custom / Other"
];

export default function VendorConnectPanel({ vendors, onVendorAdded }) {
  const [showForm, setShowForm] = useState(false);
  const [method, setMethod] = useState("csv");
  const [vendorName, setVendorName] = useState("");
  const [customName, setCustomName] = useState("");
  const [file, setFile] = useState(null);
  const [apiEndpoint, setApiEndpoint] = useState("");
  const [emailAlias, setEmailAlias] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const fileRef = useRef();

  async function handleConnect() {
    const name = vendorName === "Custom / Other" ? customName : vendorName;
    if (!name) return;
    setLoading(true);

    try {
      let parsedItems = [];

      if ((method === "csv" || method === "pdf") && file) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
          file_url,
          json_schema: {
            type: "object",
            properties: {
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    product_name: { type: "string" },
                    unit: { type: "string" },
                    unit_price: { type: "number" },
                    pack_size: { type: "string" },
                    category: { type: "string" },
                  }
                }
              }
            }
          }
        });
        parsedItems = result?.output?.items || [];
      }

      // Normalize product names with AI
      if (parsedItems.length > 0) {
        const normalized = await base44.integrations.Core.InvokeLLM({
          prompt: `Normalize these vendor product names to standard kitchen terminology. 
For each item, return the same array with a "normalized_name" field added.
Items: ${JSON.stringify(parsedItems.slice(0, 50))}`,
          response_json_schema: {
            type: "object",
            properties: {
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    product_name: { type: "string" },
                    normalized_name: { type: "string" },
                    unit: { type: "string" },
                    unit_price: { type: "number" },
                    pack_size: { type: "string" },
                    category: { type: "string" },
                  }
                }
              }
            }
          }
        });
        parsedItems = normalized?.items || parsedItems;
      }

      const vendor = await base44.entities.Vendor.create({
        name,
        connection_method: method,
        api_endpoint: apiEndpoint || null,
        email_alias: emailAlias || null,
        status: "active",
        last_synced: new Date().toISOString(),
        item_count: parsedItems.length,
        price_items: JSON.stringify(parsedItems.slice(0, 200)),
      });

      setSuccess(true);
      onVendorAdded?.(vendor);
      setTimeout(() => { setShowForm(false); setSuccess(false); setFile(null); setVendorName(""); setCustomName(""); }, 1500);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }

  return (
    <div>
      {/* Connected vendors */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
        {vendors.map(v => (
          <div key={v.id} className="flex items-center gap-3 px-4 py-3 rounded-xl"
            style={{ background: "rgba(74,222,128,0.06)", border: "1px solid rgba(74,222,128,0.18)" }}>
            <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: "rgba(74,222,128,0.12)" }}>
              <Building2 className="w-4 h-4" style={{ color: "#4ADE80" }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: "#E2F0FF" }}>{v.name}</p>
              <p className="text-[10px]" style={{ color: "rgba(148,185,230,0.45)" }}>
                {v.item_count || 0} items · {v.connection_method?.toUpperCase()}
              </p>
            </div>
            <Check className="w-4 h-4 shrink-0" style={{ color: "#4ADE80" }} />
          </div>
        ))}

        <button onClick={() => setShowForm(true)}
          className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl transition-all hover:opacity-80"
          style={{ background: "rgba(0,229,255,0.05)", border: "1px dashed rgba(0,229,255,0.25)", color: "#00E5FF" }}>
          <Plus className="w-4 h-4" />
          <span className="text-sm font-semibold">Connect Vendor</span>
        </button>
      </div>

      {/* Connection form */}
      {showForm && (
        <div className="rounded-2xl p-5 mt-4" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(56,189,248,0.15)" }}>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-bold" style={{ color: "#E2F0FF" }}>Connect a Vendor</p>
            <button onClick={() => setShowForm(false)}><X className="w-4 h-4" style={{ color: "rgba(148,185,230,0.4)" }} /></button>
          </div>

          {/* Vendor name */}
          <div className="mb-4">
            <label className="text-[10px] uppercase tracking-widest mb-1.5 block" style={{ color: "rgba(148,185,230,0.5)" }}>Vendor Name</label>
            <div className="flex flex-wrap gap-2">
              {KNOWN_VENDORS.map(v => (
                <button key={v} onClick={() => setVendorName(v)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                  style={{
                    background: vendorName === v ? "rgba(0,229,255,0.15)" : "rgba(255,255,255,0.04)",
                    color: vendorName === v ? "#00E5FF" : "rgba(148,185,230,0.5)",
                    border: vendorName === v ? "1px solid rgba(0,229,255,0.3)" : "1px solid rgba(56,189,248,0.08)",
                  }}>{v}</button>
              ))}
            </div>
            {vendorName === "Custom / Other" && (
              <input
                value={customName}
                onChange={e => setCustomName(e.target.value)}
                placeholder="Enter vendor name..."
                className="mt-2 w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.15)", color: "#E2F0FF" }}
              />
            )}
          </div>

          {/* Connection method */}
          <div className="mb-4">
            <label className="text-[10px] uppercase tracking-widest mb-1.5 block" style={{ color: "rgba(148,185,230,0.5)" }}>Connection Method</label>
            <div className="grid grid-cols-2 gap-2">
              {CONNECT_METHODS.map(m => {
                const Icon = m.icon;
                return (
                  <button key={m.id} onClick={() => setMethod(m.id)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all"
                    style={{
                      background: method === m.id ? `${m.color}12` : "rgba(255,255,255,0.03)",
                      border: method === m.id ? `1px solid ${m.color}35` : "1px solid rgba(56,189,248,0.08)",
                    }}>
                    <Icon className="w-4 h-4 shrink-0" style={{ color: method === m.id ? m.color : "rgba(148,185,230,0.4)" }} />
                    <div>
                      <p className="text-xs font-semibold" style={{ color: method === m.id ? "#E2F0FF" : "rgba(148,185,230,0.5)" }}>{m.label}</p>
                      <p className="text-[9px]" style={{ color: "rgba(148,185,230,0.35)" }}>{m.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Method-specific input */}
          {(method === "csv" || method === "pdf") && (
            <div className="mb-4">
              <input ref={fileRef} type="file" accept={method === "csv" ? ".csv,.xlsx" : ".pdf"} className="hidden"
                onChange={e => setFile(e.target.files[0])} />
              <button onClick={() => fileRef.current.click()}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px dashed rgba(56,189,248,0.2)", color: "rgba(148,185,230,0.6)" }}>
                <Upload className="w-4 h-4" />
                {file ? file.name : `Choose ${method.toUpperCase()} file`}
              </button>
            </div>
          )}

          {method === "api" && (
            <div className="mb-4">
              <input value={apiEndpoint} onChange={e => setApiEndpoint(e.target.value)}
                placeholder="https://api.vendor.com/prices"
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(56,189,248,0.15)", color: "#E2F0FF" }} />
            </div>
          )}

          {method === "email" && (
            <div className="mb-4 px-4 py-3 rounded-xl" style={{ background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.2)" }}>
              <p className="text-xs font-semibold mb-1" style={{ color: "#A78BFA" }}>Forward invoices to:</p>
              <p className="text-sm font-mono" style={{ color: "#E2F0FF" }}>invoices@maxos.ai</p>
              <p className="text-[10px] mt-1" style={{ color: "rgba(148,185,230,0.4)" }}>Max will auto-parse and normalize pricing from every invoice</p>
            </div>
          )}

          <button onClick={handleConnect} disabled={loading || success || !vendorName}
            className="w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40"
            style={{ background: "linear-gradient(135deg, #00E5FF, #38BDF8)", color: "#050B1E" }}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : success ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {loading ? "Connecting & Normalizing…" : success ? "Connected!" : "Connect Vendor"}
          </button>
        </div>
      )}
    </div>
  );
}