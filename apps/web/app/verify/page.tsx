'use client';
import { useState } from 'react';
import { SERVER_URL } from '../../lib/types';

interface VerifyResult {
  found: boolean;
  verified?: boolean;
  round?: {
    id: string;
    number: number;
    commitHash: string;
    serverSeed: string;
    beacon: Array<{ chain: string; hash: string }>;
    resultHash: string;
    coinPool: string[];
    winningChain: string;
    winningTxid: string;
    settledAt: number;
  };
}

export default function VerifyPage() {
  const [roundId, setRoundId] = useState('');
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(false);

  const verify = async () => {
    if (!roundId) return;
    setLoading(true);
    try {
      const res = await fetch(`${SERVER_URL}/api/verify/${roundId}`);
      const data = await res.json();
      setResult(data);
    } catch {
      setResult({ found: false });
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: '100vh', padding: '40px 24px', maxWidth: 800, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <a href="/" style={{ textDecoration: 'none' }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--cyan)', letterSpacing: 2 }}>
            CRYPTOLETTE
          </div>
        </a>
        <div style={{ fontSize: 12, color: 'var(--text-secondary)', letterSpacing: 3, marginTop: 4 }}>
          PROVABLY FAIR VERIFICATION
        </div>
      </div>

      <div className="card card-glow" style={{ marginBottom: 24 }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, color: 'var(--cyan)', letterSpacing: 2, marginBottom: 12 }}>
          VERIFY ROUND
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            placeholder="Enter Round ID..."
            value={roundId}
            onChange={e => setRoundId(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && verify()}
            style={{ flex: 1 }}
          />
          <button className="btn btn-cyan" onClick={verify} disabled={loading}>
            {loading ? 'VERIFYING...' : 'VERIFY'}
          </button>
        </div>
      </div>

      {result && !result.found && (
        <div className="card" style={{ textAlign: 'center', color: 'var(--red)' }}>
          Round not found. Please check the Round ID.
        </div>
      )}

      {result?.found && result.round && (
        <div className="card card-glow">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 20 }}>
            <span style={{
              fontSize: 24,
              color: result.verified ? 'var(--green)' : 'var(--red)',
            }}>
              {result.verified ? '\u2713' : '\u2717'}
            </span>
            <span style={{
              fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800,
              color: result.verified ? 'var(--green)' : 'var(--red)',
              letterSpacing: 2,
            }}>
              {result.verified ? 'VERIFIED' : 'VERIFICATION FAILED'}
            </span>
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {[
              { label: 'Round Number', value: `#${result.round.number}` },
              { label: 'Commit Hash', value: result.round.commitHash },
              { label: 'Server Seed', value: result.round.serverSeed },
              { label: 'Result Hash', value: result.round.resultHash },
              { label: 'Winning Chain', value: result.round.winningChain },
              { label: 'Winning TXID', value: result.round.winningTxid },
            ].map((item, i) => (
              <div key={i} style={{ borderBottom: '1px solid rgba(30,58,95,0.3)', paddingBottom: 8 }}>
                <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, marginBottom: 4 }}>
                  {item.label.toUpperCase()}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-primary)', wordBreak: 'break-all' }}>
                  {item.value}
                </div>
              </div>
            ))}

            <div>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, marginBottom: 8 }}>BEACON HASHES</div>
              {result.round.beacon.map((b, i) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 4, fontSize: 11 }}>
                  <span style={{ color: 'var(--cyan)', fontWeight: 700, minWidth: 40 }}>{b.chain}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', wordBreak: 'break-all' }}>{b.hash}</span>
                </div>
              ))}
            </div>

            <div>
              <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, marginBottom: 8 }}>COIN POOL (20)</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {result.round.coinPool.map((c, i) => (
                  <span key={i} style={{
                    padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 700, letterSpacing: 1,
                    background: c === result.round!.winningChain ? 'rgba(0,255,136,0.15)' : 'rgba(0,240,255,0.05)',
                    border: `1px solid ${c === result.round!.winningChain ? 'var(--green)' : 'var(--border-primary)'}`,
                    color: c === result.round!.winningChain ? 'var(--green)' : 'var(--text-secondary)',
                  }}>
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
