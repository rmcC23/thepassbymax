import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    
    // Get current user
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get the swap request from payload
    const { swapRequestId } = await req.json();
    
    if (!swapRequestId) {
      return Response.json({ error: 'Swap request ID required' }, { status: 400 });
    }

    // Fetch the swap request
    const swapRequest = await base44.entities.ShiftSwapRequest.get(swapRequestId);
    if (!swapRequest) {
      return Response.json({ error: 'Swap request not found' }, { status: 404 });
    }

    // Use Max to analyze the swap request
    const analysisPrompt = `
You are Max, an AI assistant helping with restaurant staff scheduling.

Analyze this shift swap request and provide a recommendation:

Request Details:
- Employee: ${swapRequest.requester_name}
- Current Shift: ${swapRequest.requester_shift_date} at ${swapRequest.requester_shift_time}
- Target Employee: ${swapRequest.target_name}
- Target Shift: ${swapRequest.target_shift_date} at ${swapRequest.target_shift_time}
- Reason: ${swapRequest.reason || 'Not provided'}

Consider:
1. Is the reason legitimate (illness, emergency, personal matters)?
2. Are both shifts covered (no gap in coverage)?
3. Is this a fair swap (similar roles, times)?

Provide a brief analysis and recommendation (Approve/Deny) with reasoning.
Keep it concise and professional.
    `.trim();

    const maxAnalysis = await base44.integrations.Core.InvokeLLM({
      prompt: analysisPrompt,
      model: "claude_sonnet_4_6",
    });

    // Update the swap request with Max's analysis
    await base44.entities.ShiftSwapRequest.update(swapRequestId, {
      max_analysis: maxAnalysis,
      ai_recommendation: maxAnalysis.toLowerCase().includes('approve') ? 'Approve' : 'Deny'
    });

    // Find manager(s) to notify
    const allUsers = await base44.asServiceRole.entities.User.filter({});
    const managers = allUsers.filter(u => u.role === 'admin' || u.role === 'manager');
    
    if (managers.length === 0) {
      return Response.json({ error: 'No managers found to notify' }, { status: 400 });
    }

    // Send notification to managers
    const emailBody = `
<h3>🔄 Shift Swap Request for Approval</h3>

<p><strong>Requested by:</strong> ${swapRequest.requester_name}</p>
<p><strong>Current Shift:</strong> ${swapRequest.requester_shift_date} at ${swapRequest.requester_shift_time}</p>
<p><strong>Swap with:</strong> ${swapRequest.target_name}</p>
<p><strong>Target Shift:</strong> ${swapRequest.target_shift_date} at ${swapRequest.target_shift_time}</p>
<p><strong>Reason:</strong> ${swapRequest.reason || 'Not provided'}</p>

<hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;" />

<h4>🤖 Max's Analysis:</h4>
<p style="background: #f5f5f5; padding: 15px; border-radius: 8px; font-size: 14px;">
${maxAnalysis}
</p>

<p style="margin-top: 20px;">
<strong>AI Recommendation:</strong> 
<span style="color: ${swapRequest.ai_recommendation === 'Approve' ? 'green' : 'red'}; font-weight: bold;">
  ${swapRequest.ai_recommendation}
</span>
</p>

<hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;" />

<p style="margin-top: 20px;">
Please log in to your ExpoI dashboard to review and approve/deny this request.
</p>

<p style="color: #666; font-size: 12px; margin-top: 30px;">
  This request requires your approval. Please review and make a final decision.
</p>
    `.trim();

    // Send email to all managers
    for (const manager of managers) {
      await base44.integrations.Core.SendEmail({
        to: manager.email,
        subject: `🔄 Shift Swap Request: ${swapRequest.requester_name} ↔ ${swapRequest.target_name}`,
        body: emailBody
      });
    }

    return Response.json({ 
      success: true, 
      message: `Swap request analyzed by Max and sent to ${managers.length} manager(s) for approval`,
      analysis: maxAnalysis,
      recommendation: swapRequest.ai_recommendation
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});