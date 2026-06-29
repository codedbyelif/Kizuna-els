"use client";

import About from "@/components/(routes)/marketing/(sections)/About";
import Contributor from "@/components/(routes)/marketing/(sections)/Contributer";
import DashboardShowcase from "@/components/(routes)/marketing/(sections)/DashboardShowcase";
import Footer from "@/components/(routes)/marketing/(sections)/Footer";
import Hero from "@/components/(routes)/marketing/(sections)/Hero";
import PageBackground from "@/components/(routes)/marketing/(sections)/PageBackground";
import Features from "@/components/(routes)/marketing/(sections)/Product";
import Navbar from "@/components/(routes)/marketing/Navbar/Navbar";

export default function Home(): JSX.Element {
  return (
    <main className="relative flex flex-col items-center w-full">
      <PageBackground />
      <Navbar />
      <Hero />
      <About />
      <Features />
      <DashboardShowcase />
      <Contributor />
      <Footer />
    </main>
  );
}
