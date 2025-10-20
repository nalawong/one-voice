"use client"; // This component uses client-side hooks for animation

import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Shield, Zap, Mic, Bot } from "lucide-react";
import Link from "next/link";

// Helper for animations
const sectionVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeInOut" as const } },
};

// Animated Sound Wave Component for the Hero section
const AnimatedSoundWave = () => (
  <div className="flex justify-center items-center space-x-2 h-24">
    {[...Array(10)].map((_, i) => (
      <motion.div
        key={i}
        className="w-2 bg-blue-500 rounded-full"
        initial={{ height: "8px" }}
        animate={{ height: ["16px", "96px", "16px"] }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
          delay: i * 0.1,
          ease: "easeInOut",
        }}
      />
    ))}
  </div>
);


export function LandingPage() {
  return (
    <div className="w-full bg-white text-gray-900">
      {/* Hero Section */}
      <motion.section
        className="relative text-center py-24 px-4 overflow-hidden h-[60vh] flex items-center justify-center"
        initial="hidden"
        animate="visible"
        variants={sectionVariants}
      >
        {/* Video Background */}
        <video
          className="absolute inset-0 w-full h-full object-cover z-0"
          autoPlay
          loop
          muted
          playsInline
        >
          <source src="/tribal-recording.mp4" type="video/mp4" />
        </video>
        
        {/* Glass blur overlay */}
        {/* <div className="absolute inset-0 bg-black/20 backdrop-blur z-10"></div> */}
        
        {/* Content positioned above overlay */}
        <div className="relative z-20">
          <h1 className="text-5xl md:text-9xl font-bold text-white pb-4">
            One Voice
          </h1>
          <p className="text-xl md:text-2xl text-white max-w-3xl mx-auto mt-4">
            Transform your voice with AI-powered masking technology. Protect your privacy, create unique content, and sound how you want.
          </p>
          <div className="mt-12">
            <AnimatedSoundWave />
          </div>
          <div className="mt-12 flex justify-center gap-4">
            <Link href="/pro">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 hover:cursor-pointer text-white font-semibold text-lg px-8 py-6">
                Try The App
              </Button>
            </Link>
            {/* <Button size="lg" variant="outline" className="font-semibold text-lg px-8 py-6 border-blue-500 text-blue-400 hover:bg-blue-900/20 hover:text-blue-300">
              Learn More
            </Button> */}
          </div>
        </div>
      </motion.section>

      {/* Features Section */}
      <motion.section
        className="py-20 px-4 bg-gray-50"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={sectionVariants}
      >
        <h2 className="text-4xl font-bold text-center mb-12">Why Choose One Voice?</h2>
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <FeatureCard
            icon={<Shield className="h-10 w-10 text-blue-400" />}
            title="Total Anonymity"
            description="Mask your vocal identity completely. Perfect for journalists, researchers, and privacy-conscious individuals."
          />
          <FeatureCard
            icon={<Bot className="h-10 w-10 text-blue-400" />}
            title="AI Voice Library"
            description="Choose from a diverse library of high-quality, realistic voices or clone a reference voice for your output."
          />
          <FeatureCard
            icon={<Zap className="h-10 w-10 text-blue-400" />}
            title="Real-Time Processing"
            description="Get instant results with our low-latency engine, ideal for live streaming and online communication."
          />
          <FeatureCard
            icon={<Mic className="h-10 w-10 text-blue-400" />}
            title="Studio-Quality Audio"
            description="Export your anonymized voice in high-fidelity WAV or MP3 formats, ready for any production."
          />
        </div>
      </motion.section>
      
      {/* How It Works Section */}
      <motion.section
        className="py-20 px-4"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={sectionVariants}
      >
          <h2 className="text-4xl font-bold text-center mb-12">Simple Steps to a New Voice</h2>
          <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-around items-center gap-10">
              <HowItWorksStep number="01" title="Upload or Record" description="Easily provide your source audio by uploading a file or recording directly in your browser." />
              <HowItWorksStep number="02" title="Configure & Select" description="Choose a target voice from our library or provide a reference. Tweak advanced settings for unique results." />
              <HowItWorksStep number="03" title="Generate & Download" description="Our AI processes your audio in seconds. Preview the output and download your new voice file." />
          </div>
      </motion.section>

      {/* Testimonials Section */}
      <motion.section
        className="py-20 px-4 bg-gray-50"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={sectionVariants}
      >
        <h2 className="text-4xl font-bold text-center mb-12">Loved by Creators and Professionals</h2>
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <TestimonialCard
            quote="One Voice has been a game-changer for my YouTube channel. I can create character voices without hiring actors!"
            name="Alex Rivera"
            title="Content Creator"
            avatar="/avatars/01.png"
          />
          <TestimonialCard
            quote="The privacy this tool offers is unmatched. As a journalist, protecting my sources is my top priority, and this makes it easy."
            name="Jane Doe"
            title="Investigative Journalist"
            avatar="/avatars/02.png"
          />
          <TestimonialCard
            quote="Incredibly easy to use with powerful results. The AI voices sound so natural. Highly recommended for any audio project."
            name="Sam Chen"
            title="Podcast Producer"
            avatar="/avatars/03.png"
          />
        </div>
      </motion.section>

      {/* Footer */}
      <footer className="text-center py-8 border-t border-gray-200">
        <p className="text-gray-600">&copy; {new Date().getFullYear()} One Voice. All Rights Reserved.</p>
      </footer>
    </div>
  );
}

// Sub-components for better organization
const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) => (
  <Card className="bg-white border-gray-200 text-center hover:bg-gray-50 hover:-translate-y-2 transition-all duration-300 shadow-lg">
    <CardHeader className="items-center">
      {icon}
      <CardTitle className="text-2xl font-semibold mt-4 text-gray-900">{title}</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-gray-600">{description}</p>
    </CardContent>
  </Card>
);

const HowItWorksStep = ({ number, title, description }: { number: string; title: string; description: string }) => (
    <div className="text-center max-w-xs">
        <div className="text-5xl font-bold text-blue-500 mb-4">{number}</div>
        <h3 className="text-2xl font-semibold mb-2 text-gray-900">{title}</h3>
        <p className="text-gray-600">{description}</p>
    </div>
);

const TestimonialCard = ({ quote, name, title, avatar }: { quote: string; name: string; title: string; avatar: string }) => (
  <Card className="bg-white border-gray-200 shadow-lg">
    <CardContent className="pt-6">
      <p className="text-gray-700 italic">&ldquo;{quote}&rdquo;</p>
      <div className="flex items-center mt-6">
        <Avatar>
          <AvatarImage src={avatar} alt={name} />
          <AvatarFallback>{name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="ml-4">
          <p className="font-semibold text-gray-900">{name}</p>
          <p className="text-gray-600 text-sm">{title}</p>
        </div>
      </div>
    </CardContent>
  </Card>
);