"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  Stethoscope,
  Activity,
  ShieldCheck,
  Clock,
  ArrowRight,
} from "lucide-react";

// Define the shape of our Doctor Stats from the Backend
interface DoctorStat {
  doctor_name: string;
  specialty: string;
  waiting_patients: number;
  load_percentage: number;
}

interface SystemStats {
  totalWaiting: number;
  activeDoctors: number;
}

export default function HomePage() {
  const [stats, setStats] = useState<SystemStats>({
    totalWaiting: 0,
    activeDoctors: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch("http://localhost:8000/dashboard/stats");
        if (!res.ok) throw new Error("Failed to fetch stats");

        const data: DoctorStat[] = await res.json();

        // Accurate aggregation logic
        const total = data.reduce((acc, doc) => acc + doc.waiting_patients, 0);
        setStats({
          totalWaiting: total,
          activeDoctors: data.length,
        });
      } catch (error) {
        console.error("Dashboard Stats Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
    // Refresh stats every 10 seconds for the "Live" feel
    const interval = setInterval(fetchStats, 10000);
    return () => clearInterval(interval);
  }, []);

  const portals = [
    {
      title: "Doctor's Station",
      description:
        "Live queue management for doctors. Finalize visits and view patient priority.",
      icon: <Stethoscope className="h-6 w-6 text-blue-600" />,
      href: "/doctor",
      color: "border-l-blue-600",
      statusText: loading
        ? "Loading..."
        : `${stats.activeDoctors} Doctors Active`,
    },
    {
      title: "Reception & Booking",
      description:
        "Register patients and book specific 1-hour slots. Handles capacity limits.",
      icon: <Users className="h-6 w-6 text-emerald-600" />,
      href: "/reception",
      color: "border-l-emerald-600",
      statusText: "Capacity Controlled",
    },
    {
      title: "Public Status Board",
      description:
        "Visual display for waiting areas. Real-time voice announcements enabled.",
      icon: <Activity className="h-6 w-6 text-orange-600" />,
      href: "/status",
      color: "border-l-orange-600",
      statusText: loading ? "..." : `${stats.totalWaiting} In Queue`,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <nav className="border-b bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-1.5 rounded-lg">
              <Activity className="text-white h-5 w-5" />
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900">
              OPD <span className="text-blue-600">Elastic</span>
            </span>
          </div>
          <Badge
            variant="outline"
            className="bg-blue-50 text-blue-700 border-blue-200"
          >
            System Live
          </Badge>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-4xl font-extrabold text-slate-900 mb-2 tracking-tight">
            Hospital Command Center
          </h1>
          <p className="text-slate-500 text-lg">
            Intelligent Token Allocation with Elastic Capacity Management.
          </p>
        </div>

        {/* Real-time System Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-slate-500 uppercase">
                  Live Queue Load
                </p>
                <Clock className="h-5 w-5 text-blue-500" />
              </div>
              <div className="flex items-baseline gap-2">
                <h3 className="text-4xl font-black text-slate-900">
                  {stats.totalWaiting}
                </h3>
                <span className="text-slate-400 font-medium">Patients</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-slate-500 uppercase">
                  Engine Status
                </p>
                <ShieldCheck className="h-5 w-5 text-emerald-500" />
              </div>
              <h3 className="text-4xl font-black text-slate-900 tracking-tighter italic">
                OPTIMAL
              </h3>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-semibold text-slate-500 uppercase">
                  Active Stations
                </p>
                <Stethoscope className="h-5 w-5 text-purple-500" />
              </div>
              <div className="flex items-baseline gap-2">
                <h3 className="text-4xl font-black text-slate-900">
                  {stats.activeDoctors}
                </h3>
                <span className="text-slate-400 font-medium">Departments</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Navigation Portals */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {portals.map((portal) => (
            <Link href={portal.href} key={portal.title} className="group">
              <Card
                className={`h-full border-none border-l-4 ${portal.color} shadow-sm transition-all group-hover:shadow-lg group-hover:-translate-y-1 bg-white`}
              >
                <CardHeader>
                  <div className="bg-slate-50 w-12 h-12 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-slate-100 transition-colors">
                    {portal.icon}
                  </div>
                  <CardTitle className="text-xl font-bold group-hover:text-blue-600 transition-colors">
                    {portal.title}
                  </CardTitle>
                  <CardDescription className="text-slate-500 leading-relaxed min-h-[48px]">
                    {portal.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mt-4">
                    <Badge
                      variant="secondary"
                      className="px-3 py-1 font-semibold text-slate-600 bg-slate-100"
                    >
                      {portal.statusText}
                    </Badge>
                    <ArrowRight className="h-5 w-5 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
