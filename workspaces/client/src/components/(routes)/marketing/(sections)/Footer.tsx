import { FooterLink } from "@/lib/types";
import { footerLinks } from "../helpers";
import Link from "next/link";
import { useTranslation } from "@/hooks/useTranslation";
import { Linkedin, Github, Mail } from "lucide-react";

const socials = [
  {
    label: "LinkedIn",
    icon: Linkedin,
    href: "https://www.linkedin.com/company/meduware",
  },
  {
    label: "GitHub",
    icon: Github,
    href: "https://github.com/meduware",
  },
  {
    label: "Email",
    icon: Mail,
    href: "mailto:contact@enesceylan.dev",
  },
];

export default function Footer(): JSX.Element {
  const translation = useTranslation();

  return (
    <footer className="pb-16 mt-32 text-sm leading-6">
      <div className="mx-auto divide-y divide-primary/20 px-4 sm:px-6 md:px-8">
        <div className="sm:flex grid gap-2">
          {footerLinks.map((section: FooterLink) => (
            <div key={section.title} className="m-5">
              <h2 className="font-semibold text-foreground/80 text-sm">
                {translation(section.title)}
              </h2>
              <ul className="mt-3 space-y-2">
                {section.links.map((link: { name: string; href: string }) => (
                  <li key={link.name}>
                    <Link
                      className="hover:text-foreground/80 text-foreground/60"
                      href={link.href}
                    >
                      {translation(link.name)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Get Connected */}
          <div className="m-5">
            <h2 className="font-semibold text-foreground/80 text-sm">
              {translation("Get Connected")}
            </h2>
            <div className="mt-3 flex items-center gap-3">
              {socials.map(({ label, icon: Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  title={label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-border/60 text-foreground/60 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
                >
                  <Icon className="h-5 w-5" />
                </a>
              ))}
            </div>
            <a
              href="mailto:contact@enesceylan.dev"
              className="mt-3 inline-block text-foreground/60 transition-colors hover:text-foreground/80"
            >
              contact@enesceylan.dev
            </a>
          </div>
        </div>
        <div className="mt-16 pt-10">
          <Link href="/" className="text-3xl font-bold text-left">
            <span className="text-primary">{process.env.PROJECT_NAME}</span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
