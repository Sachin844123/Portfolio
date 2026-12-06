"use client";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
const Model = dynamic(() => import("./topology-model"), { ssr: false });

export function Topology() {
  const ref = useRef<HTMLDivElement>(null);
  const [render, setRender] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const compact = matchMedia("(max-width: 620px)");
    let visible = false;
    let supported: boolean | undefined;
    const update = () => {
      if (
        visible &&
        !document.hidden &&
        !media.matches &&
        !compact.matches &&
        supported === undefined
      ) {
        try {
          const context = document
            .createElement("canvas")
            .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
          supported = Boolean(context);
          context?.getExtension("WEBGL_lose_context")?.loseContext();
        } catch {
          supported = false;
        }
      }
      setRender(
        visible &&
          !document.hidden &&
          !media.matches &&
          !compact.matches &&
          supported === true,
      );
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        update();
      },
      { rootMargin: "120px" },
    );
    if (ref.current) observer.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    media.addEventListener("change", update);
    compact.addEventListener("change", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      media.removeEventListener("change", update);
      compact.removeEventListener("change", update);
    };
  }, []);
  return (
    <div className="topology" ref={ref} aria-hidden="true">
      <picture className="sculpture-still">
        <source srcSet="/images/encrypted-sculpture.webp" type="image/webp" />
        <Image
          src="/images/topology.svg"
          alt=""
          fill
          unoptimized
          loading="eager"
        />
      </picture>
      {render && <Model />}
    </div>
  );
}
