import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { StickyNote } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import Navbar from "../../component/Navbar";
import Password from "../../component/Input/Password";
import { validateEmail } from "../../utils/helper";
import { apiRequest } from "../../utils/api";
import { useAppStore } from "../../store/useAppStore";

export default function SignUp() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const setToken = useAppStore((s) => s.setToken);
  const navigate = useNavigate();

  const handleSignUp = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Nama tidak boleh kosong");
      return;
    }
    if (!validateEmail(email)) {
      setError("Masukkan alamat email yang valid");
      return;
    }
    if (!password) {
      setError("Password tidak boleh kosong");
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      const data = await apiRequest("/api/v2/auth/register", {
        method: "POST",
        body: { name: name.trim(), email, password },
      });
      if (data.token) {
        setToken(data.token);
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Gagal membuat akun");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async (credentialResponse) => {
    setError("");
    setIsLoading(true);
    try {
      const data = await apiRequest("/api/v2/auth/google-login", {
        method: "POST",
        body: { token: credentialResponse.credential },
      });
      if (data.token) {
        setToken(data.token);
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Gagal login dengan Google");
    } finally {
      setIsLoading(false);
    }
  };

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-[#202124] flex flex-col">
      <Navbar />

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
          className="w-full max-w-[420px] rounded-2xl border border-neutral-200/90 dark:border-neutral-700/80 bg-white dark:bg-[#2d2e31] shadow-keep-modal p-7 sm:p-8"
        >
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-7">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 flex items-center justify-center shadow-sm mb-3.5">
              <StickyNote className="w-6 h-6 text-neutral-900" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
              Buat Akun Baru
            </h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
              Mulai mencatat dengan cepat, rapi, dan siap offline.
            </p>
          </div>

          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label
                htmlFor="signup-name"
                className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Nama Lengkap
              </label>
              <input
                id="signup-name"
                type="text"
                placeholder="Nama Anda"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-11 px-3.5 text-sm rounded-xl bg-neutral-50/70 dark:bg-[#202124]/80 border border-neutral-300 dark:border-neutral-600 focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 outline-none text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3.5 text-sm rounded-xl bg-neutral-50/70 dark:bg-[#202124]/80 border border-neutral-300 dark:border-neutral-600 focus:border-amber-500 dark:focus:border-amber-400 focus:ring-2 focus:ring-amber-400/25 outline-none text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500 transition-all"
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-xs font-medium text-neutral-600 dark:text-neutral-300 mb-1.5"
              >
                Password
              </label>
              <Password
                id="signup-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 text-sm font-semibold bg-amber-400 hover:bg-amber-500 active:scale-[0.99] text-neutral-950 rounded-xl transition-all shadow-sm disabled:opacity-60"
            >
              {isLoading ? "Mendaftarkan..." : "Daftar"}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center w-full my-5">
            <div className="border-t border-neutral-200 dark:border-neutral-600/80 flex-grow" />
            <span className="mx-3 text-[11px] font-medium uppercase tracking-wider text-neutral-400">
              atau
            </span>
            <div className="border-t border-neutral-200 dark:border-neutral-600/80 flex-grow" />
          </div>

          {/* Consistent custom Google button with transparent real GSI iframe overlay */}
          {googleClientId ? (
            <GoogleOAuthProvider clientId={googleClientId}>
              <div className="relative w-full h-11 rounded-xl overflow-hidden group">
                <div className="w-full h-full flex items-center justify-center gap-2.5 px-4 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-[#202124] group-hover:bg-neutral-50 dark:group-hover:bg-white/[0.06] text-sm font-medium text-neutral-800 dark:text-neutral-100 transition-colors pointer-events-none">
                  <FcGoogle className="w-5 h-5 shrink-0" />
                  <span>Daftar dengan Google</span>
                </div>
                <div className="absolute inset-0 opacity-[0.001] flex items-center justify-center [&>div]:w-full [&_iframe]:!w-full [&_iframe]:!h-11">
                  <GoogleLogin
                    onSuccess={handleGoogleLogin}
                    onError={() => setError("Gagal login dengan Google")}
                    size="large"
                    width="400"
                  />
                </div>
              </div>
            </GoogleOAuthProvider>
          ) : (
            <button
              type="button"
              onClick={() =>
                setError(
                  "Login Google belum dikonfigurasi (VITE_GOOGLE_CLIENT_ID tidak ditemukan di environment)."
                )
              }
              className="w-full h-11 flex items-center justify-center gap-2.5 px-4 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-[#202124] hover:bg-neutral-50 dark:hover:bg-white/[0.06] text-sm font-medium text-neutral-800 dark:text-neutral-100 transition-colors"
            >
              <FcGoogle className="w-5 h-5 shrink-0" />
              <span>Daftar dengan Google</span>
            </button>
          )}

          <p className="text-sm text-center mt-6 text-neutral-600 dark:text-neutral-400">
            Sudah punya akun?{" "}
            <Link
              to="/login"
              className="font-semibold text-amber-600 dark:text-amber-400 hover:underline"
            >
              Masuk akun
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
