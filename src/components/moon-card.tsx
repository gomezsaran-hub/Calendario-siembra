"use client";

import { motion } from "framer-motion";
import { MoonStar } from "lucide-react";

export function MoonCard() {
  return (
    <motion.aside
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-3xl border border-white/10 bg-night p-6 text-white shadow-2xl"
    >
      <div className="absolute -right-10 -top-10 size-40 rounded-full bg-sky/20 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky">Luna creciente</p>
          <p className="mt-2 font-serif text-3xl">Hoy</p>
        </div>
        <motion.div
          animate={{ rotate: [0, 8, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="grid size-20 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_35%,#fff9d8_0_42%,#d8d8ef_43%_58%,#8d96a9_59%_100%)] text-night shadow-[0_0_35px_rgba(255,249,216,.28)]"
        >
          <MoonStar className="size-7 opacity-30" />
        </motion.div>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-2xl bg-white/8 p-3">
          <p className="text-white/55">Iluminación</p>
          <p className="mt-1 font-bold">68%</p>
        </div>
        <div className="rounded-2xl bg-white/8 p-3">
          <p className="text-white/55">Próxima llena</p>
          <p className="mt-1 font-bold">6 días</p>
        </div>
      </div>
    </motion.aside>
  );
}
