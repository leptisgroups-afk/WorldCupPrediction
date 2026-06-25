'use client';

import { useState, useEffect } from 'react';
import { 
  Trophy, 
  MapPin, 
  Phone, 
  Mail, 
  FileText, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  ChevronRight, 
  User, 
  ListFilter,
  Check,
  Eye,
  LogOut
} from 'lucide-react';

interface Match {
  id: string;
  teamA: string;
  teamB: string;
  teamAFlag: string | null;
  teamBFlag: string | null;
  matchDateTime: string;
  groupName: string | null;
  stage: string;
  venue: string | null;
  status: string;
  computedStatus: string;
  teamAScore?: number | null;
  teamBScore?: number | null;
}

interface Prediction {
  id: string;
  predictedTeamAScore: number;
  predictedTeamBScore: number;
  submittedAt: string;
  isCorrect: boolean | null;
  status: string;
  match: {
    teamA: string;
    teamB: string;
    teamAFlag: string | null;
    teamBFlag: string | null;
    matchDateTime: string;
    teamAScore: number | null;
    teamBScore: number | null;
    status: string;
  };
}

export default function LandingPage() {
  // Page state
  const [upcomingMatches, setUpcomingMatches] = useState<Match[]>([]);
  const [openMatches, setOpenMatches] = useState<Match[]>([]);
  const [myPredictions, setMyPredictions] = useState<Prediction[]>([]);
  const [nextMatch, setNextMatch] = useState<Match | null>(null);
  
  // Timer state
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  // User state
  const [customer, setCustomer] = useState<{
    id: string;
    fullName: string;
    mobileNumber: string;
    billNumber: string;
  } | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [pendingMobile, setPendingMobile] = useState('');
  
  // Modals / Tab states
  const [activeTab, setActiveTab] = useState<'fixtures' | 'predictions'>('fixtures');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showPredictModal, setShowPredictModal] = useState<Match | null>(null);
  const [modalMode, setModalMode] = useState<'register' | 'login' | 'forgot-password' | 'reset-password'>('register');
  
  // Form states
  const [registerForm, setRegisterForm] = useState({
    fullName: '',
    mobileNumber: '',
    email: '',
    billNumber: '',
    emirate: 'Dubai',
    city: '',
    area: '',
    latitude: '',
    longitude: '',
    consentAccepted: false,
    password: '',
    confirmPassword: ''
  });
  const [loginMobile, setLoginMobile] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Forgot / Reset password states
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetOtpCode, setResetOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [otpCode, setOtpCode] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [simulatedNotification, setSimulatedNotification] = useState<{
    smsCode?: string;
    whatsappCode?: string;
    mobileNumber: string;
  } | null>(null);

  // Errors & Alerts
  const [registerError, setRegisterError] = useState('');
  const [loginError, setLoginError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [predictError, setPredictError] = useState('');
  const [otpSuccess, setOtpSuccess] = useState('');
  const [predictSuccess, setPredictSuccess] = useState('');

  // Load initial data
  useEffect(() => {
    fetchUpcomingMatches();
    checkSession();
  }, []);

  // Fetch upcoming matches (public)
  const fetchUpcomingMatches = async () => {
    try {
      const res = await fetch('/api/matches/upcoming');
      const data = await res.json();
      if (data.success) {
        setUpcomingMatches(data.matches);
        if (data.matches.length > 0) {
          setNextMatch(data.matches[0]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Fetch open matches (for predictions, requires auth)
  const fetchOpenMatches = async () => {
    try {
      const res = await fetch('/api/matches/open');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setOpenMatches(data.matches);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Fetch customer predictions (requires auth)
  const fetchMyPredictions = async () => {
    try {
      const res = await fetch('/api/predictions/my');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setMyPredictions(data.predictions);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Check active session
  const checkSession = async () => {
    try {
      const res = await fetch('/api/customer/profile');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.customer) {
          setCustomer(data.customer);
          // Fetch prediction data once authenticated
          fetchOpenMatches();
          fetchMyPredictions();
        }
      }
    } catch (e) {
      console.error('No active session.');
    }
  };

  // Next match countdown timer
  useEffect(() => {
    if (!nextMatch) return;
    const kickoffTime = new Date(nextMatch.matchDateTime).getTime();

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const difference = kickoffTime - now;

      if (difference <= 0) {
        clearInterval(interval);
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0 });
      } else {
        const days = Math.floor(difference / (1000 * 60 * 60 * 24));
        const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        setTimeLeft({ days, hours, minutes, seconds });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [nextMatch]);

  // Resend OTP Cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  // Capture Geolocation
  const requestLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setRegisterForm((prev) => ({
            ...prev,
            latitude: position.coords.latitude.toString(),
            longitude: position.coords.longitude.toString()
          }));
        },
        (error) => {
          console.warn('Geolocation capture failed or denied.', error);
        }
      );
    }
  };

  // Register form submit
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterError('');
    
    if (registerForm.password !== registerForm.confirmPassword) {
      setRegisterError('Passwords do not match');
      return;
    }
    
    try {
      const res = await fetch('/api/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registerForm)
      });
      const data = await res.json();
      
      if (res.ok) {
        setCustomer(data.customer);
        setShowRegisterModal(false);
        // Clear form
        setRegisterForm({
          fullName: '',
          mobileNumber: '',
          email: '',
          billNumber: '',
          emirate: 'Dubai',
          city: '',
          area: '',
          latitude: '',
          longitude: '',
          consentAccepted: false,
          password: '',
          confirmPassword: ''
        });
        fetchOpenMatches();
        fetchMyPredictions();
      } else {
        setRegisterError(data.error || 'Registration failed');
      }
    } catch (err) {
      setRegisterError('Failed to connect to the server');
    }
  };

  // Login form submit (verifies credentials)
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    
    try {
      const res = await fetch('/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          mobileNumber: loginMobile,
          password: loginPassword
        })
      });
      const data = await res.json();
      
      if (res.ok) {
        setCustomer(data.customer);
        setShowRegisterModal(false);
        setLoginMobile('');
        setLoginPassword('');
        fetchOpenMatches();
        fetchMyPredictions();
      } else {
        setLoginError(data.error || 'Login failed');
      }
    } catch (err) {
      setLoginError('Failed to connect to the server');
    }
  };

  // Forgot password form submit (sends OTP to email)
  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setOtpError('');
    setOtpSuccess('');
    setSimulatedNotification(null);

    try {
      const res = await fetch('/api/customer/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail })
      });
      const data = await res.json();

      if (res.ok) {
        setModalMode('reset-password');
        setOtpSuccess(data.message);
        if (data.mockOtp) {
          setOtpSuccess(`[Simulation] OTP Code is ${data.mockOtp}`);
          setSimulatedNotification({
            smsCode: data.mockOtp,
            whatsappCode: data.mockOtp,
            mobileNumber: forgotEmail
          });
        }
      } else {
        setLoginError(data.error || 'Failed to request password reset');
      }
    } catch (err) {
      setLoginError('Failed to connect to the server');
    }
  };

  // Reset password form submit
  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');
    setOtpSuccess('');

    if (newPassword !== confirmNewPassword) {
      setOtpError('Passwords do not match');
      return;
    }

    try {
      const res = await fetch('/api/customer/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: forgotEmail,
          otpCode: resetOtpCode,
          newPassword
        })
      });
      const data = await res.json();

      if (res.ok) {
        setModalMode('login');
        setOtpSuccess('Password reset successfully. Please log in.');
        setResetOtpCode('');
        setNewPassword('');
        setConfirmNewPassword('');
      } else {
        setOtpError(data.error || 'Password reset failed');
      }
    } catch (err) {
      setOtpError('Failed to connect to the server');
    }
  };

  // Verify OTP submit (legacy fallback/unused now but kept)
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');
    setOtpSuccess('');

    try {
      const res = await fetch('/api/customer/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobileNumber: pendingMobile,
          otpCode
        })
      });
      const data = await res.json();

      if (res.ok) {
        setCustomer(data.customer);
        setShowRegisterModal(false);
        setIsVerifying(false);
        setOtpCode('');
        fetchOpenMatches();
        fetchMyPredictions();
      } else {
        setOtpError(data.error || 'OTP Verification failed');
      }
    } catch (err) {
      setOtpError('Failed to connect to the server');
    }
  };

  // Resend OTP (legacy fallback/unused now but kept)
  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setOtpError('');
    setOtpSuccess('');
    setSimulatedNotification(null);

    try {
      const res = await fetch('/api/customer/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobileNumber: pendingMobile })
      });
      const data = await res.json();

      if (res.ok) {
        setResendCooldown(60);
        setOtpSuccess('OTP code has been resent.');
        if (data.mockOtp) {
          setOtpSuccess(`[Simulation] New OTP Code is ${data.mockOtp}`);
          setSimulatedNotification({
            smsCode: data.mockOtp,
            whatsappCode: data.mockOtp,
            mobileNumber: data.mobileNumber || pendingMobile
          });
        }
      } else {
        setOtpError(data.error || 'Failed to resend OTP');
      }
    } catch (err) {
      setOtpError('Failed to connect to the server');
    }
  };

  // Prediction Submit
  const [predictedA, setPredictedA] = useState('');
  const [predictedB, setPredictedB] = useState('');

  const handlePredictSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPredictError('');
    setPredictSuccess('');

    if (!showPredictModal) return;

    try {
      const res = await fetch('/api/predictions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matchId: showPredictModal.id,
          predictedTeamAScore: predictedA,
          predictedTeamBScore: predictedB
        })
      });
      const data = await res.json();

      if (res.ok) {
        setPredictSuccess('Your prediction has been logged successfully!');
        setPredictedA('');
        setPredictedB('');
        fetchOpenMatches();
        fetchMyPredictions();
        setTimeout(() => {
          setShowPredictModal(null);
          setPredictSuccess('');
        }, 1500);
      } else {
        setPredictError(data.error || 'Failed to submit prediction');
      }
    } catch (err) {
      setPredictError('Failed to connect to the server');
    }
  };

  // Log Out Customer
  const handleLogout = () => {
    // Clear cookies by setting cookie with past expiry, or trigger standard page refresh
    document.cookie = "customer_token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    setCustomer(null);
    setOpenMatches([]);
    setMyPredictions([]);
  };

  return (
    <div className="bg-[#021410] text-white font-sans min-h-screen relative overflow-x-hidden selection:bg-leptis-gold selection:text-black turf-grid">
      
      {/* Background Stadium Glow Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[650px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-pitch-green-light/40 via-transparent to-transparent pointer-events-none z-0 animate-pulse-glow" />
      <div className="absolute top-[15%] left-[-15%] w-[400px] h-[400px] rounded-full bg-leptis-blue/15 blur-[120px] pointer-events-none animate-float" />
      <div className="absolute top-[45%] right-[-15%] w-[500px] h-[500px] rounded-full bg-leptis-gold/5 blur-[150px] pointer-events-none animate-float" style={{ animationDelay: '-3s' }} />

      {/* Header Panel */}
      <header className="relative z-10 border-b border-white/5 bg-[#01100c]/85 backdrop-blur-lg sticky top-0">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 flex items-center justify-center">
              <img 
                src="/leptis-logo.png" 
                alt="Leptis Logo" 
                className="w-full h-full object-contain filter drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]"
              />
            </div>
            <div>
              <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                LEPTIS WORLD CUP
              </span>
              <span className="block text-[10px] text-leptis-gold font-black uppercase tracking-widest">Score Challenge 2026</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {customer ? (
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <span className="block text-sm font-semibold text-slate-200">{customer.fullName}</span>
                  <span className="block text-[10px] text-emerald-400 font-extrabold uppercase tracking-wide">● OTP Verified</span>
                </div>
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border border-red-500/20 bg-red-950/20 hover:bg-red-900/40 text-red-400 text-xs font-semibold transition"
                >
                  <LogOut size={13} />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setLoginMobile('');
                    setLoginError('');
                    setModalMode('login');
                    setIsVerifying(false);
                    setShowRegisterModal(true);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-slate-200 font-bold text-xs uppercase tracking-wider transition-all"
                >
                  Log In
                </button>
                <button 
                  onClick={() => {
                    setRegisterForm({
                      fullName: '',
                      mobileNumber: '',
                      email: '',
                      billNumber: '',
                      emirate: 'Dubai',
                      city: '',
                      area: '',
                      latitude: '',
                      longitude: '',
                      consentAccepted: false,
                      password: '',
                      confirmPassword: ''
                    });
                    setRegisterError('');
                    setModalMode('register');
                    setIsVerifying(false);
                    setShowRegisterModal(true);
                  }}
                  className="relative overflow-hidden group px-5 py-2.5 rounded-xl bg-gradient-to-r from-leptis-gold to-leptis-gold-dark text-black font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-leptis-gold/25 hover:scale-[1.03] hover:shadow-leptis-gold/45 active:scale-[0.98] transition-all"
                >
                  Register & Play
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Campaign Hero Section */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 pt-16 pb-10 text-center">
        
        {/* Trophy Decoration */}
        <div className="mb-6 flex justify-center animate-float">
          <div className="relative">
            <div className="absolute inset-0 bg-leptis-gold/30 rounded-full blur-2xl scale-120 animate-pulse" />
            <div className="w-20 h-20 rounded-full bg-gradient-to-b from-slate-900 via-emerald-950 to-pitch-dark p-4 flex items-center justify-center shadow-2xl border-2 border-leptis-gold/70">
              <Trophy className="text-leptis-gold w-12 h-12 drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
            </div>
          </div>
        </div>

        <h1 className="text-4xl sm:text-7xl font-black tracking-tight leading-none text-gold-gradient drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]">
          PREDICT THE SCORE & WIN
        </h1>
        <p className="mt-5 text-sm sm:text-base text-slate-300 max-w-2xl mx-auto font-medium leading-relaxed">
          Register your <span className="text-leptis-gold font-black">Leptis Hypermarket</span> shopping bill, guess the exact scores of World Cup 2026 matches, and enter the lucky draw to win grand prizes!
        </p>

        {/* Next Match Countdown Card (Stadium Scoreboard Style) */}
        {nextMatch && (
          <div className="mt-10 max-w-lg mx-auto p-6 rounded-2xl border border-emerald-500/20 bg-gradient-to-b from-pitch-green/45 to-pitch-dark/75 backdrop-blur-xl shadow-3xl relative overflow-hidden animate-border-glow">
            <div className="absolute top-0 right-0 w-24 h-24 bg-leptis-gold/5 blur-2xl rounded-full" />
            
            <span className="text-[10px] font-black uppercase tracking-widest text-leptis-gold px-3.5 py-1 bg-black/40 rounded-full border border-white/5">
              ⚽ Countdown to Kickoff
            </span>
            
            <div className="mt-6 flex justify-center items-center gap-4">
              <div className="text-center">
                <span className="block text-[9px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Days</span>
                <span className="font-mono text-3xl font-black bg-black/50 border border-white/5 rounded-lg px-3 py-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] text-emerald-400 font-extrabold shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                  {timeLeft.days}
                </span>
              </div>
              <span className="text-xl font-bold text-emerald-500/50 pt-4 animate-pulse">:</span>
              <div className="text-center">
                <span className="block text-[9px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Hours</span>
                <span className="font-mono text-3xl font-black bg-black/50 border border-white/5 rounded-lg px-3 py-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] text-emerald-400 font-extrabold shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                  {String(timeLeft.hours).padStart(2, '0')}
                </span>
              </div>
              <span className="text-xl font-bold text-emerald-500/50 pt-4 animate-pulse">:</span>
              <div className="text-center">
                <span className="block text-[9px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Mins</span>
                <span className="font-mono text-3xl font-black bg-black/50 border border-white/5 rounded-lg px-3 py-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] text-emerald-400 font-extrabold shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                  {String(timeLeft.minutes).padStart(2, '0')}
                </span>
              </div>
              <span className="text-xl font-bold text-emerald-500/50 pt-4 animate-pulse">:</span>
              <div className="text-center">
                <span className="block text-[9px] text-slate-400 uppercase font-bold tracking-wider mb-1.5">Secs</span>
                <span className="font-mono text-3xl font-black bg-black/50 border border-white/5 rounded-lg px-3 py-1.5 shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)] text-leptis-gold font-extrabold shadow-[0_0_15px_rgba(245,158,11,0.25)]">
                  {String(timeLeft.seconds).padStart(2, '0')}
                </span>
              </div>
            </div>

            <div className="mt-8 flex items-center justify-between border-t border-white/5 pt-5">
              <div className="flex items-center gap-2.5">
                {nextMatch.teamAFlag && <img src={nextMatch.teamAFlag} alt={nextMatch.teamA} className="w-8 h-5 object-cover rounded shadow" />}
                <span className="font-bold text-sm tracking-tight">{nextMatch.teamA}</span>
              </div>
              <span className="text-[10px] text-slate-400 font-extrabold px-3 py-1 bg-black/40 border border-white/5 rounded-xl">VS</span>
              <div className="flex items-center gap-2.5">
                <span className="font-bold text-sm tracking-tight">{nextMatch.teamB}</span>
                {nextMatch.teamBFlag && <img src={nextMatch.teamBFlag} alt={nextMatch.teamB} className="w-8 h-5 object-cover rounded shadow" />}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Customer Portal / Match Hub */}
      <section className="relative z-10 max-w-6xl mx-auto px-4 py-8">
        
        {customer ? (
          // Verified Customer Panel
          <div>
            <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-6">
              <div className="flex gap-4">
                <button
                  onClick={() => setActiveTab('fixtures')}
                  className={`px-5 py-2.5 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all ${
                    activeTab === 'fixtures' 
                      ? 'bg-emerald-950/60 text-leptis-gold border border-leptis-gold/20' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Predict Matches
                </button>
                <button
                  onClick={() => setActiveTab('predictions')}
                  className={`px-5 py-2.5 font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all ${
                    activeTab === 'predictions' 
                      ? 'bg-emerald-950/60 text-leptis-gold border border-leptis-gold/20' 
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  My Predictions ({myPredictions.length})
                </button>
              </div>
            </div>

            {activeTab === 'fixtures' ? (
              // Open Matches Prediction List
              <div>
                <h3 className="text-lg font-bold mb-5 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Matches Open for Prediction
                </h3>
                {openMatches.length === 0 ? (
                  <div className="p-10 rounded-2xl border border-white/5 bg-slate-950/40 backdrop-blur text-center text-slate-400 font-medium">
                    No matches are currently open for prediction. Predictions open exactly 48 hours before kickoff.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {openMatches.map((match) => (
                      <div key={match.id} className="p-6 rounded-2xl glass-card glass-card-hover flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-center text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mb-4">
                            <span>{match.stage} • {match.groupName}</span>
                            <span className="text-emerald-400">Open until kickoff</span>
                          </div>
                          <div className="flex items-center justify-between my-5">
                            <div className="flex items-center gap-3">
                              {match.teamAFlag && <img src={match.teamAFlag} alt={match.teamA} className="w-10 h-6 object-cover rounded shadow" />}
                              <span className="font-extrabold text-base tracking-tight">{match.teamA}</span>
                            </div>
                            <span className="text-xs font-black text-slate-500 bg-black/40 border border-white/5 rounded-full px-2.5 py-1">VS</span>
                            <div className="flex items-center gap-3 flex-row-reverse">
                              {match.teamBFlag && <img src={match.teamBFlag} alt={match.teamB} className="w-10 h-6 object-cover rounded shadow" />}
                              <span className="font-extrabold text-base tracking-tight">{match.teamB}</span>
                            </div>
                          </div>
                          <div className="text-xs text-slate-400 mt-2 flex items-center gap-2 border-t border-white/5 pt-3">
                            <Clock size={14} className="text-leptis-gold" />
                            <span>Kickoff: {new Date(match.matchDateTime).toLocaleString('en-US', { timeZone: 'Asia/Dubai', dateStyle: 'medium', timeStyle: 'short' })} UAE</span>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setPredictedA('');
                            setPredictedB('');
                            setPredictError('');
                            setPredictSuccess('');
                            setShowPredictModal(match);
                          }}
                          className="mt-6 w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-extrabold text-xs uppercase tracking-wider transition shadow-md hover:shadow-emerald-500/10 active:scale-[0.98]"
                        >
                          Submit Score Guess
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              // Predictions History List
              <div>
                <h3 className="text-lg font-bold mb-5">My Submitted Predictions</h3>
                {myPredictions.length === 0 ? (
                  <div className="p-10 rounded-2xl border border-white/5 bg-slate-950/40 backdrop-blur text-center text-slate-400 font-medium">
                    You have not submitted any match predictions yet. Click "Predict Matches" to start!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {myPredictions.map((pred) => (
                      <div key={pred.id} className="p-6 rounded-2xl glass-card relative overflow-hidden">
                        <div className="flex justify-between items-center text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mb-4">
                          <span>Submitted on {new Date(pred.submittedAt).toLocaleDateString()}</span>
                          {pred.isCorrect === null ? (
                            <span className="text-amber-400 font-bold px-2.5 py-1 bg-amber-950/45 rounded-xl border border-amber-500/20">Pending Result</span>
                          ) : pred.isCorrect ? (
                            <span className="text-emerald-400 font-bold px-2.5 py-1 bg-emerald-950/50 rounded-xl flex items-center gap-1 border border-emerald-500/20">
                              <CheckCircle size={12} /> Correct Guess
                            </span>
                          ) : (
                            <span className="text-red-400 font-bold px-2.5 py-1 bg-red-950/45 rounded-xl border border-red-500/20">Incorrect Score</span>
                          )}
                        </div>

                        <div className="flex items-center justify-between my-4">
                          <div className="text-center flex-1">
                            <span className="block font-bold text-sm">{pred.match.teamA}</span>
                            {pred.match.teamAFlag && <img src={pred.match.teamAFlag} alt={pred.match.teamA} className="w-8 h-5 object-cover rounded mx-auto mt-2 shadow" />}
                          </div>
                          <div className="text-center px-4">
                            <span className="block text-3xl font-black text-leptis-gold font-mono tracking-wide">
                              {pred.predictedTeamAScore} - {pred.predictedTeamBScore}
                            </span>
                            <span className="block text-[9px] uppercase tracking-widest text-slate-400 font-extrabold mt-1">Your Guess</span>
                          </div>
                          <div className="text-center flex-1">
                            <span className="block font-bold text-sm">{pred.match.teamB}</span>
                            {pred.match.teamBFlag && <img src={pred.match.teamBFlag} alt={pred.match.teamB} className="w-8 h-5 object-cover rounded mx-auto mt-2 shadow" />}
                          </div>
                        </div>

                        {pred.match.status === 'completed' && (
                          <div className="border-t border-white/5 pt-3.5 mt-4 flex justify-between items-center text-xs">
                            <span className="text-slate-400">Actual full-time score:</span>
                            <span className="font-extrabold text-white text-sm">
                              {pred.match.teamAScore} - {pred.match.teamBScore}
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          // Public Fixture & Score List
          <div>
            <h3 className="text-lg font-bold mb-5 text-center sm:text-left">World Cup 2026 Schedule & Highlights</h3>
            {upcomingMatches.length === 0 ? (
              <div className="p-10 rounded-2xl border border-white/5 bg-slate-950/40 backdrop-blur text-center text-slate-400 font-medium">
                No upcoming fixtures scheduled yet. Check back soon!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {upcomingMatches.map((match) => (
                  <div key={match.id} className="p-6 rounded-2xl glass-card glass-card-hover flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center text-[10px] text-slate-400 font-extrabold uppercase tracking-wider mb-4">
                        <span>{match.stage} • {match.groupName}</span>
                        {match.computedStatus === 'open' && (
                          <span className="text-emerald-400 px-2.5 py-1 bg-emerald-950/50 rounded-xl border border-emerald-500/20">Open for Prediction</span>
                        )}
                        {match.computedStatus === 'not_open' && (
                          <span className="text-slate-500 px-2.5 py-1 bg-white/5 rounded-xl">Opening soon</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between my-4">
                        <div className="flex items-center gap-3">
                          {match.teamAFlag && <img src={match.teamAFlag} alt={match.teamA} className="w-8 h-5 object-cover rounded shadow" />}
                          <span className="font-extrabold text-sm tracking-tight">{match.teamA}</span>
                        </div>
                        <span className="text-xs font-black text-slate-500 bg-black/40 border border-white/5 rounded-full px-2 py-0.5">VS</span>
                        <div className="flex items-center gap-3 flex-row-reverse">
                          {match.teamBFlag && <img src={match.teamBFlag} alt={match.teamB} className="w-8 h-5 object-cover rounded shadow" />}
                          <span className="font-extrabold text-sm tracking-tight">{match.teamB}</span>
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-3 border-t border-white/5 pt-3">
                        Venue: {match.venue || 'TBD'}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setShowRegisterModal(true);
                      }}
                      className="mt-5 w-full py-2.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/60 text-emerald-400 hover:text-white font-extrabold text-xs uppercase tracking-wider transition border border-emerald-500/10 active:scale-[0.98]"
                    >
                      Login/Register to Predict
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Customer Register / OTP Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-md p-7 rounded-3xl border border-white/10 bg-slate-950/95 text-white shadow-3xl my-8">
            <button 
              onClick={() => {
                setShowRegisterModal(false);
                setIsVerifying(false);
                setRegisterError('');
                setOtpError('');
                setOtpSuccess('');
              }}
              className="absolute top-5 right-5 text-slate-400 hover:text-white font-bold"
            >
              ✕
            </button>

            {modalMode === 'register' && (
              <div>
                <h3 className="text-xl font-black text-center text-gold-gradient tracking-tight">
                  REGISTER FOR CHALLENGE
                </h3>
                <p className="text-[11px] text-slate-400 text-center uppercase font-bold tracking-widest mt-1 mb-6">Enter shopping bill, mobile number & password</p>

                {registerError && (
                  <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 text-xs font-semibold mb-4 flex items-center gap-2">
                    <AlertTriangle size={15} />
                    <span>{registerError}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Full Name</label>
                    <div className="relative">
                      <User size={15} className="absolute left-3 top-3.5 text-slate-500" />
                      <input 
                        type="text" 
                        required
                        placeholder="John Doe"
                        value={registerForm.fullName}
                        onChange={(e) => setRegisterForm({...registerForm, fullName: e.target.value})}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold focus:ring-1 focus:ring-leptis-gold outline-none text-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Mobile Number (UAE)</label>
                    <div className="relative">
                      <Phone size={15} className="absolute left-3 top-3.5 text-slate-500" />
                      <input 
                        type="text" 
                        required
                        placeholder="50XXXXXXX"
                        value={registerForm.mobileNumber}
                        onChange={(e) => setRegisterForm({...registerForm, mobileNumber: e.target.value})}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold focus:ring-1 focus:ring-leptis-gold outline-none text-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Shopping Bill Number</label>
                    <div className="relative">
                      <FileText size={15} className="absolute left-3 top-3.5 text-slate-500" />
                      <input 
                        type="text" 
                        required
                        placeholder="LPT-123456"
                        value={registerForm.billNumber}
                        onChange={(e) => setRegisterForm({...registerForm, billNumber: e.target.value})}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold focus:ring-1 focus:ring-leptis-gold outline-none text-white transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Emirate</label>
                      <select
                        value={registerForm.emirate}
                        onChange={(e) => setRegisterForm({...registerForm, emirate: e.target.value})}
                        className="w-full px-3 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-white transition"
                      >
                        {['Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah'].map((em) => (
                          <option key={em} value={em}>{em}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">City</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Deira"
                        value={registerForm.city}
                        onChange={(e) => setRegisterForm({...registerForm, city: e.target.value})}
                        className="w-full px-3 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Area / Street Address</label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Al Rigga Road"
                      value={registerForm.area}
                      onChange={(e) => setRegisterForm({...registerForm, area: e.target.value})}
                      className="w-full px-3 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Email (Optional, required for password recovery)</label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3 top-3.5 text-slate-500" />
                      <input 
                        type="email" 
                        placeholder="john.doe@example.com"
                        value={registerForm.email}
                        onChange={(e) => setRegisterForm({...registerForm, email: e.target.value})}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold focus:ring-1 focus:ring-leptis-gold outline-none text-white transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Password (min 6 chars)</label>
                      <input 
                        type="password" 
                        required
                        placeholder="••••••"
                        value={registerForm.password}
                        onChange={(e) => setRegisterForm({...registerForm, password: e.target.value})}
                        className="w-full px-3 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-white transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1">Confirm Password</label>
                      <input 
                        type="password" 
                        required
                        placeholder="••••••"
                        value={registerForm.confirmPassword}
                        onChange={(e) => setRegisterForm({...registerForm, confirmPassword: e.target.value})}
                        className="w-full px-3 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-white transition"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={requestLocation}
                    className="w-full py-2 rounded-xl border border-white/5 bg-slate-900 hover:bg-slate-855 text-[10px] font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <MapPin size={13} className="text-leptis-gold" />
                    <span>
                      {registerForm.latitude ? 'GPS Coordinates Captured ✓' : 'Add GPS Location (Optional)'}
                    </span>
                  </button>

                  <div className="flex items-start gap-2 pt-1.5">
                    <input 
                      type="checkbox" 
                      required
                      id="consent"
                      checked={registerForm.consentAccepted}
                      onChange={(e) => setRegisterForm({...registerForm, consentAccepted: e.target.checked})}
                      className="mt-0.5 accent-leptis-gold"
                    />
                    <label htmlFor="consent" className="text-[10px] text-slate-400 leading-snug">
                      I consent to receive campaign messages and agree to the lucky draw terms and conditions of Leptis Hypermarket.
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-leptis-gold to-leptis-gold-dark text-black font-extrabold tracking-wider uppercase text-xs hover:shadow-lg hover:shadow-leptis-gold/20 transition duration-150 active:scale-[0.98]"
                  >
                    Register & Play
                  </button>

                  <div className="text-center pt-2">
                    <span className="text-slate-400">Already registered? </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMobile('');
                        setLoginPassword('');
                        setLoginError('');
                        setModalMode('login');
                      }}
                      className="text-leptis-gold hover:underline font-bold"
                    >
                      Log In here
                    </button>
                  </div>
                </form>
              </div>
            )}

            {modalMode === 'login' && (
              <div>
                <h3 className="text-xl font-black text-center text-gold-gradient tracking-tight">
                  CUSTOMER LOG IN
                </h3>
                <p className="text-[11px] text-slate-400 text-center uppercase font-bold tracking-widest mt-1 mb-6">Enter mobile number and password</p>

                {loginError && (
                  <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 text-xs font-semibold mb-4 flex items-center gap-2">
                    <AlertTriangle size={15} />
                    <span>{loginError}</span>
                  </div>
                )}

                {otpSuccess && (
                  <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-4 flex items-center gap-2">
                    <CheckCircle size={15} />
                    <span>{otpSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleLoginSubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Mobile Number (UAE)</label>
                    <div className="relative">
                      <Phone size={15} className="absolute left-3 top-3.5 text-slate-500" />
                      <input 
                        type="text" 
                        required
                        placeholder="50XXXXXXX"
                        value={loginMobile}
                        onChange={(e) => setLoginMobile(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold focus:ring-1 focus:ring-leptis-gold outline-none text-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Password</label>
                    <input 
                      type="password" 
                      required
                      placeholder="••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-white transition"
                    />
                  </div>

                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail('');
                        setLoginError('');
                        setModalMode('forgot-password');
                      }}
                      className="text-[11px] text-slate-400 hover:text-leptis-gold hover:underline transition"
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-leptis-gold to-leptis-gold-dark text-black font-extrabold tracking-wider uppercase text-xs hover:shadow-lg hover:shadow-leptis-gold/20 transition duration-150 active:scale-[0.98]"
                  >
                    Log In
                  </button>

                  <div className="text-center pt-2">
                    <span className="text-slate-400">New customer? </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRegisterError('');
                        setModalMode('register');
                      }}
                      className="text-leptis-gold hover:underline font-bold"
                    >
                      Register here
                    </button>
                  </div>
                </form>
              </div>
            )}

            {modalMode === 'forgot-password' && (
              <div>
                <h3 className="text-xl font-black text-center text-gold-gradient tracking-tight">
                  FORGOT PASSWORD
                </h3>
                <p className="text-[11px] text-slate-400 text-center uppercase font-bold tracking-widest mt-1 mb-6">Enter registered email to receive OTP</p>

                {loginError && (
                  <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 text-xs font-semibold mb-4 flex items-center gap-2">
                    <AlertTriangle size={15} />
                    <span>{loginError}</span>
                  </div>
                )}

                <form onSubmit={handleForgotPasswordSubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Email Address</label>
                    <div className="relative">
                      <Mail size={15} className="absolute left-3 top-3.5 text-slate-500" />
                      <input 
                        type="email" 
                        required
                        placeholder="john.doe@example.com"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold focus:ring-1 focus:ring-leptis-gold outline-none text-white transition"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-leptis-gold to-leptis-gold-dark text-black font-extrabold tracking-wider uppercase text-xs hover:shadow-lg hover:shadow-leptis-gold/20 transition duration-150 active:scale-[0.98]"
                  >
                    Send Reset OTP
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginError('');
                        setModalMode('login');
                      }}
                      className="text-leptis-gold hover:underline font-bold"
                    >
                      Back to Log In
                    </button>
                  </div>
                </form>
              </div>
            )}

            {modalMode === 'reset-password' && (
              <div>
                <h3 className="text-xl font-black text-center text-gold-gradient tracking-tight">
                  RESET PASSWORD
                </h3>
                <p className="text-[11px] text-slate-400 text-center uppercase font-bold tracking-widest mt-1 mb-6">Enter code sent to your email & set new password</p>

                {otpError && (
                  <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 text-xs font-semibold mb-4 flex items-center gap-2">
                    <AlertTriangle size={15} />
                    <span>{otpError}</span>
                  </div>
                )}

                {otpSuccess && (
                  <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-4 flex items-center gap-2 animate-pulse">
                    <CheckCircle size={15} />
                    <span>{otpSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleResetPasswordSubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">6-Digit OTP Code</label>
                    <input 
                      type="text" 
                      required
                      maxLength={6}
                      placeholder="XXXXXX"
                      value={resetOtpCode}
                      onChange={(e) => setResetOtpCode(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full px-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-center text-lg font-bold text-leptis-gold font-mono tracking-widest"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">New Password (min 6 chars)</label>
                    <input 
                      type="password" 
                      required
                      placeholder="••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-white transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">Confirm New Password</label>
                    <input 
                      type="password" 
                      required
                      placeholder="••••••"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-900 border border-white/5 rounded-xl focus:border-leptis-gold outline-none text-white transition"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-leptis-gold to-leptis-gold-dark text-black font-extrabold tracking-wider uppercase text-xs hover:shadow-lg hover:shadow-leptis-gold/20 transition duration-150 active:scale-[0.98]"
                  >
                    Reset & Update Password
                  </button>

                  <div className="text-center pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setOtpError('');
                        setOtpSuccess('');
                        setModalMode('login');
                      }}
                      className="text-leptis-gold hover:underline font-bold"
                    >
                      Back to Log In
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Prediction Modal */}
      {showPredictModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-md p-7 rounded-3xl border border-white/10 bg-slate-950/95 text-white shadow-3xl">
            <button 
              onClick={() => {
                setShowPredictModal(null);
                setPredictError('');
                setPredictSuccess('');
              }}
              className="absolute top-5 right-5 text-slate-400 hover:text-white font-bold"
            >
              ✕
            </button>

            <h3 className="text-xl font-black text-center text-gold-gradient tracking-tight">
              SUBMIT SCORE GUESS
            </h3>
            <p className="text-[11px] text-slate-400 text-center uppercase font-bold tracking-widest mt-1 mb-8">Predict the exact full-time score</p>

            {predictError && (
              <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-500/30 text-red-400 text-xs font-semibold mb-4 flex items-center gap-2">
                <AlertTriangle size={15} />
                <span>{predictError}</span>
              </div>
            )}

            {predictSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-4 flex items-center gap-2">
                <CheckCircle size={15} />
                <span>{predictSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePredictSubmit} className="space-y-6">
              <div className="flex items-center justify-center gap-4">
                
                {/* Team A */}
                <div className="text-center w-28">
                  {showPredictModal.teamAFlag && (
                    <img src={showPredictModal.teamAFlag} alt={showPredictModal.teamA} className="w-12 h-8 object-cover rounded mx-auto mb-2 shadow" />
                  )}
                  <span className="block text-xs font-black truncate text-slate-200">{showPredictModal.teamA}</span>
                  <input 
                    type="number" 
                    min={0}
                    required
                    placeholder="0"
                    value={predictedA}
                    onChange={(e) => setPredictedA(e.target.value)}
                    className="w-16 h-16 mt-3 bg-black/60 border border-white/5 rounded-2xl focus:border-leptis-gold outline-none text-center text-4xl font-black text-white font-mono shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"
                  />
                </div>

                <span className="text-2xl font-black text-slate-500 pt-8">-</span>

                {/* Team B */}
                <div className="text-center w-28 flex flex-col items-center">
                  {showPredictModal.teamBFlag && (
                    <img src={showPredictModal.teamBFlag} alt={showPredictModal.teamB} className="w-12 h-8 object-cover rounded mb-2 shadow" />
                  )}
                  <span className="block text-xs font-black truncate max-w-full text-slate-200">{showPredictModal.teamB}</span>
                  <input 
                    type="number" 
                    min={0}
                    required
                    placeholder="0"
                    value={predictedB}
                    onChange={(e) => setPredictedB(e.target.value)}
                    className="w-16 h-16 mt-3 bg-black/60 border border-white/5 rounded-2xl focus:border-leptis-gold outline-none text-center text-4xl font-black text-white font-mono shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"
                  />
                </div>

              </div>

              <div className="border-t border-white/5 pt-4 text-[10px] text-slate-400 text-center leading-relaxed">
                Rules: Once locked at kickoff, prediction details cannot be changed. Guesses are checked after official final full-time scores.
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-leptis-gold to-leptis-gold-dark text-black font-extrabold tracking-wider uppercase text-xs hover:shadow-lg hover:shadow-leptis-gold/20 transition active:scale-[0.98]"
              >
                Confirm Guess
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/5 bg-[#010907] text-slate-500 py-12 mt-16">
        <div className="max-w-6xl mx-auto px-4 text-center text-[11px] space-y-4">
          <p className="font-bold text-slate-400">© 2026 Leptis Hypermarket. All rights reserved.</p>
          <p className="max-w-lg mx-auto leading-relaxed text-slate-500">
            Terms & Conditions: Participation requires a purchase bill from Leptis Hypermarket. UAE mobile number OTP verification required. Winners drawn under hypermarket campaign audit controls.
          </p>
        </div>
      </footer>

      {/* Built-in SMS & WhatsApp OTP Simulator Widget */}
      {simulatedNotification && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-slate-950/95 backdrop-blur-md rounded-2xl border border-amber-500/20 shadow-2xl p-4 overflow-hidden text-xs animate-slide-up">
          <div className="flex items-center justify-between mb-3 border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping shrink-0" />
              <span className="font-extrabold uppercase tracking-widest text-[10px] text-amber-500">Live Device Simulation</span>
            </div>
            <button 
              onClick={() => setSimulatedNotification(null)}
              className="text-slate-400 hover:text-white transition text-sm font-bold"
            >
              ✕
            </button>
          </div>

          <div className="space-y-3">
            {/* SMS Notification */}
            {simulatedNotification.smsCode && (
              <div className="bg-slate-900 rounded-xl p-3 border border-white/5 relative overflow-hidden group">
                <div className="flex items-center justify-between text-[9px] text-slate-400 mb-1">
                  <span className="font-black text-blue-400 uppercase tracking-wider">💬 SMS (Text Message)</span>
                  <span>To: {simulatedNotification.mobileNumber}</span>
                </div>
                <div className="text-slate-200 leading-relaxed font-sans text-xs">
                  Your Leptis World Cup Score Challenge OTP is: <strong className="text-leptis-gold font-mono text-sm tracking-wider select-all">{simulatedNotification.smsCode}</strong>. Valid for 5 minutes.
                </div>
              </div>
            )}

            {/* WhatsApp Notification */}
            {simulatedNotification.whatsappCode && (
              <div className="bg-[#0b2b1b]/80 rounded-xl p-3 border border-emerald-500/20 relative overflow-hidden group">
                <div className="flex items-center justify-between text-[9px] text-slate-400 mb-1">
                  <span className="font-black text-green-400 uppercase tracking-wider">🟢 WhatsApp Message</span>
                  <span>To: {simulatedNotification.mobileNumber}</span>
                </div>
                <div className="text-slate-200 leading-relaxed font-sans text-xs">
                  Your Leptis World Cup Score Challenge OTP is: <strong className="text-leptis-gold font-mono text-sm tracking-wider select-all">{simulatedNotification.whatsappCode}</strong>. Valid for 5 minutes.
                </div>
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="mt-4 flex items-center gap-2">
            <button
              onClick={() => {
                const code = simulatedNotification.smsCode || simulatedNotification.whatsappCode;
                if (code) {
                  setOtpCode(code);
                  setOtpSuccess('OTP Code auto-filled successfully! Click verify.');
                }
              }}
              className="flex-1 py-2 px-3 rounded-lg bg-gradient-to-r from-leptis-gold to-leptis-gold-dark text-black font-black text-[10px] uppercase tracking-wider hover:scale-[1.02] active:scale-[0.98] transition text-center"
            >
              Auto-Fill Code
            </button>
            <button
              onClick={() => {
                const code = simulatedNotification.smsCode || simulatedNotification.whatsappCode;
                if (code) {
                  navigator.clipboard.writeText(code);
                  alert('OTP Code copied to clipboard!');
                }
              }}
              className="py-2 px-3 rounded-lg border border-white/10 hover:bg-white/5 text-slate-300 font-extrabold text-[10px] uppercase tracking-wider transition"
            >
              Copy
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
