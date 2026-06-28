import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    const result = await base44.asServiceRole.integrations.Core.InvokeLLM({
      prompt: `You are an expert invoice data extractor for a restaurant. Carefully read every part of this invoice image or document and extract ALL fields below. Be exhaustive and do not skip any line items.

Return a JSON object with these exact fields:
- vendor: supplier/vendor name (string)
- invoice_number: invoice number or ID (string)
- invoice_date: invoice date in YYYY-MM-DD format (string)
- due_date: payment due date in YYYY-MM-DD format (string)
- total_amount: the total invoice amount as a number only (no $ sign)
- category: best category guess — "Food", "Beverage", "Supplies", "Equipment", or "Services" (string)
- notes: any relevant notes from the invoice (string, optional)
- line_items: array of EVERY line item on the invoice. For EACH item extract:
  - item_name: full product name as written on invoice (string, required)
  - quantity: numeric quantity ordered (number)
  - unit: unit of measure such as lb, case, each, bottle, gallon, oz, kg (string)
  - unit_price: price per unit as a number (required)
  - line_total: total for this line as a number

CRITICAL: line_items MUST be an array of objects, not a string. Extract every single row from the invoice table.`,
      file_urls: ["https://media.base44.com/images/public/6a1d87fc96c33e98bc8a1ce8/df6cea868_IMG_1287.jpg"],
      model: "claude_sonnet_4_6",
      response_json_schema: {
        type: "object",
        properties: {
          vendor: { type: "string" },
          invoice_number: { type: "string" },
          invoice_date: { type: "string" },
          due_date: { type: "string" },
          total_amount: { type: "number" },
          category: { type: "string" },
          notes: { type: "string" },
          line_items: {
            type: "array",
            items: {
              type: "object",
              properties: {
                item_name: { type: "string" },
                quantity: { type: "number" },
                unit: { type: "string" },
                unit_price: { type: "number" },
                line_total: { type: "number" }
              },
              required: ["item_name", "unit_price"]
            }
          }
        },
        required: ["vendor", "total_amount", "line_items"]
      }
    });

    return Response.json({ result });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});