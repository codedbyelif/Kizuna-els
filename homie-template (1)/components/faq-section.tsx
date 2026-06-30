import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"

const faqs = [
  {
    question: "How do I set up my own Kizuna server?",
    answer:
      "It's simple! Clone the repository, run the install command, and start the dev server. Within minutes you'll have your own self-hosted chat server running with a single config file you fully control.",
  },
  {
    question: "Is Kizuna really free and open-source?",
    answer:
      "Yes. Kizuna is 100% open-source and free to self-host. There are no per-user fees, no subscriptions, and no hidden costs. You own your server, your data, and your infrastructure.",
  },
  {
    question: "How is my data kept private?",
    answer:
      "Because you self-host, your messages and files never leave your own server. There's no third party reading your conversations and no ads. Privacy is the default, not a paid add-on.",
  },
  {
    question: "What login methods are supported?",
    answer:
      "Kizuna supports email & password, OAuth (Google, GitHub, Apple) and even anonymous login. As the server owner you decide which methods are enabled, and whether registration is open or invite-only.",
  },
  {
    question: "Can I manage roles and permissions?",
    answer:
      "Absolutely. Create unlimited color-coded roles with a granular permission matrix and power levels — control exactly who can manage channels, ban users, edit messages and more.",
  },
  {
    question: "Does it have auto-moderation?",
    answer:
      "Yes. The built-in AutoMod lets you define word filters, regex rules and spam prevention, then automatically delete messages, warn, timeout, kick or ban — all without manual moderation.",
  },
]

export function FAQSection() {
  return (
    <section id="faq" className="py-32 px-6 pb-80">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-normal mb-6 text-balance font-serif">Frequently asked questions</h2>
          <p className="text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Everything you need to know about Kizuna. Have a question not listed? Contact our support.
          </p>
        </div>

        <Accordion type="single" collapsible className="space-y-3 py-0 my-0">
          {faqs.map((faq, index) => (
            <AccordionItem
              key={index}
              value={`item-${index}`}
              className="bg-card border border-border rounded-xl px-6 data-[state=open]:border-foreground/30"
            >
              <AccordionTrigger className="text-left text-base font-medium text-foreground hover:no-underline py-5">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground pb-5 leading-relaxed text-sm">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
