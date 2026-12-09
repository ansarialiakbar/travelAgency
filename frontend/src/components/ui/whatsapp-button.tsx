import { MessageCircle } from "lucide-react";
import { SITE_CONFIG } from "@/lib/config";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface WhatsAppButtonProps {
  message: string;
  phoneNumber?: string;
  label?: string;
  className?: string;
  ariaLabel?: string;
}

export function WhatsAppButton({
  message,
  phoneNumber = SITE_CONFIG.whatsappNumber,
  label = "Enquire Now",
  className = "",
  ariaLabel,
}: WhatsAppButtonProps) {
  const href = buildWhatsAppUrl(message, phoneNumber);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={ariaLabel ?? label}
      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-teal px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal ${className}`}
    >
      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
}
