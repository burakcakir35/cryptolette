'use client';
import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useGame } from '../lib/useGame';
import { HEX_CHARS, CURRENCY_SYMBOL, Currency } from '../lib/types';

const MULTIPLIERS = [
  { chars: 1, label: '7x', value: 7, cls: 'x7', desc: 'WIN 7.00x' },
  { chars: 2, label: '77x', value: 77, cls: 'x77', desc: 'WIN 77.00x' },
  { chars: 3, label: '777x', value: 777, cls: 'x777', desc: 'WIN 777.00x' },
  { chars: 4, label: '7777x', value: 7777, cls: 'x7777', desc: 'WIN 7,777.00x' },
  { chars: 5, label: '77777x', value: 77777, cls: 'x77777', desc: 'WIN 77,777.00x' },
];

function generateFakeTxids(count: number): string[] {
  const txids: string[] = [];
  for (let i = 0; i < count; i++) {
    let h = '0x';
    for (let j = 0; j < 64; j++) h += '0123456789abcdef'[Math.floor(Math.random() * 16)];
    txids.push(h);
  }
  return txids;
}

function isDigit(c: string): boolean {
  return c >= '0' && c <= '9';
}

export default function GamePage() {
  const { connected, player, state, lastResult, myResult, limits, placeBet } = useGame();
  const [selectedChars, setSelectedChars] = useState<string[]>([]);
  const [betAmount, setBetAmount] = useState(100);
  const [activeMultiplier, setActiveMultiplier] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const [toast, setToast] = useState<{ msg: string; type: 'win' | 'lose' | 'info' } | null>(null);
  const [showWinner, setShowWinner] = useState(false);
  const [recentResults, setRecentResults] = useState<Array<{ char: string; roundNum: number }>>([]); 
  const [spinnerActive, setSpinnerActive] = useState(false);
  const [spinnerTxids, setSpinnerTxids] = useState<string[]>([]);
  const [spinnerHighlight, setSpinnerHighlight] = useState(-1);
  const [spinnerDone, setSpinnerDone] = useState(false);
  const spinTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!state?.phaseEndAt) return;
    const tick = () => {
      const remaining = Math.max(0, state.phaseEndAt - Date.now());
      setCountdown(remaining);
    };
    tick();
    const interval = setInterval(tick, 100);
    return () => clearInterval(interval);
  }, [state?.phaseEndAt]);

  useEffect(() => {
    if (state?.phase === 'locking') {
      const fakeTxids = generateFakeTxids(30);
      setSpinnerTxids(fakeTxids);
      setSpinnerActive(true);
      setSpinnerDone(false);
      setSpinnerHighlight(-1);
      setShowWinner(false);

      let idx = 0;
      const interval = setInterval(() => {
        setSpinnerHighlight(idx % fakeTxids.length);
        idx++;
      }, 80);
      spinTimerRef.current = interval;

      return () => clearInterval(interval);
    }
  }, [state?.phase]);

  useEffect(() => {
    if (state?.phase === 'result' && state.winningTxid) {
      if (spinTimerRef.current) clearInterval(spinTimerRef.current);

      const winTxid = state.winningTxid;
      setSpinnerTxids(prev => {
        const arr = [...prev];
        const insertIdx = Math.min(Math.floor(arr.length / 2) + 2, arr.length - 1);
        arr[insertIdx] = winTxid;
        return arr;
      });

      let slowIdx = 0;
      const totalSteps = 20;
      const slowInterval = setInterval(() => {
        slowIdx++;
        setSpinnerHighlight(prev => (prev + 1) % 30);
        if (slowIdx >= totalSteps) {
          clearInterval(slowInterval);
          setSpinnerTxids(prev => {
            const winIdx = prev.indexOf(winTxid);
            return winIdx >= 0 ? prev : [...prev.slice(0, 15), winTxid, ...prev.slice(16)];
          });
          setSpinnerHighlight(prev => {
            return prev;
          });
          setTimeout(() => {
            setSpinnerDone(true);
            setShowWinner(true);
            setTimeout(() => setSpinnerActive(false), 2000);
          }, 300);
        }
      }, 100 + slowIdx * 30);

      const lastChar = winTxid[winTxid.length - 1];
      setRecentResults(prev => [
        { char: lastChar, roundNum: state.roundNumber },
        ...prev.slice(0, 9),
      ]);
    } else if (state?.phase === 'betting') {
      setShowWinner(false);
      setSpinnerActive(false);
      setSpinnerDone(false);
    }
  }, [state?.phase, state?.winningTxid, state?.roundNumber]);

  useEffect(() => {
    if (state?.phase === 'betting') {
      setSelectedChars([]);
      setActiveMultiplier(0);
    }
  }, [state?.phase, state?.roundId]);

  useEffect(() => {
    if (myResult) {
      if (myResult.bet.won) {
        setToast({ msg: `WIN! +${myResult.bet.payout.toFixed(2)} (${myResult.bet.multiplier.toFixed(0)}x)`, type: 'win' });
      } else {
        setToast({ msg: `Lost -${myResult.bet.amount.toFixed(2)}`, type: 'lose' });
      }
      const t = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(t);
    }
  }, [myResult]);

  const handleHexClick = useCallback((char: string) => {
    if (state?.phase !== 'betting') return;
    const maxChars = MULTIPLIERS[activeMultiplier]?.chars || 1;
    setSelectedChars(prev => {
      if (prev.length >= maxChars) return prev;
      return [...prev, char];
    });
  }, [state?.phase, activeMultiplier]);

  const handlePlaceBet = useCallback(async () => {
    const requiredChars = MULTIPLIERS[activeMultiplier]?.chars || 1;
    if (selectedChars.length !== requiredChars) {
      setToast({ msg: `Select ${requiredChars} character(s) for ${MULTIPLIERS[activeMultiplier]?.label}`, type: 'info' });
      setTimeout(() => setToast(null), 3000);
      return;
    }
    const selection = selectedChars.join(',');
    const type = selectedChars.length === 1 ? 'EXACT_LAST_CHAR' : 'EXACT_MULTI_CHAR';
    const result = await placeBet(type, selection, betAmount);
    if (!result.ok) {
      setToast({ msg: result.error || 'Bet failed', type: 'info' });
      setTimeout(() => setToast(null), 3000);
    }
  }, [selectedChars, betAmount, placeBet, activeMultiplier]);

  const handleReset = useCallback(() => {
    setSelectedChars([]);
  }, []);

  const secs = Math.ceil(countdown / 1000);
  const countdownClass = secs <= 3 ? 'danger' : secs <= 5 ? 'warning' : '';
  const isBetting = state?.phase === 'betting';
  const currency = (player?.currency || 'TRY') as Currency;
  const sym = CURRENCY_SYMBOL[currency] || '₺';
  const maxCharsForMultiplier = MULTIPLIERS[activeMultiplier]?.chars || 1;

  const potentialWin = betAmount * (MULTIPLIERS[activeMultiplier]?.value || 7);

  const winningLastChar = state?.winningTxid
    ? state.winningTxid[state.winningTxid.length - 1]
    : null;

  const slotPositions: Array<{ char: string; x: number; y: number }> = [];
  const totalSlots = 16;
  for (let i = 0; i < totalSlots; i++) {
    const angle = (i / totalSlots) * 2 * Math.PI - Math.PI / 2;
    const rx = 42;
    const ry = 38;
    slotPositions.push({
      char: HEX_CHARS[i],
      x: 50 + rx * Math.cos(angle),
      y: 50 + ry * Math.sin(angle),
    });
  }

  return (
    <div style={{ minHeight: '100vh', position: 'relative' }}>
      {toast && (
        <div className="toast" style={{
          background: toast.type === 'win' ? 'var(--green)' : toast.type === 'lose' ? 'var(--red)' : 'var(--cyan)',
          color: 'var(--bg-primary)', padding: '12px 24px', borderRadius: 10, fontFamily: 'var(--font-display)',
          fontWeight: 700, fontSize: 16, boxShadow: `0 0 30px ${toast.type === 'win' ? 'var(--green)' : toast.type === 'lose' ? 'var(--red)' : 'var(--cyan)'}`,
        }}>
          {toast.msg}
        </div>
      )}

      {/* HEADER */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 24px', borderBottom: '1px solid var(--border-primary)',
        background: 'rgba(13,19,33,0.95)', backdropFilter: 'blur(10px)',
        position: 'sticky', top: 0, zIndex: 100,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: '50%', border: '2px solid var(--cyan)',
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ color: 'var(--cyan)', fontSize: 18 }}>&#9830;</span>
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800,
              color: 'var(--cyan)', letterSpacing: 2 }}>CRYPTOLETTE</div>
            <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 3, textTransform: 'uppercase' }}>
              Predict. Play. Win.
            </div>
          </div>
        </div>

        <nav style={{ display: 'flex', gap: 24 }}>
          {['GAME', 'JACKPOT', 'HISTORY', 'VERIFY'].map(item => (
            <a key={item} href={item === 'VERIFY' ? '/verify' : item === 'GAME' ? '/' : `#${item.toLowerCase()}`}
              style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 600,
                color: item === 'GAME' ? 'var(--cyan)' : 'var(--text-secondary)',
                textDecoration: 'none', letterSpacing: 1, transition: 'color 0.2s' }}>
              {item}
            </a>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            background: 'rgba(0,240,255,0.1)', border: '1px solid var(--cyan-dim)',
            borderRadius: 8, padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ color: 'var(--cyan)', fontSize: 12 }}>&#9830;</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--cyan)', fontSize: 15 }}>
              {player ? `${player.balance.toFixed(2)} ${currency}` : '---'}
            </span>
          </div>
          <div style={{
            width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-primary)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: connected ? 'rgba(0,255,136,0.1)' : 'rgba(255,51,102,0.1)',
          }}>
            <span style={{ fontSize: 18 }}>&#9786;</span>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main style={{ display: 'grid', gridTemplateColumns: '240px 1fr 260px', gap: 20, padding: '20px 24px', maxWidth: 1400, margin: '0 auto' }}>

        {/* LEFT SIDEBAR */}
        <aside>
          {/* Jackpot Pools */}
          <div className="card card-glow" style={{ marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
              color: 'var(--cyan)', letterSpacing: 2, marginBottom: 12, textAlign: 'center' }}>
              JACKPOT POOLS
            </div>

            <div className="jackpot-pool grand">
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--yellow)', letterSpacing: 2,
                display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>&#9813;</span> GRAND JACKPOT
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 800,
                color: 'var(--yellow)', marginTop: 4 }}>
                {(state?.jackpotPools?.grand || 0).toFixed(2)} <span style={{ fontSize: 12 }}>USD</span>
              </div>
            </div>

            <div className="jackpot-pool mega">
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--magenta)', letterSpacing: 2,
                display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>&#9813;</span> MEGA JACKPOT
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 800,
                color: 'var(--magenta)', marginTop: 4 }}>
                {((state?.jackpotPools?.major || 0) * 0.6).toFixed(2)} <span style={{ fontSize: 12 }}>USD</span>
              </div>
            </div>

            <div className="jackpot-pool minor">
              <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--green)', letterSpacing: 2,
                display: 'flex', alignItems: 'center', gap: 6 }}>
                <span>&#9813;</span> MINOR JACKPOT
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 14, fontWeight: 800,
                color: 'var(--green)', marginTop: 4 }}>
                {((state?.jackpotPools?.major || 0) * 0.4).toFixed(2)} <span style={{ fontSize: 12 }}>USD</span>
              </div>
            </div>
          </div>

          {/* Balance */}
          <div className="card" style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 10, color: 'var(--green)', fontWeight: 700, letterSpacing: 2 }}>YOUR BALANCE</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
              <span style={{ color: 'var(--cyan)', fontSize: 20 }}>&#9830;</span>
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800 }}>
                {player ? player.balance.toFixed(3) : '0.000'} <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{currency}</span>
              </span>
            </div>
          </div>

          {/* Live Stats */}
          <div className="card" id="stats">
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 11, fontWeight: 700,
              color: 'var(--cyan)', letterSpacing: 2, marginBottom: 10 }}>LIVE STATS</div>
            <div className="live-stats-item">
              <span className="label">TOTAL BETS</span>
              <span className="value">{state?.totalBets || 0}</span>
            </div>
            <div className="live-stats-item">
              <span className="label">TOTAL PLAYERS</span>
              <span className="value">{state?.totalPlayers || 0}</span>
            </div>
            <div className="live-stats-item">
              <span className="label">WINNING TX ID</span>
              <span className="value" style={{ fontSize: 9, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {state?.winningTxid ? state.winningTxid.slice(0, 16) + '...' : '---'}
              </span>
            </div>
          </div>
        </aside>

        {/* CENTER - GAME */}
        <div>
          {/* Top Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', letterSpacing: 2 }}>NEXT ROUND IN</span>
              <div className={`countdown-timer ${countdownClass}`}>
                {String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', letterSpacing: 2 }}>ROUND #</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
                {state?.roundNumber || '---'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)', letterSpacing: 2 }}>TX ID</span>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-dim)',
                maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {state?.commitHash ? state.commitHash.slice(0, 24) + '...' : '---'}
              </div>
            </div>
          </div>

          {/* Title */}
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 900,
              color: 'var(--text-primary)', letterSpacing: 4, margin: 0 }}>
              CRYPTO<span style={{ color: 'var(--cyan)' }}>LETTE</span>
            </h1>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', letterSpacing: 3, marginTop: 4 }}>
              &#9135; ROULETTE PREDICTION GAME &#9135;
            </div>
          </div>

          {/* Phase Message */}
          {state?.phase === 'locking' && !spinnerActive && (
            <div style={{ textAlign: 'center', marginBottom: 16, padding: '10px 20px',
              background: 'rgba(255,215,0,0.08)', border: '1px solid var(--yellow-dim)',
              borderRadius: 8, fontFamily: 'var(--font-display)', fontSize: 13, color: 'var(--yellow)',
              letterSpacing: 2, opacity: 0.8 }}>
              GAME STARTED - WAIT FOR NEXT ROUND
            </div>
          )}

          {/* TXID Roulette Spinner */}
          {spinnerActive && (
            <div className="txid-spinner-overlay" style={{ height: 300, marginBottom: 24 }}>
              <div style={{ textAlign: 'center', padding: '10px 0', fontFamily: 'var(--font-display)',
                fontSize: 14, fontWeight: 700, color: spinnerDone ? 'var(--yellow)' : 'var(--cyan)',
                letterSpacing: 3, background: 'rgba(0,0,0,0.3)', borderBottom: '1px solid var(--border-primary)' }}>
                {spinnerDone ? '\u2605 WINNING TXID FOUND \u2605' : '\u26A1 SELECTING TXID...'}
              </div>
              <div className="txid-spinner-pointer" />
              <div className="txid-spinner-track" style={{
                transform: `translateY(${-(spinnerHighlight * 44) + 120}px)`,
                transition: spinnerDone ? 'transform 0.5s cubic-bezier(0.25,1,0.5,1)' : 'transform 0.08s linear',
              }}>
                {spinnerTxids.map((txid, i) => (
                  <div key={i}
                    className={`txid-spinner-item ${i === spinnerHighlight ? 'highlight' : ''} ${spinnerDone && txid === state?.winningTxid ? 'txid-winner-reveal' : ''}`}>
                    {txid}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Roulette Table */}
          <div className="roulette-table" style={{ marginBottom: 24 }}>
            <div className="roulette-center">
              <span style={{ fontFamily: 'var(--font-display)', fontSize: 14, color: 'var(--cyan)',
                fontWeight: 900 }}>&#9830;</span>
            </div>
            {slotPositions.map(({ char, x, y }) => {
              const selCount = selectedChars.filter(c => c === char).length;
              const isSelected = selCount > 0;
              const isWinning = showWinner && winningLastChar === char;
              const isD = isDigit(char);
              return (
                <div
                  key={char}
                  className={`hex-slot ${isD ? 'digit' : 'letter'} ${isSelected ? 'selected' : ''} ${isWinning ? 'winning' : ''} ${!isBetting ? 'disabled' : ''}`}
                  style={{
                    position: 'absolute',
                    left: `${x}%`, top: `${y}%`,
                    transform: 'translate(-50%, -50%)',
                    width: 48, height: 48, fontSize: 22,
                  }}
                  onClick={() => handleHexClick(char)}
                >
                  {char.toUpperCase()}
                </div>
              );
            })}
          </div>

          {/* Winner Display */}
          {showWinner && state?.winningTxid && (
            <div style={{ textAlign: 'center', marginBottom: 20, padding: 20,
              background: 'rgba(255,215,0,0.05)', border: '1px solid var(--yellow-dim)',
              borderRadius: 12 }}>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 900,
                color: 'var(--yellow)', letterSpacing: 3, marginBottom: 8 }}>
                &#9733; WINNER &#9733;
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, color: 'var(--text-secondary)',
                wordBreak: 'break-all', marginBottom: 8 }}>
                {state.winningTxid}
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
                {state.winningTxid.slice(-5).split('').map((c, i) => (
                  <div key={i} className={`hex-slot ${isDigit(c) ? 'digit' : 'letter'} winning`}
                    style={{ width: 48, height: 56, fontSize: 24, animation: 'winner-glow 1.5s ease-in-out infinite',
                      animationDelay: `${i * 0.15}s` }}>
                    {c.toUpperCase()}
                  </div>
                ))}
              </div>
              {state.winningChain && (
                <a href={state.winningChain === 'TRX' ? `https://tronscan.org/#/transaction/${state.winningTxid}` :
                  state.winningChain === 'BTC' ? `https://www.blockchain.com/btc/tx/${state.winningTxid}` :
                  state.winningChain === 'ETH' ? `https://etherscan.io/tx/${state.winningTxid}` : '#'}
                  target="_blank" rel="noopener noreferrer"
                  style={{ display: 'inline-block', marginTop: 12, fontSize: 11, color: 'var(--cyan)',
                    textDecoration: 'underline', letterSpacing: 1 }}>
                  Verify on {state.winningChain} Explorer &#8599;
                </a>
              )}
            </div>
          )}

          {/* Bet Controls */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {/* Place Bets */}
            <div className="card card-glow">
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
                color: 'var(--cyan)', letterSpacing: 2, marginBottom: 12, textAlign: 'center' }}>
                PLACE YOUR BETS
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 6, marginBottom: 12 }}>
                {HEX_CHARS.slice(0, 10).map(c => {
                  const cnt = selectedChars.filter(s => s === c).length;
                  return (
                    <div key={c}
                      className={`hex-slot digit ${cnt > 0 ? 'selected' : ''} ${!isBetting ? 'disabled' : ''}`}
                      style={{ width: '100%', height: 44, fontSize: 16, position: 'relative' }}
                      onClick={() => handleHexClick(c)}>
                      {c.toUpperCase()}
                      {cnt > 1 && <span style={{ position: 'absolute', top: -4, right: -4, background: 'var(--cyan)',
                        color: 'var(--bg-primary)', borderRadius: '50%', width: 18, height: 18, fontSize: 10,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{cnt}</span>}
                    </div>
                  );
                })}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, marginBottom: 16 }}>
                {HEX_CHARS.slice(10).map(c => {
                  const cnt = selectedChars.filter(s => s === c).length;
                  return (
                    <div key={c}
                      className={`hex-slot letter ${cnt > 0 ? 'selected' : ''} ${!isBetting ? 'disabled' : ''}`}
                      style={{ width: '100%', height: 44, fontSize: 16, position: 'relative' }}
                      onClick={() => handleHexClick(c)}>
                      {c.toUpperCase()}
                      {cnt > 1 && <span style={{ position: 'absolute', top: -4, right: -4, background: 'var(--red)',
                        color: 'white', borderRadius: '50%', width: 18, height: 18, fontSize: 10,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>{cnt}</span>}
                    </div>
                  );
                })}
              </div>

              {/* Coupon */}
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, marginBottom: 6 }}>
                  YOUR SELECTION (Coupon)
                </div>
                <div className="coupon-slot">
                  {Array.from({ length: maxCharsForMultiplier }).map((_, i) => (
                    <div key={i} className={`coupon-char ${selectedChars[i] ? 'filled' : 'empty'}`}
                      style={{ cursor: selectedChars[i] ? 'pointer' : 'default' }}
                      onClick={() => {
                        if (selectedChars[i] && isBetting) {
                          setSelectedChars(prev => prev.filter((_, idx) => idx !== i));
                        }
                      }}>
                      {selectedChars[i]?.toUpperCase() || '?'}
                    </div>
                  ))}
                  {selectedChars.length > 0 && (
                    <button onClick={handleReset} style={{
                      marginLeft: 'auto', background: 'none', border: '1px solid var(--red-dim)',
                      color: 'var(--red)', borderRadius: 6, padding: '4px 8px', cursor: 'pointer',
                      fontSize: 10, fontWeight: 700, letterSpacing: 1,
                    }}>CLEAR</button>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-green" onClick={handlePlaceBet}
                  disabled={!isBetting || selectedChars.length !== maxCharsForMultiplier}
                  style={{ flex: 1, fontSize: 14 }}>
                  PLACE BET
                </button>
                <button className="btn btn-outline" onClick={handleReset}
                  disabled={!isBetting || selectedChars.length === 0}
                  style={{ fontSize: 12, padding: '8px 12px' }}>
                  RESET
                </button>
              </div>
            </div>

            {/* Right Controls */}
            <div>
              {/* Multiplier Selection */}
              <div className="card" style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
                  color: 'var(--cyan)', letterSpacing: 2, marginBottom: 12, textAlign: 'center' }}>
                  SELECT MULTIPLIER
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                  {MULTIPLIERS.map((m, i) => (
                    <div key={i}
                      className={`multiplier-badge ${m.cls} ${activeMultiplier === i ? 'active' : ''}`}
                      onClick={() => {
                        setActiveMultiplier(i);
                        setSelectedChars(prev => prev.slice(0, m.chars));
                      }}
                      style={{ flexDirection: 'column', padding: '8px 4px', textAlign: 'center', minWidth: 'auto' }}>
                      <div style={{ fontSize: 16, fontWeight: 900 }}>{m.label}</div>
                      <div style={{ fontSize: 7, marginTop: 2, opacity: 0.7 }}>{m.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bet Amount */}
              <div className="card" style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, marginBottom: 8 }}>
                  BET AMOUNT ({currency})
                </div>
                <input
                  type="number"
                  value={betAmount}
                  onChange={e => setBetAmount(Number(e.target.value))}
                  min={limits.min}
                  max={limits.max}
                  style={{ width: '100%', marginBottom: 8, fontSize: 18, fontWeight: 700,
                    fontFamily: 'var(--font-mono)', textAlign: 'center' }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                  {[
                    { label: 'MIN', value: limits.min },
                    { label: '1/2', value: Math.floor(betAmount / 2) },
                    { label: '2X', value: Math.min(betAmount * 2, limits.max) },
                    { label: 'MAX', value: limits.max },
                  ].map(b => (
                    <button key={b.label} className="btn btn-outline"
                      onClick={() => setBetAmount(b.value)}
                      style={{ fontSize: 11, padding: '6px 4px' }}>
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Potential Win */}
              <div className="card">
                <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, marginBottom: 4 }}>
                  POTENTIAL WIN
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 900,
                  color: 'var(--green)' }} className="neon-text">
                  {potentialWin.toLocaleString()} <span style={{ fontSize: 14 }}>{currency}</span>
                </div>
                <div style={{ marginTop: 8, fontSize: 12, color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Multiplier</span>
                    <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {MULTIPLIERS[activeMultiplier]?.label}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                    <span>Bet Amount</span>
                    <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {betAmount.toFixed(2)} {currency}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                    <span>Win Chance</span>
                    <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                      {(100 / Math.pow(16, maxCharsForMultiplier)).toFixed(4)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Wins Ticker */}
          <div className="card" style={{ marginTop: 16, padding: '10px 16px' }}>
            <div style={{ display: 'flex', gap: 12, overflowX: 'auto', alignItems: 'center' }}>
              <span style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, whiteSpace: 'nowrap', fontWeight: 700 }}>
                RECENT WINS
              </span>
              {recentResults.map((r, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-dim)' }}>
                    #{r.roundNum}
                  </span>
                  <span className={`recent-result-badge ${isDigit(r.char) ? 'digit' : 'letter'}`}>
                    {r.char.toUpperCase()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <aside>
          {/* Recent Results */}
          <div className="card card-glow" style={{ marginBottom: 16 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
              color: 'var(--cyan)', letterSpacing: 2, marginBottom: 12 }}>
              RECENT RESULTS
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {recentResults.slice(0, 10).map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '4px 8px', borderRadius: 6, background: 'rgba(0,0,0,0.2)' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)' }}>
                    #{r.roundNum}
                  </span>
                  <span className={`recent-result-badge ${isDigit(r.char) ? 'digit' : 'letter'}`}
                    style={{ width: 30, height: 30, fontSize: 14 }}>
                    {r.char.toUpperCase()}
                  </span>
                </div>
              ))}
              {recentResults.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 12, padding: 20 }}>
                  Waiting for results...
                </div>
              )}
            </div>
          </div>

          {/* Round History Stats */}
          <div className="card">
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700,
              color: 'var(--cyan)', letterSpacing: 2, marginBottom: 12 }}>
              ROUND HISTORY
            </div>
            {(() => {
              const digits = recentResults.filter(r => isDigit(r.char)).length;
              const letters = recentResults.length - digits;
              const total = recentResults.length || 1;
              return (
                <>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: 'var(--red)' }}>RED ({letters})</span>
                      <span style={{ color: 'var(--text-secondary)' }}>{Math.round(letters / total * 100)}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-bar-fill" style={{
                        width: `${letters / total * 100}%`,
                        background: 'var(--red)',
                      }} />
                    </div>
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: 'var(--cyan)' }}>BLACK ({digits})</span>
                      <span style={{ color: 'var(--text-secondary)' }}>{Math.round(digits / total * 100)}%</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-bar-fill" style={{
                        width: `${digits / total * 100}%`,
                        background: 'var(--cyan)',
                      }} />
                    </div>
                  </div>
                </>
              );
            })()}

            <div style={{ fontSize: 10, color: 'var(--text-secondary)', letterSpacing: 2, marginTop: 12, marginBottom: 8 }}>
              LAST 100 ROUNDS
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              {recentResults.map((r, i) => (
                <span key={i} className={`recent-result-badge ${isDigit(r.char) ? 'digit' : 'letter'}`}
                  style={{ width: 22, height: 22, fontSize: 10, borderRadius: 4 }}>
                  {r.char.toUpperCase()}
                </span>
              ))}
            </div>
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '12px 24px', borderTop: '1px solid var(--border-primary)',
        fontSize: 11, color: 'var(--text-dim)', marginTop: 20,
      }}>
        <div style={{ display: 'flex', gap: 16 }}>
          <span>&#128274; FAIR PLAY</span>
          <span>&#9881; Provably Fair</span>
        </div>
        <span>Game is Provably Fair using Blockchain Technology</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span>Server Time: {new Date().toISOString().slice(0, 19)} UTC</span>
          <span style={{ color: connected ? 'var(--green)' : 'var(--red)' }}>
            &#9679; {connected ? 'CONNECTED' : 'DISCONNECTED'}
          </span>
        </div>
      </footer>
    </div>
  );
}
