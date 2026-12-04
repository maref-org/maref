import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { CYAN } from "./tokens";

// mulberry32 伪随机：SSR 与客户端一致，避免 hydration 闪烁
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Props {
  count?: number;
  width: number;
  height: number;
  seed?: number;
  color?: string;
}

// 装饰粒子：低透明度圆点缓慢漂移（prefers-reduced-motion 时静态）
export default function Particles({ count = 10, width, height, seed = 1, color = CYAN }: Props) {
  const ref = useRef<SVGGElement>(null);

  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<SVGCircleElement>("circle", g).forEach((c, i) => {
        gsap.to(c, {
          x: `+=${3 + (i % 4) * 3}`,
          y: `+=${5 + (i % 5) * 4}`,
          duration: 6 + (i % 6) * 1.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: i * 0.35,
        });
      });
    }, g);
    return () => ctx.revert();
  }, []);

  const rand = mulberry32(seed);
  const dots = Array.from({ length: count }, () => ({
    x: rand() * width,
    y: rand() * height,
    r: 1 + rand() * 1.4,
    o: 0.15 + rand() * 0.2,
  }));

  return (
    <g ref={ref} fill={color} pointerEvents="none">
      {dots.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} opacity={p.o} />
      ))}
    </g>
  );
}
