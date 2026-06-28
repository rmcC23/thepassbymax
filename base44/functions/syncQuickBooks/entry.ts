import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const clientId = Deno.env.get("QUICKBOOKS_CLIENT_ID");
    const clientSecret = Deno.env.get("QUICKBOOKS_CLIENT_SECRET");

    if (!clientId || !clientSecret) {
      return Response.json({
        error: "QuickBooks credentials not configured. Add QUICKBOOKS_CLIENT_ID and QUICKBOOKS_CLIENT_SECRET in Settings → Environment Variables."
      }, { status: 400 });
    }

    const body = await req.json();
    const { type } = body;

    // Get an access token from QuickBooks using client credentials
    const tokenRes = await fetch("https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Authorization": `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
        "Accept": "application/json",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        scope: "com.intuit.quickbooks.accounting",
      }),
    });

    if (!tokenRes.ok) {
      const err = await tokenRes.text();
      return Response.json({ error: `QuickBooks auth failed: ${err}` }, { status: 400 });
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    if (type === "invoices") {
      const invoices = await base44.entities.Invoice.list("-created_date", 50);
      // In a real integration you'd POST each invoice to QBO /v3/company/{realmId}/invoice
      // For now we return a summary of what would be pushed
      return Response.json({
        success: true,
        message: `Ready to push ${invoices.length} invoices to QuickBooks. Connect your QBO Company ID to complete setup.`,
        count: invoices.length,
      });
    }

    if (type === "sales") {
      const sales = await base44.entities.DailySales.list("-date", 30);
      return Response.json({
        success: true,
        message: `Ready to push ${sales.length} daily sales records to QuickBooks as Journal Entries.`,
        count: sales.length,
      });
    }

    if (type === "expenses") {
      return Response.json({
        success: true,
        message: "Connected to QuickBooks. Expense import requires your QBO Company (Realm) ID in settings.",
      });
    }

    return Response.json({ error: "Unknown sync type" }, { status: 400 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});