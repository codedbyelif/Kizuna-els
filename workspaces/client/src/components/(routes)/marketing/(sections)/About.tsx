"use client";

import IconHolder from "@/components/ui/icon-holder";
import ShineBorder from "@/components/ui/shine-border";
import { useTranslation } from "@/hooks/useTranslation";
import { Code } from "lucide-react";
import {
  aboutList,
  generateFeature,
  generateHeader,
  terminalCode,
} from "../helpers";

// Lightweight token-based syntax highlighter for the demo config snippet.
// Green-leaning palette to match the Kizuna theme.
function highlightCode(code: string): JSX.Element[] {
  const keywords = /\b(const|export|default|true|false|null)\b/;
  const tokenize = (line: string, lineKey: number): JSX.Element => {
    // full-line comment
    if (line.trim().startsWith("//")) {
      return (
        <div key={lineKey} className="text-emerald-500/60 italic">
          {line || " "}
        </div>
      );
    }

    // split into pieces: strings, keywords, env refs, punctuation
    const parts = line.split(
      /('[^']*'|"[^"]*"|\b(?:const|export|default|true|false|null)\b|process\.env\.\w+|\bnextra\b|\bwithNextra\b)/g,
    );

    return (
      <div key={lineKey}>
        {parts.map((part, i) => {
          if (!part) return null;
          if (/^['"]/.test(part)) {
            return (
              <span key={i} className="text-amber-400">
                {part}
              </span>
            );
          }
          if (keywords.test(part)) {
            return (
              <span key={i} className="font-semibold text-primary">
                {part}
              </span>
            );
          }
          if (part.startsWith("process.env.")) {
            return (
              <span key={i} className="text-sky-400">
                {part}
              </span>
            );
          }
          if (part === "nextra" || part === "withNextra") {
            return (
              <span key={i} className="text-emerald-300">
                {part}
              </span>
            );
          }
          return (
            <span key={i} className="text-card-foreground/90">
              {part}
            </span>
          );
        })}
        {!parts.some(Boolean) && " "}
      </div>
    );
  };

  return code.split("\n").map((line, i) => tokenize(line, i));
}

function generateCodeBlock(): JSX.Element {
  return (
    <ShineBorder
      className="relative flex w-full flex-col items-start justify-start rounded-lg border bg-muted"
      color={["#259d51"]}
    >
      <div className="rounded-md bg-muted overflow-hidden w-full">
        <div className="flex items-center mb-2">
          <div className="h-3 w-3 rounded-full mr-2 bg-red-500" />
          <div className="h-3 w-3 rounded-full mr-2 bg-yellow-500" />
          <div className="h-3 w-3 rounded-full bg-green-500" />
        </div>
        <div className="text-card-foreground">
          <span className="font-bold text-primary">user@computer:</span>
          <span className="ml-1 text-emerald-400">~$</span>
          <span className="ml-2">cat config.json</span>
        </div>
        <pre className="text-card-foreground overflow-x-auto whitespace-pre-wrap leading-relaxed">
          <code>{highlightCode(terminalCode)}</code>
        </pre>
      </div>
    </ShineBorder>
  );
}
export default function About(): JSX.Element {
  const translation = useTranslation();

  return (
    <>
      <div className="text-center gap-2 mb-10 grid sm:grid-cols-2 grid-cols-1 md:grid-cols-3 items-center justify-center md:border-gradient">
        {aboutList.map(
          (
            x: { icon: JSX.Element; title: string; description: string },
            index: number,
          ): JSX.Element => generateFeature(x, index),
        )}
      </div>

      <section
        id="about"
        className="min-h-[200px] pt-[100px] flex flex-col justify-center items-center mx-3"
      >
        {generateHeader(
          translation("Build the way you want"),
          translation(
            "Take control of your chat app and tailor it to your unique needs with one simple config file.",
          ),
          <IconHolder icon={<Code />} />,
        )}
        {generateCodeBlock()}
      </section>
    </>
  );
}
