import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

interface Milestone {
  year: string;
  title: string;
  desc: string;
}

interface Content {
  eyebrow: string;
  title: string;
  subtitle: string;
  milestones: Milestone[];
}

interface Props {
  content: Content;
}

export default function ScrollTimeline({ content }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.registerPlugin(ScrollTrigger);
    const cards = gsap.utils.toArray<HTMLElement>("[data-milestone]", track);

    const ctx = gsap.context(() => {
      const getX = () => -(track.scrollWidth - window.innerWidth);
      gsap.to(track, {
        x: getX,
        ease: "none",
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: () => "clamp(+=" + Math.max(0, track.scrollWidth - window.innerWidth) + ")",
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.round(self.progress * (cards.length - 1));
            cards.forEach((c, i) => c.classList.toggle("is-active", i === idx));
          },
        },
      });
    }, stage);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={stageRef} className="scroll-timeline-stage">
      <style>{`
        .scroll-timeline-stage {
          min-height: 100vh;
          position: relative;
          overflow: hidden;
        }
        .tl-inner {
          height: 100vh;
          display: flex;
          flex-direction: column;
          justify-content: center;
          padding: 4rem 0 3rem;
        }
        .tl-header {
          text-align: center;
          margin-bottom: 3.5rem;
          padding: 0 1.5rem;
        }
        .tl-eyebrow {
          display: inline-block;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          padding: 4px 12px;
          border-radius: 9999px;
          margin-bottom: 1rem;
          background-color: var(--color-brand-bg-code);
          border: 1px solid var(--color-brand-border);
          color: var(--color-brand-accent-cyan);
        }
        .tl-title {
          font-size: clamp(1.75rem, 4vw, 2.75rem);
          font-weight: 700;
          letter-spacing: -0.02em;
          margin-bottom: 0.5rem;
          color: var(--color-brand-text-primary);
        }
        .tl-subtitle {
          font-size: 14px;
          color: var(--color-brand-text-secondary);
          max-width: 40rem;
          margin: 0 auto;
        }
        .tl-viewport {
          overflow: hidden;
          flex: 1;
        }
        .tl-track {
          position: relative;
          display: flex;
          align-items: flex-start;
          gap: 28px;
          padding: 0 max(1.5rem, calc((100vw - 1280px) / 2)) 48px;
          width: max-content;
        }
        .tl-line {
          position: absolute;
          left: 0;
          right: 0;
          bottom: 84px;
          height: 2px;
          background: var(--color-brand-border);
        }
        .tl-card {
          position: relative;
          flex: 0 0 300px;
          padding: 24px 22px 40px;
          border-radius: 12px;
          background-color: var(--color-brand-bg-code);
          border: 1px solid var(--color-brand-border);
          transition: border-color 0.35s ease, box-shadow 0.35s ease, transform 0.35s ease;
        }
        .tl-card.is-active {
          border-color: var(--color-brand-accent-blue);
          box-shadow: 0 0 24px rgba(201, 168, 76, 0.22);
          transform: translateY(-6px);
        }
        .tl-year {
          font-family: var(--font-family-code);
          font-size: 20px;
          font-weight: 700;
          color: var(--color-brand-accent-blue);
          margin-bottom: 10px;
        }
        .tl-card.is-active .tl-year {
          color: var(--color-brand-accent-cyan);
        }
        .tl-name {
          font-size: 16px;
          font-weight: 600;
          color: var(--color-brand-text-primary);
          margin-bottom: 8px;
        }
        .tl-desc {
          font-size: 12px;
          line-height: 1.6;
          color: var(--color-brand-text-secondary);
        }
        .tl-node {
          position: absolute;
          left: 50%;
          bottom: -10px;
          width: 16px;
          height: 16px;
          margin-left: -8px;
          border-radius: 50%;
          background-color: var(--color-brand-bg-code);
          border: 2px solid var(--color-brand-accent-cyan);
          transition: background-color 0.35s ease, box-shadow 0.35s ease;
        }
        .tl-card.is-active .tl-node {
          background-color: var(--color-brand-accent-blue);
          border-color: var(--color-brand-accent-blue);
          box-shadow: 0 0 12px rgba(201, 168, 76, 0.6);
        }
        @media (prefers-reduced-motion: reduce) {
          .tl-viewport {
            overflow-x: auto;
          }
        }
      `}</style>

      <div className="tl-inner">
        <div className="tl-header">
          <span className="tl-eyebrow">{content.eyebrow}</span>
          <h2 className="tl-title">{content.title}</h2>
          <p className="tl-subtitle">{content.subtitle}</p>
        </div>
        <div className="tl-viewport">
          <div ref={trackRef} className="tl-track">
            <div className="tl-line" />
            {content.milestones.map((m, i) => (
              <div key={i} className="tl-card" data-milestone={i}>
                <div className="tl-year">{m.year}</div>
                <div className="tl-name">{m.title}</div>
                <div className="tl-desc">{m.desc}</div>
                <div className="tl-node" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
