import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Upload, Loader2, CheckCircle2, AlertCircle, FileSpreadsheet } from "lucide-react";

export default function TPPImportDialog({ open, onClose, onImport }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleFile = (e) => {
    setFile(e.target.files[0]);
    setError("");
    setResult(null);
  };

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    setError("");

    const { file_url } = await base44.integrations.Core.UploadFile({ file });

    const extracted = await base44.integrations.Core.ExtractDataFromUploadedFile({
      file_url,
      json_schema: {
        type: "object",
        properties: {
          events: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string", description: "Event name or client name" },
                start: { type: "string", description: "Start date/time in ISO format YYYY-MM-DDTHH:mm:ss" },
                end: { type: "string", description: "End date/time in ISO format YYYY-MM-DDTHH:mm:ss" },
                location: { type: "string", description: "Venue or location" },
                description: { type: "string", description: "Notes, contact, guest count, or other details" },
                allDay: { type: "boolean", description: "true if no specific time" }
              }
            }
          }
        }
      }
    });

    if (extracted.status !== "success" || !extracted.output?.events?.length) {
      setError("Could not extract events from this file. Make sure it's a TPP export with event data.");
      setLoading(false);
      return;
    }

    const events = extracted.output.events;
    setResult(events);
    setLoading(false);
    onImport(events);
  };

  const handleClose = () => {
    setFile(null);
    setError("");
    setResult(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-primary" /> Import from Total Party Planner
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instructions */}
          <div className="bg-muted rounded-xl p-4 text-sm text-muted-foreground space-y-2">
            <p className="font-medium text-foreground">How to export from TPP:</p>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>Log in to <strong>Total Party Planner</strong></li>
              <li>Go to <strong>Reports</strong> or your <strong>Event List</strong></li>
              <li>Click <strong>Export</strong> and download as <strong>CSV or Excel (.xlsx)</strong></li>
              <li>Upload that file below</li>
            </ol>
          </div>

          {/* File Upload */}
          {!result && (
            <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-border rounded-xl p-8 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors">
              <Upload className="w-8 h-8 text-muted-foreground" />
              <div className="text-center">
                <p className="text-sm font-medium text-foreground">{file ? file.name : "Click to upload"}</p>
                <p className="text-xs text-muted-foreground mt-1">CSV, XLS, or XLSX files</p>
              </div>
              <input type="file" accept=".csv,.xls,.xlsx" className="hidden" onChange={handleFile} />
            </label>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg p-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {/* Success */}
          {result && (
            <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 rounded-xl p-4">
              <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground">{result.length} event{result.length !== 1 ? "s" : ""} imported successfully</p>
                <p className="text-xs text-muted-foreground mt-0.5">Events are now visible on your calendar.</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={handleClose}>
              {result ? "Close" : "Cancel"}
            </Button>
            {!result && (
              <Button onClick={handleImport} disabled={!file || loading} className="gap-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                {loading ? "Importing..." : "Import Events"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}