"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const KEY = "lsf_tour_done_v1";

type Step = { target: string; title: string; text: string };

const STEPS: Step[] = [
  { target: "search", title: "ค้นหา", text: "พิมพ์คำค้นหา หรือ #แท็ก เพื่อหากระทู้ ไฟล์ และโค้ดที่เคยมีคนแชร์ไว้" },
  { target: "new-post", title: "ตั้งคำถาม", text: "กดเพื่อตั้งคำถามใหม่ เลือกวิชา ใส่แท็ก แนบไฟล์ รูป โค้ด หรือวิดีโอ และเปิดโหมดไม่เปิดเผยตัวตนได้ ระบบเก็บ draft ให้อัตโนมัติ" },
  { target: "subjects", title: "วิชาของฉัน", text: "คลิกวิชาเพื่อดูเฉพาะกระทู้ของวิชานั้น คลิกซ้ำเพื่อยกเลิก" },
  { target: "tags", title: "กรองด้วยแท็ก", text: "คลิกแท็กเพื่อกรองกระทู้ตามหัวข้อที่สนใจ เลือกได้หลายแท็ก" },
  { target: "filters", title: "แท็บมุมมอง", text: "สลับดูกระทู้ทั้งหมด ยังไม่มีคำตอบ หรือที่แก้ปัญหาแล้ว" },
  { target: "bell", title: "แจ้งเตือน", text: "ดูเมื่อมีคนตอบกระทู้ของคุณ หรือมีนัดติวที่คุณเข้าร่วม" },
  { target: "user", title: "โปรไฟล์", text: "ดูโปรไฟล์ ปรับข้อมูลของคุณ และออกจากระบบได้ที่นี่" },
];

type Rect = { top: number; left: number; width: number; height: number };

function findEl(target: string): HTMLElement | null {
  const els = Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`));
  return els.find((e) => e.offsetParent !== null && e.getBoundingClientRect().width > 0) ?? null;
}

export function OnboardingTour() {
  const [active, setActive] = useState(false);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [steps, setSteps] = useState<Step[]>(STEPS);

  const start = useCallback(() => {
    const visible = STEPS.filter((s) => findEl(s.target));
    if (!visible.length) return;
    setSteps(visible);
    setI(0);
    setActive(true);
  }, []);

  useEffect(() => {
    let done = false;
    try { done = localStorage.getItem(KEY) === "1"; } catch {}
    const skip = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("notour");
    const t = window.setTimeout(() => { if (!done && !skip) start(); }, 1200);
    const onEvt = () => start();
    window.addEventListener("lsf:start-tour", onEvt);
    return () => { window.clearTimeout(t); window.removeEventListener("lsf:start-tour", onEvt); };
  }, [start]);

  const finish = useCallback(() => {
    try { localStorage.setItem(KEY, "1"); } catch {}
    setActive(false);
  }, []);

  const measure = useCallback(() => {
    const el = findEl(steps[i]?.target ?? "");
    if (!el) { setRect(null); return; }
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [steps, i]);

  useLayoutEffect(() => {
    if (!active) return;
    const el = findEl(steps[i]?.target ?? "");
    el?.scrollIntoView({ block: "center", behavior: "auto" });
    measure();
    const on = () => measure();
    window.addEventListener("resize", on);
    window.addEventListener("scroll", on, true);
    return () => { window.removeEventListener("resize", on); window.removeEventListener("scroll", on, true); };
  }, [active, i, steps, measure]);

  if (!active || !rect) return null;

  const pad = 6;
  const cardW = 300;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const below = rect.top + rect.height + 16 + 190 < vh;
  const top = below ? rect.top + rect.height + pad + 10 : Math.max(8, rect.top - pad - 10 - 180);
  const left = Math.min(Math.max(8, rect.left + rect.width / 2 - cardW / 2), vw - cardW - 8);
  const step = steps[i];
  const last = i === steps.length - 1;

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-label="แนะนำการใช้งาน">
      <div
        className="absolute rounded-lg pointer-events-none"
        style={{
          top: rect.top - pad, left: rect.left - pad,
          width: rect.width + pad * 2, height: rect.height + pad * 2,
          boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)", outline: "2px solid #fff",
        }}
      />
      <div
        className="absolute bg-card text-card-foreground rounded-xl shadow-xl border border-border p-4"
        style={{ top, left, width: cardW }}
      >
        <p className="text-xs text-muted-foreground mb-1">{i + 1} / {steps.length}</p>
        <h3 className="font-semibold mb-1">{step.title}</h3>
        <p className="text-sm text-muted-foreground mb-4">{step.text}</p>
        <div className="flex items-center justify-between gap-2">
          <button onClick={finish} className="text-xs text-muted-foreground hover:text-foreground">ข้าม</button>
          <div className="flex gap-2">
            {i > 0 && <Button size="sm" variant="outline" onClick={() => setI(i - 1)}>ย้อนกลับ</Button>}
            <Button size="sm" onClick={() => (last ? finish() : setI(i + 1))}>{last ? "เสร็จสิ้น" : "ถัดไป"}</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TourButton() {
  return (
    <Button variant="ghost" size="sm" className="hidden lg:inline-flex" onClick={() => window.dispatchEvent(new Event("lsf:start-tour"))}>
      ทัวร์ใช้งาน
    </Button>
  );
}
