import React, { useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { apiFetch } from './api';

function formatDateTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}

function StarRating({ value }) {
  const stars = [];
  const v = Number(value) || 0;
  for (let i = 1; i <= 5; i++) {
    if (i <= Math.floor(v)) stars.push('★');
    else if (i - 0.5 <= v) stars.push('★');
    else stars.push('☆');
  }
  return (
    <span style={{ color: 'rgba(255,176,32,.95)', letterSpacing: 1, fontSize: 14 }}>
      {stars.join('')}
    </span>
  );
}

function Modal({ open, title, onClose, children }) {
  if (!open) return null;
  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="modal">
        <div className="modal-head">
          <strong>{title}</strong>
          <button className="btn" onClick={onClose} style={{ padding: '8px 14px' }}>
            ✕ Close
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [view, setView] = useState('landing'); // landing | auth | market | profile | sessions
  const [toast, setToast] = useState(null);

  const [authMode, setAuthMode] = useState('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [mentors, setMentors] = useState([]);
  const [mentorError, setMentorError] = useState(null);

  const [searchQuery, setSearchQuery] = useState(''); // skill search text
  const [category, setCategory] = useState(''); // optional category filter
  const [minRating, setMinRating] = useState(0);
  const [availableOnly, setAvailableOnly] = useState(true); // Default to available mentors only for better UX

  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedMentor, setSelectedMentor] = useState(null);

  const [skillsMe, setSkillsMe] = useState({ offers: [], learns: [] });
  const [skillPickId, setSkillPickId] = useState('');
  const [slotLoading, setSlotLoading] = useState(false);
  const [slots, setSlots] = useState([]);
  const [slotPickId, setSlotPickId] = useState('');

  const [sessions, setSessions] = useState([]);
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageDraft, setMessageDraft] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [socketReadySessionId, setSocketReadySessionId] = useState(null);

  const [reviewDraftBySession, setReviewDraftBySession] = useState({});
  const [reviewSubmitted, setReviewSubmitted] = useState(() => new Set());

  const [profileOffers, setProfileOffers] = useState([]);
  const [profileLearns, setProfileLearns] = useState([]);
  const [offerSkill, setOfferSkill] = useState('');
  const [offerCat, setOfferCat] = useState('Frontend');
  const [learnSkill, setLearnSkill] = useState('');
  const [learnCat, setLearnCat] = useState('Frontend');
  const [slotStart, setSlotStart] = useState('');
  const [slotEnd, setSlotEnd] = useState('');
  const [mySlots, setMySlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const socketRef = useRef(null);
  const chatEndRef = useRef(null);

  const showToast = (tone, title, msg) => {
    setToast({ tone, title, msg });
    window.setTimeout(() => setToast(null), 3200);
  };

  const ensureSocket = () => {
    if (socketRef.current) return socketRef.current;
    socketRef.current = io('/', {
      path: '/socket.io',
      withCredentials: true,
    });
    socketRef.current.on('connect', () => {
      setSocketConnected(true);
    });
    socketRef.current.on('disconnect', () => {
      setSocketConnected(false);
      setSocketReadySessionId(null);
    });
    socketRef.current.on('connect_error', (err) => {
      console.error('Socket connect error', err);
      setSocketConnected(false);
      showToast('bad', 'Realtime chat unavailable', err?.message || 'Please refresh the page');
    });
    return socketRef.current;
  };

  // Auto-scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    // Try to load current user session
    (async () => {
      try {
        const data = await apiFetch('/api/auth/me');
        setUser(data.user);
        setView('market');
      } catch {
        setUser(null);
        setView('landing');
      }
    })();
  }, []);

  useEffect(() => {
    if (user) return;
    setSessions([]);
    setSelectedSessionId(null);
    setMessages([]);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    if (socketRef.current) return;
    const socket = ensureSocket();
    
    // Listen for new session bookings to refresh sessions list
    const handleNewSession = () => {
      if (view === 'sessions') {
        (async () => {
          try {
            const data = await apiFetch('/api/sessions/me');
            setSessions(data.sessions || []);
          } catch (e) {
            console.error('Failed to refresh sessions:', e.message);
          }
        })();
      }
    };
    
    socket.on('session:new', handleNewSession);
    
    return () => {
      socket.off('session:new', handleNewSession);
    };
  }, [user, view]);

  useEffect(() => {
    // Load user's skills for booking/profile when opening booking modal.
    if (!bookingOpen || !user) return;
    (async () => {
      try {
        const data = await apiFetch('/api/skills/me');
        setSkillsMe({ offers: data.offers || [], learns: data.learns || [] });
      } catch (e) {
        showToast('bad', 'Skills load failed', e.message);
      }
    })();
  }, [bookingOpen, user]);

  useEffect(() => {
    if (!user) return;
    if (view !== 'sessions') return;

    (async () => {
      try {
        const data = await apiFetch('/api/sessions/me');
        setSessions(data.sessions || []);
      } catch (e) {
        showToast('bad', 'Sessions load failed', e.message);
      }
    })();
  }, [view, user]);

  useEffect(() => {
    if (!selectedSessionId) return;
    if (!user) return;

    const sid = Number(selectedSessionId);
    if (!Number.isFinite(sid)) return;

    let active = true;

    (async () => {
      try {
        const data = await apiFetch(`/api/chat/${sid}/messages?limit=200`);
        if (!active) return;
        setMessages(data.messages || []);
      } catch (e) {
        showToast('bad', 'Chat load failed', e.message);
      }
    })();

    const socket = ensureSocket();
    const handler = (m) => {
      if (!m || Number(m.sessionId) !== sid) return;
      setMessages((prev) => [...prev, m]);
    };

    socket.on('message:new', handler);
    socket.emit('session:join', { sessionId: sid });
    setSocketReadySessionId(sid);

    return () => {
      active = false;
      socket.off('message:new', handler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSessionId, user]);

  useEffect(() => {
    if (!user || view !== 'profile') return;
    (async () => {
      try {
        const data = await apiFetch('/api/skills/me');
        setProfileOffers(data.offers || []);
        setProfileLearns(data.learns || []);
      } catch (e) {
        showToast('bad', 'Profile load failed', e.message);
      }
    })();
  }, [user, view]);

  useEffect(() => {
    if (!user || view !== 'profile') return;
    const load = async () => {
      setSlotsLoading(true);
      try {
        const data = await apiFetch(`/api/timeslots/mentor/${user.id}?limit=20`);
        setMySlots(data.slots || []);
      } catch {}
      setSlotsLoading(false);
    };
    load();
  }, [user, view]);

  // Fetch mentors when marketplace opens
  useEffect(() => {
    if (user && view === 'market' && mentors.length === 0) {
      fetchMentors();
    }
  }, [user, view]);

  const mentorChips = (mentor) => {
    const offered = mentor.offered_skills || '';
    const arr = offered ? offered.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const uniq = [...new Set(arr)];
    return uniq.slice(0, 4);
  };

  const canBook = user && selectedMentor && skillPickId && slotPickId;

  const fetchMentors = async () => {
    setMentorError(null);
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('query', searchQuery.trim());
      if (category.trim()) params.set('category', category.trim());
      if (minRating > 0) params.set('minRating', String(minRating));
      if (availableOnly) params.set('available', 'true');

      const url = `/api/mentors?${params.toString()}`;
      const data = await apiFetch(url);
      setMentors(data.mentors || []);
    } catch (e) {
      setMentors([]);
      setMentorError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const openBooking = async (mentor) => {
    setSelectedMentor(mentor);
    setBookingOpen(true);
    setSkillPickId('');
    setSlotPickId('');
    setSlots([]);
  };

  const loadSlots = async () => {
    if (!selectedMentor) return;
    setSlotLoading(true);
    setSlots([]);
    setSlotPickId('');
    try {
      const data = await apiFetch(`/api/timeslots/mentor/${selectedMentor.id}?limit=40`);
      setSlots(data.slots || []);
    } catch (e) {
      showToast('bad', 'Slots load failed', e.message);
    } finally {
      setSlotLoading(false);
    }
  };

  const confirmBooking = async () => {
    if (!canBook) return;
    setLoading(true);
    try {
      const data = await apiFetch('/api/bookings', {
        method: 'POST',
        body: {
          mentorId: selectedMentor.id,
          skillId: Number(skillPickId),
          timeslotId: Number(slotPickId),
        },
      });

      setBookingOpen(false);
      
      const newSession = data.session;
      if (newSession) {
        setSessions((prev) => [newSession, ...prev]);
        setSelectedSessionId(newSession.id);
      }
      
      setView('sessions');
      showToast('good', 'Booking confirmed! 🎉', 'Session created and credits deducted.');

      // Refresh sessions list and user credits
      try {
        const sData = await apiFetch('/api/sessions/me');
        setSessions(sData.sessions || []);
        const uData = await apiFetch('/api/auth/me');
        setUser(uData.user);
      } catch {}
    } catch (e) {
      showToast('bad', 'Booking failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  const completeSession = async (sessionId) => {
    if (!user) return;
    if (!window.confirm('Mark this session as completed?')) return;
    setLoading(true);
    try {
      await apiFetch(`/api/sessions/${sessionId}/complete`, { method: 'POST' });
      const data = await apiFetch('/api/sessions/me');
      setSessions(data.sessions || []);
      const uData = await apiFetch('/api/auth/me');
      setUser(uData.user);
      showToast('good', 'Session completed! ✅', 'Credits earned and review enabled.');
    } catch (e) {
      showToast('bad', 'Complete failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  const submitReview = async (sessionId) => {
    const draft = reviewDraftBySession[sessionId] || { rating: 5, comment: '' };
    const rating = Number(draft.rating);
    const comment = String(draft.comment || '').trim();
    setLoading(true);
    try {
      await apiFetch('/api/reviews', {
        method: 'POST',
        body: {
          sessionId,
          rating,
          comment,
        },
      });
      setReviewSubmitted((prev) => new Set([...prev, Number(sessionId)]));
      showToast('good', 'Review submitted! ⭐', 'Thanks for improving mentor credibility.');
      const data = await apiFetch('/api/sessions/me');
      setSessions(data.sessions || []);
    } catch (e) {
      showToast('bad', 'Review failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTopUp = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/auth/topup', { method: 'POST' });
      setUser(data.user);
      showToast('good', 'Credits Added! 💎', data.message);
    } catch (e) {
      showToast('bad', 'Top-up failed', e.message);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!socketRef.current || !selectedSessionId) return;
    const sid = Number(selectedSessionId);
    const text = messageDraft.trim();
    if (!text) return;
    setSendingMessage(true);
    try {
      socketRef.current.emit('message:send', { sessionId: sid, message: text });
      setMessageDraft('');
    } finally {
      setSendingMessage(false);
    }
  };

  const AuthView = () => {
    const onSubmit = async () => {
      setLoading(true);
      try {
        if (authMode === 'register') {
          const data = await apiFetch('/api/auth/register', {
            method: 'POST',
            body: { name: authName, email: authEmail, phone: authPhone, password: authPassword },
          });
          setUser(data.user);
          setView('market');
          showToast('good', 'Welcome! 🎉', 'Account created successfully.');
        } else {
          const data = await apiFetch('/api/auth/login', {
            method: 'POST',
            body: { email: authEmail, password: authPassword },
          });
          setUser(data.user);
          setView('market');
          showToast('good', 'Welcome back! 👋', "Let\u2019s swap skills.");
        }
      } catch (e) {
        showToast('bad', 'Auth failed', e.message);
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="split">
        <div className="card">
          <div className="card-head">
            <div>
              <div className="h1">SkillSwap</div>
              <div className="sub">Peer-to-peer learning with mentorship, credits, booking, and real-time chat.</div>
            </div>
            <span className="badge brand">⚡ Realtime</span>
          </div>
          <div className="card-body">
            <div className="row" style={{ marginBottom: 14 }}>
              <button
                className="btn"
                data-active={authMode === 'login'}
                onClick={() => setAuthMode('login')}
                style={authMode === 'login' ? { borderColor: 'rgba(124,92,255,.5)', background: 'rgba(124,92,255,.12)' } : {}}
              >
                🔑 Login
              </button>
              <button
                className="btn"
                data-active={authMode === 'register'}
                onClick={() => setAuthMode('register')}
                style={authMode === 'register' ? { borderColor: 'rgba(46,229,157,.5)', background: 'rgba(46,229,157,.10)' } : {}}
              >
                ✨ Register
              </button>
            </div>

            <div className="grid2">
              {authMode === 'register' && (
                <div className="field">
                  <div className="label">Name</div>
                  <input value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="Your name" />
                </div>
              )}
              <div className="field">
                <div className="label">Email</div>
                <input value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" />
              </div>
              {authMode === 'register' && (
                <div className="field">
                  <div className="label">Phone</div>
                  <div style={{ position: 'relative' }}>
                    <input 
                      value={authPhone} 
                      onChange={(e) => setAuthPhone(e.target.value)} 
                      placeholder="10-digit number"
                      style={{ 
                        borderColor: authPhone && !/^\+?[0-9]{10,15}$/.test(authPhone) ? '#FF4D6D' : authPhone && /^\+?[0-9]{10,15}$/.test(authPhone) ? '#2EE59D' : undefined 
                      }}
                    />
                  </div>
                </div>
              )}
              <div className="field" style={{ gridColumn: authMode === 'register' ? 'span 2' : 'span 1' }}>
                <div className="label">Password</div>
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  onKeyDown={(e) => { if (e.key === 'Enter') onSubmit(); }}
                />
              </div>
              {authMode === 'register' && (
                <div style={{ gridColumn: 'span 2', marginTop: 4 }}>
                  <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 12, fontWeight: 500 }}>
                    <span style={{ color: authPassword.length >= 8 ? '#2EE59D' : 'rgba(255,255,255,0.4)', transition: 'color 0.3s' }}>
                      {authPassword.length >= 8 ? '✅' : '⚪'} 8+ Chars
                    </span>
                    <span style={{ color: /[A-Z]/.test(authPassword) ? '#2EE59D' : 'rgba(255,255,255,0.4)', transition: 'color 0.3s' }}>
                      {/[A-Z]/.test(authPassword) ? '✅' : '⚪'} Uppercase
                    </span>
                    <span style={{ color: /[0-9]/.test(authPassword) ? '#2EE59D' : 'rgba(255,255,255,0.4)', transition: 'color 0.3s' }}>
                      {/[0-9]/.test(authPassword) ? '✅' : '⚪'} Number
                    </span>
                    <span style={{ color: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(authPassword) ? '#2EE59D' : 'rgba(255,255,255,0.4)', transition: 'color 0.3s' }}>
                      {/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(authPassword) ? '✅' : '⚪'} Special 
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div style={{ marginTop: 16 }} className="row">
              <button className="btn primary" disabled={loading} onClick={onSubmit}>
                {loading ? '⏳ Please wait…' : authMode === 'register' ? '🚀 Create account' : '🔓 Login'}
              </button>
              <span className="pill">🔒 JWT + HTTP-only cookies</span>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <strong>Why it's useful</strong>
            <span className="badge good">💎 Credits</span>
          </div>
          <div className="card-body">
            <div className="list">
              <div className="item">
                <div className="title">📚 1. Offer & learn skills</div>
                <div className="muted">Each user builds a profile of skills they offer and want to learn.</div>
              </div>
              <div className="item">
                <div className="title">📅 2. Book mentor time slots</div>
                <div className="muted">Double booking is prevented using MySQL transaction locking.</div>
              </div>
              <div className="item">
                <div className="title">💬 3. Real-time chat</div>
                <div className="muted">After booking, chat opens instantly with Socket.io and persists in DB.</div>
              </div>
              <div className="item">
                <div className="title">⭐ 4. Ratings & reviews</div>
                <div className="muted">Learners can rate after completion, boosting mentor credibility.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const LandingView = () => {
    return (
      <div className="split">
        <div className="card">
          <div className="card-head" style={{ paddingBottom: '20px' }}>
            <div>
              <div className="h1" style={{ fontSize: '38px', marginBottom: '8px' }}>Unlock Your Potential with SkillSwap</div>
              <div className="sub" style={{ fontSize: '16px' }}>Structured mentorship for peer-to-peer learning. Book slots, earn/spend credits, and chat in real time perfectly tailored for modern developers.</div>
            </div>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {/* Embedded stock tech video for hackathon aesthetic */}
            <div style={{ position: 'relative', width: '100%', height: '280px', overflow: 'hidden' }}>
              <iframe 
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                src="https://www.youtube.com/embed/E0zfcXwhKRc?autoplay=1&mute=0&loop=1&playlist=E0zfcXwhKRc&controls=1"
                title="Technology Background"
                allow="autoplay; encrypted-media"
                allowFullScreen
              ></iframe>
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, var(--bg0), transparent 50%)', pointerEvents: 'none' }}></div>
            </div>
            <div style={{ padding: '24px' }}>
              <div className="grid2" style={{ marginTop: '-40px', position: 'relative', zIndex: 5 }}>
                <div className="item" style={{ background: 'rgba(10,16,35,.9)', backdropFilter: 'blur(10px)' }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>💰</div>
                  <div className="title">Credit Economy</div>
                  <div className="muted">Teaching adds credits, booking spends 10 credits.</div>
                </div>
                <div className="item" style={{ background: 'rgba(10,16,35,.9)', backdropFilter: 'blur(10px)' }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>📅</div>
                  <div className="title">Availability scheduling</div>
                  <div className="muted">Mentors create time slots. System prevents double booking.</div>
                </div>
                <div className="item" style={{ background: 'rgba(10,16,35,.9)', backdropFilter: 'blur(10px)' }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>💬</div>
                  <div className="title">Real-time chat</div>
                  <div className="muted">Chat opens only after session booking, stored securely.</div>
                </div>
                <div className="item" style={{ background: 'rgba(10,16,35,.9)', backdropFilter: 'blur(10px)' }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>⭐</div>
                  <div className="title">Ratings & reviews</div>
                  <div className="muted">Boost your credibility after verified sessions.</div>
                </div>
              </div>

              <div style={{ marginTop: 24 }} className="row">
                <button className="btn primary" onClick={() => setView('auth')} disabled={loading} style={{ padding: '12px 24px', fontSize: '16px' }}>
                  🚀 Get started now
                </button>
                <button
                  className="btn"
                  onClick={() => setView('auth')}
                >
                  🔑 Login
                </button>
                {user && <span className="pill">💎 Credits: {user.credits}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <strong>🎯 How to Demo Guide</strong>
            <span className="badge warn">For the Judges</span>
          </div>
          <div className="card-body">
            <div className="list">
              <div className="item">
                <div className="title">1️⃣ Explore Profile & Skills</div>
                <div className="muted">See what skills you offer and want to learn.</div>
              </div>
              <div className="item">
                <div className="title">2️⃣ Mentor Availability</div>
                <div className="muted">Check how simple it is to add and manage your available time slots.</div>
              </div>
              <div className="item">
                <div className="title">3️⃣ Book from Marketplace</div>
                <div className="muted">Find a mentor and instantly confirm a slot (Costs 10 Credits).</div>
              </div>
              <div className="item">
                <div className="title">4️⃣ Engage in Real-time</div>
                <div className="muted">Open Sessions and use the real-time chat powered by Socket.io.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const MarketplaceView = () => {
    return (
      <div className="grid2">
        <div className="card">
          <div className="card-head">
            <div>
              <strong style={{ fontSize: 16 }}>🔍 Marketplace</strong>
              <div className="sub" style={{ marginTop: 4 }}>Search mentors by skill, filter by category/ratings, and check availability.</div>
            </div>
            <span className="badge brand">Discover</span>
          </div>
          <div className="card-body">
            <div className="grid2" style={{ marginBottom: 14 }}>
              <div className="field">
                <div className="label">Skill search</div>
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. React, Node.js, MySQL…"
                  onKeyDown={(e) => { if (e.key === 'Enter') fetchMentors(); }}
                />
              </div>
              <div className="field">
                <div className="label">Category filter</div>
                <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g. Frontend" />
              </div>
              <div className="field">
                <div className="label">Min rating (0-5)</div>
                <input
                  type="number"
                  min={0}
                  max={5}
                  step={0.1}
                  value={minRating}
                  onChange={(e) => setMinRating(Number(e.target.value))}
                />
              </div>
              <div className="field">
                <div className="label">Availability</div>
                <select value={availableOnly ? 'true' : 'false'} onChange={(e) => setAvailableOnly(e.target.value === 'true')}>
                  <option value="false">Show all mentors</option>
                  <option value="true">Only mentors with free slots</option>
                </select>
              </div>
            </div>

            <div className="row" style={{ marginBottom: 12 }}>
              <button className="btn primary" disabled={loading} onClick={fetchMentors}>
                {loading ? '⏳ Searching…' : '🔍 Search mentors'}
              </button>
              <span className="pill">💎 Cost: 10 credits/session</span>
            </div>

            {mentorError && (
              <div className="item" style={{ borderColor: 'rgba(255,77,109,.4)', background: 'rgba(255,77,109,.08)' }}>
                <div className="title">❌ Search error</div>
                <div className="muted">{mentorError}</div>
              </div>
            )}

            <div style={{ marginTop: 14 }}>
              {mentors.length === 0 && !loading && !mentorError && (
                <div className="item" style={{ textAlign: 'center', padding: '30px', animation: 'modalIn .4s ease' }}>
                  <div style={{ fontSize: 32, marginBottom: 12 }}>🔎</div>
                  <div className="title">No mentors found</div>
                  <div className="muted">Try adjusting your filters (like lowering the Min Rating). Click 'Search mentors' to refresh.</div>
                </div>
              )}
              <div className="mentor-list">
                {mentors.map((m) => (
                  <div key={m.id} className="card mentor-card" onClick={() => openBooking(m)}>
                    <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:8 }}>
                      <div style={{
                        width:42, height:42, borderRadius:12,
                        background:'linear-gradient(135deg, rgba(124,92,255,.35), rgba(53,211,255,.25))',
                        border:'1px solid rgba(124,92,255,.30)',
                        display:'flex', alignItems:'center', justifyContent:'center',
                        fontWeight:800, fontSize:16,
                      }}>
                        {(m.name || '?')[0].toUpperCase()}
                      </div>
                      <h3>{m.name}</h3>
                    </div>
                    <div className="meta">
                      <span className={`badge ${m.avg_rating >= 4 ? 'good' : 'brand'}`}>
                        {m.avg_rating ? <><StarRating value={m.avg_rating} /> {m.avg_rating}</> : '✨ New'}
                      </span>
                      <span className="badge">{m.review_count ? `${m.review_count} reviews` : 'No reviews yet'}</span>
                      <span className={`badge ${m.available_slots > 0 ? 'good' : 'warn'}`}>
                        {m.available_slots > 0 ? `📅 ${m.available_slots} slots` : '⚠️ No slots'}
                      </span>
                    </div>
                    <div className="skills">
                      {mentorChips(m).map((s) => (
                        <span key={s} className="skill-chip">
                          {s}
                        </span>
                      ))}
                      {!mentorChips(m).length && <span className="skill-chip">Offers: skills</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <strong>👤 Your profile snapshot</strong>
            <span className="badge good">Credits</span>
          </div>
          <div className="card-body">
            <div className="stats-row">
              <div className="stat-card" style={{ position: 'relative' }}>
                <div className="stat-value">{user ? user.credits : 0}</div>
                <div className="stat-label">Credits</div>
                <button 
                  className="btn" 
                  style={{ 
                    position: 'absolute', top: 5, right: 5, padding: '2px 6px', fontSize: 10,
                    background: 'rgba(46,229,157,.15)', borderColor: 'rgba(46,229,157,.4)', color: '#2EE59D'
                  }}
                  onClick={handleTopUp}
                  title="Demo Top-up (+50 credits)"
                >
                  + Add
                </button>
              </div>
              <div className="stat-card">
                <div className="stat-value">{sessions.length}</div>
                <div className="stat-label">Sessions</div>
              </div>
            </div>
            <div className="list">
              <div className="item">
                <div className="title">🏆 How to win</div>
                <div className="muted">
                  Make one user a mentor by adding "Offers" + availability. Then use another user as learner to book and chat.
                </div>
              </div>
              <div className="item">
                <div className="title">⚡ Real-time feature</div>
                <div className="muted">Open a session → chat updates instantly using Socket.io and also stores messages in MySQL.</div>
              </div>
              <div className="item">
                <div className="title">🔄 Quick actions</div>
                <div className="muted">
                  <button className="btn" style={{ marginTop:6, padding:'8px 14px' }} onClick={() => setView('profile')}>Go to Profile →</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const ProfileView = () => {
    const addOffer = () => {
      const name = offerSkill.trim();
      const cat = offerCat.trim();
      if (!name || !cat) return;
      if (profileOffers.some((s) => s.skill_name === name && s.category === cat)) return;
      setProfileOffers((prev) => [...prev, { skill_name: name, category: cat }]);
      setOfferSkill('');
    };
    const addLearn = () => {
      const name = learnSkill.trim();
      const cat = learnCat.trim();
      if (!name || !cat) return;
      if (profileLearns.some((s) => s.skill_name === name && s.category === cat)) return;
      setProfileLearns((prev) => [...prev, { skill_name: name, category: cat }]);
      setLearnSkill('');
    };

    const removeOffer = (idx) => setProfileOffers((prev) => prev.filter((_, i) => i !== idx));
    const removeLearn = (idx) => setProfileLearns((prev) => prev.filter((_, i) => i !== idx));

    const saveSkills = async () => {
      setLoading(true);
      try {
        await apiFetch('/api/skills/me', {
          method: 'PUT',
          body: {
            offers: profileOffers,
            learns: profileLearns,
          },
        });
        showToast('good', 'Saved! ✅', 'Your skill profile is updated.');
      } catch (e) {
        showToast('bad', 'Save failed', e.message);
      } finally {
        setLoading(false);
      }
    };

    const createSlot = async () => {
      if (!slotStart || !slotEnd) return showToast('warn', 'Missing', 'Pick start and end time.');
      setLoading(true);
      try {
        await apiFetch('/api/timeslots', {
          method: 'POST',
          body: {
            start_time: new Date(slotStart).toISOString(),
            end_time: new Date(slotEnd).toISOString(),
          },
        });
        showToast('good', 'Availability saved! 📅', 'Learners can book this slot now.');
        const data = await apiFetch(`/api/timeslots/mentor/${user.id}?limit=20`);
        setMySlots(data.slots || []);
        setSlotStart('');
        setSlotEnd('');
      } catch (e) {
        showToast('bad', 'Slot failed', e.message);
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="grid2">
        <div className="card">
          <div className="card-head">
            <div>
              <strong style={{ fontSize: 16 }}>👤 Profile</strong>
              <div className="sub" style={{ marginTop: 4 }}>Set skills you offer/learn and create mentor availability slots.</div>
            </div>
            <span className="badge good">You</span>
          </div>
          <div className="card-body">
            <div className="stats-row">
              <div className="stat-card">
                <div className="stat-value">{user?.credits ?? 0}</div>
                <div className="stat-label">Credits</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{profileOffers.length}</div>
                <div className="stat-label">Offers</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{profileLearns.length}</div>
                <div className="stat-label">Learns</div>
              </div>
            </div>

            <div className="grid2" style={{ marginTop: 4 }}>
              <div className="card" style={{ background: 'rgba(255,255,255,.02)' }}>
                <div className="card-head">
                  <strong>🎯 Offers</strong>
                  <span className="badge brand">{profileOffers.length}</span>
                </div>
                <div className="card-body">
                  <div className="grid2">
                    <div className="field">
                      <div className="label">Skill name</div>
                      <input
                        value={offerSkill}
                        onChange={(e) => setOfferSkill(e.target.value)}
                        placeholder="e.g. React"
                        onKeyDown={(e) => { if (e.key === 'Enter') addOffer(); }}
                      />
                    </div>
                    <div className="field">
                      <div className="label">Category</div>
                      <input value={offerCat} onChange={(e) => setOfferCat(e.target.value)} placeholder="Frontend" />
                    </div>
                  </div>
                  <div className="row" style={{ marginTop: 10 }}>
                    <button className="btn" onClick={addOffer}>
                      ➕ Add offer
                    </button>
                  </div>
                  <div style={{ marginTop: 12 }} className="list">
                    {profileOffers.map((o, idx) => (
                      <div key={`${o.skill_name}-${idx}`} className="item">
                        <div className="title">{o.skill_name}</div>
                        <div className="muted">{o.category}</div>
                        <div className="row" style={{ marginTop: 8 }}>
                          <button className="btn bad" onClick={() => removeOffer(idx)} style={{ padding:'6px 12px', fontSize:12 }}>
                            🗑 Remove
                          </button>
                        </div>
                      </div>
                    ))}
                    {!profileOffers.length && <div className="muted">No offers yet. Add skills you can teach.</div>}
                  </div>
                </div>
              </div>

              <div className="card" style={{ background: 'rgba(255,255,255,.02)' }}>
                <div className="card-head">
                  <strong>📖 Learns</strong>
                  <span className="badge brand">{profileLearns.length}</span>
                </div>
                <div className="card-body">
                  <div className="grid2">
                    <div className="field">
                      <div className="label">Skill name</div>
                      <input
                        value={learnSkill}
                        onChange={(e) => setLearnSkill(e.target.value)}
                        placeholder="e.g. MySQL"
                        onKeyDown={(e) => { if (e.key === 'Enter') addLearn(); }}
                      />
                    </div>
                    <div className="field">
                      <div className="label">Category</div>
                      <input value={learnCat} onChange={(e) => setLearnCat(e.target.value)} placeholder="Database" />
                    </div>
                  </div>
                  <div className="row" style={{ marginTop: 10 }}>
                    <button className="btn" onClick={addLearn}>
                      ➕ Add learn
                    </button>
                  </div>
                  <div style={{ marginTop: 12 }} className="list">
                    {profileLearns.map((l, idx) => (
                      <div key={`${l.skill_name}-${idx}`} className="item">
                        <div className="title">{l.skill_name}</div>
                        <div className="muted">{l.category}</div>
                        <div className="row" style={{ marginTop: 8 }}>
                          <button className="btn bad" onClick={() => removeLearn(idx)} style={{ padding:'6px 12px', fontSize:12 }}>
                            🗑 Remove
                          </button>
                        </div>
                      </div>
                    ))}
                    {!profileLearns.length && <div className="muted">No learn skills yet. Add skills you want to learn.</div>}
                  </div>
                </div>
              </div>
            </div>

            <div className="row" style={{ marginTop: 16 }}>
              <button className="btn primary" disabled={loading} onClick={saveSkills}>
                {loading ? '⏳ Saving…' : '💾 Save skills'}
              </button>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <strong style={{ fontSize: 16 }}>📅 Availability</strong>
              <div className="sub" style={{ marginTop: 4 }}>Create time slots (mentor). Learners can book them from Marketplace.</div>
            </div>
            <span className="badge good">Slots</span>
          </div>
          <div className="card-body">
            <div className="grid2">
              <div className="field">
                <div className="label">Start time</div>
                <input type="datetime-local" value={slotStart} onChange={(e) => setSlotStart(e.target.value)} />
              </div>
              <div className="field">
                <div className="label">End time</div>
                <input type="datetime-local" value={slotEnd} onChange={(e) => setSlotEnd(e.target.value)} />
              </div>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn primary" disabled={loading} onClick={createSlot}>
                {loading ? '⏳ Saving…' : '📅 Create time slot'}
              </button>
            </div>

            <div style={{ marginTop: 16 }} className="list">
              <div className="item">
                <div className="title">📋 Upcoming available slots</div>
                <div className="muted">{slotsLoading ? '⏳ Loading…' : `${mySlots.length} slots shown`}</div>
              </div>
              {mySlots.map((s) => (
                <div key={s.id} className="item">
                  <div className="title">🕐 {formatDateTime(s.start_time)} → {formatDateTime(s.end_time)}</div>
                  <div className="muted">
                    <span className={`badge ${s.is_booked ? 'warn' : 'good'}`} style={{ marginTop:4 }}>
                      {s.is_booked ? '📌 Booked' : '✅ Free'}
                    </span>
                  </div>
                </div>
              ))}
              {!mySlots.length && <div className="muted">No upcoming slots yet. Add one above.</div>}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const SessionsView = () => {
    return (
      <div className="split">
        <div className="card">
          <div className="card-head">
            <div>
              <strong style={{ fontSize: 16 }}>📋 Sessions</strong>
              <div className="sub" style={{ marginTop: 4 }}>Bookings, completion, and ratings. Chat opens when you select a session.</div>
            </div>
            <span className="badge brand">History</span>
          </div>
          <div className="card-body">
            <div className="list">
              {sessions.length === 0 ? (
                <div className="item">
                  <div className="title">📝 No sessions yet</div>
                  <div className="muted">Go to Marketplace and book a mentor slot to get started.</div>
                </div>
              ) : (
                sessions.map((s) => {
                  const isLearner = user && Number(s.learner_id) === user.id;
                  const isMentor = user && Number(s.mentor_id) === user.id;
                  const completed = s.status === 'completed';
                  const selected = Number(selectedSessionId) === Number(s.id);
                  const reviewSubmittedForThis = reviewSubmitted.has(Number(s.id));

                  return (
                    <div
                      key={s.id}
                      className="item"
                      style={{
                        borderColor: selected ? 'rgba(124,92,255,.55)' : 'rgba(255,255,255,.10)',
                        background: selected ? 'rgba(124,92,255,.08)' : undefined,
                        cursor: 'pointer',
                        transition: 'all .2s ease',
                      }}
                      onClick={() => setSelectedSessionId(s.id)}
                    >
                      <div className="title">
                        {s.skill_name} • {s.category}
                      </div>
                      <div className="muted">
                        🕐 {formatDateTime(s.start_time)} → {formatDateTime(s.end_time)}
                        <br />
                        👤 Mentor: {s.mentor_name} • Learner: {s.learner_name}
                        <br />
                        Status:{' '}
                        <span
                          className={`badge ${completed ? 'good' : 'warn'}`}
                          style={{ marginLeft: 4, verticalAlign: 'middle' }}
                        >
                          {completed ? '✅' : '🔄'} {s.status}
                        </span>
                      </div>

                      <div className="row" style={{ marginTop: 10 }}>
                        <button
                          className="btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSessionId(s.id);
                          }}
                        >
                          💬 {s.status === 'scheduled' ? 'Open Chat' : 'Chat'}
                        </button>
                        {isMentor && s.status === 'scheduled' && (
                          <button
                            className="btn good"
                            onClick={(e) => {
                              e.stopPropagation();
                              completeSession(s.id);
                            }}
                          >
                            ✅ Mark completed
                          </button>
                        )}
                      </div>

                      {completed && isLearner && !reviewSubmittedForThis && (
                        <div style={{ marginTop: 12 }} className="card" data-variant="review">
                          <div className="card-body">
                            <div className="row">
                              <div className="field" style={{ flex: 1 }}>
                                <div className="label">Rating (1-5)</div>
                                <input
                                  type="number"
                                  min={1}
                                  max={5}
                                  step={1}
                                  value={(reviewDraftBySession[s.id]?.rating ?? 5)}
                                  onChange={(e) => {
                                    const rating = Number(e.target.value);
                                    setReviewDraftBySession((prev) => ({ ...prev, [s.id]: { ...(prev[s.id] || {}), rating } }));
                                  }}
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </div>
                              <div className="field" style={{ flex: 2 }}>
                                <div className="label">Comment</div>
                                <input
                                  value={(reviewDraftBySession[s.id]?.comment ?? '')}
                                  onChange={(e) => {
                                    const comment = e.target.value;
                                    setReviewDraftBySession((prev) => ({ ...prev, [s.id]: { ...(prev[s.id] || {}), comment } }));
                                  }}
                                  placeholder="What helped you?"
                                  onClick={(e) => e.stopPropagation()}
                                />
                              </div>
                            </div>
                            <div className="row" style={{ marginTop: 10 }}>
                              <button
                                className="btn primary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  submitReview(s.id);
                                }}
                                disabled={loading}
                              >
                                ⭐ Submit review
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <strong style={{ fontSize: 16 }}>💬 Chat</strong>
              <div className="sub" style={{ marginTop: 4 }}>
                {selectedSessionId ? `Session #${selectedSessionId}` : 'Select a session to chat'}
              </div>
            </div>
            <span className={`badge ${selectedSessionId ? 'brand' : ''}`}>
              {selectedSessionId ? '🟢 Live' : '⚪ Idle'}
            </span>
          </div>
          <div className="card-body">
            {!selectedSessionId ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: '350px', background: 'rgba(0,0,0,0.15)', borderRadius: '16px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.8 }}>💬</div>
                <div className="title" style={{ fontSize: '18px', fontWeight: 700, marginBottom: '8px' }}>Your Learning Hub</div>
                <div className="muted" style={{ maxWidth: '280px', lineHeight: 1.6 }}>Select an active or past session to view chat history or continue your real-time conversation.</div>
              </div>
            ) : (
              <div className="chat">
                <div className="chat-log">
                  {messages.length === 0 ? (
                    <div className="item">
                      <div className="title">👋 No messages yet</div>
                      <div className="muted">Send the first message to start the learning flow.</div>
                    </div>
                  ) : (
                    messages.map((m) => {
                      const senderId = Number(m.sender_id ?? m.senderId);
                      const isMe = user && Number(senderId) === user.id;
                      return (
                        <div key={m.id} className={`bubble ${isMe ? 'me' : ''}`}>
                          <div className="meta">
                            {isMe ? '👤 You' : '🧑‍🏫 Partner'} • {m.createdAt ? formatDateTime(m.createdAt) : formatDateTime(m.created_at)}
                          </div>
                          <div className="msg">{m.message}</div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatEndRef} />
                </div>

                <div className="chat-composer">
                  <input
                    value={messageDraft}
                    onChange={(e) => setMessageDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') sendMessage();
                    }}
                    placeholder={socketReadySessionId === Number(selectedSessionId) ? 'Type a message…' : 'Joining chat…'}
                    disabled={!socketReadySessionId || Number(socketReadySessionId) !== Number(selectedSessionId)}
                  />
                  <button
                    className="btn primary"
                    disabled={!socketReadySessionId || Number(socketReadySessionId) !== Number(selectedSessionId) || sendingMessage}
                    onClick={sendMessage}
                  >
                    {sendingMessage ? '⏳' : '📤 Send'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="app">
      <div className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="logo">S</div>
            <div>
              SkillSwap
              <div style={{ color: 'rgba(255,255,255,.55)', fontSize: 11, marginTop: 2, fontWeight: 500 }}>Peer Learning + Mentorship</div>
            </div>
          </div>

          <div className="nav">
            {user && (
              <div className="socket-status" title={socketConnected ? 'Real-time connected' : 'Real-time disconnected'}>
                <span className={`dot ${socketConnected ? 'online' : 'offline'}`}></span>
                <span className="status-text">{socketConnected ? 'Realtime: Online' : 'Realtime: Offline'}</span>
              </div>
            )}
            <button data-active={view === 'market'} onClick={() => setView('market')} disabled={!user}>
              🏪 Marketplace
            </button>
            <button data-active={view === 'profile'} onClick={() => setView('profile')} disabled={!user}>
              👤 Profile
            </button>
            <button data-active={view === 'sessions'} onClick={() => setView('sessions')} disabled={!user}>
              📋 Sessions
            </button>
            {!user ? (
              <button data-active={view === 'auth' || view === 'landing'} onClick={() => setView('auth')}>
                🔑 Login
              </button>
            ) : (
              <button
                onClick={async () => {
                  try {
                    await apiFetch('/api/auth/logout', { method: 'POST' });
                  } catch {}
                  setUser(null);
                  setView('landing');
                  setSessions([]);
                  setSelectedSessionId(null);
                  setMessages([]);
                  showToast('good', 'Logged out 👋', 'See you soon.');
                  try {
                    socketRef.current?.disconnect();
                  } catch {}
                  socketRef.current = null;
                }}
              >
                🚪 Logout
              </button>
            )}
            {user && (
              <span className="pill" style={{ background:'rgba(124,92,255,.08)', borderColor:'rgba(124,92,255,.3)' }}>
                💎 {user.credits} credits
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="wrap" key={view}>
        {view === 'landing' && LandingView()}
        {view === 'auth' && AuthView()}
        {view === 'market' && user && MarketplaceView()}
        {view === 'profile' && user && ProfileView()}
        {view === 'sessions' && user && SessionsView()}
      </div>

      <Modal
        open={bookingOpen}
        title={selectedMentor ? `📅 Book with ${selectedMentor.name}` : '📅 Book a session'}
        onClose={() => setBookingOpen(false)}
      >
        {!user ? (
          <div className="item">
            <div className="title">🔒 Login required</div>
            <div className="muted">You must be logged in to book sessions and chat.</div>
          </div>
        ) : (
          <div className="grid2">
            <div>
              <div className="item">
                <div className="title">1️⃣ Choose skill</div>
                <div className="muted">Select a skill you want to learn (based on your profile learn skills).</div>
              </div>

              <div style={{ marginTop: 12 }} className="field">
                <div className="label">Skill to learn</div>
                {(() => {
                  if (!selectedMentor) return null;
                  const names = (selectedMentor.offered_skills || '').split(',').map(s => s.trim()).filter(Boolean);
                  const ids = (selectedMentor.offered_skill_ids || '').split(',').map(s => s.trim()).filter(Boolean);
                  
                  if (names.length === 0) {
                    return (
                      <div className="item" style={{ borderColor: 'rgba(255,176,32,.4)', background: 'rgba(255,176,32,.08)', textAlign: 'center' }}>
                        <div className="title">⚠️ No skills found</div>
                        <div className="muted">This mentor hasn't listed any skills yet.</div>
                      </div>
                    );
                  }

                  return (
                    <select value={skillPickId} onChange={(e) => setSkillPickId(e.target.value)}>
                      <option value="">Select skill…</option>
                      {names.map((name, idx) => {
                        const sid = ids[idx];
                        if (!sid) return null;
                        return (
                          <option key={sid} value={sid}>
                            {name}
                          </option>
                        );
                      })}
                    </select>
                  );
                })()}
              </div>

              <div style={{ marginTop: 12 }} className="row">
                {user.credits < 10 && (
                  <div className="badge warn" style={{ marginRight: 8 }}>Insufficient credits (10 required)</div>
                )}
                <button className="btn primary" disabled={!skillPickId || slotLoading || user.credits < 10} onClick={loadSlots}>
                  {slotLoading ? '⏳ Loading slots…' : '📅 Load available time slots'}
                </button>
              </div>

              <div style={{ marginTop: 14 }} className="item">
                <div className="title">2️⃣ Pick a slot</div>
                <div className="muted">Mentor time slots are fetched and double booking is blocked by backend.</div>
              </div>

              <div style={{ marginTop: 12 }} className="list">
                {slots.map((s) => (
                  <div
                    key={s.id}
                    className="item"
                    style={{
                      borderColor: Number(slotPickId) === Number(s.id) ? 'rgba(124,92,255,.55)' : undefined,
                      background: Number(slotPickId) === Number(s.id) ? 'rgba(124,92,255,.08)' : undefined,
                      cursor: 'pointer',
                    }}
                    onClick={() => setSlotPickId(String(s.id))}
                  >
                    <div className="title">🕐 {formatDateTime(s.start_time)} → {formatDateTime(s.end_time)}</div>
                    <div className="muted">
                      <span className={`badge ${s.is_booked ? 'warn' : 'good'}`}>
                        {s.is_booked ? '❌ Booked' : '✅ Available'}
                      </span>
                    </div>
                  </div>
                ))}
                {!slots.length && (
                  <div className="muted">
                    {slotLoading ? '⏳ Loading…' : 'No slots loaded yet. Select a skill and click "Load available time slots".'}
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="item">
                <div className="title">📋 Booking summary</div>
                <div className="muted">
                  Mentor: <b>{selectedMentor ? selectedMentor.name : '…'}</b>
                  <br />
                  Credit cost: <b>10 credits</b>
                  <br />
                  Session status on booking: <b>scheduled</b>
                </div>
              </div>
              <div className="item" style={{ marginTop: 12 }}>
                <div className="title">3️⃣ Confirm booking</div>
                <div className="muted">
                  On booking:
                  <br />• Learner credits are deducted
                  <br />• Time slot marked as booked
                  <br />• Session record created
                </div>
              </div>

              <div style={{ marginTop: 14 }} className="row">
                <button className="btn good" disabled={!canBook || loading} onClick={confirmBooking}>
                  {loading ? '⏳ Booking…' : '✅ Confirm booking'}
                </button>
              </div>

              <div className="item" style={{ marginTop: 12 }}>
                <div className="title">💬 Real-time chat</div>
                <div className="muted">After booking, open Sessions → select the session → chat updates instantly (Socket.io).</div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {toast && (
        <div className="toast" data-tone={toast.tone || 'warn'}>
          <div style={{ marginTop: 2 }}>
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background:
                  toast.tone === 'good'
                    ? 'rgba(46,229,157,.95)'
                    : toast.tone === 'bad'
                      ? 'rgba(255,77,109,.95)'
                      : 'rgba(255,176,32,.95)',
                boxShadow:
                  toast.tone === 'good'
                    ? '0 0 10px rgba(46,229,157,.5)'
                    : toast.tone === 'bad'
                      ? '0 0 10px rgba(255,77,109,.5)'
                      : '0 0 10px rgba(255,176,32,.5)',
              }}
            />
          </div>
          <div>
            <strong>{toast.title}</strong>
            <p>{toast.msg}</p>
          </div>
        </div>
      )}
    </div>
  );
}
