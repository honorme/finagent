import { useState, useRef, useEffect, useCallback } from "react";
import Head from "next/head";

// ─── Toast notification ───────────────────────────────────────────────────────
function Toast({ toasts, dismiss }) {
  if (!toasts.length) return null;
  return (
    <div style={{ position: "fixed", top: 20, right: 20, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8, pointerEvents: "none" }}>
      {toasts.map(t => (
        <div key={t.id} className="toast-in" style={{
          display: "flex", alignItems: "flex-start", gap: 10,
          background: t.type === "error" ? "#fff8f0" : t.type === "warning" ? "#fffbeb" : "#f0faf4",
          border: `1px solid ${t.type === "error" ? "#f8d5b0" : t.type === "warning" ? "#fde68a" : "#a7f3d0"}`,
          borderLeft: `3px solid ${t.type === "error" ? "var(--amber)" : t.type === "warning" ? "#d97706" : "var(--accent)"}`,
          borderRadius: 8, padding: "11px 14px", minWidth: 280, maxWidth: 360,
          boxShadow: "0 4px 16px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.07)",
          pointerEvents: "all", fontFamily: "Instrument Sans, sans-serif",
        }}>
          <span style={{ fontSize: 14, flexShrink: 0, marginTop: 1 }}>
            {t.type === "error" ? "⚠" : t.type === "warning" ? "◎" : "✓"}
          </span>
          <div style={{ flex: 1 }}>
            {t.title && <div style={{ fontSize: 12, fontWeight: 600, color: t.type === "error" ? "var(--amber)" : t.type === "warning" ? "#92400e" : "var(--accent)", marginBottom: 2 }}>{t.title}</div>}
            <div style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.45 }}>{t.message}</div>
          </div>
          <button onClick={() => dismiss(t.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted2)", fontSize: 12, padding: 0, lineHeight: 1, flexShrink: 0, alignSelf: "flex-start", marginTop: 1 }}>✕</button>
        </div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current[id]);
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const show = useCallback(({ title, message, type = "error", duration = 5000 }) => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, title, message, type }]);
    if (duration > 0) {
      timers.current[id] = setTimeout(() => dismiss(id), duration);
    }
  }, [dismiss]);

  return { toasts, show, dismiss };
}

// ─── Tool definitions ─────────────────────────────────────────────────────────
const TOOLS = [
  { name: "fx_convert", description: "Convert an amount between currencies. Supports USD, NGN, GBP, EUR, KES, GHS.", input_schema: { type: "object", properties: { amount: { type: "number" }, from_currency: { type: "string" }, to_currency: { type: "string" } }, required: ["amount", "from_currency", "to_currency"] } },
  { name: "loan_calculator", description: "Calculate monthly repayment, total interest, and total payable for a loan.", input_schema: { type: "object", properties: { principal: { type: "number" }, annual_interest_rate: { type: "number" }, term_months: { type: "number" } }, required: ["principal", "annual_interest_rate", "term_months"] } },
  { name: "risk_score", description: "Score the risk of a lending scenario 0–100.", input_schema: { type: "object", properties: { loan_amount: { type: "number" }, monthly_income: { type: "number" }, existing_debt: { type: "number" }, loan_term_months: { type: "number" }, interest_rate: { type: "number" } }, required: ["loan_amount", "monthly_income", "existing_debt", "loan_term_months", "interest_rate"] } },
  { name: "market_data", description: "Get market data for a financial instrument.", input_schema: { type: "object", properties: { symbol: { type: "string" } }, required: ["symbol"] } },
  { name: "compound_interest", description: "Calculate compound interest growth over time.", input_schema: { type: "object", properties: { principal: { type: "number" }, annual_rate: { type: "number" }, years: { type: "number" }, compounds_per_year: { type: "number" } }, required: ["principal", "annual_rate", "years"] } },
  { name: "credit_eval", description: "Evaluate creditworthiness based on income, debt, and loan request.", input_schema: { type: "object", properties: { monthly_income: { type: "number" }, existing_debt_monthly: { type: "number" }, requested_loan: { type: "number" }, employment_years: { type: "number" } }, required: ["monthly_income", "existing_debt_monthly", "requested_loan"] } },
];

