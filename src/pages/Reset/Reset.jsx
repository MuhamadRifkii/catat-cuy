import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import Navbar from "../../component/Navbar";
import Password from "../../component/Input/Password";
import { validateEmail } from "../../utils/helper";
import { apiRequest } from "../../utils/api";

export default function Reset() {
  const location = useLocation();
  const navigate = useNavigate();

  const [email, setEmail] = useState(location.state?.email || "");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateEmail(email)) {
      setError("Masukkan alamat email yang valid");
      return;
    }
    if (!otp.trim()) {
      setError("OTP tidak boleh kosong");
      return;
    }
    if (!newPassword) {
      setError("Password baru tidak boleh kosong");
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      await apiRequest("/api/v2/auth/reset-password", {
        method: "POST",
        body: { email, otp: otp.trim(), newPassword },
      });
      setSuccessMsg("Password berhasil diubah! Mengalihkan ke login...");
      setTimeout(() => navigate("/login", { replace: true }), 1500);
    } catch (err) {
      setError(err.message || "Gagal mereset password");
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
          <form onSubmit={handleSubmit}>
            <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-6">
              Masukkan OTP &amp; Password Baru
            </h1>

            <input
              type="email"
              placeholder="Email"
              className="input-container"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              type="text"
              placeholder="Kode OTP"
              className="input-container"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
            />

            <Password
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Password Baru"
            />

            {error && <p className="text-red-500 text-xs mb-3">{error}</p>}
            {successMsg && (
              <p className="text-emerald-600 dark:text-emerald-400 text-xs mb-3">
                {successMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary disabled:opacity-60"
            >
              {isLoading ? "Menyimpan..." : "Reset Password"}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
