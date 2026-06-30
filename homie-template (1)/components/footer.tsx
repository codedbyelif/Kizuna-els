import Link from "next/link"
import { Linkedin, Github, Mail } from "lucide-react"

const footerLinks = {
  product: [
    { label: "Channels", href: "#" },
    { label: "Dashboard", href: "#dashboard" },
    { label: "Self-Hosting", href: "#" },
    { label: "Docs", href: "/docs/introduction" },
  ],
  resources: [
    { label: "GitHub", href: "https://github.com/meduware" },
    { label: "LinkedIn", href: "https://www.linkedin.com/company/meduware/" },
    { label: "Contact", href: "mailto:contact@meduware" },
  ],
}

export function Footer() {
  return (
    <div className="relative bg-black">
      <div className="absolute -top-[8vw] left-0 right-0 w-full h-[16vw] z-0 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,theme(colors.emerald.600/0.3),transparent_70%)]" />
      </div>

      <div className="absolute -top-[12vw] left-0 right-0 flex items-end justify-center overflow-visible pointer-events-none z-10">
        <h2 className="font-bold text-center text-[28vw] sm:text-[25vw] md:text-[22vw] lg:text-[20vw] leading-[0.85] tracking-tighter text-primary/20 whitespace-nowrap">
          KIZUNA
        </h2>
      </div>

      <footer id="contact" className="relative z-20 border-t border-border py-16 px-6 bg-black">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8 mb-12">
            <div className="col-span-2 md:col-span-1">
              <Link href="/" className="flex items-center gap-2 mb-4">
                <svg
                  className="w-5 h-5 text-foreground"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span className="text-base font-medium text-foreground">Kizuna</span>
              </Link>
              <p className="text-sm text-muted-foreground mb-6">Privacy-first chat, self-hosted.</p>
              <div className="flex gap-4">
                <Link
                  href="https://www.linkedin.com/company/meduware/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </Link>
                <Link
                  href="https://github.com/meduware"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GitHub"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
                >
                  <Github className="w-4 h-4" />
                </Link>
                <Link
                  href="mailto:contact@meduware"
                  aria-label="Email"
                  className="w-9 h-9 border border-border rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
                >
                  <Mail className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-foreground mb-4 uppercase tracking-wider">Product</h4>
              <ul className="space-y-3">
                {footerLinks.product.map((link, i) => (
                  <li key={i}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-medium text-foreground mb-4 uppercase tracking-wider">Resources</h4>
              <ul className="space-y-3">
                {footerLinks.resources.map((link, i) => (
                  <li key={i}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-muted-foreground">© 2026 Kizuna. All rights reserved.</p>
            <p className="text-xs text-muted-foreground">Open-source · Self-hosted communication platform</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
