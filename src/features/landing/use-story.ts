"use client";

import { type RefObject, useEffect, useState } from "react";

import type { Scene } from "./scene";
import { labels } from "./steps";

const LAST_STEP = 4;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Scrolling always moves the scene, only slower near each step. */
export function paced(position: number): number {
  const step = Math.min(LAST_STEP - 1, Math.floor(position));
  const share = position - step;
  return step + share * 0.4 + 0.6 * share * share * (3 - 2 * share);
}

/**
 * One smoothed progress value from 0 to 4 moves the text and the 3D scene together.
 * With reduced motion the steps change without movement.
 */
export function useStory(
  story: RefObject<HTMLElement | null>,
  stage: RefObject<HTMLElement | null>,
) {
  const [hasScene, setHasScene] = useState(true);

  useEffect(() => {
    const [track, view] = [story.current!, stage.current!];
    const host = view.querySelector<HTMLElement>("[data-scene]")!;
    const steps = [...view.querySelectorAll<HTMLElement>("[data-step]")];
    const records = [...view.querySelectorAll<HTMLElement>("[data-record]")];
    const names = [...view.querySelectorAll<HTMLElement>("[data-label]")];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let scene: Scene | undefined;
    let progress = 0;
    let frame = 0;
    let previous = 0;
    let isVisible = true;
    let isGone = false;

    const target = () => {
      const scrolled = -track.getBoundingClientRect().top / (4.2 * view.clientHeight);
      return paced(LAST_STEP * clamp(scrolled));
    };

    const showSteps = () =>
      steps.forEach((element, index) => {
        const distance = progress - index;
        const opacity = clamp((0.49 - Math.abs(distance)) / 0.2);
        element.style.opacity = String(opacity);
        element.style.visibility = opacity ? "visible" : "hidden";
        element.style.transform = calm.matches ? "none" : `translateY(${-distance * 130}px)`;
      });

    const showRecords = () =>
      records.forEach((element, index) =>
        element.style.setProperty("--filled", clamp(progress - index).toFixed(3)),
      );

    /** The names stay beside their objects while these move. */
    const showLabels = () =>
      names.forEach((element, index) => {
        const { step, at, side } = labels[index]!;
        const opacity = scene ? clamp((0.3 - Math.abs(progress - step)) / 0.15) : 0;
        element.style.opacity = String(opacity);
        if (!opacity) return;
        const { x, y } = scene!.locate(at);
        // A name never leaves the window at the right.
        const width = side ? element.offsetWidth + 14 : element.offsetWidth / 2;
        const inside = Math.min(x, host.clientWidth - width - 8);
        element.style.translate = `${inside.toFixed(1)}px ${y.toFixed(1)}px`;
      });

    const draw = (now: number) => {
      frame = 0;
      if (!isVisible || document.hidden) {
        previous = 0;
        return;
      }
      const goal = target();
      const elapsed = previous ? Math.min(0.05, (now - previous) / 1_000) : 1;
      previous = now;
      progress = calm.matches
        ? Math.round(goal)
        : progress + (goal - progress) * (1 - Math.exp(-elapsed * 9));
      if (Math.abs(goal - progress) < 0.0004) progress = goal;
      showSteps();
      showRecords();
      scene?.render(now, progress);
      showLabels();
      if (!calm.matches && (scene || progress !== goal)) request();
      else previous = 0;
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const visibility = new IntersectionObserver(([entry]) => {
      isVisible = entry?.isIntersecting ?? true;
      if (isVisible) request();
    });
    visibility.observe(track);
    const size = new ResizeObserver(() => {
      scene?.resize();
      request();
    });
    size.observe(view);
    window.addEventListener("scroll", request, { passive: true });
    document.addEventListener("visibilitychange", request);
    calm.addEventListener("change", request);
    request();

    import("./scene")
      .then(({ createScene }) => {
        if (!isGone) scene = createScene(host, () => calm.matches, request);
        request();
      })
      // Without WebGL, large letters take the place of the scene.
      .catch(() => setHasScene(false));

    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
      visibility.disconnect();
      size.disconnect();
      window.removeEventListener("scroll", request);
      document.removeEventListener("visibilitychange", request);
      calm.removeEventListener("change", request);
      scene?.dispose();
    };
  }, [story, stage]);

  return hasScene;
}
