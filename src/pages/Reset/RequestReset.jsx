import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../component/Navbar";
import { validateEmail } from "../../utils/helper";
import { apiRequest } from "../../utils/api";

export default function RequestReset() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleRequest = async (e) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setError("Masukkan alamat email yang valid");
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      await apiRequest("/api/v2/auth/request-password-reset", {
        method: "POST",
        body: { email },
      });
      navigate("/reset", { state: { email } });
    } catch (err) {
      setError(err.message || "Gagal mengirim OTP");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#202124] flex flex-col">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#2d2e31] shadow-keep-modal p-7 sm:p-8"
        >
          <form onSubmit={handleRequest}>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-2">
              Reset Password
            </h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
              Kami akan mengirimkan kode OTP ke email terdaftar Anda.
            </p>

            <input
              type="email"
              placeholder="Email"
              className="input-container"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            {error && <p className="text-red-500 text-xs mb-3">{error}</p>}

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary disabled:opacity-60"
            >
              {isLoading ? "Mengirim..." : "Kirim OTP Reset"}
            </button>

            <p className="text-sm text-center mt-5 text-neutral-600 dark:text-neutral-300">
              <Link
                to="/login"
                className="font-semibold text-amber-600 dark:text-amber-400 hover:underline"
              >
                Kembali ke Login
              </Link>
            </p>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