// ─── Client-side tool execution ───────────────────────────────────────────────
function executeTool(name, args) {
  const FX = { USD: 1, NGN: 1580, GBP: 0.79, EUR: 0.92, KES: 129, GHS: 15.3 };
  if (name === "fx_convert") {
    const r = (FX[args.to_currency?.toUpperCase()] || 1) / (FX[args.from_currency?.toUpperCase()] || 1);
    return { converted_amount: (args.amount * r).toFixed(2), rate: r.toFixed(4), from: args.from_currency, to: args.to_currency, note: "Indicative rate" };
  }
  if (name === "loan_calculator") {
    const r = (args.annual_interest_rate / 100) / 12;
    const m = r === 0 ? args.principal / args.term_months : args.principal * r * Math.pow(1 + r, args.term_months) / (Math.pow(1 + r, args.term_months) - 1);
    return { monthly_payment: m.toFixed(2), total_payable: (m * args.term_months).toFixed(2), total_interest: (m * args.term_months - args.principal).toFixed(2) };
  }
  if (name === "risk_score") {
    const r = (args.interest_rate / 100) / 12;
    const lm = r === 0 ? args.loan_amount / args.loan_term_months : args.loan_amount * r * Math.pow(1 + r, args.loan_term_months) / (Math.pow(1 + r, args.loan_term_months) - 1);
    const dti = (args.existing_debt + lm) / args.monthly_income;
    const score = Math.round(Math.max(0, Math.min(100, 100 - dti * 120)));
    return { risk_score: score, category: score >= 75 ? "LOW RISK" : score >= 50 ? "MODERATE RISK" : score >= 30 ? "HIGH RISK" : "VERY HIGH RISK", dti_ratio: (dti * 100).toFixed(1) + "%" };
  }
  if (name === "market_data") {
    const markets = { NGSE: { index: "NGX All Share", value: "98,421.55", change: "+1.2%", trend: "Bullish" }, BTC: { asset: "Bitcoin", price_usd: "67,240", change: "+2.8%", trend: "Bullish" }, BONDS_NG: { asset: "FGN Bonds 10Y", yield: "18.5%", change: "+0.1%", trend: "Stable" } };
    return markets[args.symbol?.toUpperCase()] || { note: "Data for " + args.symbol, trend: "Neutral" };
  }
  if (name === "compound_interest") {
    const n = args.compounds_per_year || 12, r = args.annual_rate / 100;
    const fv = args.principal * Math.pow(1 + r / n, n * args.years);
    return { final_value: fv.toFixed(2), interest_earned: (fv - args.principal).toFixed(2), growth_pct: ((fv - args.principal) / args.principal * 100).toFixed(1) + "%" };
  }
  if (name === "credit_eval") {
    const dti = (args.existing_debt_monthly / args.monthly_income) * 100;
    const grade = dti < 20 ? "A" : dti < 35 ? "B" : dti < 50 ? "C" : "D";
    return { credit_grade: grade, recommendation: grade <= "B" ? "APPROVE" : grade === "C" ? "REVIEW" : "DECLINE", dti: dti.toFixed(1) + "%", max_monthly_new: (args.monthly_income * 0.35 - args.existing_debt_monthly).toFixed(2) };
  }
  return { error: "Unknown tool" };
}

// ─── Suggestions ──────────────────────────────────────────────────────────────
const SUGGESTIONS = [
  "Convert $50,000 USD to NGN and calculate loan repayments at 18% over 24 months",
  "Score the risk of a ₦2M SME loan with 18% interest over 24 months",
  "Invest ₦500,000 at 12% compounded monthly over 5 years — what do I end up with?",
  "Evaluate creditworthiness: income ₦800k/month, existing debt ₦1.2M, requesting ₦5M loan",
];

