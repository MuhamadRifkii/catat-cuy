import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import Navbar from "../../component/Navbar";
import Snackbar from "../../component/keep/Snackbar";
import { getInitials, validateEmail } from "../../utils/helper";
import { apiRequest } from "../../utils/api";
import { useAppStore } from "../../store/useAppStore";
import { hydrateSessionOfflineFirst } from "../../services/syncEngine";
import { setMeta } from "../../db/database";

export default function Profile() {
  const navigate = useNavigate();
  const { token, userInfo, setUserInfo, showSnackbar } = useAppStore();

  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "" });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }
    hydrateSessionOfflineFirst();
  }, [token, navigate]);

  useEffect(() => {
    if (userInfo) {
      setFormData({
        name: userInfo.name || "",
        email: userInfo.email || "",
      });
    }
  }, [userInfo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !validateEmail(formData.email)) {
      showSnackbar("Nama dan email yang valid wajib diisi");
      return;
    }

    setIsLoading(true);
    try {
      const data = await apiRequest("/api/v2/auth/update-user", {
        method: "PUT",
        token,
        body: formData,
      });
      if (data.user) {
        setUserInfo(data.user);
        await setMeta("userInfo", data.user);
        setEditMode(false);
        showSnackbar("Profil berhasil diperbarui");
      }
    } catch (err) {
      showSnackbar(err.message || "Gagal memperbarui profil");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestPasswordChange = async () => {
    if (!userInfo?.email) return;
    setIsLoading(true);
    try {
      await apiRequest("/api/v2/auth/request-password-reset", {
        method: "POST",
        body: { email: userInfo.email },
      });
      showSnackbar("OTP ganti password dikirim ke email Anda");
      navigate("/ganti-password", { state: { email: userInfo.email } });
    } catch (err) {
      showSnackbar(err.message || "Gagal mengirim OTP");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#202124] flex flex-col">
      <Navbar />

      <div className="max-w-lg w-full mx-auto px-4 py-8">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-2 text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Catatan
        </button>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#2d2e31] shadow-keep p-6 sm:p-8"
        >
          <div className="flex flex-col items-center mb-6">
            <div className="w-20 h-20 rounded-full bg-amber-400 text-neutral-900 font-bold text-2xl flex items-center justify-center shadow-sm mb-3">
              {getInitials(userInfo?.name)}
            </div>
            <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
              {userInfo?.name || "Pengguna"}
            </h2>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              {userInfo?.email}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                Nama
              </label>
              <input
                type="text"
                readOnly={!editMode}
                value={formData.name}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, name: e.target.value }))
                }
                className={`input-container mb-0 ${
                  !editMode ? "opacity-75 cursor-not-allowed" : ""
                }`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                Email
              </label>
              <input
                type="email"
                readOnly={!editMode}
                value={formData.email}
                onChange={(e) =>
                  setFormData((f) => ({ ...f, email: e.target.value }))
                }
                className={`input-container mb-0 ${
                  !editMode ? "opacity-75 cursor-not-allowed" : ""
                }`}
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Keamanan Akun
              </span>
              <button
                type="button"
                disabled={isLoading}
                onClick={handleRequestPasswordChange}
                className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
              >
                Ganti Password via OTP
              </button>
            </div>

            {editMode ? (
              <div className="flex gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditMode(false);
                    if (userInfo) {
                      setFormData({
                        name: userInfo.name || "",
                        email: userInfo.email || "",
                      });
                    }
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-600 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-white/5"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="flex-1 btn-primary my-0 disabled:opacity-60"
                >
                  {isLoading ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditMode(true)}
                className="btn-primary mt-4"
              >
                Edit Profil
              </button>
            )}
          </form>
        </motion.div>
      </div>

      <Snackbar />
    </div>
  );
}
