"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  return (
    // 87px = height of the header
    <section
      id="home"
      className="relative min-h-[calc(100vh-87px)] flex items-center bg-[#f7f6f1] overflow-hidden py-12"
    >
      {/* Soft ambient backdrop shapes */}
      <div className="absolute top-0 left-0 w-[700px] h-[700px] bg-[#e5ebe1] rounded-full blur-[120px] opacity-60 -translate-y-1/3 -translate-x-1/4 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[#d9e3d3] rounded-full blur-[100px] opacity-40 translate-y-1/4 translate-x-1/4 pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-28 items-center">
          {/* Illustration: left on large screens, below the text on phones */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.2, ease: "easeOut" }}
            className="relative order-2 lg:order-1 flex items-center justify-center"
          >
            {/* Soft organic shape behind illustration */}
            <div className="absolute w-[280px] h-[280px] md:w-[380px] md:h-[380px] lg:w-[440px] lg:h-[440px] bg-[#eaf0e6] rounded-full" />

            <div className="relative w-full max-w-xs md:max-w-md lg:max-w-lg">
              <Image
                src="/garbage.png"
                alt="Illustration of an illegal dump site"
                width={600}
                height={600}
                className="w-full h-auto object-contain drop-shadow-sm"
                priority
              />
            </div>
          </motion.div>

          {/* Content: right on large screens */}
          <div className="order-1 lg:order-2 max-w-xl px-4 sm:px-8 lg:ml-12 lg:px-10">
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="text-3xl lg:text-5xl font-bold tracking-tight text-[#228B22] leading-[1.35] mb-12"
            >
              Report to help
              <br />
              manage illegal
              <br />
              dump sites!
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Link
                href="/report"
                className="inline-flex items-center gap-3 px-8 py-4 bg-[#228B22] text-white rounded-full text-sm font-medium hover:bg-[#1E7A1E] hover:shadow-lg transition duration-300 group"
              >
                Report Now
                <ArrowRight
                  size={16}
                  strokeWidth={2.5}
                  className="group-hover:translate-x-1 transition-transform duration-300"
                />
              </Link>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Thin footer line for the section */}
      <div className="absolute bottom-0 left-0 right-0 h-px bg-[#228B22]/10" />
    </section>
  );
}