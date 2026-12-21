# Briefli — Judge Demo Script

1. **Landing Page (`/`)**:
   - Point out the tagline `"From vague requests to clear agreements."`, the light/dark mode toggle, and the live interactive hero demo that runs `analyzeRequest` locally without saving.
   - Click **Get started — it's free** (or **Try the demo**) to open `/demo`.
2. **Demo Role Selector (`/demo`)**:
   - Highlight the `"Demo environment — no account required."` banner.
   - Click **Open Freelancer workspace** (`/demo/freelancer`).
3. **Freelancer Analysis & Evidence Trace (`/demo/freelancer`)**:
   - Select **Website redesign** and click **Analyse request**.
   - Show **Confirmed** (`Deliverable: website`), **Unclear** (`"modern"`, `"quickly"`), and **Missing** (`Pages or screens`, `Core features`, `Deadline`, `Budget`, etc.).
   - Click `Deliverable: website` to highlight `"website"` in the original request.
   - Open **Brief** to show editable sections with `To be confirmed` for unsettled fields, then open **Questions** and click **Publish to Client Portal**.
4. **Client Portal & Response Simulator (`/demo/client`)**:
   - Click **Switch role** → **Open Client portal**.
   - Show the non-technical proposed brief (unsettled items marked `Awaiting clarification` / `To be confirmed`) and open questions.
   - Under **Try a demo response**, select **Complete response** and click **Send response**.
   - Click **Looks good** under Draft review actions.
5. **Reply Review, Automated QA & Send-Ready Pack (`/demo/freelancer`)**:
   - Switch back to Freelancer (**Open Freelancer view**).
   - Click **Inspect & match resolutions** on the pending reply, then **Accept** a proposal to watch the Brief, Questions, Quote Readiness, and Version History update.
   - Click **Run review** in **Briefli Quality Review** to inspect deterministic QA findings and jump to evidence.
   - Confirm **Client feedback (1)** appears.
   - Click **Send-ready pack** to preview and copy the Markdown/plain-text/PDF-ready project pack, then click **Reset demo** and **Confirm reset** to restore the initial state.
