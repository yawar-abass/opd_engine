"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Clock,
  User,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  History,
  Timer,
  Zap,
} from "lucide-react";

// --- Types & Interfaces ---
interface Doctor {
  id: number;
  name: string;
  specialty: string;
}

interface Token {
  id: number;
  doctor_id: number;
  patient_id: number;
  source: number; // 0 for Emergency, etc.
  status: string;
  est_start_time: string; // ISO String from backend
}

export default function DoctorDashboard() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<number | null>(null);
  const [queue, setQueue] = useState<Token[]>([]);
  const [processing, setProcessing] = useState(false);

  // Initial Load
  useEffect(() => {
    fetch("http://localhost:8000/doctors/")
      .then((res) => res.json())
      .then((data: Doctor[]) => {
        setDoctors(data);
        if (data.length > 0) setSelectedDocId(data[0].id);
      });
  }, []);

  // Live Queue Polling
  useEffect(() => {
    if (selectedDocId) {
      const fetchQueue = () => {
        fetch(`http://localhost:8000/queue/${selectedDocId}`)
          .then((res) => res.json())
          .then((data: Token[]) => setQueue(data));
      };

      fetchQueue(); // Initial fetch
      const interval = setInterval(fetchQueue, 3000);
      return () => clearInterval(interval);
    }
  }, [selectedDocId]);

  const completeVisit = async (tokenId: number) => {
    setProcessing(true);
    try {
      const res = await fetch(
        `http://localhost:8000/tokens/${tokenId}/complete`,
        {
          method: "POST",
        },
      );
      const data = await res.json();

      if (data.overrun_detected) {
        toast.warning(
          "Elastic Shift: Subsequent patients delayed due to overrun.",
        );
      } else {
        toast.success("Consultation finalized.");
      }
    } catch (error) {
      toast.error("Failed to complete consultation.");
    } finally {
      setProcessing(false);
    }
  };

  const currentPatient = queue.length > 0 ? queue[0] : null;
  const upNext = queue.slice(1);

  return (
    <div className="min-h-screen bg-[#F1F5F9] flex flex-col font-sans">
      <nav className="h-16 border-b bg-white px-8 flex items-center justify-between sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="font-bold text-xl text-blue-700 uppercase tracking-tighter italic">
            OPD Engine
          </span>
          <Separator orientation="vertical" className="h-6" />
          <div className="flex gap-2">
            {doctors.map((d) => (
              <Button
                key={d.id}
                variant={selectedDocId === d.id ? "secondary" : "ghost"}
                size="sm"
                onClick={() => setSelectedDocId(d.id)}
              >
                {d.name}
              </Button>
            ))}
          </div>
        </div>
        <Badge
          variant="outline"
          className="bg-green-50 text-green-700 border-green-200 uppercase text-[10px] font-bold"
        >
          Live Session
        </Badge>
      </nav>

      <div className="flex-1 p-6 grid grid-cols-12 gap-6 max-w-[1600px] mx-auto w-full">
        {/* LEFT: Stats Summary */}
        <div className="col-span-12 lg:col-span-3 space-y-6">
          <Card className="border-none shadow-sm rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-slate-500 font-bold uppercase tracking-wider">
                Daily Velocity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-slate-800">
                12 Patients
              </div>
              <p className="text-xs text-slate-400 mt-1 font-medium">
                Avg. 14 mins per consult
              </p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm rounded-2xl">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-500">
                Session Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-600">
                  Waiting
                </span>
                <Badge variant="secondary" className="rounded-md font-bold">
                  {queue.length}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-600">
                  Urgent
                </span>
                <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-none rounded-md font-bold">
                  {queue.filter((t) => t.source === 0).length}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* CENTER: Main Consultation Desk */}
        <div className="col-span-12 lg:col-span-6 space-y-6">
          {currentPatient ? (
            <Card className="border-none shadow-md overflow-hidden bg-white rounded-3xl">
              <div className="h-2 bg-blue-600 w-full" />
              <CardContent className="p-8">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <Badge className="mb-2 bg-blue-100 text-blue-700 border-none font-bold text-[10px] uppercase">
                      In Consultation
                    </Badge>
                    <h2 className="text-5xl font-black text-slate-900 tracking-tighter">
                      Token #{currentPatient.id}
                    </h2>
                    <p className="text-slate-500 font-medium flex items-center gap-2 mt-2">
                      <Clock className="h-4 w-4 text-blue-500" /> Estimated
                      Start:{" "}
                      {new Date(
                        currentPatient.est_start_time,
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="h-16 w-16 bg-slate-100 rounded-2xl flex items-center justify-center">
                    <User className="h-8 w-8 text-slate-300" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">
                      Priority Type
                    </span>
                    <div className="font-bold text-slate-800 mt-1 flex items-center gap-2">
                      {currentPatient.source === 0 && (
                        <AlertCircle className="h-4 w-4 text-red-500" />
                      )}
                      {currentPatient.source === 0
                        ? "Emergency"
                        : "Standard Walk-in"}
                    </div>
                  </div>
                  <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                    <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">
                      Time Tracker
                    </span>
                    <div className="font-bold text-slate-800 mt-1 flex items-center gap-2">
                      <Timer className="h-4 w-4 text-blue-500" /> Active Session
                    </div>
                  </div>
                </div>

                <Button
                  className="w-full h-16 text-xl font-bold bg-blue-600 hover:bg-blue-700 shadow-xl shadow-blue-100 rounded-2xl"
                  onClick={() => completeVisit(currentPatient.id)}
                  disabled={processing}
                >
                  <CheckCircle2 className="mr-2 h-6 w-6" /> Finalize
                  Consultation
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-[400px] flex flex-col items-center justify-center text-center border-dashed border-2 bg-transparent rounded-3xl">
              <History className="h-12 w-12 text-slate-200 mb-4" />
              <h3 className="text-xl font-bold text-slate-400 italic">
                No Active Patients
              </h3>
              <p className="text-slate-400 max-w-xs mt-2 text-sm font-medium">
                The queue is currently clear. New tokens will appear here
                dynamically.
              </p>
            </Card>
          )}

          {/* Emergency Alert Banner */}
          {queue.some((t) => t.source === 0) && (
            <div className="bg-red-50 border border-red-100 p-5 rounded-3xl flex items-center gap-4 animate-pulse">
              <div className="bg-red-500 p-3 rounded-2xl shadow-lg shadow-red-200">
                <Zap className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-red-800 font-black uppercase text-xs tracking-widest">
                  Emergency Alert
                </p>
                <p className="text-red-600 text-sm font-medium">
                  Critical patient is waiting. Subsequent slots will be shifted.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT: Upcoming Queue */}
        <div className="col-span-12 lg:col-span-3">
          <div className="flex items-center justify-between mb-4 px-2">
            <h3 className="font-black text-slate-400 uppercase text-xs tracking-widest">
              Upcoming Queue
            </h3>
            <Badge variant="secondary" className="text-[10px] font-black">
              LIVE
            </Badge>
          </div>
          <ScrollArea className="h-[calc(100vh-180px)]">
            <div className="space-y-4 pr-4">
              {upNext.map((token) => (
                <Card
                  key={token.id}
                  className="border-none shadow-sm hover:ring-2 ring-blue-100 transition-all cursor-pointer rounded-2xl bg-white"
                >
                  <CardContent className="p-5">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-black text-slate-300 tracking-tighter">
                        TOKEN #{token.id}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] px-2 py-0.5 font-black border-slate-100 text-slate-500"
                      >
                        {new Date(token.est_start_time).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className={`h-2.5 w-2.5 rounded-full ${token.source === 0 ? "bg-red-500 animate-pulse" : "bg-blue-400"}`}
                        />
                        <span className="text-xs font-bold text-slate-600 uppercase tracking-tighter">
                          {token.source === 0
                            ? "Emergency Case"
                            : "Scheduled Appointment"}
                        </span>
                      </div>
                      <ArrowRight className="h-4 w-4 text-slate-300" />
                    </div>
                  </CardContent>
                </Card>
              ))}
              {upNext.length === 0 && (
                <div className="text-center py-10 text-slate-300 font-bold italic text-sm">
                  No pending tokens
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  );
}
