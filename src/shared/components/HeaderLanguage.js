"use client";

import { useState, useEffect } from "react";
import { getPreferredLocale } from "@/i18n/preference";
import LanguageSwitcher from "./LanguageSwitcher";

export default function HeaderLanguage() {
  const [open, setOpen] = useState(false);
  const [locale, setLocale] = useState("en");

  useEffect(() => {
    setLocale(getPreferredLocale());
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex size-8 items-center justify-center rounded-full text-text-muted hover:text-text-main hover:bg-white/45 dark:hover:bg-white/8 transition-all"
        title={`Language: ${locale}`}
        aria-label={`Change language (current: ${locale})`}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-i18n-skip="true"
      >
        {/* Flag emoji render as letters ("US") on Windows and sit off the icon baseline */}
        <span aria-hidden="true" className="material-symbols-outlined" style={{ fontSize: "18px" }}>language</span>
      </button>

      <LanguageSwitcher
        hideTrigger
        isOpen={open}
        onClose={(next) => {
          setOpen(false);
          setLocale(next);
        }}
      />
    </>
  );
}
