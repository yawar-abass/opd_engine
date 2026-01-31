"use client";

import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Users, Volume2, Clock, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DashboardStats, Doctor, DoctorStatus, Token } from "@/lib/types";

export default function PublicStatusBoard() {
  const [doctors, setDoctors] = useState([]);
  const [time, setTime] = useState(new Date());
  const [audioEnabled, setAudioEnabled] = useState(false);
  const lastCalledTokens = useRef<Record<string, number>>({});

  const announceToken = (tokenNumber: string, doctorName: string) => {
    if ("speechSynthesis" in window && audioEnabled) {
      const message = new SpeechSynthesisUtterance(
        `Token number ${tokenNumber}, please proceed to ${doctorName}'s cabin.`,
      );
      message.rate = 0.85;
      window.speechSynthesis.speak(message);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    const fetchData = async () => {
      try {
        const res = await fetch(
          "http://localhost:8000/dashboard/public-status",
        );
        const data = await res.json();

        data.forEach((doc: DoctorStatus) => {
          if (doc.tokens.length > 0) {
            const topTokenId = doc.tokens[0].id;
            if (lastCalledTokens.current[doc.doctor_name] !== topTokenId) {
              announceToken(topTokenId.toString(), doc.doctor_name);
              lastCalledTokens.current[doc.doctor_name] = topTokenId;
            }
          }
        });
        setDoctors(data);
      } catch (e) {
        console.error("Backend offline");
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => {
      clearInterval(timer);
      clearInterval(interval);
    };
  }, [audioEnabled]);

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 p-6 font-sans pb-20">
      {/* Header Bar - Aligned with Doctor Station */}
      <header className="flex justify-between items-center mb-10 bg-slate-900/50 p-6 rounded-2xl border border-slate-800 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-5">
          <div className="bg-blue-600 p-3 rounded-xl shadow-lg shadow-blue-500/20">
            <Activity className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white uppercase italic">
              OPD Command Status
            </h1>
            <div className="flex items-center gap-2 text-blue-400 font-bold text-xs tracking-[0.2em]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
              </span>
              LIVE ELASTIC ALLOCATION ACTIVE
            </div>
          </div>
        </div>

        <div className="flex items-center gap-8">
          {!audioEnabled && (
            <Button
              onClick={() => setAudioEnabled(true)}
              variant="destructive"
              className="animate-pulse bg-red-600 hover:bg-red-700 shadow-lg shadow-red-900/40 border-none"
            >
              <Volume2 className="mr-2 h-4 w-4" /> Enable Audio System
            </Button>
          )}
          <div className="text-right">
            <div className="text-5xl font-mono font-bold tabular-nums text-white tracking-tighter">
              {time.toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
            </div>
            <p className="text-slate-500 font-bold text-sm mt-1 uppercase tracking-widest opacity-60">
              Jan 31, 2026
            </p>
          </div>
        </div>
      </header>

      {/* Grid for Doctors */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {doctors.map((doc: DashboardStats) => (
          <Card
            key={doc.doctor_name}
            className="bg-slate-900 border-slate-800 shadow-2xl overflow-hidden rounded-3xl border-none transition-transform hover:scale-[1.01]"
          >
            {/* Doctor Header Gradient - Identical to Doctor Page */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-8 py-7 flex justify-between items-center">
              <div>
                <h2 className="text-3xl font-black text-white tracking-tight">
                  {doc.doctor_name}
                </h2>
                <p className="text-blue-100 font-bold text-sm uppercase tracking-widest opacity-80">
                  {doc.specialty}
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl border border-white/20">
                <span className="text-[10px] font-black block opacity-70 text-center uppercase">
                  Waiting
                </span>
                <span className="text-2xl font-black leading-none">
                  {doc.waiting_count}
                </span>
              </div>
            </div>

            <CardContent className="p-0">
              {/* NOW CALLING SECTION - High Visibility */}
              <div className="bg-blue-500/5 p-8 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-6">
                  <div className="h-16 w-16 rounded-full bg-blue-600/20 flex items-center justify-center">
                    <Megaphone className="h-8 w-8 text-blue-500" />
                  </div>
                  <div>
                    <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.3em] mb-1">
                      Now Calling
                    </p>
                    <p className="text-6xl font-black text-white tracking-tighter">
                      {doc.tokens.length > 0
                        ? `TOKEN-${doc.tokens[0].id}`
                        : "---"}
                    </p>
                  </div>
                </div>
                {doc.tokens.length > 0 && (
                  <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-6 py-3 text-sm font-black animate-pulse uppercase tracking-widest">
                    Proceed to Cabin
                  </Badge>
                )}
              </div>

              {/* UP NEXT SECTION */}
              <div className="p-8">
                <h3 className="text-slate-500 font-bold text-xs uppercase tracking-[0.3em] mb-6 ml-2 flex items-center gap-2">
                  <Users className="h-4 w-4" /> Queue Order
                </h3>
                <div className="space-y-4">
                  {doc.tokens.slice(1, 4).map((token: Token, i: number) => (
                    <div
                      key={token.id}
                      className="flex items-center justify-between bg-slate-800/30 p-6 rounded-2xl border border-slate-800/50 hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="flex items-center gap-6">
                        <span className="text-3xl font-mono font-bold text-slate-700">
                          {i + 2}
                        </span>
                        <div>
                          <p className="text-2xl font-black text-white tracking-tight">
                            TOKEN-{token.id}
                          </p>
                          <p className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1 mt-1">
                            Scheduled Arrival
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-mono font-bold text-blue-400 tabular-nums">
                          {new Date(token.est_start_time).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </p>
                        <Badge
                          variant="outline"
                          className="mt-1 border-slate-700 text-slate-500 font-bold text-[10px] tracking-widest"
                        >
                          ON SCHEDULE
                        </Badge>
                      </div>
                    </div>
                  ))}
                  {doc.tokens.length <= 1 && (
                    <div className="py-12 text-center text-slate-600 font-medium italic bg-slate-800/10 rounded-3xl border border-dashed border-slate-800">
                      No further patients in current queue
                    </div>
                  )}
                </div>
              </div>

              {/* LOAD INDICATOR */}
              <div className="px-8 pb-8">
                <div className="flex justify-between items-center mb-3">
                  <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                    Department Traffic
                  </span>
                  <span className="text-xs font-bold text-blue-500">
                    {doc.load_percentage}%
                  </span>
                </div>
                <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 transition-all duration-1000"
                    style={{ width: `${doc.load_percentage}%` }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Marquee Footer */}
      <div className="fixed bottom-0 left-0 right-0 bg-blue-600 h-12 flex items-center z-50 border-t border-white/10 shadow-[0_-10px_20px_rgba(0,0,0,0.3)]">
        <div className="flex gap-20 animate-marquee whitespace-nowrap text-xs font-black uppercase tracking-[0.2em] text-white italic">
          <span>• Emergency cases receive priority seating</span>
          <span>• Please maintain silence in the clinical area</span>
          <span>• Estimated entrance times are dynamic</span>
          <span>• Contact reception for token re-issuance</span>
          <span>• Emergency cases receive priority seating</span>
        </div>
      </div>

      <style jsx>{`
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
        .animate-marquee {
          animation: marquee 30s linear infinite;
        }
      `}</style>
    </div>
  );
}
