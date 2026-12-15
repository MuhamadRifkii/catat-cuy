import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FcGoogle } from "react-icons/fc";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import Navbar from "../../component/Navbar";
import Password from "../../component/Input/Password";
import { validateEmail } from "../../utils/helper";
import { apiRequest } from "../../utils/api";
import { useAppStore } from "../../store/useAppStore";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const token = useAppStore((s) => s.token);
  const setToken = useAppStore((s) => s.setToken);
  const navigate = useNavigate();

  useEffect(() => {
    if (token && !useAppStore.getState().sessionExpired) {
      navigate("/dashboard", { replace: true });
    }
  }, [token, navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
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
      const data = await apiRequest("/api/v2/auth/login", {
        method: "POST",
        body: { email, password },
      });
      if (data.token) {
        setToken(data.token);
        navigate("/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Gagal masuk");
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
    <div className="min-h-screen bg-white dark:bg-[#202124] flex flex-col">
      <Navbar />

      <div className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#2d2e31] shadow-keep-modal p-7 sm:p-8"
        >
          <form onSubmit={handleLogin}>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-6">
              Masuk
            </h1>

            <input
              type="email"
              name="email"
              placeholder="Email"
              className="input-container"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Password
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <div className="flex justify-end mb-4 -mt-2">
              <Link
                to="/request-reset"
                className="text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
              >
                Lupa Password?
              </Link>
            </div>

            {error && <p className="text-red-500 text-xs mb-3">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary disabled:opacity-60"
            >
              {isLoading ? "Memproses..." : "Masuk"}
            </button>

            <p className="text-sm text-center mt-5 text-neutral-600 dark:text-neutral-300">
              Belum punya akun?{" "}
              <Link
                to="/signup"
                className="font-semibold text-amber-600 dark:text-amber-400 hover:underline"
              >
                Buat akun
              </Link>
            </p>
          </form>

          <div className="flex items-center w-full my-5">
            <div className="border-t border-neutral-200 dark:border-neutral-600 flex-grow" />
            <span className="mx-3 text-xs text-neutral-400">ATAU</span>
            <div className="border-t border-neutral-200 dark:border-neutral-600 flex-grow" />
          </div>

          {googleClientId ? (
            <GoogleOAuthProvider clientId={googleClientId}>
              <div className="relative w-full h-11 rounded-xl overflow-hidden group">
                <div className="w-full h-full flex items-center justify-center gap-2.5 px-4 rounded-xl border border-neutral-300 dark:border-neutral-600 group-hover:bg-neutral-50 dark:group-hover:bg-white/5 text-sm font-medium text-neutral-800 dark:text-neutral-100 transition-colors pointer-events-none">
                  <FcGoogle className="w-5 h-5 shrink-0" />
                  <span>Masuk dengan Google</span>
                </div>
                <div className="absolute inset-0 opacity-[0.001] flex items-center justify-center [&>div]:w-full [&_iframe]:!w-full [&_iframe]:!h-11">
                  <GoogleLogin
                    onSuccess={handleGoogleLogin}
                    onError={() => setError("Gagal login dengan Google")}
                    size="large"
                    width="400"
                    useOneTap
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
              className="w-full h-11 flex items-center justify-center gap-2.5 px-4 rounded-xl border border-neutral-300 dark:border-neutral-600 text-sm font-medium text-neutral-800 dark:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-white/5 transition-colors"
            >
              <FcGoogle className="w-5 h-5 shrink-0" />
              <span>Masuk dengan Google</span>
            </button>
          )}
        </motion.div>
      </div>
    </div>
  );
}
