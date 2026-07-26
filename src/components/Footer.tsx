import React from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Twitter, Instagram, Linkedin } from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

const COLUMNS = [
  { title: 'Studio', links: ['Works', 'Services', 'Process', 'Careers'] },
  { title: 'Company', links: ['Story', 'Team', 'Journal', 'Contact'] },
  { title: 'Social', links: ['Twitter', 'Instagram', 'LinkedIn', 'Dribbble'] },
];

export default function Footer() {
  return (
    <footer className="relative z-10 w-full bg-neutral-950 text-white rounded-t-[2.5rem] md:rounded-t-[4rem] overflow-hidden">
      {/* Soft glow bloom top-right echoing the bubble palette */}
      <div className="pointer-events-none absolute -top-32 -right-24 w-[28rem] h-[28rem] rounded-full bg-[radial-gradient(circle,_#2f69ff66_0%,_transparent_65%)] blur-2xl" />
      <div className="pointer-events-none absolute -bottom-40 -left-32 w-[32rem] h-[32rem] rounded-full bg-[radial-gradient(circle,_#5175ff44_0%,_transparent_65%)] blur-2xl" />

      {/* Scrolling marquee ticker */}
      <div className="border-b border-white/10 py-5 overflow-hidden">
        <div className="marquee-track text-[clamp(28px,6vw,64px)] font-raleway font-medium tracking-tight text-white/90">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k} className="flex items-center">
              {['Less noise', 'More gravity', 'Design with weight', 'Let’s build'].map((t, i) => (
                <span key={i} className="flex items-center">
                  <span className="px-8">{t}</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2f69ff]" />
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      <div className="relative px-6 md:px-12 pt-16 md:pt-24 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8">
          {/* CTA block */}
          <motion.div
            className="lg:col-span-5"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.4 }}
            variants={fadeUp}
            custom={0}
          >
            <p className="font-mono text-[11px] tracking-[0.25em] uppercase text-white/40 mb-5">
              [ Let’s collaborate ]
            </p>
            <h2 className="font-raleway font-medium text-4xl md:text-6xl leading-[0.95] tracking-tight">
              Have an idea<br />with real weight?
            </h2>

            <a
              href="mailto:hello@gravity.studio"
              className="group inline-flex items-center gap-4 mt-9 pl-7 pr-2 py-2 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 hover:border-white/30 transition-all duration-300"
            >
              <span className="font-raleway font-medium text-base md:text-lg">hello@gravity.studio</span>
              <span className="w-10 h-10 rounded-full bg-[radial-gradient(circle_at_50%_30%,_#5175ff_0%,_#0e2ac5_55%,_#020b40_100%)] flex items-center justify-center group-hover:rotate-45 transition-transform duration-300">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </a>
          </motion.div>

          {/* Link columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {COLUMNS.map((col, ci) => (
              <motion.div
                key={col.title}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, amount: 0.4 }}
                variants={fadeUp}
                custom={ci + 1}
              >
                <h3 className="font-mono text-[10px] tracking-[0.25em] uppercase text-white/40 mb-5">
                  {col.title}
                </h3>
                <ul className="space-y-3">
                  {col.links.map((link) => (
                    <li key={link}>
                      <a
                        href="#"
                        className="font-raleway text-[15px] text-white/75 hover:text-white inline-flex items-center gap-1 transition-colors duration-200 group"
                      >
                        {link}
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-20 md:mt-28 pt-7 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-3">
            <span className="font-display font-black text-sm tracking-[0.22em] text-white">GRAVITY</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#2f69ff]" />
            <p className="font-mono text-[11px] text-white/40">
              © 2026 Digital Studio — All rights reserved.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {[Twitter, Instagram, Linkedin].map((Icon, i) => (
              <a
                key={i}
                href="#"
                className="w-10 h-10 rounded-full border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:border-white/40 hover:bg-white/5 transition-all duration-200"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
