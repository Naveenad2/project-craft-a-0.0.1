import { Accordion } from "@/components/ui/Accordion";
import { Heading } from "@/components/ui/Heading";
import { faqs } from "@/content/faqs";
import { AskButton } from "@/components/chat/AskButton";

export function Questions() {
  return (
    <section data-tone="light" className="bg-mist pt-[var(--section)] pb-[var(--section)]">
      <div className="wrap grid gap-x-[clamp(2.5rem,7vw,8rem)] gap-y-12 lg:grid-cols-[minmax(0,0.72fr)_minmax(0,1fr)]">
        <div className="self-start lg:sticky lg:top-32">
          <Heading turn="Answered plainly.">Good questions.</Heading>
          <p className="t-lead mt-6 max-w-[32ch]">Can’t find yours? Our assistant can answer general questions, day or night.</p>
          <AskButton className="mt-7">Ask the assistant</AskButton>
        </div>
        <Accordion items={faqs} name="faq" />
      </div>
    </section>
  );
}
