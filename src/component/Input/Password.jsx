import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function Password({ value, onChange, placeholder }) {
  const [shown, setShown] = useState(false);

  return (
    <div className="flex items-center bg-transparent border border-neutral-300 dark:border-neutral-600 focus-within:border-amber-500 dark:focus-within:border-amber-400 px-4 rounded-xl mb-4 transition-colors">
      <input
        value={value}
        onChange={onChange}
        type={shown ? "text" : "password"}
        placeholder={placeholder || "Password"}
        className="w-full text-sm bg-transparent py-3 mr-2 outline-none text-neutral-900 dark:text-neutral-100"
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        className="text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 p-1"
        aria-label={shown ? "Sembunyikan password" : "Lihat password"}
      >
        {shown ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
      </button>
    </div>
  );
}
