import React, { useState, useEffect, useRef } from 'react';

export default function VisibilityAnalyzer() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeView, setActiveView] = useState('seo');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusIndex, setStatusIndex] = useState(0);
  const [report, setReport] = useState(null);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [reportError, setReportError] = useState(null);
  const [copied, setCopied] = useState(null);
  const [reportStatus, setReportStatus] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [keyVisible, setKeyVisible] = useState(false);
  const [keyError, setKeyError] = useState(null);
  const inputRef = useRef(null);
  const resultsRef = useRef(null);
  const reportRef = useRef(null);

  const colors = {
    bg: '#0e0d0a',
    surface: '#16140e',
    surfaceElevated: '#1c1a14',
    border: '#2a2820',
    borderBright: '#3d392c',
    text: '#ece6d3',
    textSoft: '#b8b1a0',
    textMuted: '#8a8472',
    textDim: '#5c5849',
    accent: '#c5e645',
    accentDim: '#7d8f24',
    warm: '#e88c54',
    danger: '#e85a45',
  };

  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500;700&family=Geist:wght@300;400;500;600;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
    return () => { try { document.head.removeChild(link); } catch (e) {} };
  }, []);

  useEffect(() => {
    if (result && resultsRef.current) {
      setTimeout(() => resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  }, [result]);

  const validateUrl = (input) => {
    let t = (input || '').trim();
    if (!t) return null;
    if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
    try {
      const u = new URL(t);
      if (!u.hostname.includes('.')) return null;
      return t;
    } catch { return null; }
  };

  const handleAnalyze = async () => {
    if (!apiKey.trim()) {
      setKeyError('Enter your Anthropic API key above to begin.');
      return;
    }
    setKeyError(null);

    const valid = validateUrl(url);
    if (!valid) {
      setError('Enter a valid URL — e.g. example.com');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    const msgs = [
      'Resolving target domain',
      'Crawling visible signals',
      'Querying live web index',
      'Evaluating E-E-A-T markers',
      'Mapping topical authority',
      'Computing citation viability',
      'Synthesizing visibility score',
    ];
    let i = 0;
    setStatusIndex(0);
    setStatusMessage(msgs[0]);
    const interval = setInterval(() => {
      i = (i + 1) % msgs.length;
      setStatusIndex(i);
      setStatusMessage(msgs[i]);
    }, 2200);

    try {
      const prompt = `You are a visibility analyst evaluating a website for both traditional Search Engine Optimization (SEO) and Generative Engine Optimization (GEO — readiness to be cited by AI engines like ChatGPT, Perplexity, and Google AI Overviews).

Target: ${valid}

Use web search to find real information about this website — its content, brand recognition, structure, authority, and whether it appears in AI-generated answers.

Score honestly: well-known authoritative sites (major publications, established brands, .gov/.edu) should score high; obscure or new sites should score lower with constructive recommendations. Ground every score in observable signals.

Return ONLY a valid JSON object — no markdown fences, no commentary. Use this exact schema:

{
  "domain": "string — clean domain extracted from the URL",
  "site_summary": "string — 1 to 2 sentences describing what this site is and its primary audience",
  "seo": {
    "score": <integer 0-100>,
    "verdict": "string — one short phrase like 'Industry leader' or 'Needs foundation'",
    "criteria": [
      {"name": "Technical Foundation", "score": <0-100>, "note": "max 14 words"},
      {"name": "Content & Keyword Authority", "score": <0-100>, "note": "max 14 words"},
      {"name": "Backlink Profile", "score": <0-100>, "note": "max 14 words"},
      {"name": "On-Page Structure", "score": <0-100>, "note": "max 14 words"},
      {"name": "User Experience Signals", "score": <0-100>, "note": "max 14 words"}
    ]
  },
  "geo": {
    "score": <integer 0-100>,
    "verdict": "string — one short phrase like 'Highly citable' or 'Citation-blind'",
    "criteria": [
      {"name": "Conclusion-First Architecture", "score": <0-100>, "note": "max 14 words"},
      {"name": "Schema & Structured Data", "score": <0-100>, "note": "max 14 words"},
      {"name": "E-E-A-T & Author Signals", "score": <0-100>, "note": "max 14 words"},
      {"name": "Information Density", "score": <0-100>, "note": "max 14 words"},
      {"name": "Topical Authority Network", "score": <0-100>, "note": "max 14 words"},
      {"name": "AI Citation Frequency", "score": <0-100>, "note": "max 14 words"}
    ]
  },
  "strengths": ["max 12 words", "max 12 words", "max 12 words"],
  "recommendations": [
    {"priority": "high|medium|low", "category": "SEO|GEO|Both", "title": "max 8 words", "detail": "one specific sentence — actionable, concrete"}
  ]
}

Provide 5 to 7 recommendations, prioritized.`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 3000,
          messages: [{ role: 'user', content: prompt }],
          tools: [{ type: 'web_search_20250305', name: 'web_search' }],
        }),
      });

      if (response.status === 401) throw new Error('Invalid API key. Check your key and try again.');
      if (!response.ok) throw new Error(`API ${response.status}`);
      const data = await response.json();

      const fullText = (data.content || [])
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('\n');

      const cleaned = fullText.replace(/```json/gi, '').replace(/```/g, '').trim();
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      if (start === -1 || end === -1) throw new Error('parse');
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      setResult(parsed);
      setActiveView('seo');
    } catch (err) {
      console.error('Analyze error:', err);
      setError(err.message.includes('API key') ? err.message : 'Analysis failed — the API may be busy. Try again in a moment.');
    } finally {
      clearInterval(interval);
      setLoading(false);
      setStatusMessage('');
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !loading) handleAnalyze();
  };

  const reset = () => {
    setResult(null);
    setError(null);
    setUrl('');
    setReport(null);
    setReportError(null);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const generateReport = async () => {
    if (!result) return;
    setGeneratingReport(true);
    setReportError(null);
    setReport(null);

    const rmsgs = [
      'Drafting executive summary',
      'Mapping schema templates',
      'Composing action plan',
      'Writing Claude Code playbook',
      'Finalizing markdown',
    ];
    let i = 0;
    setReportStatus(rmsgs[0]);
    const ri = setInterval(() => {
      i = (i + 1) % rmsgs.length;
      setReportStatus(rmsgs[i]);
    }, 2200);

    try {
      const prompt = `Generate a comprehensive SEO + GEO implementation report for ${result.domain} formatted for an engineer or content lead to feed directly into Claude Code.

Source analysis (use as ground truth):
${JSON.stringify(result, null, 2)}

Produce a complete Markdown document. Use proper Markdown: \`##\` and \`###\` headers, code fences with language tags, tables, and ordered/unordered lists. Be specific to this domain — generic advice is not acceptable.

Required sections, in this order:

# SEO + GEO Implementation Report — ${result.domain}

## Executive Summary
3 to 5 sentences capturing current state, gap to target, and the highest-leverage move.

## Score Snapshot
A Markdown table with columns: Track | Score | Verdict. Two rows (SEO, GEO).

## Prioritized Action Plan
Group by priority (### High Priority, ### Medium Priority, ### Low Priority). For each item include:
- **What**: one sentence
- **Why**: business or AI-citation impact
- **How**: 2 to 4 implementation steps
- **Code/Markup**: a fenced code block when applicable (JSON-LD, HTML, or shell)

## Schema Markup Templates
Three fenced \`\`\`json blocks tailored to this site: FAQPage, HowTo, ProfilePage. Use realistic field values inferred from the site's content area.

## Conclusion-First Content Template
One fenced \`\`\`markdown block showing the AutoGEO standard: H2 as a question, answer in first 60-100 words, supporting sections after.

## Internal Linking Strategy
Pillar-cluster ratio (1 pillar : 12-18 clusters), bi-directional linking pattern, and 3 to 5 example pillar topics specific to this domain.

## Monitoring Metrics
Bullet list covering Word Score, Pos Score, Overall Score, plus practical KPIs (AI citation rate, brand mentions in Perplexity/ChatGPT, schema validation pass rate, time-decay refresh cadence).

## Claude Code Execution Plan
A numbered list of 5 to 7 concrete prompts/commands. Each numbered item starts with a short heading, then a fenced \`\`\`bash block containing the actual \`claude "..."\` invocation or \`git\` command. Cover: branch creation, schema implementation, meta tag updates, author profile creation, internal linking, commit, and push.

## File Manifest
Bullet list of files Claude Code should create or modify (e.g., \`/components/SchemaFAQ.tsx\`, \`/pages/about/team/[author].tsx\`, \`/lib/schema.ts\`). Tailor to a typical Next.js or static-site setup unless the analysis suggests otherwise.

---

Output ONLY the Markdown body. No preamble. No outer code fence. Start directly with \`# SEO + GEO Implementation Report\`.`;

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 6000,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!response.ok) throw new Error(`API ${response.status}`);
      const data = await response.json();
      const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
      let cleaned = text.trim();
      if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:markdown|md)?\n?/, '').replace(/\n?```\s*$/, '');
      }
      setReport(cleaned);
      setTimeout(() => reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200);
    } catch (err) {
      console.error('Report error:', err);
      setReportError('Report generation failed. Try again in a moment.');
    } finally {
      clearInterval(ri);
      setGeneratingReport(false);
      setReportStatus('');
    }
  };

  const filename = () => {
    const safe = (result?.domain || 'site').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `seo-geo-report-${safe}.md`;
  };

  const downloadReport = () => {
    if (!report) return;
    const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = filename();
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(u);
  };

  const copyText = async (key, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); setCopied(key); setTimeout(() => setCopied(null), 1800); } catch {}
      document.body.removeChild(ta);
    }
  };

  const scoreColor = (s) => (s >= 75 ? colors.accent : s >= 50 ? colors.warm : colors.danger);
  const scoreLabel = (s) => (s >= 85 ? 'EXCELLENT' : s >= 70 ? 'STRONG' : s >= 50 ? 'DEVELOPING' : s >= 30 ? 'WEAK' : 'CRITICAL');

  // ---------- Components ----------

  const Gauge = ({ score, label, kicker }) => {
    const pct = Math.max(0, Math.min(100, score || 0));
    const radius = 90;
    const stroke = 12;
    const norm = radius - stroke / 2;
    const circ = norm * 2 * Math.PI;
    const dash = (pct / 100) * circ;
    const c = scoreColor(pct);

    return (
      <div className="flex flex-col items-center">
        <div className="relative" style={{ width: 200, height: 200 }}>
          <svg width="200" height="200" viewBox="0 0 200 200">
            <circle cx="100" cy="100" r={norm} fill="none" stroke={colors.border} strokeWidth={stroke} />
            <circle
              cx="100"
              cy="100"
              r={norm}
              fill="none"
              stroke={c}
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${circ}`}
              strokeLinecap="round"
              transform="rotate(-90 100 100)"
              style={{ transition: 'stroke-dasharray 1.6s cubic-bezier(0.16, 1, 0.3, 1)', filter: `drop-shadow(0 0 8px ${c}40)` }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 56, fontWeight: 500, color: colors.text, lineHeight: 1, letterSpacing: '-0.02em' }}>
              {pct}
            </div>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.25em', color: colors.textMuted, marginTop: 6 }}>
              / 100
            </div>
          </div>
        </div>
        <div className="mt-5 text-center">
          <div style={{ fontFamily: '"Instrument Serif", serif', fontStyle: 'italic', fontSize: 30, color: colors.text, lineHeight: 1.1 }}>
            {label}
          </div>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.22em', textTransform: 'uppercase', color: c, marginTop: 8, fontWeight: 600 }}>
            {kicker}
          </div>
        </div>
      </div>
    );
  };

  const Criterion = ({ name, score, note, idx }) => {
    const pct = Math.max(0, Math.min(100, score));
    const c = scoreColor(pct);
    return (
      <div className="py-5" style={{ borderBottom: `1px solid ${colors.border}`, animation: `fadeInUp 0.6s ease-out ${idx * 0.06}s both` }}>
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-3">
            <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: colors.textDim, letterSpacing: '0.1em' }}>
              {String(idx + 1).padStart(2, '0')}
            </span>
            <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 15, color: colors.text, fontWeight: 500 }}>{name}</div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 18, color: c, fontWeight: 600 }}>{pct}</div>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, color: colors.textDim }}>/100</div>
          </div>
        </div>
        <div className="w-full h-px relative overflow-hidden mb-2.5" style={{ backgroundColor: colors.border }}>
          <div className="h-full" style={{ width: `${pct}%`, backgroundColor: c, transition: 'width 1.4s cubic-bezier(0.16, 1, 0.3, 1)', boxShadow: `0 0 6px ${c}80` }} />
        </div>
        <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 13, color: colors.textMuted, lineHeight: 1.5, paddingLeft: 26 }}>{note}</div>
      </div>
    );
  };

  const RecCard = ({ rec, idx }) => {
    const pColor = rec.priority === 'high' ? colors.danger : rec.priority === 'medium' ? colors.warm : colors.accent;
    return (
      <div
        className="p-5"
        style={{
          backgroundColor: colors.surface,
          border: `1px solid ${colors.border}`,
          borderLeft: `2px solid ${pColor}`,
          animation: `fadeInUp 0.5s ease-out ${idx * 0.08}s both`,
        }}
      >
        <div className="flex items-center gap-2.5 mb-3">
          <span style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 9,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: pColor,
            padding: '3px 7px',
            border: `1px solid ${pColor}`,
            fontWeight: 600,
          }}>
            {rec.priority}
          </span>
          <span style={{
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 9,
            letterSpacing: '0.18em',
            color: colors.textMuted,
            textTransform: 'uppercase',
          }}>
            · {rec.category}
          </span>
        </div>
        <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 22, color: colors.text, marginBottom: 8, lineHeight: 1.2 }}>
          {rec.title}
        </div>
        <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 13.5, color: colors.textSoft, lineHeight: 1.55 }}>
          {rec.detail}
        </div>
      </div>
    );
  };

  // ---------- Layout ----------

  return (
    <div style={{ backgroundColor: colors.bg, minHeight: '100vh', color: colors.text, fontFamily: 'Geist, sans-serif' }}>
      <style>{`
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
        @keyframes slowSpin { to { transform: rotate(360deg); } }
        @keyframes blink { 50% { opacity: 0; } }
        .grain::before {
          content: ''; position: fixed; inset: 0; pointer-events: none; z-index: 1;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.4'/%3E%3C/svg%3E");
          opacity: 0.05; mix-blend-mode: overlay;
        }
        .scan-line {
          background: linear-gradient(90deg, transparent, ${colors.accent}, transparent);
          height: 1px; animation: pulse 2.4s ease-in-out infinite;
        }
        input::placeholder { color: ${colors.textDim}; }
        input:focus { outline: none; }
        button:focus { outline: none; }
        .no-scrollbar::-webkit-scrollbar { display: none; }
      `}</style>

      <div className="grain" />

      {/* TOP BAR */}
      <header className="px-6 md:px-10 py-5 flex items-center justify-between" style={{ borderBottom: `1px solid ${colors.border}`, position: 'relative', zIndex: 2 }}>
        <div className="flex items-center gap-3">
          <div style={{ width: 28, height: 28, position: 'relative' }}>
            <svg viewBox="0 0 28 28" width="28" height="28">
              <circle cx="14" cy="14" r="13" fill="none" stroke={colors.accent} strokeWidth="1" />
              <circle cx="14" cy="14" r="6" fill={colors.accent} />
              <circle cx="14" cy="14" r="2" fill={colors.bg} />
            </svg>
          </div>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 12, letterSpacing: '0.22em', color: colors.text, fontWeight: 600 }}>
            VISIBILITY/INDEX
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-6" style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.18em', color: colors.textMuted }}>
            <span>SEO · GEO · E-E-A-T</span>
            {apiKey.trim() && <span style={{ color: colors.accent }}>● LIVE</span>}
          </div>
          <button
            onClick={() => setKeyVisible(!keyVisible)}
            style={{
              background: apiKey.trim() ? colors.accentDim + '30' : colors.surface,
              border: `1px solid ${apiKey.trim() ? colors.accentDim : colors.borderBright}`,
              color: apiKey.trim() ? colors.accent : colors.textMuted,
              padding: '6px 14px',
              fontFamily: '"JetBrains Mono", monospace',
              fontSize: 10,
              letterSpacing: '0.15em',
              cursor: 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            {apiKey.trim() ? '⚿ KEY SET' : '⚿ API KEY'}
          </button>
        </div>
      </header>

      {/* API KEY PANEL */}
      {keyVisible && (
        <div style={{ borderBottom: `1px solid ${colors.border}`, backgroundColor: colors.surface, position: 'relative', zIndex: 2 }}>
          <div className="px-6 md:px-10 py-5 max-w-6xl mx-auto">
            <div className="flex items-center gap-3 mb-3">
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.22em', color: colors.textMuted }}>
                ANTHROPIC API KEY
              </div>
              <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 12, color: colors.textDim }}>
                — stored in memory only, never sent to any server except api.anthropic.com
              </div>
            </div>
            <div className="flex items-stretch" style={{ border: `1px solid ${colors.borderBright}`, backgroundColor: colors.bg, maxWidth: 600 }}>
              <div style={{ padding: '0 14px', display: 'flex', alignItems: 'center', borderRight: `1px solid ${colors.border}`, fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.15em', color: colors.textMuted }}>
                sk-
              </div>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => { setApiKey(e.target.value); setKeyError(null); }}
                placeholder="ant-api03-..."
                autoComplete="off"
                spellCheck="false"
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  padding: '14px 14px',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 14,
                  color: colors.text,
                  letterSpacing: '0.02em',
                }}
              />
              {apiKey.trim() && (
                <button
                  onClick={() => { setApiKey(''); setKeyError(null); }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: colors.textMuted,
                    padding: '0 14px',
                    fontFamily: '"JetBrains Mono", monospace',
                    fontSize: 10,
                    letterSpacing: '0.15em',
                    cursor: 'pointer',
                  }}
                >
                  CLEAR
                </button>
              )}
            </div>
            <div style={{ marginTop: 10, fontFamily: 'Geist, sans-serif', fontSize: 12, color: colors.textDim, lineHeight: 1.5 }}>
              Get your key at{' '}
              <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener noreferrer" style={{ color: colors.accent, textDecoration: 'none' }}>
                console.anthropic.com/settings/keys
              </a>
              . Requires a plan with web search access.
            </div>
          </div>
        </div>
      )}

      {/* HERO */}
      {!result && (
        <section className="px-6 md:px-10 pt-16 md:pt-24 pb-12 max-w-6xl mx-auto" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.25em', color: colors.accent, marginBottom: 32 }}>
            ⌗ AI-NATIVE VISIBILITY ANALYZER · 2026
          </div>
          <h1
            style={{
              fontFamily: '"Instrument Serif", serif',
              fontSize: 'clamp(48px, 8vw, 110px)',
              lineHeight: 0.95,
              letterSpacing: '-0.02em',
              color: colors.text,
              fontWeight: 400,
              marginBottom: 32,
            }}
          >
            Are you <em style={{ color: colors.accent }}>cited</em>
            <br />
            or merely{' '}
            <span style={{ color: colors.textMuted, textDecoration: 'line-through', textDecorationColor: colors.textDim }}>ranked</span>?
          </h1>
          <p
            style={{
              fontFamily: 'Geist, sans-serif',
              fontSize: 17,
              color: colors.textSoft,
              maxWidth: 580,
              lineHeight: 1.55,
              marginBottom: 56,
            }}
          >
            Score any website's traditional <strong style={{ color: colors.text, fontWeight: 500 }}>SEO</strong> performance and its{' '}
            <strong style={{ color: colors.text, fontWeight: 500 }}>GEO</strong> readiness — whether it survives the retrieval, understanding, and citation logic of generative engines like ChatGPT, Perplexity, and Google AI Overviews.
          </p>

          {/* INPUT */}
          <div style={{ position: 'relative', maxWidth: 720 }}>
            {keyError && (
              <div style={{ marginBottom: 14, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: colors.warm, letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: 8 }}>
                ⚿ {keyError}{' '}
                <button onClick={() => setKeyVisible(true)} style={{ background: 'none', border: 'none', color: colors.accent, cursor: 'pointer', fontFamily: 'inherit', fontSize: 'inherit', textDecoration: 'underline' }}>
                  Set key
                </button>
              </div>
            )}
            <div
              className="flex items-stretch"
              style={{
                border: `1px solid ${error ? colors.danger : colors.borderBright}`,
                backgroundColor: colors.surface,
                transition: 'border-color 0.2s',
              }}
            >
              <div style={{ padding: '0 16px', display: 'flex', alignItems: 'center', borderRight: `1px solid ${colors.border}`, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.15em', color: colors.textMuted }}>
                URL
              </div>
              <input
                ref={inputRef}
                type="text"
                value={url}
                onChange={(e) => { setUrl(e.target.value); if (error) setError(null); }}
                onKeyDown={handleKey}
                placeholder="example.com"
                autoComplete="off"
                spellCheck="false"
                disabled={loading}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  padding: '20px 16px',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 16,
                  color: colors.text,
                  letterSpacing: '0.01em',
                }}
              />
              <button
                onClick={handleAnalyze}
                disabled={loading}
                style={{
                  background: loading ? colors.border : colors.accent,
                  border: 'none',
                  color: loading ? colors.textMuted : colors.bg,
                  padding: '0 28px',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 11,
                  letterSpacing: '0.22em',
                  fontWeight: 700,
                  cursor: loading ? 'wait' : 'pointer',
                  transition: 'background 0.2s, transform 0.1s',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
                onMouseDown={(e) => !loading && (e.currentTarget.style.transform = 'scale(0.98)')}
                onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                {loading ? 'ANALYZING' : 'ANALYZE →'}
              </button>
            </div>

            {error && (
              <div style={{ marginTop: 14, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: colors.danger, letterSpacing: '0.05em' }}>
                ✗ {error}
              </div>
            )}

            {loading && (
              <div style={{ marginTop: 28, padding: 24, border: `1px solid ${colors.border}`, backgroundColor: colors.surface }}>
                <div className="scan-line mb-5" />
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.18em', color: colors.textMuted, marginBottom: 18 }}>
                  PROCESS · {String(statusIndex + 1).padStart(2, '0')}/07
                </div>
                <div style={{ fontFamily: '"Instrument Serif", serif', fontStyle: 'italic', fontSize: 28, color: colors.text }}>
                  {statusMessage}
                  <span style={{ animation: 'blink 1s step-end infinite', color: colors.accent }}>_</span>
                </div>
                <div style={{ marginTop: 18, height: 2, backgroundColor: colors.border, position: 'relative', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: `${((statusIndex + 1) / 7) * 100}%`,
                      height: '100%',
                      backgroundColor: colors.accent,
                      transition: 'width 1s ease-out',
                      boxShadow: `0 0 8px ${colors.accent}`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* WHAT WE MEASURE */}
          {!loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-px mt-20" style={{ backgroundColor: colors.border, border: `1px solid ${colors.border}` }}>
              <div style={{ backgroundColor: colors.bg, padding: 32 }}>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.22em', color: colors.textMuted, marginBottom: 18 }}>
                  /01 — SEO TRACK
                </div>
                <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 32, color: colors.text, marginBottom: 14, lineHeight: 1.15 }}>
                  The <em>ground floor</em>.
                </div>
                <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 14, color: colors.textSoft, lineHeight: 1.6 }}>
                  Technical foundation, keyword authority, backlink profile, on-page structure, UX signals. The five vectors that classical search crawlers still weigh.
                </div>
              </div>
              <div style={{ backgroundColor: colors.bg, padding: 32 }}>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.22em', color: colors.accent, marginBottom: 18 }}>
                  /02 — GEO TRACK
                </div>
                <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 32, color: colors.text, marginBottom: 14, lineHeight: 1.15 }}>
                  The <em>new floor</em>.
                </div>
                <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 14, color: colors.textSoft, lineHeight: 1.6 }}>
                  Conclusion-first architecture, schema density, E-E-A-T signals, information density, topical authority, observed AI citation frequency. The six vectors that decide whether you're synthesized or skipped.
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* RESULTS */}
      {result && (
        <section ref={resultsRef} className="px-6 md:px-10 py-12 max-w-6xl mx-auto" style={{ position: 'relative', zIndex: 2 }}>
          {/* Header line */}
          <div className="flex flex-wrap items-baseline justify-between gap-4 mb-2">
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.22em', color: colors.accent }}>
              ⌗ REPORT · {new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }).toUpperCase()}
            </div>
            <button
              onClick={reset}
              style={{
                background: 'transparent',
                border: `1px solid ${colors.border}`,
                color: colors.textSoft,
                padding: '8px 16px',
                fontFamily: '"JetBrains Mono", monospace',
                fontSize: 10,
                letterSpacing: '0.18em',
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = colors.accent; e.currentTarget.style.color = colors.accent; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = colors.border; e.currentTarget.style.color = colors.textSoft; }}
            >
              ← NEW ANALYSIS
            </button>
          </div>

          <h2
            style={{
              fontFamily: '"Instrument Serif", serif',
              fontSize: 'clamp(40px, 7vw, 78px)',
              lineHeight: 1,
              letterSpacing: '-0.02em',
              color: colors.text,
              fontWeight: 400,
              marginTop: 14,
              marginBottom: 18,
              wordBreak: 'break-word',
            }}
          >
            {result.domain}
          </h2>
          <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 16, color: colors.textSoft, maxWidth: 700, lineHeight: 1.5, marginBottom: 56 }}>
            {result.site_summary}
          </p>

          {/* GAUGES */}
          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-px mb-16"
            style={{ backgroundColor: colors.border, border: `1px solid ${colors.border}` }}
          >
            <div style={{ backgroundColor: colors.bg, padding: '48px 24px' }}>
              <Gauge score={result.seo?.score} label="SEO" kicker={`${scoreLabel(result.seo?.score)} · ${result.seo?.verdict || ''}`} />
            </div>
            <div style={{ backgroundColor: colors.bg, padding: '48px 24px' }}>
              <Gauge score={result.geo?.score} label="GEO" kicker={`${scoreLabel(result.geo?.score)} · ${result.geo?.verdict || ''}`} />
            </div>
          </div>

          {/* TABS */}
          <div className="flex items-center gap-px mb-1" style={{ backgroundColor: colors.border, border: `1px solid ${colors.border}`, width: 'fit-content' }}>
            {['seo', 'geo'].map((v) => (
              <button
                key={v}
                onClick={() => setActiveView(v)}
                style={{
                  background: activeView === v ? colors.accent : colors.bg,
                  color: activeView === v ? colors.bg : colors.textSoft,
                  border: 'none',
                  padding: '12px 24px',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 11,
                  letterSpacing: '0.22em',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                }}
              >
                {v.toUpperCase()} BREAKDOWN
              </button>
            ))}
          </div>

          {/* CRITERIA */}
          <div style={{ borderLeft: `1px solid ${colors.border}`, borderRight: `1px solid ${colors.border}`, borderBottom: `1px solid ${colors.border}`, paddingLeft: 24, paddingRight: 24, marginBottom: 64, backgroundColor: colors.bg }}>
            {(activeView === 'seo' ? result.seo?.criteria : result.geo?.criteria)?.map((c, i) => (
              <Criterion key={`${activeView}-${i}`} {...c} idx={i} />
            ))}
          </div>

          {/* STRENGTHS */}
          {result.strengths?.length > 0 && (
            <div className="mb-20">
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.22em', color: colors.accent, marginBottom: 18 }}>
                ◆ STRENGTHS
              </div>
              <h3 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 'clamp(32px, 5vw, 52px)', color: colors.text, fontWeight: 400, lineHeight: 1.05, marginBottom: 32, letterSpacing: '-0.01em' }}>
                What's <em style={{ color: colors.accent }}>working</em>.
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-px" style={{ backgroundColor: colors.border, border: `1px solid ${colors.border}` }}>
                {result.strengths.map((s, i) => (
                  <div key={i} style={{ backgroundColor: colors.bg, padding: 24, animation: `fadeInUp 0.5s ease-out ${i * 0.1}s both` }}>
                    <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 32, color: colors.accent, lineHeight: 1, marginBottom: 14 }}>
                      ◆
                    </div>
                    <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 15, color: colors.text, lineHeight: 1.5, fontWeight: 400 }}>
                      {s}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* RECOMMENDATIONS */}
          {result.recommendations?.length > 0 && (
            <div className="mb-20">
              <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.22em', color: colors.warm, marginBottom: 18 }}>
                ⚠ ACTION QUEUE
              </div>
              <h3 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 'clamp(32px, 5vw, 52px)', color: colors.text, fontWeight: 400, lineHeight: 1.05, marginBottom: 32, letterSpacing: '-0.01em' }}>
                Where to <em style={{ color: colors.warm }}>move next</em>.
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.recommendations.map((r, i) => (
                  <RecCard key={i} rec={r} idx={i} />
                ))}
              </div>
            </div>
          )}

          {/* IMPLEMENTATION REPORT */}
          <div ref={reportRef} className="mb-20" style={{ borderTop: `1px solid ${colors.border}`, paddingTop: 64 }}>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.22em', color: colors.accent, marginBottom: 18 }}>
              ⌘ IMPLEMENTATION
            </div>
            <h3 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 'clamp(32px, 5vw, 52px)', color: colors.text, fontWeight: 400, lineHeight: 1.05, marginBottom: 20, letterSpacing: '-0.01em' }}>
              Ship the <em style={{ color: colors.accent }}>fix</em>.
            </h3>
            <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 15, color: colors.textSoft, maxWidth: 680, lineHeight: 1.55, marginBottom: 32 }}>
              Generate a Claude Code-ready Markdown brief — schema templates, content patterns, file manifest, and a step-by-step execution plan. Download it, drop it into your repo, and let Claude Code push the changes to GitHub.
            </p>

            {!report && !generatingReport && (
              <button
                onClick={generateReport}
                style={{
                  background: colors.accent,
                  border: 'none',
                  color: colors.bg,
                  padding: '18px 32px',
                  fontFamily: '"JetBrains Mono", monospace',
                  fontSize: 11,
                  letterSpacing: '0.22em',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'transform 0.1s',
                }}
                onMouseDown={(e) => (e.currentTarget.style.transform = 'scale(0.98)')}
                onMouseUp={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              >
                ⌘ GENERATE REPORT →
              </button>
            )}

            {generatingReport && (
              <div style={{ padding: 24, border: `1px solid ${colors.border}`, backgroundColor: colors.surface, maxWidth: 720 }}>
                <div className="scan-line mb-5" />
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.18em', color: colors.textMuted, marginBottom: 14 }}>
                  COMPILING BRIEF
                </div>
                <div style={{ fontFamily: '"Instrument Serif", serif', fontStyle: 'italic', fontSize: 26, color: colors.text }}>
                  {reportStatus}
                  <span style={{ animation: 'blink 1s step-end infinite', color: colors.accent }}>_</span>
                </div>
              </div>
            )}

            {reportError && (
              <div style={{ marginTop: 16, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: colors.danger, letterSpacing: '0.05em' }}>
                ✗ {reportError}{' '}
                <button onClick={generateReport} style={{ background: 'none', border: 'none', color: colors.accent, cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit', fontSize: 'inherit' }}>
                  retry
                </button>
              </div>
            )}

            {report && (
              <div style={{ animation: 'fadeInUp 0.5s ease-out both' }}>
                {/* Action bar */}
                <div className="flex flex-wrap items-center gap-3 mb-5">
                  <button
                    onClick={downloadReport}
                    style={{
                      background: colors.accent,
                      border: 'none',
                      color: colors.bg,
                      padding: '12px 22px',
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: 11,
                      letterSpacing: '0.22em',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    ↓ DOWNLOAD .MD
                  </button>
                  <button
                    onClick={() => copyText('report', report)}
                    style={{
                      background: 'transparent',
                      border: `1px solid ${colors.borderBright}`,
                      color: colors.text,
                      padding: '12px 22px',
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: 11,
                      letterSpacing: '0.22em',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 10,
                      transition: 'border-color 0.2s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = colors.accent)}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = colors.borderBright)}
                  >
                    {copied === 'report' ? '✓ COPIED' : '⧉ COPY ALL'}
                  </button>
                  <button
                    onClick={generateReport}
                    style={{
                      background: 'transparent',
                      border: `1px solid ${colors.border}`,
                      color: colors.textMuted,
                      padding: '12px 22px',
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: 11,
                      letterSpacing: '0.22em',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = colors.text; e.currentTarget.style.borderColor = colors.borderBright; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = colors.textMuted; e.currentTarget.style.borderColor = colors.border; }}
                  >
                    ↻ REGENERATE
                  </button>
                  <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.18em', color: colors.textDim, marginLeft: 'auto' }}>
                    {filename()} · {(report.length / 1024).toFixed(1)}KB · {report.split('\n').length} LINES
                  </span>
                </div>

                {/* Report preview */}
                <div
                  style={{
                    backgroundColor: colors.surface,
                    border: `1px solid ${colors.border}`,
                    maxHeight: 480,
                    overflow: 'auto',
                    position: 'relative',
                  }}
                  className="no-scrollbar"
                >
                  <div style={{ position: 'sticky', top: 0, backgroundColor: colors.surfaceElevated, borderBottom: `1px solid ${colors.border}`, padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 1 }}>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: colors.danger, opacity: 0.7 }} />
                      <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: colors.warm, opacity: 0.7 }} />
                      <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: colors.accent, opacity: 0.7 }} />
                    </div>
                    <span style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.18em', color: colors.textMuted }}>
                      {filename()}
                    </span>
                    <span style={{ width: 36 }} />
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      padding: 24,
                      fontFamily: '"JetBrains Mono", monospace',
                      fontSize: 12.5,
                      lineHeight: 1.65,
                      color: colors.textSoft,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {report}
                  </pre>
                </div>

                {/* GitHub / Claude Code instructions */}
                <div className="mt-12">
                  <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.22em', color: colors.warm, marginBottom: 14 }}>
                    ⎇ PUSH TO GITHUB · VIA CLAUDE CODE
                  </div>
                  <h4 style={{ fontFamily: '"Instrument Serif", serif', fontSize: 'clamp(28px, 4vw, 40px)', color: colors.text, fontWeight: 400, lineHeight: 1.1, marginBottom: 24, letterSpacing: '-0.01em' }}>
                    Three steps. <em style={{ color: colors.warm }}>Done.</em>
                  </h4>

                  {[
                    {
                      step: '01',
                      title: 'Drop the report into your repo',
                      description: 'Move the downloaded file to the root of your project.',
                      cmd: `mv ~/Downloads/${filename()} .`,
                    },
                    {
                      step: '02',
                      title: 'Open Claude Code in the repo',
                      description: 'Launch Claude Code from the project root.',
                      cmd: `cd /path/to/your/repo && claude`,
                    },
                    {
                      step: '03',
                      title: 'Hand it the brief — let it implement and push',
                      description: 'Paste this prompt inside Claude Code. It will read the report, branch, implement, commit, and push.',
                      cmd: `Read @${filename()} and implement the High Priority items end-to-end:

1. Create branch "seo-geo/$(date +%Y%m%d)"
2. Add the JSON-LD schema templates as reusable components
3. Update meta tags and headers per the action plan
4. Create author/ProfilePage templates with E-E-A-T fields
5. Wire pillar-cluster internal links per the linking strategy
6. Run the project's lint and build to verify
7. Commit each change atomically with conventional-commit messages
8. Push the branch and open a pull request via 'gh pr create' titled "SEO+GEO: implement high-priority improvements"

Stop after each major step and summarize what you did.`,
                    },
                  ].map((item) => (
                    <div
                      key={item.step}
                      className="mb-4"
                      style={{
                        backgroundColor: colors.surface,
                        border: `1px solid ${colors.border}`,
                      }}
                    >
                      <div className="flex items-start gap-4 p-5" style={{ borderBottom: `1px solid ${colors.border}` }}>
                        <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 11, color: colors.accent, letterSpacing: '0.15em', paddingTop: 4, fontWeight: 700 }}>
                          {item.step}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontFamily: '"Instrument Serif", serif', fontSize: 22, color: colors.text, lineHeight: 1.2, marginBottom: 6 }}>
                            {item.title}
                          </div>
                          <div style={{ fontFamily: 'Geist, sans-serif', fontSize: 13.5, color: colors.textMuted, lineHeight: 1.5 }}>
                            {item.description}
                          </div>
                        </div>
                      </div>
                      <div style={{ position: 'relative' }}>
                        <pre
                          style={{
                            margin: 0,
                            padding: '18px 56px 18px 20px',
                            fontFamily: '"JetBrains Mono", monospace',
                            fontSize: 12.5,
                            lineHeight: 1.6,
                            color: colors.text,
                            backgroundColor: colors.bg,
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                          }}
                        >
                          <span style={{ color: colors.accent }}>$</span> {item.cmd}
                        </pre>
                        <button
                          onClick={() => copyText(item.step, item.cmd)}
                          style={{
                            position: 'absolute',
                            top: 12,
                            right: 12,
                            background: copied === item.step ? colors.accent : 'transparent',
                            color: copied === item.step ? colors.bg : colors.textMuted,
                            border: `1px solid ${copied === item.step ? colors.accent : colors.borderBright}`,
                            padding: '5px 10px',
                            fontFamily: '"JetBrains Mono", monospace',
                            fontSize: 9,
                            letterSpacing: '0.18em',
                            fontWeight: 700,
                            cursor: 'pointer',
                            transition: 'all 0.2s',
                          }}
                        >
                          {copied === item.step ? '✓ COPIED' : 'COPY'}
                        </button>
                      </div>
                    </div>
                  ))}

                  <div style={{ marginTop: 20, padding: 16, border: `1px dashed ${colors.border}`, fontFamily: 'Geist, sans-serif', fontSize: 13, color: colors.textMuted, lineHeight: 1.55 }}>
                    <span style={{ color: colors.warm, fontFamily: '"JetBrains Mono", monospace', fontSize: 11, letterSpacing: '0.15em' }}>NOTE · </span>
                    Claude Code uses your local <code style={{ color: colors.text, backgroundColor: colors.bg, padding: '2px 6px' }}>git</code> + <code style={{ color: colors.text, backgroundColor: colors.bg, padding: '2px 6px' }}>gh</code> credentials. Make sure <code style={{ color: colors.text, backgroundColor: colors.bg, padding: '2px 6px' }}>gh auth status</code> shows you're logged in before step 03.
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* METHOD NOTE */}
          <div style={{ borderTop: `1px solid ${colors.border}`, paddingTop: 28, marginTop: 32 }}>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.22em', color: colors.textMuted, marginBottom: 12 }}>
              ⌗ METHODOLOGY
            </div>
            <p style={{ fontFamily: 'Geist, sans-serif', fontSize: 13, color: colors.textMuted, lineHeight: 1.6, maxWidth: 720 }}>
              Scores are produced by an AI analyst with live web search across the eleven dimensions defined in the AutoGEO + E-E-A-T framework. Use this report as directional intelligence, not a substitute for log-level technical audits or month-over-month citation tracking. Re-run quarterly to monitor time decay.
            </p>
          </div>
        </section>
      )}

      {/* FOOTER */}
      <footer
        className="px-6 md:px-10 py-8 mt-12"
        style={{ borderTop: `1px solid ${colors.border}`, position: 'relative', zIndex: 2 }}
      >
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.18em', color: colors.textDim }}>
            VISIBILITY/INDEX · v1.0 · POWERED BY CLAUDE + LIVE WEB
          </div>
          <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 10, letterSpacing: '0.18em', color: colors.textDim }}>
            INFLUENCE LOGIC · 2026
          </div>
        </div>
      </footer>
    </div>
  );
}
