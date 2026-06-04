import Image from "next/image";
import Link from "next/link";

const socialLinks = [
  {
    label: "Instagram",
    href: "https://instagram.com/suba.daily_",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "Email",
    href: "mailto:hello@subadaily.com",
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round">
        <rect width="20" height="16" x="2" y="4" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
  },
  {
    label: "TikTok",
    href: "https://tiktok.com/@subadaily",
    icon: (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.17 8.17 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
      </svg>
    ),
  },
];

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "About", href: "/about" },
  { label: "Gallery", href: "/gallery" },
  { label: "Contact", href: "/contact" },
];

export default function Footer() {
  return (
    <footer className="relative bg-zinc-950 overflow-hidden">
      {/* Subtle top glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-20">
        {/* Main Content */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-10 py-14 sm:py-16">
          {/* Col 1 — Brand */}
          <div className="flex flex-col gap-5">
            <Link href="/" className="inline-block w-fit">
              <Image
                src="/images/logo1.png"
                alt="Suba Daily"
                width={160}
                height={46}
                style={{ width: "auto", height: "52px" }}
                className="object-contain brightness-75 hover:brightness-100 transition-all duration-300"
              />
            </Link>
            <p className="text-white/30 text-sm leading-relaxed max-w-[220px]">
              More than just a coffee shop — a daily ritual worth savoring.
            </p>
          </div>

          {/* Col 2 — Navigation */}
          <div className="flex flex-col gap-4">
            <p className="text-white/20 text-[11px] uppercase tracking-[0.2em] font-medium">
              Explore
            </p>
            <ul className="flex flex-col gap-2.5">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-white/40 text-sm hover:text-white/90 transition-colors duration-200 hover:translate-x-1 inline-block transform">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3 — Contact & Social */}
          <div className="flex flex-col gap-4">
            <p className="text-white/20 text-[11px] uppercase tracking-[0.2em] font-medium">
              Connect
            </p>
            <div className="flex flex-col gap-2.5">
              <a
                href="mailto:hello@subadaily.com"
                className="text-white/40 text-sm hover:text-white/90 transition-colors duration-200">
                hello@subadaily.com
              </a>
              <p className="text-white/40 text-sm">Medan, Indonesia</p>
            </div>

            {/* Social Icons */}
            <div className="flex items-center gap-3 mt-2">
              {socialLinks.map((s) => (
                <Link
                  key={s.label}
                  href={s.href}
                  target={s.href.startsWith("http") ? "_blank" : undefined}
                  rel={
                    s.href.startsWith("http")
                      ? "noopener noreferrer"
                      : undefined
                  }
                  aria-label={s.label}
                  className="flex items-center justify-center w-9 h-9 rounded-full border border-white/10 text-white/40
                             hover:border-white/30 hover:text-white/90 hover:bg-white/5
                             transition-all duration-200">
                  {s.icon}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

        {/* Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 py-5">
          <p className="text-white/20 text-[12px] tracking-wide">
            © 2026 Suba Daily. All rights reserved.
          </p>
          <p className="text-white/10 text-[11px] tracking-wide">
            Crafted with care in Medan
          </p>
        </div>
      </div>
    </footer>
  );
}
