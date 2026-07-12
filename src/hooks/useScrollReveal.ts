import { useRef } from 'react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

/**
 * Fades + rises each element matching `selector` (within the returned scope)
 * once as it enters the viewport — the sequence-reveal storytelling a long
 * page benefits from, not decoration. Skips entirely under
 * prefers-reduced-motion.
 */
export function useScrollReveal<T extends HTMLElement>(selector = '.reveal') {
  const scope = useRef<T>(null)

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const els = gsap.utils.toArray<HTMLElement>(selector)
      els.forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 24,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        })
      })
    },
    { scope },
  )

  return scope
}