// ─── Sub-components ───────────────────────────────────────────────────────────
function ToolCard({ name, args, result }) {
  const isRisk = (k) => ["grade", "rec", "risk", "category", "recommendation"].some(w => k.includes(w));
  return (
    <div style={{ background: "var(--blue-light)", border: "1px solid #dce9f8", borderLeft: "3px solid var(--blue)", borderRadius: 8, overflow: "hidden", marginBottom: 8 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 12px", borderBottom: "1px solid #dce9f8" }}>
        <span style={{ fontFamily: "var(--mono)", fontSize: 11, fontWeight: 500, color: "var(--blue)" }}>ƒ {name}</span>
        <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--accent)", background: "var(--accent-light)", padding: "2px 7px", borderRadius: 3, border: "1px solid #c3e6d4" }}>✓ executed</span>
      </div>
      <div style={{ padding: "10px 12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0 }}>
        {[["Input", args], ["Output", result]].map(([label, data], i) => (
          <div key={label} style={{ padding: "4px 8px 4px 0", ...(i === 1 ? { paddingLeft: 12, borderLeft: "1px solid var(--border)" } : {}) }}>
            <div style={{ fontSize: 9, textTransform: "uppercase", letterSpacing: "0.8px", color: "var(--muted2)", fontWeight: 600, marginBottom: 5 }}>{label}</div>
            {Object.entries(data).map(([k, v]) => (
              <div key={k} style={{ display: "flex", gap: 6, padding: "3px 0", borderBottom: "1px solid var(--bg2)", fontSize: 11, alignItems: "baseline" }}>
                <span style={{ color: "var(--muted)", fontFamily: "var(--mono)", flexShrink: 0 }}>{k}</span>
                <span style={{ fontFamily: "var(--mono)", fontWeight: 500, color: isRisk(k) ? "var(--amber)" : i === 1 ? "var(--accent)" : "var(--blue)" }}>{String(v)}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function ThinkingBubble({ text }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "12px 16px", fontSize: 12.5, color: "var(--muted)", boxShadow: "var(--shadow)" }}>
      <span className="dots"><span /><span /><span /></span>
      {text}
    </div>
  );
}

function AnswerBubble({ html }) {
  return (
    <div
      style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "16px 18px", fontSize: 13.5, lineHeight: 1.7, color: "var(--text2)", boxShadow: "var(--shadow)" }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function ErrorBubble({ message, onRetry }) {
  return (
    <div style={{ background: "#fff8f0", border: "1px solid #f8d5b0", borderLeft: "3px solid var(--amber)", borderRadius: 10, padding: "12px 16px", boxShadow: "var(--shadow)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10 }}>
        <span style={{ fontSize: 13, color: "var(--amber)" }}>⚠</span>
        <span style={{ fontSize: 12.5, color: "var(--amber)", fontWeight: 500 }}>Request failed</span>
      </div>
      <div style={{ fontSize: 12.5, color: "var(--text2)", lineHeight: 1.5, marginBottom: 12 }}>{message}</div>
      <button
        onClick={onRetry}
        className="retry-btn"
        style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "transparent", border: "1px solid var(--amber)", borderRadius: 6, padding: "5px 11px", fontFamily: "Instrument Sans, sans-serif", fontSize: 12, fontWeight: 500, color: "var(--amber)", cursor: "pointer", transition: "all 0.15s" }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M10.5 6A4.5 4.5 0 1 1 6 1.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /><path d="M6 1.5h3v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Retry
      </button>
    </div>
  );
}

// ─── Message renderer ─────────────────────────────────────────────────────────
function MessageList({ messages, onRetry }) {
  return (
    <>
      {messages.map((m, i) => {
        if (m.role === "user") {
          return (
            <div key={i} className="msg" style={{ alignSelf: "flex-end", maxWidth: "72%" }}>
              <div style={{ background: "var(--user-bg)", color: "var(--user-text)", borderRadius: "14px 14px 3px 14px", padding: "11px 16px", fontSize: 13.5, lineHeight: 1.55 }}>
                {m.text}
              </div>
            </div>
          );
        }
        if (m.role === "tool-calls") {
          return (
            <div key={i} className="msg" style={{ alignSelf: "flex-start", maxWidth: "90%", width: "100%" }}>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.8px", textTransform: "uppercase", color: "var(--muted2)", marginBottom: 6 }}>FinAgent — Tool Calls</div>
              {m.calls.map((c, j) => <ToolCard key={j} name={c.name} args={c.args} result={c.result} />)}
            </div>
          );
        }
        if (m.role === "assistant") {
          return (
            <div key={i} className="msg" style={{ alignSelf: "flex-start", maxWidth: "90%", width: "100%" }}>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.8px", textTransform: "uppercase", color: "var(--muted2)", marginBottom: 6 }}>Summary</div>
              <AnswerBubble html={m.html} />
            </div>
          );
        }
        if (m.role === "thinking") {
          return (
            <div key={i} className="msg" style={{ alignSelf: "flex-start", maxWidth: "90%", width: "100%" }}>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.8px", textTransform: "uppercase", color: "var(--muted2)", marginBottom: 6 }}>FinAgent</div>
              <ThinkingBubble text={m.text} />
            </div>
          );
        }
        if (m.role === "error") {
          return (
            <div key={i} className="msg" style={{ alignSelf: "flex-start", maxWidth: "90%", width: "100%" }}>
              <ErrorBubble message={m.message} onRetry={onRetry} />
            </div>
          );
        }
        return null;
      })}
    </>
  );
}

// ─── Welcome Screen ───────────────────────────────────────────────────────────
function WelcomeScreen({ onEnter }) {
  const [leaving, setLeaving] = useState(false);

  function handleEnter() {
    setLeaving(true);
    setTimeout(onEnter, 600);
  }

  const features = [
    { icon: "⟳", label: "FX Convert", desc: "Live currency conversion across 6 currencies" },
    { icon: "◈", label: "Loan Calculator", desc: "Monthly repayments, interest & total payable" },
    { icon: "◎", label: "Risk Scorer", desc: "Lending risk score with DTI analysis" },
    { icon: "◇", label: "Credit Eval", desc: "Creditworthiness grading and recommendations" },
    { icon: "◑", label: "Market Data", desc: "NGX, crypto & bond market snapshots" },
    { icon: "◆", label: "Compound Growth", desc: "Investment growth projections over time" },
  ];

  return (
    <div className={leaving ? "welcome-leave" : ""} style={{
      position: "fixed", inset: 0, zIndex: 1000,
      background: "var(--bg)",
      display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: "40px 24px",
      overflow: "hidden",
    }}>
      {/* Ambient orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="orb orb-3" />

      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", maxWidth: 560, width: "100%", textAlign: "center" }}>

        {/* Logo mark */}
        <div className="logo-mark" style={{ marginBottom: 28 }}>
          <div style={{ width: 60, height: 60, background: "var(--accent)", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Lora, serif", fontWeight: 600, fontSize: 26, color: "white", boxShadow: "0 8px 32px rgba(45,106,79,0.28), 0 2px 8px rgba(45,106,79,0.15)" }}>F</div>
        </div>

        {/* Title */}
        <div className="welcome-title" style={{ fontFamily: "Lora, serif", fontWeight: 600, fontSize: "clamp(36px, 7vw, 52px)", color: "var(--text)", letterSpacing: "-1.5px", lineHeight: 1.1, marginBottom: 14 }}>
          FinAgent
        </div>

        {/* Tagline */}
        <div className="welcome-tagline" style={{ fontFamily: "Instrument Sans, sans-serif", fontSize: "clamp(14px, 2vw, 17px)", color: "var(--muted)", lineHeight: 1.6, marginBottom: 44, maxWidth: 420 }}>
          Your AI-powered financial intelligence layer — multi-tool, multi-step, built for Africa and beyond.
        </div>

        {/* Feature grid */}
        <div className="welcome-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10, width: "100%", marginBottom: 44, animationDelay: "0.28s" }}>
          {features.map((f, i) => (
            <div key={f.label} className="feature-card" style={{ animationDelay: `${0.1 + i * 0.07}s` }}>
              <div style={{ fontFamily: "Geist Mono, monospace", fontSize: 16, color: "var(--accent)", marginBottom: 6 }}>{f.icon}</div>
              <div style={{ fontFamily: "Instrument Sans, sans-serif", fontWeight: 600, fontSize: 11.5, color: "var(--text)", marginBottom: 3 }}>{f.label}</div>
              <div style={{ fontFamily: "Instrument Sans, sans-serif", fontSize: 10.5, color: "var(--muted)", lineHeight: 1.4 }}>{f.desc}</div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <button className="enter-btn welcome-cta" onClick={handleEnter} style={{
          display: "inline-flex", alignItems: "center", gap: 10,
          background: "var(--accent)", color: "white",
          border: "none", borderRadius: 10,
          padding: "14px 32px",
          fontFamily: "Instrument Sans, sans-serif", fontWeight: 600, fontSize: 15,
          cursor: "pointer", letterSpacing: "-0.2px",
          boxShadow: "0 4px 20px rgba(45,106,79,0.3), 0 1px 4px rgba(0,0,0,0.1)",
          transition: "all 0.2s",
          marginBottom: 32,
        }}>
          Start analysing
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>

        {/* Creator credit */}
        <div className="welcome-credit" style={{ fontFamily: "Instrument Sans, sans-serif", fontSize: 12, color: "var(--muted2)", display: "flex", alignItems: "center", gap: 6 }}>
          <span>Built by</span>
          <a href="https://honournosakhare.com" target="_blank" rel="noopener noreferrer" style={{
            color: "var(--muted)", textDecoration: "none", fontWeight: 500,
            borderBottom: "1px solid var(--border2)", paddingBottom: "1px",
            transition: "color 0.15s, border-color 0.15s",
          }}
            onMouseEnter={e => { e.currentTarget.style.color = "var(--accent)"; e.currentTarget.style.borderColor = "var(--accent)"; }}
            onMouseLeave={e => { e.currentTarget.style.color = "var(--muted)"; e.currentTarget.style.borderColor = "var(--border2)"; }}
          >
            Honour Nosakhare
          </a>
          <span style={{ color: "var(--border2)" }}>·</span>
          <span style={{ fontFamily: "Geist Mono, monospace", fontSize: 10.5, color: "var(--muted2)" }}>v1.0</span>
        </div>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function Home() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [input, setInput] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const { toasts, show: showToast, dismiss: dismissToast } = useToast();

  const activeSession = sessions.find(s => s.id === activeId);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => { scrollToBottom(); }, [activeSession?.displayMessages, scrollToBottom]);

  function newChat() {
    const id = Date.now().toString();
    const session = { id, title: "New conversation", displayMessages: [], apiMessages: [] };
    setSessions(prev => [session, ...prev]);
    setActiveId(id);
  }

  function updateSession(id, updater) {
    setSessions(prev => prev.map(s => s.id === id ? updater(s) : s));
  }

  function addDisplay(id, msg) {
    updateSession(id, s => ({ ...s, displayMessages: [...s.displayMessages, msg] }));
  }

  function removeLastDisplay(id) {
    updateSession(id, s => ({ ...s, displayMessages: s.displayMessages.slice(0, -1) }));
  }

  function addApi(id, msg) {
    updateSession(id, s => ({ ...s, apiMessages: [...s.apiMessages, msg] }));
  }

  async function runChat(sid, apiMessages) {
    addDisplay(sid, { role: "thinking", text: "Analysing and selecting tools…" });
    setIsRunning(true);

    try {
      const res1 = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages, tools: TOOLS, system: "You are FinAgent, an AI financial assistant. Always use tools for calculations — never estimate. After tool results, synthesise a clear concise answer with specific numbers. Be professional and direct." }),
      });
      if (!res1.ok) {
        const errData = await res1.json().catch(() => ({}));
        throw new Error(errData.error || `Request failed (${res1.status})`);
      }
      const data1 = await res1.json();

      removeLastDisplay(sid);

      const toolUses = data1.content?.filter(b => b.type === "tool_use") || [];

      if (toolUses.length > 0) {
        const toolResults = [];
        const calls = [];
        for (const tu of toolUses) {
          const result = executeTool(tu.name, tu.input);
          calls.push({ name: tu.name, args: tu.input, result });
          toolResults.push({ type: "tool_result", tool_use_id: tu.id, content: JSON.stringify(result) });
        }

        addDisplay(sid, { role: "tool-calls", calls });
        addDisplay(sid, { role: "thinking", text: "Synthesising results…" });

        const messagesWithTools = [...apiMessages, { role: "assistant", content: data1.content }, { role: "user", content: toolResults }];

        const res2 = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: messagesWithTools, tools: TOOLS, system: "You are FinAgent. Synthesise tool results into a clear, professional answer. Use **bold** for key figures. Be concise but complete." }),
        });
        if (!res2.ok) {
          const errData = await res2.json().catch(() => ({}));
          throw new Error(errData.error || `Request failed (${res2.status})`);
        }
        const data2 = await res2.json();

        removeLastDisplay(sid);

        const finalText = (data2.content?.find(b => b.type === "text")?.text || "Analysis complete.")
          .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
          .replace(/\n/g, "<br>");

        addDisplay(sid, { role: "assistant", html: finalText });
        addApi(sid, { role: "assistant", content: data1.content });
        addApi(sid, { role: "user", content: toolResults });
        addApi(sid, { role: "assistant", content: data2.content });

      } else {
        const text = (data1.content?.find(b => b.type === "text")?.text || "")
          .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
          .replace(/\n/g, "<br>");
        addDisplay(sid, { role: "assistant", html: text });
        addApi(sid, { role: "assistant", content: data1.content });
      }

    } catch (err) {
      removeLastDisplay(sid);
      const isNetwork = err instanceof TypeError && err.message === "Failed to fetch";
      const message = isNetwork ? "Could not reach the server. Check your connection and try again." : err.message;
      showToast({ title: isNetwork ? "Connection error" : "Something went wrong", message, type: "error" });
      addDisplay(sid, { role: "error", message });
    }

    setIsRunning(false);
    textareaRef.current?.focus();
  }

  async function sendMessage() {
    const query = input.trim();
    if (!query || isRunning) return;

    let sid = activeId;
    if (!sid) {
      const id = Date.now().toString();
      const session = { id, title: query.length > 38 ? query.slice(0, 38) + "…" : query, displayMessages: [], apiMessages: [] };
      setSessions(prev => [session, ...prev]);
      setActiveId(id);
      sid = id;
    } else {
      setSessions(prev => prev.map(s => {
        if (s.id === sid && s.apiMessages.filter(m => m.role === "user").length === 0) {
          return { ...s, title: query.length > 38 ? query.slice(0, 38) + "…" : query };
        }
        return s;
      }));
    }

    setInput("");
    addDisplay(sid, { role: "user", text: query });
    addApi(sid, { role: "user", content: query });

    const currentSession = sessions.find(s => s.id === sid) || { apiMessages: [] };
    const apiMessages = [...currentSession.apiMessages, { role: "user", content: query }];

    await runChat(sid, apiMessages);
  }

  async function retryLast() {
    if (isRunning || !activeId) return;
    const session = sessions.find(s => s.id === activeId);
    if (!session) return;
    // Remove the error display message
    removeLastDisplay(activeId);
    await runChat(activeId, session.apiMessages);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  function autoResize(el) {
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 130) + "px";
  }

  return (
    <>
      <Head>
        <title>FinAgent — Financial Intelligence</title>
        <meta name="description" content="AI-powered multi-tool financial agent" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Geist+Mono:wght@300;400;500&family=Instrument+Sans:ital,wght@0,400;0,500;0,600;1,400&display=swap" rel="stylesheet" />
      </Head>

      <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --bg: #f7f5f2; --bg2: #f0ede8;
          --surface: #ffffff; --surface2: #faf9f7;
          --border: #e8e3dc; --border2: #ddd7ce;
          --accent: #2d6a4f; --accent-light: #e8f4ee; --accent-mid: #52b788;
          --blue: #2563a8; --blue-light: #eff4fb;
          --amber: #b45309; --amber-light: #fef3e2;
          --text: #1a1814; --text2: #4a4540;
          --muted: #8c8078; --muted2: #b0a898;
          --user-bg: #1a1814; --user-text: #f7f5f2;
          --shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
          --shadow-md: 0 4px 12px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.05);
          --mono: 'Geist Mono', monospace;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #__next { height: 100%; font-family: 'Instrument Sans', sans-serif; background: var(--bg); color: var(--text); }
        .msg { animation: fadeUp 0.22s ease; }
        @keyframes fadeUp { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
        .dots span { display:inline-block; width:4px; height:4px; background:var(--accent-mid); border-radius:50%; margin:0 2px; animation:bounce 1.3s ease infinite; }
        .dots span:nth-child(2){animation-delay:0.18s}
        .dots span:nth-child(3){animation-delay:0.36s}
        @keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-5px)}}
        ::-webkit-scrollbar{width:5px} ::-webkit-scrollbar-track{background:transparent} ::-webkit-scrollbar-thumb{background:var(--border2);border-radius:3px}
        .sug-btn:hover { border-color: var(--accent-mid) !important; color: var(--text) !important; background: var(--surface2) !important; transform: translateX(2px); }
        .session-item:hover { background: var(--bg2) !important; }
        .new-chat-btn:hover { background: var(--bg2) !important; }
        .send-btn:hover:not(:disabled) { background: #235c41 !important; transform: scale(1.05); }
        .send-btn:active:not(:disabled) { transform: scale(0.97) !important; }
        .retry-btn:hover { background: var(--amber-light) !important; }
        /* ── Mobile ── */
        .hamburger { display: none; align-items: center; justify-content: center; background: transparent; border: 1px solid var(--border2); border-radius: 6px; width: 32px; height: 32px; cursor: pointer; flex-shrink: 0; color: var(--text2); }
        .sidebar-backdrop { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.3); z-index: 150; }
        .tools-badge { display: flex; }
        .header-subtitle { display: inline; }
        .input-hint { display: flex; }
        @media (max-width: 640px) {
          .hamburger { display: flex !important; }
          .tools-badge { display: none !important; }
          .header-subtitle { display: none !important; }
          .input-hint { display: none !important; }
          .sidebar {
            position: fixed !important; left: -240px !important; top: 0 !important; bottom: 0 !important;
            z-index: 200 !important; transition: left 0.25s ease !important;
            box-shadow: none !important; width: 220px !important;
          }
          .sidebar.sidebar-open { left: 0 !important; box-shadow: 4px 0 24px rgba(0,0,0,0.18) !important; }
          .sidebar-backdrop.sidebar-open { display: block !important; }
          .chat-messages { padding: 0 16px !important; }
          .input-area { padding: 12px 16px 16px !important; }
          .welcome-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .welcome-tagline { margin-bottom: 28px !important; }
          .enter-btn { width: 100% !important; justify-content: center !important; }
        }
        /* ── Welcome screen ── */
        @keyframes welcomeIn { from { opacity:0; } to { opacity:1; } }
        @keyframes welcomeOut { from { opacity:1; transform:scale(1); } to { opacity:0; transform:scale(1.04); } }
        @keyframes slideUp { from { opacity:0; transform:translateY(28px); } to { opacity:1; transform:translateY(0); } }
        @keyframes orbFloat { 0%,100% { transform:translateY(0) scale(1); } 50% { transform:translateY(-18px) scale(1.04); } }
        .welcome-enter { animation: welcomeIn 0.6s ease forwards; }
        .welcome-leave { animation: welcomeOut 0.55s cubic-bezier(0.4,0,0.2,1) forwards; }
        .logo-mark { animation: slideUp 0.5s ease 0.05s both; }
        .welcome-title { animation: slideUp 0.5s ease 0.12s both; }
        .welcome-tagline { animation: slideUp 0.5s ease 0.2s both; }
        .welcome-grid { animation: slideUp 0.5s ease 0.28s both; }
        .welcome-cta { animation: slideUp 0.5s ease 0.4s both; }
        .welcome-credit { animation: slideUp 0.5s ease 0.48s both; }
        .feature-card {
          animation: slideUp 0.4s ease both;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 14px 12px;
          text-align: left;
          transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
          box-shadow: var(--shadow);
        }
        .feature-card:hover { border-color: var(--accent-mid) !important; box-shadow: 0 4px 14px rgba(45,106,79,0.12) !important; }
        .enter-btn:hover { background: #235c41 !important; box-shadow: 0 6px 28px rgba(45,106,79,0.38), 0 2px 8px rgba(0,0,0,0.1) !important; transform: translateY(-1px); }
        .enter-btn:active { transform: scale(0.98) !important; }
        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(90px);
          pointer-events: none;
          animation: orbFloat 8s ease-in-out infinite;
        }
        .orb-1 { width: 500px; height: 500px; background: rgba(45,106,79,0.09); top: -180px; right: -120px; animation-delay: 0s; }
        .orb-2 { width: 380px; height: 380px; background: rgba(37,99,168,0.06); bottom: -100px; left: -80px; animation-delay: 3s; }
        .orb-3 { width: 260px; height: 260px; background: rgba(180,83,9,0.05); top: 35%; left: 25%; animation-delay: 1.5s; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
      ` }} />

      {showWelcome && <WelcomeScreen onEnter={() => setShowWelcome(false)} />}

      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>

        {/* Header */}
        <header style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)", padding: "0 16px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0, boxShadow: "var(--shadow)", zIndex: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button className="hamburger" onClick={() => setSidebarOpen(o => !o)} aria-label="Toggle history">
              <svg width="15" height="15" viewBox="0 0 15 15" fill="none"><path d="M1.5 3.5h12M1.5 7.5h12M1.5 11.5h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
            </button>
            <div style={{ width: 30, height: 30, background: "var(--accent)", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Lora, serif", fontWeight: 600, fontSize: 13, color: "white" }}>F</div>
            <div>
              <span style={{ fontFamily: "Lora, serif", fontWeight: 600, fontSize: 16, color: "var(--text)", letterSpacing: "-0.4px" }}>FinAgent</span>
              <span className="header-subtitle" style={{ fontFamily: "Instrument Sans, sans-serif", fontSize: 10.5, color: "var(--muted)", marginLeft: 4 }}>/ financial intelligence</span>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div className="tools-badge" style={{ alignItems: "center", gap: 5, background: "var(--accent-light)", border: "1px solid #c3e6d4", borderRadius: 20, padding: "4px 10px", fontSize: 11, color: "var(--accent)", fontWeight: 500 }}>
              <div style={{ width: 6, height: 6, background: "var(--accent-mid)", borderRadius: "50%", animation: "pulse 2.5s ease infinite" }} />
              6 tools active
            </div>
            <button className="new-chat-btn" onClick={newChat} style={{ background: "transparent", border: "1px solid var(--border2)", borderRadius: 6, padding: "5px 11px", fontFamily: "Instrument Sans, sans-serif", fontSize: 11.5, fontWeight: 500, color: "var(--text2)", cursor: "pointer", display: "flex", alignItems: "center", gap: 5, transition: "all 0.15s" }}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
              New chat
            </button>
          </div>
        </header>

        {/* Tools strip */}
        <div style={{ background: "var(--surface2)", borderBottom: "1px solid var(--border)", padding: "8px 24px", display: "flex", gap: 6, alignItems: "center", flexShrink: 0, overflowX: "auto" }}>
          <span style={{ fontSize: 10, color: "var(--muted2)", letterSpacing: "0.8px", textTransform: "uppercase", fontWeight: 500, marginRight: 4, flexShrink: 0 }}>Tools</span>
          {[["fx_convert", "green"], ["loan_calculator", "blue"], ["risk_score", "amber"], ["market_data", "blue"], ["compound_interest", "green"], ["credit_eval", "amber"]].map(([name, color]) => (
            <div key={name} style={{ display: "flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 4, fontFamily: "var(--mono)", fontSize: 10, flexShrink: 0, background: color === "green" ? "var(--accent-light)" : color === "blue" ? "var(--blue-light)" : "var(--amber-light)", color: color === "green" ? "var(--accent)" : color === "blue" ? "var(--blue)" : "var(--amber)", border: `1px solid ${color === "green" ? "#c3e6d4" : color === "blue" ? "#bdd3f0" : "#f4d090"}` }}>
              ⬡ {name}
            </div>
          ))}
        </div>

        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

          {/* Sidebar backdrop (mobile) */}
          <div className={`sidebar-backdrop${sidebarOpen ? " sidebar-open" : ""}`} onClick={() => setSidebarOpen(false)} />

          {/* Sidebar */}
          <aside className={`sidebar${sidebarOpen ? " sidebar-open" : ""}`} style={{ width: 220, background: "var(--surface)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", flexShrink: 0, overflow: "hidden" }}>
            <div style={{ padding: "14px 16px 10px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 10.5, fontWeight: 600, color: "var(--muted)", letterSpacing: "0.8px", textTransform: "uppercase" }}>History</div>
            </div>
            <div style={{ flex: 1, overflowY: "auto", padding: 8 }}>
              {sessions.length === 0 ? (
                <div style={{ padding: "20px 16px", textAlign: "center", color: "var(--muted2)", fontSize: 12, lineHeight: 1.5 }}>No conversations yet.<br />Start one below.</div>
              ) : sessions.map(s => (
                <div key={s.id} className="session-item" onClick={() => { setActiveId(s.id); setSidebarOpen(false); }} style={{ padding: "8px 10px", borderRadius: 6, cursor: "pointer", marginBottom: 2, background: s.id === activeId ? "var(--accent-light)" : "transparent", transition: "background 0.12s" }}>
                  <div style={{ fontSize: 12, color: s.id === activeId ? "var(--accent)" : "var(--text2)", fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.3 }}>{s.title}</div>
                  <div style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--muted2)", marginTop: 2 }}>{s.apiMessages.filter(m => m.role === "user").length} msg{s.apiMessages.filter(m => m.role === "user").length !== 1 ? "s" : ""}</div>
                </div>
              ))}
            </div>
          </aside>

          {/* Chat area */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: "var(--bg)" }}>
            <div style={{ flex: 1, overflowY: "auto", padding: "28px 0" }}>
              <div className="chat-messages" style={{ maxWidth: 700, margin: "0 auto", padding: "0 24px", display: "flex", flexDirection: "column", gap: 22 }}>

                {(!activeSession || activeSession.displayMessages.length === 0) ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 380, textAlign: "center", padding: "40px 0" }}>
                    <div style={{ width: 52, height: 52, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, marginBottom: 14, boxShadow: "var(--shadow)" }}>◈</div>
                    <div style={{ fontFamily: "Lora, serif", fontSize: 20, fontWeight: 600, color: "var(--text)", marginBottom: 6, letterSpacing: "-0.4px" }}>Ask FinAgent anything</div>
                    <div style={{ fontSize: 13, color: "var(--muted)", maxWidth: 320, lineHeight: 1.6, marginBottom: 20 }}>I'll reason through your query, select the right tools, and show every step.</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 7, width: "100%", maxWidth: 440 }}>
                      {SUGGESTIONS.map((s, i) => (
                        <button key={i} className="sug-btn" onClick={() => setInput(s)} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px 14px", fontFamily: "Instrument Sans, sans-serif", fontSize: 12.5, color: "var(--text2)", cursor: "pointer", textAlign: "left", transition: "all 0.15s", boxShadow: "var(--shadow)", display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ color: "var(--muted2)", fontSize: 11, flexShrink: 0 }}>→</span>
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <MessageList messages={activeSession.displayMessages} onRetry={retryLast} />
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Input */}
            <div className="input-area" style={{ padding: "16px 24px 20px", background: "var(--bg)", borderTop: "1px solid var(--border)", flexShrink: 0 }}>
              <div style={{ maxWidth: 700, margin: "0 auto" }}>
                <div style={{ background: "var(--surface)", border: `1.5px solid ${input ? "var(--accent-mid)" : "var(--border2)"}`, borderRadius: 12, boxShadow: "var(--shadow-md)", transition: "border-color 0.18s, box-shadow 0.18s", overflow: "hidden" }}>
                  <div style={{ display: "flex", alignItems: "flex-end" }}>
                    <textarea
                      ref={textareaRef}
                      value={input}
                      onChange={e => { setInput(e.target.value); autoResize(e.target); }}
                      onKeyDown={handleKey}
                      placeholder="Ask a financial question…"
                      rows={1}
                      style={{ flex: 1, background: "transparent", border: "none", outline: "none", fontFamily: "Instrument Sans, sans-serif", fontSize: 13.5, color: "var(--text)", padding: "13px 16px", resize: "none", minHeight: 48, maxHeight: 130, lineHeight: 1.5 }}
                    />
                    <button className="send-btn" onClick={sendMessage} disabled={isRunning || !input.trim()} style={{ flexShrink: 0, margin: "6px 8px 6px 0", background: "var(--accent)", border: "none", borderRadius: 8, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all 0.15s", opacity: (isRunning || !input.trim()) ? 0.35 : 1 }}>
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M14 8L2 2l2.5 6L2 14l12-6z" fill="white" /></svg>
                    </button>
                  </div>
                </div>
                <div className="input-hint" style={{ alignItems: "center", justifyContent: "space-between", marginTop: 8, padding: "0 2px" }}>
                  <span style={{ fontSize: 10.5, color: "var(--muted2)" }}>Agent selects tools automatically · follow-up questions supported</span>
                  <span style={{ fontFamily: "var(--mono)", fontSize: 10, color: "var(--muted2)", background: "var(--bg2)", border: "1px solid var(--border)", borderRadius: 3, padding: "1px 5px" }}>↵ send</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Toast toasts={toasts} dismiss={dismissToast} />

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.35} }
        textarea::placeholder { color: var(--muted2); }
        @keyframes toastIn { from { opacity:0; transform:translateX(12px); } to { opacity:1; transform:translateX(0); } }
        .toast-in { animation: toastIn 0.2s ease; }
      ` }} />
    </>
  );
}
