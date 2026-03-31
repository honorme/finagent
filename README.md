# FinAgent

AI-powered multi-tool financial intelligence agent. Built with Next.js + Anthropic Claude.

## Tools
- `fx_convert` — Currency conversion
- `loan_calculator` — Loan repayment calculations
- `risk_score` — Lending risk assessment
- `market_data` — Market data lookup
- `compound_interest` — Investment growth projections
- `credit_eval` — Creditworthiness evaluation

## Local setup

```bash
npm install
# Add your key to .env.local:
# ANTHROPIC_API_KEY=your_key_here
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel

1. Push this repo to GitHub
2. Go to vercel.com → New Project → Import your repo
3. Add environment variable: `ANTHROPIC_API_KEY` = your key
4. Deploy

That's it. Vercel auto-deploys on every push to main.

## Built by
Honour Nosakhare — [honournosakhare.com](https://honournosakhare.com)
