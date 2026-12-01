"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { featuredProjects as projects } from "@/content/site";
import MoreWork from "./MoreWork";
import { setupGsap, isStill, finePointer, Spring } from "@/lib/motion";

type P = (typeof projects)[number];

/* On desktop the devices sit in one row of equal height that fills the card. Each item's width/height ratio
   (--ar) includes its frame: the browser bar is 4.5% of the row height, the phone bezel 1.2% on each side. */
const BAR = 0.045;
const BEZEL = 0.012;
const browserAr = (w: number, h: number) => (w / h) * (1 - BAR);
const phoneAr = (w: number, h: number) => (w / h) * (1 - 2 * BEZEL) + 2 * BEZEL;

function Browser({ src, alt, width, height, sizes, className = "" }: { src: string; alt: string; width: number; height: number; sizes: string; className?: string }) {
  return (
    <span className={`dev dev--browser ${className}`} style={{ ["--ar" as string]: browserAr(width, height) }}>
      <span className="card__browser" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <Image src={src} alt={alt} width={width} height={height} sizes={sizes} className="dev__img" />
    </span>
  );
}

/** Live-site screenshots as devices: the main desktop window, an optional second one behind it, and a phone in front. */
function Devices({ p }: { p: P }) {
  const { desktop, mobile } = p.shots!;
  const [main, back] = desktop;
  const ars = [...desktop.map((d) => browserAr(d.width, d.height)), ...(mobile ? [phoneAr(mobile.width, mobile.height)] : [])];
  return (
    <span className="card__shot">
      <span
        className={`devices${back ? " devices--two" : ""}${mobile ? "" : " devices--nophone"}`}
        style={{ ["--sum" as string]: ars.reduce((a, b) => a + b, 0), ["--n" as string]: ars.length }}
      >
        {back && <Browser {...back} sizes="(max-width: 767px) 50vw, 42vw" className="dev--back" />}
        <Browser {...main} sizes="(max-width: 767px) 70vw, 42vw" className="dev--main" />
        {mobile && (
          <span className="dev dev--phone" style={{ ["--ar" as string]: phoneAr(mobile.width, mobile.height) }}>
            <Image src={mobile.src} alt={mobile.alt} width={mobile.width} height={mobile.height} sizes="(max-width: 767px) 30vw, 16vw" className="dev__img" />
          </span>
        )}
      </span>
    </span>
  );
}

