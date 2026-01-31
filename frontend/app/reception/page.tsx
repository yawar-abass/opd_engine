"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { UserPlus, CalendarDays, Search, Loader2 } from "lucide-react";

// --- Type Definitions ---
interface Slot {
  id: number;
  start_time: string;
  end_time: string;
  slot_capacity: number;
}

interface Doctor {
  id: number;
  name: string;
  specialty: string;
}

interface Patient {
  id: number;
  name: string;
  phone: string;
}

interface BookingFormData {
  name: string;
  phone: string;
  source: string;
}

export default function ReceptionPortal() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<string>("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [formData, setFormData] = useState<BookingFormData>({
    name: "",
    phone: "",
    source: "4",
  });
  const [loading, setLoading] = useState<boolean>(false);

  // 1. Fetch Doctors
  useEffect(() => {
    fetch("http://localhost:8000/doctors/")
      .then((res) => res.json())
      .then((data: Doctor[]) => setDoctors(data))
      .catch(() => toast.error("Failed to load doctors list"));
  }, []);

  // 2. Fetch Slots for selected Doctor
  useEffect(() => {
    if (selectedDoctor) {
      fetch(`http://localhost:8000/doctors/${selectedDoctor}/slots`)
        .then((res) => res.json())
        .then((data: Slot[]) => setSlots(data))
        .catch(() => toast.error("Could not load doctor slots"));
    }
  }, [selectedDoctor]);

  const handleBooking = async (slotStartTime: string) => {
    if (!formData.name || !formData.phone) {
      toast.error("Please fill patient details");
      return;
    }
    setLoading(true);
    try {
      // Step A: Create/Find Patient
      const pRes = await fetch("http://localhost:8000/patients/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: formData.name, phone: formData.phone }),
      });
      const patient: Patient = await pRes.json();

      // Step B: Book Token
      const tRes = await fetch("http://localhost:8000/tokens/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctor_id: parseInt(selectedDoctor),
          patient_id: patient.id,
          source: parseInt(formData.source),
          slot_start_time: slotStartTime,
        }),
      });

      if (!tRes.ok) {
        const err = await tRes.json();
        throw new Error(err.detail || "Slot full");
      }

      toast.success(`Token generated for ${patient.name}`);
      setFormData({ name: "", phone: "", source: "4" });

      // Refresh slots to update capacity display
      const sRes = await fetch(
        `http://localhost:8000/doctors/${selectedDoctor}/slots`,
      );
      const updatedSlots: Slot[] = await sRes.json();
      setSlots(updatedSlots);
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message);
      } else {
        toast.error("An unexpected error occurred");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6 pb-20 font-sans">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Reception Desk
          </h1>
          <p className="text-slate-500 font-medium">
            Intelligent Patient Onboarding & Slot Allocation
          </p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Patient Form */}
          <Card className="shadow-sm border-none bg-white rounded-3xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <UserPlus className="h-5 w-5 text-blue-600" />
                Patient Registration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="font-semibold text-slate-700">
                  Full Name
                </Label>
                <Input
                  className="rounded-xl border-slate-200"
                  placeholder="e.g. John Doe"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label className="font-semibold text-slate-700">
                  Phone Number
                </Label>
                <Input
                  className="rounded-xl border-slate-200"
                  placeholder="10-digit mobile"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label className="font-semibold text-slate-700">
                  Consultation Type
                </Label>
                <Select
                  onValueChange={(v) => setFormData({ ...formData, source: v })}
                  defaultValue="4"
                >
                  <SelectTrigger className="bg-slate-50 rounded-xl border-slate-200">
                    <SelectValue placeholder="Select Category" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="1">Paid Priority (Elastic)</SelectItem>
                    <SelectItem value="2">Online Booking</SelectItem>
                    <SelectItem value="3">Follow-up</SelectItem>
                    <SelectItem value="4">General Walk-in</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Slot Selection */}
          <Card className="lg:col-span-2 shadow-sm border-none bg-white rounded-3xl">
            <CardHeader className="flex flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-slate-800">
                <CalendarDays className="h-5 w-5 text-emerald-600" />
                Available Schedules
              </CardTitle>
              <Select onValueChange={setSelectedDoctor}>
                <SelectTrigger className="w-[200px] bg-slate-50 rounded-xl border-slate-200">
                  <SelectValue placeholder="Select Doctor" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  {doctors.map((d) => (
                    <SelectItem key={d.id} value={d.id.toString()}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              {!selectedDoctor ? (
                <div className="text-center py-20 bg-slate-50 rounded-[2rem] border-2 border-dashed border-slate-200">
                  <Search className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-slate-400 font-bold italic">
                    Please select a doctor to load live availability
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {slots.map((slot) => {
                    // Safe Date Parsing
                    const start = new Date(slot.start_time);
                    const end = new Date(slot.end_time);

                    const startTimeStr = start.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    });
                    const endTimeStr = end.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    });

                    return (
                      <Button
                        key={slot.id}
                        variant="outline"
                        className="h-28 flex flex-col items-start justify-center p-6 rounded-2xl hover:border-blue-500 hover:bg-blue-50/30 transition-all border-slate-200 group"
                        onClick={() => handleBooking(slot.start_time)}
                        disabled={loading}
                      >
                        <div className="flex justify-between w-full items-center mb-1">
                          <span className="font-black text-xl text-slate-800">
                            {startTimeStr} - {endTimeStr}
                          </span>
                          {loading ? (
                            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                          ) : (
                            <Badge className="bg-blue-50 text-blue-700 border-none group-hover:bg-blue-600 group-hover:text-white transition-colors font-bold uppercase text-[10px] tracking-widest">
                              Book Slot
                            </Badge>
                          )}
                        </div>
                        <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">
                          Slot #{slot.id} • Max Capacity: {slot.slot_capacity}
                        </p>
                      </Button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
