import { BorderBeam } from "@/components/ui/border-beam";
import IconHolder from "@/components/ui/icon-holder";
import { generateHeader } from "../helpers";
import { Users, Linkedin, Github, Mail } from "lucide-react";
import Link from "next/link";
import { useTranslation } from "@/hooks/useTranslation";

const socials = [
  {
    label: "LinkedIn",
    icon: Linkedin,
    href: "https://www.linkedin.com/company/meduware",
  },
  { label: "GitHub", icon: Github, href: "https://github.com/meduware" },
  { label: "Email", icon: Mail, href: "mailto:contact@enesceylan.dev" },
];

export default function Contributor(): JSX.Element {
  const translation = useTranslation();

  return (
    <section
      id="contribute"
      className="min-h-[200px] my-10 flex flex-col gap-5 justify-center items-center w-full"
    >
      {generateHeader(
        translation("Get Connected!"),
        translation(
          "Our project is all about fostering meaningful relationships and connections. We're excited to have you join us and contribute to our success.",
        ),
        <IconHolder icon={<Users />} />,
      )}
      <Link href="/channels">
        <div className="flex relative group">
          <div className="border rounded-xl p-0.5">
            <BorderBeam
              size={20}
              duration={12}
              delay={5}
              colorFrom="grey"
              colorTo="grey"
            />
            <div className="border rounded-xl p-0.5">
              <BorderBeam
                size={20}
                duration={12}
                delay={9}
                colorFrom="grey"
                colorTo="grey"
              />
              <div className="border rounded-xl p-1 relative">
                <BorderBeam
                  size={20}
                  duration={12}
                  delay={2}
                  colorFrom="grey"
                  colorTo="grey"
                />
                <div className="bg-primary group-hover:bg-primary/80 transition-all rounded-md p-2 text-lg cursor-pointer transition-all text-primary-foreground">
                  {translation("Get Started")}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Link>

      {/* Social links to fill the space below the CTA */}
      <div className="mt-6 flex flex-col items-center gap-4">
        <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
          {translation("Find us on")}
        </span>
        <div className="flex items-center gap-4">
          {socials.map(({ label, icon: Icon, href }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              title={label}
              className="group/social relative flex h-12 w-12 items-center justify-center rounded-full border border-border/60 text-foreground/70 transition-all duration-300 hover:-translate-y-1 hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
            >
              <Icon className="h-5 w-5" />
            </a>
          ))}
        </div>
        <a
          href="mailto:contact@enesceylan.dev"
          className="text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          contact@enesceylan.dev
        </a>
      </div>
    </section>
  );
}