function Shot({ p }: { p: P }) {
  if (p.shots) return <Devices p={p} />;
  const phone = p.frame === "phone";
  const screens = p.frame === "screens";
  if (screens && p.wide)
    return (
      <span className="card__shot">
        {/* desktop: every screen in one row across the card */}
        <span className="card__float card__float--screens card__float--row">
          <Image src={p.wide.src} alt={p.imageAlt ?? p.title} width={p.wide.width} height={p.wide.height} sizes="96vw" className="card__img" />
        </span>
        {/* phones: the two-row grid fits the tall card */}
        <span className="card__float card__float--screens card__float--grid">
          <Image src={p.image!} alt="" width={p.width} height={p.height} sizes="96vw" className="card__img" />
        </span>
      </span>
    );
  return (
    <span className="card__shot">
      <span className={`card__float${phone ? " card__float--phone" : ""}${screens ? " card__float--screens" : ""}`}>
        {!phone && !screens && (
          <span className="card__browser" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
        <Image
          src={p.image!}
          alt={p.imageAlt ?? p.title}
          width={p.width}
          height={p.height}
          sizes={phone ? "(max-width: 767px) 60vw, 24vw" : screens ? "(max-width: 767px) 96vw, 86vw" : "(max-width: 767px) 88vw, 66vw"}
          className="card__img"
        />
      </span>
    </span>
  );
}

/** The picture opens the full write-up on /projects (screenshots, live site, code); the pills below go straight out. */
function CardMedia({ p }: { p: P }) {
  return (
    <a
      className="card__media"
      href={`/projects#project-${p.slug}`}
      data-hover="[ View project → ]"
      style={{ ["--tone" as string]: p.tone }}
      aria-label={`${p.title}: project details`}
    >
      <Shot p={p} />
      <span className="card__kind mono">
        {p.kind} · {p.year}
      </span>
      <span className="card__tags" aria-hidden="true">
        {p.tech.slice(0, 6).map((t) => (
          <i key={t} className="mono">
            {t}
          </i>
        ))}
      </span>
    </a>
  );
}

/**
 * Selected work as a stack: every card is a full screen tall and sticks under the header,
 * so the next project slides up over the one before it. The card being covered sinks back
 * a little. Images wipe open as they arrive, and a tag follows the cursor over them.
 */
export default function Work() {
  const root = useRef<HTMLElement>(null);
  const tag = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setupGsap();
    const el = root.current!;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    const ctx = gsap.context(() => {
      if (isStill()) return;
      cards.forEach((card, i) => {
        const media = card.querySelector(".card__media");
        const art = card.querySelector(".card__shot");
        const text = card.querySelectorAll(".card__title, .card__line, .card__meta > *");
        gsap.set(media, { clipPath: "inset(100% 0% 0% 0%)" });
        gsap.set(art, { scale: 1.1 });
        gsap.set(text, { yPercent: 60, opacity: 0 });
        gsap
          .timeline({ scrollTrigger: { trigger: card, start: "top 80%", once: true } })
          .to(media, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, clearProps: "clipPath" }, 0)
          .to(art, { scale: 1, duration: 1.4 }, 0)
          .to(text, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.05 }, 0.1);

        // while the next card slides over, this one sinks back and dims
        const next = cards[i + 1];
        if (next) {
          const st = { trigger: next, start: "top bottom", end: "top top", scrub: true };
          gsap.to(card.querySelector(".card__in"), { scale: 0.94, ease: "none", scrollTrigger: st });
          gsap.to(card.querySelector(".card__veil"), { opacity: 0.4, ease: "none", scrollTrigger: { ...st } });
        }
      });
    }, el);
    return () => ctx.revert();
  }, []);

  // hover tag: springs after the cursor, flips to stay on screen, re-checks when the page scrolls under it
  useEffect(() => {
    if (!finePointer()) return;
    const t = tag.current!;
    const label = t.querySelector("span")!;
    const x = new Spring(0, 0.35);
    const y = new Spring(0, 0.35);
    const s = new Spring(0, 0.3, 0.15);
    let raf = 0;
    let last = 0;
    let cur: HTMLElement | null = null;
    let px = 0;
    let py = 0;
    let seen = false;
    const render = () => {
      t.style.transform = `translate3d(${x.v.toFixed(1)}px, ${y.v.toFixed(1)}px, 0) scale(${Math.max(0, s.v).toFixed(3)})`;
      t.style.opacity = s.v > 0.02 ? "1" : "0";
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      [x, y, s].forEach((sp) => sp.step(dt));
      render();
      raf = x.still(0.3) && y.still(0.3) && s.still(0.002) ? 0 : requestAnimationFrame(loop);
    };
    const kick = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    const place = () => {
      const w = t.offsetWidth;
      const h = t.offsetHeight;
      x.t = px + 18 + w > innerWidth - 8 ? px - 18 - w : px + 18;
      y.t = py + 18 + h > innerHeight - 8 ? py - 18 - h : py + 18;
    };
    const update = (target: Element | null) => {
      const hit = target?.closest?.<HTMLElement>("[data-hover]") ?? null;
      if (hit !== cur) {
        cur = hit;
        if (hit) {
          label.textContent = hit.dataset.hover!;
          if (s.v < 0.05) {
            place();
            x.set(x.t);
            y.set(y.t);
          }
          s.t = 1;
        } else s.t = 0;
      }
      place();
      if (isStill()) {
        [x, y, s].forEach((sp) => sp.set(sp.t));
        render();
      } else kick();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      px = e.clientX;
      py = e.clientY;
      seen = true;
      update(e.target as Element);
    };
    let sraf = 0;
    const onScroll = () => {
      if (!seen || sraf) return;
      sraf = requestAnimationFrame(() => {
        sraf = 0;
        update(document.elementFromPoint(px, py));
      });
    };
    const onLeave = () => update(null);
    document.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(sraf);
      document.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section className="work" id="work" ref={root} aria-labelledby="work-title">
      <div className="work__head">
        <p className="label mono">
          <span>(03)</span> Selected work
        </p>
        <h2 className="work__title" id="work-title" data-reveal-lines>
          A few things I&apos;ve built
        </h2>
        <p className="work__count mono" aria-hidden="true">
          {String(projects.length).padStart(2, "0")} featured projects
        </p>
      </div>

      <ol className="work__stack">
        {projects.map((p, i) => (
          <li key={p.slug} id={`project-${p.slug}`} className="card" data-card style={{ zIndex: i + 1 }}>
            <article className="card__in" aria-labelledby={`p-${p.slug}`}>
              <header className="card__band">
                <h3 className="card__title" id={`p-${p.slug}`}>
                  <span className="mono card__num">{String(i + 1).padStart(2, "0")}</span>
                  {p.title}
                </h3>
                <p className="card__line">{p.line}</p>
              </header>
              <CardMedia p={p} />
              <div className="card__meta">
                <p className="card__desc">{p.description}</p>
                <p className="sr-only">Built with {p.tech.join(", ")}.</p>
                <p className="card__links">
                  {!p.links.length && p.note && <span className="mono card__note">{p.note}</span>}
                  {p.links.map((l) => (
                    <a key={l.href} href={l.href} target="_blank" rel="noopener" className="pill">
                      <span className="roll" data-text={`${l.label} ↗`}>
                        <span>{l.label} ↗</span>
                      </span>
                    </a>
                  ))}
                </p>
              </div>
              <span className="card__veil" aria-hidden="true" />
            </article>
          </li>
        ))}
      </ol>
      <MoreWork />
      <div className="hover-tag" ref={tag} aria-hidden="true">
        <span>View</span>
      </div>
    </section>
  );
}
