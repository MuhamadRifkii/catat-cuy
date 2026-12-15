import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function Password({ value, onChange, placeholder, id }) {
  const [shown, setShown] = useState(false);

  return (
    <div className="flex items-center bg-neutral-50/70 dark:bg-[#202124]/80 border border-neutral-300 dark:border-neutral-600 focus-within:border-amber-500 dark:focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-400/25 px-3.5 rounded-xl transition-all">
      <input
        id={id}
        value={value}
        onChange={onChange}
        type={shown ? "text" : "password"}
        placeholder={placeholder || "Masukkan password"}
        className="w-full h-11 text-sm bg-transparent mr-2 outline-none text-neutral-900 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500"
      />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        className="text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 p-1 rounded-lg transition-colors"
        aria-label={shown ? "Sembunyikan password" : "Lihat password"}
      >
        {shown ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
      </button>
    </div>
  );
}
