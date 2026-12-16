"use client";

import { Check, Copy } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { unlock } from "@/lib/motion";

export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      unlock("contato");
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <>
      <button type="button" onClick={copy} className="pixel-btn min-h-[46px]">
        <span className="swap">
          <span data-on={!copied} aria-hidden={copied} className="inline-flex items-center gap-2">
            <Copy size={16} weight="bold" /> Copiar e-mail
          </span>
          <span data-on={copied} aria-hidden={!copied} className="inline-flex items-center gap-2">
            <Check size={16} weight="bold" /> Copiado
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {copied ? "E-mail copiado" : ""}
      </span>
    </>
  );
}
