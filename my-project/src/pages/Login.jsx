import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router';
import {
    Building2,
    Mail,
    Lock,
    Eye,
    EyeOff,
    AlertCircle,
    ArrowRight,
    Loader2,
    ShieldCheck,
    BarChart3,
    MonitorCheck,
    Boxes,
    Clock,
    Cpu,
    ArrowUpRight,
    Wifi
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [capsLockOn, setCapsLockOn] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());

    const navigate = useNavigate();
    const { login } = useAuth();

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const handleCapsLock = (e) => {
        if (e.getModifierState) {
            setCapsLockOn(e.getModifierState('CapsLock'));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await axios.post(
                'https://umcinventoryit.onrender.com/api/auth/login',
                {
                    email: email.trim(),
                    password
                }
            );

            const { token, user } = response.data;

            if (!token || !user) {
                throw new Error('Invalid server response.');
            }

            if (user.role === 'admin') {
                login(user, token);
                navigate('/admin/dashboard');
            } else if (user.role === 'employee') {
                login(user, token);
                navigate('/employee/dashboard');
            } else if (user.role === 'customer') {
                login(user, token);
                navigate('/customer/dashboard');
            } else {
                setError('Invalid user role. Please contact the administrator.');
            }
        } catch (error) {
            if (error.response) {
                setError(error.response.data?.message || 'Login failed.');
            } else if (error.request) {
                setError('Cannot connect to server. Please check if backend is running.');
            } else {
                setError(error.message || 'Something went wrong.');
            }
        } finally {
            setLoading(false);
        }
    };

    const formattedTime = currentTime.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });

    return (
        <div className="min-h-screen w-full relative bg-[#040812] text-white flex flex-col justify-between overflow-hidden">
            {/* Ambient Background Photo + Deep Radial Overlay */}
            <div
                className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-[0.14]"
                style={{ backgroundImage: "url('/united-medical-store.png')" }}
            />
            <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.14),transparent_40%),radial-gradient(circle_at_bottom_right,rgba(249,115,22,0.16),transparent_42%)]" />

            {/* Subtle Perspective Grid */}
            <div
                className="pointer-events-none fixed inset-0 opacity-[0.07]"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.5) 1px, transparent 1px)',
                    backgroundSize: '56px 56px'
                }}
            />

            {/* Top Floating Navbar */}
            <header className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 pt-6 flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                    <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center shadow-lg shadow-orange-500/25">
                        <Building2 className="h-5 w-5 text-white" strokeWidth={2.2} />
                    </div>
                    <div>
                        <h1 className="text-sm sm:text-base font-extrabold tracking-wide leading-none text-white">
                            UNITED MEDICAL COLLEGE
                        </h1>
                        <p className="text-[10px] tracking-[0.22em] text-slate-400 mt-1.5 uppercase">
                            IT Asset Management
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white/[0.04] border border-white/10 px-3.5 py-1.5 text-xs text-slate-300 backdrop-blur-md">
                        <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                        <span className="font-mono">{formattedTime}</span>
                    </div>

                    <button
                        type="button"
                        onClick={() => navigate('/inventory-overview')}
                        className="group inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-orange-500 border border-white/15 hover:border-orange-400 px-4 py-2 text-xs font-bold text-white transition-all duration-300"
                    >
                        Public Report
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </button>
                </div>
            </header>

            {/* Main Content */}
            <main className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 py-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                {/* Left Hero Column */}
                <div className="hidden lg:block lg:col-span-7 hero-fade">
                    <div className="inline-flex items-center gap-2.5 rounded-full bg-orange-500/10 border border-orange-400/25 px-4 py-1.5 text-[11px] font-bold tracking-[0.18em] text-orange-300 uppercase mb-7">
                        <Cpu className="h-3.5 w-3.5 animate-pulse" />
                        Enterprise IT Infrastructure
                    </div>

                    <h2 className="text-5xl xl:text-[64px] font-black leading-[1.06] tracking-tight text-white">
                        Every device.
                        <span className="block bg-gradient-to-r from-orange-400 via-amber-300 to-sky-300 bg-clip-text text-transparent">
                            One control center.
                        </span>
                    </h2>

                    <p className="mt-6 text-base xl:text-lg text-slate-300/85 max-w-xl leading-relaxed">
                        Streamline asset allocation, monitor stock availability, track repairs, and keep the entire college IT inventory synchronized in real time.
                    </p>

                    {/* Floating Glass Metrics */}
                    <div className="mt-10 grid grid-cols-3 gap-4 max-w-xl">
                        <div className="group rounded-2xl bg-white/[0.04] border border-white/10 p-5 backdrop-blur-xl hover:bg-white/[0.08] hover:border-sky-400/40 hover:-translate-y-1 transition-all duration-300">
                            <MonitorCheck className="h-6 w-6 text-sky-400 mb-3 transition-transform group-hover:scale-110" />
                            <p className="text-sm font-bold text-white">Assets</p>
                            <p className="text-[11px] text-slate-400 mt-1">Department tracked</p>
                        </div>

                        <div className="group rounded-2xl bg-white/[0.04] border border-white/10 p-5 backdrop-blur-xl hover:bg-white/[0.08] hover:border-orange-400/40 hover:-translate-y-1 transition-all duration-300">
                            <Boxes className="h-6 w-6 text-orange-400 mb-3 transition-transform group-hover:scale-110" />
                            <p className="text-sm font-bold text-white">Stock</p>
                            <p className="text-[11px] text-slate-400 mt-1">Live unit counts</p>
                        </div>

                        <div className="group rounded-2xl bg-white/[0.04] border border-white/10 p-5 backdrop-blur-xl hover:bg-white/[0.08] hover:border-emerald-400/40 hover:-translate-y-1 transition-all duration-300">
                            <BarChart3 className="h-6 w-6 text-emerald-400 mb-3 transition-transform group-hover:scale-110" />
                            <p className="text-sm font-bold text-white">Reports</p>
                            <p className="text-[11px] text-slate-400 mt-1">Instant PDF export</p>
                        </div>
                    </div>
                </div>

                {/* Right Dark Glass Login Card with Animated Gradient Border */}
                <div className="lg:col-span-5 w-full max-w-[440px] mx-auto hero-fade" style={{ animationDelay: '100ms' }}>
                    <div className="rounded-[28px] p-[1.5px] bg-gradient-to-br from-orange-400/60 via-white/15 to-sky-400/50 shadow-[0_30px_100px_rgba(0,0,0,0.75)]">
                        <div className="rounded-[27px] bg-[#0a1222]/90 backdrop-blur-2xl p-7 sm:p-9">
                            <div className="mb-8">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-orange-400 mb-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-orange-400 animate-pulse" />
                                    Secure Sign In
                                </span>
                                <h3 className="text-3xl font-extrabold text-white tracking-tight">
                                    Welcome back
                                </h3>
                                <p className="text-sm text-slate-400 mt-2">
                                    Access your IT inventory workspace.
                                </p>
                            </div>

                            <form onSubmit={handleSubmit} className="space-y-5">
                                {/* Email */}
                                <div>
                                    <label
                                        htmlFor="email"
                                        className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2"
                                    >
                                        Email Address
                                    </label>
                                    <div className="group relative">
                                        <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-500 group-focus-within:text-orange-400 transition-colors" />
                                        <input
                                            type="email"
                                            id="email"
                                            name="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="name@umc.edu.bd"
                                            required
                                            className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder:text-slate-500 outline-none focus:bg-white/[0.07] focus:border-orange-400/70 focus:ring-4 focus:ring-orange-500/15 transition-all"
                                        />
                                    </div>
                                </div>

                                {/* Password */}
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <label
                                            htmlFor="password"
                                            className="block text-xs font-bold uppercase tracking-wider text-slate-300"
                                        >
                                            Password
                                        </label>
                                        {capsLockOn && (
                                            <span className="text-[10px] font-bold text-orange-300 bg-orange-500/15 border border-orange-400/30 px-2 py-0.5 rounded-md">
                                                CAPS ON
                                            </span>
                                        )}
                                    </div>
                                    <div className="group relative">
                                        <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-500 group-focus-within:text-orange-400 transition-colors" />
                                        <input
                                            type={showPassword ? 'text' : 'password'}
                                            id="password"
                                            name="password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            onKeyUp={handleCapsLock}
                                            onKeyDown={handleCapsLock}
                                            placeholder="••••••••"
                                            required
                                            className="w-full pl-11 pr-12 py-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder:text-slate-500 outline-none focus:bg-white/[0.07] focus:border-orange-400/70 focus:ring-4 focus:ring-orange-500/15 transition-all"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-orange-400 transition-colors"
                                        >
                                            {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                                        </button>
                                    </div>
                                </div>

                                {/* Error */}
                                {error && (
                                    <div className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-400/30 px-4 py-3 text-sm text-red-300">
                                        <AlertCircle className="h-5 w-5 shrink-0 text-red-400 mt-0.5" />
                                        <span>{error}</span>
                                    </div>
                                )}

                                {/* Remember & Forgot */}
                                <div className="flex items-center justify-between text-xs pt-0.5">
                                    <label className="flex items-center gap-2 text-slate-400 cursor-pointer hover:text-slate-200 transition-colors">
                                        <input
                                            type="checkbox"
                                            name="remember"
                                            className="h-4 w-4 rounded accent-orange-500 cursor-pointer"
                                        />
                                        Remember me
                                    </label>
                                    <button
                                        type="button"
                                        className="font-bold text-orange-400 hover:text-orange-300 transition-colors"
                                    >
                                        Forgot password?
                                    </button>
                                </div>

                                {/* Sign In Button */}
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="group relative w-full py-3.5 rounded-xl bg-gradient-to-r from-orange-500 via-amber-500 to-orange-500 bg-[length:200%_auto] hover:bg-right text-slate-950 font-extrabold text-sm shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 transition-all duration-300 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="h-4.5 w-4.5 animate-spin" />
                                            Authenticating...
                                        </>
                                    ) : (
                                        <>
                                            Sign In to Portal
                                            <ArrowRight className="h-4.5 w-4.5 transition-transform duration-200 group-hover:translate-x-1" />
                                        </>
                                    )}
                                </button>
                            </form>

                            {/* Secondary Action */}
                            <button
                                type="button"
                                onClick={() => navigate('/inventory-overview')}
                                className="group mt-5 w-full py-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-sm font-semibold text-slate-200 transition-all flex items-center justify-center gap-2"
                            >
                                <BarChart3 className="h-4 w-4 text-sky-400" />
                                View Public Inventory
                                <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-1" />
                            </button>
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 sm:px-10 pb-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    End-to-End Protected Portal
                </span>
                <span>© 2026 United Medical College • IT Department</span>
            </footer>

            {/* Animation */}
            <style>{`
                @keyframes heroFade {
                    from {
                        opacity: 0;
                        transform: translateY(18px);
                    }
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .hero-fade {
                    animation: heroFade 0.6s cubic-bezier(0.22, 1, 0.36, 1) both;
                }
            `}</style>
        </div>
    );
};

export default Login;