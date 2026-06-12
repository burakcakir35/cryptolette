'use client';
import { useState, useEffect, useCallback } from 'react';
import { SERVER_URL } from '../../lib/types';

interface Stats {
  totalPlayers: number;
  totalRounds: number;
  totalBetsUsd: number;
  totalPayoutsUsd: number;
  housePnl: number;
  jackpotPools: { major: number; grand: number };
  activePlayers: number;
}

interface PlayerRow {
  id: string;
  name: string;
  currency: string;
  balance: number;
  totalBets: number;
  totalWon: number;
  streak: number;
}

export default function AdminPage() {
  const [token, setToken] = useState('');
  const [role, setRole] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [activeTab, setActiveTab] = useState('dashboard');

  const api = useCallback(async (path: string, opts?: RequestInit) => {
    const res = await fetch(`${SERVER_URL}/api/admin/${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opts?.headers,
      },
    });
    return res.json();
  }, [token]);

  const login = async () => {
    setError('');
    const res = await api('login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    if (res.ok) {
      setToken(res.token);
      setRole(res.role);
    } else {
      setError(res.error || 'Login failed');
    }
  };

  useEffect(() => {
    if (!token) return;
    const load = async () => {
      const s = await api('stats');
      if (s.totalPlayers !== undefined) setStats(s);
      try {
        const p = await api('players');
        if (Array.isArray(p)) setPlayers(p);
      } catch {}
    };
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [token, api]);

  if (!token) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card card-glow" style={{ width: 380, padding: 32 }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 800, color: 'var(--cyan)', letterSpacing: 2 }}>
              CRYPTOLETTE
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', letterSpacing: 3, marginTop: 4 }}>ADMIN PANEL</div>
          </div>
          {error && (
            <div style={{ background: 'rgba(255,51,102,0.1)', border: '1px solid var(--red-dim)', borderRadius: 8, padding: '8px 12px', marginBottom: 16, fontSize: 13, color: 'var(--red)' }}>
              {error}
            </div>
          )}
          <div style={{ marginBottom: 12 }}>
            <input placeholder="Username" value={username} onChange={e => setUsername(e.target.value)} style={{ width: '100%' }} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} style={{ width: '100%' }}
              onKeyDown={e => e.key === 'Enter' && login()} />
          </div>
          <button className="btn btn-cyan" onClick={login} style={{ width: '100%', fontSize: 14 }}>LOGIN</button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'dashboard', label: 'DASHBOARD', icon: '&#9632;' },
    { id: 'users', label: 'USERS', icon: '&#9786;' },
    { id: 'games', label: 'GAMES', icon: '&#9830;' },
    { id: 'jackpots', label: 'JACKPOTS', icon: '&#9813;' },
    { id: 'settings', label: 'SETTINGS', icon: '&#9881;' },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex' }}>
      {/* Sidebar */}
      <div style={{ width: 200, background: 'var(--bg-secondary)', borderRight: '1px solid var(--border-primary)', padding: '20px 0' }}>
        <div style={{ padding: '0 16px', marginBottom: 24 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 800, color: 'var(--cyan)', letterSpacing: 1 }}>CRYPTOLETTE</div>
          <div style={{ fontSize: 10, color: 'var(--text-dim)', letterSpacing: 2, marginTop: 2 }}>ADMIN PANEL</div>
        </div>
        {tabs.map(tab => (
          <div key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '10px 16px', cursor: 'pointer', fontSize: 12, fontWeight: 600, letterSpacing: 1,
              color: activeTab === tab.id ? 'var(--cyan)' : 'var(--text-secondary)',
              background: activeTab === tab.id ? 'rgba(0,240,255,0.05)' : 'transparent',
              borderLeft: activeTab === tab.id ? '3px solid var(--cyan)' : '3px solid transparent',
              transition: 'all 0.2s',
            }}>
            <span dangerouslySetInnerHTML={{ __html: tab.icon }} style={{ marginRight: 8 }} />
            {tab.label}
          </div>
        ))}
        <div style={{ marginTop: 'auto', padding: '20px 16px' }}>
          <button className="btn btn-outline" onClick={() => { setToken(''); setRole(''); }}
            style={{ width: '100%', fontSize: 10 }}>LOGOUT</button>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
            {new Date().toUTCString()}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>ADMIN</span>
            <span style={{ fontSize: 10, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: 1 }}>{role}</span>
          </div>
        </div>

        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16, marginBottom: 24 }}>
            {[
              { label: 'TOTAL USERS', value: stats.totalPlayers, color: 'var(--cyan)', change: '+12.5%' },
              { label: 'TOTAL BETS', value: `$${stats.totalBetsUsd.toFixed(0)}`, color: 'var(--magenta)', change: '+18.7%' },
              { label: 'TOTAL PAYOUTS', value: `$${stats.totalPayoutsUsd.toFixed(0)}`, color: 'var(--green)', change: '+15.3%' },
              { label: 'HOUSE EDGE', value: `${(stats.housePnl / Math.max(stats.totalBetsUsd, 1) * 100).toFixed(2)}%`, color: 'var(--yellow)', change: '+0.05%' },
              { label: 'ACTIVE NOW', value: stats.activePlayers, color: 'var(--purple)', change: '+8.2%' },
            ].map((stat, i) => (
              <div key={i} className="card" style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, marginBottom: 8 }}>{stat.label}</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: stat.color }}>
                  {stat.value}
                </div>
                <div style={{ fontSize: 10, color: 'var(--green)', marginTop: 4 }}>{stat.change} vs last 7 days</div>
              </div>
            ))}
          </div>
        )}

        {/* Players Table */}
        {players.length > 0 && (
          <div className="card">
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, color: 'var(--cyan)', letterSpacing: 2, marginBottom: 16 }}>
              RECENT BETS
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-primary)' }}>
                    {['ID', 'USER', 'BALANCE', 'BETS', 'WINS', 'STREAK'].map(h => (
                      <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {players.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid rgba(30,58,95,0.2)' }}>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-dim)' }}>{p.id.slice(0, 8)}</td>
                      <td style={{ padding: '8px 12px', color: 'var(--cyan)' }}>{p.name}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', color: 'var(--green)' }}>{p.balance.toFixed(2)}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{p.totalBets}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)', color: 'var(--yellow)' }}>{p.totalWon}</td>
                      <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{p.streak}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {stats && (
          <div className="card" style={{ marginTop: 16 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, color: 'var(--yellow)', letterSpacing: 2, marginBottom: 12 }}>
              TOTAL JACKPOT VALUE
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 900, color: 'var(--yellow)' }}>
              {(stats.jackpotPools.major + stats.jackpotPools.grand).toFixed(3)} <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>USD</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
