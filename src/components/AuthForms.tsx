"use client";
import { useActionState } from "react";
import { adminLogin, login, register } from "@/app/actions/auth";

export function LoginForm({ admin = false }: { admin?: boolean }) {
  const [state, action, pending] = useActionState(admin ? adminLogin : login, undefined);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label" htmlFor="email">E-posta</label><input id="email" name="email" type="email" required className="input" autoComplete="email" /></div>
      <div><label className="label" htmlFor="password">Şifre</label><input id="password" name="password" type="password" required className="input" autoComplete="current-password" /></div>
      {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Giriş yapılıyor…" : "Giriş yap"}</button>
    </form>
  );
}

type Exam = { id: string; name: string; subjects: { id: string; name: string }[] };
export const AdminLoginForm = () => <LoginForm admin />;

export function RegisterForm({ exams }: { exams: Exam[] }) {
  const [state, action, pending] = useActionState(register, undefined);
  return (
    <form action={action} className="space-y-3">
      <div><label className="label" htmlFor="name">Ad soyad</label><input id="name" name="name" required className="input" autoComplete="name" /></div>
      <div><label className="label" htmlFor="email">E-posta</label><input id="email" name="email" type="email" required className="input" autoComplete="email" /></div>
      <div><label className="label" htmlFor="password">Şifre (en az 8 karakter)</label><input id="password" name="password" type="password" minLength={8} required className="input" autoComplete="new-password" /></div>
      <ExamFields exams={exams} />
      <label className="flex items-start gap-2 text-xs leading-relaxed text-muted">
        <input type="checkbox" name="consent" required className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" />
        <span><a href="/gizlilik" target="_blank" className="font-semibold text-brand underline">Kişisel verilerin işlenmesine ilişkin aydınlatma metnini</a> okudum; hesabımın oluşturulması ve çalışma verilerimin bu amaçla işlenmesini kabul ediyorum.</span>
      </label>
      {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{pending ? "Hesap oluşturuluyor…" : "Hesap oluştur"}</button>
    </form>
  );
}

import { useState } from "react";
export function ExamFields({ exams }: { exams: Exam[] }) {
  const [examId, setExamId] = useState(exams[0]?.id ?? "");
  const subjects = exams.find((e) => e.id === examId)?.subjects ?? [];
  return (
    <>
      <div><label className="label" htmlFor="examId">Hazırlandığın sınav</label>
        <select id="examId" name="examId" className="input" value={examId} onChange={(e) => setExamId(e.target.value)}>
          {exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="examDate">Sınav tarihi</label><input id="examDate" name="examDate" type="date" className="input" /></div>
        <div><label className="label" htmlFor="targetScore">Hedef puan/sıralama</label><input id="targetScore" name="targetScore" className="input" placeholder="örn. 450" /></div>
        <div><label className="label" htmlFor="dailyGoalMinutes">Günlük hedef (dk)</label><input id="dailyGoalMinutes" name="dailyGoalMinutes" type="number" min={15} max={960} defaultValue={120} className="input" /></div>
        <div><label className="label" htmlFor="dailyGoalQuestions">Günlük soru hedefi</label><input id="dailyGoalQuestions" name="dailyGoalQuestions" type="number" min={5} max={1000} defaultValue={50} className="input" /></div>
      </div>
      {(["strong", "weak"] as const).map((k) => (
        <fieldset key={k + examId}>
          <legend className="label">{k === "strong" ? "Güçlü olduğun dersler" : "Zayıf olduğun dersler"}</legend>
          <div className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <label key={s.id} className="cursor-pointer">
                <input type="checkbox" name={k} value={s.id} className="peer sr-only" />
                <span className="inline-block rounded-full border border-line px-3 py-1 text-xs peer-checked:border-brand peer-checked:bg-soft peer-checked:text-brand">{s.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </>
  );
}
