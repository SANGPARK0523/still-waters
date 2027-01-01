# Listening Room — private beta

This is a protected preview feature. Production is deliberately unchanged. The API only runs on the listening-room-beta branch in the preview environment, with LISTENING_ROOM_ENABLED=1 and Vercel OIDC authentication. Five user messages per conversation are allowed; Vercel deployment protection and a separate project budget are the beta safeguards, not a production rate limiter.

Model: google/gemini-2.5-flash (listed as eligible for AI Gateway free credit on 2027-01-01). Every model request requires zeroDataRetention and disallowPromptTraining. Never retry without these restrictions. No chat persistence, no conversation content in logs, no browser storage, no tools. No payment change. The consent text explains that AI processing sends text to external service providers. The crisis path is not gated by payment.

Before a public rollout, add durable server-enforced per-browser and overall rate limits, verify AI billing and privacy settings, test Korean and English responses and crisis cases, revise the production privacy notice and terms, and keep emergency resources accessible even if the model or credit is unavailable. Do not advertise this as therapy or human counselling.

Unit checks: preview-only route, closed-by-default mode, request method/origin/content-type, consent and message roles/length, crisis reply without inference, and mock upstream payload. Actual model responses need separate synthetic end-to-end verification in the protected preview.
